// Shared synth format, independent FM and Pretty renderers.
const SYNTH_RATE = 48000;

function synthLoopBars() {
  return parameterState["synth.settings.loopLength"] ?? 4;
}

function readFmPatch() {
  const values = {};
  for (const page of ["sP-b1-p1fm", "sP-b1-p2fm", "sP-b4-p1fm", "sP-b4-p2fm"]) {
    for (const slider of DISPLAY_RECIPES[page].sliders) {
      if (!slider.preset) values[slider.key.split(".").pop()] = parameterState[slider.key] ?? slider.value;
    }
  }
  readSynthTexture(values);
  // Selector edits on an inactive operator cannot change the cached audio.
  // The UI retains every value for when its operator becomes audible.
  if (!values.carrierVolume) values.mod1Amount = 0;
  if (!values.mod1Amount) {
    values.mod1Shape = values.mod1Ratio = values.mod1Wave = 0;
    values.mod2Amount = 0;
  }
  if (!values.mod2Amount) values.mod2Ratio = values.mod2Wave = 0;
  // P1 is a temporary audition override, independent of the last visited bank.
  if (!fmUsesAhdhd() && playback.auditionLocation() !== "sP-b4-p1fm") {
    const page = DISPLAY_RECIPES["sP-b4-p3fm"];
    const [duration, smoothing, preset] = page.sliders.map(slider => {
      const s = activeSliderConfig(slider);
      return parameterState[s.storageKey ?? s.key] ?? s.value;
    });
    const curve = drawnEnvelopeEditor.playbackCurve(page.envelopeBinding, smoothing, preset === FM_CUSTOM_PRESET ? 0 : preset);
    if (curve) {
      values.curve = curve;
      values.length = duration;
      // P1 supplies relative phase positions for Behavior and Character.
      // Only the drawing controls amplitude and total time.
      const total = values.attack + values.hold1 + values.decay1 + values.hold2 + values.decay2;
      if (!total) values.hold2 = 1;
      values.timeMultiplier = duration / (total || 1);
      return { ...values, version: JSON.stringify(values) };
    }
  }
  const length = (values.attack + values.hold1 + values.decay1 + values.hold2 + values.decay2)
    * values.timeMultiplier;
  return { ...values, length: Math.max(0.02, length), version: JSON.stringify(values) };
}

// Build the original AHDHD timeline at its natural duration. A shorter
// OfflineAudioContext crops the result without accelerating any stage.
function setFmEnvelope(param, patch) {
  const floor = 0.00001;
  const sustain = patch.decayPercent / 100;
  let time = 0;
  let level = floor;
  param.setValueAtTime(level, 0);
  function stage(seconds, target) {
    const duration = seconds * patch.timeMultiplier;
    if (!duration || level === target) {
      param.setValueAtTime(target, time + duration);
    } else {
      for (let i = 1; i <= 48; i++) {
        const x = i / 48;
        const smooth = x * x * (3 - 2 * x);
        param.linearRampToValueAtTime(level + (target - level) * smooth, time + duration * x);
      }
    }
    level = target;
    time += duration;
  }
  stage(patch.attack, 1);
  stage(patch.hold1, 1);
  stage(patch.decay1, sustain);
  stage(patch.hold2, sustain);
  stage(patch.decay2, floor);
}

// Trace the actual automation points, including zero-duration transitions.
// A separate evenly spaced copy is only used for the modulation preview.
function fmEnvelopePreview() {
  const patch = readFmPatch();
  if (patch.curve) return { curve: patch.curve, overlay: previewFmAmplitude(patch) };
  if (!fmUsesAhdhd()) return {}; // Custom has no drawing yet.
  const points = [];
  function point(y, t) { points.push([Math.min(1, t / patch.length), y]); }
  setFmEnvelope({ setValueAtTime: point, linearRampToValueAtTime: point }, patch);
  points.push([1, points.at(-1)[1]]);
  if (!patch.behavior && !patch.character) return { points };
  let right = 1;
  const curve = Array.from({ length: 4096 }, (_, i) => {
    const x = i / 4095;
    while (right < points.length - 1 && points[right][0] <= x) right++;
    const [a, low] = points[right - 1];
    const [b, high] = points[right];
    return b === a ? high : low + (high - low) * (x - a) / (b - a);
  });
  return { points, overlay: previewFmAmplitude({ ...patch, curve }) };
}

