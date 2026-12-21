// The fixed Arp Tone graph from Build 178.
function makeArpSaturationCurve(amount = 1.22) {
  const length = 1024;
  const curve = new Float32Array(length);
  for (let i = 0; i < length; i += 1) {
    const x = (i / (length - 1)) * 2 - 1;
    curve[i] = Math.tanh(x * amount);
  }
  return curve;
}

const ARP_TONE_CURVE = makeArpSaturationCurve();

// Cache the stereo source through its linear warmth filter. Step volume
// stays ahead of the nonlinear shaper, as in the original live voice.
function connectArpToneSource(ctx, destination, midiNote, start, end, sources) {
  const frequency = 440 * Math.pow(2, (midiNote - 69) / 12);

  const voiceSum = ctx.createGain();
  voiceSum.gain.value = 0.23;

  const specs = [
    { ratio: 1, gain: 0.82, cents: 0, pan: 0 },
    { ratio: 2, gain: 0.12, cents: 0, pan: 0 },
    { ratio: 3, gain: 0.035, cents: 0, pan: 0 },
    { ratio: 1, gain: 0.10, cents: -5.2, pan: -0.50 },
    { ratio: 1, gain: 0.10, cents: 5.2, pan: 0.50 },
  ];

  for (const spec of specs) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(frequency * spec.ratio, start);
    osc.detune.setValueAtTime(spec.cents, start);

    const gain = ctx.createGain();
    gain.gain.value = spec.gain;
    osc.connect(gain);

    if (typeof ctx.createStereoPanner === "function" && spec.pan !== 0) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = spec.pan;
      gain.connect(panner);
      panner.connect(voiceSum);
    } else {
      gain.connect(voiceSum);
    }

    osc.start(start);
    osc.stop(end);
    if (sources) {
      sources.set(osc, start);
      osc.onended = () => sources.delete(osc);
    }
  }

  const warmth = ctx.createBiquadFilter();
  warmth.type = "lowpass";
  warmth.frequency.setValueAtTime(Math.min(7200, Math.max(3200, frequency * 14)), start);
  warmth.Q.value = 0.42;

  voiceSum.connect(warmth);
  warmth.connect(destination);
}

function scheduleArpToneVoice(ctx, destination, event, start, sources) {
  let buffer = readArpTone(event.midiNote);
  // A newly rolled B2 chord may need a pitch or duration still rendering.
  // Play that attack through the same live oscillator graph on the same clock.
  if (event.part && typeof OfflineAudioContext !== "undefined" &&
      (!buffer || buffer.length < Math.ceil(event.gateSeconds * ARP_CACHE_RATE) + ARP_TAIL_FRAMES)) {
    requestArpTone(event.midiNote, event.gateSeconds, 1);
    buffer = undefined;
  }
  if (!event.part && !buffer && typeof OfflineAudioContext !== "undefined") {
    cachePlayback.arpTone.misses++;
    cachePlayback.arpTone.skipped++;
    // A missed attack never moves the clock or sounds late.
    requestArpTone(event.midiNote, event.gateSeconds, 1);
    return;
  }
  const requested = Math.max(1 / ARP_CACHE_RATE, event.gateSeconds);
  const available = buffer ? (buffer.length - ARP_TAIL_FRAMES) / ARP_CACHE_RATE : Infinity;
  if (!buffer) {
    cachePlayback.arpTone.misses++;
    cachePlayback.arpTone.liveFallbacks++;
  } else if (available < requested) {
    cachePlayback.arpTone.misses++;
    cachePlayback.arpTone.shortened++;
    requestArpTone(event.midiNote, requested, 1);
  } else {
    cachePlayback.arpTone.hits++;
  }
  const duration = Math.min(requested, available);
  return connectArpVoice(ctx, destination, event, start, sources, buffer, duration);
}

