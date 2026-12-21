const SYNTH_BANKS = {
  1: { fm: ["p1fm", "p2fm", "p3"], pretty: ["p1py", "p2py", "p3"] },
  2: ["p1", "p2"],
  3: ["p1", "p2", "p3", "p4"],
  4: { fm: ["p1fm", "p2fm", "p3fm"], pretty: ["p1py", "p2py"] }
};
const SYNTH_BANK_ICONS = ["synth-carrier", "synth-effects", "synth-filter", "synth-envelope"];
const SYNTH_BANK_LABELS = ["Carrier", "Effects", "Filter", "Envelope"];
const synthPageByBank = {};

function synthEngine() {
  return parameterState.synthEnginePretty ? "pretty" : "fm";
}

function synthBankPages(bank) {
  return SYNTH_BANKS[bank][synthEngine()] ?? SYNTH_BANKS[bank];
}

function synthEngineLocation(location) {
  const match = location?.match(/^sP-b([14])-(p\d)(?:fm|py)$/);
  if (!match) return location;
  const [, bank, slot] = match;
  const pages = synthBankPages(bank);
  const requested = location.split("-").at(-1);
  if (pages.includes(requested)) return location;
  const page = pages.find((option) => option.startsWith(slot)) ?? pages.at(-1);
  return `sP-b${bank}-${page}`;
}

function synthResumePage() {
  return synthEngineLocation(lastWorkingDisplayByPhace.sP ?? `sP-b1-${synthBankPages(1)[0]}`);
}

function synthEnginePages(banks) {
  return banks.flatMap((bank) => synthBankPages(bank).map((page) => `sP-b${bank}-${page}`));
}

const fmGeneratePress = generatePress(() => synthEnginePages([1, 3, 4]));
const synthGeneratePress = {
  onClick: page => synthEngine() === "pretty" ? generatePretty(page, false) : fmGeneratePress.onClick(page),
  onHold: page => synthEngine() === "pretty" ? generatePretty(page, true) : fmGeneratePress.onHold(page)
};

function resetSynthEngine(activePage) {
  synthEq.clearMemory();
  synthRouting.reset();
  clearDelayEdits();
  clearConvolutionEdits();
  const pages = [...synthEnginePages([1, 2, 3, 4]), "sP-b6-p1"];
  for (const location of pages) {
    const recipe = DISPLAY_RECIPES[location];
    for (const slider of recipe.sliders) {
      delete parameterState[slider.key];
      if (slider.alternateKey) delete parameterState[slider.alternateKey];
      if (slider.rangeKey) delete parameterState[slider.rangeKey];
    }
    if (recipe.envelopeBinding) drawnEnvelopeEditor.restoreCurve(recipe.envelopeBinding);
  }
  changeDisplay(activePage.location, true);
}

function synthWorkingRecipe(location, bank, page, engine) {
  return {
    location, title: "interPhace", bottomMode: "page-navigation",
    matchPresets: true,
    color: SYNTH_ACCENT_COLOR,
    onEnter() {
      if (bank !== 1 || engine) synthPageByBank[`${bank}:${bank === 1 || bank === 4 ? synthEngine() : "shared"}`] = page;
      lastWorkingDisplayByPhace.sP = location;
    },
    get bottom() {
      const buttons = SYNTH_BANK_ICONS.map((icon, index) => {
        const slot = index + 1;
        const pages = synthBankPages(slot);
        const active = bank === slot;
        const remembered = synthPageByBank[`${slot}:${slot === 1 || slot === 4 ? synthEngine() : "shared"}`];
        const current = active ? page : (remembered ?? pages[0]);
        const target = active ? pages[(pages.indexOf(current) + 1) % pages.length] : current;
        return {
          icon, label: SYNTH_BANK_LABELS[index], active, pageNumber: current[1], target: `sP-b${slot}-${target}`,
          press: active ? { onHold: resetPageSliders } : undefined
        };
      });
      buttons.push(
        {
          icon: "random", label: "Generate",
          press: synthGeneratePress
        },
        { icon: "phace", label: "synthPhace settings", target: "sP-b6-p1", press: { onHold: resetSynthEngine } }
      );
      return buttons.map((button) => ({ ...button, color: SYNTH_ACCENT_COLOR }));
    }
  };
}

function synthDrawingRecipe(engine, page, defaultName, defaultLength, preview) {
  const location = `sP-b4-${page}`;
  const binding = `synth.${engine}.drawn`;
  const presetKey = binding + ".preset";
  const rangeKey = binding + ".range";
  const longKey = binding + ".longLength";
  const customPreset = 18;
  const usingDefault = () => !parameterState[presetKey];
  return Object.assign(synthWorkingRecipe(location, 4, page, engine), {
    pageTitle: "drawn envelope",
    sliders: [
      {
        slot: 1, key: `${binding}.length`, label: "LENGTH", value: 2, min: .02, max: 20, step: .02,
        displayFormat: { type: "fixed-suffix", digits: 3, value: " s" },
        rangeKey: rangeKey, rangeDefault: "short", alternateKey: longKey,
        ranges: {
          short: {},
          long: { min: 20, max: 180, step: .5, value: 20, storageKey: longKey,
            displayFormat: { type: "fixed-suffix", digits: 1, value: " s" } }
        },
        disabledWhen: usingDefault,
        onValueClick() {
          if (!usingDefault()) parameterState[rangeKey] =
            parameterState[rangeKey] === "long" ? "short" : "long";
        }
      },
      { slot: 2, key: `${binding}.smoothing`, label: "SMOOTHING", value: 100, min: 0, max: 100,
        step: 1, displayFormat: { type: "suffix", value: "%" }, disabledWhen: usingDefault },
      { slot: 3, key: presetKey, label: "PRESET", value: 0, min: 0, max: customPreset, step: 1,
        displayValues: [defaultName, "Pluck", "Bell", "Swell", "Reverse", "Pulse 2", "Pulse 3", "Pulse 4", "Pulse 8",
          "Echo", "Reverse Echo", "Bounce", "Heartbeat", "Breathing", "Tremolo", "Stutter", "Sidechain", "Random Peaks", "Custom"] }
    ],
    randomizeExclude: [presetKey],
    envelopePresetKey: presetKey,
    customPreset,
    envelopePreview: preview,
    sliderDisplay(config) {
      if (config.slot !== 1 || !usingDefault()) return config;
      const length = defaultLength();
      return { ...config, min: length > 20 ? 20 : .02, max: length > 20 ? 180 : 20,
        step: "any", displayValue: length, displayFormat: { type: "fixed-suffix", digits: 3, value: " s" } };
    },
    onStateChange: () => playback.refreshArpCache(),
    envelope: true,
    envelopeBinding: binding,
    envelopeSmoothingKey: `${binding}.smoothing`
  });
}
