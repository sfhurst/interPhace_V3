DISPLAY_RECIPES["dP-b2-p1"] = Object.assign(drumWorkingRecipe(2, 1), {
  pageTitle: "kick synth",
  matchPresets: true,
  presetFeedback: "selected",
  sliders: [
    {"slot": 1, "key": "drum.kick.pitch", "label": "PITCH", "value": 43, "min": 30, "max": 80, "step": 1, "color": "color-dp-kick-red", "suffix": " Hz"},
    {"slot": 2, "key": "drum.kick.punch", "label": "PUNCH", "value": 118, "min": 45, "max": 220, "step": 1, "color": "color-dp-kick-red", "suffix": " Hz"},
    {"slot": 3, "key": "drum.kick.sweep", "label": "SWEEP", "value": 55, "min": 15, "max": 180, "step": 1, "color": "color-dp-kick-red", "suffix": " ms"},
    {"slot": 4, "key": "drum.kick.decay", "label": "DECAY", "value": 420, "min": 60, "max": 1800, "step": 10, "color": "color-dp-kick-red", "suffix": " ms"},
    {"slot": 5, "key": "drum.kick.tone", "label": "TONE", "value": 0, "min": 0, "max": 100, "step": 1, "color": "color-dp-kick-red"},
    {"slot": 6, "key": "drum.kick.noise", "label": "NOISE", "value": 0, "min": 0, "max": 100, "step": 1, "color": "color-dp-kick-red"},
    {"slot": 7, "key": "drum.kick.shape", "label": "SHAPE", "value": 0, "min": 0, "max": 100, "step": 1, "color": "color-dp-kick-red"},
    {"slot": 8, "key": "drum.kick.preset", "label": "PRESET", "value": 0, "min": 0, "max": 10, "step": 1, "color": "color-dp-kick-red", "preset": true}
  ],
  presets: [
    { name: "INIT", values: [43, 118, 55, 420, 0, 0, 0] },
    { name: "808", values: [38, 98, 64, 1450, 4, 0, 10] },
    { name: "909", values: [48, 178, 32, 350, 64, 6, 43] },
    { name: "606", values: [60, 135, 21, 180, 34, 5, 9] },
    { name: "CR78", values: [54, 85, 42, 260, 9, 12, 14] },
    { name: "SIMMONS", values: [64, 214, 172, 580, 17, 0, 15] },
    { name: "DMX", values: [53, 129, 27, 230, 47, 8, 39] },
    { name: "DRE", values: [46, 178, 23, 290, 63, 3, 52] },
    { name: "DILLA", values: [47, 105, 36, 390, 22, 0, 27] },
    { name: "ROMIL", values: [40, 150, 40, 650, 34, 9, 36] },
    { name: "LOFI", values: [55, 82, 29, 190, 3, 0, 14], trimDb: -7 }
  ]
});
