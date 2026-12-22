// Run from project root. Verify real recipes, loop and Web Audio scheduling
// using a mock audio graph (does not claim to render audible browser samples).
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const scripts=[...fs.readFileSync("index.html","utf8").matchAll(/<script src="\.\/([^"]+)"/g)].map(x=>x[1]);
const shell={dataset:{displayLocation:"bP-b4-p1"}};
const ctx=vm.createContext({assert,console,structuredClone,window:{addEventListener(){},matchMedia(){return {matches:false,addEventListener(){}}}},
  document:{documentElement:{dataset:{}},addEventListener(){},querySelectorAll(){return []},getElementById(){return shell}},
  clearTimeout,setTimeout,setInterval,clearInterval,requestAnimationFrame:()=>1,cancelAnimationFrame(){},performance,localStorage:{setItem(){}}});
for(const script of scripts){
  let code=fs.readFileSync(script,"utf8");
  if(script==="display.js")code=code.replace(/\nstart\(\);\s*$/,"\n");
  vm.runInContext(code,ctx,{filename:script});
}
vm.runInContext(`
indexSliderReadouts();
const readout=(key,value)=>{
  const slider=sliderDefinitions.get("bass."+key);
  return sliderValueText(slider,value,{});
};
for(const key of ["pattern.density","pattern.variety","pattern.syncopation","voice.sub","voice.harmonics","envelope.sustain","synthesis.filterEnvelope"]){
  assert.equal(readout(key,35),"35%");
  const slider=sliderDefinitions.get("bass."+key);
  assert.equal(slider.min,0);assert.equal(slider.max,100);assert.equal(slider.step,1);
}
assert.equal(readout("voice.shape",0),"TRI");
assert.equal(readout("voice.shape",50),"50%");
assert.equal(readout("voice.shape",100),"SAW");
for(const [key,value,text] of [["synthesis.resonance",5,"8%"],["synthesis.drive",10,"17%"]]){
  const slider=sliderDefinitions.get("bass."+key);
  assert.equal(slider.min,0);assert.equal(slider.max,60);assert.equal(slider.value,value);
  assert.equal(readout(key,value),text);assert.equal(readout(key,0),"0%");assert.equal(readout(key,60),"100%");
}
assert.equal(readout("envelope.attack",0),"3 ms");assert.equal(readout("envelope.attack",5),"5 ms");
assert.equal(readout("voice.glide",65),"65 ms");assert.equal(readout("pattern.length",3),"1/4");
playback={sessionMute(){return false;}};
class Param{
 constructor(value=0){this.value=value;this.events=[];}
 setValueAtTime(v,t){this.events.push(["set",v,t]);this.value=v;return this;}
 setTargetAtTime(v,t,c){this.events.push(["target",v,t,c]);this.value=v;return this;}
 linearRampToValueAtTime(v,t){this.events.push(["linear",v,t]);this.value=v;return this;}
 exponentialRampToValueAtTime(v,t){this.events.push(["exp",v,t]);this.value=v;return this;}
 cancelScheduledValues(t){this.events.push(["cancel",t]);return this;}
 cancelAndHoldAtTime(t){this.events.push(["hold",t]);return this;}
}
class Node{
 constructor(type){this.type=type;this.gain=new Param(1);this.frequency=new Param(440);this.detune=new Param();this.Q=new Param();this.out=[];}
 connect(n){this.out.push(n);return n;}
 disconnect(){this.out=[];}
 start(){this.started=true;}
 stop(t){this.stopped=t;}
}
const ctx={
 currentTime:0,state:"running",nodes:[],destination:new Node("destination"),
 createGain(){return this.node("gain");},createBiquadFilter(){return this.node("filter");},
 createWaveShaper(){return this.node("shape");},createOscillator(){return this.node("osc");},
 node(type){const n=new Node(type);this.nodes.push(n);return n;}
};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+" != "+b);
let env=bassEnvelope(.5,5,180,80,100);
near(env.attack,.005);near(env.level,.8);near(env.release,.1);
env=bassEnvelope(.05,200,600,0,10);near(env.attack,.025);near(env.level,1-.025/.6);
assert.ok(bassDriveCurve().every(v=>Number.isFinite(v)&&Math.abs(v)<=1));
parameterState["bass.loopLength"]=8;
assert.equal(bassLoopRange("bP-b1-p1").length,128);
assert.equal(bassLoopRange("bP-b2-p2").first,64);
assert.equal(bassLoopRange("bP-b2-p2").length,64);
compactScreen.matches=true;
assert.equal(bassLoopRange("bP-b1-p1").length,64);
assert.equal(bassLoopRange("bP-b2-p2").first,32);
compactScreen.matches=false;
bassWriteNote(1,3,7);bassWriteNote(33,5,3);bassWriteNote(65,1,1);bassWriteNote(97,4,3);
assert.equal(bassGateSteps(0,128,bassNote(1)),4);
assert.equal(bassGateSteps(0,2,bassNote(1)),2);
const clock={...stepTiming(120,50,.22),tempo:120,startAt:.22,bassKicks:[],
  position(){let step=0;if(ctx.currentTime<.22)return null;while(this.stepTime(step+1)<=ctx.currentTime)step++;
    return {step};}};
const engine=createBassAudition(ctx,clock,"bP-b1-p1");
const oscillators=ctx.nodes.filter(n=>["sine","triangle","sawtooth"].includes(n.type));
assert.equal(oscillators.length,3);
assert.ok(oscillators.every(n=>n.started));
const [pre,post,amp,duck,level,master]=ctx.nodes.filter(n=>n.type==="gain").slice(0,6);
const filter=ctx.nodes.find(n=>n.type==="lowpass");
ctx.currentTime=.13;engine.schedule();
const expectedHz=440*2**((bassMidi(3)-69)/12);
near(oscillators[0].frequency.events[0][1],440*2**((bassRoot()-69)/12));
near(oscillators[0].frequency.events[0][2],0);
near(oscillators[0].frequency.events.at(-1)[1],expectedHz);
assert.ok(amp.gain.events.some(e=>e[0]==="set"&&e[1]===.8&&Math.abs(e[2]-clock.stepTime(4))<1e-6));
assert.ok(amp.gain.events.some(e=>e[0]==="set"&&e[1]===0&&Math.abs(e[2]-clock.stepTime(0))<1e-6));
assert.ok(filter.detune.events.some(e=>e[0]==="set"&&e[1]===0&&Math.abs(e[2]-clock.stepTime(0))<1e-6));
assert.ok(amp.gain.events.filter(e=>e[0]==="linear"&&e[1]>0).every(e=>e[2]>clock.stepTime(0)),"no attack before the first note");
assert.ok(oscillators[0].frequency.events.some(e=>e[0]==="set"&&e[1]===expectedHz&&e[2]===clock.stepTime(0)),"first pitch anchored on clock");
near(level.gain.value,1);
parameterState["bass.voice.sub"]=25;parameterState["bass.voice.harmonics"]=80;parameterState["bass.voice.shape"]=100;
parameterState["bass.synthesis.cutoff"]=900;parameterState["bass.synthesis.resonance"]=40;
parameterState["bass.synthesis.drive"]=60;parameterState["bass.synthesis.filterEnvelope"]=100;
parameterState["bass.voice.glide"]=150;parameterState["bass.envelope.attack"]=20;
parameterState["bass.envelope.decay"]=60;parameterState["bass.envelope.sustain"]=45;parameterState["bass.envelope.release"]=200;
parameterState["mixer.bass"]=-6;parameterState["bass.ducking"]=50;
clock.bassKicks.push({time:.7,strength:1});
ctx.currentTime=.64;engine.schedule();
near(oscillators[0].out[0].gain.value,.65*.25);
near(oscillators[1].out[0].gain.value,0);
near(oscillators[2].out[0].gain.value,.35*.8);
near(filter.frequency.value,900);near(filter.Q.value,.5+7*40/60);
near(pre.gain.value,4);near(post.gain.value,BASS_OUTPUT_LEVEL/2);
near(level.gain.value,10**(-6/20));
assert.ok(duck.gain.events.some(e=>e[0]==="target"&&e[1]<1));
assert.ok(oscillators[0].frequency.events.some(e=>e[0]==="exp"&&Math.abs(e[2]-(clock.stepTime(4)+.15))<1e-6));
assert.ok(filter.detune.events.some(e=>e[0]==="linear"&&e[1]===2400));
assert.ok(amp.gain.events.some(e=>e[0]==="linear"&&Math.abs(e[2]-(clock.stepTime(4)+.02))<1e-6));
assert.ok(amp.gain.events.some(e=>e[0]==="linear"&&Math.abs(e[1]-.45)<1e-6));
assert.ok(amp.gain.events.some(e=>e[0]==="linear"&&e[1]===0&&Math.abs(e[2]-(clock.stepTime(8)+.2))<1e-6));
// Just-touching notes retrigger at target pitch even with nonzero glide.
const glidesBefore=oscillators[0].frequency.events.filter(e=>e[0]==="exp").length;
ctx.currentTime=clock.stepTime(8)-.09;engine.schedule();
const atThird=clock.stepTime(8),thirdHz=440*2**((bassMidi(1)-69)/12);
assert.ok(oscillators[0].frequency.events.some(e=>e[0]==="set"&&e[1]===thirdHz&&e[2]===atThird));
assert.equal(oscillators[0].frequency.events.filter(e=>e[0]==="exp").length,glidesBefore);
assert.ok(amp.gain.events.some(e=>e[0]==="set"&&e[1]===0&&e[2]===atThird),"clear on-beat attack");
assert.ok(amp.gain.events.some(e=>e[0]==="linear"&&e[1]===0&&e[2]===atThird),"tail fades into new onset");
ctx.currentTime=clock.stepTime(12)-.09;engine.schedule();
const atFourth=clock.stepTime(12),fourthHz=440*2**((bassMidi(4)-69)/12);
assert.ok(oscillators[0].frequency.events.some(e=>e[0]==="set"&&e[1]===fourthHz&&e[2]===atFourth),"rest retriggers directly at pitch");
assert.equal(oscillators[0].frequency.events.filter(e=>e[0]==="exp").length,glidesBefore);
assert.equal(ctx.nodes.filter(n=>["sine","triangle","sawtooth"].includes(n.type)).length,3,"no new oscillators per note");
ctx.state="suspended";engine.stop();
assert.ok(oscillators.every(n=>Math.abs(n.stopped-(ctx.currentTime+STOP_FADE_SECONDS))<1e-6));
assert.equal(master.out.length,0);
assert.ok(master.gain.events.some(e=>e[0]==="linear"&&e[1]===0));
// An offbeat must use the same swung timestamp as the transport, not a
// private bass offset or a ramp starting at lookahead time.
for(const key of gridState.keys())if(key.startsWith(BASS_PATTERN+":"))gridState.delete(key);
bassWriteNote(9,4,1);
const swung={...ctx,currentTime:0,state:"running",nodes:[]};
const swingClock={...clock,position(){return null;}};
const offbeat=createBassAudition(swung,swingClock,"bP-b1-p1");
swung.currentTime=clock.stepTime(1)-.09;offbeat.schedule();
const offbeatAmp=swung.nodes.filter(n=>n.type==="gain")[2].gain;
assert.ok(offbeatAmp.events.some(e=>e[0]==="set"&&e[1]===0&&e[2]===clock.stepTime(1)),"swung onset is the actual attack start");
assert.ok(offbeatAmp.events.filter(e=>e[0]==="linear"&&e[1]>0).every(e=>e[2]>clock.stepTime(1)));
swung.state="suspended";offbeat.stop();
console.log("Bass graph, explicit attack anchors, overlapping-only glide, twelve controls, mixer, kick ducking and stop fade passed");

// Bass arrangement shares the seventh fixed column and existing automation.
for(const key of gridState.keys())if(key.startsWith(BASS_PATTERN+":")||/^iP-b[13]-/.test(key))gridState.delete(key);
bassWriteNote(1,1,3);bassWriteNote(2,5,7);bassWriteNote(8,3,3);
const sequencePage=DISPLAY_RECIPES["iP-b1-p1"],bassLane=IP_SEQUENCE_BASS_LANE;
assert.equal(sequencePage.grid.cells[6].color,BASS_COLOR);
assert.equal(sequencePage.grid.cells[6].locked,false);
assert.equal(sequencePage.grid.cells[7].locked,true);
let entry=sequencePage.stepEditor(7);
const options=[...new Set(Array.from({length:entry.max+1},(_,i)=>entry.format(i)))].filter(x=>x!==SLIDER_EMPTY_READOUT);
assert.deepEqual(options,["B1","B2","B8"]);
const selected=options.indexOf("B2");
entry.values[0]=(selected+1)*5+2;entry.write();
assert.equal(gridState.get(sequenceCell(0,bassLane)),"B2");
assert.equal(sequencePage.stepLabel(7,"B2"),"B2");
assert.equal(sequenceLength(),1);
assert.ok(sequenceLaneAssigned(bassLane));
assert.ok(validSavedGridStep(sequenceCell(0,bassLane),"B2",stateScope()));
assert.ok(!validSavedGridStep(sequenceCell(0,bassLane),"On",stateScope()));
const fades=DISPLAY_RECIPES["iP-b3-p1f"],command=fades.stepEditor(7);
command.values[0]=2;command.values[1]=35;command.choices()[1].run();command.write();
assert.equal(gridState.get(sequenceCell(0,bassLane,"f")),"Fade 35 2");
assert.ok(validSavedGridStep(sequenceCell(0,bassLane,"f"),"Fade 35 2",stateScope()));
gridState.set(sequenceCell(2,bassLane),"B1");
gridState.set(sequenceCell(63,bassLane),"B8");
assert.equal(sequenceLength(),64,"bass-only last arrangement bar");
gridState.delete(sequenceCell(63,bassLane));
assert.equal(sequenceLength(),3);
compactScreen.matches=true;
entry=sequencePage.stepEditor(7);
assert.ok(entry.format(7)==="B1"&&entry.format(12)==="B2");
assert.ok(!Array.from({length:entry.max+1},(_,i)=>entry.format(i)).includes("B8"));
compactScreen.matches=false;
// On actual scheduled graph: source assignment, rest, next source, and fade gate.
const arranged={...ctx,currentTime:0,state:"running",nodes:[]};
const arrangedClock={...stepTiming(120,50,.22),tempo:120,startAt:.22,bassKicks:[],
  position(){if(arranged.currentTime<.22)return null;let step=0;
    while(this.stepTime(step+1)<=arranged.currentTime)step++;
    return {step,bar:Math.floor(step/16)};}};
arrangedClock.sequence=createSequence(arranged,arrangedClock);
assert.equal(sequenceBassPosition(arrangedClock.sequence,0).localStep,16);
assert.equal(sequenceBassPosition(arrangedClock.sequence,16).enabled,false);
assert.equal(sequenceBassPosition(arrangedClock.sequence,32).localStep,0);
const arrangedBass=createBassAudition(arranged,arrangedClock,"iP-b2-p1");
arranged.currentTime=.13;arrangedClock.sequence.schedule();arrangedBass.schedule();
const seqOsc=arranged.nodes.find(n=>n.type==="sine");
assert.ok(seqOsc.frequency.events.some(e=>e[0]==="set"&&Math.abs(e[1]-440*2**((bassMidi(5)-69)/12))<1e-6&&e[2]===arrangedClock.stepTime(0)),"selected bass bar");
const gate=arranged.nodes.find(n=>n.out.includes(arranged.destination));
assert.ok(gate&&gate.gain.events.some(e=>e[0]==="linear"&&Math.abs(e[1]-.675)<1e-6),"actual 2-bar fade gate");
const pitchEvents=seqOsc.frequency.events.length;
arranged.currentTime=arrangedClock.stepTime(16)-.08;arrangedClock.sequence.schedule();arrangedBass.schedule();
assert.equal(seqOsc.frequency.events.length,pitchEvents,"empty bass row is silent");
arranged.currentTime=arrangedClock.stepTime(32)-.08;arrangedClock.sequence.schedule();arrangedBass.schedule();
assert.ok(seqOsc.frequency.events.some(e=>e[0]==="set"&&Math.abs(e[1]-440*2**((bassMidi(1)-69)/12))<1e-6&&e[2]===arrangedClock.stepTime(32)),"next assigned source");
arranged.state="suspended";arrangedBass.stop();
// B5 writes valid Bass source assignments on the wide view and preserves
// the hidden Bass lane on the narrow view, like the other hidden lanes.
const savedArrangement=[...gridState].filter(([key])=>/^iP-b[13]-/.test(key));
const resetArrangement=()=>{for(const key of gridState.keys())if(/^iP-b[13]-/.test(key))gridState.delete(key);};
renderGrid=()=>{};queueProjectSave=()=>{};playback.refreshArpCache=()=>{};
resetArrangement();parameterState.arpPlayback=false;
sequencePage.bottom[4].press.onClick(sequencePage);
const generated=Array.from({length:16},(_,r)=>gridState.get(sequenceCell(r,bassLane))).filter(Boolean);
assert.ok(generated.length>0&&generated.every(v=>options.includes(v)),"B5 generates valid bass assignments");
compactScreen.matches=true;
const narrowBefore=Array.from({length:16},(_,r)=>gridState.get(sequenceCell(r,bassLane)));
sequencePage.bottom[4].press.onClick(sequencePage);
assert.deepEqual(Array.from({length:16},(_,r)=>gridState.get(sequenceCell(r,bassLane))),narrowBefore);
compactScreen.matches=false;resetArrangement();
for(const [key,value] of savedArrangement)gridState.set(key,value);
console.log("Bass arrangement UI, source filter, project validation, fades, rests and audio routing passed");

// Exercise the real master bus and every source group's graph, including
// arrangement gates. AudioParam events are tested; no audible render claimed.
for(const follow of [false,true]){
  const c={...ctx,nodes:[],destination:new Node("destination"),currentTime:0,state:"suspended",sampleRate:48000,
    createStereoPanner(){const n=this.node("panner");n.pan=new Param();return n;}};
  const clock={...createTransport(c,120,0),root:60,scale:timing("scale"),kicks:[],bassKicks:[]};
  delete parameterState["master.tone"];
  clock.master=createMasterBus(c);clock.output=clock.master.input;
  assert.equal(clock.output.channelCount,2);assert.equal(clock.output.channelCountMode,"explicit");
  const low=clock.output.out[0],high=low.out[0];
  assert.equal(low.type,"lowshelf");assert.equal(high.type,"highshelf");
  assert.equal(low.frequency.value,250);assert.equal(high.frequency.value,3000);
  near(low.gain.value,0);near(high.gain.value,0);
  const sum=high.out[0],post=sum.out[0];assert.equal(post.out[0],c.destination);
  near(post.gain.value,1);
  parameterState["master.outputGain"]=-12;clock.master.sync();near(post.gain.value,10**(-12/20));
  parameterState["master.outputGain"]=6;clock.master.sync();near(post.gain.value,10**(6/20));
  assert.equal(post.gain.events.at(-1)[0],"linear");
  const outputCount=post.gain.events.length;clock.master.sync();assert.equal(post.gain.events.length,outputCount);
  delete parameterState["master.outputGain"];clock.master.sync();near(post.gain.value,1);
  assert.equal(high.out.length,2,"dry plus harmonic residue");
  const wet=c.nodes.find(n=>n!==high&&n.out.includes(sum));
  const shaper=c.nodes.find(n=>n.type==="shape");
  assert.ok(wet&&shaper&&shaper.oversample==="2x");
  near(wet.gain.value,0);
  parameterState["master.warmth"]=100;clock.master.sync();
  near(wet.gain.value,2.8);assert.equal(wet.gain.events.at(-1)[0],"linear");
  near(wet.gain.events.at(-1)[2],.025);
  const wetCount=wet.gain.events.length;clock.master.sync();assert.equal(wet.gain.events.length,wetCount);
  parameterState["master.warmth"]=0;clock.master.sync();near(wet.gain.value,0);
  delete parameterState["master.warmth"];
  parameterState["master.tone"]=6;clock.master.sync();near(low.gain.value,-3);near(high.gain.value,3);
  assert.equal(low.gain.events.at(-1)[0],"target");assert.equal(low.gain.events.at(-1)[3],.015);
  const count=low.gain.events.length;clock.master.sync();assert.equal(low.gain.events.length,count);
  parameterState["master.tone"]=-6;clock.master.sync();near(low.gain.value,3);near(high.gain.value,-3);
  parameterState["master.tone"]=0;clock.master.sync();near(low.gain.value,0);near(high.gain.value,0);
  if(follow)clock.sequence=createSequence(c,clock);
  // Bed voice creation is muted here; the two existing channel panner/gate
  // paths still get constructed, and must reach exactly the one master input.
  playback={sessionMute:()=>true};
  const d=createDrumAudition(c,clock);
  parameterState.arpPlayback=true;parameterState["arp.tone"]=true;
  const pitched=createPitchedAudition(c,clock,()=>({phrase:1,pattern:false}));
  pitched.schedule();
  const b=createBassAudition(c,clock,"iP-b2-p1");
  const beds=createBedAudition(c,clock,()=>{throw Error("Unexpected muted bed voice");});
  const reaches=(node,target,seen=new Set())=>node===target||
    (!seen.has(node)&&(seen.add(node),node.out.some(next=>reaches(next,target,seen))));
  const groupBuses=c.nodes.filter(n=>n.out.includes(clock.output));
  assert.equal(groupBuses.length,4,"four group outputs for seven mixer lanes");
  assert.equal(c.nodes.filter(n=>n.out.includes(c.destination)).length,1,"no source bypass or duplicate output");
  const panners=c.nodes.filter(n=>n.type==="panner");
  assert.equal(panners.length,2);assert(panners.every(n=>reaches(n,clock.output)));
  assert(c.nodes.filter(n=>["sine","triangle","sawtooth"].includes(n.type)).every(n=>reaches(n,clock.output)));
  d.stop();pitched.stop();b.stop();beds.stop();clock.master.close();
  assert.equal(clock.output.out.length,0);assert.equal(high.out.length,0);assert.equal(sum.out.length,0);assert.equal(wet.out.length,0);assert.equal(post.out.length,0);
  delete parameterState["master.tone"];
}
parameterState.arpPlayback=false;
playback={sessionMute(){return false;}};
near(masterWarmthResidual(0),0);
assert(masterWarmthCurve.every(Number.isFinite));
near(masterWarmthCurve[2048],0);
assert(Math.abs(masterWarmthResidual(.4)+masterWarmthResidual(-.4))>.04,"asymmetric harmonics");
let last=-Infinity;
for(let i=0;i<=8000;i++){
  const x=-4+i/1000,y=x+.70*masterWarmthResidual(x);
  assert(y>last,"monotonic soft saturation");last=y;
}
near(masterWarmthGain(-1),0);near(masterWarmthGain(150),2.8);
near(masterOutputGain(-99),10**(-12/20));near(masterOutputGain(99),10**(6/20));near(masterOutputGain(NaN),1);
function harmonic(amplitude,harmonic){
  let re=0,im=0;
  for(let i=0;i<4096;i++){
    const a=i*2*Math.PI/4096,x=amplitude*Math.sin(a),y=x+.70*masterWarmthResidual(x);
    re+=y*Math.cos(harmonic*a);im+=y*Math.sin(harmonic*a);
  }
  return 2*Math.hypot(re,im)/4096;
}
assert(harmonic(.4,2)>.01&&harmonic(.4,3)>.005,"nonlinear second and third harmonics");
assert(harmonic(.1,2)/harmonic(.1,1)>harmonic(.025,2)/harmonic(.025,1),"level-dependent warmth");
for(const a of [.05,.1,.2]){
  const evenDb=20*Math.log10(harmonic(a,2)/harmonic(a,1));
  const fundamentalDb=20*Math.log10(harmonic(a,1)/a);
  assert(evenDb>-19,"audible harmonic target at ordinary mix amplitude");
  assert(fundamentalDb> -1&&fundamentalDb<=.001,"no large fundamental loss or boost at ordinary levels");
}
console.log("Master stereo sum, neutral tilt, warmth harmonics, live and arrangement group routing and cleanup passed");

// Check actual transport button integration and routing with the same graph.
globalThis.runPlaybackCheck=async()=>{
  let masterLoads=0;
  const context={...ctx,nodes:[],currentTime:0,state:"running",
    audioWorklet:{addModule(path){assert.equal(path,"./master-compressor.js");masterLoads++;return Promise.resolve();}},
    resume(){this.state="running";return Promise.resolve();},
    suspend(){this.state="suspended";return Promise.resolve();}};
  window.AudioContext=class{constructor(){return context;}};
  globalThis.AudioWorkletNode=class extends Node{
    constructor(c,name,options){
      super(name);this.options=options;this.port={messages:[],postMessage(v){this.messages.push(v);}};
      c.nodes.push(this);
    }
  };
  window.alert=msg=>{throw Error(msg);};
  prepareDrumGlue=prepareBitCrush=prepareDetune=prepareChorus=prepareWidth=prepareReverb=prepareDelay=prepareConvolution=measureSaturationLatency=()=>Promise.resolve();
  prepareWidth=c=>{widthLoads.set(c,Promise.resolve());return Promise.resolve();};
  prepareBedAudio=()=>Promise.resolve();
  let drums=0,arp=0,beds=0,bass=0,source,arrangement,output;
  const silent=()=>({schedule(){},scheduleDucking(){},stop(){}});
  createDrumAudition=()=>{drums++;return silent();};
  createPitchedAudition=()=>{arp++;return silent();};
  createBedAudition=()=>{beds++;return silent();};
  const realBass=createBassAudition;
  createBassAudition=(context,clock,location)=>{bass++;source=location;arrangement=clock.sequence;output=clock.output;return realBass(context,clock,location);};
  renderSliders=()=>{};
  const button={setAttribute(){},querySelector(){return {textContent:""};},addEventListener(_,fn){this.press=fn;}};
  playback=createPlayback(button);
  const mixer=DISPLAY_RECIPES["iP-b2-p1"];
  const keys=mixer.sliders.map(s=>s.key);
  const go=location=>{document.getElementById("ui-shell").dataset.displayLocation=location;playback.onDisplayChange(location);};
  go("bP-b2-p2");await button.press();
  assert.equal(bass,1);assert.equal(source,"bP-b2-p2");assert.equal(drums+arp+beds,0);
  assert.ok(keys.every(key=>Boolean(playback.sessionMute(key))===(key!=="mixer.bass")));
  go("iP-b2-p1");assert.equal(playback.auditionLocation(),"bP-b2-p2");assert.equal(bass,1);
  context.state="suspended";await button.press();
  assert.ok(keys.every(key=>playback.sessionMute(key)===undefined));
  go("iP-b2-p2");await button.press();
  assert.equal(bass,2);assert.equal(source,"iP-b2-p1");
  assert.equal(drums,1);assert.equal(arp,1);assert.equal(beds,1);
  assert.ok(keys.every(key=>!playback.sessionMute(key)));
  const low=output.out[0],high=low.out[0];
  parameterState["master.tone"]=4;playback.syncMaster();near(low.gain.value,-2);near(high.gain.value,2);
  delete parameterState["master.tone"];playback.syncMaster();near(low.gain.value,0);near(high.gain.value,0);
  const sum=high.out[0],wet=context.nodes.find(n=>n!==high&&n.out.includes(sum));
  const compressor=sum.out[0];
  assert.equal(compressor.type,"interphace-master-compression");assert.equal(compressor.options.outputChannelCount[0],2);
  assert.equal(compressor.options.processorOptions.amount,0);
  const widthNode=compressor.out.find(n=>n.type==="interphace-width"),wideSum=compressor.out.find(n=>n!==widthNode);
  assert.ok(widthNode&&wideSum);
  assert.equal(widthNode.options.processorOptions.mode,"expand");
  assert.equal(widthNode.options.processorOptions.hp,180);
  const clip=wideSum.out[0];
  assert.equal(clip.type,"interphace-master-soft-clip");
  const outputGain=clip.out[0];near(outputGain.gain.value,1);
  const limiter=outputGain.out[0];assert.equal(limiter.type,"interphace-master-limiter");assert.equal(limiter.out[0],context.destination);
  assert.equal(limiter.options.processorOptions.amount,0);
  parameterState["master.limiter"]=60;DISPLAY_RECIPES["iP-b2-p2"].onStateChange();
  assert.deepEqual(limiter.port.messages,[60]);playback.syncMaster();assert.equal(limiter.port.messages.length,1);
  delete parameterState["master.limiter"];playback.syncMaster();assert.deepEqual(limiter.port.messages,[60,0]);
  parameterState["master.outputGain"]=3;DISPLAY_RECIPES["iP-b2-p2"].onStateChange();near(outputGain.gain.value,10**(3/20));
  delete parameterState["master.outputGain"];playback.syncMaster();near(outputGain.gain.value,1);
  assert.equal(clip.options.processorOptions.amount,0);
  parameterState["master.softClip"]=80;DISPLAY_RECIPES["iP-b2-p2"].onStateChange();
  assert.deepEqual(clip.port.messages,[80]);playback.syncMaster();assert.equal(clip.port.messages.length,1);
  delete parameterState["master.softClip"];playback.syncMaster();assert.deepEqual(clip.port.messages,[80,0]);
  const sideGain=widthNode.out[0];assert.equal(sideGain.out[0],wideSum);near(sideGain.gain.value,0);
  parameterState["master.widening"]=100;DISPLAY_RECIPES["iP-b2-p2"].onStateChange();
  near(sideGain.gain.value,1);assert.equal(sideGain.gain.events.at(-1)[0],"linear");
  const widthEventCount=sideGain.gain.events.length;playback.syncMaster();assert.equal(sideGain.gain.events.length,widthEventCount);
  delete parameterState["master.widening"];playback.syncMaster();near(sideGain.gain.value,0);
  parameterState["master.compression"]=75;DISPLAY_RECIPES["iP-b2-p2"].onStateChange();
  assert.deepEqual(compressor.port.messages,[75]);playback.syncMaster();assert.equal(compressor.port.messages.length,1);
  delete parameterState["master.compression"];playback.syncMaster();assert.deepEqual(compressor.port.messages,[75,0]);
  parameterState["master.warmth"]=50;DISPLAY_RECIPES["iP-b2-p2"].onStateChange();near(wet.gain.value,1.4);
  delete parameterState["master.warmth"];playback.syncMaster();near(wet.gain.value,0);
  context.state="suspended";await button.press();assert.equal(output.out.length,0);assert.equal(compressor.out.length,0);assert.equal(compressor.port.messages.at(-1),null);assert.equal(widthNode.port.messages.at(-1),"stop");assert.equal(wideSum.out.length,0);assert.equal(clip.out.length,0);assert.equal(clip.port.messages.at(-1),null);assert.equal(outputGain.out.length,0);assert.equal(limiter.out.length,0);assert.equal(limiter.port.messages.at(-1),null);
  go("iP-b1-p1");await button.press();
  assert.equal(bass,3);assert.ok(arrangement);assert.ok(!playback.sessionMute("mixer.bass"));
  context.state="suspended";await button.press();
  for(const k of gridState.keys())if(/^iP-b[13]-/.test(k))gridState.delete(k);
  gridState.set(sequenceCell(0,1),"B1");await button.press();
  assert.equal(bass,3,"no bass graph when arrangement has no bass assignment");
  context.state="suspended";await button.press();
  assert.equal(masterLoads,1,"one worklet module load per context");
  console.log("Actual transport Play/Stop, B2 audition, live compression, full-mixer and arrangement routing passed");
};
`,ctx);
Promise.resolve(ctx.runPlaybackCheck()).catch(error=>{console.error(error);process.exitCode=1;});
