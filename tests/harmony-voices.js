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
for(const rate of [44100,48000,96000]){
 const {voice,render}=processor(read("."),rate);
 const initial=voice.freq.slice();
 const room=voice.dL;
 const classes=()=>Array.from(voice.freq,f=>Math.round(69+12*Math.log2(f/440))%12);
 const send=notes=>voice.port.onmessage({data:{type:"harmony",notes}});
 const ref=render(rate);
 if(process.argv[2])assert.deepEqual(ref,processor(read(process.argv[2]),rate).render(rate));
 const run=()=>{
  const out=render(rate);
  assert(out.every(c=>c.every(Number.isFinite)));
  assert.equal(voice.dL,room);
 };
 send([4,7,11]);run();
 assert(classes().every(n=>[4,7,11].includes(n)));
 const old=classes(),prev=voice.freq.slice();
 send([0,4,7]);run();
 assert(classes().every(n=>[0,4,7].includes(n)));
 old.forEach((n,i)=>{if(n===4||n===7)assert.equal(voice.freq[i],prev[i])});
 send([9,0,4]);render(200);send([11,2,6]);render(300);send([]);
 run();run();assert.deepEqual(voice.freq,initial);
 console.log(rate,"Hz passed");
}