// Build 178 shaping curves use fractions of the entire envelope duration.
const FM_DEPTH_PRESETS = [
  { name: "Off",          points: [[0, 1], [1, 1]] },
  { name: "Pluck Soft",   points: [[0, 2.8], [0.04, 2.2], [0.10, 1.4], [0.24, 0.65], [0.45, 0.24], [0.72, 0.12], [1, 0.08]] },
  { name: "Pluck Bright", points: [[0, 5.0], [0.025, 4.4], [0.07, 2.8], [0.16, 1.15], [0.32, 0.42], [0.58, 0.16], [1, 0.05]] },
  { name: "Tine Light",   points: [[0, 3.0], [0.05, 2.6], [0.14, 1.8], [0.32, 1.1], [0.55, 0.62], [0.78, 0.35], [1, 0.22]] },
  { name: "Tine Hard",    points: [[0, 6.5], [0.025, 6.0], [0.08, 4.0], [0.18, 2.0], [0.38, 0.82], [0.68, 0.34], [1, 0.12]] },
  { name: "Bell Clear",   points: [[0, 4.0], [0.06, 3.7], [0.18, 3.0], [0.38, 2.15], [0.62, 1.35], [0.82, 0.78], [1, 0.42]] },
  { name: "Bell Wild",    points: [[0, 8.0], [0.04, 7.4], [0.12, 6.2], [0.28, 4.6], [0.50, 3.2], [0.72, 2.0], [0.88, 1.0], [1, 0.45]] },
  { name: "Chime Long",   points: [[0, 5.0], [0.08, 4.6], [0.22, 4.0], [0.42, 3.2], [0.64, 2.4], [0.82, 1.65], [1, 0.9]] },
  { name: "Rise",         points: [[0, 0.03], [0.12, 0.08], [0.28, 0.25], [0.46, 0.8], [0.62, 2.0], [0.78, 4.5], [0.90, 7.0], [1, 1.0]] },
  { name: "Sweep",        points: [[0, 0.05], [0.14, 0.18], [0.30, 0.55], [0.48, 1.4], [0.65, 3.0], [0.80, 5.5], [0.92, 8.0], [1, 0.5]] },
  { name: "Bloom",        points: [[0, 0.04], [0.16, 0.10], [0.34, 0.35], [0.52, 1.1], [0.68, 3.0], [0.80, 6.0], [0.90, 8.5], [1, 2.0]] },
  { name: "Punch",        points: [[0, 7.0], [0.018, 7.0], [0.06, 1.8], [0.12, 0.35], [0.28, 0.12], [0.55, 0.08], [1, 0.05]] },
  { name: "Collapse",     points: [[0, 8.0], [0.14, 8.0], [0.30, 6.0], [0.46, 3.2], [0.60, 1.2], [0.74, 0.35], [0.88, 0.08], [1, 0.01]] },
  { name: "Late Burst",   points: [[0, 0.08], [0.50, 0.08], [0.62, 0.18], [0.72, 0.7], [0.80, 2.5], [0.87, 7.5], [0.92, 10.0], [0.97, 3.0], [1, 0.15]] },
  { name: "Double Hit",   points: [[0, 7.0], [0.035, 7.0], [0.10, 0.25], [0.28, 0.08], [0.43, 0.18], [0.50, 6.5], [0.56, 7.5], [0.64, 0.30], [0.82, 0.10], [1, 0.05]] },
  { name: "Pulse",        points: [[0, 0.12], [0.10, 5.5], [0.20, 0.15], [0.32, 7.0], [0.44, 0.18], [0.58, 8.5], [0.70, 0.20], [0.84, 6.0], [1, 0.10]] },
  { name: "Surge",        points: [[0, 0.2], [0.18, 1.0], [0.30, 4.0], [0.40, 8.0], [0.52, 2.0], [0.62, 9.0], [0.74, 3.0], [0.84, 10.0], [1, 0.4]] },
  { name: "Explosion",    points: [[0, 0.03], [0.24, 0.05], [0.40, 0.12], [0.52, 0.6], [0.60, 3.5], [0.66, 10.0], [0.72, 12.0], [0.80, 5.0], [0.90, 1.0], [1, 0.08]] },
  { name: "Metal Storm",  points: [[0, 3.0], [0.08, 9.0], [0.17, 2.0], [0.27, 11.0], [0.38, 4.0], [0.50, 12.0], [0.62, 3.0], [0.74, 10.0], [0.86, 5.0], [1, 1.0]] },
  { name: "Wall",         points: [[0, 7.0], [0.08, 9.0], [0.20, 10.0], [0.36, 11.0], [0.52, 12.0], [0.68, 11.0], [0.84, 9.0], [1, 7.0]] },
  { name: "Destroy",      points: [[0, 12.0], [0.06, 4.0], [0.14, 14.0], [0.24, 2.0], [0.36, 16.0], [0.50, 3.0], [0.64, 15.0], [0.78, 1.5], [0.90, 12.0], [1, 0.05]] },
];

