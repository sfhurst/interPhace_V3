DISPLAY_RECIPES["aP-b6-p1"] = {
  location: "aP-b6-p1", color: ARP_COLOR, title: "interPhace",
  bottomMode: "phace-selector",
  bottom: PHACE_SELECTOR_BOTTOM.map((item) => ({ ...item, active: item.workingPhace === "aP" })),
  onReset() { arpMelody = 1; arpPattern = 1; arpVariationByMelody.fill("p"); },
  captureSnapshotState() {
    return { melody: arpMelody, pattern: arpPattern, variations: [...arpVariationByMelody] };
  },
  restoreSnapshotState(saved) {
    arpMelody = saved?.melody ?? 1;
    arpPattern = saved?.pattern ?? 1;
    arpVariationByMelody.forEach((_, index) => {
      arpVariationByMelody[index] = saved?.variations?.[index] ?? "p";
    });
  },
  pageTitle: "arpPhace settings",
  get grid() { return snapshotGrid("aP"); },
  sliders: [
    {"slot": 1, "key": "arp.loopLength", "label": "LOOP LENGTH", "value": 7, "min": 0, "max": 7, "step": 1, "displayValues": Array.from({ length: 8 }, (_, index) => formatBars(index + 1)), "color": "color-ap-orange"},
    pitchedOctaveSlider(ARP_COLOR)
  ],
  toggles: [{"slot": 1, "key": "arp.tone", "label": "ARP TONE", "value": true, "color": "color-ap-orange", "colorOff": "color-ip-white"}],
  snapshotsLabel: { text: "SNAPSHOTS", color: "color-ip-white" }
};
