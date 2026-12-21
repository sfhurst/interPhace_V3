DISPLAY_RECIPES["dnP-b2-p1"] = {
  location: "dnP-b2-p1", color: "color-dnp-mint", title: "interPhace", pageTitle: "tone",
  matchPresets: true, presetFeedback: "selected",
  bottomMode: "page-navigation", bottom: workingPageButtons(DRONE_INTERNAL_BOTTOM, "dnP-b2-p1"),
  sliders: [
    { slot: 1, key: "drone.tone.harmonics", label: "HARMONICS", value: 22, min: 0, max: 100, step: 1, color: "color-dnp-mint" },
    { slot: 2, key: "drone.tone.brightness", label: "BRIGHTNESS", value: 42, min: 0, max: 100, step: 1, color: "color-dnp-mint" },
    { slot: 3, key: "drone.tone.resonance", label: "RESONANCE", value: 8, min: 0, max: 100, step: 1, color: "color-dnp-mint" },
    { slot: 4, key: "drone.tone.air", label: "TEXTURE / AIR", value: 28, min: 0, max: 100, step: 1, color: "color-dnp-mint" },
    { slot: 5, key: "drone.tone.saturation", label: "SATURATION", value: 18, min: 0, max: 100, step: 1, color: "color-dnp-mint" },
    { slot: 6, key: "drone.tone.preset", label: "PRESET", value: 0, min: 0, max: 11, step: 1, color: "color-dnp-mint", preset: true }
  ],
  presets: [
    { name: "INIT", values: [22, 42, 8, 28, 18] },
    { name: "PURE", values: [2, 52, 0, 2, 0] },
    { name: "WARM", values: [34, 28, 5, 10, 52] },
    { name: "AIRY", values: [20, 72, 4, 70, 8] },
    { name: "LUMINOUS", values: [58, 82, 18, 30, 10] },
    { name: "GLASS", values: [72, 90, 54, 10, 5] },
    { name: "HOLLOW", values: [40, 38, 76, 6, 10] },
    { name: "DUSTY", values: [24, 20, 10, 68, 34] },
    { name: "WORN", values: [38, 16, 18, 52, 78] },
    { name: "SOFT ANALOG", values: [50, 34, 12, 18, 58] },
    { name: "BREATH", values: [12, 56, 2, 92, 6] },
    { name: "DARK", values: [8, 4, 8, 14, 42] }
  ]
};
