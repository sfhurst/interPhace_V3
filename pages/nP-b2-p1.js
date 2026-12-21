DISPLAY_RECIPES["nP-b2-p1"] = {
  location: "nP-b2-p1", color: "color-np-purple", title: "interPhace", pageTitle: "artifact",
  matchPresets: true, presetFeedback: "selected",
  bottomMode: "page-navigation", bottom: workingPageButtons(NOISE_INTERNAL_BOTTOM, "nP-b2-p1"),
  sliders: [
    { slot: 1, key: "noise.artifact.character", label: "CHARACTER", value: 50, min: 0, max: 100, step: 1, color: "color-np-purple" },
    { slot: 2, key: "noise.artifact.density", label: "DENSITY", value: 50, min: 0, max: 100, step: 1, color: "color-np-purple" },
    { slot: 3, key: "noise.artifact.size", label: "SIZE", value: 50, min: 0, max: 100, step: 1, color: "color-np-purple" },
    { slot: 4, key: "noise.artifact.tone", label: "TONE", value: 50, min: 0, max: 100, step: 1, color: "color-np-purple" },
    { slot: 5, key: "noise.artifact.amount", label: "AMOUNT", value: 50, min: 0, max: 100, step: 1, color: "color-np-purple" },
    { slot: 6, key: "noise.artifact.preset", label: "PRESET", value: 0, min: 0, max: 11, step: 1, color: "color-np-purple", preset: true }
  ],
  presets: [
    { name: "INIT", values: [50, 50, 50, 50, null] },
    { name: "VINYL", values: [48, 48, 34, 46, null] },
    { name: "DUST", values: [34, 68, 18, 40, null] },
    { name: "OLD RECORD", values: [44, 54, 42, 30, null] },
    { name: "STATIC", values: [82, 62, 28, 76, null] },
    { name: "LIGHT RAIN", values: [28, 56, 24, 58, null] },
    { name: "WINDOW RAIN", values: [26, 44, 54, 46, null] },
    { name: "EMBER", values: [58, 24, 44, 54, null] },
    { name: "TAPE", values: [20, 38, 22, 28, null] },
    { name: "CRACKLE", values: [52, 82, 28, 56, null] },
    { name: "SPARSE POPS", values: [40, 12, 78, 40, null] },
    { name: "DAMAGED", values: [88, 72, 66, 68, null] }
  ],
  randomizeExclude: ["noise.artifact.amount"]
};
