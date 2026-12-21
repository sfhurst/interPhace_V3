// Run in a disposable browser session at both phone and laptop widths.
(() => {
  const n = innerWidth <= 700 ? 4 : 8;
  const assert = (ok, msg) => { if (!ok) throw Error(msg); };
  const grid = document.getElementById("ui-grid");
  const cells = [...grid.children];
  const ctx = new OfflineAudioContext(1, 48000, 48000);
  const clock = {...stepTiming(100,0), root:60, scale:0};
  const saved = {...parameterState};
  try {
    for (const bars of [1, 3, 4, 5, 8]) {
      parameterState["drum.loopLength"] = bars;
      parameterState["arp.loopLength"] = bars-1;
      const length = Math.min(n,bars);
      const d = createDrumAudition(ctx,clock);
      const a = createPitchedAudition(ctx,clock,()=>({pattern:false,phrase:1}));
      for (let step=0; step<260; step++) {
        const slot = d.slotAt(step);
        assert(slot === arpMelodySlot(step % (length*16)), "Drum wrap");
        assert(a.readPosition(step,{pattern:false}).localStep === step%(length*16), "Melody wrap");
        const b2 = a.readPosition(step,{pattern:true});
        assert(b2.localStep===step%(n*8) && b2.loopSteps===n*8, "Workspace wrap");
      }
      for (const [phace,offset] of [["aP",1],["dP",0]]) {
        changeDisplay(phace+"-b6-p1",true);
        const slider=document.getElementById("ui-slider-s01-input");
        assert(+slider.max===n-offset && +slider.value===length-offset,"B6 "+phace);
        assert(parseInt(document.getElementById("ui-slider-s01-value").textContent)===length,"Readout");
      }
      assert(planDrumKit(["drums"]).bars===length && planMelodyKit().bars===length,"WAV loop");
      assert(parameterState["drum.loopLength"]===bars && parameterState["arp.loopLength"]===bars-1,"Changed saved loop");
    }
    let reference;
    for (const id of Object.keys(DISPLAY_RECIPES)) {
      if (id === "template-all") continue;
      parameterState.synthEnginePretty = id.endsWith("py");
      changeDisplay(id,true);
      if (!grid.offsetWidth) continue;
      const geometry = JSON.stringify(cells.map(c => {
        const r = c.getBoundingClientRect();
        return [r.x, r.y, r.width, r.height];
      }));
      if (!reference) reference = geometry;
      assert(geometry === reference, id + " changed the shared grid");
      cells.forEach((cell,i)=>assert(Boolean(cell.offsetWidth)===(i%8<n),id+" slot "+(i+1)));
      assert(cells[8].offsetLeft===cells[0].offsetLeft && cells[8].offsetTop>cells[0].offsetTop,"Stride");
    }
  } finally { Object.assign(parameterState,saved); for (const k in parameterState) if (!(k in saved)) delete parameterState[k]; }
})();
