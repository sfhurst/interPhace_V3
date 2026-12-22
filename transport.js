// Build 178's root transport timing, driven by the Web Audio timebase.
const STEPS_PER_BAR = 16;
const TRANSPORT_START_LEAD = 0.22;

function pitchedRoot() {
  return 12 * ((parameterState["synth.settings.octave"] ?? 4) + 1) + timing("rootClass");
}

function timing(key) {
  const slider = sliderDefinitions.get(`project.${key}`);
  const value = parameterState[slider.key] ?? slider.value;
  return Math.max(slider.min, Math.min(slider.max, value));
}

function stepTiming(tempo, swing, startAt = 0) {
  const secondsPerStep = 60 / tempo / 4;
  const swingDelay = secondsPerStep * 0.5 * swing / 100;
  function stepTime(step) {
    return startAt + step * secondsPerStep + (Math.floor(step) % 2 ? swingDelay : 0);
  }
  return {secondsPerStep, stepTime};
}

function createTransport(context, tempo, swing) {
  const startAt = context.currentTime + TRANSPORT_START_LEAD;
  const {secondsPerStep, stepTime} = stepTiming(tempo, swing, startAt);

  function position() {
    const now = context.currentTime;
    if (now < startAt) return null;
    const estimate = Math.floor((now - startAt) / secondsPerStep);
    let step = Math.max(0, estimate);
    while (stepTime(step + 1) <= now) step += 1;
    while (step > 0 && stepTime(step) > now) step -= 1;
    return { step, bar: Math.floor(step / STEPS_PER_BAR), stepInBar: step % STEPS_PER_BAR, time: stepTime(step) };
  }

  return { startAt, tempo, swing, secondsPerStep, stepTime, position };
}

