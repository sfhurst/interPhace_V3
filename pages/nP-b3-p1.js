DISPLAY_RECIPES["nP-b3-p1"] = {
  location: "nP-b3-p1", color: "color-np-purple", title: "interPhace", pageTitle: "movement",
  matchPresets: true, presetFeedback: "selected",
  bottomMode: "page-navigation", bottom: workingPageButtons(NOISE_INTERNAL_BOTTOM, "nP-b3-p1"),
  sliders: [
    { slot: 1, key: "noise.movement.volume", label: "VOLUME MOTION", value: 0, min: 0, max: 100, step: 1, color: "color-np-purple" },
    { slot: 2, key: "noise.movement.density", label: "DENSITY MOTION", value: 0, min: 0, max: 100, step: 1, color: "color-np-purple" },
    { slot: 3, key: "noise.movement.timbre", label: "COLOR / TIMBRE MOTION", value: 0, min: 0, max: 100, step: 1, color: "color-np-purple" },
    { slot: 4, key: "noise.movement.stereo", label: "STEREO MOTION", value: 0, min: 0, max: 100, step: 1, color: "color-np-purple" },
    { slot: 5, key: "noise.movement.speed", label: "MOTION SPEED", value: 50, min: 0, max: 100, step: 1, color: "color-np-purple" },
    { slot: 6, key: "noise.movement.preset", label: "PRESET", value: 0, min: 0, max: 11, step: 1, color: "color-np-purple", preset: true }
  ],
  presets: [
    { name: "INIT", values: [0, 0, 0, 0, 50] },
    { name: "BREATHE", values: [38, 18, 14, 12, 34] },
    { name: "GUST", values: [72, 58, 42, 34, 58] },
    { name: "DRIFT", values: [28, 22, 46, 58, 28] },
    { name: "WANDER", values: [36, 34, 38, 72, 42] },
    { name: "TIDE", values: [62, 42, 24, 28, 24] },
    { name: "RESTLESS", values: [56, 66, 52, 62, 78] },
    { name: "ORBIT", values: [30, 26, 32, 92, 52] },
    { name: "WEATHER", values: [76, 72, 64, 54, 48] },
    { name: "DEEP", values: [82, 46, 58, 38, 18] },
    { name: "QUICK", values: [46, 48, 44, 58, 92] },
    { name: "ALIVE", values: [68, 76, 72, 78, 68] }
  ]
};
