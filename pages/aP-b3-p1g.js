DISPLAY_RECIPES["aP-b3-p1g"] = Object.assign(arpWorkingRecipe(3, 1, "g"), {
  grid: { visualState: (_, slot) => readArpVariation(1, slot, "gate") ? "on" : "empty", sourceLocation: "aP-b1-p1", cells: arpGrid(1, 128, {"type":"arp-grid","melody":1,"channel":"gate","displayChannel":"pattern"}) },
  rowLabels: ALL_ROW_LABEL_ENTRIES
});
