// Run in the browser with playback stopped. Does not change project state.
(async () => {
  const assert = (ok, message) => { if (!ok) throw Error(message); };
  const page = DISPLAY_RECIPES["dP-b2-p2"];
  assert(page.sliders[7].max === page.presets.length - 1, "Preset range");
  const render = settings => renderDrumBank(1, settings, () => true);
  const norm = data => Math.sqrt(data.reduce((sum, x) => sum + x*x, 0));
  const attack = [];
  for (const {name, values} of page.presets) {
    const buffers = await render(values);
    const levels = buffers.map(buffer => {
      const data = buffer.getChannelData(0);
      assert(data.every(x => Math.abs(x) < 1), name + " peak");
      return norm(data);
    });
    let last = 0;
    for (let v = 1; v <= 100; v++) {
      const layer = Math.max(1, Math.round(v / 25));
      const pair = levels.slice(2*layer-2, 2*layer).map(x => x*v/(25*layer));
      assert(Math.min(...pair) > last, name + " velocity " + v);
      last = Math.max(...pair);
    }
    if (name === "INIT" || name === "BRUSH") {
      attack.push(norm(buffers[6].getChannelData(0).subarray(0,240))/levels[6]);
    }
  }
  assert(attack[1] < attack[0], "Brush attack");
  const init = page.presets[0].values;
  for (const amount of [25, 50, 75, 100]) {
    const bank = await render([...init.slice(0, 7), amount]);
    for (const hit of bank) {
      const data = hit.getChannelData(0);
      assert(data[0] === 0 && norm(data.subarray(0, 48)) > 0, "Brush onset " + amount);
    }
  }
  const normal = (await render(init))[6].getChannelData(0);
  const shaped = (await render([...init.slice(0,6),1]))[6].getChannelData(0);
  assert(Math.abs(norm(shaped)/norm(normal)-1)<.0001,"Shape 1 level");
  assert(norm(shaped.map((v,i)=>v-normal[i])) < .12*norm(normal),"Shape 1 alignment");
  const silent = await render([0,0,0,0,0,0,100]);
  assert(silent.every(b => norm(b.getChannelData(0)) === 0),"Silent patch");
  return "Snare checks passed";
})();
