DISPLAY_RECIPES["sP-b6-p1"] = {
  location: "sP-b6-p1", color: SYNTH_ACCENT_COLOR, title: "interPhace",
  bottomMode: "phace-selector",
  get bottom() {
    return PHACE_SELECTOR_BOTTOM.map((item) => item.workingPhace === "sP"
      ? { ...item, active: true, target: synthResumePage() } : item);
  },
  onReset() {
    for (const bank of Object.keys(synthPageByBank)) delete synthPageByBank[bank];
  },
  pageTitle: "synthPhace settings",
  sliders: [
    {"slot": 1, "key": "synth.settings.loopLength", "label": "LOOP LENGTH", "value": 4, "min": 1, "max": 16, "step": 1, "format": "bars"},
    pitchedOctaveSlider(SYNTH_ACCENT_COLOR)
  ],
  get grid() { return snapshotGrid("sP"); },
  toggles: [{ slot: 1, key: "synthEnginePretty", label: "FM / PRETTY ENGINE", value: false, color: SYNTH_ACCENT_COLOR, alwaysLit: true, refreshDisplay: true }],
  snapshotsLabel: { text: "SNAPSHOTS", color: "color-ip-white" }
};
