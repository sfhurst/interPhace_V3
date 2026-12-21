const BED_TRIM_DB = Object.freeze({"mixer.noise":24,"mixer.drone":18});
const BED_CROSSFADE_SECONDS = 0.22;
const BED_EDIT_SETTLE_SECONDS = 0.15;
const BED_SOURCES = [
  { phace: "nP", name: "noise", legacyBank: 5, direction: -1 },
  { phace: "dnP", name: "drone", legacyBank: 6, direction: 1 }
];
const bedModules = new WeakMap();

function prepareBedAudio(context) {
  if (!bedModules.has(context)) {
    bedModules.set(context, loadBedBackend(context).catch((error) => {
      bedModules.delete(context);
      throw error;
    }));
  }
  return bedModules.get(context);
}

async function loadBedBackend(context) {
  if (window.location.protocol !== "file:") {
    if (!window.AudioWorkletNode || !context.audioWorklet) {
      throw new Error("AudioWorklet is unavailable. Open interPhace at http://localhost:3000/.");
    }
    await context.audioWorklet.addModule("./bed-processors.js");
    return (name, state) => new AudioWorkletNode(context, name, {
      numberOfInputs: 0,
      numberOfOutputs: 1,
      outputChannelCount: [2],
      processorOptions: { state }
    });
  }

  if (!context.createScriptProcessor) {
    throw new Error("This browser has no available playback backend for the bed voices.");
  }
  return (name, state) => createLocalBedNode(context, name, state);
}

function createLocalBedNode(context, name, state) {
  // Local HTML can run the same DSP without fetching a module.
  const output = context.createScriptProcessor(2048, 0, 2);
  const port = {};
  let Processor;
  let frame = 0;
  registerBedProcessors(class {
    constructor() { this.port = port; }
  }, (id, implementation) => {
    if (id === name) Processor = implementation;
  }, context.sampleRate, () => frame);
  const processor = new Processor({ processorOptions: { state } });
  output.onaudioprocess = ({ playbackTime, outputBuffer }) => {
    frame = Math.round(playbackTime * context.sampleRate);
    processor.process([], [[outputBuffer.getChannelData(0), outputBuffer.getChannelData(1)]]);
  };
  return {
    connect: (destination) => output.connect(destination),
    disconnect() {
      output.onaudioprocess = null;
      output.disconnect();
    },
    port: { postMessage: (data) => port.onmessage({ data }) }
  };
}

function bedChannel(source) {
    const sliders = [1, 2, 3, 4].flatMap((bank) =>
      DISPLAY_RECIPES[`${source.phace}-b${bank}-p1`].sliders.filter((slider) => !slider.preset)
        .map((slider) => ({ ...slider, legacyKey: `app${source.legacyBank}_b${bank}_p1_c${slider.slot}` })));
    const spaceMotion = sliders.find(({ legacyKey }) => legacyKey.endsWith("_b4_p1_c4"));
    return { ...source, sliders, spaceMotion };
}

function bedVoiceState(channel, values, linked) {
  return {
      linked,
      values: Object.fromEntries(channel.sliders.map(({ legacyKey }, index) => [legacyKey, values[index]])),
      project: { root: 60 + (parameterState["project.rootClass"] ?? 0), scaleSteps: projectScaleSteps(parameterState["project.scale"]) }
    };
}

function bedOrbitDepth(channels, linked) {
  return linked ? Math.max(...channels.map(({ spaceMotion }) =>
      (parameterState[spaceMotion.key] ?? spaceMotion.value) / 100)) : 0;
}

// Group played notes by chord onset. A roll can span several scheduler ticks.
function addBedHarmony(chords,time,origin,midi,key) {
  let chord=chords.at(-1);
  if (!chord || chord.origin!==origin || chord.key!==key) {
    chord={time,origin,notes:[],key};
    chords.push(chord);
  }
  const pitch=midi%12;
  if (!chord.notes.includes(pitch)) chord.notes.push(pitch);
}

