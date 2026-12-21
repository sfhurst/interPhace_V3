// Run from the project root with node tests/drone-controls.js
const assert = require("node:assert/strict");
const read = name => require("node:fs").readFileSync(name + ".js","utf8");
const pages = {};
for (let bank=1; bank<=4; bank++) {
  new Function("DISPLAY_RECIPES","workingPageButtons","DRONE_INTERNAL_BOTTOM",
    read("pages/dnP-b"+bank+"-p1"))(pages,()=>{},[]);
  const page = pages["dnP-b"+bank+"-p1"];
  assert.deepEqual(page.presets[0].values,page.sliders.filter(s=>!s.preset).map(s=>s.value));
}
const ui=read("display");
const [position,stored]=new Function(ui.slice(ui.indexOf("function sliderPosition("),ui.indexOf("function matchingPreset("))+
  "return [sliderPosition, sliderStoredValue]")();
const pitch=new Function(read("bed-processors")+"\nreturn droneFrequencies")();
const state={values:{},project:{root:60,scaleSteps:[0,2,4,5,7,9,11]}};
for (const [slot,count] of [[2,12],[3,5],[5,5]]) {
  const config=pages["dnP-b1-p1"].sliders[slot-1];
  assert.equal(new Set(config.detents).size,count);
  const key="app6_b1_p1_c"+slot;
  for (let raw=0;raw<=100;raw++) {
    const index=position(config,raw);
    assert.equal(index,Math.round(raw/100*(count-1)));
    state.values[key]=raw;
    const before=pitch(state);
    state.values[key]=stored(config,index);
    assert.equal(position(config,state.values[key]),index);
    assert.deepEqual(pitch(state),before);
  }
  delete state.values[key];
}
console.log("Drone defaults and 303 legacy control values passed");
