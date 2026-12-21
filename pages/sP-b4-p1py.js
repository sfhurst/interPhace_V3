DISPLAY_RECIPES["sP-b4-p1py"] = Object.assign(synthWorkingRecipe("sP-b4-p1py", 4, "p1py", "pretty"), {
  pageTitle: "envelope contour",
  sliders: [
    {"slot": 1, "key": "synth.pretty.contour.attack", "label": "ATTACK", "value": 15, "min": 0, "max": 100, "step": 1, "displayFormat": {"type": "suffix", "value": "%"}},
    {"slot": 2, "key": "synth.pretty.contour.bodyDecay", "label": "BODY DECAY", "value": 42, "min": 0, "max": 100, "step": 1, "displayFormat": {"type": "suffix", "value": "%"}},
    {"slot": 3, "key": "synth.pretty.contour.overtoneDecay", "label": "OVERTONE DECAY", "value": 25, "min": 0, "max": 100, "step": 1, "displayFormat": {"type": "suffix", "value": "%"}},
    {"slot": 4, "key": "synth.pretty.contour.damp", "label": "DAMP", "value": 45, "min": 0, "max": 100, "step": 1, "displayFormat": {"type": "suffix", "value": "%"}},
    {"slot": 5, "key": "synth.pretty.contour.release", "label": "RELEASE", "value": 18, "min": 0, "max": 100, "step": 1, "displayFormat": {"type": "suffix", "value": "%"}},
    {"slot": 6, "key": "synth.pretty.contour.preset", "label": "ENVELOPE PRESET", "value": 2, "min": 0, "max": 7, "step": 1, "displayValues": ["Soft", "Pluck", "Piano", "Fade", "Drop", "Chime", "Bloom", "Muted"], "preset": true, presetEntries: [
        {"name": "Soft", "values": {"synth.pretty.contour.attack": 45, "synth.pretty.contour.bodyDecay": 72, "synth.pretty.contour.overtoneDecay": 55, "synth.pretty.contour.damp": 65, "synth.pretty.contour.release": 75}},
        {"name": "Pluck", "values": {"synth.pretty.contour.attack": 5, "synth.pretty.contour.bodyDecay": 25, "synth.pretty.contour.overtoneDecay": 16, "synth.pretty.contour.damp": 70, "synth.pretty.contour.release": 12}},
        {"name": "Piano", "values": {"synth.pretty.contour.attack": 15, "synth.pretty.contour.bodyDecay": 42, "synth.pretty.contour.overtoneDecay": 25, "synth.pretty.contour.damp": 45, "synth.pretty.contour.release": 18}},
        {"name": "Fade", "values": {"synth.pretty.contour.attack": 28, "synth.pretty.contour.bodyDecay": 82, "synth.pretty.contour.overtoneDecay": 72, "synth.pretty.contour.damp": 30, "synth.pretty.contour.release": 90}},
        {"name": "Drop", "values": {"synth.pretty.contour.attack": 2, "synth.pretty.contour.bodyDecay": 17, "synth.pretty.contour.overtoneDecay": 9, "synth.pretty.contour.damp": 49, "synth.pretty.contour.release": 8}},
        {"name": "Chime", "values": {"synth.pretty.contour.attack": 4, "synth.pretty.contour.bodyDecay": 67, "synth.pretty.contour.overtoneDecay": 96, "synth.pretty.contour.damp": 17, "synth.pretty.contour.release": 50}},
        {"name": "Bloom", "values": {"synth.pretty.contour.attack": 96, "synth.pretty.contour.bodyDecay": 92, "synth.pretty.contour.overtoneDecay": 81, "synth.pretty.contour.damp": 23, "synth.pretty.contour.release": 88}},
        {"name": "Muted", "values": {"synth.pretty.contour.attack": 9, "synth.pretty.contour.bodyDecay": 47, "synth.pretty.contour.overtoneDecay": 12, "synth.pretty.contour.damp": 88, "synth.pretty.contour.release": 21}}
      ] }
  ]
});
