// Run from the project root with node tests/drum-glue.js
const assert = require("node:assert/strict");
const Glue = new Function(require("node:fs").readFileSync("drum-glue.js","utf8")+"\nreturn DrumGlue")();
const energy = x => x.reduce((s,v)=>s+v*v,0);
for (const rate of [44100,48000,96000]) {
  const dry = Float32Array.from({length:rate}, (_,i)=>
    .75*Math.cos(i*2*Math.PI*80/rate)*Math.exp(-(i%(rate/4))/(.04*rate)));
  for (const amount of [0,1,25,50,75,100]) {
    const fx = new Glue(rate, amount), wet = new Float32Array(rate);
    fx.process(dry,wet);
    if (!amount) assert.deepEqual(wet,dry);
    assert(wet[0]>.5 && wet.every(v=>Math.abs(v)<1));
    const blocks = new Glue(rate,amount), copy=dry.slice();
    for(let i=0;i<rate;i+=128) {
      const chunk=copy.subarray(i,i+128);
      blocks.process(chunk,chunk);
    }
    assert.deepEqual(copy,wet);
    // Post-fader feedback and saturation reduce the effective fader range.
    const cut = dry.map(v=>v*.25);
    new Glue(rate,amount).process(cut,cut,dry);
    const delta = 10*Math.log10(energy(cut)/energy(wet));
    assert(delta < -8 && delta > -13, amount+" fader response "+delta);
    fx.setAmount(0);
    fx.process(dry,wet);
    assert.deepEqual(wet.subarray(Math.ceil(.012*rate)),dry.subarray(Math.ceil(.012*rate)));
  }
  const fx = new Glue(rate,0);
  for (let i=0;i<=100;i++) {
    fx.setAmount(i);
    const out = new Float32Array(128);
    fx.process(dry.subarray(i*128,i*128+128),out);
    assert(out.every(Number.isFinite));
  }
}
console.log("Glue tests passed");
