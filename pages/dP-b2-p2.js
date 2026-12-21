DISPLAY_RECIPES["dP-b2-p2"] = Object.assign(drumWorkingRecipe(2, 2), {
  pageTitle: "snare synth",
  matchPresets: true,
  presetFeedback: "selected",
  sliders: [
    {"slot": 1, "key": "drum.snare.body", "label": "BODY", "value": 50, "min": 0, "max": 100, "step": 1, "color": "color-dp-snare-green"},
    {
      slot: 2, key: "drum.snare.snap", label: "SNAP", alternateLabel: "BRUSH",
      value: 50, min: 0, max: 100, step: 1, color: "color-dp-snare-green",
      rangeKey: "drum.snare.edit", rangeDefault: "snap", alternateKey: "drum.snare.brush",
      ranges: {
        snap: {},
        brush: {storageKey: "drum.snare.brush", value: 0, min: 0, max: 100, step: 1}
      },
      onNameClick() {
        parameterState[this.rangeKey] = parameterState[this.rangeKey] === "brush" ? "snap" : "brush";
        renderSliders(DISPLAY_RECIPES["dP-b2-p2"]);
      }
    },
    {"slot": 3, "key": "drum.snare.noise", "label": "NOISE", "value": 100, "min": 0, "max": 100, "step": 1, "color": "color-dp-snare-green"},
    {"slot": 4, "key": "drum.snare.tone", "label": "TONE", "value": 50, "min": 0, "max": 100, "step": 1, "color": "color-dp-snare-green"},
    {"slot": 5, "key": "drum.snare.decay", "label": "DECAY", "value": 50, "min": 0, "max": 100, "step": 1, "color": "color-dp-snare-green"},
    {"slot": 6, "key": "drum.snare.ring", "label": "RING", "value": 0, "min": 0, "max": 100, "step": 1, "color": "color-dp-snare-green"},
    {"slot": 7, "key": "drum.snare.shape", "label": "SHAPE", "value": 0, "min": 0, "max": 100, "step": 1, "color": "color-dp-snare-green"},
    {"slot": 8, "key": "drum.snare.preset", "label": "PRESET", "value": 0, "min": 0, "max": 12, "step": 1, "color": "color-dp-snare-green", "preset": true}
  ],
  extraPresetKeys: ["drum.snare.brush"],
  presets: [
    { name: "INIT", values: [50, 50, 100, 50, 50, 0, 0, 0] },
    { name: "TIGHT", values: [58, 72, 76, 64, 28, 4, 6, 0] },
    { name: "CRACK", values: [52, 92, 72, 72, 34, 2, 14, 0] },
    { name: "808", values: [44, 46, 58, 44, 68, 34, 4, 0] },
    { name: "909", values: [58, 78, 74, 68, 52, 18, 10, 0] },
    { name: "DRY", values: [62, 66, 52, 58, 22, 0, 4, 0] },
    { name: "DUSTY", values: [46, 54, 86, 30, 58, 10, 24, 0] },
    { name: "RING", values: [54, 48, 62, 48, 70, 82, 6, 0] },
    { name: "DIGITAL", values: [60, 88, 64, 82, 30, 8, 28, 0] },
    { name: "BOOM", values: [34, 42, 72, 38, 76, 54, 8, 0] },
    { name: "SOFT", values: [40, 34, 78, 36, 60, 14, 2, 0] },
    { name: "RIM", values: [76, 96, 24, 86, 18, 12, 18, 0] },
    { name: "BRUSH", values: [50, 50, 100, 50, 50, 0, 0, 50] }
  ]
});