function createPlayback(button) {
  let context;
  let drums;
  let noteTimer;
  let beds;
  let arp;
  let bass;
  let bassPreviewKey;
  let arpSource;
  let fadeUntil = 0;
  let sessionMutes;
  let bedLoad;
  let displayedLocation;
  // Capture before asynchronous audio startup. Navigation only changes the view.
  let startLocation;
  let startedBed;
  const mixer = DISPLAY_RECIPES["iP-b2-p1"];
  const mixerKeys = mixer.sliders.map(({ key }) => key);
  let transport;
  let startRequest;
  let frame;
  let highlighted;
  let followArrangement = false;
  const gridCells = document.querySelectorAll("#ui-grid button");
  const rowLabels = document.querySelectorAll("#ui-grid-labels button");

  function showControl(playing) {
    const label = playing ? "Stop" : "Play";
    button.setAttribute("aria-label", label);
    button.querySelector("span").textContent = playing ? "■" : "▶";
  }

  function follower({ step, bar, stepInBar }, location) {
    const sequencePage = /^iP-b[13]-p([1-4])[vf]?$/.exec(location);
    const arpMode = parameterState.arpPlayback === true;
    const row=transport.sequence?.at(bar);
    if(sequencePage)return row?.length && +sequencePage[1]===Math.floor(row.index/16)+1
      ? rowLabels[row.index%16] : undefined;

    if(bass&&!sessionMutes?.has("mixer.bass")&&/^bP-b[123]-/.test(location)){
      const position=bass.readPosition(step);
      if(!position.enabled)return;
      const local=position.localStep;
      const view=/^bP-b2-p([12])$/.exec(location);
      if(!view)return gridCells[bassTimeSlot(local)-1];
      const page=DISPLAY_RECIPES[location],window=bassWindow(Number(view[1]));
      const offset=local-window.start*16;
      if(page.mode()==="grid"&&offset>=0&&offset<window.bars*16)
        return gridCells[64+(offset%8)*8+Math.floor(offset/8)];
      return;
    }
    const drum = /^dP-b[13]-p([1-3])[cvr]?$/.exec(location);
    const melody = /^aP-b[13]-p([1-4])[pcgv]?$/.exec(location);
    if (drum && drums) {
      if (sessionMutes?.has(drumMixerKey(Number(drum[1])))) return;
      return gridCells[drums.slotAt(step,Number(drum[1])) - 1];
    }
    const pattern = /^aP-b2-p([1-4])$/.exec(location);
    if ((melody || pattern) && (!arpMode || sessionMutes?.has("mixer.arpSynth"))) return;
    if(row){
      if(melody && row.source?.phrase===+melody[1])return gridCells[stepInBar*8+row.source.column];
      return;
    }
    if (arp && (melody || pattern)) {
      const view = pattern || melody;
      if (Boolean(pattern) !== arpSource.pattern || Number(view[1]) !== arpSource.phrase) return;
      const local = arp.readPosition(step, arpSource).localStep;
      return gridCells[(pattern ? arpPatternSlot(local) : arpMelodySlot(local))-1];
    }
  }

  function arpSourceFor(location) {
    const sourcePage = /^aP-b[123]-/.test(location) ? location : lastWorkingDisplayByPhace.aP;
    if (sourcePage?.startsWith("aP-b2-")) {
      // Mixer and direct B2 starts both follow the selected part.
      // Capture the view once because all three views share the same location.
      const useView = location === sourcePage || /^iP-b2-p[12]$/.test(location);
      const view = useView ? DISPLAY_RECIPES[sourcePage].mode() : "phrase";
      return { pattern: true, phrase: Number(sourcePage.at(-1)),
        soloPart: view === "phrase" ? undefined : view };
    }
    const melody = /^aP-b[13]-p([1-4])/.exec(sourcePage);
    return { pattern: false, phrase: melody ? Number(melody[1]) : arpMelody };
  }

  function selectPitchedMode(location) {
    if (location.startsWith("aP-")) parameterState.arpPlayback = true;
    else if (location.startsWith("sP-")) parameterState.arpPlayback = false;
  }

  function initialMutes(location) {
    const only = keys => new Set(mixerKeys.filter(key => !keys.includes(key)));
    if (/^[sa]P-/.test(location)) return only(["mixer.arpSynth"]);
    if (location.startsWith("bP-")) return only(["mixer.bass"]);
    if (location.startsWith("dP-")) {
      const solo = /^dP-b2-p([1-3])$/.exec(location);
      return only(solo ? [drumMixerKey(Number(solo[1]))]
        : DRUM_INSTRUMENTS.map(({name}) => "mixer." + name));
    }
    const bed = bedSourceFor(location);
    if (bed) {
      const linked = parameterState.droneNoiseOpposedOrbit ?? true;
      return only((linked ? BED_SOURCES : [bed]).map(({name}) => "mixer." + name));
    }
    return new Set(mixer.captureSnapshotState());
  }

  let arpRefreshQueued = false;
  // Let the score and drawing follow each movement. Sample the expensive
  // background plan during a drag and always submit the last edit on release.
  let pendingPlan;
  function scheduleArpCache() {
    if (!arpRefreshQueued && pendingPlan === undefined)
      pendingPlan = setTimeout(refreshArpCache, 90);
  }
  function flushArpCache() {
    if (pendingPlan !== undefined) refreshArpCache();
  }
  function refreshArpCache() {
    clearTimeout(pendingPlan);
    pendingPlan = undefined;
    if (arpRefreshQueued || typeof OfflineAudioContext === "undefined") return;
    arpRefreshQueued = true;
    queueMicrotask(() => {
      arpRefreshQueued = false;
      const position = transport?.position();
      const sequencing=transport?.sequence || (!startLocation && /^iP-b[13]-/.test(displayedLocation));
      const plan=sequencing && parameterState.arpPlayback && sequencePlan(position?.bar??0);
      const source = plan || arpSource || arpSourceFor(displayedLocation);
      const next = plan ? plan.column*16+(plan.offset?0:position?.stepInBar??0)
        : position && arp ? arp.readPosition(position.step, source).localStep + 1 : 0;
      prepareArpTones(source, next, pitchedRoot(), projectScaleSteps(timing("scale")), timing("tempo"), timing("swing"),plan?visibleBars():arpLoopBars());
    });
  }

  function onDisplayChange(location) {
    if (!startLocation && displayedLocation && displayedLocation !== location) {
      selectPitchedMode(location);
    }
    displayedLocation = location;
    refreshArpCache();

    render();
  }

  function updateAudition() {
    if (!transport) return;
    if(noteTimer===undefined)transport.sequence?.schedule();
    if (!drums && DRUM_INSTRUMENTS.some(({ name }) => !sessionMutes.has(`mixer.${name}`))) {
      drums = createDrumAudition(context, transport);
      drums.schedule();
    }

    if (!arp &&
        arpSource && !sessionMutes.has("mixer.arpSynth")) {
      arp = createPitchedAudition(context, transport, () => arpSource);
      arp.schedule();
    }

    if(!bass&&!sessionMutes.has("mixer.bass")&&(!followArrangement||sequenceLaneAssigned(IP_SEQUENCE_BASS_LANE))){
      // A mixer-unmuted bass always uses the full pattern; a bP start keeps its chosen view.
      bass=createBassAudition(context,transport,startLocation.startsWith("bP-")?startLocation:mixer.location);
      bass.schedule();
    }
    if (noteTimer === undefined && (drums || arp || bass || transport.sequence)) {
      noteTimer = setInterval(scheduleNotes, NOTE_SCHEDULER_INTERVAL_MS);
    }

    if (beds || bedLoad || !BED_SOURCES.some(({ name }) => !sessionMutes.has(`mixer.${name}`))) return;
    const owner = transport;
    bedLoad = prepareBedAudio(context).then((backend) => {
      if (transport === owner) beds = createBedAudition(context, owner, backend);
    }).catch((error) => {
      if (transport === owner) window.alert(`Bed playback could not start. ${error.message}`);
    });
  }

  function scheduleNotes() {
    transport?.master?.sync();
    transport?.sequence?.schedule();
    drums?.schedule();
    beds?.scheduleDucking();
    arp?.schedule();
    bass?.schedule();
  }

  function opposedOrbitChanged(linked, location) {
    if (!sessionMutes) return;
    const bed = startedBed;
    const keys = BED_SOURCES.map(({ name }) => `mixer.${name}`);
    if (bed && linked && keys.some((key) => !sessionMutes.has(key))) {
      for (const key of keys) sessionMutes.delete(key);
    } else if (!linked && bed && location !== mixer.location) {
      const companion = BED_SOURCES.find((source) => source !== bed);
      sessionMutes.add(`mixer.${companion.name}`);
    }
    if (location === mixer.location) renderSliders(mixer);
    updateAudition();
  }

  function render() {
    const location = activeProjectLocation();
    const position = transport?.position();
    const target = position && follower(position, location);
    const page=DISPLAY_RECIPES[location];
    if (/^aP-b3-p[1-4]p$/.test(location) && target!==highlighted) {
      const pass=target && arp ? (transport.sequence?.at(position.bar).source?.pass ?? arp.readPosition(position.step,arpSource).pass)+1 : 0;
      const label=page.bottom[2].pageNumber;
      document.querySelector(".bottom-row button:nth-child(3) .bottom-page-number").textContent=pass?label+":"+pass:label;
    }
    if(page?.ideaSlot&&page.mode()==="phrase"&&(!position||target!==highlighted))drawIdea(page,target?position.step%ideaSize():undefined);
    if(page?.phrasePreview&&page.mode()==="phrase"){
      const window=bassWindow(Number(location.at(-1)));
      const local=position&&bass&&!sessionMutes?.has("mixer.bass")?bass.readPosition(position.step):null;
      const offset=local?.enabled?local.localStep-window.start*16:-1;
      const cursor=offset>=0&&offset<window.bars*16?offset:undefined;
      const key=location+":"+cursor;
      if(key!==bassPreviewKey)drawPagePreview(page,cursor);
      bassPreviewKey=key;
    }else bassPreviewKey=undefined;
    if (target === highlighted) return;
    highlighted?.classList.remove("is-playhead");
    highlighted = target;
    highlighted?.classList.add("is-playhead");
  }

  function stop() {
    if (!startRequest && !transport) return;
    startRequest = undefined;
    const retiringMaster=transport?.master;
    transport = undefined;
    clearInterval(noteTimer);
    noteTimer = undefined;
    const hadAudio = Boolean(drums || beds || arp || bass);
    bass?.stop();
    bass=undefined;
    arp?.stop();
    arp = undefined;
    arpSource = undefined;
    beds?.stop();
    beds = undefined;
    drums?.stop();
    drums = undefined;
    retiringMaster?.close();
    sessionMutes = undefined;
    startLocation = undefined;
    refreshArpCache();
    bedLoad = undefined;
    if (activeProjectLocation() === "iP-b2-p1") renderSliders(DISPLAY_RECIPES["iP-b2-p1"]);
    cancelAnimationFrame(frame);
    frame = undefined;
    render();
    showControl(false);
    if (hadAudio) fadeUntil = context.currentTime + STOP_FADE_SECONDS;
    suspendWhenIdle();
  }

  function suspendWhenIdle() {
    if (!context) return;
    afterAudioTime(context, fadeUntil, () => {
      if (!startRequest && !transport && context.state === "running" && context.currentTime >= fadeUntil) {
        context.suspend().catch(() => {});
      }
    });
  }

  function checkTiming() {
    const active = transport ?? startRequest;
    // Register edits retune the pitched player without resetting the kit or beds.
    if (active && active.root !== pitchedRoot() && active.root % 12 === timing("rootClass")) {
      active.root = pitchedRoot();
      refreshArpCache();
    }
    if (active && (active.tempo !== timing("tempo") || active.swing !== timing("swing") ||
      (active.root !== undefined && (active.root !== pitchedRoot() || active.scale !== timing("scale"))))) stop();
  }

  function tick() {
    checkTiming();
    if (!transport) return;
    transport.master?.sync();
    updateAudition();
    render();
    frame = requestAnimationFrame(tick);
  }

  async function toggle() {
    if (startRequest || transport) return stop();
    const location = activeProjectLocation();
    const request = {
      tempo: timing("tempo"), swing: timing("swing"),
      root: pitchedRoot(), scale: timing("scale")
    };
    followArrangement = /^iP-b[13]-p[1-4]/.test(location);
    if (followArrangement && !sequenceLength()) return;
    startLocation = location;
    startedBed = bedSourceFor(location);
    selectPitchedMode(location);
    sessionMutes = initialMutes(location);
    arpSource = arpSourceFor(location);
    flushArpCache();
    startRequest = request;
    showControl(true);
    onDisplayChange(location);
    let owner;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      context ??= new AudioContextClass();
      await Promise.all([context.resume(), prepareDrumGlue(context), prepareMasterCompression(context), prepareBitCrush(context), prepareDetune(context), prepareChorus(context), prepareWidth(context), prepareReverb(context), prepareDelay(context), prepareConvolution(context), measureSaturationLatency(context.sampleRate)]);
      if (startRequest !== request) {
        suspendWhenIdle();
        return;
      }
      transport = createTransport(context, request.tempo, request.swing);
      // Keep the first scheduled hits while the asynchronous bed backend loads.
      owner = transport;
      owner.master = createMasterBus(context);
      owner.output = owner.master.input;
      owner.kicks = [];
      owner.bassKicks = [];
      owner.bedKick = (time, strength) => {
        if (parameterState["bed.ducking"] > 0){
          owner.kicks = owner.kicks.filter(hit => hit.time >= context.currentTime);
          owner.kicks.push({time, strength});
        }
        if (parameterState["bass.ducking"] > 0){
          owner.bassKicks = owner.bassKicks.filter(hit => hit.time >= context.currentTime);
          owner.bassKicks.push({time, strength});
        }
      };
      transport.root = request.root;
      transport.scale = request.scale;
      if(followArrangement)transport.sequence=createSequence(context,transport);
      startRequest = undefined;
      tick();
    } catch (error) {
      if (startRequest === request || (owner && transport===owner)) {
        stop();
        window.alert(`Playback could not start. ${error.message}`);
      }
    }
  }

  button.addEventListener("click", toggle);
  return {
    stop, onDisplayChange, checkTiming, opposedOrbitChanged, refreshArpCache, scheduleArpCache, flushArpCache,
    syncMaster: () => transport?.master?.sync(),
    auditionLocation: () => startLocation ?? activeProjectLocation(),
    sessionMute: (key) => sessionMutes?.has(key),
    clearSessionMutes() {
      sessionMutes?.clear();
    },
    setSessionMute(key, muted) {
      if (!sessionMutes) return false;
      if (muted) sessionMutes.add(key);
      else sessionMutes.delete(key);
      updateAudition();
      return true;
    }
  };
}
