DISPLAY_RECIPES["aP-b3-p2g"] = Object.assign(arpWorkingRecipe(3, 2, "g"), {
  grid: { visualState: (_, slot) => readArpVariation(2, slot, "gate") ? "on" : "empty", sourceLocation: "aP-b1-p2", cells: arpGrid(1, 128, {"type":"arp-grid","melody":2,"channel":"gate","displayChannel":"pattern"}) },
  rowLabels: ALL_ROW_LABEL_ENTRIES
});
