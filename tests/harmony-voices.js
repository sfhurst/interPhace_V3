// node tests/harmony-voices.js
const assert=require("node:assert/strict");
const read=path=>require("node:fs").readFileSync(path+"/bed-processors.js","utf8");
const processor=(source,rate)=>{
 let Voice,frame=0;
 const register=new Function(source+"\nreturn registerBedProcessors")();
 register(class {constructor(){this.port={}}},(name,T)=>{if(name.endsWith("drone"))Voice=T},rate,()=>frame);
 const voice=new Voice({processorOptions:{state:{values:{app6_b1_p1_c3:100},project:{root:64,scaleSteps:[0,2,3,5,7,8,10]}}}});
 return {voice,render(n){
  const pair=[new Float32Array(n),new Float32Array(n)];
  voice.process([],[pair]);frame+=n;
  return pair;
 }};
};
// With Harmony Follow removed, equivalent static patches must render exactly
// as in the preceding build, including at alternate sample rates.
for(const rate of [44100,48000,96000]){
 const {voice,render}=processor(read("."),rate);
 const initial=voice.freq.slice(),room=voice.dL;
 const ref=render(rate);
 if(process.argv[2])assert.deepEqual(ref,processor(read(process.argv[2]),rate).render(rate));
 voice.port.onmessage({data:{type:"harmony",notes:[4,7,11]}});
 const out=render(rate);
 assert(out.every(c=>c.every(Number.isFinite)));
 assert.equal(voice.dL,room);
 assert.deepEqual(voice.freq,initial);
 console.log(rate,"Hz passed: static drone, no follow");
}
