DISPLAY_RECIPES["dnP-b1-p1"] = {
  location: "dnP-b1-p1", color: "color-dnp-mint", title: "interPhace", pageTitle: "voice",
  matchPresets: true, presetFeedback: "selected",
  bottomMode: "page-navigation", bottom: workingPageButtons(DRONE_INTERNAL_BOTTOM, "dnP-b1-p1"),
  sliders: [
    { slot: 1, key: "drone.voice.source", label: "SOURCE", value: 0, min: 0, max: 100, step: 1, color: "color-dnp-mint" },
    { slot: 2, key: "drone.voice.harmony", label: "NOTES / HARMONY", value: 18, min: 0, max: 100, step: 1,
      detents: ["FIFTH", "TRIAD", "ADD9", "SUS", "SIXTH", "SEVENTH", "OCTAVES", "OPEN 9", "SECOND", "WIDE 5", "FIFTH 9", "LUMINOUS"], color: "color-dnp-mint" },
    { slot: 3, key: "drone.voice.voices", label: "VOICES", value: 100, min: 0, max: 100, step: 1,
      detents: ["1", "2", "3", "4", "5"], color: "color-dnp-mint" },
    { slot: 4, key: "drone.voice.register", label: "REGISTER", value: 50, min: 0, max: 100, step: 25,
      displayValues: {0: "−2", 25: "−1", 50: "0", 75: "+1", 100: "+2"}, color: "color-dnp-mint" },
    { slot: 5, key: "drone.voice.spread", label: "SPREAD", value: 50, min: 0, max: 100, step: 1,
      detents: ["TIGHT", "CLOSE", "CENTER", "OPEN", "WIDE"], color: "color-dnp-mint" },
    { slot: 6, key: "drone.voice.preset", label: "PRESET", value: 0, min: 0, max: 11, step: 1, color: "color-dnp-mint", preset: true }
  ],
  presets: [
    { name: "INIT", values: [0, 18, 100, 50, 50] },
    { name: "OPEN FIFTH", values: [4, 0, 75, 50, 76] },
    { name: "OPEN TRIAD", values: [8, 9, 100, 50, 58] },
    { name: "ADD9", values: [2, 18, 100, 50, 68] },
    { name: "SUSPENDED", values: [6, 27, 100, 50, 64] },
    { name: "LOW BED", values: [3, 64, 100, 25, 46] },
    { name: "HIGH AIR", values: [0, 91, 75, 75, 82] },
    { name: "OCTAVES", values: [1, 55, 100, 50, 50] },
    { name: "WIDE FIFTH", values: [5, 0, 100, 50, 100] },
    { name: "CHORAL", values: [18, 36, 100, 50, 54] },
    { name: "LUMINOUS", values: [10, 100, 100, 75, 50] },
    { name: "FOUNDATION", values: [0, 0, 50, 25, 34] }
  ]
};
