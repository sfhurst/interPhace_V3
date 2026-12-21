// Freeze both patches before the first asynchronous export task.
function planBedHarmony(melody) {
  if (!parameterState["drone.harmonyFollow"] || !parameterState.arpPlayback ||
      !DISPLAY_RECIPES["iP-b2-p1"].channelGain("mixer.arpSynth")) return;
  const source=playback.bedExportSource();
  if (source.soloPart==="melody") return;
  const chords=[];
  let period;
  if (source.pattern) {
    const clock=stepTiming(timing("tempo"),timing("swing"));
    const key=ideaLevelKey(source.phrase,"harmony");
    if (!ideaLevel(key)) return;
    period=clock.stepTime(ideaSize());
    for(let i=0;i<ideaSize();i++){
      for(const note of ideaEvents(source.phrase,i,pitchedRoot(),projectScaleSteps(timing("scale")))){
        if(note.part!=="harmony" || !note.volumeMultiplier)continue;
        const start=clock.stepTime(i)+(clock.stepTime(i+1)-clock.stepTime(i))*note.offset;
        addBedHarmony(chords,start,note.originStep,note.midiNote,key);
      }
    }
  } else {
    const kit=melody??planMelodyKit();
    const take=kit.phrases.find(p=>p.phrase===source.phrase);
    if (!take) return;
    period=take.bars*kit.barTime;
    for(const note of take.events){
      if(note.part!=="harmony" || !note.partGain || !note.volumeMultiplier)continue;
      const pass=Math.floor(note.bar/kit.bars);
      addBedHarmony(chords,note.start,pass*kit.bars*16+note.originStep,note.midiNote,note.levelKey);
    }
  }
  if(chords.length)return {chords,period};
}

function planBedLoops(selection, drums, melody) {
  let kicks;
  function duckPlan(name) {
    const amount = parameterState[name+".ducking"] ?? 0;
    if (!amount || !DISPLAY_RECIPES["iP-b2-p1"].channelGain(drumMixerKey(1))) return;
    if (!kicks) {
      const kit = drums?.tracks.some(t=>t.index===0) ? drums : planDrumKit(["kick"]);
      const track = kit.tracks.find(t=>t.index===0);
      kicks = {period:kit.seconds*kit.bars, tempo:kit.tempo,
        hits:track.events.map(e=>({time:e.bar*kit.seconds+e.time,strength:e.strength}))};
    }
    if (kicks.hits.length) return {...kicks,amount};
  }
  const channels = BED_SOURCES.map(bedChannel);
  const linked = parameterState.droneNoiseOpposedOrbit ?? true;
  const depth = bedOrbitDepth(channels, linked);
  return channels.filter(ch => selection.includes(ch.name)).map(channel => {
    const length = DISPLAY_RECIPES[channel.phace + "-b6-p1"].sliders[0];
    const seconds = BED_EXPORT_SECONDS[parameterState[length.key]] ?? BED_EXPORT_SECONDS[length.value];
    const values = channel.sliders.map(s => parameterState[s.key] ?? s.value);
    return {name:channel.name, direction:channel.direction, seconds, depth, duck:duckPlan(channel.name),
      harmony:channel.name==="drone"?planBedHarmony(melody):undefined,
      state:bedVoiceState(channel, values, linked)};
  });
}

async function exportBedLoop(plan, progress) {
  const report = pct => progress(plan.name + " • " + plan.seconds + " s • " + pct + "%");
  const file = result => ({...result, name:"audio/" + plan.name + "/" + plan.name + "-loop-" + plan.seconds + "s.wav"});
  report(0);
  if (location.protocol === "file:" || typeof Worker === "undefined") {
    return file(await renderBedLoop(plan, report, true));
  }
  // Render sequentially. Termination releases each bank before the next starts.
  const worker = new Worker("./bed-export.js");
  try {
    return file(await new Promise((resolve, reject) => {
      worker.onmessage = ({data}) => {
        if (data.error) reject(new Error(data.error));
        else if (data.data) resolve(data);
        else report(data.percent);
      };
      worker.onerror = event => reject(new Error(event.message || "Unable to load loop renderer."));
      worker.postMessage(plan);
    }));
  } finally {
    worker.terminate();
  }
}

// Interpolate the stereo panner gains between control points so the
// orbit never steps abruptly at a processing block boundary.
function orbitGains(plan, t) {
  const phase = 2*Math.PI*(.010+.045*plan.depth)*t;
  const pan = plan.direction*bedOrbitPan(plan.depth,t,phase);
  const angle = Math.abs(pan)*Math.PI/2;
  const cross = Math.sin(angle), direct = Math.cos(angle);
  return pan > 0 ? [direct,0,cross,1] : [1,cross,0,direct];
}

function panBedBlock(left, right, start, end) {
  const delta = start.map((v,i) => (end[i]-v)/left.length);
  for (let i=0; i<left.length; i++) {
    const l=left[i], r=right[i];
    left[i] = l*(start[0]+i*delta[0]) + r*(start[1]+i*delta[1]);
    right[i] = l*(start[2]+i*delta[2]) + r*(start[3]+i*delta[3]);
  }
}

