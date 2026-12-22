// The permanent faceplate supplies seven slider slots for the live mastering chain.
DISPLAY_RECIPES["iP-b2-p2"] = (() => {
  const color = "color-ip-white";
  const amount = (slot,key,label) => ({
    slot, key: "master."+key, label, value: 0, min: 0, max: 100, step: 1,
    color, format: "percent"
  });
  const level = (slot,key,label,min,max) => ({
    slot, key: "master."+key, label, value: 0, min, max, step: .5, color, format: "db"
  });
  return {
    location: "iP-b2-p2", color, title: "interPhace", pageTitle: "mastering",
    bottomMode: "page-navigation",
    onEnter() { ipMixerPage = 2; },
    onStateChange() { playback?.syncMaster?.(); },
    get bottom() { return ipWorkingButtons(2, resetPageSliders); },
    sliders: [
      level(1,"tone","TONE",-6,6),
      amount(2,"warmth","WARMTH"),
      amount(3,"compression","COMPRESSION"),
      amount(4,"widening","WIDENING"),
      amount(5,"softClip","SOFT CLIP"),
      level(6,"outputGain","OUTPUT GAIN",-12,6),
      amount(7,"limiter","LIMITER")
    ]
  };
})();
