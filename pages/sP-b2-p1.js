DISPLAY_RECIPES["sP-b2-p1"] = Object.assign(synthWorkingRecipe("sP-b2-p1", 2, "p1", null), {
  pageTitle: "effects",
  presetFeedback: "selected",
  resetAppliesPresets: true,
  sliders: [
    {"slot": 1, "key": "synth.effects.bitCrushPreset", "label": "BIT CRUSH", "value": 0, "min": 0, "max": 20, "step": 1, displayValues: bitCrushPresets.map(p => p.name),
      preset: true, presetEntries: bitCrushPresets.map(({name,wet}) =>
        ({name, values: {"synth.effects.bitCrushWet": wet}}))},
    {"slot": 2, "key": "synth.effects.saturationPreset", "label": "SATURATION", "value": 0, "min": 0, "max": 29, "step": 1, "displayValues": ["Off", "Warm", "Soft Tape", "Tube", "Console", "Driven", "Hot", "Overdrive", "Crunch", "Burn", "Fuzzed", "Melt", "Barely Warm", "Velvet", "Tape Low", "Tape Hot", "Tube Soft", "Tube Push", "Console Clean", "Console Push", "Transformer", "Diode", "Soft Clip", "Hard Clip", "Rectified", "Broken Tube", "Smashed Console", "Fuzz", "Velcro", "Destroyed Analog"], "preset": true, presetEntries: [
        {"name": "Off", "values": {"synth.effects.saturationWet": 0}},
        {"name": "Warm", "values": {"synth.effects.saturationWet": 18}},
        {"name": "Soft Tape", "values": {"synth.effects.saturationWet": 24}},
        {"name": "Tube", "values": {"synth.effects.saturationWet": 30}},
        {"name": "Console", "values": {"synth.effects.saturationWet": 36}},
        {"name": "Driven", "values": {"synth.effects.saturationWet": 44}},
        {"name": "Hot", "values": {"synth.effects.saturationWet": 52}},
        {"name": "Overdrive", "values": {"synth.effects.saturationWet": 62}},
        {"name": "Crunch", "values": {"synth.effects.saturationWet": 72}},
        {"name": "Burn", "values": {"synth.effects.saturationWet": 82}},
        {"name": "Fuzzed", "values": {"synth.effects.saturationWet": 90}},
        {"name": "Melt", "values": {"synth.effects.saturationWet": 96}},
        {"name": "Barely Warm", "values": {"synth.effects.saturationWet": 12}},
        {"name": "Velvet", "values": {"synth.effects.saturationWet": 22}},
        {"name": "Tape Low", "values": {"synth.effects.saturationWet": 28}},
        {"name": "Tape Hot", "values": {"synth.effects.saturationWet": 40}},
        {"name": "Tube Soft", "values": {"synth.effects.saturationWet": 30}},
        {"name": "Tube Push", "values": {"synth.effects.saturationWet": 46}},
        {"name": "Console Clean", "values": {"synth.effects.saturationWet": 26}},
        {"name": "Console Push", "values": {"synth.effects.saturationWet": 42}},
        {"name": "Transformer", "values": {"synth.effects.saturationWet": 36}},
        {"name": "Diode", "values": {"synth.effects.saturationWet": 50}},
        {"name": "Soft Clip", "values": {"synth.effects.saturationWet": 44}},
        {"name": "Hard Clip", "values": {"synth.effects.saturationWet": 62}},
        {"name": "Rectified", "values": {"synth.effects.saturationWet": 42}},
        {"name": "Broken Tube", "values": {"synth.effects.saturationWet": 68}},
        {"name": "Smashed Console", "values": {"synth.effects.saturationWet": 74}},
        {"name": "Fuzz", "values": {"synth.effects.saturationWet": 82}},
        {"name": "Velcro", "values": {"synth.effects.saturationWet": 90}},
        {"name": "Destroyed Analog", "values": {"synth.effects.saturationWet": 96}}
      ] },
    {"slot": 3, "key": "synth.effects.widthPreset", "label": "WIDTH", "value": 0, "min": 0, "max": 18, "step": 1, displayValues: widthPresets.map(p => p.name),
      preset: true, presetEntries: widthPresets.map(({name,wet}) =>
        ({name, values: {"synth.effects.widthWet": wet}}))},
    {"slot": 4, "key": "synth.effects.detunePreset", "label": "DETUNE", "value": 0, "min": 0, "max": 24, "step": 1, displayValues: detunePresets.map(p => p.name),
      preset: true, presetEntries: detunePresets.map(({name,wet}) =>
        ({name, values: {"synth.effects.detuneWet": wet}}))},
    {"slot": 5, "key": "synth.effects.chorusPreset", "label": "CHORUS", "value": 0, "min": 0, "max": 27, "step": 1, displayValues: chorusPresets.map(p => p.name),
      preset: true, presetEntries: chorusPresets.map(({name,wet}) =>
        ({name, values: {"synth.effects.chorusWet": wet}}))},
    {slot: 6, key: "synth.effects.delayPreset", label: "DELAY", value: 0, min: 0, max: delayPresets.length-1, step: 1,
      displayValues: delayPresets.map(p=>p.name),preset:true,
      presetEntries:delayPresets.map(({name,wet})=>({name,values:{"synth.effects.delayWet":wet}}))},
    {"slot": 7, "key": "synth.effects.reverbPreset", "label": "REVERB", "value": 0, "min": 0, "max": 31, "step": 1, displayValues: reverbPresets.map(p => p.name),
      preset: true, presetEntries: reverbPresets.map(({name,wet}) =>
        ({name, values: {"synth.effects.reverbWet": wet}}))},
    {slot:8,key:"synth.effects.convolutionPreset",label:"CONVOLUTION",value:0,min:0,max:convolutionPresets.length-1,step:1,
      displayValues:convolutionPresets.map(p=>p.name),preset:true,
      presetEntries:convolutionPresets.map(({name,wet})=>({name,values:{"synth.effects.convolutionWet":wet}}))}
  ],
  randomizePresets: true
});
