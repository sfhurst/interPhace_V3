// Export the active engine, independent of temporary mixer mutes, aP gates
// and the sP audition loop. All controls are captured before rendering.
function planSynthKit() {
  const engine = synthEngine(), root = pitchedRoot();
  const patch = engine === "fm" ? readFmPatch() : readPrettyPatch();
  const scale = projectScaleSteps(timing("scale"));
  const notes = [-12,0,12].flatMap(offset => scale.map(step => root+offset+step)).filter(note => note <= 127);
  const state = {...parameterState};
  const route = readSynthRoute();
  const effects = new Map(route.flat().filter(e => synthProcessors.has(e.id)).map(e => [e.id,e.preset]));
  return {engine, root, patch, notes, route, effects, state,
    tail:kitTailSeconds(route,state),
    processed:effects.size > 0 || synthEq.enabled()};
}

function synthPitchLabel(midi) {
  const name = ["C","Cs","D","Ds","E","F","Fs","G","Gs","A","As","B"][midi%12];
  return String(midi).padStart(3,"0")+"-"+name+(Math.floor(midi/12)-1);
}

async function prepareKitEffects(ctx, plan) {
  const {effects,state} = plan;
  const loaders = {bitCrush:prepareBitCrush, detune:prepareDetune, chorus:prepareChorus,
    width:prepareWidth, reverb:prepareReverb, delay:prepareDelay};
  const tasks = [];
  for (const [id,load] of Object.entries(loaders)) {
    if (!effects.has(id)) continue;
    if (!ctx.audioWorklet) throw new Error("Open interPhace on localhost to export synth effects.");
    tasks.push(load(ctx));
  }
  if (effects.has("saturation")) tasks.push(measureSaturationLatency(ctx.sampleRate));
  await Promise.all(tasks);
  const slots = {eqState:state};
  if (effects.has("delay")) slots.delay = delaySlot(ctx,state);
  if (effects.has("convolution")) {
    if (!plan.impulse) {
      const store = convolutionStore(ctx);
      try {
        plan.impulse = await store.load(convolutionSpec(ctx,effects.get("convolution"),state),true);
        if (!plan.impulse) throw new Error("Unable to prepare convolution for synth export.");
      } finally { store.close(); }
    }
    slots.convolution = convolutionSlot(ctx,state,plan.impulse);
  }
  return slots;
}

// OfflineAudioContext needs an upper bound before processors exist. Allow
// extra decay below the nominal -60 dB time, then inspect the actual PCM.
const KIT_TAIL_LIMIT = 120;
const KIT_TAIL_FLOOR = 2/32768;
function kitTailSeconds(route,state) {
  function seconds({id,preset}) {
    if (id==="delay") {
      const p = delaySettings(preset,state);
      return delayTail(p,KIT_TAIL_FLOOR) + .25 + p.diff;
    }
    if (id==="reverb") {
      const p = reverbPresets[preset];
      return p.pre/1000 + 1.5*p.rt;
    }
    if (id==="convolution") {
      const {values} = convolutionSpec({sampleRate:SYNTH_RATE},preset,state);
      return (values[1]+values[2])/1000;
    }
    // Reserve time for filter ringing and short modulation buffers.
    if (id==="eq") return .75;
    return synthProcessors.has(id) ? .25 : 0;
  }
  const total = route.reduce((sum,row)=>sum+Math.max(0,...row.map(seconds)),0);
  return Math.min(KIT_TAIL_LIMIT,total);
}

// Work backwards so even a whole bar of silence between echoes survives.
// Never shorten the requested envelope, bar, phrase or a held note.
function trimKitTail(channels,minimum) {
  const [left,right] = channels;
  let end = left.length;
  while (end>minimum && Math.abs(left[end-1])<KIT_TAIL_FLOOR &&
         Math.abs(right[end-1])<KIT_TAIL_FLOOR) end--;
  if (end>minimum) end=Math.min(left.length,end+Math.round(.012*SYNTH_RATE));
  const fade = Math.min(end-minimum,Math.round(.012*SYNTH_RATE));
  return channels.map(samples=>{
    for (let i=0;i<fade;i++) samples[end-1-i] *= i/fade;
    return samples.subarray(0,end);
  });
}

async function wetKitNote(plan, buffer) {
  return renderKitRack(plan, buffer.length, buffer.length, (ctx,inputs) => {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const split = source.connect(ctx.createChannelSplitter(buffer.numberOfChannels));
    synthLayers(plan.patch).forEach((name,i)=>split.connect(inputs[name],i));
    source.start(0);
  });
}

