DISPLAY_RECIPES["dP-b6-p1"] = {
  location: "dP-b6-p1", color: "color-dp-kick-red", title: "interPhace",
  bottomMode: "phace-selector",
  bottom: PHACE_SELECTOR_BOTTOM.map((item) => ({ ...item, active: item.workingPhace === "dP" })),
  onReset() { drumVariationByInstrument.fill("c"); },
  captureSnapshotState() { return [...drumVariationByInstrument]; },
  restoreSnapshotState(saved) {
    drumVariationByInstrument.forEach((_, index) => {
      drumVariationByInstrument[index] = saved?.[index] ?? "c";
    });
  },
  pageTitle: "drumPhace settings",
  get grid() { return snapshotGrid("dP"); },
  sliders: [
    {"slot": 1, "key": "drum.loopLength", "label": "LOOP LENGTH", "value": 8, "min": 1, "max": 8, "step": 1, "format": "bars", "color": "color-dp-kick-red"},
    {
      slot: 2, key: "drum.glue", label: "GLUE", value: 0, min: 0, max: 100, step: 1,
      color: "color-dp-kick-red",
      displayValues: Array.from({ length: 101 }, (_, i) => i ? i + "%" : "Off")
    }
  ],
  toggles: [{ slot: 1, key: "drum.borders", label: "BORDERS", value: false, color: "color-dp-kick-red", colorOff: "color-ip-white" }],
  snapshotsLabel: { text: "SNAPSHOTS", color: "color-ip-white" }
};
