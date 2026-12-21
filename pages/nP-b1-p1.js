DISPLAY_RECIPES["nP-b1-p1"] = {
  location: "nP-b1-p1", color: "color-np-purple", title: "interPhace", pageTitle: "noise",
  matchPresets: true, presetFeedback: "selected",
  bottomMode: "page-navigation", bottom: workingPageButtons(NOISE_INTERNAL_BOTTOM, "nP-b1-p1"),
  sliders: [
    { slot: 1, key: "noise.noise.color", label: "COLOR", value: 50, min: 0, max: 100, step: 1, color: "color-np-purple" },
    { slot: 2, key: "noise.noise.tone", label: "TONE", value: 50, min: 0, max: 100, step: 1, color: "color-np-purple" },
    { slot: 3, key: "noise.noise.body", label: "BODY", value: 50, min: 0, max: 100, step: 1, color: "color-np-purple" },
    { slot: 4, key: "noise.noise.air", label: "AIR", value: 50, min: 0, max: 100, step: 1, color: "color-np-purple" },
    { slot: 5, key: "noise.noise.amount", label: "AMOUNT", value: 50, min: 0, max: 100, step: 1, color: "color-np-purple" },
    { slot: 6, key: "noise.noise.preset", label: "PRESET", value: 0, min: 0, max: 11, step: 1, color: "color-np-purple", preset: true }
  ],
  presets: [
    { name: "INIT", values: [50, 50, 50, 50, null] },
    { name: "WHITE", values: [70, 66, 34, 62, null] },
    { name: "PINK", values: [48, 52, 52, 40, null] },
    { name: "BROWN", values: [18, 34, 82, 16, null] },
    { name: "AIRY HISS", values: [82, 78, 18, 92, null] },
    { name: "DEEP WASH", values: [14, 28, 94, 10, null] },
    { name: "SOFT RAIN", values: [54, 58, 48, 62, null] },
    { name: "DARK RAIN", values: [30, 38, 70, 28, null] },
    { name: "MIST", values: [62, 60, 30, 76, null] },
    { name: "VELVET", values: [28, 42, 76, 22, null] },
    { name: "OPEN AIR", values: [76, 72, 24, 84, null] },
    { name: "LOW TIDE", values: [10, 24, 96, 8, null] }
  ],
  randomizeExclude: ["noise.noise.amount"]
};
