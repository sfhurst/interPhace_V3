DISPLAY_RECIPES["iP-b2-p1"] = (() => {
  const mutedChannels = new Set();
  // One playback calibration for the mixer and every Phace audition.
  const trimDb = Object.freeze({"mixer.arpSynth":3,"mixer.noise":27,"mixer.drone":21});

  function resetMixerPage(page) {
    for (const key of pageParameterKeys(page)) delete parameterState[key];
    mutedChannels.clear();
    playback.clearSessionMutes();
    changeDisplay(page.location, true);
  }

  function isChannelMuted(key) {
    return playback?.sessionMute(key) ?? mutedChannels.has(key);
  }

  function setChannelMute(key, muted) {
    if (playback?.setSessionMute(key, muted)) return;
    if (muted) mutedChannels.add(key);
    else mutedChannels.delete(key);
  }

  function mixerSlider(slider) {
    return {
      ...slider,
      resetOnValueDoubleClick: true,
      onValueClick() {
        setChannelMute(slider.key, !isChannelMuted(slider.key));
      },
      onInput() {
        setChannelMute(slider.key, false);
      },
      valueAppearance(label, text) {
        const muted = isChannelMuted(slider.key);
        return { text: muted ? "MUTE" : text, label: `${label} mute`, pressed: muted, dimmed: muted };
      }
    };
  }

  return {
    location: "iP-b2-p1", color: "color-ip-white", title: "interPhace", pageTitle: "mixer", bottomMode: "page-navigation", get bottom() { return ipWorkingButtons(2, resetMixerPage); },
    onEnter() { ipMixerPage = 1; },
    isChannelMuted,
    channelGain(key) {
      if (isChannelMuted(key)) return 0;
      const trim = trimDb[key] ?? 0;
      return Math.pow(10, ((parameterState[key] ?? 0) - trim) / 20);
    },
    onReset() { mutedChannels.clear(); },
    captureSnapshotState() { return [...mutedChannels]; },
    restoreSnapshotState(channels = []) {
      mutedChannels.clear();
      for (const key of channels) mutedChannels.add(key);
    },
    sliders: [
      { slot: 1, key: "mixer.arpSynth", label: "SYNTH", appearance: (state) => state.arpPlayback ? { label: "ARP", color: "color-ap-orange" } : null, value: 0, min: -60, max: 6, step: .5, color: SYNTH_ACCENT_COLOR, format: "db" },
      { slot: 2, key: "mixer.kick", label: "KICK", value: 0, min: -60, max: 6, step: .5, color: "color-dp-kick-red", format: "db" },
      { slot: 3, key: "mixer.snare", label: "SNARE", value: 0, min: -60, max: 6, step: .5, color: "color-dp-snare-green", format: "db" },
      { slot: 4, key: "mixer.hat", label: "HAT", value: 0, min: -60, max: 6, step: .5, color: "color-dp-hat-yellow", format: "db" },
      { slot: 5, key: "mixer.noise", label: "NOISE", value: 0, min: -60, max: 6, step: .5, color: "color-np-purple", format: "db" },
      { slot: 6, key: "mixer.drone", label: "DRONE", value: 0, min: -60, max: 6, step: .5, color: "color-dnp-mint", format: "db" },
      { slot: 7, key: "mixer.bass", label: "BASS", value: 0, min: -60, max: 6, step: .5, color: "color-bp-slate", format: "db" }
    ].map(mixerSlider),
    toggles: [
      { slot: 1, key: "arpPlayback", label: "ARP / SYNTH PLAYBACK", value: false, color: "color-ap-orange", colorOff: SYNTH_ACCENT_COLOR, alwaysLit: true, refreshDisplay: true },
      opposedOrbitToggle(2, "color-np-purple")
    ]
  };
})();
