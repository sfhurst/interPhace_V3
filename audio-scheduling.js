const NOTE_SCHEDULER_INTERVAL_MS = 25;
const NOTE_LOOKAHEAD_SECONDS = 0.1;

function createStepLookahead(clock, scheduleStep, { skipCurrent = false } = {}) {
  let nextStep = 0;
  return (now, position) => {
    const earliest = position ? position.step + Number(skipCurrent) : 0;
    nextStep = Math.max(nextStep, earliest);
    const horizon = now + NOTE_LOOKAHEAD_SECONDS;
    for (let time = clock.stepTime(nextStep); time <= horizon; time = clock.stepTime(nextStep)) {
      scheduleStep(nextStep, time, now);
      nextStep++;
    }
  };
}

const STOP_FADE_SECONDS = 0.12;

// Wait for the audio clock even when the main thread runs ahead of rendering.
function afterAudioTime(context, end, callback) {
  function check() {
    const remaining = end - context.currentTime;
    if (remaining > 0 && context.state === "running") {
      setTimeout(check, Math.max(5, Math.ceil(remaining * 1000)));
    } else callback();
  }
  check();
}

function fadeStopBus(context, bus, cleanup) {
  const now = context.currentTime;
  const end = now + STOP_FADE_SECONDS;
  bus.gain.cancelAndHoldAtTime(now);
  bus.gain.linearRampToValueAtTime(0, end);
  afterAudioTime(context, end, () => {
    bus.disconnect();
    cleanup();
  });
}

function releaseScheduledVoices(context, bus, sources, dispose) {
  const now = context.currentTime;
  // Cancel queued attacks immediately. Let sounding notes keep their own gates.
  for (const [source, start] of sources) {
    if (start >= now) source.stop(now);
  }
  fadeStopBus(context, bus, () => {
    for (const source of sources.keys()) source.stop();
    dispose?.();
  });
}

// Build 178 gate release. Keep room for the attack even on a 1% gate.
function arpReleaseTime(duration) {
  return Math.min(duration * .75, .035, Math.max(.008, duration * .18));
}
