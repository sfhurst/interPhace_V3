DISPLAY_RECIPES["sP-b4-p1fm"] = Object.assign(synthWorkingRecipe("sP-b4-p1fm", 4, "p1fm", "fm"), {
  pageTitle: "envelope timing",
  sliders: [
    {"slot": 1, "key": "synth.fm.envelope.attack", "label": "ATTACK", "value": 0.04, "min": 0, "max": 2, "step": 0.002, "displayFormat": {"type": "multiplied-seconds", "multiplierKey": "synth.fm.envelope.timeMultiplier", "digits": 3}},
    {"slot": 2, "key": "synth.fm.envelope.hold1", "label": "HOLD 1", "value": 0, "min": 0, "max": 6, "step": 0.002, "displayFormat": {"type": "multiplied-seconds", "multiplierKey": "synth.fm.envelope.timeMultiplier", "digits": 3}},
    {"slot": 3, "key": "synth.fm.envelope.decay1", "label": "DECAY 1", "value": 0.8, "min": 0, "max": 2, "step": 0.002, "displayFormat": {"type": "multiplied-seconds", "multiplierKey": "synth.fm.envelope.timeMultiplier", "digits": 3}},
    {"slot": 4, "key": "synth.fm.envelope.decayPercent", "label": "DECAY %", "value": 10, "min": 0, "max": 100, "step": 1, "displayFormat": {"type": "suffix", "value": "%"}},
    {"slot": 5, "key": "synth.fm.envelope.hold2", "label": "HOLD 2", "value": 1.5, "min": 0, "max": 6, "step": 0.002, "displayFormat": {"type": "multiplied-seconds", "multiplierKey": "synth.fm.envelope.timeMultiplier", "digits": 3}},
    {"slot": 6, "key": "synth.fm.envelope.decay2", "label": "DECAY 2", "value": 0.9, "min": 0, "max": 2, "step": 0.002, "displayFormat": {"type": "multiplied-seconds", "multiplierKey": "synth.fm.envelope.timeMultiplier", "digits": 3}},
    {"slot": 7, "key": "synth.fm.envelope.timeMultiplier", "label": "TIME MULTIPLIER", "value": 1, "min": 0.25, "max": 10, "step": 0.25, "displayFormat": {"type": "fixed-suffix", "digits": 2, "value": "×"}},
    {"slot": 8, "key": "synth.fm.envelope.preset", "label": "ENVELOPE PRESET", "value": 3, "min": 0, "max": 9, "step": 1, "displayValues": ["Tick", "Arp", "Pluck", "Strike", "Short", "Medium", "Long", "Pad", "Drone", "Wash"], "preset": true, presetEntries: [
        {"name": "Tick", "values": {"synth.fm.envelope.attack": 0.002, "synth.fm.envelope.hold1": 0.006, "synth.fm.envelope.decay1": 0.11, "synth.fm.envelope.decayPercent": 0, "synth.fm.envelope.hold2": 0, "synth.fm.envelope.decay2": 0.16, "synth.fm.envelope.timeMultiplier": 0.5}},
        {"name": "Arp", "values": {"synth.fm.envelope.attack": 0.008, "synth.fm.envelope.hold1": 0.024, "synth.fm.envelope.decay1": 0.19, "synth.fm.envelope.decayPercent": 32, "synth.fm.envelope.hold2": 0.29, "synth.fm.envelope.decay2": 0.52, "synth.fm.envelope.timeMultiplier": 0.5}},
        {"name": "Pluck", "values": {"synth.fm.envelope.attack": 0.006, "synth.fm.envelope.hold1": 0.006, "synth.fm.envelope.decay1": 0.16, "synth.fm.envelope.decayPercent": 14, "synth.fm.envelope.hold2": 0.22, "synth.fm.envelope.decay2": 0.42, "synth.fm.envelope.timeMultiplier": 1}},
        {"name": "Strike", "values": {"synth.fm.envelope.attack": 0.02, "synth.fm.envelope.hold1": 0.012, "synth.fm.envelope.decay1": 0.2, "synth.fm.envelope.decayPercent": 26, "synth.fm.envelope.hold2": 0.434, "synth.fm.envelope.decay2": 1.2, "synth.fm.envelope.timeMultiplier": 1}},
        {"name": "Short", "values": {"synth.fm.envelope.attack": 0.07, "synth.fm.envelope.hold1": 0.036, "synth.fm.envelope.decay1": 0.64, "synth.fm.envelope.decayPercent": 34, "synth.fm.envelope.hold2": 1.1, "synth.fm.envelope.decay2": 1.5, "synth.fm.envelope.timeMultiplier": 0.5}},
        {"name": "Medium", "values": {"synth.fm.envelope.attack": 0.09, "synth.fm.envelope.hold1": 0.06, "synth.fm.envelope.decay1": 0.55, "synth.fm.envelope.decayPercent": 48, "synth.fm.envelope.hold2": 1.1, "synth.fm.envelope.decay2": 1.5, "synth.fm.envelope.timeMultiplier": 1}},
        {"name": "Long", "values": {"synth.fm.envelope.attack": 0.09, "synth.fm.envelope.hold1": 0.05, "synth.fm.envelope.decay1": 0.45, "synth.fm.envelope.decayPercent": 58, "synth.fm.envelope.hold2": 1.2, "synth.fm.envelope.decay2": 1.5, "synth.fm.envelope.timeMultiplier": 2}},
        {"name": "Pad", "values": {"synth.fm.envelope.attack": 0.3, "synth.fm.envelope.hold1": 0.072, "synth.fm.envelope.decay1": 0.56, "synth.fm.envelope.decayPercent": 64, "synth.fm.envelope.hold2": 1.28, "synth.fm.envelope.decay2": 1.68, "synth.fm.envelope.timeMultiplier": 2.5}},
        {"name": "Drone", "values": {"synth.fm.envelope.attack": 0.45, "synth.fm.envelope.hold1": 0.1, "synth.fm.envelope.decay1": 0.6, "synth.fm.envelope.decayPercent": 78, "synth.fm.envelope.hold2": 1.25, "synth.fm.envelope.decay2": 1.5, "synth.fm.envelope.timeMultiplier": 4}},
        {"name": "Wash", "values": {"synth.fm.envelope.attack": 0.75, "synth.fm.envelope.hold1": 0.2, "synth.fm.envelope.decay1": 0.9, "synth.fm.envelope.decayPercent": 52, "synth.fm.envelope.hold2": 1.2, "synth.fm.envelope.decay2": 2, "synth.fm.envelope.timeMultiplier": 4}}
      ] }
  ],
  randomizeExclude: ["synth.fm.envelope.timeMultiplier"]
});
