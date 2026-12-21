DISPLAY_RECIPES["sP-b1-p1py"] = Object.assign(synthWorkingRecipe("sP-b1-p1py", 1, "p1py", "pretty"), {
  pageTitle: "pretty voice",
  sliders: [
    {"slot": 1, "key": "synth.pretty.voice", "label": "VOICE", "value": 0, "min": 0, "max": 4, "step": 1, "displayValues": ["Round", "Hollow", "Bell", "Mallet", "Key"]},
    {"slot": 2, "key": "synth.pretty.body", "label": "BODY", "value": 60, "min": 0, "max": 100, "step": 1, "displayFormat": {"type": "suffix", "value": "%"}},
    {"slot": 3, "key": "synth.pretty.harmonics", "label": "HARMONICS", "value": 28, "min": 0, "max": 100, "step": 1, "displayFormat": {"type": "suffix", "value": "%"}},
    {"slot": 4, "key": "synth.pretty.spread", "label": "SPREAD", "value": 0, "min": 0, "max": 100, "step": 1, "displayFormat": {"type": "suffix", "value": "%"}},
    {"slot": 5, "key": "synth.pretty.volume", "label": "PRETTY VOLUME", "value": 80, "min": 0, "max": 100, "step": 1, "displayFormat": {"type": "suffix", "value": "%"}},
    {"slot": 6, "key": "synth.pretty.voicePreset", "label": "VOICE PRESET", "value": 0, "min": 0, "max": 9, "step": 1, "displayValues": ["Round", "Key", "Hollow", "Bell", "Mallet", "Deep Round", "Reed", "Glass", "Wood", "Felt Keys"], "preset": true, presetEntries: [
        {"name": "Round", "values": {"synth.pretty.voice": 0, "synth.pretty.body": 60, "synth.pretty.harmonics": 28, "synth.pretty.spread": 0}},
        {"name": "Key", "values": {"synth.pretty.voice": 4, "synth.pretty.body": 64, "synth.pretty.harmonics": 24, "synth.pretty.spread": 12}},
        {"name": "Hollow", "values": {"synth.pretty.voice": 1, "synth.pretty.body": 72, "synth.pretty.harmonics": 52, "synth.pretty.spread": 35}},
        {"name": "Bell", "values": {"synth.pretty.voice": 2, "synth.pretty.body": 45, "synth.pretty.harmonics": 68, "synth.pretty.spread": 18}},
        {"name": "Mallet", "values": {"synth.pretty.voice": 3, "synth.pretty.body": 58, "synth.pretty.harmonics": 62, "synth.pretty.spread": 8}},
        {"name": "Deep Round", "values": {"synth.pretty.voice": 0, "synth.pretty.body": 91, "synth.pretty.harmonics": 13, "synth.pretty.spread": 32}},
        {"name": "Reed", "values": {"synth.pretty.voice": 1, "synth.pretty.body": 38, "synth.pretty.harmonics": 78, "synth.pretty.spread": 8}},
        {"name": "Glass", "values": {"synth.pretty.voice": 2, "synth.pretty.body": 31, "synth.pretty.harmonics": 49, "synth.pretty.spread": 60}},
        {"name": "Wood", "values": {"synth.pretty.voice": 3, "synth.pretty.body": 82, "synth.pretty.harmonics": 36, "synth.pretty.spread": 4}},
        {"name": "Felt Keys", "values": {"synth.pretty.voice": 4, "synth.pretty.body": 79, "synth.pretty.harmonics": 19, "synth.pretty.spread": 29}}
      ] }
  ],
  randomizeExclude: ["synth.pretty.volume"]
});
