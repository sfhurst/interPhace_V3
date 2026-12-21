// Shared routing state. The chain groups equal
// positions and skips gaps. Only the eight B2 effects get slider slots.
const synthRouting = (() => {
  const modules = [
    ["transient", "Transient", 1], ["eq", "EQ", 2],
    ["bitCrush", "Bit Crush", 3], ["chorus", "Chorus", 6],
    ["convolution", "Convolution", 8], ["delay", "Delay", 7],
    ["detune", "Detune", 5], ["reverb", "Reverb", 8],
    ["saturation", "Saturation", 4], ["width", "Width", 9],
    ["noise", "Noise", 10]
  ].map(([id, name, initial]) => ({ id, name, initial, key: "synth.routing." + id }));
  const position = m => parameterState[m.key] ?? m.initial;
  function stages() {
    const groups = Array.from({ length: modules.length }, () => []);
    for (const m of modules) groups[position(m) - 1].push(m);
    return groups.filter(group => group.length).map(alphabetize);
  }
  function alphabetize(group) {
    return group.sort((a, b) => a.name.localeCompare(b.name, "en"));
  }
  function reset() {
    for (const m of modules) delete parameterState[m.key];
  }
  function orderSliders(page, suffix) {
    const sliders = new Map(page.sliders.map(s => [s.key, s]));
    let slot = 0;
    for (const group of stages()) {
      for (const m of group) {
        const slider = sliders.get("synth.effects." + m.id + suffix);
        if (slider) slider.slot = ++slot;
      }
    }
  }
  return { modules, stages, reset, alphabetize, orderSliders };
})();

{
  const parent = "sP-b2-p1";
  const location = "sP-b2-p1er";
  const { modules, stages, alphabetize } = synthRouting;
  DISPLAY_RECIPES[parent].titleTarget = location;
  for (const [id, suffix] of [[parent, "Preset"], ["sP-b2-p2", "Wet"]]) {
    const page = DISPLAY_RECIPES[id];
    const enter = page.onEnter;
    page.onEnter = () => {
      enter();
      synthRouting.orderSliders(page, suffix);
    };
  }

  function enabled(id) {
    if (id === "eq") return synthEq.enabled();
    if (id === "noise" || id === "transient") {
      const key = id === "noise" ? "synth.texture." : "synth.transient.";
      return parameterState[key + "source"] && (parameterState[key + "amount"] ?? (id === "noise" ? 0 : 35));
    }
    return parameterState["synth.effects." + id + "Preset"] && parameterState["synth.effects." + id + "Wet"];
  }

  const grid = { dynamic: true, cells: [] };
  // Physical row 2 is the first stage. An indented continuation belongs
  // to its preceding stage, including when it is a drop destination.
  const rowStage = [];
  function layout(chain = stages(), editing) {
    grid.cells = [];
    rowStage.length = 0;
    chain.forEach((group, stage) => {
      rowStage.push(stage);
      let col = 1;
      for (const m of group) {
        if (col > visibleBars()) { rowStage.push(stage); col = 2; }
        grid.cells.push({
          slot: rowStage.length * 8 + col++, module: m, label: m.name,
          state: enabled(m.id) ? "on" : "dim", highlighted: editing === m,
          ariaLabel: m.name + ", stage " + (stage + 1) + (group.length > 1 ? ", parallel" : "")
        });
      }
    });
  }
  function refresh(chain, editing) {
    layout(chain, editing);
    renderGrid(DISPLAY_RECIPES[location]);
  }
  function editRoute(slot) {
    const item = grid.cells.find(cell => cell.slot === slot)?.module;
    if (!item) return;
    const chain = stages();
    const current = () => chain.findIndex(group => group.includes(item));
    function move(target, parallel) {
      const from = current();
      const source = chain[from];
      let destination = chain[target];
      if (parallel && destination === source) {
        if (source.length > 1 || !from) return;
        destination = chain[from - 1];
      }
      if (parallel && !destination) return;
      source.splice(source.indexOf(item), 1);
      if (!source.length) chain.splice(from, 1);
      if (parallel) {
        destination.push(item);
        alphabetize(destination);
      } else {
        chain.splice(Math.max(0, target), 0, [item]);
      }
      refresh(chain, item);
    }
    return {
      refresh: () => refresh(chain, item),
      moveTo(row, column) {
        const stage = rowStage[Math.max(0, row - 2)] ?? chain.length;
        move(stage, column > 1);
      },
      arrow(key) {
        const at = current();
        if (key === "ArrowRight") move(at, true);
        else if (key === "ArrowLeft") move(at, false);
        else move(at + (key === "ArrowUp" ? -1 : 1), false);
      },
      commit() {
        chain.forEach((group, i) => {
          for (const m of group) parameterState[m.key] = i + 1;
        });
        queueProjectSave();
      },
      onClose: () => refresh()
    };
  }
  DISPLAY_RECIPES[location] = {
    location, parentLocation: parent, titleTarget: parent, pageTitle: "effects routing",
    color: SYNTH_ACCENT_COLOR, bottomMode: "page-navigation", grid, randomizeDisabled: true,
    parameterChecks: Object.fromEntries(modules.map(m => [m.key, v => Number.isInteger(v) && v >= 1 && v <= modules.length])),
    onEnter() {
      DISPLAY_RECIPES[parent].onEnter();
      layout();
    },
    get bottom() {
      const buttons = DISPLAY_RECIPES[parent].bottom;
      buttons[1].target = parent;
      buttons[1].press = { onHold() {
        stepEditor.close();
        synthRouting.reset();
        refresh();
        queueProjectSave();
      } };
      delete buttons[4].press;
      return buttons;
    },
    directGrid: true,
    stepEditor: editRoute
  };
}
