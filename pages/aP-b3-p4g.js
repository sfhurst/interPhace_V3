DISPLAY_RECIPES["aP-b3-p4g"] = Object.assign(arpWorkingRecipe(3, 4, "g"), {
  grid: { visualState: (_, slot) => readArpVariation(4, slot, "gate") ? "on" : "empty", sourceLocation: "aP-b1-p4", cells: arpGrid(1, 128, {"type":"arp-grid","melody":4,"channel":"gate","displayChannel":"pattern"}) },
  rowLabels: ALL_ROW_LABEL_ENTRIES
});
