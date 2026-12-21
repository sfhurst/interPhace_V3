const assert = require('node:assert/strict');
const read = f => require('node:fs').readFileSync(f+'.js','utf8');
const registry = read('recipe-registry');
const scales = new Function(registry.slice(registry.indexOf('const PROJECT_SCALES'), registry.indexOf('function projectScaleSteps'))+'return PROJECT_SCALES')();
const pitches = new Function(read('bed-processors')+'\nreturn droneFrequencies')();
const notes = (root,scaleSteps,harmony,reg,spread,rate=48000) => Array.from(pitches({
  project:{root,scaleSteps}, values:{app6_b1_p1_c2:harmony,app6_b1_p1_c4:reg,app6_b1_p1_c5:spread}
},rate),f=>69+12*Math.log2(f/440));
const major = scales[0].steps;
const pages = {};
new Function('DISPLAY_RECIPES','workingPageButtons','DRONE_INTERNAL_BOTTOM',read('pages/dnP-b1-p1'))(pages,()=>{},[]);
for (const [name,expected] of [['OCTAVES',[48,60,72,84,96]],['LUMINOUS',[60,72,79,88,98]]]) {
  const [,harmony,count,reg,spread] = pages['dnP-b1-p1'].presets.find(p=>p.name===name).values;
  assert.equal(count,100);
  assert.deepEqual(notes(60,major,harmony,reg,spread).map(Math.round),expected);
}
// Saved Update 15 settings remain available.
assert.deepEqual(notes(60,major,55,50,88).map(Math.round),[48,60,84,96,120]);
assert.deepEqual(notes(60,major,100,75,72).map(Math.round),[60,72,79,100,110]);
let count=0;
for(const {steps} of scales) for(let root=60;root<72;root++)
for(let reg=0;reg<=100;reg+=25) for(let spread=0;spread<=100;spread+=25)
for(let k=0;k<12;k++) {
  const harmony=Math.round(k*100/11);
  const midi=notes(root,steps,harmony,reg,spread);
  assert.deepEqual(midi,notes(root,steps,harmony,reg,spread,44100));
  for(const n of midi) {
    assert(Math.abs(n-Math.round(n))<1e-8);
    assert(steps.includes((Math.round(n)-root+120)%12));
    assert(440*2**((n-69)/12)<=16000);
    if(k===6) assert.equal((Math.round(n)-root+120)%12,0);
  }
  count++;
}
assert.equal(count,21600);
console.log(count,'pitch combinations passed');
