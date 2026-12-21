const DRUM_INSTRUMENTS = [
  { name: "kick", color: "color-dp-kick-red" },
  { name: "snare", color: "color-dp-snare-green" },
  { name: "hat", color: "color-dp-hat-yellow" }
];
const DRUM_VARIATIONS = ["c", "v", "r"];
const DRUM_STYLES = ["rand", "hampton", "lofi", "boom bap", "dilla", "romil", "dre"];
const drumVariationByInstrument = ["c", "c", "c"];

const DRUM_REPEAT_OPTIONS = [
  ["", SLIDER_EMPTY_READOUT, []],
  ["2", "Double", [[0, 1], [0.5, 0.72]]],
  ["3", "Triple", [[0, 1], [0.33, 0.78], [0.66, 0.62]]],
  ["4", "Four Hits", [[0, 1], [0.25, 0.82], [0.5, 0.68], [0.75, 0.56]]],
  ["FL", "Flam", [[0, 0.52], [0.16, 1]]],
  ["DR", "Drag", [[0, 0.38], [0.18, 0.56], [0.38, 1]]],
  ["ST", "Stutter", [[0, 1], [0.2, 0.82], [0.4, 0.66], [0.6, 0.52], [0.8, 0.4]]],
  ["UP", "Rise", [[0, 0.42], [0.33, 0.68], [0.66, 1]]],
  ["DN", "Fade", [[0, 1], [0.33, 0.68], [0.66, 0.42]]],
  ["GD", "Ghost Drag", [[0, 0.32], [0.22, 0.46], [0.46, 1]]],
  ["LD", "Late Dbl", [[0, 1], [0.72, 0.64]]],
  ["AC", "Acc. Dbl", [[0, 1], [0.12, 0.48]]],
  ["", SLIDER_EMPTY_READOUT, []]
];
const DRUM_REPEAT_TICKS = 5;

function drumWorkingRecipe(bank, instrument, variation = "") {
  const { name, color } = DRUM_INSTRUMENTS[instrument - 1];
  const nextInstrument = instrument % DRUM_INSTRUMENTS.length + 1;
  return {
    location: `dP-b${bank}-p${instrument}${variation}`,
    color, title: "interPhace", bottomMode: "page-navigation",
    ...(bank !== 2 && {
      stepBrightness: (slot) => readDrumValue(instrument, "v", slot),
      stepBorders: (slot) => drumStepBorders(instrument, slot)
    }),
    ...(bank === 1 && {
      nextGridState: (slot) => cycleDrumStep(instrument, slot)
    }),
    ...(bank === 3 && variation === "r" && {
      stepEditor: (slot) => drumRepeatEditor(instrument, slot),
      stepMarkers: (slot) => {
        const [, label, hits] = drumRepeatOption(instrument, slot);
        return { label, hits };
      }
    }),
    ...(bank === 3 && variation !== "r" && {
      stepEditor: (slot) => drumStepEditor(instrument, variation, slot),
      stepLabel: (slot, state) => state === "empty" ? "" : `${readDrumValue(instrument, variation, slot)}%`
    }),
    onEnter() {
      if (variation) drumVariationByInstrument[instrument - 1] = variation;
    },
    get bottom() {
      const current = drumVariationByInstrument[instrument - 1];
      const next = DRUM_VARIATIONS[(DRUM_VARIATIONS.indexOf(current) + 1) % DRUM_VARIATIONS.length];
      return [
        { icon: name, label: name, target: `dP-b1-p${bank === 1 ? nextInstrument : instrument}`, active: bank === 1 },
        { icon: "drum-synth", label: "Drum synth", pageNumber: instrument, target: `dP-b2-p${bank === 2 ? nextInstrument : instrument}`, active: bank === 2 },
        { icon: "drum-chance", label: "Drum variation", pageNumber: `${instrument}${current.toUpperCase()}`, target: `dP-b3-p${instrument}${bank === 3 ? next : current}`, active: bank === 3 },
        { label: "Generate style", choiceKey: "style.drum", choices: DRUM_STYLES },
        { icon: "random", label: "Generate", press: drumGeneratePress(bank, instrument, variation) },
        { icon: "phace", label: "drumPhace settings", target: "dP-b6-p1", press: { onHold: resetPhace } }
      ].map((config) => ({
        ...config, color,
        ...(config.active && { press: { onHold: (page) => resetDrumPage(page, bank, instrument, variation) } })
      }));
    }
  };
}

function drumGeneratePress(bank, instrument, variation) {
  if (bank === 2) return generatePress(() => DRUM_INSTRUMENTS.map((_, index) => `dP-b2-p${index + 1}`));

  function generate(page, parts, variations) {
    for (const part of parts) {
      if (bank === 1) generateDrumPattern(part);
      else for (const field of variations) {
        generateDrumStepVariation(DISPLAY_RECIPES[`dP-b3-p${part}${field}`], part, field);
      }
    }
    renderGrid(page);
  }

  return {
    ...(variation !== "r" && { onClick: (page) => generate(page, [instrument], [variation]) }),
    onHold: (page) => generate(page, DRUM_INSTRUMENTS.map((_, index) => index + 1), ["c", "v"])
  };
}

