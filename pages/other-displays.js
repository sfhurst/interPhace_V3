// All-controls preview.
const ALL_IP_GRID_CELLS = Object.freeze(Array.from({ length: 128 }, (_, index) => Object.freeze({ slot: index + 1, color: "color-ip-white", state: "on" })));

DISPLAY_RECIPES["template-all"] = {
  location: "template-all", color: "color-ip-white", title: "interPhace", bottomMode: "phace-selector", bottom: PHACE_SELECTOR_BOTTOM,
  grid: { cells: ALL_IP_GRID_CELLS }, rowLabels: ALL_ROW_LABEL_ENTRIES, envelope: true,
  sliders: Array.from({ length: 12 }, (_, index) => ({ slot: index + 1, key: `template.slider${index + 1}`, label: `SLIDER ${index + 1}`, value: 0, min: 0, max: 100, step: 1, color: "color-ip-white" })),
  toggles: Array.from({ length: 8 }, (_, index) => ({ slot: index + 1, key: `template.toggle${index + 1}`, label: `TOGGLE ${index + 1}`, value: true, color: "color-ip-white" })),
  projectName: { key: "template.projectName", color: "color-ip-white", placeholder: "project name" }, snapshotsLabel: { text: "SNAPSHOTS", color: "color-ip-white" }
};
