// B5 uses the same page presets as the sliders. The names are starting
// points only. The resulting values live entirely in normal project state.
const generatePretty = (() => {
  const voicePage = "sP-b1-p1py", tonePage = "sP-b1-p2py";
  const texturePage = "sP-b1-p3", contourPage = "sP-b4-p1py";
  const drawingPage = "sP-b4-p2py";
  const choose = list => list[Math.floor(Math.random() * list.length)];
  const vary = (value, radius) => Math.max(0, Math.min(100,
    Math.round(value + (Math.random() - Math.random()) * radius)));

  // Indexed by voice, in the order of the Voice slider. Retain some
  // unexpected pairings by occasionally choosing from the entire page.
  const families = [
    { tone: ["Mist", "Still", "Ripple", "Open"], contour: ["Soft", "Bloom", "Drop"], strikes: [2, 5] },
    { tone: ["Cavity", "Original", "Mist"], contour: ["Fade", "Soft", "Pluck"], strikes: [4, 5, 6] },
    { tone: ["Still", "Open", "Porcelain"], contour: ["Chime", "Drop", "Fade"], strikes: [3, 6] },
    { tone: ["Open", "Original", "Cavity"], contour: ["Drop", "Muted", "Piano"], strikes: [1, 2, 6] },
    { tone: ["Mist", "Pulse", "Bloom"], contour: ["Piano", "Soft", "Muted"], strikes: [1, 2, 3] }
  ];

  function variation(page, names, radius) {
    const slider = page.sliders.find(s => s.preset);
    const entries = slider.presetEntries;
    const targetName = names && choose(names);
    const preset = names && Math.random() < .75
      ? (entries.find(entry => entry.name === targetName) ?? choose(entries)) : choose(entries);
    for (const [key, value] of Object.entries(preset.values)) {
      if (page.randomizeExclude?.includes(key)) continue;
      const exact = key === "synth.pretty.voice" || (key === "synth.pretty.tremolo" && !value);
      parameterState[key] = exact ? value : vary(value, radius);
    }
  }

  function texture(family, whole) {
    // Direct P3 rolls always audition a layer. Whole patches may stay dry.
    const noise = whole && Math.random() < .48 ? 0 : choose([1,2,3,4,5,6,7]);
    const strike = whole && Math.random() < .55 ? 0 :
      choose(Math.random() < .75 ? family.strikes : [1,2,3,4,5,6,7,8]);
    parameterState["synth.texture.source"] = noise;
    parameterState["synth.texture.amount"] = vary([32,45,32,69,48,50,22,38][noise], 19);
    parameterState["synth.transient.source"] = strike;
    parameterState["synth.transient.amount"] = vary([35,30,36,48,17,44,34,15,19][strike], 13);
  }

  function drawing(page) {
    // Avoid turning a short articulation into a drone or moving a long
    // envelope by minutes. Keep each range on its own legal slider steps.
    for (const item of page.sliders) {
      if (item.disabledWhen?.() || page.randomizeExclude.includes(item.key)) continue;
      const s = activeSliderConfig(item);
      const key = s.storageKey ?? s.key;
      const value = parameterState[key] ?? s.value;
      const radius = s.slot === 1 ? Math.max(s.step, value * .15) : 20;
      const steps = Math.round((value - s.min + (Math.random() * 2 - 1) * radius) / s.step);
      parameterState[key] = Math.max(s.min, Math.min(s.max, +(s.min + steps * s.step).toFixed(2)));
    }
  }

  return function generatePretty(page, whole) {
    const locations = whole ? synthEnginePages([1, 3, 4]) : [page.location];
    for (const location of locations) {
      const recipe = DISPLAY_RECIPES[location];
      const family = families[parameterState["synth.pretty.voice"] ?? 0] ?? families[0];
      switch (location) {
        case voicePage: variation(recipe, null, 24); break;
        case tonePage: variation(recipe, family.tone, 22); break;
        case contourPage: variation(recipe, family.contour, 17); break;
        case texturePage: texture(family, whole); break;
        case drawingPage: drawing(recipe); break;
        case "sP-b3-p1":
          // Keep a useful passband when these controls reach the audio chain.
          parameterState["synth.filter.lowCut"] = Math.floor(Math.random() * 10);
          parameterState["synth.filter.highCut"] = 14 + Math.floor(Math.random() * 12);
          break;
        default: randomizeSliders(recipe);
      }
    }
    renderSliderChanges(page);
  };
})();
