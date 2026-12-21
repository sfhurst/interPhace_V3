// Run in a fresh disposable browser project. Track voices at the audio output stage.
(async () => {
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const slot = ideaPage(2), play = document.getElementById("ui-top-transport");
  const originalTone = scheduleArpToneVoice, originalSynth = createSynthPlayer;
  const assert = (ok, msg) => { if (!ok) throw Error(msg); };
  const heard = new Set();
  const track = midi => heard.add(midi === pitchedRoot() ? "harmony" : midi === pitchedRoot()+12 ? "melody" : "other");
  try {
    parameterState["project.tempo"] = 140;
    const events = d => Array.from({length:32}, (_, t) => ({t, notes:[{d,o:0,l:.6,v:65}]}));
    const score = {harmony:events(0),melody:events(ideaScale().length),links:{harmony:[],melody:[]}};
    gridState.set(ideaKey(2),score);
    const saved = JSON.stringify(score);
    scheduleArpToneVoice = (ctx, bus, event, ...args) => {
      track(event.midiNote);
      return originalTone(ctx, bus, event, ...args);
    };
    createSynthPlayer = (...args) => {
      const player = originalSynth(...args), trigger = player.play;
      player.play = (midi, ...args) => { track(midi); return trigger(midi, ...args); };
      return player;
    };
    for (const tone of [true,false]) {
      parameterState["arp.tone"] = tone;
      for (const mixerStart of [false,true]) for (const view of ["phrase","harmony","melody"]) {
        const expected = view==="phrase" ? "harmony,melody" : view;
        changeDisplay(slot.location,true);
        while (slot.mode() !== view) slot.onTitleClick();
        if (mixerStart) { changeDisplay("aP-b6-p1"); changeDisplay("iP-b2-p1"); }
        await wait(180);
        heard.clear();
        play.click();
        for(let n=0;n<30&&!heard.size;n++)await wait(100);
        await wait(170);
        if (mixerStart) assert(!playback.sessionMute("mixer.kick"),"drums muted");
        assert([...heard].sort().join()===expected, view+" start "+[...heard]);
        changeDisplay(slot.location,true);
        slot.onTitleClick();
        changeDisplay("aP-b2-p3");
        heard.clear();
        await wait(400);
        assert([...heard].sort().join()===expected, view+" navigation "+[...heard]);
        playback.stop();
        await wait(220);
        assert(JSON.stringify(ideaScore(2))===saved, "score changed");
      }
    }
    return "Arp Tone and synth passed at "+innerWidth;
  } finally {
    playback.stop();
    scheduleArpToneVoice = originalTone;
    createSynthPlayer = originalSynth;
  }
})();