function connectArpVoice(ctx, destination, event, start, sources, buffer, duration) {
  const gateEnd = start + duration;
  const voiceFade = arpReleaseTime(duration);
  const voiceReleaseStart = Math.max(start, gateEnd - voiceFade);
  const effectEnd = gateEnd + ARP_REFLECTION_RELEASE;
  const level = ctx.createGain();
  level.gain.value = Math.max(0, Math.min(1, Number(event.volumeMultiplier ?? 1)));
  if (buffer) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(level);
    sources.set(source, start);
    source.onended = () => sources.delete(source);
    source.start(start);
    source.stop(gateEnd + ARP_SOURCE_TAIL);
  } else {
    connectArpToneSource(ctx, level, event.midiNote, start, gateEnd + ARP_SOURCE_TAIL, sources);
  }

  const shaper = ctx.createWaveShaper();
  shaper.curve = ARP_TONE_CURVE;
  // Oversampling latency can swallow the attack of a 1% gate.
  shaper.oversample = duration < .01 ? "none" : "2x";

  const preEffectsGate = ctx.createGain();
  preEffectsGate.gain.setValueAtTime(0, start);
  preEffectsGate.gain.linearRampToValueAtTime(1, Math.min(start + Math.min(.008, duration / 4), voiceReleaseStart));
  preEffectsGate.gain.setValueAtTime(1, voiceReleaseStart);
  preEffectsGate.gain.linearRampToValueAtTime(0, gateEnd);

  level.connect(shaper);
  shaper.connect(preEffectsGate);

  // Small early reflections make the tone wider/sweeter without depending
  // on a long reverb tail. The downstream release still owns their cutoff.
  const effectBus = ctx.createGain();
  preEffectsGate.connect(effectBus);

  const earlyA = ctx.createDelay(0.05);
  earlyA.delayTime.value = 0.018;
  const earlyAGain = ctx.createGain();
  earlyAGain.gain.value = 0.070;
  preEffectsGate.connect(earlyA);
  earlyA.connect(earlyAGain);
  earlyAGain.connect(effectBus);

  const earlyB = ctx.createDelay(0.05);
  earlyB.delayTime.value = 0.029;
  const earlyBGain = ctx.createGain();
  earlyBGain.gain.value = 0.045;
  preEffectsGate.connect(earlyB);
  earlyB.connect(earlyBGain);
  earlyBGain.connect(effectBus);

  const effectsRelease = ctx.createGain();
  effectsRelease.gain.setValueAtTime(1, start);
  effectsRelease.gain.setValueAtTime(1, gateEnd);
  effectsRelease.gain.linearRampToValueAtTime(0, effectEnd);

  effectBus.connect(effectsRelease);
  effectsRelease.connect(destination);
  // The last reflection arrives 29 ms after the dry gate closes.
  if (sources) afterAudioTime(ctx, gateEnd + ARP_SOURCE_TAIL, () => effectsRelease.disconnect());
  return { gain: preEffectsGate.gain, start, releaseStart: voiceReleaseStart };
}

const ARP_RATE_IN_STEPS = [0.5, 1, 2, 4, 8, 16];
// Cover both early reflections (18 and 29 ms) in live and offline playback.
const ARP_REFLECTION_RELEASE = .030;

function arpMidiNote(token, root, scale) {
  const match = /^([1-7])([↓↑]?)$/.exec(token);
  const degree = match && scale[Number(match[1]) - 1];
  if (degree == null) return;
  const octave = match[2] === "↑" ? 12 : match[2] === "↓" ? -12 : 0;
  return root + degree + octave;
}

// Natural loops and guaranteed triggers bound both cache demand and playback.
// A probabilistic hit cuts the preceding voice only when it actually fires.
function arpNextTrigger(source, step, root, scale) {
  if (source.pattern) {
    const cell = gridState.get(`aP-b2-p${source.phrase}:${ARP_PATTERN_FIRST_SLOT + step}`);
    return cell ? cell.split(",").findIndex(token => arpMidiNote(token, root, scale) !== undefined) : -1;
  }
  const slot = arpMelodySlot(step);
  const notes = legacyDegrees(source.phrase, slot);
  if (!notes.length || readArpVariation(source.phrase, slot, "chance") < 100 ||
      !readArpVariation(source.phrase, slot, "volume")) return -1;
  return notes.findIndex(note => arpMidiNote(formatArpStep(note), root, scale) !== undefined);
}

