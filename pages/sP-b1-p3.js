DISPLAY_RECIPES["sP-b1-p3"] = Object.assign(synthWorkingRecipe("sP-b1-p3", 1, "p3", null), {
  pageTitle: "noise / transient",
  sliders: [
    {"slot": 1, "key": "synth.texture.source", "label": "NOISE SOURCE", "value": 0, "min": 0, "max": 7, "step": 1, "displayValues": ["Off", "Tape", "Cassette", "Clean Vinyl", "Dirty Vinyl", "Dust", "Air", "Breath"]},
    {"slot": 2, "key": "synth.texture.amount", "label": "NOISE VOLUME", "value": 0, "min": 0, "max": 100, "step": 1, "displayFormat": {"type": "suffix", "value": "%"}},
    {"slot": 3, "key": "synth.transient.source", "label": "TRANSIENT SOURCE", "value": 0, "min": 0, "max": 8, "step": 1, "displayValues": ["Off", "Hammer", "Felt Hammer", "Key Click", "Brass Blow", "Breath / Air", "Mallet / Strike", "Needle Drop", "Quiet Needle"]},
    {"slot": 4, "key": "synth.transient.amount", "label": "TRANSIENT VOLUME", "value": 35, "min": 0, "max": 100, "step": 1, "displayFormat": {"type": "suffix", "value": "%"}}
  ]
});
