DISPLAY_RECIPES["sP-b3-p2"] = Object.assign(synthWorkingRecipe("sP-b3-p2", 3, "p2", null), {
  pageTitle: "eq 1",
  sliders: [
    {"slot": 1, "key": "synth.eq.1.frequency", "label": "FREQUENCY", "value": 18, "min": 0, "max": 47, "step": 1, "displayValues": SYNTH_EQ_FREQUENCIES.low, "rangeKey": "synth.eq.1.range", "rangeDefault": "low", ranges: {
        low: {"min": 0, "max": 47, "step": 1, "resetValue": 24, "displayValues": SYNTH_EQ_FREQUENCIES.low},
        mid: {"min": 0, "max": 35, "step": 1, "resetValue": 18, "displayValues": SYNTH_EQ_FREQUENCIES.mid},
        high: {"min": 0, "max": 31, "step": 1, "resetValue": 16, "displayValues": SYNTH_EQ_FREQUENCIES.high},
        all: {"min": 0, "max": 61, "step": 1, "resetValue": 31, "displayValues": SYNTH_EQ_FREQUENCIES.all}
      } },
    {"slot": 2, "key": "synth.eq.1.gain", "label": "GAIN", "value": 0, "min": -12, "max": 12, "step": 0.5, "displayFormat": {"type": "db"}},
    {"slot": 3, "key": "synth.eq.1.q", "label": "Q", "value": 1, "min": 0.5, "max": 10, "step": 0.1, "displayFormat": {"type": "fixed", "digits": 1}}
  ],
  grid: { cells: [
    {"slot": 57, "label": "LOW", "state": "empty", "rangeChoice": {"key": "synth.eq.1.range", "value": "low", "defaultValue": "low", "target": "synth.eq.1.frequency"}},
    {"slot": 58, "label": "MID", "state": "empty", "rangeChoice": {"key": "synth.eq.1.range", "value": "mid", "defaultValue": "low", "target": "synth.eq.1.frequency"}},
    {"slot": 59, "label": "HIGH", "state": "empty", "rangeChoice": {"key": "synth.eq.1.range", "value": "high", "defaultValue": "low", "target": "synth.eq.1.frequency"}},
    {"slot": 60, "label": "ALL", "state": "empty", "rangeChoice": {"key": "synth.eq.1.range", "value": "all", "defaultValue": "low", "target": "synth.eq.1.frequency"}}
  ] }
});
