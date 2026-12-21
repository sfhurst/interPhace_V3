// Run from the project root with node tests/noise-rates.js
const assert = require("node:assert/strict");
const source = require("node:fs").readFileSync("bed-processors.js","utf8");
const register = new Function(source+"\nreturn registerBedProcessors")();
const values = {};
[14,28,94,10,50,88,90,66,68,65,68,76,72,78,68,70,70,80,48,20].forEach((value,i)=>{
  values["app5_b"+(1+Math.floor(i/5))+"_p1_c"+(1+i%5)] = value;
});
function render(rate,block) {
  let Noise,frame=0;
  register(class {constructor(){this.port={}}},(id,T)=>{
    if(id.endsWith("noise")) Noise=T;
  },rate,()=>frame);
  const voice=new Noise({processorOptions:{state:{values}}});
  voice.seed=1723133;
  const out=[new Float32Array(rate),new Float32Array(rate)];
  while(frame<rate){
    const end=Math.min(frame+block,rate);
    voice.process([],[out.map(x=>x.subarray(frame,end))]);
    frame=end;
  }
  return {out,seed:voice.seed,delay:voice.delayL,phase:voice.phaseUnits||0};
}
const ref=render(48000,128);
for(const rate of [44100,48000,96000]){
  const result=render(rate,128);
  for(const block of [113,1024,2048])assert.deepEqual(result,render(rate,block));
  assert.equal(result.phase,0);
  assert.equal(result.seed,ref.seed);
  assert.deepEqual(result.delay,ref.delay);
  for(let ch=0;ch<2;ch++){
    assert(result.out[ch].every(Number.isFinite));
    if(rate===96000){
      // Every other output sample lies on the original grid, 33 source frames later.
      for(let i=33;i<48000;i++)assert.equal(result.out[ch][i*2],ref.out[ch][i-33]);
    }
  }
  console.log(rate,"Hz passed. Matched clock, random stream, effect history and block sizes.");
}
