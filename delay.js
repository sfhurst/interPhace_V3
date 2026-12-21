// Division labels, the two tap times and the editor all use the same table.
// The dotted whole is 12 seconds at the project's 30 BPM minimum.
const delayBeats = {"1/32":.125,"1/16T":1/6,"1/16":.25,"1/8T":1/3,"1/16D":.375,
  "1/8":.5,"1/4T":2/3,"1/8D":.75,"1/4":1,"1/2T":4/3,"1/4D":1.5,"1/2":2,"1/2D":3,"1/1":4,"1/1D":6};
const delayTimes = [...Object.keys(delayBeats),"1/16 + 1/8","1/16 + 1/8D","1/16 + 1/4",
  "1/16 + 1/4T","1/8 + 1/8D","1/8 + 1/4T","1/4 + 1/4T","1/8D + 1/4T","1/4 + 1/2",
  "1/8D + 1/2","1/2 + 1/1","1/4T + 1/8D","1/1 + 1/2"];
const delayKey="synth.effects.delay";
const delayFields=["time","feedback","stereo","tone","diffusion","modulation","saturation","ducking","ms","mode"];
const delayKeys=delayFields.map(field=>delayKey+"."+field);
const delayPresets=[
  // Name, wet, time (ms or divisions), feedback %, cross % (101 alternates),
  // low-pass Hz, diffusion %, modulation in hundredths of a ms, drive x100, duck %.
  ["Off",0,"1/4",28,0,11000],
  ["Slap 1/16",8,"1/16",6,0,9000],
  ["Pulse 1/16",18,"1/16",22,0,14000],
  ["Fade 1/16",22,"1/16",34,0,9000],
  ["Ping 1/16",21,"1/16",28,101,12000],
  ["Dark 1/16",24,"1/16",40,0,4800],
  ["Slap 1/8",10,"1/8",10,0,8500],
  ["Pulse 1/8",19,"1/8",24,0,13000],
  ["Dotted 1/8",23,"1/8D",30,0,12000],
  ["Triplet Ping",42,"1/8T",51,101,11500],
  ["Quarter",22,"1/4",28,0,11000],
  ["Quarter PP",25,"1/4",34,101,10000],
  ["Half Note",27,"1/2",38,0,7000],
  ["16 + 8",22,"1/16 + 1/8",26,18,12500],
  ["16 + 8D",24,"1/16 + 1/8D",30,24,11500],
  ["16 + 4",24,"1/16 + 1/4",32,22,10500],
  ["16 + 4T",24,"1/16 + 1/4T",31,34,10500],
  ["8 + 8D",25,"1/8 + 1/8D",32,30,11000],
  ["8 + 4T",26,"1/8 + 1/4T",34,36,10000],
  ["Straight Triplet",27,"1/4 + 1/4T",35,40,9500],
  ["Dotted Triplet",28,"1/8D + 1/4T",38,54,9000],
  ["Call Response",28,"1/4 + 1/2",38,36,9000],
  ["Broken Steps",29,"1/8D + 1/2",40,46,8200],
  ["Cascade",30,"1/16 + 1/8D",43,62,7600],
  ["Cross Rhythm",36,"1/8D + 1/4T",48,63,7700,0,0,0,30],
  ["Dark Echo",29,"1/8",38,0,4200,0,0,115],
  ["Tape 1/16",28,"1/16",38,0,5200,0,42,175],
  ["Tape",39,"1/8",55,13,4700,0,200,240,22],
  ["Dusty Repeats",32,"1/8D",43,0,3800,8,115,205],
  ["Dub 1/8",35,"1/8",54,0,3200,10,75,230,12],
  ["Dub",44,"1/8D",72,101,2700,18,135,330,60],
  ["Old Echo",36,"1/2",50,0,2800,6,180,190],
  ["Long Ping-Pong",37,"1/2",56,101,5000],
  ["Bloom",38,"1/4 + 1/2",58,62,4400,35,40,0,25],
  ["Dream Trails",41,"1/2 + 1/1",62,72,3600,43,125,0,36],
  ["Orbit",42,"1/4T + 1/8D",66,84,3600,15,70,0,25],
  ["Deep Space",48,"1/1 + 1/2",74,92,2800,54,130,0,40],
  ["Body 45ms",10,45,4,0,7200],
  ["Body 65ms",12,65,5,0,6800],
  ["Body Bloom 85ms",15,85,6,0,6200],
  ["Body 105ms",17,105,7,0,5800],
  ["Body 130ms",19,130,8,0,5400],
  ["Drift",51,"1/4 + 1/2",67,72,5900,66,340,60,84]
].map(([name,wet,time,feedback,stereo,tone,diffusion=0,modulation=0,saturation=0,ducking=0])=>{
  const fixed=typeof time==="number";
  const index=delayTimes.indexOf(fixed?"1/4":time);
  if(index<0) throw Error("Unknown delay division "+time);
  return {name,wet,defaults:[index,feedback,stereo,tone,diffusion,modulation,saturation,ducking,fixed?time:400,fixed?"ms":"sync"]};
});

function clearDelayEdits(){
  for(const key of delayKeys) delete parameterState[key];
}
function delaySettings(index,state=parameterState) {
  const defaults=delayPresets[index].defaults;
  const [time,feedback,stereo,hz,diff,mod,sat,duck,ms,mode]=delayKeys.map((key,i)=>state[key]??defaults[i]);
  const [L,R=L]=delayTimes[time].split(" + ");
  const beat=60000/Math.max(30,Math.min(300,state["project.tempo"]||75));
  return {left:mode==="ms"?ms:beat*delayBeats[L],right:mode==="ms"?ms:beat*delayBeats[R],
    feedback:feedback/100,cross:Math.min(stereo,100)/100,alternate:stereo===101,
    hz,diff:diff/100,mod:mod/100,drive:sat/100,duck:duck/100};
}
const delayLoads=new WeakMap();
function prepareDelay(ctx){
  if(!delayLoads.has(ctx))delayLoads.set(ctx,ctx.audioWorklet.addModule("./delay-processor.js").catch(err=>{
    delayLoads.delete(ctx);
    throw err;
  }));
  return delayLoads.get(ctx);
}
function delaySlot(ctx,state=parameterState){
  const slot=liveEffectSlot(ctx,index=>{
    const p=delaySettings(index,state);
    let previous=JSON.stringify(p);
    const node=new AudioWorkletNode(ctx,"interphace-delay",{
      channelCount:2,channelCountMode:"explicit",outputChannelCount:[2],processorOptions:p
    });
    return {input:node,node,select(i){
      const next=delaySettings(i,state),signature=JSON.stringify(next);
      if(signature!==previous){node.port.postMessage(next);previous=signature;}
    }};
  });
  return {...slot,state};
}
function delayTail(p, floor=.001) {
  const feedback = Math.max(0,Math.min(.86,p.feedback));
  const repeats = feedback ? Math.ceil(Math.log(floor)/Math.log(feedback)) : 1;
  return Math.max(p.left,p.right)/1000*repeats;
}
function createDelayEffect(ctx,input,index,slot=delaySlot(ctx)){
  return slot.connect(input,index,delayTail(delaySettings(index,slot.state)));
}