function drumStepBorders(instrument, slot) {
  if (!parameterState["drum.borders"]) return;
  // Kick: Hat/Snare. Snare: Hat/Kick. Hat: Snare/Kick.
  const [top, bottom] = [[3, 2], [3, 1], [2, 1]][instrument - 1];
  const colorAt = (part) => {
    const volume = readDrumValue(part, "v", slot);
    if (volume <= 0) return;
    const { color } = DRUM_INSTRUMENTS[part - 1];
    return `color-mix(in srgb, var(--${color}) ${stepBrightnessPercent(volume)}, var(--ui-line))`;
  };
  return { top: colorAt(top), bottom: colorAt(bottom) };
}

function resetDrumPage(page, bank, instrument, variation) {
  if (bank === 2) {
    resetPageSliders(page);
    return;
  }
  for (const { slot } of page.grid.cells) {
    if (!visibleBarSlot(slot)) continue;
    const key = gridStateKey(page, slot);
    if (bank === 1) writeDrumValue(instrument, "v", slot, 0);
    else {
      gridState.delete(`${key}:${variation}`);
      if (variation === "v") {
        gridState.delete(`${key}:volumeBase`);
        if (gridState.get(key) === "dim") gridState.set(key, "on");
      }
    }
  }
  renderGrid(page);
}

function drumGrid(instrument, channel) {
  const { name, color } = DRUM_INSTRUMENTS[instrument - 1];
  const pattern = channel === "pattern";
  const binding = { type: "drum-grid", instrument: name, channel };
  if (!pattern) binding.displayChannel = "pattern";
  const stateLabels = channel === "chance" ? { on: "100%", dim: "100%" }
    : channel === "volume" ? { on: "100%", dim: "50%" } : undefined;
  return {
    ...(pattern ? {} : { sourceLocation: `dP-b1-p${instrument}` }),
    cells: Array.from({ length: 128 }, (_, index) => ({
      slot: index + 1, color, state: "empty", binding,
      divider: [4, 8, 12].includes(Math.floor(index / 8) + 1),
      ...(pattern ? { states: ["empty", "on", "dim"] } : { stateLabels })
    }))
  };
}

function readDrumValue(instrument, variation, slot) {
  const page = `dP-b1-p${instrument}`;
  const state = gridState.get(`${page}:${slot}`);
  if (!state || state === "empty") return 0;
  return gridState.get(`${page}:${slot}:${variation}`) ?? (variation === "v" && state === "dim" ? 50 : 100);
}

function writeDrumValue(instrument, variation, slot, value) {
  const key = `dP-b1-p${instrument}:${slot}`;
  if (value === 0) {
    gridState.delete(key);
    for (const field of ["c", "v", "r", "volumeBase"]) gridState.delete(`${key}:${field}`);
    return "empty";
  }
  if (variation === "v" && !gridState.has(`${key}:volumeBase`)) {
    const previous = gridState.get(key);
    if (previous === "on" || previous === "dim") gridState.set(`${key}:volumeBase`, previous === "dim" ? 50 : 100);
  }
  const volume = variation === "v" ? value : readDrumValue(instrument, "v", slot) || 100;
  const state = volume < 100 ? "dim" : "on";
  gridState.set(key, state);
  gridState.set(`${key}:${variation}`, value);
  return state;
}

function cycleDrumStep(instrument, slot) {
  const volume = readDrumValue(instrument, "v", slot);
  const next = writeDrumValue(instrument, "v", slot, volume === 0 ? 100 : volume > 50 ? 50 : 0);
  gridState.delete(`dP-b1-p${instrument}:${slot}:volumeBase`);
  return next;
}

function drumStepEditor(instrument, variation, slot) {
  const values = [readDrumValue(instrument, variation, slot)];
  return {
    values, label: variation === "c" ? "CHANCE" : "VOLUME", max: 100,
    format: (value) => `${value}%`,
    write: () => writeDrumValue(instrument, variation, slot, values[0])
  };
}


function drumRepeatOption(instrument, slot) {
  const code = gridState.get(`dP-b1-p${instrument}:${slot}:r`);
  return DRUM_REPEAT_OPTIONS.find((option) => option[0] === code) ?? DRUM_REPEAT_OPTIONS[0];
}

function drumRepeatEditor(instrument, slot) {
  const key = `dP-b1-p${instrument}:${slot}:r`;
  const index = DRUM_REPEAT_OPTIONS.indexOf(drumRepeatOption(instrument, slot));
  const values = [index * DRUM_REPEAT_TICKS + (index ? Math.floor(DRUM_REPEAT_TICKS / 2) : 0)];
  const optionAt = (value) => DRUM_REPEAT_OPTIONS[Math.floor(value / DRUM_REPEAT_TICKS)];
  return {
    values, label: "REPEAT", max: DRUM_REPEAT_OPTIONS.length * DRUM_REPEAT_TICKS - 1,
    format: (value) => optionAt(value)[1],
    write() {
      const [code] = optionAt(values[0]);
      if (!code) {
        gridState.delete(key);
        return;
      }
      if (!readDrumValue(instrument, "v", slot)) writeDrumValue(instrument, "v", slot, 100);
      gridState.set(key, code);
    }
  };
}