const FM_RATIOS = [0.5, 0.75, 1, 1.414, 1.5, 2, 2.5, 3, 3.5, 4, 5, 7];
const FM_WAVES = ["sine", "square", "sawtooth"];
const FM_WAVE_GAIN = [1, 0.58, 0.48];

// Leave normal depth alone. As peak deviation approaches the oscillator's
// frequency ceiling, compress it smoothly, reserving space for pitch movement.
// This guards against frequency clamping, not all possible FM sidebands.
function fmSafeDeviation(hz, deviation, sampleRate) {
  const room = Math.max(0, sampleRate * 0.45 - hz);
  const knee = room * 0.67;
  if (deviation <= knee || !room) return Math.min(deviation, room);
  const span = room - knee;
  return knee + span * Math.tanh((deviation - knee) / span);
}

// Unity at Nyquist, zero at DC. A gentle one-pole rolloff keeps low drones
// intact. Each offline render starts with independent filter state.
function fmDcBlock(ctx) {
  const k = Math.tan(Math.PI * 5 / ctx.sampleRate);
  const gain = 1 / (1 + k);
  return ctx.createIIRFilter([gain, -gain], [1, (k - 1) * gain]);
}

function connectFmModulators(ctx, carrier, base, patch) {
  if (!patch.mod1Amount) return;
  const midi = 69 + 12 * Math.log2(base / 440);
  const scale = Math.max(0.48, 2 ** (-Math.abs(midi - 60) / (midi > 60 ? 60 : 120)));
  const stop = Math.max(0.03, patch.length);

  function operator(ratio, wave, destination) {
    const osc = ctx.createOscillator();
    osc.type = FM_WAVES[wave];
    osc.frequency.setValueAtTime(base * FM_RATIOS[ratio], 0);
    const depth = ctx.createGain();
    osc.connect(depth);
    depth.connect(destination);
    osc.start(0);
    osc.stop(stop);
    return { oscillator: osc, amount: depth.gain };
  }

  const first = operator(patch.mod1Ratio, patch.mod1Wave, carrier.frequency);
  const amount1 = patch.mod1Amount / 100;
  const index1 = 7.25 * amount1 * amount1;
  const depth1 = index1 * base * scale * FM_WAVE_GAIN[patch.mod1Wave];
  // Off means constant depth, not a disabled operator.
  const shape = FM_DEPTH_PRESETS[patch.mod1Shape];
  const safe = value => fmSafeDeviation(base, depth1 * value, ctx.sampleRate);
  first.amount.setValueAtTime(safe(shape.points[0][1]), 0);
  if (patch.mod1Shape) {
    for (let i = 1; i < shape.points.length; i++) {
      const [fraction, multiplier] = shape.points[i];
      // Subdivide only affected ramps so their quiet portions retain the
      // original slope and the contour keeps its original timing.
      const [from, previous] = shape.points[i - 1];
      const peak = Math.max(previous, multiplier);
      const segments = safe(peak) < depth1 * peak ? 16 : 1;
      for (let j = 1; j < segments; j++) {
        const x = j / segments;
        first.amount.linearRampToValueAtTime(safe(previous + (multiplier - previous) * x),
          (from + (fraction - from) * x) * stop);
      }
      first.amount.linearRampToValueAtTime(safe(multiplier), fraction * stop);
    }
  }

  if (!patch.mod2Amount) return;
  // Both ratios use the root pitch. Mod 2 deviation uses Mod 1's frequency.
  const second = operator(patch.mod2Ratio, patch.mod2Wave, first.oscillator.frequency);
  const amount2 = patch.mod2Amount / 100;
  const index2 = 3.25 * amount2 * amount2;
  const mod1Hz = base * FM_RATIOS[patch.mod1Ratio];
  const depth2 = fmSafeDeviation(mod1Hz,
    index2 * mod1Hz * scale * FM_WAVE_GAIN[patch.mod2Wave], ctx.sampleRate);
  second.amount.setValueAtTime(0, 0);
  second.amount.linearRampToValueAtTime(depth2, Math.min(0.015, patch.length * 0.05));
  second.amount.setValueAtTime(depth2, Math.max(0.015, stop - 0.02));
  second.amount.linearRampToValueAtTime(0, stop);
}

