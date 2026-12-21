DISPLAY_RECIPES["dnP-b3-p1"] = {
  location: "dnP-b3-p1", color: "color-dnp-mint", title: "interPhace", pageTitle: "movement",
  matchPresets: true, presetFeedback: "selected",
  bottomMode: "page-navigation", bottom: workingPageButtons(DRONE_INTERNAL_BOTTOM, "dnP-b3-p1"),
  sliders: [
    { slot: 1, key: "drone.movement.volume", label: "VOLUME MOTION", value: 48, min: 0, max: 100, step: 1, color: "color-dnp-mint" },
    { slot: 2, key: "drone.movement.drift", label: "PITCH DRIFT", value: 18, min: 0, max: 100, step: 1, color: "color-dnp-mint" },
    { slot: 3, key: "drone.movement.timbre", label: "TIMBRE MOTION", value: 10, min: 0, max: 100, step: 1, color: "color-dnp-mint" },
    { slot: 4, key: "drone.movement.stereo", label: "STEREO MOTION", value: 32, min: 0, max: 100, step: 1, color: "color-dnp-mint" },
    { slot: 5, key: "drone.movement.speed", label: "MOTION SPEED", value: 28, min: 0, max: 100, step: 1, color: "color-dnp-mint" },
    { slot: 6, key: "drone.movement.preset", label: "PRESET", value: 0, min: 0, max: 11, step: 1, color: "color-dnp-mint", preset: true }
  ],
  presets: [
    { name: "INIT", values: [48, 18, 10, 32, 28] },
    { name: "STILL", values: [4, 3, 4, 4, 6] },
    { name: "SLOW BREATH", values: [34, 6, 10, 10, 6] },
    { name: "DEEP BREATH", values: [57, 7, 13, 13, 8] },
    { name: "GLACIAL", values: [50, 7, 31, 21, 1] },
    { name: "DRIFT", values: [17, 36, 24, 18, 11] },
    { name: "TIDE", values: [62, 7, 41, 21, 7] },
    { name: "STEREO WANDER", values: [20, 7, 17, 62, 11] },
    { name: "BLOOM", values: [31, 6, 64, 18, 8] },
    { name: "UNEASY", values: [52, 46, 43, 34, 21] },
    { name: "FLOAT", values: [43, 15, 41, 48, 14] },
    { name: "RESTLESS", values: [64, 32, 52, 53, 36] }
  ]
};
