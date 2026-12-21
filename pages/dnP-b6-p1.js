DISPLAY_RECIPES["dnP-b6-p1"] = {
  location: "dnP-b6-p1", color: "color-dnp-mint", title: "interPhace", pageTitle: "dronePhace settings",
  bottomMode: "phace-selector", bottom: PHACE_SELECTOR_BOTTOM.map((item) => ({ ...item, active: item.workingPhace === "dnP" })),
  sliders: [bedExportLengthSlider("drone.exportLength", "color-dnp-mint"),
    {slot:2, key:"drone.ducking", label:"DUCKING", color:"color-dnp-mint", min:0, max:100, step:1, value:0, suffix:"%"}],
  toggles: [{ ...opposedOrbitToggle(1, "color-dnp-mint"), mirror: true },
    {slot:2, key:"drone.harmonyFollow", label:"HARMONY FOLLOW", color:"color-dnp-mint", value:false}],
  get grid() { return snapshotGrid("dnP"); },
  snapshotsLabel: { text: "SNAPSHOTS", color: "color-ip-white" }
};
