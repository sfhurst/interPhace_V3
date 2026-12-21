DISPLAY_RECIPES["dnP-b4-p1"] = {
  location: "dnP-b4-p1", color: "color-dnp-mint", title: "interPhace", pageTitle: "space",
  matchPresets: true, presetFeedback: "selected",
  bottomMode: "page-navigation", bottom: workingPageButtons(DRONE_INTERNAL_BOTTOM, "dnP-b4-p1"),
  sliders: [
    { slot: 1, key: "drone.space.width", label: "WIDTH", value: 58, min: 0, max: 100, step: 1, color: "color-dnp-mint" },
    { slot: 2, key: "drone.space.delay", label: "DELAY", value: 42, min: 0, max: 100, step: 1, color: "color-dnp-mint" },
    { slot: 3, key: "drone.space.reverb", label: "REVERB", value: 24, min: 0, max: 100, step: 1, color: "color-dnp-mint" },
    { slot: 4, key: "drone.space.motion", label: "SPACE MOTION", value: 18, min: 0, max: 100, step: 1, color: "color-dnp-mint" },
    { slot: 5, key: "drone.space.distance", label: "DISTANCE", value: 20, min: 0, max: 100, step: 1, color: "color-dnp-mint" },
    { slot: 6, key: "drone.space.preset", label: "PRESET", value: 0, min: 0, max: 11, step: 1, color: "color-dnp-mint", preset: true }
  ],
  presets: [
    { name: "INIT", values: [58, 42, 24, 18, 20] },
    { name: "CLOSE", values: [22, 8, 6, 2, 0] },
    { name: "WIDE", values: [94, 18, 18, 12, 12] },
    { name: "DEEP", values: [66, 34, 76, 18, 68] },
    { name: "LONG HALL", values: [72, 28, 88, 16, 52] },
    { name: "WASH", values: [86, 48, 100, 34, 72] },
    { name: "ECHO FIELD", values: [82, 92, 54, 42, 38] },
    { name: "DISTANT", values: [68, 30, 86, 18, 94] },
    { name: "FLOATING", values: [92, 42, 68, 82, 44] },
    { name: "HUGE", values: [100, 68, 96, 56, 70] },
    { name: "NARROW DARK", values: [10, 12, 42, 8, 58] },
    { name: "EXPANSIVE", values: [100, 52, 84, 72, 48] }
  ]
};
