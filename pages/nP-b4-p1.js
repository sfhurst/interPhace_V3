DISPLAY_RECIPES["nP-b4-p1"] = {
  location: "nP-b4-p1", color: "color-np-purple", title: "interPhace", pageTitle: "space",
  matchPresets: true, presetFeedback: "selected",
  bottomMode: "page-navigation", bottom: workingPageButtons(NOISE_INTERNAL_BOTTOM, "nP-b4-p1"),
  sliders: [
    { slot: 1, key: "noise.space.width", label: "WIDTH", value: 50, min: 0, max: 100, step: 1, color: "color-np-purple" },
    { slot: 2, key: "noise.space.delay", label: "DELAY", value: 0, min: 0, max: 100, step: 1, color: "color-np-purple" },
    { slot: 3, key: "noise.space.reverb", label: "REVERB", value: 0, min: 0, max: 100, step: 1, color: "color-np-purple" },
    { slot: 4, key: "noise.space.motion", label: "SPACE MOTION", value: 0, min: 0, max: 100, step: 1, color: "color-np-purple" },
    { slot: 5, key: "noise.space.distance", label: "DISTANCE", value: 0, min: 0, max: 100, step: 1, color: "color-np-purple" },
    { slot: 6, key: "noise.space.preset", label: "PRESET", value: 0, min: 0, max: 11, step: 1, color: "color-np-purple", preset: true }
  ],
  presets: [
    { name: "INIT", values: [50, 0, 0, 0, 0] },
    { name: "WIDE", values: [82, 10, 16, 12, 8] },
    { name: "ROOM", values: [56, 24, 28, 10, 18] },
    { name: "HALL", values: [68, 34, 58, 18, 32] },
    { name: "DISTANT", values: [62, 18, 42, 16, 78] },
    { name: "ORBIT", values: [70, 16, 34, 88, 24] },
    { name: "FLOAT", values: [76, 28, 52, 64, 36] },
    { name: "CAVERN", values: [72, 30, 82, 28, 68] },
    { name: "CLOSE", values: [34, 6, 8, 6, 4] },
    { name: "REFLECTION", values: [60, 68, 24, 22, 26] },
    { name: "SPIN", values: [64, 22, 34, 100, 18] },
    { name: "FAR FIELD", values: [84, 38, 66, 46, 88] }
  ]
};
