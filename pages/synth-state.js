const SYNTH_CURVE_KEYS = ["synth.fm.drawn", "synth.pretty.drawn"];
let synthParameterKeys;

function captureSynthState() {
  const parameters = Object.fromEntries([...synthParameterKeys]
    .filter((key) => Object.hasOwn(parameterState, key))
    .map((key) => [key, parameterState[key]]));
  const curves = Object.fromEntries(SYNTH_CURVE_KEYS.map((key) => [key, drawnEnvelopeEditor.readCurve(key)]));
  return { widthVersion: 1, envelopeVersion: 1, parameters, curves, pages: { ...synthPageByBank }, location: synthResumePage() };
}

function applySynthState(saved) {
  for (const key of synthParameterKeys) {
    const value = saved.parameters?.[key];
    if (typeof value === "boolean" || typeof value === "string" || Number.isFinite(value)) {
      // Older FM presets saved fractional rounding residue on this whole-percent slider.
      parameterState[key] = key === "synth.fm.envelope.decayPercent" && Number.isFinite(value)
        ? Math.round(value) : value;
    } else {
      delete parameterState[key];
    }
  }
  for (const key of SYNTH_CURVE_KEYS) drawnEnvelopeEditor.restoreCurve(key, saved.curves?.[key]);
  for (const key of Object.keys(synthPageByBank)) delete synthPageByBank[key];
  for (const [bank, pages] of Object.entries(SYNTH_BANKS)) {
    const variants = Array.isArray(pages) ? { shared: pages } : pages;
    for (const [engine, options] of Object.entries(variants)) {
      const key = `${bank}:${engine}`;
      if (options.includes(saved.pages?.[key])) synthPageByBank[key] = saved.pages[key];
    }
  }
  if (saved.location?.match?.(/^sP-b[1-4]-/) && DISPLAY_RECIPES[saved.location]) {
    lastWorkingDisplayByPhace.sP = saved.location;
  } else {
    delete lastWorkingDisplayByPhace.sP;
  }
  lastWorkingDisplayByPhace.sP = synthResumePage();
}

