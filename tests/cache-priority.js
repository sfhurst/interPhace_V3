// Run from the project root with node tests/cache-priority.js.
// Byte-sized stand-ins exercise the production cache without an audio device.
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {runInNewContext} = require("node:vm");
const {setTimeout: wait} = require("node:timers/promises");
const create = runInNewContext(readFileSync("audio-cache.js","utf8")+"\ncreateAudioCache",
  {window:{}, console, performance, setTimeout, clearTimeout, queueMicrotask});

(async () => {
  const cache = create(100);
  const renders = [];
  function ask(key,size,priority,delay=0) {
    cache.request(key,size,async () => {
      renders.push(key);
      return [{numberOfChannels:1,length:size/4}];
    },{size,priority,delay});
  }
  async function settled() {
    await Promise.resolve();
    for (let i=0; i<100 && cache.report().pending; i++) await wait(5);
    const d=cache.report();
    assert.equal(d.pending+d.failures,0);
    assert.ok(d.peakBytes<=100);
    assert.equal(d.ready+d.deferred,d.expected);
    return d.entries;
  }
  // Request out of order. Even a delayed root must own its space immediately.
  ask("inactive",20,240);
  ask("other",32,40);
  ask("drums",8,30);
  ask("melody",32,3);
  ask("root",60,0,15);
  let entries=await settled();
  assert.equal(entries.other.status,"deferred");
  assert.deepEqual(renders.sort(),["drums","melody","root"]);
  // Same versions, new melody. A recent read cannot outrank the new selection.
  cache.read("melody");
  ask("other",32,3);
  ask("melody",32,40);
  entries=await settled();
  assert.equal(entries.other.status,"ready");
  assert.equal(entries.melody.status,"deferred");
  assert.equal(entries.root.builds,1);
  // A smaller root makes room for all queued pitches without resubmitting them.
  ask("root",8,0);
  entries=await settled();
  assert.equal(cache.report().deferred,0);
  assert.equal(cache.bytes,100);
  assert.equal(entries.drums.builds,1);
  // A superseded render cannot install its stale result.
  let finish;
  cache.request("root",12,()=>new Promise(resolve=>{finish=resolve;}),{size:12});
  for(let i=0;i<100 && !finish;i++) await wait(5);
  assert.ok(finish);
  ask("root",16,0);
  finish([{numberOfChannels:1,length:3}]);
  await settled();
  assert.equal(cache.read("root",16)[0].length,4);
  assert.equal(cache.read("root",12),undefined);
  console.log("Cache priority checks passed");
})().catch(error=>{console.error(error);process.exitCode=1;});
