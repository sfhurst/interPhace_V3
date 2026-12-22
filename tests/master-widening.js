// Test the same Expand worklet used by the mastering stage.
const assert=require("node:assert/strict"),fs=require("node:fs");
const presets=new Function(fs.readFileSync("width.js","utf8")+";return widthPresets")();
const preset=presets.find(p=>p.mode==="expand");
assert.equal(preset.hp,180);
const gain=new Function(fs.readFileSync("master-audio.js","utf8")+";return masterWideningGain")();
assert.equal(gain(0),0);assert.equal(gain(50),.5);assert.equal(gain(100),1);assert.equal(gain(-1),0);assert.equal(gain(150),1);
for(const rate of [44100,48000,96000]){
  let Processor;
  new Function("AudioWorkletProcessor","registerProcessor","sampleRate",fs.readFileSync("width-processor.js","utf8"))(
    class{constructor(){this.port={};}},(name,p)=>{assert.equal(name,"interphace-width");Processor=p;},rate
  );
  const rms=x=>Math.sqrt(x.reduce((s,v)=>s+v*v,0)/x.length);
  const render=(hz,mono=false)=>{
    const mid=Float32Array.from({length:rate},(_,i)=>.2*Math.sin(i*2*Math.PI*300/rate));
    const side=mid.map((_,i)=>mono?0:.12*Math.sin(i*2*Math.PI*hz/rate));
    const left=mid.map((v,i)=>v+side[i]),right=mid.map((v,i)=>v-side[i]);
    const a=new Float32Array(rate),b=new Float32Array(rate);
    const processor=new Processor({processorOptions:preset});
    for(let i=0;i<rate;i+=128)processor.process([[left.subarray(i,i+128),right.subarray(i,i+128)]],
      [[a.subarray(i,i+128),b.subarray(i,i+128)]]);
    assert(a.every((v,i)=>v===-b[i]),"opposite correction signs");
    if(mono){assert(a.every(v=>v===0),"no artificial stereo from mono");return;}
    // At 0 correction gain, the direct signal is identical.
    assert.deepEqual(left.map((v,i)=>v+gain(0)*a[i]),left);
    const full=left.map((v,i)=>(v+a[i]-(right[i]+b[i]))*.5);
    for(let i=0;i<rate;i++)
      assert(Math.abs((left[i]+a[i]+right[i]+b[i])-(left[i]+right[i]))<1e-7,"preserved mono sum");
    return rms(full.subarray(rate/2))/rms(side.subarray(rate/2));
  };
  render(1000,true);
  const low=render(45),high=render(3000);
  assert(low>.9&&low<1.1,"low frequency side protected");
  assert(high>1.95&&high<2.05,"high side doubled");
  console.log(rate,"Hz, 45 Hz side multiplier:",low.toFixed(3),"3 kHz:",high.toFixed(3));
}
console.log("Master widening: zero, mono compatibility, centered sources and selective side gain passed.");
