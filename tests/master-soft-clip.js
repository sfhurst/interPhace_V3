// Exercise the same stereo PCM processor as the live master worklet.
const assert=require("node:assert/strict"),fs=require("node:fs");
const code=fs.readFileSync("master-compressor.js","utf8");
const {MasterSoftClip,masterSoftClipSettings,masterSoftClipPeak}=new Function(code+";return {MasterSoftClip,masterSoftClipSettings,masterSoftClipPeak}")();
for(const rate of [44100,48000,96000]){
  const n=rate, left=Float32Array.from({length:n},(_,i)=>1.3*Math.sin(i*2*Math.PI*110/rate));
  const right=left.map(x=>x*.35);
  let previous=Infinity;
  for(const amount of [0,1,25,50,75,100]){
    const a=new Float32Array(n),b=new Float32Array(n);
    const fx=new MasterSoftClip(rate,amount);fx.process(left,right,a,b);
    const {knee,ceiling}=masterSoftClipSettings(amount);
    assert(knee<ceiling);
    if(!amount){assert.deepEqual(a,left);assert.deepEqual(b,right);}
    for(let i=0;i<n;i++){
      const p=Math.abs(left[i]);
      assert(Number.isFinite(a[i])&&Math.abs(a[i])<=p+1e-7,"no gain boost");
      if(p<=knee) assert.equal(a[i],left[i],"lower signals exactly unchanged");
      assert(Math.abs(b[i]-a[i]*.35)<1e-7,"stereo pair stays linked");
    }
    const peak=a.reduce((m,x)=>Math.max(m,Math.abs(x)),0);
    assert(peak<=previous+1e-7,"progressive peak treatment");
    previous=peak;
    if(amount>=25)assert(peak<=ceiling+1e-7,"smooth bounded curve");
    const blocks=new MasterSoftClip(rate,amount),c=new Float32Array(n),d=new Float32Array(n);
    for(let i=0;i<n;i+=128)blocks.process(left.subarray(i,i+128),right.subarray(i,i+128),c.subarray(i,i+128),d.subarray(i,i+128));
    assert.deepEqual(c,a);assert.deepEqual(d,b);
    fx.setAmount(0);fx.process(left,right,a,b);
    const end=Math.round(.025*rate);
    assert.deepEqual(a.subarray(end),left.subarray(end));assert.deepEqual(b.subarray(end),right.subarray(end));
  }
  const {knee,ceiling}=masterSoftClipSettings(100);
  const veryQuiet=new Float32Array(128).fill(knee*.5),out=new Float32Array(128);
  new MasterSoftClip(rate,100).process(veryQuiet,veryQuiet,out,new Float32Array(128));assert.deepEqual(veryQuiet,out);
  const fx=new MasterSoftClip(rate,0);
  for(let amount=0;amount<=100;amount++){
    fx.setAmount(amount);fx.process(left.subarray(0,128),right.subarray(0,128),out,new Float32Array(128));
    assert(out.every(Number.isFinite));
  }
  assert.equal(masterSoftClipPeak(knee,knee,ceiling),knee);
  assert(Math.abs((masterSoftClipPeak(knee+1e-5,knee,ceiling)-knee)/1e-5-1)<1e-5,"smooth knee");
  console.log(rate,"Hz, max-input example output peak",previous.toFixed(4));
}
let Clipper;
new Function("AudioWorkletProcessor","registerProcessor","sampleRate",code)(
  class{constructor(){this.port={};}},(name,cls)=>{if(name==="interphace-master-soft-clip")Clipper=cls;},48000
);
const node=new Clipper({processorOptions:{amount:0}});
const data=Float32Array.from({length:128},(_,i)=>.9*Math.sin(i)),a=new Float32Array(128),b=new Float32Array(128);
assert.equal(node.process([[data]],[[a,b]]),true);assert.deepEqual(a,data);assert.deepEqual(b,data);
node.port.onmessage({data:100});
assert.equal(node.process([[data,data]],[[a,b]]),true);
node.port.onmessage({data:null});assert.equal(node.process([[data,data]],[[a,b]]),false);
console.log("Soft clip: exact bypass, quiet-signal parity, bounded peaks, stereo link and worklet lifecycle passed.");