async function renderFmNote(patch, midi, frames, current = () => true) {
  const ctx = new OfflineAudioContext(synthLayers(patch).length, frames, SYNTH_RATE);
  const envelope = ctx.createGain();
  if (patch.curve) {
    // Shorter gates crop the natural contour without compressing it.
    envelope.gain.setValueCurveAtTime(Float32Array.from(patch.curve), 0, patch.length);
  } else {
    setFmEnvelope(envelope.gain, patch);
  }
  const targets = { companions: [] };
  const base = 440 * 2 ** ((midi - 69) / 12);
  const body = patch.harmonics / 100;
  function amount(start, full, peak) {
    const x = Math.max(0, Math.min(1, (body - start) / (full - start)));
    return peak * x * x * (3 - 2 * x);
  }
  function sine(hz, volume, rise) {
    if (volume <= 0 || hz >= SYNTH_RATE / 2) return;
    const osc = ctx.createOscillator();
    osc.frequency.value = hz;
    const gain = ctx.createGain();
    if (rise) {
      gain.gain.setValueAtTime(volume * 0.72, 0);
      gain.gain.linearRampToValueAtTime(volume, Math.min(0.14, patch.length * rise));
      gain.gain.linearRampToValueAtTime(volume * 0.90, Math.max(0.03, patch.length));
    } else gain.gain.value = volume;
    osc.connect(gain);
    gain.connect(envelope);
    osc.start(0);
    return { osc, gain: gain.gain };
  }
  function layer(offset, volume, laneIndex = 0) {
    const hz = base * 2 ** (offset / 12);
    const voice = sine(hz, volume);
    if (voice && laneIndex === 0) {
      targets.detune = voice.osc.detune;
      connectFmModulators(ctx, voice.osc, hz, patch);
    } else if (voice) {
      targets.companions.push({
        laneIndex, baseGain: volume, gain: voice.gain, detune: voice.osc.detune,
        classification: offset < 0 ? "lower" : offset > 0 ? "higher" : "equal"
      });
    }
    // Build 178 Body reinforcement for the carrier and both harmonies.
    sine(hz, volume * amount(0, .30, .14), .10);
    sine(hz / 2, volume * amount(.07, .65, .16), .14);
    sine(hz / 4, volume * amount(.78, 1, .025), .18);
    sine(hz * 2, volume * amount(.48, 1, .035), .06);
  }
  layer(0, patch.carrierVolume / 127);
  layer(patch.harmony1Offset, patch.harmony1Volume / 100, 1);
  layer(patch.harmony2Offset, patch.harmony2Volume / 100, 2);
  const tone = applyFmPersonality(ctx, envelope, patch, targets);
  const output = patch.noiseSource || patch.transientSource
    ? await addSynthTexture(ctx, tone, patch, midi, current) : tone;
  if (!current()) return [];
  output.connect(fmDcBlock(ctx)).connect(ctx.destination);
  const buffer = await ctx.startRendering();
  return [buffer];
}