// Resolve the current B2 score on demand for the player, cache and WAVs.
// Preserve sustains across contiguous source bars, clipping at a cut.
function arrangedEvents(p,step,N,root,scale,settings){
 const size=ideaSize(),events=[];
 for(const key of ["h","m"]){
  const cover=arrangementCover(p,step,key);
  if(!cover)continue;
  const {ref,offset}=cover,source=ref[key],base=arrangementFrom(ref);
  if(base>=size)continue;
  const from=(base+offset)%size;
  const part=key==="h"?"harmony":"melody";
  const notes=performedEvents(source,from,root,scale,settings).filter(e=>e.part===part);
  const continuous=(time,pos)=>{
   const next=arrangementCover(p,time,key);
   return next&&next.ref[key]===source&&arrangementFrom(next.ref)<size&&
     (arrangementFrom(next.ref)+next.offset)%size===pos;
  };
  // When entering midway through a sustained chord or note, sound its
  // remaining duration. Consecutive slices already have a running voice.
  if(!offset&&from%16&&!continuous((step+N-1)%N,(from+size-1)%size)){
   for(let back=1;back<=from;back++){
    for(const e of performedEvents(source,from-back,root,scale,settings)){
     const remaining=e.gateSteps+e.offset-back;
     if(e.part===part&&remaining>0.0001)notes.push({...e,offset:0,gateSteps:remaining});
    }
   }
  }
  if(!notes.length)continue;
  const needed=Math.max(...notes.map(e=>e.gateSteps+e.offset));
  let available=1;
  while(available<needed&&available<N&&continuous((step+available)%N,(from+available)%size))available++;
  for(const note of notes)events.push({...note,levelKey:ideaLevelKey(source,part),originStep:step-offset,
    gateSteps:Math.min(note.gateSteps,available-note.offset)});
 }
 return events;
}

function arpToneEvents(source, localStep, loopSteps, root, scale, planning = false, settings) {
  if(source.pattern)return ideaEvents(source.phrase,localStep,root,scale);
  const {phrase}=source;
  const score=gridState.get(compositionKey(phrase));
  const legacy=legacyToneEvents(source,localStep,loopSteps,root,scale,planning);
  const notes=arrangedEvents(phrase,localStep,loopSteps,root,scale,settings??performanceAt(phrase,localStep,0));
  if(!score&&!notes.length)return legacy;
  if(score)notes.push(...scoreEvents(score,localStep,loopSteps,root,scale));
  const result=legacy.map(e=>({...e,polyphonic:true}));
  for(const e of notes){
    const slot=arpMelodySlot(e.originStep);
    const volume=readArpVariation(phrase,slot,"volume")/100;
    if(!volume)continue;
    let gateSteps=e.gateSteps;
    const start=localStep+e.offset;
    for(let i=localStep;i<Math.min(loopSteps,start+gateSteps);i++){
      const gate=readArpVariation(phrase,arpMelodySlot(i),"gate");
      if(gate && i+gate/100>start)gateSteps=Math.min(gateSteps,i+gate/100-start);
    }
    result.push({...e,gateSteps,volumeMultiplier:e.volumeMultiplier*volume});
  }
  return result.sort((a,b)=>a.offset-b.offset);
}

// Decide chance once for the entire onset, including rolls or delayed repeats.
function compositionChance(phrase,loopStart,decisions,event,step){
  const origin=event.originStep??step;
  const key=loopStart+origin;
  if(!decisions.has(key)){
    decisions.set(key,Math.random()*100<readArpVariation(phrase,arpMelodySlot(origin),"chance"));
  }
  return decisions.get(key);
}

function legacyToneEvents(source,localStep,loopSteps,root,scale,planning){
  const {phrase}=source;
  const slot=arpMelodySlot(localStep);
  const notes=legacyDegrees(phrase,slot).map(formatArpStep);
  if (!notes.some(note => note && note !== "=")) return [];
  if (!planning && Math.random() * 100 >= readArpVariation(phrase, slot, "chance")) {
    cachePlayback[arpToneSelected() ? "arpTone" : synthEngine()].chanceSkips++;
    return [];
  }
  const volumeMultiplier = readArpVariation(phrase, slot, "volume") / 100;
  if (!volumeMultiplier) return [];
  const split = notes.length === 2;
  const limit = loopSteps;
  return notes.flatMap((token, index) => {
    const midiNote = arpMidiNote(token, root, scale);
    if (midiNote === undefined) return [];
    const offset = index / 2;
    const start = localStep + offset;
    let end = split && !index && notes[1] ? localStep + .5 : limit;
    for (let i = localStep; i < end; i++) {
      if (i > localStep) {
        if(arrangementAt(phrase,arpMelodySlot(i))){end=i;break;}
        const half = arpNextTrigger(source, i, root, scale);
        if (half >= 0) end = Math.min(end, i + half / 2);
      }

      const gate = readArpVariation(phrase, arpMelodySlot(i), "gate");
      if (gate) {
        const release = i + gate / 100;
        if (release > start) end = Math.min(end, release);
      }
    }
    return [{ midiNote, offset, gateSteps: end - start, volumeMultiplier }];
  });
}

