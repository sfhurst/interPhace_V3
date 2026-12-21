DISPLAY_RECIPES["sP-b3-p3"] = Object.assign(synthWorkingRecipe("sP-b3-p3", 3, "p3", null), {
  pageTitle: "eq 2",
  sliders: [
    {"slot": 1, "key": "synth.eq.2.frequency", "label": "FREQUENCY", "value": 9, "min": 0, "max": 35, "step": 1, "displayValues": SYNTH_EQ_FREQUENCIES.mid, "rangeKey": "synth.eq.2.range", "rangeDefault": "mid", ranges: {
        low: {"min": 0, "max": 47, "step": 1, "resetValue": 24, "displayValues": SYNTH_EQ_FREQUENCIES.low},
        mid: {"min": 0, "max": 35, "step": 1, "resetValue": 18, "displayValues": SYNTH_EQ_FREQUENCIES.mid},
        high: {"min": 0, "max": 31, "step": 1, "resetValue": 16, "displayValues": SYNTH_EQ_FREQUENCIES.high},
        all: {"min": 0, "max": 61, "step": 1, "resetValue": 31, "displayValues": SYNTH_EQ_FREQUENCIES.all}
      } },
    {"slot": 2, "key": "synth.eq.2.gain", "label": "GAIN", "value": 0, "min": -12, "max": 12, "step": 0.5, "displayFormat": {"type": "db"}},
    {"slot": 3, "key": "synth.eq.2.q", "label": "Q", "value": 1, "min": 0.5, "max": 10, "step": 0.1, "displayFormat": {"type": "fixed", "digits": 1}}
  ],
  grid: { cells: [
    {"slot": 57, "label": "LOW", "state": "empty", "rangeChoice": {"key": "synth.eq.2.range", "value": "low", "defaultValue": "mid", "target": "synth.eq.2.frequency"}},
    {"slot": 58, "label": "MID", "state": "empty", "rangeChoice": {"key": "synth.eq.2.range", "value": "mid", "defaultValue": "mid", "target": "synth.eq.2.frequency"}},
    {"slot": 59, "label": "HIGH", "state": "empty", "rangeChoice": {"key": "synth.eq.2.range", "value": "high", "defaultValue": "mid", "target": "synth.eq.2.frequency"}},
    {"slot": 60, "label": "ALL", "state": "empty", "rangeChoice": {"key": "synth.eq.2.range", "value": "all", "defaultValue": "mid", "target": "synth.eq.2.frequency"}}
  ] }
});
