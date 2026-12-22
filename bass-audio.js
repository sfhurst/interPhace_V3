// One persistent monophonic voice. No per-note nodes, workers or cached samples.
const BASS_OUTPUT_LEVEL = .52;

function bassLoopRange(location) {
  const loop=Math.min(visibleBars(),bassValue("loopLength"));
  const page=/^bP-b2-p([12])$/.exec(location);
  const window=page?bassWindow(Number(page[1])):{start:0,bars:loop};
  const count=Math.min(window.bars,loop-window.start);
  return {first:window.start*16,length:Math.max(1,count)*16,enabled:count>0};
}

function createBassLoopReader(readRange) {
  let loop={...readRange(),start:0},previous=loop;
  return step=>{
    while(step>=loop.start+loop.length){
      previous=loop;
      loop={...readRange(),start:loop.start+loop.length};
    }
    const current=step<loop.start?previous:loop;
    return {localStep:current.first+step-current.start,
      remaining:current.start+current.length-step,enabled:current.enabled};
  };
}

// Arrangement bar assignments select a stored bass source bar, independent
// of the audition loop length. Empty rows are rests.
function sequenceBassPosition(sequence,step) {
  const offset=step%16;
  const entry=sequence.at(Math.floor(step/16)).lanes[IP_SEQUENCE_BASS_LANE];
  const match=/^B([1-8])$/.exec(entry?.value);
  return {localStep:match?(Number(match[1])-1)*16+offset:0,remaining:16-offset,enabled:Boolean(match)};
}

function bassGateSteps(local,remaining,note) {
  const length=Math.min(BASS_LENGTHS[note[1]],remaining);
  for(let offset=1;offset<length;offset++)
    if(bassNote(bassTimeSlot(local+offset)))return offset;
  return length;
}

// Time-domain envelope shared by the Web Audio automation and tests.
function bassEnvelope(gate,attackMs,decayMs,sustainPercent,releaseMs) {
  const attack=Math.min(Math.max(.003,attackMs/1000),gate*.5);
  const decay=Math.max(.005,decayMs/1000);
  const sustain=sustainPercent/100;
  const decayEnd=Math.min(gate,attack+decay);
  const level=1-(1-sustain)*Math.min(1,(decayEnd-attack)/decay);
  return {attack,decayEnd,level,sustain,release:Math.max(.008,releaseMs/1000)};
}

// Values at a future retrigger are computed from the scheduled note, not
// AudioParam.value (which is the current rendering value, not the future one).
function bassAmpAt(note,time) {
  if(!note||time>=note.off+note.env.release)return 0;
  const {at,off,env,startLevel}=note;
  if(time<=at)return startLevel;
  if(time<at+env.attack)return startLevel+(1-startLevel)*(time-at)/env.attack;
  if(time<at+env.decayEnd)return 1+(env.level-1)*(time-at-env.attack)/(env.decayEnd-env.attack);
  if(time<=off)return env.level;
  return env.level*Math.max(0,1-(time-off)/env.release);
}
function bassFilterAt(note,time) {
  if(!note||time>=note.at+note.env.decayEnd)return 0;
  const {at,env,filterStart,filterPeak}=note;
  if(time<=at)return filterStart;
  if(time<at+env.attack)return filterStart+(filterPeak-filterStart)*(time-at)/env.attack;
  return filterPeak*(1-(time-at-env.attack)/(env.decayEnd-env.attack));
}
function bassFrequencyAt(note,time,fallback) {
  if(!note)return fallback;
  if(!note.glide||time>=note.at+note.glide)return note.hz;
  return note.fromHz*(note.hz/note.fromHz)**Math.max(0,(time-note.at)/note.glide);
}

function bassDriveCurve() {
  const curve=new Float32Array(2049);
  for(let i=0;i<curve.length;i++){
    const x=i/(curve.length-1)*2-1;
    curve[i]=Math.tanh(x*1.5)/Math.tanh(1.5);
  }
  return curve;
}

