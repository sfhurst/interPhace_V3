// Test the exact PCM processor used by the browser worklet.
const assert=require("node:assert/strict"),fs=require("node:fs");
const code=fs.readFileSync("master-compressor.js","utf8");
const {MasterCompressor,masterCompressionSettings}=new Function(code+";return {MasterCompressor,masterCompressionSettings}")();
const rms=(a,start=0)=>Math.sqrt(a.subarray(start).reduce((s,x)=>s+x*x,0)/(a.length-start));
const db=(a,b,start)=>20*Math.log10(rms(a,start)/rms(b,start));
for(const rate of [44100,48000,96000]){
  const count=rate*2;
  const l=Float32Array.from({length:count},(_,i)=>.2*Math.sin(i*2*Math.PI*500/rate));
  const r=l.map(x=>x*.25),outs=()=>[new Float32Array(count),new Float32Array(count)];
  let previous=1;
  for(const amount of [0,25,50,75,100]){
    const fx=new MasterCompressor(rate,amount),[a,b]=outs();
    fx.process(l,r,a,b);
    if(!amount){assert.deepEqual(a,l);assert.deepEqual(b,r);}
    const ratio=rms(a,rate)/rms(l,rate);
    assert(ratio<=previous+1e-6,"amount increases gain reduction");
    previous=ratio;
    assert(a.every((v,i)=>Number.isFinite(v)&&Math.abs(v)<=Math.abs(l[i])+1e-7));
    assert(b.every((v,i)=>Math.abs(v-a[i]*.25)<1e-7),"stereo link");
    const split=new MasterCompressor(rate,amount),[c,d]=outs();
    for(let i=0;i<count;i+=128)split.process(l.subarray(i,i+128),r.subarray(i,i+128),c.subarray(i,i+128),d.subarray(i,i+128));
    assert.deepEqual(a,c);assert.deepEqual(b,d);
    if(amount===100){
      const reduction=db(a,l,rate);
      assert(reduction< -6&&reduction> -18,"audible strong compression: "+reduction);
      assert(Math.abs(a[1]-l[1])<.0001,"no added sample latency");
      fx.setAmount(0);fx.process(l,r,a,b);
      const end=Math.round(.025*rate);
      assert.deepEqual(a.subarray(end),l.subarray(end));assert.deepEqual(b.subarray(end),r.subarray(end));
      assert.equal(fx.reduction,0);
      console.log(rate,"Hz, 100% steady gain:",reduction.toFixed(2),"dB");
    }
  }
  const gainAt=hz=>{
    const a=Float32Array.from({length:count},(_,i)=>.25*Math.sin(i*2*Math.PI*hz/rate));
    const [b,c]=outs();new MasterCompressor(rate,100).process(a,a,b,c);
    return db(b,a,rate);
  };
  assert(gainAt(45)>gainAt(1000)+1,"sidechain preserves low-end punch");
  const fx=new MasterCompressor(rate,0),a=new Float32Array(128),b=new Float32Array(128);
  for(let amount=0;amount<=100;amount++){
    fx.setAmount(amount);fx.process(l.subarray(0,128),r.subarray(0,128),a,b);
    assert(a.every(Number.isFinite)&&b.every(Number.isFinite));
  }
  assert.equal(masterCompressionSettings(0,rate).slope,0);
}
let processor;
const Base=class{constructor(){this.port={};}};
new Function("AudioWorkletProcessor","registerProcessor","sampleRate",code)(
  Base,(name,cls)=>{if(name==="interphace-master-compression")processor=cls;},48000);
const worklet=new processor({processorOptions:{amount:0}});
const input=Float32Array.from({length:128},(_,i)=>.2*Math.sin(i));
const a=new Float32Array(128),b=new Float32Array(128);
assert.equal(worklet.process([[input]],[[a,b]]),true);
assert.deepEqual(a,input);assert.deepEqual(b,input);
worklet.port.onmessage({data:100});worklet.process([[input,input]],[[a,b]]);
worklet.port.onmessage({data:null});assert.equal(worklet.process([[input,input]],[[a,b]]),false);
console.log("Master compressor: exact bypass, stereo link, smooth range, mono upmix, block parity and worklet lifecycle passed.");
