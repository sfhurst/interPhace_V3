DISPLAY_RECIPES["sP-b3-p4"] = Object.assign(synthWorkingRecipe("sP-b3-p4", 3, "p4", null), {
  pageTitle: "eq 3",
  sliders: [
    {"slot": 1, "key": "synth.eq.3.frequency", "label": "FREQUENCY", "value": 12, "min": 0, "max": 31, "step": 1, "displayValues": SYNTH_EQ_FREQUENCIES.high, "rangeKey": "synth.eq.3.range", "rangeDefault": "high", ranges: {
        low: {"min": 0, "max": 47, "step": 1, "resetValue": 24, "displayValues": SYNTH_EQ_FREQUENCIES.low},
        mid: {"min": 0, "max": 35, "step": 1, "resetValue": 18, "displayValues": SYNTH_EQ_FREQUENCIES.mid},
        high: {"min": 0, "max": 31, "step": 1, "resetValue": 16, "displayValues": SYNTH_EQ_FREQUENCIES.high},
        all: {"min": 0, "max": 61, "step": 1, "resetValue": 31, "displayValues": SYNTH_EQ_FREQUENCIES.all}
      } },
    {"slot": 2, "key": "synth.eq.3.gain", "label": "GAIN", "value": 0, "min": -12, "max": 12, "step": 0.5, "displayFormat": {"type": "db"}},
    {"slot": 3, "key": "synth.eq.3.q", "label": "Q", "value": 1, "min": 0.5, "max": 10, "step": 0.1, "displayFormat": {"type": "fixed", "digits": 1}}
  ],
  grid: { cells: [
    {"slot": 57, "label": "LOW", "state": "empty", "rangeChoice": {"key": "synth.eq.3.range", "value": "low", "defaultValue": "high", "target": "synth.eq.3.frequency"}},
    {"slot": 58, "label": "MID", "state": "empty", "rangeChoice": {"key": "synth.eq.3.range", "value": "mid", "defaultValue": "high", "target": "synth.eq.3.frequency"}},
    {"slot": 59, "label": "HIGH", "state": "empty", "rangeChoice": {"key": "synth.eq.3.range", "value": "high", "defaultValue": "high", "target": "synth.eq.3.frequency"}},
    {"slot": 60, "label": "ALL", "state": "empty", "rangeChoice": {"key": "synth.eq.3.range", "value": "all", "defaultValue": "high", "target": "synth.eq.3.frequency"}}
  ] }
});