function createBedAudition(context, clock, createNode) {
  const master = context.createGain();
  master.connect(context.destination);
  const channels = BED_SOURCES.map((source) => {
    const level = context.createGain();
    const panner = context.createStereoPanner();
    const duck = context.createGain();
    level.connect(duck);
    duck.connect(panner);
    const lane=clock.sequence?.gate(source.name==="drone"?4:5);
    if(lane)panner.connect(lane).connect(master);
    else panner.connect(master);
    return { ...bedChannel(source), level, panner, duck };
  });
  function scheduleDucking() {
    const hits = clock.kicks;
    const now = context.currentTime;
    for (const channel of channels) {
      const amount = parameterState[channel.name + ".ducking"] ?? 0;
      if (!amount && channel.duckAmount) {
        channel.duck.gain.cancelAndHoldAtTime(now);
        channel.duck.gain.setTargetAtTime(1, now, .012);
      }
      channel.duckAmount = amount;
    }
    if (!hits?.length) return;
    hits.sort((a,b)=>a.time-b.time);
    while (hits.length && hits[0].time <= now + NOTE_LOOKAHEAD_SECONDS) {
      const {time,strength} = hits.shift();
      if (!DISPLAY_RECIPES["iP-b2-p1"].channelGain(drumMixerKey(1))) continue;
      for (const channel of channels) {
        if (!channel.duckAmount) continue;
        const env = bedDuckEnvelope(channel.duckAmount,strength,clock.tempo);
        const at = Math.max(time,now);
        channel.duck.gain.setTargetAtTime(env.floor,at,env.attack);
        channel.duck.gain.setTargetAtTime(1,at+env.hold,env.recovery);
      }
    }
  }
  let linked;
  let lastTime = clock.startAt;
  let phase = 0;

  function dispose(voice) {
    if (!voice) return;
    voice.node.port.postMessage({ type: "shutdown" });
    voice.node.disconnect();
    voice.fade.disconnect();
  }

  // Only retire a voice when the previous transition has finished.
  // Use the rendering clock, including when the browser suspends audio.
  function retire(channel, now) {
    const voice = channel.voice;
    if (!voice) return;
    channel.voice = undefined;
    channel.retiring = voice;
    voice.end = now + BED_CROSSFADE_SECONDS;
    // A finished ramp leaves its endpoint in the automation timeline.
    // Without a new anchor the browser can backdate the release to that endpoint.
    const gain = voice.fade.gain;
    if (now >= voice.startAt + BED_CROSSFADE_SECONDS) {
      gain.setValueAtTime(1, now);
    } else {
      // A mute can interrupt the attack. Keep the partial level (or silence).
      gain.cancelAndHoldAtTime(now);
      gain.setValueAtTime(Math.max(0, (now - voice.startAt) / BED_CROSSFADE_SECONDS), now);
    }
    gain.linearRampToValueAtTime(0, voice.end);
  }

  function currentVoiceState(channel,values){
    const state=bedVoiceState(channel,values,linked);
    if(channel.shift && channel.name==="drone")state.project.degreeShift=channel.shift;
    return state;
  }

  function replaceVoice(channel, values) {
    const state = currentVoiceState(channel, values);
    const node = createNode(`interphace-live-${channel.name}`, state);
    if (channel.name === "drone") channel.pitches = droneFrequencies(state, context.sampleRate);
    const fade = context.createGain();
    fade.gain.value = 0;
    node.connect(fade);
    fade.connect(channel.level);
    const startAt = Math.max(context.currentTime, clock.startAt);
    retire(channel, startAt);
    fade.gain.setValueAtTime(0, startAt);
    fade.gain.linearRampToValueAtTime(1, startAt + BED_CROSSFADE_SECONDS);
    channel.voice = { node, fade, startAt };
    if (channel.name==="drone" && channel.chord?.length)
      node.port.postMessage({type:"harmony",notes:channel.chord});
    channel.applied = values;
  }

  function readControls(channel) {
    return channel.sliders.map(({key, value}) => {
      const raw = parameterState[key] ?? value;
      // Match the drone's existing rounding without changing stored values.
      if (key === "drone.voice.harmony") return Math.round(Math.round(raw / 100 * 11) * 100 / 11);
      if (key === "drone.voice.voices" || key === "drone.voice.spread") return Math.round(raw / 25) * 25;
      return raw;
    });
  }

  function sameValues(a, b) {
    return b && a.every((v, i) => v === b[i]);
  }

  function update() {
    const now = context.currentTime;
    const currentLink = parameterState.droneNoiseOpposedOrbit ?? true;
    const mix = DISPLAY_RECIPES["iP-b2-p1"];
    const depth = bedOrbitDepth(channels, currentLink);
    phase += 2 * Math.PI * (0.010 + 0.045 * depth) * Math.max(0, now - lastTime);
    lastTime = Math.max(now, clock.startAt);
    const elapsed = Math.max(0, now - clock.startAt);
    const pan = currentLink ? bedOrbitPan(depth, elapsed, phase) : 0;

    for (const channel of channels) {
      const mixerKey = `mixer.${channel.name}`;
      const gain = mix.channelGain(mixerKey,clock.bedSolo);
      if (gain !== channel.gain) {
        if (channel.gain === undefined) channel.level.gain.setValueAtTime(gain, now);
        else channel.level.gain.setTargetAtTime(gain, now, 0.01);
        channel.gain = gain;
      }
      channel.panner.pan.setTargetAtTime(pan * channel.direction, now, 0.05);
      if (currentLink !== linked) {
        channel.voice?.node.port.postMessage({ type: "orbit", linked: currentLink });
        channel.retiring?.node.port.postMessage({ type: "orbit", linked: currentLink });
      }
    }
    linked = currentLink;

    for (const channel of channels) {
      if (channel.retiring && now >= channel.retiring.end) {
        dispose(channel.retiring);
        channel.retiring = undefined;
      }
      if (channel.name==="drone" && clock.chords) {
        const queue=clock.chords;
        while (queue.length>1 && queue[1].time+.09<=now) queue.shift();
        const chord=queue[0];
        const follow=parameterState["drone.harmonyFollow"] && parameterState.arpPlayback &&
          mix.channelGain("mixer.arpSynth") && chord && chord.time+.09<=now && ideaLevel(chord.key)>0;
        const notes=follow ? chord.notes : [];
        if (!sameValues(notes,channel.chord??[]) || notes.length!==(channel.chord?.length??0)) {
          channel.chord=notes.slice();
          channel.voice?.node.port.postMessage({type:"harmony",notes:channel.chord});
        }
      }
      if (channel.gain === 0) {
        // The channel level already handles mute. Never cut a fade short.
        if (!channel.retiring) retire(channel, now);
        continue;
      }

      const values = readControls(channel);
      if(clock.sequence){
        const lane=channel.name==="drone"?4:5;
        const entry=clock.sequence.at(clock.position()?.bar??0).lanes[lane];
        if(!entry && !channel.voice)continue;
        if(entry)channel.shift=sequencePitch(entry.value,projectScaleSteps(clock.scale));
        if(lane===5){
          // Noise is unpitched. Map the degree to its existing tone control.
          values[1]=Math.min(100,Math.max(0,values[1]+(channel.shift||0)*2));
        }else values.push(channel.shift||0);
      }
      if (channel.name === "drone" && channel.voice) {
        if (sameValues(values, channel.applied)) {
          channel.pendingPitches = undefined;
          continue;
        }
        const state = currentVoiceState(channel,values);
        const pitches = droneFrequencies(state, context.sampleRate);
        if (pitches.length === channel.pitches.length && sameValues(pitches, channel.pitches)) {
          channel.voice.node.port.postMessage({type: "controls", values: state.values});
          channel.applied = values;
          channel.pendingPitches = undefined;
          continue;
        }
        // Only changes to the sounding notes restart the voicing settle timer.
        if (pitches.length !== channel.pendingPitches?.length || !sameValues(pitches, channel.pendingPitches)) {
          channel.pendingPitches = pitches;
          channel.editAt = now;
        }
        if (!channel.retiring && (clock.sequence && values.at(-1)!==channel.applied.at(-1) || now - channel.editAt >= BED_EDIT_SETTLE_SECONDS)) {
          replaceVoice(channel, values);
          channel.pendingPitches = undefined;
        }
        continue;
      }
      if (channel.name === "noise" && channel.voice) {
        if (!sameValues(values, channel.applied)) {
          const state = bedVoiceState(channel, values, linked);
          channel.voice.node.port.postMessage({type: "controls", values: state.values});
          channel.applied = values;
        }
        continue;
      }
      replaceVoice(channel, values);
    }
  }

  function stop() {
    clearInterval(timer);
    fadeStopBus(context, master, () => {
      for (const channel of channels) {
        dispose(channel.voice);
        dispose(channel.retiring);
        channel.voice = channel.retiring = undefined;
      }
    });
  }

  let timer;
  try {
    update();
    scheduleDucking();
    timer = setInterval(update, 40);
  } catch (error) {
    stop();
    throw error;
  }
  return { stop, scheduleDucking };
}