async function renderKitRack(plan, minimum, noteEnd, schedule) {
  const frames = Math.max(minimum,noteEnd+Math.ceil(plan.tail*SYNTH_RATE));
  // Reserve extra frames for compensated rack latency, then crop them.
  const ctx = new OfflineAudioContext(2,frames+Math.ceil(.1*SYNTH_RATE),SYNTH_RATE);
  const slots = await prepareKitEffects(ctx,plan);
  const inputs = {instrument:ctx.createGain(), transient:ctx.createGain(), noise:ctx.createGain()};
  const graph = buildSynthRoute(ctx,inputs,plan.route,slots);
  try {
    schedule(ctx,inputs);
    graph.output.connect(ctx.destination);
    const result = await ctx.startRendering();
    const start = Math.round(graph.latency*SYNTH_RATE);
    if (start+frames>result.length) throw new Error("Insufficient synth latency allowance.");
    const channels = [0,1].map(c=>result.getChannelData(c).subarray(start,start+frames));
    return trimKitTail(channels,minimum);
  } finally { graph.dispose(); }
}

// Apply the root player's level and edge ramps to an export-owned buffer.
// Never edit the cache or use a degree shortened for live gate playback.
async function kitSource(plan, midi, patch) {
  const frames = Math.ceil(patch.length*SYNTH_RATE);
  if (!Number.isSafeInteger(frames) || frames<1 || frames>300*SYNTH_RATE)
    throw new Error("Invalid synth envelope length.");
  const render = plan.engine === "fm" ? renderFmNote : renderPrettyNote;
  const [buffer] = await render(patch,midi,frames);
  const attack = Math.min(.001*SYNTH_RATE,frames/4), fade = Math.min(.008*SYNTH_RATE,frames/4);
  for (let c=0;c<buffer.numberOfChannels;c++) {
    const samples = buffer.getChannelData(c);
    for (let i=0;i<frames;i++) samples[i] *= .24*Math.min(1,i/attack,(frames-1-i)/fade);
  }
  return buffer;
}

function saveKitWav(files,path,channels) {
  let peak = 0;
  for (const samples of channels) {
    for (let i=0;i<samples.length;i++) peak=Math.max(peak,Math.abs(samples[i]));
  }
  if (!Number.isFinite(peak)) throw new Error("Invalid audio output for "+path);
  const bytes = encodeWav(channels,SYNTH_RATE,peak > 1 ? .99/peak : 1);
  // Keep completed files as immutable Blob parts, not live PCM banks.
  files.push({name:"audio/"+path+".wav",data:new Blob([bytes]),crc:crc32(bytes)});
}

async function exportSynthKit(plan,files,progress) {
  const {engine,patch,root,notes} = plan;
  const begin = files.length;
  const names = synthLayers(patch);
  const bare = engine==="fm" && patch.carrierVolume && (patch.harmony1Volume || patch.harmony2Volume);
  const needle = patch.transientSource === 7;
  const total = notes.length + (bare ? 1 : 0) + (needle ? 4 : 0);
  const save = (path,channels) => saveKitWav(files,"synth/"+path,channels);
  function saveTransient(base,samples,variant=1) {
    let end=samples.length;
    while (end && Math.abs(samples[end-1])<1/65536) end--;
    if (!end) return;
    const suffix = needle ? "needle-drop-"+variant : "transient";
    save("layers/"+base+"-"+suffix,[samples.subarray(0,end+480)]);
  }
  async function note(midi,index,withoutHarmony=false) {
    const label = synthPitchLabel(midi);
    const base = engine+"-"+label+(midi===root?"-root":"");
    progress("Synth "+(index+1)+" / "+total+" • "+label);
    await new Promise(resolve=>setTimeout(resolve,16));
    const source = await kitSource(plan,midi,withoutHarmony
      ? {...patch,harmony1Volume:0,harmony2Volume:0} : patch);
    const dry = new Float32Array(source.length);
    names.forEach((name,i)=>{
      const samples = source.getChannelData(i);
      for (let j=0;j<dry.length;j++) dry[j]+=samples[j];
      if (midi===root && !withoutHarmony && name!=="instrument") {
        if (name==="transient") saveTransient(base,samples);
        else save("layers/"+base+"-"+name,[samples]);
      }
    });
    if (!withoutHarmony) save("dry/"+base+"-dry",[dry]);
    const wet = plan.processed ? await wetKitNote(plan,source) : [dry,dry];
    save(withoutHarmony ? "layers/"+base+"-no-harmonies-wet" : "wet/"+base+"-wet",wet);
  }
  const order = [root,...notes.filter(n=>n!==root)];
  for (let i=0;i<order.length;i++) await note(order[i],i);
  if (bare) await note(root,order.length,true);
  // The first strike is identical to the pitched root. The other four
  // change only the surface detail, preserving the timing of the gesture.
  if (needle) {
    for (let variant=2; variant<=5; variant++) {
      progress("Needle Drop "+variant+" / 5");
      const voice = {...patch,noiseSource:0,needleVariant:variant-1};
      const source = await kitSource(plan,root,voice);
      saveTransient(engine+"-"+synthPitchLabel(root)+"-root",source.getChannelData(1),variant);
    }
  }
  return files.length-begin;
}
