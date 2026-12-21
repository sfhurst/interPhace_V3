// Run from the project root with node tests/drone-live.js
const assert = require("node:assert/strict");
const source = require("node:fs").readFileSync("bed-processors.js","utf8");
const register = new Function(source + "\nreturn registerBedProcessors")();
for (const rate of [44100,48000,96000]) {
  let frame = 3600*rate, Drone;
  register(class {constructor(){this.port={};}},(id,T)=>{
    if (id.endsWith("drone")) Drone=T;
  },rate,()=>frame);
  const state = {values:{},project:{root:60,scaleSteps:[0,2,4,5,7,9,11]}};
  const voice = new Drone({processorOptions:{state}});
  const delay = voice.dL, phases = voice.phL;
  const render = n=>{
    const pair=[new Float32Array(n),new Float32Array(n)];
    voice.process([], [pair]);
    frame+=n;
    assert(pair.every(c=>c.every(Number.isFinite)));
  };
  render(rate);
  for (let i=0;i<60;i++) {
    const v = i%2 ? 100 : 0;
    const values = {app6_b3_p1_c5:v,app6_b4_p1_c2:v,app6_b4_p1_c4:v,app6_b2_p1_c2:v};
    const phase=phases[0],cursor=voice.di;
    const motion=()=>frame/rate*(.42+voice.p.motionSpeed*1.35)+voice.motionOffset;
    const before=motion();
    voice.port.onmessage({data:{type:"controls",values}});
    assert.equal(voice.phL,phases);
    assert.equal(voice.dL,delay);
    assert.equal(voice.di,cursor);
    render(128);
    assert(phases[0]>phase);
    assert(Math.abs(motion()-before)<5*128/rate);
  }
  render(rate/4);
  assert.equal(voice.tap,voice.requestedTap);
  assert.equal(voice.remaining,0);
  assert.deepEqual(voice.p,voice.target);
}
console.log("Drone continuity passed");