function createBassAudition(context,clock,location) {
  const mixer=DISPLAY_RECIPES["iP-b2-p1"];
  const gain=()=>context.createGain();
  const filter=context.createBiquadFilter();filter.type="lowpass";
  const pre=gain(),shaper=context.createWaveShaper(),post=gain(),amp=gain(),duck=gain(),level=gain(),master=gain();
  shaper.curve=bassDriveCurve();
  const lane=clock.sequence?.gate(IP_SEQUENCE_BASS_LANE);
  const output=clock.output ?? context.destination;
  filter.connect(pre).connect(shaper).connect(post).connect(amp).connect(duck).connect(level).connect(master).connect(lane??output);
  if(lane)lane.connect(output);
  const initialHz=440*2**((bassRoot()-69)/12);
  const now=context.currentTime;
  amp.gain.setValueAtTime(0,now);
  duck.gain.value=1;level.gain.value=0;filter.detune.setValueAtTime(0,now);
  const oscillators=["sine","triangle","sawtooth"].map(type=>{
    const oscillator=context.createOscillator(),volume=gain();
    oscillator.type=type;oscillator.frequency.setValueAtTime(initialHz,now);
    volume.gain.value=0;oscillator.connect(volume).connect(filter);
    oscillator.start();return {oscillator,volume};
  });
  let lastNote,stopped=false,duckAmount=0;
  const previous=new Map();
  function smooth(param,value,now) {
    if(previous.get(param)===value)return;
    if(!previous.has(param))param.setValueAtTime(value,now);
    else param.setTargetAtTime(value,now,.012);
    previous.set(param,value);
  }

  function sync(now) {
    const sub=bassValue("voice.sub")/100,harm=bassValue("voice.harmonics")/100,shape=bassValue("voice.shape")/100;
    smooth(oscillators[0].volume.gain,.65*sub,now);
    smooth(oscillators[1].volume.gain,.35*harm*(1-shape),now);
    smooth(oscillators[2].volume.gain,.35*harm*shape,now);
    smooth(filter.frequency,bassValue("synthesis.cutoff"),now);
    smooth(filter.Q,.5+7*bassValue("synthesis.resonance")/60,now);
    const drive=1+3*bassValue("synthesis.drive")/60;
    smooth(pre.gain,drive,now);
    smooth(post.gain,BASS_OUTPUT_LEVEL/Math.sqrt(drive),now);
    smooth(level.gain,mixer.channelGain("mixer.bass"),now);
  }

  function noteOn(midi,at,off,intendedOff,now) {
    const hz=440*2**((midi-69)/12),gate=off-at;
    // A new attack on a separated or just-touching note lands at its pitch
    // immediately. Only an intentional overlap requests portamento.
    const legato=Boolean(lastNote&&lastNote.intendedOff>at+1e-6);
    const glide=legato?Math.min(gate,bassValue("voice.glide")/1000):0;
    const fromHz=glide?bassFrequencyAt(lastNote,at,initialHz):hz;
    for(const {oscillator} of oscillators){
      const f=oscillator.frequency;
      f.cancelAndHoldAtTime(at);
      f.setValueAtTime(fromHz,at); // Never interpolate into the attack early.
      if(glide&&fromHz!==hz)f.exponentialRampToValueAtTime(hz,at+glide);
    }
    const env=bassEnvelope(gate,bassValue("envelope.attack"),bassValue("envelope.decay"),
      bassValue("envelope.sustain"),bassValue("envelope.release"));
    const a=amp.gain;
    // Retrigger separated notes with the preceding tail tapered into the
    // onset. The attack itself starts at the exact scheduled clock time.
    const fadeStart=Math.max(now,at-.004);
    let startLevel=bassAmpAt(lastNote,at);
    if(!legato){
      const tail=bassAmpAt(lastNote,fadeStart);
      a.cancelAndHoldAtTime(fadeStart);
      a.setValueAtTime(tail,fadeStart);
      a.linearRampToValueAtTime(0,at);
      startLevel=0;
    }else a.cancelAndHoldAtTime(at);
    a.setValueAtTime(startLevel,at);
    a.linearRampToValueAtTime(1,at+env.attack);
    a.linearRampToValueAtTime(env.level,at+env.decayEnd);
    a.setValueAtTime(env.level,off);
    a.linearRampToValueAtTime(0,off+env.release);

    const mod=filter.detune,filterStart=legato?bassFilterAt(lastNote,at):0;
    const filterPeak=2400*bassValue("synthesis.filterEnvelope")/100;
    mod.cancelAndHoldAtTime(at);
    mod.setValueAtTime(filterStart,at);
    mod.linearRampToValueAtTime(filterPeak,at+env.attack);
    mod.linearRampToValueAtTime(0,at+env.decayEnd);
    lastNote={at,off,intendedOff,env,startLevel,filterStart,filterPeak,fromHz,hz,glide};
  }

  const readPosition=clock.sequence?step=>sequenceBassPosition(clock.sequence,step):createBassLoopReader(()=>bassLoopRange(location));
  const auditionVoice=!clock.sequence&&/^bP-b4-/.test(location);
  const lookAhead=createStepLookahead(clock,(step,at,now)=>{
    if(at<now||mixer.channelGain("mixer.bass")===0)return;
    const pos=readPosition(step);
    if(!pos.enabled)return;
    const local=pos.localStep;
    let note=bassNote(bassTimeSlot(local));
    if(!note&&auditionVoice&&local%4===0) {
      // A blank pattern should still allow immediate patch design.
      const range=bassLoopRange(location);
      let empty=true;
      for(let i=0;i<range.length;i++)
        if(bassNote(bassTimeSlot(range.first+i))){empty=false;break;}
      if(empty)note=[1,3];
    }
    if(!note)return;
    const length=bassGateSteps(local,pos.remaining,note);
    const intendedLength=Math.min(BASS_LENGTHS[note[1]],pos.remaining);
    noteOn(bassMidi(note[0]),at,clock.stepTime(step+length),clock.stepTime(step+intendedLength),now);
  });

  function scheduleDucking(now) {
    const amount=bassValue("ducking"),hits=clock.bassKicks;
    if(!amount&&duckAmount){
      duck.gain.cancelAndHoldAtTime(now);duck.gain.setTargetAtTime(1,now,.012);
    }
    duckAmount=amount;
    if(!hits?.length)return;
    hits.sort((a,b)=>a.time-b.time);
    while(hits.length&&hits[0].time<=now+NOTE_LOOKAHEAD_SECONDS){
      const {time,strength}=hits.shift();
      if(!amount||!mixer.channelGain(drumMixerKey(1)))continue;
      const env=bedDuckEnvelope(amount,strength,clock.tempo),at=Math.max(time,now);
      duck.gain.setTargetAtTime(env.floor,at,env.attack);
      duck.gain.setTargetAtTime(1,at+env.hold,env.recovery);
    }
  }
  function schedule(){
    if(stopped)return;
    const now=context.currentTime;
    sync(now);scheduleDucking(now);lookAhead(now,clock.position());
  }
  function stop(){
    if(stopped)return;
    stopped=true;
    const now=context.currentTime,end=now+STOP_FADE_SECONDS;
    // Discard future note automation; a separate master fade prevents
    // an impending attack during Stop, without resetting oscillator phase.
    amp.gain.cancelAndHoldAtTime(now);
    for(const {oscillator} of oscillators)oscillator.stop(end);
    fadeStopBus(context,master,()=>{
      for(const {oscillator,volume} of oscillators){oscillator.disconnect();volume.disconnect();}
      for(const node of [filter,pre,shaper,post,amp,duck,level])node.disconnect();
      lane?.disconnect();
    });
  }
  return {schedule,stop,readPosition};
}