// Interpolate fractional commands between the same swung boundaries as the clock.
function arpGateSeconds(step, event, secondsPerStep, swing) {
  const start = step + event.offset;
  const end = start + event.gateSteps;
  const delay = swing / 200;
  const swung = t => t + (Math.floor(t) % 2 ? delay : 0);
  if(event.part){
    const interpolate=t=>swung(Math.floor(t))+(t%1)*(swung(Math.floor(t)+1)-swung(Math.floor(t)));
    return Math.max(1/ARP_CACHE_RATE,(interpolate(end)-interpolate(start))*secondsPerStep);
  }
  const left = Math.floor(end * 2) / 2;
  const right = left + .5;
  const release = swung(left) + (end - left) * 2 * (swung(right) - swung(left));
  // At maximum swing two adjacent half-step boundaries may coincide.
  return Math.max(1 / ARP_CACHE_RATE, (release - swung(start)) * secondsPerStep);
}

const ARP_CACHE_RATE = 48000;
// Leave the source connected while both reflection taps drain, even at full gate.
const ARP_SOURCE_TAIL = 0.060;
const ARP_TAIL_FRAMES = Math.round(ARP_SOURCE_TAIL * ARP_CACHE_RATE);
let arpToneDemand = new Map();

function readArpTone(note) {
  return audioCache.read(`arp.${note}`)?.[0];
}

function requestArpTone(note, seconds, priority) {
  const frames = Math.ceil(Math.max(1, seconds, arpToneDemand.get(note) ?? 0) * ARP_CACHE_RATE) + ARP_TAIL_FRAMES;

  audioCache.request(`arp.${note}`, frames, async () => {
    const ctx = new OfflineAudioContext(2, frames, ARP_CACHE_RATE);
    connectArpToneSource(ctx, ctx.destination, note, 0, frames / ARP_CACHE_RATE);
    return [await ctx.startRendering()];
  }, { priority, size:frames*2*4 });
}

// Keep only one generation of pitch/gate data. Source and playhead are
// deliberately outside the key so priority can rotate without re-composing.
let plannedNotes;
function prepareArpTones(active, nextStep, root, scale, tempo, swing = 0, bars = arpLoopBars()) {
  if (typeof OfflineAudioContext === "undefined") return;
  // Map insertion order preserves the first occurrence as longer gates are found.
  const demand = new Map([[root, 1]]);
  const loop = bars * STEPS_PER_BAR;
  const size = ideaSize();
  const key = JSON.stringify([arpGridRevision, root, scale, tempo, swing, loop, size,
    timing("scale"), [1,2,3,4].map(p => ideaSettings(p,"phrase"))]);
  if (plannedNotes?.key !== key) plannedNotes = {key, sources:new Map()};
  function scan(source, from) {
    const length = source.pattern ? size : loop;
    const id = source.phrase + (source.pattern ? 4 : 0);
    let rows = plannedNotes.sources.get(id);
    if (!rows) {
      const passes = source.pattern ? [[]] : performanceTimeline(source.phrase,length,true);
      rows = passes.map(pass => {
        const notes = [];
        for (let step = 0; step < length; step++) {
          for (const event of arpToneEvents(source, step, length, root, scale, true, pass[step]??{})) {
            notes.push({step, pitch:event.midiNote, seconds:arpGateSeconds(step,event,15/tempo,swing)});
          }
        }
        return notes;
      });
      plannedNotes.sources.set(id, rows);
    }
    for (const notes of rows) {
      let start = 0;
      while (start < notes.length && notes[start].step < from % length) start++;
      for (let i = 0; i < notes.length; i++) {
        const {pitch, seconds} = notes[(start+i) % notes.length];
        demand.set(pitch, Math.max(demand.get(pitch) ?? 1, seconds));
      }
    }
  }
  scan(active, nextStep);
  const playing = new Map(demand);
  for (let phrase = 1; phrase <= 4; phrase++) {
    for (const pattern of [false, true]) {
      if (phrase !== active.phrase || pattern !== active.pattern) scan({ phrase, pattern }, 0);
    }
  }
  const scheduled = demand.size;
  for (const octave of [0, -12, 12]) {
    for (const degree of scale) {
      const pitch = root + octave + degree;
      if (!demand.has(pitch)) demand.set(pitch, 1);
    }
  }
  for (const pitch of arpToneDemand.keys()) {
    if (!demand.has(pitch)) audioCache.discard(`arp.${pitch}`);
  }
  // Lower numbers win. Keep both the synth root and the selected aP voice
  // available when moving between the mixer and aP. Drums occupy rank 30.
  const tone = parameterState["arp.tone"] ?? true;
  const priorities = new Map();
  let i = 0;
  for (const pitch of demand.keys()) {
    const rank = i < playing.size ? 2+i : i < scheduled ? 40+i : 80+i;
    priorities.set(pitch,rank);
    i++;
  }
  const plan = {demand, playing, priorities, tone, root, tempo};
  prepareSynthNotes(plan);
  arpToneDemand = pitchedDemand(plan, seconds =>
    (Math.ceil(seconds*ARP_CACHE_RATE)+ARP_TAIL_FRAMES)*2*4);
  for (const [pitch, seconds] of arpToneDemand) {
    const rank = priorities.get(pitch);
    requestArpTone(pitch, seconds, tone ? rank : 120+rank);
  }
}

