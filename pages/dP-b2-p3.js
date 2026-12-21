DISPLAY_RECIPES["dP-b2-p3"] = Object.assign(drumWorkingRecipe(2, 3), {
  pageTitle: "hat synth",
  matchPresets: true,
  presetFeedback: "selected",
  sliders: [
    {"slot": 1, "key": "drum.hat.tone", "label": "TONE", "value": 50, "min": 0, "max": 100, "step": 1, "color": "color-dp-hat-yellow"},
    {"slot": 2, "key": "drum.hat.metal", "label": "METAL", "value": 0, "min": 0, "max": 100, "step": 1, "color": "color-dp-hat-yellow"},
    {"slot": 3, "key": "drum.hat.noise", "label": "NOISE", "value": 100, "min": 0, "max": 100, "step": 1, "color": "color-dp-hat-yellow"},
    {"slot": 4, "key": "drum.hat.click", "label": "CLICK", "value": 0, "min": 0, "max": 100, "step": 1, "color": "color-dp-hat-yellow"},
    {"slot": 5, "key": "drum.hat.ring", "label": "RING", "value": 0, "min": 0, "max": 100, "step": 1, "color": "color-dp-hat-yellow"},
    {
      slot: 6, key: "drum.hat.decay", label: "DECAY", alternateLabel: "OPEN",
      value: 32, min: 8, max: 140, step: 1, suffix: " ms", color: "color-dp-hat-yellow",
      rangeKey: "drum.hat.edit", rangeDefault: "decay", alternateKey: "drum.hat.open",
      ranges: {
        decay: {},
        open: {storageKey: "drum.hat.open", value: 0, min: 0, max: 100, step: 1, suffix: "%"}
      },
      onNameClick() {
        parameterState[this.rangeKey] = parameterState[this.rangeKey] === "open" ? "decay" : "open";
        renderSliders(DISPLAY_RECIPES["dP-b2-p3"]);
      }
    },
    {"slot": 7, "key": "drum.hat.shape", "label": "SHAPE", "value": 0, "min": 0, "max": 100, "step": 1, "color": "color-dp-hat-yellow"},
    {"slot": 8, "key": "drum.hat.preset", "label": "PRESET", "value": 0, "min": 0, "max": 12, "step": 1, "color": "color-dp-hat-yellow", "preset": true}
  ],
  extraPresetKeys: ["drum.hat.open"],
  presets: [
    { name: "INIT", values: [50, 0, 100, 0, 0, 32, 0, 0] },
    { name: "TIGHT", trimDb: 2, values: [78, 12, 74, 72, 10, 16, 8, 0] },
    { name: "CRISP", trimDb: 2, values: [88, 18, 68, 84, 12, 22, 10, 0] },
    { name: "TICK", trimDb: 5, values: [94, 4, 34, 100, 0, 9, 12, 0] },
    { name: "606", trimDb: 2, values: [58, 72, 36, 30, 42, 38, 6, 0] },
    { name: "808", trimDb: 1, values: [52, 58, 48, 18, 38, 44, 4, 0] },
    { name: "909", trimDb: 2, values: [68, 78, 34, 58, 34, 34, 10, 0] },
    { name: "DIGITAL", trimDb: 4, values: [92, 24, 38, 92, 8, 18, 28, 0] },
    { name: "DUSTY", trimDb: -2, values: [36, 18, 88, 18, 26, 55, 24, 0] },
    { name: "METAL", trimDb: 2, values: [62, 94, 16, 20, 72, 42, 14, 0] },
    { name: "RING", trimDb: 2, values: [54, 52, 22, 12, 92, 58, 10, 0] },
    { name: "NEEDLE", trimDb: 5, values: [100, 6, 24, 100, 0, 8, 18, 0] },
    { name: "OPEN", trimDb: -5, values: [54, 58, 46, 44, 36, 48, 12, 70] }
  ]
});
