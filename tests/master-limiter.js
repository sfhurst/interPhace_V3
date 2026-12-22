// Test the actual stereo sample-peak limiter used in the live worklet.
const assert=require("node:assert/strict"),fs=require("node:fs");
const code=fs.readFileSync("master-compressor.js","utf8");
const {MasterLimiter,masterLimiterSettings}=new Function(code+";return {MasterLimiter,masterLimiterSettings}")();
for(const rate of [44100,48000,96000]){
  const n=rate, left=Float32Array.from({length:n},(_,i)=>1.75*Math.sin(i*2*Math.PI*91/rate));
  const right=left.map(x=>x*.4),peak=x=>x.reduce((m,v)=>Math.max(m,Math.abs(v)),0);
  // A fresh limiter must catch the very first hot sample.
  left[0]=10;right[0]=-4;
  let last=Infinity;
  for(const amount of [0,1,25,50,75,100]){
    const fx=new MasterLimiter(rate,amount),a=new Float32Array(n),b=new Float32Array(n);
    fx.process(left,right,a,b);
    if(!amount){assert.deepEqual(a,left);assert.deepEqual(b,right);}
    const limit=masterLimiterSettings(amount,rate).ceiling;
    if(amount){
      assert(peak(a)<=limit+1e-7&&peak(b)<=limit+1e-7,"ceiling exceeded");
      assert(Math.abs(a[0]-limit)<1e-7,"instant attack with no delay");
    }
    assert(peak(a)<=last+1e-7);last=peak(a);
    for(let i=0;i<n;i++){
      assert(Number.isFinite(a[i])&&Math.abs(a[i])<=Math.abs(left[i])+1e-7,"never amplify");
      assert(Math.abs(b[i]-(i===0?-a[i]*.4:a[i]*.4))<1e-6,"linked stereo");
    }
    const split=new MasterLimiter(rate,amount),c=new Float32Array(n),d=new Float32Array(n);
    for(let i=0;i<n;i+=128)split.process(left.subarray(i,i+128),right.subarray(i,i+128),c.subarray(i,i+128),d.subarray(i,i+128));
    assert.deepEqual(c,a);assert.deepEqual(d,b);
    fx.setAmount(0);fx.process(left,right,a,b);
    const end=Math.round(.025*rate);
    assert.deepEqual(a.subarray(end),left.subarray(end));assert.deepEqual(b.subarray(end),right.subarray(end));
  }
  const quiet=new Float32Array(n).fill(.1),a=new Float32Array(n),b=new Float32Array(n);
  const fx=new MasterLimiter(rate,100);
  fx.process(quiet,quiet,a,b);assert.deepEqual(a,quiet);
  const impulse=quiet.slice();impulse[0]=2;
  fx.process(impulse,impulse,a,b);
  assert(a[1]<.04&&a[rate/2]>.09,"controlled release then recovery");
  const live=new MasterLimiter(rate,0);
  for(let amount=1;amount<=100;amount++){
    live.setAmount(amount);live.process(left.subarray(0,128),right.subarray(0,128),a.subarray(0,128),b.subarray(0,128));
    assert(peak(a.subarray(0,128))<=1+1e-7,"engaging effect protects against clipping during ramp");
  }
  console.log(rate,"Hz, final ceiling at 100%:",last.toFixed(5));
}
let Limiter;
new Function("AudioWorkletProcessor","registerProcessor","sampleRate",code)(
  class{constructor(){this.port={};}},(name,cls)=>{if(name==="interphace-master-limiter")Limiter=cls;},48000
);
const node=new Limiter({processorOptions:{amount:0}});
const data=Float32Array.from({length:128},(_,i)=>1.2*Math.sin(i)),a=new Float32Array(128),b=new Float32Array(128);
assert.equal(node.process([[data]],[[a,b]]),true);assert.deepEqual(a,data);assert.deepEqual(b,data);
node.port.onmessage({data:100});assert.equal(node.process([[data,data]],[[a,b]]),true);
assert(a.every(v=>Math.abs(v)<=1+1e-7));node.port.onmessage({data:null});assert.equal(node.process([[data,data]],[[a,b]]),false);
console.log("Limiter: ceiling, exact bypass, instant attack, smooth release, stereo link, live sweeps and worklet lifecycle passed.");