// If an inactive phrase would inflate an active pitch beyond the budget,
// reserve that pitch for the active gate only. Keep other pitches as candidates.
function pitchedDemand({demand,playing}, bytesFor) {
  const notes = new Map(demand);
  let bytes = 0;
  for (const [pitch,seconds] of notes) bytes += bytesFor(seconds,pitch);
  if (bytes > audioCache.limitBytes) {
    for (const [pitch,seconds] of playing) notes.set(pitch,seconds);
  }
  return notes;
}

function arpToneSelected() {
  return parameterState.arpPlayback === true && (parameterState["arp.tone"] ?? true);
}

// Put each part on its own gain stage. Synth layers stay separate until
// the shared effects rack. Arp Tone retains its per-note dynamics and color.
// Render plans supply frozen gains, while playback follows the live faders.
function createIdeaMix(ctx,outputs) {
  const routes=new Map();
  function route(key,gain=ideaLevel(key)) {
    if(!key)return outputs;
    if(!routes.has(key)){
      const inputs={};
      for(const [name,destination] of Object.entries(outputs)){
        const node=ctx.createGain();
        node.gain.value=gain;
        node.connect(destination);
        inputs[name]=node;
      }
      routes.set(key,{inputs,gain});
    }
    return routes.get(key).inputs;
  }
  function sync(){
    for(const [key,part] of routes){
      const gain=ideaLevel(key);
      if(part.gain===gain)continue;
      for(const input of Object.values(part.inputs))input.gain.setTargetAtTime(gain,ctx.currentTime,.008);
      part.gain=gain;
    }
  }
  return {route,sync};
}

