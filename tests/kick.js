// Run from project root with node tests/kick.js
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const recipes = {};
const load = name => readFileSync(name, "utf8");
new Function("DISPLAY_RECIPES","drumWorkingRecipe",load("pages/dP-b2-p1.js"))(recipes,()=>({}));
const page = recipes["dP-b2-p1"];
const render = new Function(load("drum-audio.js")+"\nreturn renderKickSamples")();
assert.equal(page.presets.length, page.sliders[7].max + 1);
for (const p of page.presets) {
  const levels = [];
  let peak = 0;
  for (let layer=1; layer<=4; layer++) {
    for (let variant=0; variant<2; variant++) {
      const data = new Float32Array(p.values[3]*48);
      render(data, [...p.values,p.trimDb], layer/4, variant);
      let energy=0;
      for (const sample of data) {
        energy += sample*sample;
        peak=Math.max(peak,Math.abs(sample));
      }
      assert(energy>0 && peak<1 && data[0]===0 && Math.abs(data[data.length-1])<.0001,p.name);
      levels.push(Math.sqrt(energy));
    }
  }
  let last=0;
  for (let volume=1; volume<=100; volume++) {
    const layer=Math.max(1,Math.round(volume/25));
    const pair=levels.slice(2*layer-2,2*layer).map(x=>x*volume/(25*layer));
    assert(Math.min(...pair)>last,p.name+" volume "+volume);
    last=Math.max(...pair);
  }
  console.log(p.name, "peak",peak.toFixed(3),"volume sweep passed");
}
const hard = new Float32Array(60*48);
render(hard,[80,220,15,60,100,100,0],1,0);
assert(hard.every(x=>Math.abs(x)<1));
