DISPLAY_RECIPES["nP-b6-p1"] = {
  location: "nP-b6-p1", color: "color-np-purple", title: "interPhace", pageTitle: "noisePhace settings",
  bottomMode: "phace-selector", bottom: PHACE_SELECTOR_BOTTOM.map((item) => ({ ...item, active: item.workingPhace === "nP" })),
  sliders: [bedExportLengthSlider("bed.exportLength", "color-np-purple"),
    {slot:2, key:"bed.ducking", label:"DUCKING", color:"color-np-purple", min:0, max:100, step:1, value:0, suffix:"%"}],
  toggles: [opposedOrbitToggle(1, "color-np-purple")],
  get grid() { return snapshotGrid("nP"); },
  snapshotsLabel: { text: "SNAPSHOTS", color: "color-ip-white" }
};