// Independent versions and edit timers, shared scheduling and memory budget.
function createSynthBank(name, readPatch, render) {
  let patch;
  let settleUntil = 0;
  let demand = new Map();
  const versions = new WeakMap();
  function read(midi) {
    const buffer = audioCache.read(name + "." + midi)?.[0];
    return buffer && versions.get(buffer) === patch?.version ? buffer : undefined;
  }
  function request(midi, seconds, priority) {
    const snapshot = patch;
    const length = Math.min(snapshot.length, Math.max(seconds, demand.get(midi) ?? 0));
    const frames = Math.ceil(SYNTH_RATE * length);
    const delay = Math.max(0, settleUntil - performance.now());
    audioCache.request(name + "." + midi, snapshot.version + "/" + frames, async current => {
      const buffers = await render(snapshot, midi, frames, current);
      if (current()) versions.set(buffers[0], snapshot.version);
      return buffers;
    }, { priority, delay, size:frames*synthLayers(snapshot).length*4 });
  }
  function prepare(plan, background) {
    const {root, tempo, priorities, tone} = plan;
    const next = readPatch();
    if (patch && patch.version !== next.version) settleUntil = performance.now() + 150;
    patch = next;
    for (const midi of demand.keys()) {
      if (!plan.demand.has(midi)) audioCache.discard(name + "." + midi);
    }
    const period = synthLoopBars() * 240 / tempo;
    const frameBytes = synthLayers(patch).length*4;
    demand = pitchedDemand(plan, (seconds,midi) => {
      if (midi === root) seconds = Math.max(seconds,period);
      return Math.ceil(SYNTH_RATE*Math.min(patch.length,seconds))*frameBytes;
    });
    demand.set(root, Math.max(demand.get(root), period));
    for (const [midi, seconds] of demand) {
      const rank = priorities.get(midi);
      const priority = background ? 240+rank : midi === root ? 0 : tone ? 120+rank : rank;
      request(midi, seconds, priority);
    }
  }
  return { read, request, prepare, stats: cachePlayback[name],
    get patch() { return patch; }, get settleUntil() { return settleUntil; } };
}

const synthBanks = {
  fm: createSynthBank("fm", readFmPatch, renderFmNote),
  pretty: createSynthBank("pretty", readPrettyPatch, renderPrettyNote)
};

function prepareSynthNotes(plan) {
  const active = synthEngine();
  synthBanks[active].prepare(plan, false);
  synthBanks[active === "fm" ? "pretty" : "fm"].prepare(plan, true);
}

