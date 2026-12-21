DISPLAY_RECIPES["aP-b3-p3g"] = Object.assign(arpWorkingRecipe(3, 3, "g"), {
  grid: { visualState: (_, slot) => readArpVariation(3, slot, "gate") ? "on" : "empty", sourceLocation: "aP-b1-p3", cells: arpGrid(1, 128, {"type":"arp-grid","melody":3,"channel":"gate","displayChannel":"pattern"}) },
  rowLabels: ALL_ROW_LABEL_ENTRIES
});
