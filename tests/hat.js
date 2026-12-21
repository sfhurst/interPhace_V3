// Run in a browser with playback stopped.
(async () => {
  const assert = (ok, label) => { if (!ok) throw Error(label); };
  const page = DISPLAY_RECIPES["dP-b2-p3"];
  const render = settings => renderDrumBank(2, settings, () => true);
  const norm = x => Math.sqrt(x.reduce((sum, v) => sum + v*v, 0));
  const pcm = buffer => buffer.getChannelData(0);
  assert(page.sliders[7].max === page.presets.length-1, "Hat preset count");
  for (const p of page.presets) {
    const bank = await render([...p.values, p.trimDb ?? 0]);
    const full = norm(pcm(bank[6]));
    assert(full > 0, p.name);
    bank.forEach((b,i) => {
      const x = pcm(b);
      assert(x.every(v => Math.abs(v)<1), p.name+" peak");
      assert(Math.abs(norm(x)/full - (1+(i>>1))/4)<1e-5, p.name+" velocity");
    });
    if (p.name === "OPEN") assert(norm(pcm(bank[6]).slice(9600))>.01, "Open tail");
  }
  const init = page.presets[0].values;
  const a = pcm((await render(init))[6]);
  const b = pcm((await render(init))[6]);
  assert(a.every((v,i) => v===b[i]), "Repeatable bank");
  for (const shape of [1,100]) {
    const x = pcm((await render([...init.slice(0,6),shape,0]))[6]);
    assert(Math.abs(norm(x)/norm(a)-1)<1e-5, "Shape level");
    assert(x.reduce((s,v,i)=>s+v*a[i],0)/norm(x)/norm(a)>.9, "Shape alignment");
  }
  assert((await render([50,0,0,0,0,32,100,100])).every(b=>norm(pcm(b))===0), "Silent patch");
  return "Hat checks passed";
})();
