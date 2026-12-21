// Run from the project root with node tests/noise-live.js
const assert = require("node:assert/strict");
const source = require("node:fs").readFileSync("bed-processors.js","utf8");
const register = new Function(source+"\nreturn registerBedProcessors")();
const settings = (speed=50) => ({app5_b3_p1_c5:speed,app5_b2_p1_c5:0});
const edit=(p,values)=>p.port.onmessage({data:{type:"controls",values}});
for (const rate of [44100,48000,96000]) {
  let frame=0, Noise;
  register(class {constructor(){this.port={}}},(id,T)=>{if(id.endsWith("noise"))Noise=T},rate,()=>frame);
  function voice() {
    const p=new Noise({processorOptions:{state:{values:settings()}}});
    p.seed=1723133;
    return p;
  }
  const render=(p,n)=>{
    const out=[new Float32Array(n),new Float32Array(n)];
    assert(p.process([],[out]));
    return out;
  };
  const original=voice(), live=voice();
  // Reproduce the audit's four ineffective speed edits at 2,4,6,8 seconds.
  for(let i=0;i<5;i++){
    if(i)edit(live,settings(i%2?100:50));
    const length=rate*2;
    assert.deepEqual(render(live,length),render(original,length));
    frame+=length;
  }
  const delay=live.delayL, events=live.events;
  frame=rate*3600;
  const run=n=>{
    const out=render(live,n);
    assert(out.every(ch=>ch.every(Number.isFinite)));
    frame+=n;
  };
  const full={};
  for(let b=1;b<=4;b++)for(let i=1;i<=5;i++)full['app5_b'+b+'_p1_c'+i]=100;
  edit(live,full);
  run(Math.ceil(rate*.1));
  // At a late session time, rate changes must leave all nine phases continuous.
  const angle=j=>2*Math.PI*live.p['r'+j]*(frame/rate)+live.phase[j];
  const before=Array.from({length:9},(_,j)=>angle(j));
  edit(live,{...full,app5_b3_p1_c5:0,app5_b4_p1_c4:0});
  render(live,1);
  before.forEach((v,j)=>assert(Math.abs(v-angle(j))<1e-9));
  frame++;
  // Force an active long event through a change of synthesis family.
  for(let i=0;i<100&&!events.some(e=>e.pop&&e.remaining>48000*.05);i++)live.spawnArtifact(1);
  const pop=events.find(e=>e.pop&&e.remaining>48000*.05);
  assert(pop);
  const left=pop.remaining;
  edit(live,{...settings(),app5_b2_p1_c1:0,app5_b2_p1_c3:0,app5_b2_p1_c4:0});
  const count=Math.ceil(rate*.046);
  // Event lengths use the fixed synthesis clock, even on other output devices.
  const elapsed=Math.floor(((live.phaseUnits||0)+48000*count)/rate);
  run(count);
  assert.equal(pop.remaining,left-elapsed);
  assert.deepEqual([pop.character,pop.size,pop.tone],[1,1,1]);
  for(let i=0;i<100;i++){
    edit(live,i%2?full:settings());
    run(128);
  }
  run(Math.ceil(rate*.12));
  assert.equal(live.remaining+live.tapRemaining,0);
  assert.deepEqual(live.taps,live.delayTaps(1));
  assert.equal(live.delayL,delay);
  assert.equal(live.events,events);
  assert.deepEqual(live.p,live.controls());
  live.port.onmessage({data:{type:"shutdown"}});
  assert.equal(live.process([],[]),false);
  console.log(rate,"Hz passed. Speed-only edits at INIT produce zero sample difference.");
}
