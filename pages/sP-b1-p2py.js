DISPLAY_RECIPES["sP-b1-p2py"] = Object.assign(synthWorkingRecipe("sP-b1-p2py", 1, "p2py", "pretty"), {
  pageTitle: "pretty tone",
  sliders: [
    {"slot": 1, "key": "synth.pretty.hollow", "label": "HOLLOW", "value": 45, "min": 0, "max": 100, "step": 1, "displayFormat": {"type": "suffix", "value": "%"}},
    {"slot": 2, "key": "synth.pretty.chime", "label": "CHIME", "value": 35, "min": 0, "max": 100, "step": 1, "displayFormat": {"type": "suffix", "value": "%"}},
    {"slot": 3, "key": "synth.pretty.tone", "label": "TONE", "value": 14, "min": 0, "max": 100, "step": 1, "displayFormat": {"type": "suffix", "value": "%"}},
    {"slot": 4, "key": "synth.pretty.tremolo", "label": "TREMOLO", "value": 0, "min": 0, "max": 100, "step": 1, "displayFormat": {"type": "suffix", "value": "%"}},
    {"slot": 5, "key": "synth.pretty.blend", "label": "BLEND", "value": 55, "min": 0, "max": 100, "step": 1, "displayFormat": {"type": "suffix", "value": "%"}},
    {"slot": 6, "key": "synth.pretty.tonePreset", "label": "TONE PRESET", "value": 4, "min": 0, "max": 8, "step": 1, "displayValues": ["Still", "Open", "Bloom", "Pulse", "Original", "Mist", "Porcelain", "Cavity", "Ripple"], "preset": true, presetEntries: [
        {"name": "Still", "values": {"synth.pretty.hollow": 10, "synth.pretty.chime": 4, "synth.pretty.tone": 10, "synth.pretty.tremolo": 0, "synth.pretty.blend": 70}},
        {"name": "Open", "values": {"synth.pretty.hollow": 12, "synth.pretty.chime": 22, "synth.pretty.tone": 85, "synth.pretty.tremolo": 0, "synth.pretty.blend": 78}},
        {"name": "Bloom", "values": {"synth.pretty.hollow": 84, "synth.pretty.chime": 72, "synth.pretty.tone": 44, "synth.pretty.tremolo": 0, "synth.pretty.blend": 82}},
        {"name": "Pulse", "values": {"synth.pretty.hollow": 42, "synth.pretty.chime": 18, "synth.pretty.tone": 58, "synth.pretty.tremolo": 79, "synth.pretty.blend": 94}},
        {"name": "Original", "values": {"synth.pretty.hollow": 45, "synth.pretty.chime": 35, "synth.pretty.tone": 14, "synth.pretty.tremolo": 0, "synth.pretty.blend": 55}},
        {"name": "Mist", "values": {"synth.pretty.hollow": 18, "synth.pretty.chime": 9, "synth.pretty.tone": 24, "synth.pretty.tremolo": 28, "synth.pretty.blend": 78}},
        {"name": "Porcelain", "values": {"synth.pretty.hollow": 21, "synth.pretty.chime": 77, "synth.pretty.tone": 62, "synth.pretty.tremolo": 0, "synth.pretty.blend": 86}},
        {"name": "Cavity", "values": {"synth.pretty.hollow": 98, "synth.pretty.chime": 2, "synth.pretty.tone": 39, "synth.pretty.tremolo": 0, "synth.pretty.blend": 93}},
        {"name": "Ripple", "values": {"synth.pretty.hollow": 15, "synth.pretty.chime": 18, "synth.pretty.tone": 36, "synth.pretty.tremolo": 52, "synth.pretty.blend": 85}}
      ] }
  ],
  randomizeExclude: ["synth.pretty.blend"]
});
