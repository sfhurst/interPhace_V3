{
  const noteNames = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const scaleNames = PROJECT_SCALES.map(({ name }) => name);

  DISPLAY_RECIPES["iP-b6-p1"] = {
    location: "iP-b6-p1", color: "color-ip-white", title: "interPhace", pageTitle: "project", bottomMode: "phace-selector", bottom: PHACE_SELECTOR_BOTTOM.map((item, index) => ({ ...item, active: index === 0 })),
    sliders: [
      { slot: 1, key: "project.rootClass", label: "ROOT NOTE", value: 0, min: 0, max: 11, step: 1, color: "color-ip-white", displayValues: noteNames },
      { slot: 2, key: "project.scale", label: "SCALE", value: 0, min: 0, max: scaleNames.length - 1, step: 1, color: "color-ip-white", displayValues: scaleNames },
      { slot: 3, key: "project.tempo", label: "TEMPO", value: 75, min: 30, max: 300, step: 1, color: "color-ip-white", format: "bpm" },
      { slot: 4, key: "project.swing", label: "SWING", value: 0, min: 0, max: 100, step: 1, color: "color-ip-white", format: "percent" }
    ],
    get grid() { return snapshotGrid("iP"); },
    projectName: { key: "project.name", color: "color-ip-white", placeholder: "project name" },
    snapshotsLabel: { text: "SNAPSHOTS", color: "color-ip-white" }
  };
}