function createSynthPlayer(bank, ctx, clock, inputs, sources) {
  const voices = new Set();
  let rootVersion, playingRoot;
  let nextRoot;
  let bars;
  function play(midi, start, seconds, volume, buffer = bank.read(midi), rootVoice = false, polyphonic = false, destination = inputs) {
    if (!buffer) {
      bank.stats.misses++;
      bank.stats.skipped++;
      if (bank.patch) bank.request(midi, seconds, 1);
      return;
    }
    const duration = Math.min(seconds, buffer.duration);
    if (buffer.length + 1 < SYNTH_RATE * Math.min(seconds, bank.patch.length)) {
      bank.stats.misses++;
      bank.stats.shortened++;
      bank.request(midi, seconds, 1);
    } else bank.stats.hits++;

    // A new trigger closes the preceding voice, including ties crossing a loop.
    if(!polyphonic) for (const prior of voices) {
      if (prior.end <= start) continue;
      if (prior.start >= start) {
        prior.source.stop(ctx.currentTime);
      } else {
        const fadeAt = Math.max(ctx.currentTime, prior.start, start - (rootVoice ? .005 : arpReleaseTime(start - prior.start)));
        prior.gain.cancelAndHoldAtTime(fadeAt);
        prior.gain.linearRampToValueAtTime(0, start);
        prior.source.stop(start);
      }
      prior.end = start;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gate = ctx.createGain();
    const end = start + duration;
    // Shared mixer reference level with headroom for summed partials.
    const peak = 0.24 * volume;
    gate.gain.setValueAtTime(0, start);
    gate.gain.linearRampToValueAtTime(peak, start + Math.min(.001, duration / 4));
    const fade = rootVoice || duration >= bank.patch.length
      ? Math.min(.008, duration / 4) : arpReleaseTime(duration);
    gate.gain.setValueAtTime(peak, end - fade);
    gate.gain.linearRampToValueAtTime(0, end);
    source.connect(gate);
    // Keep edit fades independent of the note's scheduled gate automation.
    const editGate = rootVoice ? ctx.createGain() : null;
    const output = editGate ? gate.connect(editGate) : gate;
    let split;
    if (buffer.numberOfChannels === 1) output.connect(destination.instrument);
    else {
      split = output.connect(ctx.createChannelSplitter(buffer.numberOfChannels));
      synthLayers(bank.patch).forEach((key, i) => split.connect(destination[key], i));
    }
    sources.set(source, start);
    const voice = { source, gain: gate.gain, editGate, start, end };
    voices.add(voice);
    source.onended = () => {
      sources.delete(source);
      gate.disconnect();
      split?.disconnect();
      editGate?.disconnect();
      voices.delete(voice);
    };
    source.start(start);
    source.stop(end);
    return true;
  }

  // Only the local root voice fades. The mixer, other engines and clock keep running.
  let editFadeEnd = null;
  function fadeRoot(now) {
    let deadline = now;
    for (const voice of voices) {
      if (voice.end <= now) continue;
      if (voice.start >= now) {
        voice.source.stop(now);
        voice.end = now;
        continue;
      }
      const end = Math.min(voice.end, now + STOP_FADE_SECONDS);
      voice.editGate.gain.setValueAtTime(1, now);
      voice.editGate.gain.linearRampToValueAtTime(0, end);
      voice.source.stop(end);
      voice.end = end;
      deadline = Math.max(deadline, end);
    }
    return deadline;
  }

  function scheduleRoot(resume) {
    if (!bank.patch) return;
    const now = ctx.currentTime;
    const edited = editFadeEnd !== null ||
      (rootVersion !== undefined && (rootVersion !== bank.patch.version || playingRoot !== clock.root));
    if (edited) {
      // Suppress any upcoming retrigger already in the lookahead window.
      for (const voice of voices) {
        if (voice.start > now && voice.end > now) {
          voice.source.stop(now);
          voice.end = now;
        }
      }
      if (performance.now() < bank.settleUntil) return;
      if (editFadeEnd === null) editFadeEnd = fadeRoot(now);
      if (now < editFadeEnd) return;
    }

    // Wait for the latest patch, including edits made during the fade.
    const buffer = bank.read(clock.root);
    if (!buffer) return;
    const period = synthLoopBars() * STEPS_PER_BAR * clock.secondsPerStep;
    if (edited || resume || rootVersion === undefined || bars !== synthLoopBars()) {
      rootVersion = bank.patch.version;
      playingRoot = clock.root;
      editFadeEnd = null;
      bars = synthLoopBars();
      const start = Math.max(clock.startAt, now + .005);
      nextRoot = clock.startAt + (Math.floor((start - clock.startAt) / period) + 1) * period;
      // Protect the preview for one beat without shifting subsequent boundaries.
      if (edited && nextRoot - start < 4 * clock.secondsPerStep) nextRoot += period;
      if (nextRoot - start > .015) play(clock.root, start, Math.min(period, nextRoot - start), 1, buffer, true);
    }
    while (nextRoot <= now + NOTE_LOOKAHEAD_SECONDS) {
      if (nextRoot >= now) play(clock.root, nextRoot, period, 1, buffer, true);
      nextRoot += period;
    }
  }
  return { play, scheduleRoot };
}
