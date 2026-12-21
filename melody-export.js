// Capture one take before the first async render. Both cuts use the same
// chance decisions, including the two attacks in a split cell.
function planMelodyKit(synth) {
  const tempo = timing("tempo"), swing = timing("swing");
  const clock = stepTiming(tempo,swing);
  const root = pitchedRoot(), scale = projectScaleSteps(timing("scale"));
  const bars = arpLoopBars();
  const steps = bars * STEPS_PER_BAR;
  const rack = (parameterState["arp.tone"] ?? true) ? null : synth || planSynthKit();
  const phrases = [];
  for (let phrase=1; phrase<=4; phrase++) {
    const events = [],decisions=new Map();
    const passes=performanceTimeline(phrase,steps);
    for (let step=0; step<steps*passes.length; step++) {
      const local=step%steps;
      if(!local)decisions.clear();
      const notes = arpToneEvents({phrase,pattern:false},local,steps,root,scale,true,passes[Math.floor(step/steps)][local]??{});

      for (const note of notes) {
        if(!compositionChance(phrase,0,decisions,note,local))continue;
        const start = note.part ? clock.stepTime(step)+(clock.stepTime(step+1)-clock.stepTime(step))*note.offset : clock.stepTime(step+note.offset);
        const gateSeconds = arpGateSeconds(step,note,clock.secondsPerStep,swing);
        const prior = events.at(-1);
        // Now that chance has resolved, only actual attacks interrupt a tie.
        if (prior && !note.part && !note.polyphonic) prior.gateSeconds = Math.min(prior.gateSeconds,start-prior.start);
        events.push({...note,partGain:ideaLevel(note.levelKey),start,gateSeconds,bar:Math.floor(step/STEPS_PER_BAR)});
      }
    }
    const take = events.filter(e=>e.gateSeconds>0);
    if (take.length) phrases.push({phrase,events:take,bars:bars*passes.length});
  }
  return {tempo,bars,barTime:clock.stepTime(STEPS_PER_BAR),phrases,rack};
}

// One export-owned buffer per pitch, long enough for its longest occurrence.
async function melodySources(rack,events) {
  const lengths = new Map(), buffers = new Map();
  for (const e of events) {
    const seconds = Math.min(rack.patch.length,e.gateSeconds);
    lengths.set(e.midiNote,Math.max(lengths.get(e.midiNote)||0,Math.ceil(seconds*SYNTH_RATE)));
  }
  const render = rack.engine==="fm" ? renderFmNote : renderPrettyNote;
  for (const [midi,frames] of lengths) {
    const [buffer] = await render(rack.patch,midi,frames);
    buffers.set(midi,buffer);
  }
  return buffers;
}

async function melodyCut(plan,events,buffers,offset,length) {
  const {rack} = plan;
  const end = Math.max(...events.map(e=>e.start-offset+Math.min(e.gateSeconds,rack?.patch.length ?? Infinity)));
  const noteEnd = Math.round(end*SYNTH_RATE);
  const minimum = Math.max(Math.round(length*SYNTH_RATE),noteEnd);
  if (!rack) {
    const frames = Math.max(minimum,noteEnd+Math.ceil(ARP_REFLECTION_RELEASE*SYNTH_RATE));
    const ctx = new OfflineAudioContext(2,frames,SYNTH_RATE);
    const mix=createIdeaMix(ctx,{instrument:ctx.destination});
    for (const e of events) {
      connectArpVoice(ctx,mix.route(e.levelKey,e.partGain).instrument,e,e.start-offset,null,null,e.gateSeconds);
    }
    const result = await ctx.startRendering();
    return trimKitTail([result.getChannelData(0),result.getChannelData(1)],minimum);
  }
  return renderKitRack(rack,minimum,noteEnd,(ctx,inputs)=>{
    const bank = {patch:rack.patch,stats:{hits:0},read:midi=>buffers.get(midi)};
    const mix=createIdeaMix(ctx,inputs);
    const player = createSynthPlayer(bank,ctx,null,inputs,new Map());
    for (const e of events) player.play(e.midiNote,e.start-offset,e.gateSeconds,e.volumeMultiplier,undefined,false,!!e.part||e.polyphonic,mix.route(e.levelKey,e.partGain));
  });
}

async function exportMelodyKit(plan,files,progress) {
  const begin = files.length;
  const {rack,tempo,bars,barTime} = plan;
  for (const {phrase,events,bars=plan.bars} of plan.phrases) {
    progress("M"+phrase+" phrase");
    const prefix = "melody/M"+phrase+"-"+(rack?.engine ?? "arpTone")+"-"+tempo+"bpm-";
    const buffers = rack ? await melodySources(rack,events) : null;
    const full = await melodyCut(plan,events,buffers,0,bars*barTime);
    saveKitWav(files,prefix+"full",full);
    for (let bar=0; bar<bars; bar++) {
      const notes = events.filter(e=>e.bar===bar);
      if (!notes.length) continue;
      progress("M"+phrase+" bar "+(bar+1));
      await new Promise(resolve=>setTimeout(resolve,10));
      const channels = bars===1 ? full : await melodyCut(plan,notes,buffers,bar*barTime,barTime);
      saveKitWav(files,prefix+"bar"+String(bar+1).padStart(2,"0"),channels);
    }
  }
  return files.length-begin;
}