function createPitchedAudition(context, clock, readSource) {
  let bus, sources, player, engine, mode, lastTone, rack, mix;
  const lane=clock.sequence?.gate(0);
  if(lane)lane.connect(context.destination);
  const performanceStates=new Map();
  function release() {
    if (!bus) return;
    releaseScheduledVoices(context, bus, sources, rack?.dispose);
  }
  const scale = projectScaleSteps(clock.scale);
  let level;
  const readLoopLength = () => arpLoopBars() * STEPS_PER_BAR;
  let loop = { start: 0, pass: 0, length: readLoopLength() };
  let previousLoop = loop;

  function readPosition(step, source) {
    while (step >= loop.start + loop.length) {
      previousLoop = loop;
      const length=readLoopLength();
      loop = { start: loop.start + loop.length, pass: (loop.pass+1)%PERFORMANCE_PASSES, length };
    }
    const current = step < loop.start ? previousLoop : loop;
    const local = step - current.start;
    // B2 uses the visible half-grid independently of B1.
    if (source.pattern) return { localStep: step % ideaSize(), loopSteps: ideaSize() };
    return { localStep: local, loopSteps: current.length, pass: current.pass };
  }

  function schedule() {
    const now = context.currentTime;
    const gain = DISPLAY_RECIPES["iP-b2-p1"].channelGain("mixer.arpSynth");
    const selected = arpToneSelected() ? "tone"
      : parameterState.arpPlayback ? "melody" : "root";
    const nextEngine = selected === "tone" ? null : synthEngine();
    if (selected !== mode || nextEngine !== engine) {
      engine = nextEngine;
      release();
      lastTone = undefined;
      mode = selected;
      level = undefined;
      bus = context.createGain();
      bus.connect(lane??context.destination);
      sources = new Map();
      rack = engine ? createSynthRack(context, bus) : null;
      mix = createIdeaMix(context,rack?.inputs??{instrument:bus});
      player = engine && createSynthPlayer(synthBanks[engine], context, clock, rack.inputs, sources);
    }
    rack?.sync();
    mix.sync();
    const resume = level === 0;
    if (gain !== level) {
      if (level === undefined) bus.gain.setValueAtTime(gain, now);
      else bus.gain.setTargetAtTime(gain, now, 0.005);
      level = gain;
    }
    if (!lane && mode === "root" && gain > 0) player.scheduleRoot(resume);
    lookAhead(now, clock.position());
  }

  const decisions=new Map();
  const performanceReader=createPerformanceReader();
  const lookAhead = createStepLookahead(clock, (step, _, now) => {
    const row=clock.sequence?.at(Math.floor(step/16));
    const offset=step%16;
    if(row && mode==="root"){
      if(level && row.lanes[0]?.value==="Step "+(offset+1)){
        const time=clock.stepTime(step);
        if(time>=now)player.play(clock.root,time,clock.stepTime(step+16-offset)-time,1,undefined,true);
      }
      return;
    }
    const source=row?row.source:readSource();
    if(!source)return;
    let settings,localStep,loopSteps;
    if(row){
      localStep=source.column*16+offset;
      loopSteps=visibleBars()*16;
      const key=performanceKey(source.phrase,arpMelodySlot(localStep));
      settings=applyPerformanceStep(performanceStates.get(source.phrase)??{},gridState.get(key)?.[source.pass]);
      performanceStates.set(source.phrase,settings);
    }else{
      settings=source.pattern?{}:performanceReader(source.phrase,step,t=>readPosition(t,source));
      ({localStep,loopSteps}=readPosition(step,source));
    }
    if (level === 0 || mode === "root") return;
    if (row ? offset===0 : localStep===0) decisions.clear();
    for (const event of arpToneEvents(source, localStep, loopSteps, clock.root, scale,false,settings)) {
      if(!source.pattern && event.part && !compositionChance(source.phrase,step-localStep,decisions,event,localStep))continue;
      // Keep the full score available to generation, display and cache planning.
      if (source.soloPart && event.part !== source.soloPart) continue;
      const time = event.part ? clock.stepTime(step)+(clock.stepTime(step+1)-clock.stepTime(step))*event.offset : clock.stepTime(step + event.offset);
      if (time < now) continue;
      let gateSeconds = arpGateSeconds(step, event, clock.secondsPerStep, clock.swing);
      if(row){
        // Keep ties only through directly consecutive bars of the same source.
        let boundary=step+16-offset;
        for(let column=source.column+1;clock.stepTime(boundary)<time+gateSeconds;column++,boundary+=16){
          const nextRow=(row.index+column-source.column)%row.length;
          if(gridState.get(sequenceCell(nextRow,0))!=="M"+source.phrase+"B"+(column+1)){
            gateSeconds=clock.stepTime(boundary)-time;break;
          }
        }
        if(gateSeconds<=0)continue;
      }
      const key=source.pattern?ideaLevelKey(source.phrase,event.part):event.levelKey;
      const inputs=mix.route(key);
      if (mode === "melody") {
        if (!player.play(event.midiNote, time, gateSeconds, event.volumeMultiplier,undefined,false,!!event.part||event.polyphonic,inputs)) continue;
      } else {
        // A planned release may overlap the next attack. Leave it alone.
        // Only shorten a sustained voice when a live or chance hit arrives early.
        if (!event.part && !event.polyphonic && lastTone && lastTone.releaseStart > time + 1 / context.sampleRate) {
          const fade = arpReleaseTime(time - lastTone.start);
          lastTone.gain.cancelAndHoldAtTime(time);
          lastTone.gain.linearRampToValueAtTime(0, time + fade);
        }
        lastTone = scheduleArpToneVoice(context, inputs.instrument, { ...event, gateSeconds },
          time, sources);
      }
      if (event.part==="harmony" && ideaLevel(key)>0 && event.volumeMultiplier>0 && (!row || row.lanes[0].points.some(x=>x>0))) {
        clock.bedHarmony?.(time,step-localStep+(event.originStep??localStep),event.midiNote,key);
      }
    }
  });

  return { readPosition, schedule, stop: release };
}