// Crossfade the continuation into the first second. The sample following
// the last exported frame is now exactly the first sample of the file.
// Positive correlation compensation avoids a level rise on sustained notes.
function joinBedLoop(channels, frames, overlap) {
  let energy = 0, dot = 0;
  for (const c of channels) {
    for (let i = 0; i < overlap; i++) {
      const a = c[frames+i], b = c[i];
      energy += a*a + b*b;
      dot += a*b;
    }
  }
  const correlation = energy ? Math.max(0, 2*dot/energy) : 0;
  for (let i = 0; i < overlap; i++) {
    const t = i/(overlap-1);
    const angle = t*t*(3-2*t)*Math.PI/2;
    const a = Math.cos(angle), b = Math.sin(angle);
    const norm = Math.sqrt(1 + 2*a*b*correlation);
    for (const c of channels) c[i] = (a*c[frames+i] + b*c[i])/norm;
  }
}

// Apply after the seam blend so the opening kick remains precisely on time.
// Prime the envelope with the end of the file for seamless repeated playback.
function duckBedLoop(channels, rate, duck) {
  if (!duck) return;
  const frames = channels[0].length, changes = [];
  for (let t=0;t<frames/rate;t+=duck.period) for (const hit of duck.hits) {
    const start = Math.round((t+hit.time)*rate);
    if (start>=frames) continue;
    const env = bedDuckEnvelope(duck.amount,hit.strength,duck.tempo);
    changes.push([start,env.floor,env.attack],[(start+Math.round(env.hold*rate))%frames,1,env.recovery]);
  }
  if (!changes.length) return;
  changes.sort((a,b)=>a[0]-b[0]);
  let gain=1, goal=1, decay=0;
  for (const offset of [-frames,0]) {
    let prev=offset;
    for (const [at,target,tau] of changes) {
      const end=Math.min(frames,at+offset);
      if (offset) gain=goal+(gain-goal)*Math.pow(decay,end-prev);
      else for (let i=prev;i<end;i++) {
        channels[0][i]*=gain;
        channels[1][i]*=gain;
        gain=goal+(gain-goal)*decay;
      }
      prev=end; goal=target; decay=Math.exp(-1/(rate*tau));
    }
    if (offset) gain=goal+(gain-goal)*Math.pow(decay,-prev);
    else for (let i=prev;i<frames;i++) {
      channels[0][i]*=gain;
      channels[1][i]*=gain;
      gain=goal+(gain-goal)*decay;
    }
  }
}

async function renderBedLoop(plan, report, yieldToUI = false) {
  const rate = 48000, frames = rate*plan.seconds, overlap = rate, warmup = rate;
  const total = warmup+frames+overlap;
  let frame = 0, Processor;
  registerBedProcessors(class { constructor(){ this.port = {}; } }, (name, Type) => {
    if (name === "interphace-live-" + plan.name) Processor = Type;
  }, rate, () => frame);
  const voice = new Processor({processorOptions:{state:plan.state}});
  const output = [new Float32Array(frames+overlap), new Float32Array(frames+overlap)];
  const block = [new Float32Array(1024), new Float32Array(1024)];
  let last = -1, nextYield = 0, gains = orbitGains(plan, 0);
  let chordIndex=0, cycle=0;
  while (frame < total) {
    if(plan.harmony){
      const {chords,period}=plan.harmony;
      while(cycle*period+chords[chordIndex].time+.09 <= (frame-warmup)/rate){
        voice.port.onmessage({data:{type:"harmony",notes:chords[chordIndex].notes}});
        if(++chordIndex===chords.length){cycle++;chordIndex=0}
      }
    }
    const size = Math.min(block[0].length, total-frame);
    const pair = size === block[0].length ? block : block.map(c => c.subarray(0,size));
    voice.process([], [pair]);
    if (plan.depth) {
      const next = orbitGains(plan, (frame+size)/rate);
      panBedBlock(pair[0], pair[1], gains, next);
      gains = next;
    }
    if (frame+size > warmup) {
      const from = Math.max(0,warmup-frame);
      for (let i=0;i<2;i++) output[i].set(pair[i].subarray(from),frame+from-warmup);
    }
    frame += size;
    const percent = Math.floor(96*frame/total);
    if (percent !== last) report(last=percent);
    if (yieldToUI && performance.now() >= nextYield) {
      await new Promise(resolve => setTimeout(resolve, 0));
      nextYield = performance.now()+16;
    }
  }
  joinBedLoop(output, frames, overlap);
  const channels = output.map(c => c.subarray(0,frames));
  duckBedLoop(channels, rate, plan.duck);
  let peak = 0;
  for (const channel of channels) {
    for (let i=0;i<frames;i++) peak = Math.max(peak, Math.abs(channel[i]));
  }
  if (!Number.isFinite(peak)) throw new Error("Invalid " + plan.name + " signal.");
  report(98);
  const data = encodeWav(channels, rate, peak > 1 ? .99/peak : 1);
  const crc = crc32(data);
  report(100);
  return {data, crc};
}

if (typeof importScripts === "function") {
  importScripts("./bed-processors.js", "./wav-export.js", "./project-zip.js");
  self.onmessage = async ({data}) => {
    try {
      const result = await renderBedLoop(data, percent => self.postMessage({percent}));
      self.postMessage(result, [result.data.buffer]);
    } catch (error) {
      self.postMessage({error:error.message || "Loop render failed."});
    }
  };
}
