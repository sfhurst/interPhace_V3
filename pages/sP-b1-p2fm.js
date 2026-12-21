DISPLAY_RECIPES["sP-b1-p2fm"] = Object.assign(synthWorkingRecipe("sP-b1-p2fm", 1, "p2fm", "fm"), {
  pageTitle: "fm settings",
  sliders: [
    {"slot": 1, "key": "synth.fm.mod1Amount", "label": "MOD 1 AMOUNT", "value": 0, "min": 0, "max": 100, "step": 1, "displayFormat": {"type": "suffix", "value": "%"}},
    {"slot": 2, "key": "synth.fm.mod1Shape", "label": "MOD 1 SHAPE", "value": 0, "min": 0, "max": 20, "step": 1, "displayValues": ["Off", "Pluck Soft", "Pluck Bright", "Tine Light", "Tine Hard", "Bell Clear", "Bell Wild", "Chime Long", "Rise", "Sweep", "Bloom", "Punch", "Collapse", "Late Burst", "Double Hit", "Pulse", "Surge", "Explosion", "Metal Storm", "Wall", "Destroy"]},
    {"slot": 3, "key": "synth.fm.mod1Ratio", "label": "MOD 1 RATIO", "value": 2, "min": 0, "max": 11, "step": 1, "displayValues": ["0.5", "0.75", "1", "1.414", "1.5", "2", "2.5", "3", "3.5", "4", "5", "7"]},
    {"slot": 4, "key": "synth.fm.mod1Wave", "label": "MOD 1 WAVE", "value": 0, "min": 0, "max": 2, "step": 1, "displayValues": ["Sine", "Square", "Saw"]},
    {"slot": 5, "key": "synth.fm.mod2Amount", "label": "MOD 2 AMOUNT", "value": 0, "min": 0, "max": 100, "step": 1, "displayFormat": {"type": "suffix", "value": "%"}},
    {"slot": 6, "key": "synth.fm.mod2Ratio", "label": "MOD 2 RATIO", "value": 5, "min": 0, "max": 11, "step": 1, "displayValues": ["0.5", "0.75", "1", "1.414", "1.5", "2", "2.5", "3", "3.5", "4", "5", "7"]},
    {"slot": 7, "key": "synth.fm.mod2Wave", "label": "MOD 2 WAVE", "value": 0, "min": 0, "max": 2, "step": 1, "displayValues": ["Sine", "Square", "Saw"]},
    {"slot": 8, "key": "synth.fm.ratioPreset", "label": "RATIO PRESET", "value": 0, "min": 0, "max": 15, "step": 1, "displayValues": ["Pure", "Gentle Octave", "Reverse Octave", "Warm Half", "Slow Under", "Soft Fifth", "Reverse Fifth", "Double", "Octave Motion", "Octave Under", "Fourth Stack", "Fourth Reverse", "Bell", "Bell Reverse", "Glass", "Glass Reverse"], "preset": true, presetEntries: [
        {"name": "Pure", "values": {"synth.fm.mod1Ratio": 2, "synth.fm.mod2Ratio": 2}},
        {"name": "Gentle Octave", "values": {"synth.fm.mod1Ratio": 2, "synth.fm.mod2Ratio": 5}},
        {"name": "Reverse Octave", "values": {"synth.fm.mod1Ratio": 5, "synth.fm.mod2Ratio": 2}},
        {"name": "Warm Half", "values": {"synth.fm.mod1Ratio": 0, "synth.fm.mod2Ratio": 2}},
        {"name": "Slow Under", "values": {"synth.fm.mod1Ratio": 5, "synth.fm.mod2Ratio": 0}},
        {"name": "Soft Fifth", "values": {"synth.fm.mod1Ratio": 2, "synth.fm.mod2Ratio": 4}},
        {"name": "Reverse Fifth", "values": {"synth.fm.mod1Ratio": 4, "synth.fm.mod2Ratio": 2}},
        {"name": "Double", "values": {"synth.fm.mod1Ratio": 5, "synth.fm.mod2Ratio": 5}},
        {"name": "Octave Motion", "values": {"synth.fm.mod1Ratio": 5, "synth.fm.mod2Ratio": 9}},
        {"name": "Octave Under", "values": {"synth.fm.mod1Ratio": 9, "synth.fm.mod2Ratio": 5}},
        {"name": "Fourth Stack", "values": {"synth.fm.mod1Ratio": 5, "synth.fm.mod2Ratio": 7}},
        {"name": "Fourth Reverse", "values": {"synth.fm.mod1Ratio": 7, "synth.fm.mod2Ratio": 5}},
        {"name": "Bell", "values": {"synth.fm.mod1Ratio": 2, "synth.fm.mod2Ratio": 7}},
        {"name": "Bell Reverse", "values": {"synth.fm.mod1Ratio": 7, "synth.fm.mod2Ratio": 2}},
        {"name": "Glass", "values": {"synth.fm.mod1Ratio": 3, "synth.fm.mod2Ratio": 5}},
        {"name": "Glass Reverse", "values": {"synth.fm.mod1Ratio": 5, "synth.fm.mod2Ratio": 3}}
      ] }
  ]
});
