// Build 178's phase-aware FM profiles, scoped to the offline renderer.
const { applyFmPersonality, previewFmAmplitude } = (() => {
// ============================================================
//  SHARED AUDIO MATH
// ============================================================
const { finite, clamp, lerp: interpolate, smoothstep } = Object.freeze({
  finite(value, fallback = 0) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  },

  clamp(value, minimum, maximum) {
    const number = Number(value);
    const safe = Number.isFinite(number) ? number : minimum;
    return Math.min(maximum, Math.max(minimum, safe));
  },

  lerp(a, b, amount) {
    return a + (b - a) * amount;
  },

  smoothstep(value) {
    const x = Math.min(1, Math.max(0, Number(value) || 0));
    return x * x * (3 - 2 * x);
  },
});
// ============================================================
//  PERSONALITY PROFILE AUTHORING
// ============================================================
// Factory profiles remain explicit 20-event timelines. Neutral parameter
// values are supplied here so personality files only state what changes.
const authoring = (function () {
  const PHASES = Object.freeze(["attack", "hold1", "decay1", "hold2", "decay2"]);

  const SHARED_DEFAULTS = Object.freeze({
    volume: 1,
    pitch: 0,
    motionRate: 0,
    motionDepth: 0,
    gainRate: 0,
    gainDepth: 0,
    pitchRate: 0,
    pitchDepth: 0,
    brightnessMotionRate: 0,
    brightnessMotionDepth: 0,
  });

  const INSTRUMENT_DEFAULTS = Object.freeze({
    ...SHARED_DEFAULTS,
    brightness: 22000,
    brightnessHz: 22000,
    companionLower: 1,
    companionEqual: 1,
    companionHigher: 1,
    h1ExciteCents: 0,
    h2ExciteCents: 0,
  });

  const CHARACTER_DEFAULTS = Object.freeze({
    ...SHARED_DEFAULTS,
    brightness: 1,
    brightnessHz: 22000,
  });

  function deepFreeze(value) {
    if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
    return value;
  }

  function makeEvent(defaults, id, phase, phasePosition, values = {}) {
    if (!Number.isInteger(id) || id < 1) throw new Error(`Invalid personality event id: ${id}`);
    if (!PHASES.includes(phase)) throw new Error(`Invalid personality phase: ${phase}`);
    const position = Number(phasePosition);
    if (!Number.isFinite(position) || position < 0 || position > 1) {
      throw new Error(`Invalid personality phase position: ${phasePosition}`);
    }
    return { id, phase, phasePosition: position, ...defaults, ...values };
  }

  function makeProfile(kind, name, events, extras = {}) {
    if (!name || typeof name !== "string") throw new Error("Personality profile requires a name");
    if (!Array.isArray(events) || events.length !== 20) {
      throw new Error(`${name} must contain exactly 20 events`);
    }
    const ids = new Set(events.map(event => event.id));
    if (ids.size !== events.length) throw new Error(`${name} contains duplicate event ids`);
    return deepFreeze({ name, kind, events, ...extras });
  }

  return Object.freeze({
    PHASES,
    INSTRUMENT_DEFAULTS,
    CHARACTER_DEFAULTS,
    instrumentEvent(id, phase, phasePosition, values) {
      return makeEvent(INSTRUMENT_DEFAULTS, id, phase, phasePosition, values);
    },
    characterEvent(id, phase, phasePosition, values) {
      return makeEvent(CHARACTER_DEFAULTS, id, phase, phasePosition, values);
    },
    instrumentProfile(name, events, extras) {
      return makeProfile("instrument", name, events, extras);
    },
    characterProfile(name, events, extras) {
      return makeProfile("character", name, events, extras);
    },
    deepFreeze,
  });
})();
const { instrumentEvent, instrumentProfile } = authoring;
const INSTRUMENT_BEHAVIORS = [
  instrumentProfile("Off", [
    instrumentEvent(1, "attack", 0, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(2, "attack", 0.333, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(3, "attack", 0.667, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(4, "attack", 1, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(5, "hold1", 0, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(6, "hold1", 0.5, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(7, "hold1", 1, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(8, "decay1", 0, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(9, "decay1", 0.333, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(10, "decay1", 0.667, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(11, "decay1", 1, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(12, "hold2", 0, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(13, "hold2", 0.5, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(14, "hold2", 1, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(15, "decay2", 0, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(16, "decay2", 0.2, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(17, "decay2", 0.4, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(18, "decay2", 0.6, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(19, "decay2", 0.8, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(20, "decay2", 1, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
  ]),
  instrumentProfile("Bedroom Piano", [
    instrumentEvent(1, "attack", 0, {"volume":0.886,"pitch":-6.8,"brightness":6340,"h1Gain":0.754,"h2Gain":0.631,"h1ExciteCents":-11.55,"h2ExciteCents":14.85}),
    instrumentEvent(2, "attack", 0.05, {"volume":1.114,"pitch":3.4,"brightness":12430,"h1Gain":1.328,"h2Gain":1.574,"h1ExciteCents":13.2,"h2ExciteCents":-18.15}),
    instrumentEvent(3, "attack", 0.12, {"volume":1.266,"pitch":5.1,"brightness":15910,"h1Gain":1.492,"h2Gain":1.82,"h1ExciteCents":18.15,"h2ExciteCents":-23.1}),
    instrumentEvent(4, "attack", 0.24, {"volume":1.19,"pitch":3.4,"brightness":13880,"h1Gain":1.41,"h2Gain":1.656,"h1ExciteCents":13.2,"h2ExciteCents":-16.5}),
    instrumentEvent(5, "attack", 0.42, {"volume":1.095,"pitch":1.7,"brightness":11270,"h1Gain":1.287,"h2Gain":1.41,"h1ExciteCents":8.25,"h2ExciteCents":-9.9}),
    instrumentEvent(6, "attack", 0.68, {"volume":1.019,"pitch":0,"brightness":8515,"h1Gain":1.144,"h2Gain":1.185,"h1ExciteCents":3.3,"h2ExciteCents":-3.3}),
    instrumentEvent(7, "attack", 1, {"volume":1,"pitch":0,"brightness":6485,"h1Gain":1.041,"h2Gain":1.02,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(8, "hold1", 0.35, {"volume":0.981,"pitch":0,"brightness":5470,"h1Gain":0.98,"h2Gain":0.897,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(9, "hold1", 1, {"volume":0.962,"pitch":-1.7,"brightness":4020,"h1Gain":0.877,"h2Gain":0.713,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(10, "decay1", 0.06, {"volume":0.962,"pitch":-1.7,"brightness":3585,"h1Gain":0.836,"h2Gain":0.631,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(11, "decay1", 0.14, {"volume":0.943,"pitch":0,"brightness":2715,"h1Gain":0.754,"h2Gain":0.467,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(12, "decay1", 0.25, {"volume":0.943,"pitch":0,"brightness":1845,"h1Gain":0.672,"h2Gain":0.303,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(13, "decay1", 0.4, {"volume":0.962,"pitch":1.7,"brightness":1200,"h1Gain":0.59,"h2Gain":0.159,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(14, "decay1", 0.58, {"volume":0.962,"pitch":0,"brightness":1200,"h1Gain":0.508,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(15, "decay1", 0.78, {"volume":0.981,"pitch":0,"brightness":1200,"h1Gain":0.426,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(16, "decay1", 1, {"volume":0.981,"pitch":0,"brightness":1200,"h1Gain":0.364,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(17, "hold2", 1, {"volume":0.981,"pitch":0,"brightness":1200,"h1Gain":0.324,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(18, "decay2", 0.2, {"volume":0.981,"pitch":0,"brightness":1200,"h1Gain":0.283,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(19, "decay2", 0.58, {"volume":1,"pitch":-1.7,"brightness":1200,"h1Gain":0.221,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(20, "decay2", 1, {"volume":1,"pitch":0,"brightness":1200,"h1Gain":0.18,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
  ]),
  instrumentProfile("Electric Piano", [
    instrumentEvent(1, "attack", 0, {"volume":0.924,"pitch":-1.7,"brightness":7210,"h1Gain":0.836,"h2Gain":0.918,"h1ExciteCents":-4.95,"h2ExciteCents":6.6}),
    instrumentEvent(2, "attack", 0.1, {"volume":1.19,"pitch":0,"brightness":13010,"h1Gain":1.369,"h2Gain":1.738,"h1ExciteCents":6.6,"h2ExciteCents":-9.9}),
    instrumentEvent(3, "attack", 0.28, {"volume":1.304,"pitch":1.7,"brightness":14895,"h1Gain":1.533,"h2Gain":1.902,"h1ExciteCents":8.25,"h2ExciteCents":-11.55}),
    instrumentEvent(4, "attack", 0.58, {"volume":1.19,"pitch":0,"brightness":12285,"h1Gain":1.492,"h2Gain":1.697,"h1ExciteCents":4.95,"h2ExciteCents":-6.6}),
    instrumentEvent(5, "attack", 1, {"volume":1.076,"pitch":0,"brightness":9820,"h1Gain":1.41,"h2Gain":1.451,"h1ExciteCents":1.65,"h2ExciteCents":-1.65}),
    instrumentEvent(6, "hold1", 0.15, {"volume":1.095,"pitch":0,"brightness":9240,"h1Gain":1.43,"h2Gain":1.369,"h1ExciteCents":1.65,"h2ExciteCents":-1.65}),
    instrumentEvent(7, "hold1", 0.42, {"volume":1.133,"pitch":0,"brightness":8660,"h1Gain":1.471,"h2Gain":1.287,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(8, "hold1", 0.72, {"volume":1.114,"pitch":0,"brightness":8080,"h1Gain":1.451,"h2Gain":1.185,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(9, "hold1", 1, {"volume":1.076,"pitch":0,"brightness":7500,"h1Gain":1.41,"h2Gain":1.082,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(10, "decay1", 0.08, {"volume":1.076,"pitch":0,"brightness":7210,"h1Gain":1.389,"h2Gain":1.041,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(11, "decay1", 0.25, {"volume":1.057,"pitch":0,"brightness":6485,"h1Gain":1.348,"h2Gain":0.959,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(12, "decay1", 0.48, {"volume":1.038,"pitch":0,"brightness":5760,"h1Gain":1.287,"h2Gain":0.836,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(13, "decay1", 0.74, {"volume":1.019,"pitch":-1.7,"brightness":5035,"h1Gain":1.226,"h2Gain":0.713,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(14, "decay1", 1, {"volume":1,"pitch":0,"brightness":4455,"h1Gain":1.164,"h2Gain":0.59,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(15, "hold2", 0.18, {"volume":1,"pitch":0,"brightness":4237.5,"h1Gain":1.144,"h2Gain":0.549,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(16, "hold2", 0.58, {"volume":1,"pitch":0,"brightness":3875,"h1Gain":1.103,"h2Gain":0.488,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(17, "hold2", 1, {"volume":0.981,"pitch":0,"brightness":3512.5,"h1Gain":1.062,"h2Gain":0.426,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(18, "decay2", 0.22, {"volume":0.981,"pitch":0,"brightness":3150,"h1Gain":1.02,"h2Gain":0.364,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(19, "decay2", 0.6, {"volume":0.981,"pitch":0,"brightness":2425,"h1Gain":0.939,"h2Gain":0.242,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(20, "decay2", 1, {"volume":1,"pitch":0,"brightness":1700,"h1Gain":0.857,"h2Gain":0.118,"h1ExciteCents":0,"h2ExciteCents":0}),
  ]),
  instrumentProfile("Bell", [
    instrumentEvent(1, "attack", 0, {"volume":0.962,"pitch":3.4,"brightness":11850,"h1Gain":1.205,"h2Gain":1.574,"h1ExciteCents":6.6,"h2ExciteCents":-11.55}),
    instrumentEvent(2, "attack", 0.12, {"volume":1.114,"pitch":1.7,"brightness":19100,"h1Gain":1.574,"h2Gain":2.189,"h1ExciteCents":9.9,"h2ExciteCents":-16.5}),
    instrumentEvent(3, "attack", 0.4, {"volume":1.057,"pitch":0,"brightness":17650,"h1Gain":1.492,"h2Gain":2.066,"h1ExciteCents":4.95,"h2ExciteCents":-9.9}),
    instrumentEvent(4, "attack", 1, {"volume":1,"pitch":0,"brightness":15620,"h1Gain":1.41,"h2Gain":1.922,"h1ExciteCents":1.65,"h2ExciteCents":-3.3}),
    instrumentEvent(5, "hold1", 0.15, {"volume":1,"pitch":0,"brightness":14750,"h1Gain":1.369,"h2Gain":1.82,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(6, "hold1", 0.55, {"volume":1,"pitch":0,"brightness":13590,"h1Gain":1.328,"h2Gain":1.697,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(7, "hold1", 1, {"volume":0.981,"pitch":0,"brightness":12430,"h1Gain":1.287,"h2Gain":1.574,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(8, "decay1", 0.08, {"volume":0.981,"pitch":0,"brightness":11995,"h1Gain":1.266,"h2Gain":1.533,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(9, "decay1", 0.28, {"volume":0.981,"pitch":0,"brightness":11125,"h1Gain":1.226,"h2Gain":1.41,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(10, "decay1", 0.52, {"volume":0.981,"pitch":0,"brightness":10110,"h1Gain":1.185,"h2Gain":1.287,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(11, "decay1", 0.76, {"volume":0.981,"pitch":0,"brightness":8950,"h1Gain":1.123,"h2Gain":1.144,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(12, "decay1", 1, {"volume":0.981,"pitch":0,"brightness":7790,"h1Gain":1.062,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(13, "hold2", 0.2, {"volume":0.981,"pitch":0,"brightness":7355,"h1Gain":1.041,"h2Gain":0.959,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(14, "hold2", 0.6, {"volume":0.981,"pitch":0,"brightness":6630,"h1Gain":1,"h2Gain":0.877,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(15, "hold2", 1, {"volume":0.981,"pitch":0,"brightness":5905,"h1Gain":0.959,"h2Gain":0.795,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(16, "decay2", 0.15, {"volume":0.981,"pitch":0,"brightness":5470,"h1Gain":0.939,"h2Gain":0.754,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(17, "decay2", 0.35, {"volume":0.981,"pitch":0,"brightness":4745,"h1Gain":0.897,"h2Gain":0.672,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(18, "decay2", 0.6, {"volume":0.981,"pitch":0,"brightness":3875,"h1Gain":0.836,"h2Gain":0.57,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(19, "decay2", 0.82, {"volume":1,"pitch":0,"brightness":3005,"h1Gain":0.775,"h2Gain":0.467,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(20, "decay2", 1, {"volume":1,"pitch":0,"brightness":2280,"h1Gain":0.713,"h2Gain":0.385,"h1ExciteCents":0,"h2ExciteCents":0}),
  ]),
  instrumentProfile("Mallet", [
    instrumentEvent(1, "attack", 0, {"volume":0.734,"pitch":-3.4,"brightness":3150,"h1Gain":0.385,"h2Gain":0.078,"h1ExciteCents":-6.6,"h2ExciteCents":9.9}),
    instrumentEvent(2, "attack", 0.03, {"volume":1.152,"pitch":3.4,"brightness":17650,"h1Gain":1.718,"h2Gain":2.435,"h1ExciteCents":11.55,"h2ExciteCents":-19.8}),
    instrumentEvent(3, "attack", 0.07, {"volume":1.342,"pitch":5.1,"brightness":20550,"h1Gain":1.984,"h2Gain":2.6,"h1ExciteCents":16.5,"h2ExciteCents":-26.4}),
    instrumentEvent(4, "attack", 0.13, {"volume":1.228,"pitch":1.7,"brightness":18375,"h1Gain":1.779,"h2Gain":2.332,"h1ExciteCents":9.9,"h2ExciteCents":-16.5}),
    instrumentEvent(5, "attack", 0.22, {"volume":1.114,"pitch":0,"brightness":14025,"h1Gain":1.492,"h2Gain":1.779,"h1ExciteCents":4.95,"h2ExciteCents":-8.25}),
    instrumentEvent(6, "attack", 0.36, {"volume":1.038,"pitch":0,"brightness":9240,"h1Gain":1.205,"h2Gain":1.246,"h1ExciteCents":1.65,"h2ExciteCents":-3.3}),
    instrumentEvent(7, "attack", 0.58, {"volume":1,"pitch":0,"brightness":5760,"h1Gain":1,"h2Gain":0.836,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(8, "attack", 1, {"volume":0.981,"pitch":0,"brightness":3150,"h1Gain":0.836,"h2Gain":0.467,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(9, "hold1", 0.2, {"volume":0.981,"pitch":0,"brightness":2570,"h1Gain":0.795,"h2Gain":0.385,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(10, "hold1", 0.6, {"volume":0.962,"pitch":0,"brightness":1555,"h1Gain":0.693,"h2Gain":0.201,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(11, "hold1", 1, {"volume":0.962,"pitch":0,"brightness":1200,"h1Gain":0.59,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(12, "decay1", 0.06, {"volume":0.962,"pitch":0,"brightness":1200,"h1Gain":0.549,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(13, "decay1", 0.18, {"volume":0.962,"pitch":0,"brightness":1200,"h1Gain":0.467,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(14, "decay1", 0.34, {"volume":0.962,"pitch":0,"brightness":1200,"h1Gain":0.364,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(15, "decay1", 0.55, {"volume":0.981,"pitch":0,"brightness":1200,"h1Gain":0.262,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(16, "decay1", 0.78, {"volume":0.981,"pitch":0,"brightness":1200,"h1Gain":0.18,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(17, "decay1", 1, {"volume":1,"pitch":0,"brightness":1200,"h1Gain":0.118,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(18, "hold2", 1, {"volume":1,"pitch":0,"brightness":1200,"h1Gain":0.098,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(19, "decay2", 0.45, {"volume":1,"pitch":0,"brightness":1200,"h1Gain":0.057,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(20, "decay2", 1, {"volume":1,"pitch":0,"brightness":1200,"h1Gain":0.05,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
  ]),
  instrumentProfile("Pluck", [
    instrumentEvent(1, "attack", 0, {"volume":0.582,"pitch":-5.1,"brightness":1700,"h1Gain":0.221,"h2Gain":0.05,"h1ExciteCents":-8.25,"h2ExciteCents":13.2}),
    instrumentEvent(2, "attack", 0.025, {"volume":1.228,"pitch":5.1,"brightness":20550,"h1Gain":1.861,"h2Gain":2.6,"h1ExciteCents":14.85,"h2ExciteCents":-24.75}),
    instrumentEvent(3, "attack", 0.06, {"volume":1.38,"pitch":3.4,"brightness":22000,"h1Gain":2.066,"h2Gain":2.6,"h1ExciteCents":18.15,"h2ExciteCents":-28}),
    instrumentEvent(4, "attack", 0.12, {"volume":1.19,"pitch":1.7,"brightness":16925,"h1Gain":1.615,"h2Gain":2.066,"h1ExciteCents":8.25,"h2ExciteCents":-14.85}),
    instrumentEvent(5, "attack", 0.23, {"volume":1.038,"pitch":0,"brightness":10400,"h1Gain":1.246,"h2Gain":1.307,"h1ExciteCents":3.3,"h2ExciteCents":-4.95}),
    instrumentEvent(6, "attack", 0.48, {"volume":0.962,"pitch":0,"brightness":4310,"h1Gain":0.836,"h2Gain":0.549,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(7, "attack", 1, {"volume":0.905,"pitch":0,"brightness":1200,"h1Gain":0.549,"h2Gain":0.139,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(8, "hold1", 0.35, {"volume":0.905,"pitch":0,"brightness":1200,"h1Gain":0.488,"h2Gain":0.057,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(9, "hold1", 1, {"volume":0.924,"pitch":0,"brightness":1200,"h1Gain":0.385,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(10, "decay1", 0.04, {"volume":0.924,"pitch":0,"brightness":1200,"h1Gain":0.344,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(11, "decay1", 0.1, {"volume":0.924,"pitch":0,"brightness":1200,"h1Gain":0.283,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(12, "decay1", 0.2, {"volume":0.943,"pitch":0,"brightness":1200,"h1Gain":0.201,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(13, "decay1", 0.34, {"volume":0.943,"pitch":0,"brightness":1200,"h1Gain":0.118,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(14, "decay1", 0.52, {"volume":0.962,"pitch":0,"brightness":1200,"h1Gain":0.05,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(15, "decay1", 0.72, {"volume":0.981,"pitch":0,"brightness":1200,"h1Gain":0.05,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(16, "decay1", 0.88, {"volume":1,"pitch":0,"brightness":1200,"h1Gain":0.05,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(17, "decay1", 1, {"volume":1,"pitch":0,"brightness":1200,"h1Gain":0.05,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(18, "hold2", 1, {"volume":1,"pitch":0,"brightness":1200,"h1Gain":0.05,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(19, "decay2", 0.5, {"volume":1,"pitch":0,"brightness":1200,"h1Gain":0.05,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(20, "decay2", 1, {"volume":1,"pitch":0,"brightness":1200,"h1Gain":0.05,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
  ]),
  instrumentProfile("Brass", [
    instrumentEvent(1, "attack", 0, {"volume":0.506,"pitch":-3.4,"brightness":1200,"h1Gain":0.426,"h2Gain":0.18,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(2, "attack", 0.16, {"volume":0.658,"pitch":-1.7,"brightness":1200,"h1Gain":0.549,"h2Gain":0.303,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(3, "attack", 0.36, {"volume":0.848,"pitch":0,"brightness":1990,"h1Gain":0.795,"h2Gain":0.549,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(4, "attack", 0.65, {"volume":1.057,"pitch":1.7,"brightness":6340,"h1Gain":1.164,"h2Gain":0.959,"h1ExciteCents":3.3,"h2ExciteCents":-3.3}),
    instrumentEvent(5, "attack", 1, {"volume":1.19,"pitch":1.7,"brightness":10690,"h1Gain":1.451,"h2Gain":1.328,"h1ExciteCents":4.95,"h2ExciteCents":-6.6}),
    instrumentEvent(6, "hold1", 0.12, {"volume":1.209,"pitch":1.7,"brightness":11270,"h1Gain":1.492,"h2Gain":1.369,"h1ExciteCents":3.3,"h2ExciteCents":-4.95}),
    instrumentEvent(7, "hold1", 0.38, {"volume":1.19,"pitch":0,"brightness":11850,"h1Gain":1.533,"h2Gain":1.41,"h1ExciteCents":1.65,"h2ExciteCents":-3.3}),
    instrumentEvent(8, "hold1", 0.7, {"volume":1.152,"pitch":0,"brightness":11415,"h1Gain":1.492,"h2Gain":1.348,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(9, "hold1", 1, {"volume":1.095,"pitch":0,"brightness":10400,"h1Gain":1.41,"h2Gain":1.226,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(10, "decay1", 0.08, {"volume":1.095,"pitch":0,"brightness":10110,"h1Gain":1.389,"h2Gain":1.185,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(11, "decay1", 0.28, {"volume":1.057,"pitch":0,"brightness":9240,"h1Gain":1.307,"h2Gain":1.062,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(12, "decay1", 0.52, {"volume":1.038,"pitch":0,"brightness":8080,"h1Gain":1.205,"h2Gain":0.918,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(13, "decay1", 0.76, {"volume":1.019,"pitch":0,"brightness":6775,"h1Gain":1.082,"h2Gain":0.775,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(14, "decay1", 1, {"volume":1,"pitch":0,"brightness":5470,"h1Gain":0.98,"h2Gain":0.631,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(15, "hold2", 0.2, {"volume":1,"pitch":0,"brightness":5035,"h1Gain":0.959,"h2Gain":0.59,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(16, "hold2", 0.6, {"volume":1,"pitch":0,"brightness":4455,"h1Gain":0.918,"h2Gain":0.529,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(17, "hold2", 1, {"volume":0.981,"pitch":0,"brightness":3875,"h1Gain":0.877,"h2Gain":0.467,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(18, "decay2", 0.2, {"volume":0.981,"pitch":0,"brightness":3440,"h1Gain":0.836,"h2Gain":0.405,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(19, "decay2", 0.6, {"volume":0.981,"pitch":0,"brightness":2425,"h1Gain":0.754,"h2Gain":0.303,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(20, "decay2", 1, {"volume":1,"pitch":0,"brightness":1410,"h1Gain":0.672,"h2Gain":0.201,"h1ExciteCents":0,"h2ExciteCents":0}),
  ]),
  instrumentProfile("Woodwind", [
    instrumentEvent(1, "attack", 0, {"volume":0.468,"pitch":-5.1,"brightness":1200,"h1Gain":0.344,"h2Gain":0.05,"h1ExciteCents":-3.3,"h2ExciteCents":3.3}),
    instrumentEvent(2, "attack", 0.22, {"volume":0.696,"pitch":-3.4,"brightness":1200,"h1Gain":0.508,"h2Gain":0.139,"h1ExciteCents":-1.65,"h2ExciteCents":1.65}),
    instrumentEvent(3, "attack", 0.55, {"volume":0.905,"pitch":-1.7,"brightness":3150,"h1Gain":0.713,"h2Gain":0.303,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(4, "attack", 1, {"volume":1.038,"pitch":0,"brightness":4890,"h1Gain":0.877,"h2Gain":0.467,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(5, "hold1", 0.12, {"volume":1.057,"pitch":0,"brightness":5180,"h1Gain":0.918,"h2Gain":0.508,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(6, "hold1", 0.4, {"volume":1.057,"pitch":0,"brightness":5470,"h1Gain":0.959,"h2Gain":0.549,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(7, "hold1", 0.72, {"volume":1.038,"pitch":0,"brightness":5325,"h1Gain":0.959,"h2Gain":0.529,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(8, "hold1", 1, {"volume":1.019,"pitch":0,"brightness":4890,"h1Gain":0.918,"h2Gain":0.467,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(9, "decay1", 0.08, {"volume":1.019,"pitch":0,"brightness":4745,"h1Gain":0.897,"h2Gain":0.447,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(10, "decay1", 0.28, {"volume":1,"pitch":0,"brightness":4310,"h1Gain":0.857,"h2Gain":0.385,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(11, "decay1", 0.52, {"volume":1,"pitch":0,"brightness":3730,"h1Gain":0.795,"h2Gain":0.303,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(12, "decay1", 0.76, {"volume":1,"pitch":0,"brightness":3150,"h1Gain":0.734,"h2Gain":0.221,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(13, "decay1", 1, {"volume":0.981,"pitch":0,"brightness":2570,"h1Gain":0.672,"h2Gain":0.139,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(14, "hold2", 0.15, {"volume":0.981,"pitch":0,"brightness":2425,"h1Gain":0.651,"h2Gain":0.118,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(15, "hold2", 0.45, {"volume":0.981,"pitch":0,"brightness":2135,"h1Gain":0.631,"h2Gain":0.078,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(16, "hold2", 0.72, {"volume":0.981,"pitch":0,"brightness":1845,"h1Gain":0.59,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(17, "hold2", 1, {"volume":0.981,"pitch":0,"brightness":1555,"h1Gain":0.57,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(18, "decay2", 0.2, {"volume":0.981,"pitch":0,"brightness":1265,"h1Gain":0.529,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(19, "decay2", 0.6, {"volume":1,"pitch":0,"brightness":1200,"h1Gain":0.467,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(20, "decay2", 1, {"volume":1,"pitch":0,"brightness":1200,"h1Gain":0.405,"h2Gain":0.05,"h1ExciteCents":0,"h2ExciteCents":0}),
  ]),
  instrumentProfile("String", [
    instrumentEvent(1, "attack", 0, {"volume":0.15,"pitch":-3.4,"brightness":1200,"h1Gain":0.18,"h2Gain":0.05,"h1ExciteCents":-3.3,"h2ExciteCents":4.95}),
    instrumentEvent(2, "attack", 0.12, {"volume":0.316,"pitch":-1.7,"brightness":1200,"h1Gain":0.303,"h2Gain":0.05,"h1ExciteCents":-3.3,"h2ExciteCents":4.95}),
    instrumentEvent(3, "attack", 0.32, {"volume":0.544,"pitch":0,"brightness":1200,"h1Gain":0.508,"h2Gain":0.18,"h1ExciteCents":-1.65,"h2ExciteCents":3.3}),
    instrumentEvent(4, "attack", 0.62, {"volume":0.81,"pitch":0,"brightness":2570,"h1Gain":0.795,"h2Gain":0.467,"h1ExciteCents":0,"h2ExciteCents":1.65}),
    instrumentEvent(5, "attack", 1, {"volume":1.038,"pitch":0,"brightness":5760,"h1Gain":1.123,"h2Gain":0.836,"h1ExciteCents":1.65,"h2ExciteCents":-1.65}),
    instrumentEvent(6, "hold1", 0.12, {"volume":1.076,"pitch":0,"brightness":6340,"h1Gain":1.205,"h2Gain":0.959,"h1ExciteCents":1.65,"h2ExciteCents":-1.65}),
    instrumentEvent(7, "hold1", 0.4, {"volume":1.095,"pitch":0,"brightness":6920,"h1Gain":1.287,"h2Gain":1.082,"h1ExciteCents":1.65,"h2ExciteCents":-1.65}),
    instrumentEvent(8, "hold1", 0.72, {"volume":1.095,"pitch":0,"brightness":7210,"h1Gain":1.328,"h2Gain":1.164,"h1ExciteCents":1.65,"h2ExciteCents":-1.65}),
    instrumentEvent(9, "hold1", 1, {"volume":1.076,"pitch":0,"brightness":7065,"h1Gain":1.307,"h2Gain":1.144,"h1ExciteCents":1.65,"h2ExciteCents":-1.65}),
    instrumentEvent(10, "decay1", 0.12, {"volume":1.076,"pitch":0,"brightness":6920,"h1Gain":1.287,"h2Gain":1.103,"h1ExciteCents":1.65,"h2ExciteCents":-1.65}),
    instrumentEvent(11, "decay1", 0.42, {"volume":1.057,"pitch":0,"brightness":6340,"h1Gain":1.226,"h2Gain":1,"h1ExciteCents":1.65,"h2ExciteCents":-1.65}),
    instrumentEvent(12, "decay1", 0.72, {"volume":1.038,"pitch":0,"brightness":5615,"h1Gain":1.144,"h2Gain":0.877,"h1ExciteCents":1.65,"h2ExciteCents":-1.65}),
    instrumentEvent(13, "decay1", 1, {"volume":1.019,"pitch":0,"brightness":4890,"h1Gain":1.062,"h2Gain":0.754,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(14, "hold2", 0.12, {"volume":1.019,"pitch":0,"brightness":4745,"h1Gain":1.041,"h2Gain":0.734,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(15, "hold2", 0.42, {"volume":1,"pitch":0,"brightness":4455,"h1Gain":1,"h2Gain":0.672,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(16, "hold2", 0.72, {"volume":1,"pitch":0,"brightness":4165,"h1Gain":0.959,"h2Gain":0.611,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(17, "hold2", 1, {"volume":1,"pitch":0,"brightness":3875,"h1Gain":0.918,"h2Gain":0.549,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(18, "decay2", 0.2, {"volume":1,"pitch":0,"brightness":3440,"h1Gain":0.857,"h2Gain":0.467,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(19, "decay2", 0.6, {"volume":1,"pitch":0,"brightness":2570,"h1Gain":0.754,"h2Gain":0.324,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(20, "decay2", 1, {"volume":1,"pitch":0,"brightness":1700,"h1Gain":0.651,"h2Gain":0.18,"h1ExciteCents":0,"h2ExciteCents":0}),
  ]),
  instrumentProfile("Pad", [
    instrumentEvent(1, "attack", 0, {"volume":0.392,"pitch":0,"brightness":1200,"h1Gain":0.426,"h2Gain":0.18,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(2, "attack", 0.5, {"volume":0.696,"pitch":0,"brightness":1200,"h1Gain":0.631,"h2Gain":0.385,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(3, "attack", 1, {"volume":1,"pitch":0,"brightness":3440,"h1Gain":0.877,"h2Gain":0.631,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(4, "hold1", 0.08, {"volume":1,"pitch":0,"brightness":3730,"h1Gain":0.918,"h2Gain":0.672,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(5, "hold1", 0.3, {"volume":1.019,"pitch":0,"brightness":4455,"h1Gain":1,"h2Gain":0.775,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(6, "hold1", 0.62, {"volume":1.038,"pitch":0,"brightness":5325,"h1Gain":1.103,"h2Gain":0.897,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(7, "hold1", 1, {"volume":1.057,"pitch":0,"brightness":6195,"h1Gain":1.205,"h2Gain":1.041,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(8, "decay1", 0.08, {"volume":1.057,"pitch":0,"brightness":6340,"h1Gain":1.226,"h2Gain":1.062,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(9, "decay1", 0.28, {"volume":1.076,"pitch":0,"brightness":6920,"h1Gain":1.287,"h2Gain":1.144,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(10, "decay1", 0.5, {"volume":1.076,"pitch":0,"brightness":7500,"h1Gain":1.348,"h2Gain":1.205,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(11, "decay1", 0.74, {"volume":1.057,"pitch":0,"brightness":7210,"h1Gain":1.328,"h2Gain":1.164,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(12, "decay1", 1, {"volume":1.038,"pitch":0,"brightness":6485,"h1Gain":1.246,"h2Gain":1.062,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(13, "hold2", 0.08, {"volume":1.038,"pitch":0,"brightness":6340,"h1Gain":1.226,"h2Gain":1.041,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(14, "hold2", 0.28, {"volume":1.019,"pitch":0,"brightness":5905,"h1Gain":1.164,"h2Gain":0.98,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(15, "hold2", 0.5, {"volume":1,"pitch":0,"brightness":5325,"h1Gain":1.082,"h2Gain":0.897,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(16, "hold2", 0.74, {"volume":1,"pitch":0,"brightness":4745,"h1Gain":1,"h2Gain":0.795,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(17, "hold2", 1, {"volume":0.981,"pitch":0,"brightness":4165,"h1Gain":0.918,"h2Gain":0.693,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(18, "decay2", 0.18, {"volume":0.981,"pitch":0,"brightness":3730,"h1Gain":0.857,"h2Gain":0.611,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(19, "decay2", 0.55, {"volume":0.981,"pitch":0,"brightness":2860,"h1Gain":0.754,"h2Gain":0.467,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(20, "decay2", 1, {"volume":1,"pitch":0,"brightness":1990,"h1Gain":0.651,"h2Gain":0.324,"h1ExciteCents":0,"h2ExciteCents":0}),
  ]),
  instrumentProfile("Drone", [
    instrumentEvent(1, "attack", 0, {"volume":0.848,"pitch":-1.7,"brightness":1200,"h1Gain":0.713,"h2Gain":0.467,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(2, "attack", 1, {"volume":1,"pitch":0,"brightness":2860,"h1Gain":0.877,"h2Gain":0.631,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(3, "hold1", 0, {"volume":1,"pitch":0,"brightness":3005,"h1Gain":0.897,"h2Gain":0.651,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(4, "hold1", 0.32, {"volume":1.019,"pitch":1.7,"brightness":4310,"h1Gain":1.041,"h2Gain":0.795,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(5, "hold1", 0.68, {"volume":1.019,"pitch":1.7,"brightness":5760,"h1Gain":1.205,"h2Gain":0.98,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(6, "hold1", 1, {"volume":1,"pitch":0,"brightness":6920,"h1Gain":1.328,"h2Gain":1.123,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(7, "decay1", 0, {"volume":1,"pitch":0,"brightness":6920,"h1Gain":1.328,"h2Gain":1.123,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(8, "decay1", 0.32, {"volume":0.981,"pitch":-1.7,"brightness":5760,"h1Gain":1.205,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(9, "decay1", 0.68, {"volume":1,"pitch":-1.7,"brightness":4165,"h1Gain":1.041,"h2Gain":0.816,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(10, "decay1", 1, {"volume":1,"pitch":0,"brightness":3005,"h1Gain":0.918,"h2Gain":0.672,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(11, "hold2", 0, {"volume":1,"pitch":0,"brightness":3005,"h1Gain":0.918,"h2Gain":0.672,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(12, "hold2", 0.24, {"volume":1.019,"pitch":1.7,"brightness":4020,"h1Gain":1.02,"h2Gain":0.775,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(13, "hold2", 0.5, {"volume":1.019,"pitch":1.7,"brightness":5470,"h1Gain":1.164,"h2Gain":0.918,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(14, "hold2", 0.76, {"volume":1,"pitch":0,"brightness":6630,"h1Gain":1.287,"h2Gain":1.062,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(15, "hold2", 1, {"volume":0.981,"pitch":-1.7,"brightness":6050,"h1Gain":1.226,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(16, "decay2", 0, {"volume":0.981,"pitch":-1.7,"brightness":6050,"h1Gain":1.226,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(17, "decay2", 0.22, {"volume":1,"pitch":-1.7,"brightness":4890,"h1Gain":1.103,"h2Gain":0.877,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(18, "decay2", 0.48, {"volume":1,"pitch":0,"brightness":3585,"h1Gain":0.98,"h2Gain":0.734,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(19, "decay2", 0.74, {"volume":1,"pitch":1.7,"brightness":4600,"h1Gain":1.082,"h2Gain":0.836,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(20, "decay2", 1, {"volume":1,"pitch":0,"brightness":2570,"h1Gain":0.877,"h2Gain":0.59,"h1ExciteCents":0,"h2ExciteCents":0}),
  ]),
  instrumentProfile("Soft Attack", [
    instrumentEvent(1, "attack", 0, {"volume":0.15,"pitch":0,"brightness":4200,"h1Gain":0.38,"h2Gain":0.22,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(2, "attack", 0.05, {"volume":0.2,"pitch":0,"brightness":4700,"h1Gain":0.43,"h2Gain":0.27,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(3, "attack", 0.1, {"volume":0.27,"pitch":0,"brightness":5400,"h1Gain":0.49,"h2Gain":0.33,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(4, "attack", 0.17, {"volume":0.35,"pitch":0,"brightness":6300,"h1Gain":0.56,"h2Gain":0.4,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(5, "attack", 0.25, {"volume":0.45,"pitch":0,"brightness":7500,"h1Gain":0.64,"h2Gain":0.49,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(6, "attack", 0.35, {"volume":0.56,"pitch":0,"brightness":9000,"h1Gain":0.73,"h2Gain":0.59,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(7, "attack", 0.47, {"volume":0.68,"pitch":0,"brightness":10800,"h1Gain":0.82,"h2Gain":0.7,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(8, "attack", 0.6, {"volume":0.79,"pitch":0,"brightness":12900,"h1Gain":0.89,"h2Gain":0.8,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(9, "attack", 0.73, {"volume":0.88,"pitch":0,"brightness":15300,"h1Gain":0.94,"h2Gain":0.89,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(10, "attack", 0.84, {"volume":0.94,"pitch":0,"brightness":17800,"h1Gain":0.97,"h2Gain":0.95,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(11, "attack", 0.93, {"volume":0.98,"pitch":0,"brightness":20200,"h1Gain":0.99,"h2Gain":0.98,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(12, "attack", 1, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(13, "hold1", 0, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(14, "hold1", 0.5, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(15, "hold1", 1, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(16, "decay1", 0, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(17, "decay1", 0.5, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(18, "decay1", 1, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(19, "hold2", 1, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
    instrumentEvent(20, "decay2", 1, {"volume":1,"pitch":0,"brightness":22000,"h1Gain":1,"h2Gain":1,"h1ExciteCents":0,"h2ExciteCents":0}),
  ]),
];
const { characterEvent, characterProfile } = authoring;
const CHARACTER_PRESETS = [
  characterProfile("Off", [
    characterEvent(1, "attack", 0.0),
    characterEvent(2, "attack", 0.333333),
    characterEvent(3, "attack", 0.666667),
    characterEvent(4, "attack", 1.0),
    characterEvent(5, "hold1", 0.0),
    characterEvent(6, "hold1", 0.333333),
    characterEvent(7, "hold1", 0.666667),
    characterEvent(8, "hold1", 1.0),
    characterEvent(9, "decay1", 0.0),
    characterEvent(10, "decay1", 0.333333),
    characterEvent(11, "decay1", 0.666667),
    characterEvent(12, "decay1", 1.0),
    characterEvent(13, "hold2", 0.0),
    characterEvent(14, "hold2", 0.333333),
    characterEvent(15, "hold2", 0.666667),
    characterEvent(16, "hold2", 1.0),
    characterEvent(17, "decay2", 0.0),
    characterEvent(18, "decay2", 0.333333),
    characterEvent(19, "decay2", 0.666667),
    characterEvent(20, "decay2", 1.0),
  ], { wave: "sine" }),
  characterProfile("Analog Drift", [
    characterEvent(1, "attack", 0.0, {"gainRate":0.28,"gainDepth":0.045,"pitchRate":0.24,"pitchDepth":5.5,"brightnessMotionRate":0.19,"brightnessMotionDepth":800.0,"brightness":0.96}),
    characterEvent(2, "attack", 1.0, {"gainRate":0.28,"gainDepth":0.045,"pitchRate":0.26122,"pitchDepth":5.64978,"brightnessMotionRate":0.19,"brightnessMotionDepth":800.0,"brightness":0.97957}),
    characterEvent(3, "hold1", 0.0, {"gainRate":0.28,"gainDepth":0.045,"pitchRate":0.28091,"pitchDepth":6.07669,"brightnessMotionRate":0.19,"brightnessMotionDepth":800.0,"brightness":0.99658}),
    characterEvent(4, "hold1", 0.5, {"gainRate":0.28,"gainDepth":0.045,"pitchRate":0.29768,"pitchDepth":6.71679,"brightnessMotionRate":0.19,"brightnessMotionDepth":800.0,"brightness":1.0088}),
    characterEvent(5, "hold1", 1.0, {"gainRate":0.28,"gainDepth":0.045,"pitchRate":0.31032,"pitchDepth":7.4742,"brightnessMotionRate":0.19,"brightnessMotionDepth":800.0,"brightness":1.01463}),
    characterEvent(6, "decay1", 0.0, {"gainRate":0.28,"gainDepth":0.045,"pitchRate":0.31792,"pitchDepth":8.23547,"brightnessMotionRate":0.19,"brightnessMotionDepth":800.0,"brightness":1.01332}),
    characterEvent(7, "decay1", 0.25, {"gainRate":0.28,"gainDepth":0.045,"pitchRate":0.31994,"pitchDepth":8.88658,"brightnessMotionRate":0.19,"brightnessMotionDepth":800.0,"brightness":1.00502}),
    characterEvent(8, "decay1", 0.5, {"gainRate":0.28,"gainDepth":0.045,"pitchRate":0.31623,"pitchDepth":9.33001,"brightnessMotionRate":0.19,"brightnessMotionDepth":800.0,"brightness":0.99084}),
    characterEvent(9, "decay1", 0.75, {"gainRate":0.28,"gainDepth":0.045,"pitchRate":0.30707,"pitchDepth":9.49933,"brightnessMotionRate":0.19,"brightnessMotionDepth":800.0,"brightness":0.97262}),
    characterEvent(10, "decay1", 1.0, {"gainRate":0.28,"gainDepth":0.045,"pitchRate":0.2931,"pitchDepth":9.36919,"brightnessMotionRate":0.19,"brightnessMotionDepth":800.0,"brightness":0.95275}),
    characterEvent(11, "hold2", 0.0, {"gainRate":0.28,"gainDepth":0.045,"pitchRate":0.27533,"pitchDepth":8.95908,"brightnessMotionRate":0.19,"brightnessMotionDepth":800.0,"brightness":0.93382}),
    characterEvent(12, "hold2", 0.25, {"gainRate":0.28,"gainDepth":0.045,"pitchRate":0.25503,"pitchDepth":8.33043,"brightnessMotionRate":0.19,"brightnessMotionDepth":800.0,"brightness":0.91833}),
    characterEvent(13, "hold2", 0.5, {"gainRate":0.28,"gainDepth":0.045,"pitchRate":0.23365,"pitchDepth":7.57739,"brightnessMotionRate":0.19,"brightnessMotionDepth":800.0,"brightness":0.90828}),
    characterEvent(14, "hold2", 0.75, {"gainRate":0.28,"gainDepth":0.045,"pitchRate":0.21273,"pitchDepth":6.81276,"brightnessMotionRate":0.19,"brightnessMotionDepth":800.0,"brightness":0.90501}),
    characterEvent(15, "hold2", 1.0, {"gainRate":0.28,"gainDepth":0.045,"pitchRate":0.19376,"pitchDepth":6.15107,"brightnessMotionRate":0.19,"brightnessMotionDepth":800.0,"brightness":0.90893}),
    characterEvent(16, "decay2", 0.0, {"gainRate":0.28,"gainDepth":0.045,"pitchRate":0.1781,"pitchDepth":5.69142,"brightnessMotionRate":0.19,"brightnessMotionDepth":800.0,"brightness":0.91954}),
    characterEvent(17, "decay2", 0.25, {"gainRate":0.28,"gainDepth":0.045,"pitchRate":0.16688,"pitchDepth":5.50266,"brightnessMotionRate":0.19,"brightnessMotionDepth":800.0,"brightness":0.93544}),
    characterEvent(18, "decay2", 0.5, {"gainRate":0.28,"gainDepth":0.045,"pitchRate":0.16089,"pitchDepth":5.61307,"brightnessMotionRate":0.19,"brightnessMotionDepth":800.0,"brightness":0.95455}),
    characterEvent(19, "decay2", 0.75, {"gainRate":0.28,"gainDepth":0.045,"pitchRate":0.16057,"pitchDepth":6.00611,"brightnessMotionRate":0.19,"brightnessMotionDepth":800.0,"brightness":0.97438}),
    characterEvent(20, "decay2", 1.0, {"gainRate":0.28,"gainDepth":0.045,"pitchRate":0.16593,"pitchDepth":6.62291,"brightnessMotionRate":0.19,"brightnessMotionDepth":800.0,"brightness":0.99233}),
  ], { wave: "sine" }),
  characterProfile("Tape", [
    characterEvent(1, "attack", 0.0, {"gainRate":0.55,"gainDepth":0.025,"pitchRate":0.51,"pitchDepth":11.52441,"brightnessMotionRate":0.38,"brightnessMotionDepth":550.0,"brightness":0.96}),
    characterEvent(2, "attack", 0.333333, {"gainRate":0.55,"gainDepth":0.025,"pitchRate":0.58766,"pitchDepth":11.87314,"brightnessMotionRate":0.38,"brightnessMotionDepth":550.0,"brightness":0.95579}),
    characterEvent(3, "attack", 0.666667, {"gainRate":0.55,"gainDepth":0.025,"pitchRate":0.65175,"pitchDepth":11.99975,"brightnessMotionRate":0.38,"brightnessMotionDepth":550.0,"brightness":0.95158}),
    characterEvent(4, "attack", 1.0, {"gainRate":0.55,"gainDepth":0.025,"pitchRate":0.69108,"pitchDepth":11.89445,"brightnessMotionRate":0.38,"brightnessMotionDepth":550.0,"brightness":0.94737}),
    characterEvent(5, "hold1", 0.0, {"gainRate":0.55,"gainDepth":0.025,"pitchRate":0.69878,"pitchDepth":11.56539,"brightnessMotionRate":0.38,"brightnessMotionDepth":550.0,"brightness":0.94316}),
    characterEvent(6, "hold1", 0.333333, {"gainRate":0.55,"gainDepth":0.025,"pitchRate":0.6735,"pitchDepth":11.038,"brightnessMotionRate":0.38,"brightnessMotionDepth":550.0,"brightness":0.93895}),
    characterEvent(7, "hold1", 0.666667, {"gainRate":0.55,"gainDepth":0.025,"pitchRate":0.61967,"pitchDepth":10.35306,"brightnessMotionRate":0.38,"brightnessMotionDepth":550.0,"brightness":0.93474}),
    characterEvent(8, "hold1", 1.0, {"gainRate":0.55,"gainDepth":0.025,"pitchRate":0.54667,"pitchDepth":9.56352,"brightnessMotionRate":0.38,"brightnessMotionDepth":550.0,"brightness":0.93053}),
    characterEvent(9, "decay1", 0.0, {"gainRate":0.55,"gainDepth":0.025,"pitchRate":0.46727,"pitchDepth":8.73041,"brightnessMotionRate":0.38,"brightnessMotionDepth":550.0,"brightness":0.92632}),
    characterEvent(10, "decay1", 0.333333, {"gainRate":0.55,"gainDepth":0.025,"pitchRate":0.39534,"pitchDepth":7.91814,"brightnessMotionRate":0.38,"brightnessMotionDepth":550.0,"brightness":0.92211}),
    characterEvent(11, "decay1", 0.666667, {"gainRate":0.55,"gainDepth":0.025,"pitchRate":0.34343,"pitchDepth":7.18951,"brightnessMotionRate":0.38,"brightnessMotionDepth":550.0,"brightness":0.91789}),
    characterEvent(12, "decay1", 1.0, {"gainRate":0.55,"gainDepth":0.025,"pitchRate":0.32062,"pitchDepth":6.60084,"brightnessMotionRate":0.38,"brightnessMotionDepth":550.0,"brightness":0.91368}),
    characterEvent(13, "hold2", 0.0, {"gainRate":0.55,"gainDepth":0.025,"pitchRate":0.33089,"pitchDepth":6.19765,"brightnessMotionRate":0.38,"brightnessMotionDepth":550.0,"brightness":0.90947}),
    characterEvent(14, "hold2", 0.333333, {"gainRate":0.55,"gainDepth":0.025,"pitchRate":0.37245,"pitchDepth":6.01111,"brightnessMotionRate":0.38,"brightnessMotionDepth":550.0,"brightness":0.90526}),
    characterEvent(15, "hold2", 0.666667, {"gainRate":0.55,"gainDepth":0.025,"pitchRate":0.43804,"pitchDepth":6.05563,"brightnessMotionRate":0.38,"brightnessMotionDepth":550.0,"brightness":0.90105}),
    characterEvent(16, "hold2", 1.0, {"gainRate":0.55,"gainDepth":0.025,"pitchRate":0.51619,"pitchDepth":6.32777,"brightnessMotionRate":0.38,"brightnessMotionDepth":550.0,"brightness":0.89684}),
    characterEvent(17, "decay2", 0.0, {"gainRate":0.55,"gainDepth":0.025,"pitchRate":0.59327,"pitchDepth":6.80651,"brightnessMotionRate":0.38,"brightnessMotionDepth":550.0,"brightness":0.89263}),
    characterEvent(18, "decay2", 0.333333, {"gainRate":0.55,"gainDepth":0.025,"pitchRate":0.6558,"pitchDepth":7.45481,"brightnessMotionRate":0.38,"brightnessMotionDepth":550.0,"brightness":0.88842}),
    characterEvent(19, "decay2", 0.666667, {"gainRate":0.55,"gainDepth":0.025,"pitchRate":0.69286,"pitchDepth":8.22258,"brightnessMotionRate":0.38,"brightnessMotionDepth":550.0,"brightness":0.88421}),
    characterEvent(20, "decay2", 1.0, {"gainRate":0.55,"gainDepth":0.025,"pitchRate":0.69798,"pitchDepth":9.05044,"brightnessMotionRate":0.38,"brightnessMotionDepth":550.0,"brightness":0.88}),
  ], { wave: "sine" }),
  characterProfile("Warble", [
    characterEvent(1, "attack", 0.0, {"gainRate":1.1,"gainDepth":0.035,"pitchRate":2.25,"pitchDepth":20.0,"brightnessMotionRate":1.5,"brightnessMotionDepth":700.0}),
    characterEvent(2, "attack", 0.333333, {"gainRate":1.1,"gainDepth":0.035,"pitchRate":2.52746,"pitchDepth":21.53027,"brightnessMotionRate":1.5,"brightnessMotionDepth":700.0}),
    characterEvent(3, "attack", 0.666667, {"gainRate":1.1,"gainDepth":0.035,"pitchRate":2.76555,"pitchDepth":22.95933,"brightnessMotionRate":1.5,"brightnessMotionDepth":700.0}),
    characterEvent(4, "attack", 1.0, {"gainRate":1.1,"gainDepth":0.035,"pitchRate":2.93048,"pitchDepth":24.19265,"brightnessMotionRate":1.5,"brightnessMotionDepth":700.0}),
    characterEvent(5, "hold1", 0.0, {"gainRate":1.1,"gainDepth":0.035,"pitchRate":2.99887,"pitchDepth":25.14866,"brightnessMotionRate":1.5,"brightnessMotionDepth":700.0}),
    characterEvent(6, "hold1", 0.333333, {"gainRate":1.1,"gainDepth":0.035,"pitchRate":2.96099,"pitchDepth":25.76413,"brightnessMotionRate":1.5,"brightnessMotionDepth":700.0}),
    characterEvent(7, "hold1", 0.666667, {"gainRate":1.1,"gainDepth":0.035,"pitchRate":2.82223,"pitchDepth":25.99835,"brightnessMotionRate":1.5,"brightnessMotionDepth":700.0}),
    characterEvent(8, "hold1", 1.0, {"gainRate":1.1,"gainDepth":0.035,"pitchRate":2.60228,"pitchDepth":25.83583,"brightnessMotionRate":1.5,"brightnessMotionDepth":700.0}),
    characterEvent(9, "decay1", 0.0, {"gainRate":1.1,"gainDepth":0.035,"pitchRate":2.33234,"pitchDepth":25.28731,"brightnessMotionRate":1.5,"brightnessMotionDepth":700.0}),
    characterEvent(10, "decay1", 0.333333, {"gainRate":1.1,"gainDepth":0.035,"pitchRate":2.05072,"pitchDepth":24.38908,"brightnessMotionRate":1.5,"brightnessMotionDepth":700.0}),
    characterEvent(11, "decay1", 0.666667, {"gainRate":1.1,"gainDepth":0.035,"pitchRate":1.79738,"pitchDepth":23.20055,"brightnessMotionRate":1.5,"brightnessMotionDepth":700.0}),
    characterEvent(12, "decay1", 1.0, {"gainRate":1.1,"gainDepth":0.035,"pitchRate":1.60825,"pitchDepth":21.80033,"brightnessMotionRate":1.5,"brightnessMotionDepth":700.0}),
    characterEvent(13, "hold2", 0.0, {"gainRate":1.1,"gainDepth":0.035,"pitchRate":1.51019,"pitchDepth":20.28103,"brightnessMotionRate":1.5,"brightnessMotionDepth":700.0}),
    characterEvent(14, "hold2", 0.333333, {"gainRate":1.1,"gainDepth":0.035,"pitchRate":1.5171,"pitchDepth":18.74314,"brightnessMotionRate":1.5,"brightnessMotionDepth":700.0}),
    characterEvent(15, "hold2", 0.666667, {"gainRate":1.1,"gainDepth":0.035,"pitchRate":1.628,"pitchDepth":17.28839,"brightnessMotionRate":1.5,"brightnessMotionDepth":700.0}),
    characterEvent(16, "hold2", 1.0, {"gainRate":1.1,"gainDepth":0.035,"pitchRate":1.82715,"pitchDepth":16.01298,"brightnessMotionRate":1.5,"brightnessMotionDepth":700.0}),
    characterEvent(17, "decay2", 0.0, {"gainRate":1.1,"gainDepth":0.035,"pitchRate":2.08631,"pitchDepth":15.00129,"brightnessMotionRate":1.5,"brightnessMotionDepth":700.0}),
    characterEvent(18, "decay2", 0.333333, {"gainRate":1.1,"gainDepth":0.035,"pitchRate":2.36869,"pitchDepth":14.32021,"brightnessMotionRate":1.5,"brightnessMotionDepth":700.0}),
    characterEvent(19, "decay2", 0.666667, {"gainRate":1.1,"gainDepth":0.035,"pitchRate":2.63423,"pitchDepth":14.01481,"brightnessMotionRate":1.5,"brightnessMotionDepth":700.0}),
    characterEvent(20, "decay2", 1.0, {"gainRate":1.1,"gainDepth":0.035,"pitchRate":2.84525,"pitchDepth":14.10528,"brightnessMotionRate":1.5,"brightnessMotionDepth":700.0}),
  ], { wave: "sine" }),
  characterProfile("Shimmer", [
    characterEvent(1, "attack", 0.0, {"gainRate":4.15744,"gainDepth":0.0028,"pitchRate":3.86048,"pitchDepth":0.48,"brightnessMotionRate":4.67712,"brightnessMotionDepth":128.0,"brightness":1.004}),
    characterEvent(2, "attack", 1.0, {"gainRate":4.28371,"gainDepth":0.00562,"pitchRate":3.97773,"pitchDepth":0.96317,"brightnessMotionRate":4.81917,"brightnessMotionDepth":256.84537,"brightness":1.00803}),
    characterEvent(3, "hold1", 0.0, {"gainRate":4.4734,"gainDepth":0.00985,"pitchRate":4.15387,"pitchDepth":1.68904,"brightnessMotionRate":5.03258,"brightnessMotionDepth":450.40958,"brightness":1.01408}),
    characterEvent(4, "hold1", 0.5, {"gainRate":4.68691,"gainDepth":0.01462,"pitchRate":4.35213,"pitchDepth":2.50602,"brightnessMotionRate":5.27277,"brightnessMotionDepth":668.27192,"brightness":1.02088}),
    characterEvent(5, "hold1", 1.0, {"gainRate":4.90452,"gainDepth":0.01948,"pitchRate":4.55419,"pitchDepth":3.33871,"brightnessMotionRate":5.51758,"brightnessMotionDepth":890.32154,"brightness":1.02782}),
    characterEvent(6, "decay1", 0.0, {"gainRate":5.11067,"gainDepth":0.02408,"pitchRate":4.74562,"pitchDepth":4.12757,"brightnessMotionRate":5.74951,"brightnessMotionDepth":1100.68649,"brightness":1.0344}),
    characterEvent(7, "decay1", 0.166667, {"gainRate":5.29227,"gainDepth":0.02813,"pitchRate":4.91425,"pitchDepth":4.82245,"brightnessMotionRate":5.9538,"brightnessMotionDepth":1285.98726,"brightness":1.04019}),
    characterEvent(8, "decay1", 0.333333, {"gainRate":5.43844,"gainDepth":0.03139,"pitchRate":5.04998,"pitchDepth":5.38177,"brightnessMotionRate":6.11824,"brightnessMotionDepth":1435.13847,"brightness":1.04485}),
    characterEvent(9, "decay1", 0.5, {"gainRate":5.54073,"gainDepth":0.03368,"pitchRate":5.14496,"pitchDepth":5.7732,"brightnessMotionRate":6.23332,"brightnessMotionDepth":1539.52002,"brightness":1.04811}),
    characterEvent(10, "decay1", 0.666667, {"gainRate":5.59335,"gainDepth":0.03485,"pitchRate":5.19383,"pitchDepth":5.97456,"brightnessMotionRate":6.29252,"brightnessMotionDepth":1593.21676,"brightness":1.04979}),
    characterEvent(11, "decay1", 0.833333, {"gainRate":5.59335,"gainDepth":0.03485,"pitchRate":5.19383,"pitchDepth":5.97456,"brightnessMotionRate":6.29252,"brightnessMotionDepth":1593.21676,"brightness":1.04979}),
    characterEvent(12, "decay1", 1.0, {"gainRate":5.54073,"gainDepth":0.03368,"pitchRate":5.14496,"pitchDepth":5.7732,"brightnessMotionRate":6.23332,"brightnessMotionDepth":1539.52002,"brightness":1.04811}),
    characterEvent(13, "hold2", 0.0, {"gainRate":5.43844,"gainDepth":0.03139,"pitchRate":5.04998,"pitchDepth":5.38177,"brightnessMotionRate":6.11824,"brightnessMotionDepth":1435.13847,"brightness":1.04485}),
    characterEvent(14, "hold2", 0.2, {"gainRate":5.29227,"gainDepth":0.02813,"pitchRate":4.91425,"pitchDepth":4.82245,"brightnessMotionRate":5.9538,"brightnessMotionDepth":1285.98726,"brightness":1.04019}),
    characterEvent(15, "hold2", 0.4, {"gainRate":5.11067,"gainDepth":0.02408,"pitchRate":4.74562,"pitchDepth":4.12757,"brightnessMotionRate":5.74951,"brightnessMotionDepth":1100.68649,"brightness":1.0344}),
    characterEvent(16, "hold2", 0.6, {"gainRate":4.90452,"gainDepth":0.01948,"pitchRate":4.55419,"pitchDepth":3.33871,"brightnessMotionRate":5.51758,"brightnessMotionDepth":890.32154,"brightness":1.02782}),
    characterEvent(17, "hold2", 0.8, {"gainRate":4.68691,"gainDepth":0.01462,"pitchRate":4.35213,"pitchDepth":2.50602,"brightnessMotionRate":5.27277,"brightnessMotionDepth":668.27192,"brightness":1.02088}),
    characterEvent(18, "hold2", 1.0, {"gainRate":4.4734,"gainDepth":0.00985,"pitchRate":4.15387,"pitchDepth":1.68904,"brightnessMotionRate":5.03258,"brightnessMotionDepth":450.40958,"brightness":1.01408}),
    characterEvent(19, "decay2", 0.0, {"gainRate":4.28371,"gainDepth":0.00562,"pitchRate":3.97773,"pitchDepth":0.96317,"brightnessMotionRate":4.81917,"brightnessMotionDepth":256.84537,"brightness":1.00803}),
    characterEvent(20, "decay2", 1.0, {"gainRate":4.15744,"gainDepth":0.0028,"pitchRate":3.86048,"pitchDepth":0.48,"brightnessMotionRate":4.67712,"brightnessMotionDepth":128.0,"brightness":1.004}),
  ], { wave: "sine" }),
  characterProfile("Tremolo", [
    characterEvent(1, "attack", 0.0, {"gainRate":4.4,"gainDepth":0.24,"brightnessMotionRate":2.2,"brightnessMotionDepth":280.0}),
    characterEvent(2, "attack", 0.333333, {"gainRate":4.4,"gainDepth":0.24,"brightnessMotionRate":2.2,"brightnessMotionDepth":280.0}),
    characterEvent(3, "attack", 0.666667, {"gainRate":4.4,"gainDepth":0.24,"brightnessMotionRate":2.2,"brightnessMotionDepth":280.0}),
    characterEvent(4, "attack", 1.0, {"gainRate":4.4,"gainDepth":0.24,"brightnessMotionRate":2.2,"brightnessMotionDepth":280.0}),
    characterEvent(5, "hold1", 0.0, {"gainRate":4.4,"gainDepth":0.24,"brightnessMotionRate":2.2,"brightnessMotionDepth":280.0}),
    characterEvent(6, "hold1", 0.333333, {"gainRate":4.4,"gainDepth":0.24,"brightnessMotionRate":2.2,"brightnessMotionDepth":280.0}),
    characterEvent(7, "hold1", 0.666667, {"gainRate":4.4,"gainDepth":0.24,"brightnessMotionRate":2.2,"brightnessMotionDepth":280.0}),
    characterEvent(8, "hold1", 1.0, {"gainRate":4.4,"gainDepth":0.24,"brightnessMotionRate":2.2,"brightnessMotionDepth":280.0}),
    characterEvent(9, "decay1", 0.0, {"gainRate":4.4,"gainDepth":0.24,"brightnessMotionRate":2.2,"brightnessMotionDepth":280.0}),
    characterEvent(10, "decay1", 0.333333, {"gainRate":4.4,"gainDepth":0.24,"brightnessMotionRate":2.2,"brightnessMotionDepth":280.0}),
    characterEvent(11, "decay1", 0.666667, {"gainRate":4.4,"gainDepth":0.24,"brightnessMotionRate":2.2,"brightnessMotionDepth":280.0}),
    characterEvent(12, "decay1", 1.0, {"gainRate":4.4,"gainDepth":0.24,"brightnessMotionRate":2.2,"brightnessMotionDepth":280.0}),
    characterEvent(13, "hold2", 0.0, {"gainRate":4.4,"gainDepth":0.24,"brightnessMotionRate":2.2,"brightnessMotionDepth":280.0}),
    characterEvent(14, "hold2", 0.333333, {"gainRate":4.4,"gainDepth":0.24,"brightnessMotionRate":2.2,"brightnessMotionDepth":280.0}),
    characterEvent(15, "hold2", 0.666667, {"gainRate":4.4,"gainDepth":0.24,"brightnessMotionRate":2.2,"brightnessMotionDepth":280.0}),
    characterEvent(16, "hold2", 1.0, {"gainRate":4.4,"gainDepth":0.24,"brightnessMotionRate":2.2,"brightnessMotionDepth":280.0}),
    characterEvent(17, "decay2", 0.0, {"gainRate":4.4,"gainDepth":0.24,"brightnessMotionRate":2.2,"brightnessMotionDepth":280.0}),
    characterEvent(18, "decay2", 0.333333, {"gainRate":4.4,"gainDepth":0.24,"brightnessMotionRate":2.2,"brightnessMotionDepth":280.0}),
    characterEvent(19, "decay2", 0.666667, {"gainRate":4.4,"gainDepth":0.24,"brightnessMotionRate":2.2,"brightnessMotionDepth":280.0}),
    characterEvent(20, "decay2", 1.0, {"gainRate":4.4,"gainDepth":0.24,"brightnessMotionRate":2.2,"brightnessMotionDepth":280.0}),
  ], { wave: "sine" }),
  characterProfile("Vibrato", [
    characterEvent(1, "attack", 0.0, {"pitchRate":5.2,"pitchDepth":21.0,"gainRate":2.6,"gainDepth":0.018}),
    characterEvent(2, "attack", 0.333333, {"pitchRate":5.2,"pitchDepth":21.0,"gainRate":2.6,"gainDepth":0.018}),
    characterEvent(3, "attack", 0.666667, {"pitchRate":5.2,"pitchDepth":21.0,"gainRate":2.6,"gainDepth":0.018}),
    characterEvent(4, "attack", 1.0, {"pitchRate":5.2,"pitchDepth":21.0,"gainRate":2.6,"gainDepth":0.018}),
    characterEvent(5, "hold1", 0.0, {"pitchRate":5.2,"pitchDepth":21.0,"gainRate":2.6,"gainDepth":0.018}),
    characterEvent(6, "hold1", 0.333333, {"pitchRate":5.2,"pitchDepth":21.0,"gainRate":2.6,"gainDepth":0.018}),
    characterEvent(7, "hold1", 0.666667, {"pitchRate":5.2,"pitchDepth":21.0,"gainRate":2.6,"gainDepth":0.018}),
    characterEvent(8, "hold1", 1.0, {"pitchRate":5.2,"pitchDepth":21.0,"gainRate":2.6,"gainDepth":0.018}),
    characterEvent(9, "decay1", 0.0, {"pitchRate":5.2,"pitchDepth":21.0,"gainRate":2.6,"gainDepth":0.018}),
    characterEvent(10, "decay1", 0.333333, {"pitchRate":5.2,"pitchDepth":21.0,"gainRate":2.6,"gainDepth":0.018}),
    characterEvent(11, "decay1", 0.666667, {"pitchRate":5.2,"pitchDepth":21.0,"gainRate":2.6,"gainDepth":0.018}),
    characterEvent(12, "decay1", 1.0, {"pitchRate":5.2,"pitchDepth":21.0,"gainRate":2.6,"gainDepth":0.018}),
    characterEvent(13, "hold2", 0.0, {"pitchRate":5.2,"pitchDepth":21.0,"gainRate":2.6,"gainDepth":0.018}),
    characterEvent(14, "hold2", 0.333333, {"pitchRate":5.2,"pitchDepth":21.0,"gainRate":2.6,"gainDepth":0.018}),
    characterEvent(15, "hold2", 0.666667, {"pitchRate":5.2,"pitchDepth":21.0,"gainRate":2.6,"gainDepth":0.018}),
    characterEvent(16, "hold2", 1.0, {"pitchRate":5.2,"pitchDepth":21.0,"gainRate":2.6,"gainDepth":0.018}),
    characterEvent(17, "decay2", 0.0, {"pitchRate":5.2,"pitchDepth":21.0,"gainRate":2.6,"gainDepth":0.018}),
    characterEvent(18, "decay2", 0.333333, {"pitchRate":5.2,"pitchDepth":21.0,"gainRate":2.6,"gainDepth":0.018}),
    characterEvent(19, "decay2", 0.666667, {"pitchRate":5.2,"pitchDepth":21.0,"gainRate":2.6,"gainDepth":0.018}),
    characterEvent(20, "decay2", 1.0, {"pitchRate":5.2,"pitchDepth":21.0,"gainRate":2.6,"gainDepth":0.018}),
  ], { wave: "sine" }),
  characterProfile("Unstable", [
    characterEvent(1, "attack", 0.0, {"gainRate":3.4,"gainDepth":0.1897,"pitchRate":6.01859,"pitchDepth":27.0,"brightnessMotionRate":4.57454,"brightnessMotionDepth":2949.5303}),
    characterEvent(2, "attack", 1.0, {"gainRate":4.13735,"gainDepth":0.19763,"pitchRate":5.56638,"pitchDepth":29.63722,"brightnessMotionRate":4.57743,"brightnessMotionDepth":2764.09538}),
    characterEvent(3, "hold1", 0.0, {"gainRate":4.70877,"gainDepth":0.19997,"pitchRate":4.9095,"pitchDepth":32.12061,"brightnessMotionRate":4.39213,"brightnessMotionDepth":2521.78374}),
    characterEvent(4, "hold1", 0.5, {"gainRate":4.98567,"gainDepth":0.19651,"pitchRate":4.14635,"pitchDepth":34.30532,"brightnessMotionRate":4.03884,"brightnessMotionDepth":2240.63226}),
    characterEvent(5, "hold1", 1.0, {"gainRate":4.90572,"gainDepth":0.18755,"pitchRate":3.39124,"pitchDepth":36.06391,"brightnessMotionRate":3.55603,"brightnessMotionDepth":1941.56891}),
    characterEvent(6, "decay1", 0.0, {"gainRate":4.48694,"gainDepth":0.1739,"pitchRate":2.75726,"pitchDepth":37.29382,"brightnessMotionRate":2.9963,"brightnessMotionDepth":1646.85497}),
    characterEvent(7, "decay1", 0.25, {"gainRate":3.82354,"gainDepth":0.15677,"pitchRate":2.33939,"pitchDepth":37.92329,"brightnessMotionRate":2.42064,"brightnessMotionDepth":1378.42798}),
    characterEvent(8, "decay1", 0.5, {"gainRate":3.06484,"gainDepth":0.1377,"pitchRate":2.20019,"pitchDepth":37.91562,"brightnessMotionRate":1.89175,"brightnessMotionDepth":1156.26874}),
    characterEvent(9, "decay1", 0.75, {"gainRate":2.38156,"gainDepth":0.11839,"pitchRate":2.36054,"pitchDepth":37.27125,"brightnessMotionRate":1.46725,"brightnessMotionDepth":996.91405}),
    characterEvent(10, "decay1", 1.0, {"gainRate":1.92747,"gainDepth":0.10056,"pitchRate":2.7964,"pitchDepth":36.02776,"brightnessMotionRate":1.1934,"brightnessMotionDepth":912.22574}),
    characterEvent(11, "hold2", 0.0, {"gainRate":1.80475,"gainDepth":0.08581,"pitchRate":3.44249,"pitchDepth":34.2577,"brightnessMotionRate":1.10001,"brightnessMotionDepth":908.50773}),
    characterEvent(12, "hold2", 0.25, {"gainRate":2.04103,"gainDepth":0.07545,"pitchRate":4.20205,"pitchDepth":32.06429,"brightnessMotionRate":1.19727,"brightnessMotionDepth":986.03677}),
    characterEvent(13, "hold2", 0.5, {"gainRate":2.58313,"gainDepth":0.07041,"pitchRate":4.9613,"pitchDepth":29.57549,"brightnessMotionRate":1.47458,"brightnessMotionDepth":1139.04187}),
    characterEvent(14, "hold2", 0.75, {"gainRate":3.30906,"gainDepth":0.07114,"pitchRate":5.60652,"pitchDepth":26.93647,"brightnessMotionRate":1.90173,"brightnessMotionDepth":1356.13382}),
    characterEvent(15, "hold2", 1.0, {"gainRate":4.05545,"gainDepth":0.07758,"pitchRate":6.04107,"pitchDepth":24.30115,"brightnessMotionRate":2.43218,"brightnessMotionDepth":1621.15303}),
    characterEvent(16, "decay2", 0.0, {"gainRate":4.65434,"gainDepth":0.08914,"pitchRate":6.19986,"pitchDepth":21.82325,"brightnessMotionRate":3.00816,"brightnessMotionDepth":1914.37235}),
    characterEvent(17, "decay2", 0.25, {"gainRate":4.97096,"gainDepth":0.1048,"pitchRate":6.05911,"pitchDepth":19.64731,"brightnessMotionRate":3.5669,"brightnessMotionDepth":2213.96551}),
    characterEvent(18, "decay2", 0.5, {"gainRate":4.93405,"gainDepth":0.12316,"pitchRate":5.63989,"pitchDepth":17.90024,"brightnessMotionRate":4.04754,"brightnessMotionDepth":2497.63178}),
    characterEvent(19, "decay2", 0.75, {"gainRate":4.55191,"gainDepth":0.14258,"pitchRate":5.00501,"pitchDepth":16.68396,"brightnessMotionRate":4.39772,"brightnessMotionDepth":2744.256}),
    characterEvent(20, "decay2", 1.0, {"gainRate":3.91056,"gainDepth":0.16132,"pitchRate":4.24955,"pitchDepth":16.0694,"brightnessMotionRate":4.57929,"brightnessMotionDepth":2935.48028}),
  ], { wave: "triangle" }),
  characterProfile("Early Tremolo", [
    characterEvent(1, "attack", 0.0, {"gainRate":4.8,"gainDepth":0.3,"brightnessMotionRate":2.0,"brightnessMotionDepth":420.0,"pitchRate":0.9,"pitchDepth":2.5}),
    characterEvent(2, "attack", 0.166667, {"gainRate":4.70202,"gainDepth":0.27813,"brightnessMotionRate":1.95918,"brightnessMotionDepth":389.3819,"pitchRate":0.88163,"pitchDepth":2.31775}),
    characterEvent(3, "attack", 0.333333, {"gainRate":4.6062,"gainDepth":0.25674,"brightnessMotionRate":1.91925,"brightnessMotionDepth":359.43697,"pitchRate":0.86366,"pitchDepth":2.13951}),
    characterEvent(4, "attack", 0.5, {"gainRate":4.5126,"gainDepth":0.23585,"brightnessMotionRate":1.88025,"brightnessMotionDepth":330.18871,"pitchRate":0.84611,"pitchDepth":1.96541}),
    characterEvent(5, "attack", 0.666667, {"gainRate":4.42132,"gainDepth":0.21547,"brightnessMotionRate":1.84222,"brightnessMotionDepth":301.66298,"pitchRate":0.829,"pitchDepth":1.79561}),
    characterEvent(6, "attack", 0.833333, {"gainRate":4.33244,"gainDepth":0.19563,"brightnessMotionRate":1.80518,"brightnessMotionDepth":273.88831,"pitchRate":0.81233,"pitchDepth":1.63029}),
    characterEvent(7, "attack", 1.0, {"gainRate":4.24607,"gainDepth":0.17635,"brightnessMotionRate":1.7692,"brightnessMotionDepth":246.89651,"pitchRate":0.79614,"pitchDepth":1.46962}),
    characterEvent(8, "hold1", 0.0, {"gainRate":4.16231,"gainDepth":0.15766,"brightnessMotionRate":1.7343,"brightnessMotionDepth":220.7232,"pitchRate":0.78043,"pitchDepth":1.31383}),
    characterEvent(9, "hold1", 0.2, {"gainRate":4.08131,"gainDepth":0.13958,"brightnessMotionRate":1.70055,"brightnessMotionDepth":195.40875,"pitchRate":0.76525,"pitchDepth":1.16315}),
    characterEvent(10, "hold1", 0.4, {"gainRate":4.0032,"gainDepth":0.12214,"brightnessMotionRate":1.668,"brightnessMotionDepth":170.99927,"pitchRate":0.7506,"pitchDepth":1.01785}),
    characterEvent(11, "hold1", 0.6, {"gainRate":3.92815,"gainDepth":0.10539,"brightnessMotionRate":1.63673,"brightnessMotionDepth":147.54815,"pitchRate":0.73653,"pitchDepth":0.87826}),
    characterEvent(12, "hold1", 0.8, {"gainRate":3.85638,"gainDepth":0.08937,"brightnessMotionRate":1.60682,"brightnessMotionDepth":125.11813,"pitchRate":0.72307,"pitchDepth":0.74475}),
    characterEvent(13, "hold1", 1.0, {"gainRate":3.78811,"gainDepth":0.07413,"brightnessMotionRate":1.57838,"brightnessMotionDepth":103.78426,"pitchRate":0.71027,"pitchDepth":0.61776}),
    characterEvent(14, "decay1", 0.0, {"gainRate":3.72364,"gainDepth":0.05974,"brightnessMotionRate":1.55152,"brightnessMotionDepth":83.63845,"pitchRate":0.69818,"pitchDepth":0.49785}),
    characterEvent(15, "decay1", 0.333333, {"gainRate":3.66335,"gainDepth":0.04628,"brightnessMotionRate":1.5264,"brightnessMotionDepth":64.79661,"pitchRate":0.68688,"pitchDepth":0.38569}),
    characterEvent(16, "decay1", 0.666667, {"gainRate":3.60771,"gainDepth":0.03386,"brightnessMotionRate":1.50321,"brightnessMotionDepth":47.4109,"pitchRate":0.67645,"pitchDepth":0.28221}),
    characterEvent(17, "decay1", 1.0, {"gainRate":3.55742,"gainDepth":0.02264,"brightnessMotionRate":1.48226,"brightnessMotionDepth":31.69305,"pitchRate":0.66702,"pitchDepth":0.18865}),
    characterEvent(18, "hold2", 0.0, {"gainRate":3.51349,"gainDepth":0.01283,"brightnessMotionRate":1.46395,"brightnessMotionDepth":17.96537,"pitchRate":0.65878,"pitchDepth":0.10694}),
    characterEvent(19, "hold2", 1.0, {"gainRate":3.49632,"gainDepth":0.009,"brightnessMotionRate":1.4568,"brightnessMotionDepth":12.6,"pitchRate":0.65556,"pitchDepth":0.075}),
    characterEvent(20, "decay2", 0.0, {"gainRate":3.49632,"gainDepth":0.009,"brightnessMotionRate":1.4568,"brightnessMotionDepth":12.6,"pitchRate":0.65556,"pitchDepth":0.075}),
  ], { wave: "sine" }),
  characterProfile("Middle Tremolo", [
    characterEvent(1, "attack", 0.0, {"gainRate":3.5266,"gainDepth":0.01576,"brightnessMotionRate":1.46942,"brightnessMotionDepth":22.06268,"pitchRate":0.66124,"pitchDepth":0.13133}),
    characterEvent(2, "attack", 1.0, {"gainRate":3.53303,"gainDepth":0.0172,"brightnessMotionRate":1.4721,"brightnessMotionDepth":24.07329,"pitchRate":0.66244,"pitchDepth":0.14329}),
    characterEvent(3, "hold1", 0.0, {"gainRate":3.54881,"gainDepth":0.02072,"brightnessMotionRate":1.47867,"brightnessMotionDepth":29.00424,"pitchRate":0.6654,"pitchDepth":0.17264}),
    characterEvent(4, "hold1", 0.5, {"gainRate":3.58328,"gainDepth":0.02841,"brightnessMotionRate":1.49303,"brightnessMotionDepth":39.77386,"pitchRate":0.67186,"pitchDepth":0.23675}),
    characterEvent(5, "hold1", 1.0, {"gainRate":3.6501,"gainDepth":0.04333,"brightnessMotionRate":1.52087,"brightnessMotionDepth":60.65554,"pitchRate":0.68439,"pitchDepth":0.36104}),
    characterEvent(6, "decay1", 0.0, {"gainRate":3.76459,"gainDepth":0.06888,"brightnessMotionRate":1.56858,"brightnessMotionDepth":96.43467,"pitchRate":0.70586,"pitchDepth":0.57402}),
    characterEvent(7, "decay1", 0.166667, {"gainRate":3.93673,"gainDepth":0.10731,"brightnessMotionRate":1.6403,"brightnessMotionDepth":150.22748,"pitchRate":0.73814,"pitchDepth":0.89421}),
    characterEvent(8, "decay1", 0.333333, {"gainRate":4.16118,"gainDepth":0.15741,"brightnessMotionRate":1.73382,"brightnessMotionDepth":220.36802,"pitchRate":0.78022,"pitchDepth":1.31171}),
    characterEvent(9, "decay1", 0.5, {"gainRate":4.40959,"gainDepth":0.21285,"brightnessMotionRate":1.83733,"brightnessMotionDepth":297.99561,"pitchRate":0.8268,"pitchDepth":1.77378}),
    characterEvent(10, "decay1", 0.666667, {"gainRate":4.63227,"gainDepth":0.26256,"brightnessMotionRate":1.93011,"brightnessMotionDepth":367.58282,"pitchRate":0.86855,"pitchDepth":2.18799}),
    characterEvent(11, "decay1", 0.833333, {"gainRate":4.77291,"gainDepth":0.29395,"brightnessMotionRate":1.98871,"brightnessMotionDepth":411.53317,"pitchRate":0.89492,"pitchDepth":2.4496}),
    characterEvent(12, "decay1", 1.0, {"gainRate":4.79136,"gainDepth":0.29807,"brightnessMotionRate":1.9964,"brightnessMotionDepth":417.30138,"pitchRate":0.89838,"pitchDepth":2.48394}),
    characterEvent(13, "hold2", 0.0, {"gainRate":4.68214,"gainDepth":0.27369,"brightnessMotionRate":1.95089,"brightnessMotionDepth":383.16793,"pitchRate":0.8779,"pitchDepth":2.28076}),
    characterEvent(14, "hold2", 0.2, {"gainRate":4.47701,"gainDepth":0.2279,"brightnessMotionRate":1.86542,"brightnessMotionDepth":319.06512,"pitchRate":0.83944,"pitchDepth":1.8992}),
    characterEvent(15, "hold2", 0.4, {"gainRate":4.23013,"gainDepth":0.1728,"brightnessMotionRate":1.76256,"brightnessMotionDepth":241.91697,"pitchRate":0.79315,"pitchDepth":1.43998}),
    characterEvent(16, "hold2", 0.6, {"gainRate":3.99506,"gainDepth":0.12033,"brightnessMotionRate":1.66461,"brightnessMotionDepth":168.45644,"pitchRate":0.74907,"pitchDepth":1.00272}),
    characterEvent(17, "hold2", 0.8, {"gainRate":3.80684,"gainDepth":0.07831,"brightnessMotionRate":1.58618,"brightnessMotionDepth":109.63703,"pitchRate":0.71378,"pitchDepth":0.6526}),
    characterEvent(18, "hold2", 1.0, {"gainRate":3.67674,"gainDepth":0.04927,"brightnessMotionRate":1.53198,"brightnessMotionDepth":68.98256,"pitchRate":0.68939,"pitchDepth":0.41061}),
    characterEvent(19, "decay2", 0.0, {"gainRate":3.59805,"gainDepth":0.03171,"brightnessMotionRate":1.49919,"brightnessMotionDepth":44.39205,"pitchRate":0.67464,"pitchDepth":0.26424}),
    characterEvent(20, "decay2", 1.0, {"gainRate":3.55606,"gainDepth":0.02234,"brightnessMotionRate":1.48169,"brightnessMotionDepth":31.26999,"pitchRate":0.66676,"pitchDepth":0.18613}),
  ], { wave: "sine" }),
  characterProfile("Late Tremolo", [
    characterEvent(1, "attack", 0.0, {"gainRate":3.49632,"gainDepth":0.009,"brightnessMotionRate":1.4568,"brightnessMotionDepth":12.6,"pitchRate":0.65556,"pitchDepth":0.075}),
    characterEvent(2, "hold1", 0.0, {"gainRate":3.51206,"gainDepth":0.01251,"brightnessMotionRate":1.46336,"brightnessMotionDepth":17.51916,"pitchRate":0.65851,"pitchDepth":0.10428}),
    characterEvent(3, "hold1", 1.0, {"gainRate":3.54084,"gainDepth":0.01894,"brightnessMotionRate":1.47535,"brightnessMotionDepth":26.51348,"pitchRate":0.66391,"pitchDepth":0.15782}),
    characterEvent(4, "decay1", 0.0, {"gainRate":3.57811,"gainDepth":0.02726,"brightnessMotionRate":1.49088,"brightnessMotionDepth":38.16069,"pitchRate":0.6709,"pitchDepth":0.22715}),
    characterEvent(5, "decay1", 0.5, {"gainRate":3.62225,"gainDepth":0.03711,"brightnessMotionRate":1.50927,"brightnessMotionDepth":51.95325,"pitchRate":0.67917,"pitchDepth":0.30925}),
    characterEvent(6, "decay1", 1.0, {"gainRate":3.67231,"gainDepth":0.04828,"brightnessMotionRate":1.53013,"brightnessMotionDepth":67.59784,"pitchRate":0.68856,"pitchDepth":0.40237}),
    characterEvent(7, "hold2", 0.0, {"gainRate":3.72767,"gainDepth":0.06064,"brightnessMotionRate":1.5532,"brightnessMotionDepth":84.89654,"pitchRate":0.69894,"pitchDepth":0.50534}),
    characterEvent(8, "hold2", 0.2, {"gainRate":3.78785,"gainDepth":0.07407,"brightnessMotionRate":1.57827,"brightnessMotionDepth":103.70405,"pitchRate":0.71022,"pitchDepth":0.61729}),
    characterEvent(9, "hold2", 0.4, {"gainRate":3.8525,"gainDepth":0.08851,"brightnessMotionRate":1.60521,"brightnessMotionDepth":123.9078,"pitchRate":0.72234,"pitchDepth":0.73755}),
    characterEvent(10, "hold2", 0.6, {"gainRate":3.92134,"gainDepth":0.10387,"brightnessMotionRate":1.63389,"brightnessMotionDepth":145.41722,"pitchRate":0.73525,"pitchDepth":0.86558}),
    characterEvent(11, "hold2", 0.8, {"gainRate":3.9941,"gainDepth":0.12011,"brightnessMotionRate":1.66421,"brightnessMotionDepth":168.15738,"pitchRate":0.74889,"pitchDepth":1.00094}),
    characterEvent(12, "hold2", 1.0, {"gainRate":4.07061,"gainDepth":0.13719,"brightnessMotionRate":1.69609,"brightnessMotionDepth":192.06495,"pitchRate":0.76324,"pitchDepth":1.14324}),
    characterEvent(13, "decay2", 0.0, {"gainRate":4.15067,"gainDepth":0.15506,"brightnessMotionRate":1.72945,"brightnessMotionDepth":217.08549,"pitchRate":0.77825,"pitchDepth":1.29218}),
    characterEvent(14, "decay2", 0.142857, {"gainRate":4.23415,"gainDepth":0.17369,"brightnessMotionRate":1.76423,"brightnessMotionDepth":243.17151,"pitchRate":0.7939,"pitchDepth":1.44745}),
    characterEvent(15, "decay2", 0.285714, {"gainRate":4.3209,"gainDepth":0.19306,"brightnessMotionRate":1.80037,"brightnessMotionDepth":270.28117,"pitchRate":0.81017,"pitchDepth":1.60882}),
    characterEvent(16, "decay2", 0.428571, {"gainRate":4.41081,"gainDepth":0.21313,"brightnessMotionRate":1.83784,"brightnessMotionDepth":298.37716,"pitchRate":0.82703,"pitchDepth":1.77605}),
    characterEvent(17, "decay2", 0.571429, {"gainRate":4.50376,"gainDepth":0.23388,"brightnessMotionRate":1.87657,"brightnessMotionDepth":327.426,"pitchRate":0.84446,"pitchDepth":1.94896}),
    characterEvent(18, "decay2", 0.714286, {"gainRate":4.59967,"gainDepth":0.25528,"brightnessMotionRate":1.91653,"brightnessMotionDepth":357.39742,"pitchRate":0.86244,"pitchDepth":2.12737}),
    characterEvent(19, "decay2", 0.857143, {"gainRate":4.69844,"gainDepth":0.27733,"brightnessMotionRate":1.95769,"brightnessMotionDepth":388.26383,"pitchRate":0.88096,"pitchDepth":2.31109}),
    characterEvent(20, "decay2", 1.0, {"gainRate":4.8,"gainDepth":0.3,"brightnessMotionRate":2.0,"brightnessMotionDepth":420.0,"pitchRate":0.9,"pitchDepth":2.5}),
  ], { wave: "sine" }),
  characterProfile("Fading Tremolo", [
    characterEvent(1, "attack", 0.0, {"gainRate":4.8,"gainDepth":0.3,"brightnessMotionRate":2.0,"brightnessMotionDepth":420.0,"pitchRate":0.9,"pitchDepth":2.5}),
    characterEvent(2, "attack", 0.25, {"gainRate":4.73492,"gainDepth":0.28547,"brightnessMotionRate":1.97288,"brightnessMotionDepth":399.66316,"pitchRate":0.8878,"pitchDepth":2.37895}),
    characterEvent(3, "attack", 0.5, {"gainRate":4.66984,"gainDepth":0.27095,"brightnessMotionRate":1.94577,"brightnessMotionDepth":379.32632,"pitchRate":0.8756,"pitchDepth":2.25789}),
    characterEvent(4, "attack", 0.75, {"gainRate":4.60477,"gainDepth":0.25642,"brightnessMotionRate":1.91865,"brightnessMotionDepth":358.98947,"pitchRate":0.86339,"pitchDepth":2.13684}),
    characterEvent(5, "attack", 1.0, {"gainRate":4.53969,"gainDepth":0.24189,"brightnessMotionRate":1.89154,"brightnessMotionDepth":338.65263,"pitchRate":0.85119,"pitchDepth":2.01579}),
    characterEvent(6, "hold1", 0.0, {"gainRate":4.47461,"gainDepth":0.22737,"brightnessMotionRate":1.86442,"brightnessMotionDepth":318.31579,"pitchRate":0.83899,"pitchDepth":1.89474}),
    characterEvent(7, "hold1", 0.25, {"gainRate":4.40953,"gainDepth":0.21284,"brightnessMotionRate":1.83731,"brightnessMotionDepth":297.97895,"pitchRate":0.82679,"pitchDepth":1.77368}),
    characterEvent(8, "hold1", 0.5, {"gainRate":4.34445,"gainDepth":0.19832,"brightnessMotionRate":1.81019,"brightnessMotionDepth":277.64211,"pitchRate":0.81459,"pitchDepth":1.65263}),
    characterEvent(9, "hold1", 0.75, {"gainRate":4.27938,"gainDepth":0.18379,"brightnessMotionRate":1.78307,"brightnessMotionDepth":257.30526,"pitchRate":0.80238,"pitchDepth":1.53158}),
    characterEvent(10, "hold1", 1.0, {"gainRate":4.2143,"gainDepth":0.16926,"brightnessMotionRate":1.75596,"brightnessMotionDepth":236.96842,"pitchRate":0.79018,"pitchDepth":1.41053}),
    characterEvent(11, "decay1", 0.0, {"gainRate":4.14922,"gainDepth":0.15474,"brightnessMotionRate":1.72884,"brightnessMotionDepth":216.63158,"pitchRate":0.77798,"pitchDepth":1.28947}),
    characterEvent(12, "decay1", 0.25, {"gainRate":4.08414,"gainDepth":0.14021,"brightnessMotionRate":1.70173,"brightnessMotionDepth":196.29474,"pitchRate":0.76578,"pitchDepth":1.16842}),
    characterEvent(13, "decay1", 0.5, {"gainRate":4.01907,"gainDepth":0.12568,"brightnessMotionRate":1.67461,"brightnessMotionDepth":175.95789,"pitchRate":0.75357,"pitchDepth":1.04737}),
    characterEvent(14, "decay1", 0.75, {"gainRate":3.95399,"gainDepth":0.11116,"brightnessMotionRate":1.64749,"brightnessMotionDepth":155.62105,"pitchRate":0.74137,"pitchDepth":0.92632}),
    characterEvent(15, "decay1", 1.0, {"gainRate":3.88891,"gainDepth":0.09663,"brightnessMotionRate":1.62038,"brightnessMotionDepth":135.28421,"pitchRate":0.72917,"pitchDepth":0.80526}),
    characterEvent(16, "hold2", 0.0, {"gainRate":3.82383,"gainDepth":0.08211,"brightnessMotionRate":1.59326,"brightnessMotionDepth":114.94737,"pitchRate":0.71697,"pitchDepth":0.68421}),
    characterEvent(17, "hold2", 0.5, {"gainRate":3.75875,"gainDepth":0.06758,"brightnessMotionRate":1.56615,"brightnessMotionDepth":94.61053,"pitchRate":0.70477,"pitchDepth":0.56316}),
    characterEvent(18, "hold2", 1.0, {"gainRate":3.69368,"gainDepth":0.05305,"brightnessMotionRate":1.53903,"brightnessMotionDepth":74.27368,"pitchRate":0.69256,"pitchDepth":0.44211}),
    characterEvent(19, "decay2", 0.0, {"gainRate":3.6286,"gainDepth":0.03853,"brightnessMotionRate":1.51192,"brightnessMotionDepth":53.93684,"pitchRate":0.68036,"pitchDepth":0.32105}),
    characterEvent(20, "decay2", 1.0, {"gainRate":3.56352,"gainDepth":0.024,"brightnessMotionRate":1.4848,"brightnessMotionDepth":33.6,"pitchRate":0.66816,"pitchDepth":0.2}),
  ], { wave: "sine" }),
  characterProfile("Bloom Tremolo", [
    characterEvent(1, "attack", 0.0, {"gainRate":3.56352,"gainDepth":0.024,"brightnessMotionRate":1.4848,"brightnessMotionDepth":33.6,"pitchRate":0.66816,"pitchDepth":0.2}),
    characterEvent(2, "attack", 1.0, {"gainRate":3.67175,"gainDepth":0.04816,"brightnessMotionRate":1.5299,"brightnessMotionDepth":67.42191,"pitchRate":0.68845,"pitchDepth":0.40132}),
    characterEvent(3, "hold1", 0.0, {"gainRate":3.83434,"gainDepth":0.08445,"brightnessMotionRate":1.59764,"brightnessMotionDepth":118.23252,"pitchRate":0.71894,"pitchDepth":0.70376}),
    characterEvent(4, "hold1", 0.333333, {"gainRate":4.01735,"gainDepth":0.1253,"brightnessMotionRate":1.6739,"brightnessMotionDepth":175.42138,"pitchRate":0.75325,"pitchDepth":1.04417}),
    characterEvent(5, "hold1", 0.666667, {"gainRate":4.20387,"gainDepth":0.16694,"brightnessMotionRate":1.75161,"brightnessMotionDepth":233.7094,"pitchRate":0.78823,"pitchDepth":1.39113}),
    characterEvent(6, "hold1", 1.0, {"gainRate":4.38058,"gainDepth":0.20638,"brightnessMotionRate":1.82524,"brightnessMotionDepth":288.9302,"pitchRate":0.82136,"pitchDepth":1.71982}),
    characterEvent(7, "decay1", 0.0, {"gainRate":4.53623,"gainDepth":0.24112,"brightnessMotionRate":1.8901,"brightnessMotionDepth":337.57166,"pitchRate":0.85054,"pitchDepth":2.00936}),
    characterEvent(8, "decay1", 0.2, {"gainRate":4.66152,"gainDepth":0.26909,"brightnessMotionRate":1.9423,"brightnessMotionDepth":376.72385,"pitchRate":0.87403,"pitchDepth":2.2424}),
    characterEvent(9, "decay1", 0.4, {"gainRate":4.7492,"gainDepth":0.28866,"brightnessMotionRate":1.97883,"brightnessMotionDepth":404.124,"pitchRate":0.89047,"pitchDepth":2.4055}),
    characterEvent(10, "decay1", 0.6, {"gainRate":4.7943,"gainDepth":0.29873,"brightnessMotionRate":1.99763,"brightnessMotionDepth":418.2194,"pitchRate":0.89893,"pitchDepth":2.4894}),
    characterEvent(11, "decay1", 0.8, {"gainRate":4.7943,"gainDepth":0.29873,"brightnessMotionRate":1.99763,"brightnessMotionDepth":418.2194,"pitchRate":0.89893,"pitchDepth":2.4894}),
    characterEvent(12, "decay1", 1.0, {"gainRate":4.7492,"gainDepth":0.28866,"brightnessMotionRate":1.97883,"brightnessMotionDepth":404.124,"pitchRate":0.89047,"pitchDepth":2.4055}),
    characterEvent(13, "hold2", 0.0, {"gainRate":4.66152,"gainDepth":0.26909,"brightnessMotionRate":1.9423,"brightnessMotionDepth":376.72385,"pitchRate":0.87403,"pitchDepth":2.2424}),
    characterEvent(14, "hold2", 0.2, {"gainRate":4.53623,"gainDepth":0.24112,"brightnessMotionRate":1.8901,"brightnessMotionDepth":337.57166,"pitchRate":0.85054,"pitchDepth":2.00936}),
    characterEvent(15, "hold2", 0.4, {"gainRate":4.38058,"gainDepth":0.20638,"brightnessMotionRate":1.82524,"brightnessMotionDepth":288.9302,"pitchRate":0.82136,"pitchDepth":1.71982}),
    characterEvent(16, "hold2", 0.6, {"gainRate":4.20387,"gainDepth":0.16694,"brightnessMotionRate":1.75161,"brightnessMotionDepth":233.7094,"pitchRate":0.78823,"pitchDepth":1.39113}),
    characterEvent(17, "hold2", 0.8, {"gainRate":4.01735,"gainDepth":0.1253,"brightnessMotionRate":1.6739,"brightnessMotionDepth":175.42138,"pitchRate":0.75325,"pitchDepth":1.04417}),
    characterEvent(18, "hold2", 1.0, {"gainRate":3.83434,"gainDepth":0.08445,"brightnessMotionRate":1.59764,"brightnessMotionDepth":118.23252,"pitchRate":0.71894,"pitchDepth":0.70376}),
    characterEvent(19, "decay2", 0.0, {"gainRate":3.67175,"gainDepth":0.04816,"brightnessMotionRate":1.5299,"brightnessMotionDepth":67.42191,"pitchRate":0.68845,"pitchDepth":0.40132}),
    characterEvent(20, "decay2", 1.0, {"gainRate":3.56352,"gainDepth":0.024,"brightnessMotionRate":1.4848,"brightnessMotionDepth":33.6,"pitchRate":0.66816,"pitchDepth":0.2}),
  ], { wave: "sine" }),
  characterProfile("Early Vibrato", [
    characterEvent(1, "attack", 0.0, {"pitchRate":5.5,"pitchDepth":27.0,"gainRate":2.5,"gainDepth":0.025,"brightnessMotionRate":1.5,"brightnessMotionDepth":260.0}),
    characterEvent(2, "attack", 0.166667, {"pitchRate":5.38773,"pitchDepth":25.03169,"gainRate":2.44897,"gainDepth":0.02318,"brightnessMotionRate":1.46938,"brightnessMotionDepth":241.04594}),
    characterEvent(3, "attack", 0.333333, {"pitchRate":5.27794,"pitchDepth":23.10666,"gainRate":2.39906,"gainDepth":0.0214,"brightnessMotionRate":1.43944,"brightnessMotionDepth":222.5086}),
    characterEvent(4, "attack", 0.5, {"pitchRate":5.17069,"pitchDepth":21.22642,"gainRate":2.35031,"gainDepth":0.01965,"brightnessMotionRate":1.41019,"brightnessMotionDepth":204.40254}),
    characterEvent(5, "attack", 0.666667, {"pitchRate":5.0661,"pitchDepth":19.39262,"gainRate":2.30277,"gainDepth":0.01796,"brightnessMotionRate":1.38166,"brightnessMotionDepth":186.74375}),
    characterEvent(6, "attack", 0.833333, {"pitchRate":4.96426,"pitchDepth":17.60711,"gainRate":2.25648,"gainDepth":0.0163,"brightnessMotionRate":1.35389,"brightnessMotionDepth":169.54991}),
    characterEvent(7, "attack", 1.0, {"pitchRate":4.86529,"pitchDepth":15.87192,"gainRate":2.21149,"gainDepth":0.0147,"brightnessMotionRate":1.3269,"brightnessMotionDepth":152.84069}),
    characterEvent(8, "hold1", 0.0, {"pitchRate":4.76932,"pitchDepth":14.18935,"gainRate":2.16787,"gainDepth":0.01314,"brightnessMotionRate":1.30072,"brightnessMotionDepth":136.63817}),
    characterEvent(9, "hold1", 0.2, {"pitchRate":4.6765,"pitchDepth":12.56199,"gainRate":2.12568,"gainDepth":0.01163,"brightnessMotionRate":1.27541,"brightnessMotionDepth":120.96732}),
    characterEvent(10, "hold1", 0.4, {"pitchRate":4.587,"pitchDepth":10.99281,"gainRate":2.085,"gainDepth":0.01018,"brightnessMotionRate":1.251,"brightnessMotionDepth":105.85669}),
    characterEvent(11, "hold1", 0.6, {"pitchRate":4.50101,"pitchDepth":9.48524,"gainRate":2.04591,"gainDepth":0.00878,"brightnessMotionRate":1.22755,"brightnessMotionDepth":91.33933}),
    characterEvent(12, "hold1", 0.8, {"pitchRate":4.41877,"pitchDepth":8.04331,"gainRate":2.00853,"gainDepth":0.00745,"brightnessMotionRate":1.20512,"brightnessMotionDepth":77.45408}),
    characterEvent(13, "hold1", 1.0, {"pitchRate":4.34054,"pitchDepth":6.67185,"gainRate":1.97297,"gainDepth":0.00618,"brightnessMotionRate":1.18378,"brightnessMotionDepth":64.2474}),
    characterEvent(14, "decay1", 0.0, {"pitchRate":4.26667,"pitchDepth":5.37676,"gainRate":1.9394,"gainDepth":0.00498,"brightnessMotionRate":1.16364,"brightnessMotionDepth":51.77619}),
    characterEvent(15, "decay1", 0.333333, {"pitchRate":4.19759,"pitchDepth":4.1655,"gainRate":1.90799,"gainDepth":0.00386,"brightnessMotionRate":1.1448,"brightnessMotionDepth":40.11218}),
    characterEvent(16, "decay1", 0.666667, {"pitchRate":4.13384,"pitchDepth":3.04784,"gainRate":1.87902,"gainDepth":0.00282,"brightnessMotionRate":1.12741,"brightnessMotionDepth":29.34961}),
    characterEvent(17, "decay1", 1.0, {"pitchRate":4.07621,"pitchDepth":2.03741,"gainRate":1.85282,"gainDepth":0.00189,"brightnessMotionRate":1.11169,"brightnessMotionDepth":19.61951}),
    characterEvent(18, "hold2", 0.0, {"pitchRate":4.02587,"pitchDepth":1.15492,"gainRate":1.82994,"gainDepth":0.00107,"brightnessMotionRate":1.09797,"brightnessMotionDepth":11.12142}),
    characterEvent(19, "hold2", 1.0, {"pitchRate":4.0062,"pitchDepth":0.81,"gainRate":1.821,"gainDepth":0.00075,"brightnessMotionRate":1.0926,"brightnessMotionDepth":7.8}),
    characterEvent(20, "decay2", 0.0, {"pitchRate":4.0062,"pitchDepth":0.81,"gainRate":1.821,"gainDepth":0.00075,"brightnessMotionRate":1.0926,"brightnessMotionDepth":7.8}),
  ], { wave: "sine" }),
  characterProfile("Middle Vibrato", [
    characterEvent(1, "attack", 0.0, {"pitchRate":4.0409,"pitchDepth":1.41832,"gainRate":1.83677,"gainDepth":0.00131,"brightnessMotionRate":1.10206,"brightnessMotionDepth":13.65785}),
    characterEvent(2, "attack", 1.0, {"pitchRate":4.04827,"pitchDepth":1.54757,"gainRate":1.84012,"gainDepth":0.00143,"brightnessMotionRate":1.10407,"brightnessMotionDepth":14.90251}),
    characterEvent(3, "hold1", 0.0, {"pitchRate":4.06635,"pitchDepth":1.86456,"gainRate":1.84834,"gainDepth":0.00173,"brightnessMotionRate":1.109,"brightnessMotionDepth":17.955}),
    characterEvent(4, "hold1", 0.5, {"pitchRate":4.10584,"pitchDepth":2.55689,"gainRate":1.86629,"gainDepth":0.00237,"brightnessMotionRate":1.11977,"brightnessMotionDepth":24.62191}),
    characterEvent(5, "hold1", 1.0, {"pitchRate":4.1824,"pitchDepth":3.89928,"gainRate":1.90109,"gainDepth":0.00361,"brightnessMotionRate":1.14066,"brightnessMotionDepth":37.54867}),
    characterEvent(6, "decay1", 0.0, {"pitchRate":4.31359,"pitchDepth":6.19937,"gainRate":1.96072,"gainDepth":0.00574,"brightnessMotionRate":1.17643,"brightnessMotionDepth":59.69765}),
    characterEvent(7, "decay1", 0.166667, {"pitchRate":4.51083,"pitchDepth":9.65748,"gainRate":2.05038,"gainDepth":0.00894,"brightnessMotionRate":1.23023,"brightnessMotionDepth":92.99796}),
    characterEvent(8, "decay1", 0.333333, {"pitchRate":4.76802,"pitchDepth":14.16652,"gainRate":2.16728,"gainDepth":0.01312,"brightnessMotionRate":1.30037,"brightnessMotionDepth":136.4183}),
    characterEvent(9, "decay1", 0.5, {"pitchRate":5.05265,"pitchDepth":19.15686,"gainRate":2.29666,"gainDepth":0.01774,"brightnessMotionRate":1.378,"brightnessMotionDepth":184.47347}),
    characterEvent(10, "decay1", 0.666667, {"pitchRate":5.3078,"pitchDepth":23.63032,"gainRate":2.41264,"gainDepth":0.02188,"brightnessMotionRate":1.44758,"brightnessMotionDepth":227.55127}),
    characterEvent(11, "decay1", 0.833333, {"pitchRate":5.46895,"pitchDepth":26.4557,"gainRate":2.48589,"gainDepth":0.0245,"brightnessMotionRate":1.49153,"brightnessMotionDepth":254.75863}),
    characterEvent(12, "decay1", 1.0, {"pitchRate":5.49011,"pitchDepth":26.82652,"gainRate":2.4955,"gainDepth":0.02484,"brightnessMotionRate":1.4973,"brightnessMotionDepth":258.32942}),
    characterEvent(13, "hold2", 0.0, {"pitchRate":5.36495,"pitchDepth":24.63222,"gainRate":2.43861,"gainDepth":0.02281,"brightnessMotionRate":1.46317,"brightnessMotionDepth":237.1992}),
    characterEvent(14, "hold2", 0.2, {"pitchRate":5.12991,"pitchDepth":20.51133,"gainRate":2.33178,"gainDepth":0.01899,"brightnessMotionRate":1.39907,"brightnessMotionDepth":197.5165}),
    characterEvent(15, "hold2", 0.4, {"pitchRate":4.84703,"pitchDepth":15.55181,"gainRate":2.20319,"gainDepth":0.0144,"brightnessMotionRate":1.32192,"brightnessMotionDepth":149.75812}),
    characterEvent(16, "hold2", 0.6, {"pitchRate":4.57767,"pitchDepth":10.82934,"gainRate":2.08076,"gainDepth":0.01003,"brightnessMotionRate":1.24846,"brightnessMotionDepth":104.28256}),
    characterEvent(17, "hold2", 0.8, {"pitchRate":4.362,"pitchDepth":7.04809,"gainRate":1.98273,"gainDepth":0.00653,"brightnessMotionRate":1.18964,"brightnessMotionDepth":67.87054}),
    characterEvent(18, "hold2", 1.0, {"pitchRate":4.21294,"pitchDepth":4.43459,"gainRate":1.91497,"gainDepth":0.00411,"brightnessMotionRate":1.14898,"brightnessMotionDepth":42.70349}),
    characterEvent(19, "decay2", 0.0, {"pitchRate":4.12277,"pitchDepth":2.85377,"gainRate":1.87399,"gainDepth":0.00264,"brightnessMotionRate":1.12439,"brightnessMotionDepth":27.48079}),
    characterEvent(20, "decay2", 1.0, {"pitchRate":4.07466,"pitchDepth":2.01021,"gainRate":1.85212,"gainDepth":0.00186,"brightnessMotionRate":1.11127,"brightnessMotionDepth":19.35761}),
  ], { wave: "sine" }),
  characterProfile("Late Vibrato", [
    characterEvent(1, "attack", 0.0, {"pitchRate":4.0062,"pitchDepth":0.81,"gainRate":1.821,"gainDepth":0.00075,"brightnessMotionRate":1.0926,"brightnessMotionDepth":7.8}),
    characterEvent(2, "hold1", 0.0, {"pitchRate":4.02424,"pitchDepth":1.12623,"gainRate":1.8292,"gainDepth":0.00104,"brightnessMotionRate":1.09752,"brightnessMotionDepth":10.84519}),
    characterEvent(3, "hold1", 1.0, {"pitchRate":4.05722,"pitchDepth":1.70444,"gainRate":1.84419,"gainDepth":0.00158,"brightnessMotionRate":1.10651,"brightnessMotionDepth":16.4131}),
    characterEvent(4, "decay1", 0.0, {"pitchRate":4.09992,"pitchDepth":2.45319,"gainRate":1.8636,"gainDepth":0.00227,"brightnessMotionRate":1.11816,"brightnessMotionDepth":23.62328}),
    characterEvent(5, "decay1", 0.5, {"pitchRate":4.1505,"pitchDepth":3.33985,"gainRate":1.88659,"gainDepth":0.00309,"brightnessMotionRate":1.13195,"brightnessMotionDepth":32.16154}),
    characterEvent(6, "decay1", 1.0, {"pitchRate":4.20786,"pitchDepth":4.34558,"gainRate":1.91266,"gainDepth":0.00402,"brightnessMotionRate":1.1476,"brightnessMotionDepth":41.84628}),
    characterEvent(7, "hold2", 0.0, {"pitchRate":4.27129,"pitchDepth":5.45763,"gainRate":1.94149,"gainDepth":0.00505,"brightnessMotionRate":1.1649,"brightnessMotionDepth":52.555}),
    characterEvent(8, "hold2", 0.2, {"pitchRate":4.34025,"pitchDepth":6.66669,"gainRate":1.97284,"gainDepth":0.00617,"brightnessMotionRate":1.1837,"brightnessMotionDepth":64.19775}),
    characterEvent(9, "hold2", 0.4, {"pitchRate":4.41433,"pitchDepth":7.9655,"gainRate":2.00651,"gainDepth":0.00738,"brightnessMotionRate":1.20391,"brightnessMotionDepth":76.70483}),
    characterEvent(10, "hold2", 0.6, {"pitchRate":4.4932,"pitchDepth":9.34825,"gainRate":2.04236,"gainDepth":0.00866,"brightnessMotionRate":1.22542,"brightnessMotionDepth":90.02018}),
    characterEvent(11, "hold2", 0.8, {"pitchRate":4.57658,"pitchDepth":10.81012,"gainRate":2.08026,"gainDepth":0.01001,"brightnessMotionRate":1.24816,"brightnessMotionDepth":104.09743}),
    characterEvent(12, "hold2", 1.0, {"pitchRate":4.66424,"pitchDepth":12.34703,"gainRate":2.12011,"gainDepth":0.01143,"brightnessMotionRate":1.27206,"brightnessMotionDepth":118.89735}),
    characterEvent(13, "decay2", 0.0, {"pitchRate":4.75598,"pitchDepth":13.9555,"gainRate":2.16181,"gainDepth":0.01292,"brightnessMotionRate":1.29709,"brightnessMotionDepth":134.38625}),
    characterEvent(14, "decay2", 0.142857, {"pitchRate":4.85163,"pitchDepth":15.63245,"gainRate":2.20529,"gainDepth":0.01447,"brightnessMotionRate":1.32317,"brightnessMotionDepth":150.53475}),
    characterEvent(15, "decay2", 0.285714, {"pitchRate":4.95103,"pitchDepth":17.37522,"gainRate":2.25047,"gainDepth":0.01609,"brightnessMotionRate":1.35028,"brightnessMotionDepth":167.31691}),
    characterEvent(16, "decay2", 0.428571, {"pitchRate":5.05405,"pitchDepth":19.18139,"gainRate":2.2973,"gainDepth":0.01776,"brightnessMotionRate":1.37838,"brightnessMotionDepth":184.70967}),
    characterEvent(17, "decay2", 0.571429, {"pitchRate":5.16056,"pitchDepth":21.04881,"gainRate":2.34571,"gainDepth":0.01949,"brightnessMotionRate":1.40743,"brightnessMotionDepth":202.69229}),
    characterEvent(18, "decay2", 0.714286, {"pitchRate":5.27046,"pitchDepth":22.97555,"gainRate":2.39566,"gainDepth":0.02127,"brightnessMotionRate":1.4374,"brightnessMotionDepth":221.24602}),
    characterEvent(19, "decay2", 0.857143, {"pitchRate":5.38363,"pitchDepth":24.95982,"gainRate":2.44711,"gainDepth":0.02311,"brightnessMotionRate":1.46826,"brightnessMotionDepth":240.3538}),
    characterEvent(20, "decay2", 1.0, {"pitchRate":5.5,"pitchDepth":27.0,"gainRate":2.5,"gainDepth":0.025,"brightnessMotionRate":1.5,"brightnessMotionDepth":260.0}),
  ], { wave: "sine" }),
  characterProfile("Fading Vibrato", [
    characterEvent(1, "attack", 0.0, {"pitchRate":5.5,"pitchDepth":27.0,"gainRate":2.5,"gainDepth":0.025,"brightnessMotionRate":1.5,"brightnessMotionDepth":260.0}),
    characterEvent(2, "attack", 0.25, {"pitchRate":5.42543,"pitchDepth":25.69263,"gainRate":2.46611,"gainDepth":0.02379,"brightnessMotionRate":1.47966,"brightnessMotionDepth":247.41053}),
    characterEvent(3, "attack", 0.5, {"pitchRate":5.35086,"pitchDepth":24.38526,"gainRate":2.43221,"gainDepth":0.02258,"brightnessMotionRate":1.45933,"brightnessMotionDepth":234.82105}),
    characterEvent(4, "attack", 0.75, {"pitchRate":5.27629,"pitchDepth":23.07789,"gainRate":2.39832,"gainDepth":0.02137,"brightnessMotionRate":1.43899,"brightnessMotionDepth":222.23158}),
    characterEvent(5, "attack", 1.0, {"pitchRate":5.20173,"pitchDepth":21.77053,"gainRate":2.36442,"gainDepth":0.02016,"brightnessMotionRate":1.41865,"brightnessMotionDepth":209.64211}),
    characterEvent(6, "hold1", 0.0, {"pitchRate":5.12716,"pitchDepth":20.46316,"gainRate":2.33053,"gainDepth":0.01895,"brightnessMotionRate":1.39832,"brightnessMotionDepth":197.05263}),
    characterEvent(7, "hold1", 0.25, {"pitchRate":5.05259,"pitchDepth":19.15579,"gainRate":2.29663,"gainDepth":0.01774,"brightnessMotionRate":1.37798,"brightnessMotionDepth":184.46316}),
    characterEvent(8, "hold1", 0.5, {"pitchRate":4.97802,"pitchDepth":17.84842,"gainRate":2.26274,"gainDepth":0.01653,"brightnessMotionRate":1.35764,"brightnessMotionDepth":171.87368}),
    characterEvent(9, "hold1", 0.75, {"pitchRate":4.90345,"pitchDepth":16.54105,"gainRate":2.22884,"gainDepth":0.01532,"brightnessMotionRate":1.33731,"brightnessMotionDepth":159.28421}),
    characterEvent(10, "hold1", 1.0, {"pitchRate":4.82888,"pitchDepth":15.23368,"gainRate":2.19495,"gainDepth":0.01411,"brightnessMotionRate":1.31697,"brightnessMotionDepth":146.69474}),
    characterEvent(11, "decay1", 0.0, {"pitchRate":4.75432,"pitchDepth":13.92632,"gainRate":2.16105,"gainDepth":0.01289,"brightnessMotionRate":1.29663,"brightnessMotionDepth":134.10526}),
    characterEvent(12, "decay1", 0.25, {"pitchRate":4.67975,"pitchDepth":12.61895,"gainRate":2.12716,"gainDepth":0.01168,"brightnessMotionRate":1.27629,"brightnessMotionDepth":121.51579}),
    characterEvent(13, "decay1", 0.5, {"pitchRate":4.60518,"pitchDepth":11.31158,"gainRate":2.09326,"gainDepth":0.01047,"brightnessMotionRate":1.25596,"brightnessMotionDepth":108.92632}),
    characterEvent(14, "decay1", 0.75, {"pitchRate":4.53061,"pitchDepth":10.00421,"gainRate":2.05937,"gainDepth":0.00926,"brightnessMotionRate":1.23562,"brightnessMotionDepth":96.33684}),
    characterEvent(15, "decay1", 1.0, {"pitchRate":4.45604,"pitchDepth":8.69684,"gainRate":2.02547,"gainDepth":0.00805,"brightnessMotionRate":1.21528,"brightnessMotionDepth":83.74737}),
    characterEvent(16, "hold2", 0.0, {"pitchRate":4.38147,"pitchDepth":7.38947,"gainRate":1.99158,"gainDepth":0.00684,"brightnessMotionRate":1.19495,"brightnessMotionDepth":71.15789}),
    characterEvent(17, "hold2", 0.5, {"pitchRate":4.30691,"pitchDepth":6.08211,"gainRate":1.95768,"gainDepth":0.00563,"brightnessMotionRate":1.17461,"brightnessMotionDepth":58.56842}),
    characterEvent(18, "hold2", 1.0, {"pitchRate":4.23234,"pitchDepth":4.77474,"gainRate":1.92379,"gainDepth":0.00442,"brightnessMotionRate":1.15427,"brightnessMotionDepth":45.97895}),
    characterEvent(19, "decay2", 0.0, {"pitchRate":4.15777,"pitchDepth":3.46737,"gainRate":1.88989,"gainDepth":0.00321,"brightnessMotionRate":1.13394,"brightnessMotionDepth":33.38947}),
    characterEvent(20, "decay2", 1.0, {"pitchRate":4.0832,"pitchDepth":2.16,"gainRate":1.856,"gainDepth":0.002,"brightnessMotionRate":1.1136,"brightnessMotionDepth":20.8}),
  ], { wave: "sine" }),
  characterProfile("Bloom Vibrato", [
    characterEvent(1, "attack", 0.0, {"pitchRate":4.0832,"pitchDepth":2.16,"gainRate":1.856,"gainDepth":0.002,"brightnessMotionRate":1.1136,"brightnessMotionDepth":20.8}),
    characterEvent(2, "attack", 1.0, {"pitchRate":4.20721,"pitchDepth":4.33427,"gainRate":1.91237,"gainDepth":0.00401,"brightnessMotionRate":1.14742,"brightnessMotionDepth":41.73737}),
    characterEvent(3, "hold1", 0.0, {"pitchRate":4.39352,"pitchDepth":7.60066,"gainRate":1.99705,"gainDepth":0.00704,"brightnessMotionRate":1.19823,"brightnessMotionDepth":73.19156}),
    characterEvent(4, "hold1", 0.333333, {"pitchRate":4.60321,"pitchDepth":11.27709,"gainRate":2.09237,"gainDepth":0.01044,"brightnessMotionRate":1.25542,"brightnessMotionDepth":108.59419}),
    characterEvent(5, "hold1", 0.666667, {"pitchRate":4.81693,"pitchDepth":15.02418,"gainRate":2.18952,"gainDepth":0.01391,"brightnessMotionRate":1.31371,"brightnessMotionDepth":144.67725}),
    characterEvent(6, "hold1", 1.0, {"pitchRate":5.01941,"pitchDepth":18.57408,"gainRate":2.28155,"gainDepth":0.0172,"brightnessMotionRate":1.36893,"brightnessMotionDepth":178.86156}),
    characterEvent(7, "decay1", 0.0, {"pitchRate":5.19776,"pitchDepth":21.70103,"gainRate":2.36262,"gainDepth":0.02009,"brightnessMotionRate":1.41757,"brightnessMotionDepth":208.97293}),
    characterEvent(8, "decay1", 0.2, {"pitchRate":5.34132,"pitchDepth":24.21796,"gainRate":2.42787,"gainDepth":0.02242,"brightnessMotionRate":1.45672,"brightnessMotionDepth":233.21}),
    characterEvent(9, "decay1", 0.4, {"pitchRate":5.44179,"pitchDepth":25.9794,"gainRate":2.47354,"gainDepth":0.02406,"brightnessMotionRate":1.48412,"brightnessMotionDepth":250.172}),
    characterEvent(10, "decay1", 0.6, {"pitchRate":5.49347,"pitchDepth":26.88553,"gainRate":2.49703,"gainDepth":0.02489,"brightnessMotionRate":1.49822,"brightnessMotionDepth":258.89772}),
    characterEvent(11, "decay1", 0.8, {"pitchRate":5.49347,"pitchDepth":26.88553,"gainRate":2.49703,"gainDepth":0.02489,"brightnessMotionRate":1.49822,"brightnessMotionDepth":258.89772}),
    characterEvent(12, "decay1", 1.0, {"pitchRate":5.44179,"pitchDepth":25.9794,"gainRate":2.47354,"gainDepth":0.02406,"brightnessMotionRate":1.48412,"brightnessMotionDepth":250.172}),
    characterEvent(13, "hold2", 0.0, {"pitchRate":5.34132,"pitchDepth":24.21796,"gainRate":2.42787,"gainDepth":0.02242,"brightnessMotionRate":1.45672,"brightnessMotionDepth":233.21}),
    characterEvent(14, "hold2", 0.2, {"pitchRate":5.19776,"pitchDepth":21.70103,"gainRate":2.36262,"gainDepth":0.02009,"brightnessMotionRate":1.41757,"brightnessMotionDepth":208.97293}),
    characterEvent(15, "hold2", 0.4, {"pitchRate":5.01941,"pitchDepth":18.57408,"gainRate":2.28155,"gainDepth":0.0172,"brightnessMotionRate":1.36893,"brightnessMotionDepth":178.86156}),
    characterEvent(16, "hold2", 0.6, {"pitchRate":4.81693,"pitchDepth":15.02418,"gainRate":2.18952,"gainDepth":0.01391,"brightnessMotionRate":1.31371,"brightnessMotionDepth":144.67725}),
    characterEvent(17, "hold2", 0.8, {"pitchRate":4.60321,"pitchDepth":11.27709,"gainRate":2.09237,"gainDepth":0.01044,"brightnessMotionRate":1.25542,"brightnessMotionDepth":108.59419}),
    characterEvent(18, "hold2", 1.0, {"pitchRate":4.39352,"pitchDepth":7.60066,"gainRate":1.99705,"gainDepth":0.00704,"brightnessMotionRate":1.19823,"brightnessMotionDepth":73.19156}),
    characterEvent(19, "decay2", 0.0, {"pitchRate":4.20721,"pitchDepth":4.33427,"gainRate":1.91237,"gainDepth":0.00401,"brightnessMotionRate":1.14742,"brightnessMotionDepth":41.73737}),
    characterEvent(20, "decay2", 1.0, {"pitchRate":4.0832,"pitchDepth":2.16,"gainRate":1.856,"gainDepth":0.002,"brightnessMotionRate":1.1136,"brightnessMotionDepth":20.8}),
  ], { wave: "sine" }),
  characterProfile("Slow Drift", [
    characterEvent(1, "attack", 0.0, {"pitchRate":0.17,"pitchDepth":15.85423,"gainRate":0.18,"gainDepth":0.035,"brightnessMotionRate":0.13,"brightnessMotionDepth":1000.0,"brightness":0.98}),
    characterEvent(2, "attack", 1.0, {"pitchRate":0.18607,"pitchDepth":15.97685,"gainRate":0.18,"gainDepth":0.035,"brightnessMotionRate":0.13,"brightnessMotionDepth":1000.0,"brightness":0.98982}),
    characterEvent(3, "hold1", 0.0, {"pitchRate":0.20127,"pitchDepth":15.99384,"gainRate":0.18,"gainDepth":0.035,"brightnessMotionRate":0.13,"brightnessMotionDepth":1000.0,"brightness":0.99904}),
    characterEvent(4, "hold1", 0.5, {"pitchRate":0.21481,"pitchDepth":15.90474,"gainRate":0.18,"gainDepth":0.035,"brightnessMotionRate":0.13,"brightnessMotionDepth":1000.0,"brightness":1.00709}),
    characterEvent(5, "hold1", 1.0, {"pitchRate":0.22596,"pitchDepth":15.71193,"gainRate":0.18,"gainDepth":0.035,"brightnessMotionRate":0.13,"brightnessMotionDepth":1000.0,"brightness":1.01349}),
    characterEvent(6, "decay1", 0.0, {"pitchRate":0.23412,"pitchDepth":15.42052,"gainRate":0.18,"gainDepth":0.035,"brightnessMotionRate":0.13,"brightnessMotionDepth":1000.0,"brightness":1.01783}),
    characterEvent(7, "decay1", 0.25, {"pitchRate":0.23885,"pitchDepth":15.03826,"gainRate":0.18,"gainDepth":0.035,"brightnessMotionRate":0.13,"brightnessMotionDepth":1000.0,"brightness":1.01986}),
    characterEvent(8, "decay1", 0.5, {"pitchRate":0.23991,"pitchDepth":14.5753,"gainRate":0.18,"gainDepth":0.035,"brightnessMotionRate":0.13,"brightnessMotionDepth":1000.0,"brightness":1.01945}),
    characterEvent(9, "decay1", 0.75, {"pitchRate":0.23724,"pitchDepth":14.04394,"gainRate":0.18,"gainDepth":0.035,"brightnessMotionRate":0.13,"brightnessMotionDepth":1000.0,"brightness":1.01663}),
    characterEvent(10, "decay1", 1.0, {"pitchRate":0.23098,"pitchDepth":13.45828,"gainRate":0.18,"gainDepth":0.035,"brightnessMotionRate":0.13,"brightnessMotionDepth":1000.0,"brightness":1.01157}),
    characterEvent(11, "hold2", 0.0, {"pitchRate":0.22146,"pitchDepth":12.83389,"gainRate":0.18,"gainDepth":0.035,"brightnessMotionRate":0.13,"brightnessMotionDepth":1000.0,"brightness":1.00457}),
    characterEvent(12, "hold2", 0.25, {"pitchRate":0.20919,"pitchDepth":12.18735,"gainRate":0.18,"gainDepth":0.035,"brightnessMotionRate":0.13,"brightnessMotionDepth":1000.0,"brightness":0.99607}),
    characterEvent(13, "hold2", 0.5, {"pitchRate":0.19483,"pitchDepth":11.53584,"gainRate":0.18,"gainDepth":0.035,"brightnessMotionRate":0.13,"brightnessMotionDepth":1000.0,"brightness":0.98658}),
    characterEvent(14, "hold2", 0.75, {"pitchRate":0.17915,"pitchDepth":10.89665,"gainRate":0.18,"gainDepth":0.035,"brightnessMotionRate":0.13,"brightnessMotionDepth":1000.0,"brightness":0.9767}),
    characterEvent(15, "hold2", 1.0, {"pitchRate":0.16298,"pitchDepth":10.28677,"gainRate":0.18,"gainDepth":0.035,"brightnessMotionRate":0.13,"brightnessMotionDepth":1000.0,"brightness":0.96701}),
    characterEvent(16, "decay2", 0.0, {"pitchRate":0.14718,"pitchDepth":9.7224,"gainRate":0.18,"gainDepth":0.035,"brightnessMotionRate":0.13,"brightnessMotionDepth":1000.0,"brightness":0.95812}),
    characterEvent(17, "decay2", 0.25, {"pitchRate":0.1326,"pitchDepth":9.21852,"gainRate":0.18,"gainDepth":0.035,"brightnessMotionRate":0.13,"brightnessMotionDepth":1000.0,"brightness":0.95057}),
    characterEvent(18, "decay2", 0.5, {"pitchRate":0.12002,"pitchDepth":8.78853,"gainRate":0.18,"gainDepth":0.035,"brightnessMotionRate":0.13,"brightnessMotionDepth":1000.0,"brightness":0.94482}),
    characterEvent(19, "decay2", 0.75, {"pitchRate":0.1101,"pitchDepth":8.44383,"gainRate":0.18,"gainDepth":0.035,"brightnessMotionRate":0.13,"brightnessMotionDepth":1000.0,"brightness":0.94122}),
    characterEvent(20, "decay2", 1.0, {"pitchRate":0.10339,"pitchDepth":8.19359,"gainRate":0.18,"gainDepth":0.035,"brightnessMotionRate":0.13,"brightnessMotionDepth":1000.0,"brightness":0.94}),
  ], { wave: "sine" }),
  characterProfile("Fading Drift", [
    characterEvent(1, "attack", 0.0, {"pitchRate":0.24,"pitchDepth":15.0,"gainRate":0.22,"gainDepth":0.045,"brightnessMotionRate":0.18,"brightnessMotionDepth":1200.0}),
    characterEvent(2, "attack", 0.25, {"pitchRate":0.23675,"pitchDepth":14.27368,"gainRate":0.21702,"gainDepth":0.04282,"brightnessMotionRate":0.17756,"brightnessMotionDepth":1141.89474}),
    characterEvent(3, "attack", 0.5, {"pitchRate":0.23349,"pitchDepth":13.54737,"gainRate":0.21403,"gainDepth":0.04064,"brightnessMotionRate":0.17512,"brightnessMotionDepth":1083.78947}),
    characterEvent(4, "attack", 0.75, {"pitchRate":0.23024,"pitchDepth":12.82105,"gainRate":0.21105,"gainDepth":0.03846,"brightnessMotionRate":0.17268,"brightnessMotionDepth":1025.68421}),
    characterEvent(5, "attack", 1.0, {"pitchRate":0.22698,"pitchDepth":12.09474,"gainRate":0.20807,"gainDepth":0.03628,"brightnessMotionRate":0.17024,"brightnessMotionDepth":967.57895}),
    characterEvent(6, "hold1", 0.0, {"pitchRate":0.22373,"pitchDepth":11.36842,"gainRate":0.20509,"gainDepth":0.03411,"brightnessMotionRate":0.1678,"brightnessMotionDepth":909.47368}),
    characterEvent(7, "hold1", 0.25, {"pitchRate":0.22048,"pitchDepth":10.64211,"gainRate":0.2021,"gainDepth":0.03193,"brightnessMotionRate":0.16536,"brightnessMotionDepth":851.36842}),
    characterEvent(8, "hold1", 0.5, {"pitchRate":0.21722,"pitchDepth":9.91579,"gainRate":0.19912,"gainDepth":0.02975,"brightnessMotionRate":0.16292,"brightnessMotionDepth":793.26316}),
    characterEvent(9, "hold1", 0.75, {"pitchRate":0.21397,"pitchDepth":9.18947,"gainRate":0.19614,"gainDepth":0.02757,"brightnessMotionRate":0.16048,"brightnessMotionDepth":735.15789}),
    characterEvent(10, "hold1", 1.0, {"pitchRate":0.21071,"pitchDepth":8.46316,"gainRate":0.19316,"gainDepth":0.02539,"brightnessMotionRate":0.15804,"brightnessMotionDepth":677.05263}),
    characterEvent(11, "decay1", 0.0, {"pitchRate":0.20746,"pitchDepth":7.73684,"gainRate":0.19017,"gainDepth":0.02321,"brightnessMotionRate":0.1556,"brightnessMotionDepth":618.94737}),
    characterEvent(12, "decay1", 0.25, {"pitchRate":0.20421,"pitchDepth":7.01053,"gainRate":0.18719,"gainDepth":0.02103,"brightnessMotionRate":0.15316,"brightnessMotionDepth":560.84211}),
    characterEvent(13, "decay1", 0.5, {"pitchRate":0.20095,"pitchDepth":6.28421,"gainRate":0.18421,"gainDepth":0.01885,"brightnessMotionRate":0.15071,"brightnessMotionDepth":502.73684}),
    characterEvent(14, "decay1", 0.75, {"pitchRate":0.1977,"pitchDepth":5.55789,"gainRate":0.18122,"gainDepth":0.01667,"brightnessMotionRate":0.14827,"brightnessMotionDepth":444.63158}),
    characterEvent(15, "decay1", 1.0, {"pitchRate":0.19445,"pitchDepth":4.83158,"gainRate":0.17824,"gainDepth":0.01449,"brightnessMotionRate":0.14583,"brightnessMotionDepth":386.52632}),
    characterEvent(16, "hold2", 0.0, {"pitchRate":0.19119,"pitchDepth":4.10526,"gainRate":0.17526,"gainDepth":0.01232,"brightnessMotionRate":0.14339,"brightnessMotionDepth":328.42105}),
    characterEvent(17, "hold2", 0.5, {"pitchRate":0.18794,"pitchDepth":3.37895,"gainRate":0.17228,"gainDepth":0.01014,"brightnessMotionRate":0.14095,"brightnessMotionDepth":270.31579}),
    characterEvent(18, "hold2", 1.0, {"pitchRate":0.18468,"pitchDepth":2.65263,"gainRate":0.16929,"gainDepth":0.00796,"brightnessMotionRate":0.13851,"brightnessMotionDepth":212.21053}),
    characterEvent(19, "decay2", 0.0, {"pitchRate":0.18143,"pitchDepth":1.92632,"gainRate":0.16631,"gainDepth":0.00578,"brightnessMotionRate":0.13607,"brightnessMotionDepth":154.10526}),
    characterEvent(20, "decay2", 1.0, {"pitchRate":0.17818,"pitchDepth":1.2,"gainRate":0.16333,"gainDepth":0.0036,"brightnessMotionRate":0.13363,"brightnessMotionDepth":96.0}),
  ], { wave: "sine" }),
  characterProfile("Bloom Drift", [
    characterEvent(1, "attack", 0.0, {"pitchRate":0.21101,"pitchDepth":2.16,"gainRate":0.18086,"gainDepth":0.0066,"brightnessMotionRate":0.15072,"brightnessMotionDepth":174.0}),
    characterEvent(2, "attack", 1.0, {"pitchRate":0.22049,"pitchDepth":4.33677,"gainRate":0.18899,"gainDepth":0.01325,"brightnessMotionRate":0.15749,"brightnessMotionDepth":349.35081}),
    characterEvent(3, "hold1", 0.0, {"pitchRate":0.23103,"pitchDepth":6.75605,"gainRate":0.19802,"gainDepth":0.02064,"brightnessMotionRate":0.16502,"brightnessMotionDepth":544.23751}),
    characterEvent(4, "hold1", 0.333333, {"pitchRate":0.24149,"pitchDepth":9.15955,"gainRate":0.207,"gainDepth":0.02799,"brightnessMotionRate":0.1725,"brightnessMotionDepth":737.85252}),
    characterEvent(5, "hold1", 0.666667, {"pitchRate":0.25137,"pitchDepth":11.42629,"gainRate":0.21546,"gainDepth":0.03491,"brightnessMotionRate":0.17955,"brightnessMotionDepth":920.45109}),
    characterEvent(6, "hold1", 1.0, {"pitchRate":0.26023,"pitchDepth":13.46164,"gainRate":0.22306,"gainDepth":0.04113,"brightnessMotionRate":0.18588,"brightnessMotionDepth":1084.41003}),
    characterEvent(7, "decay1", 0.0, {"pitchRate":0.26775,"pitchDepth":15.18711,"gainRate":0.2295,"gainDepth":0.04641,"brightnessMotionRate":0.19125,"brightnessMotionDepth":1223.40635}),
    characterEvent(8, "decay1", 0.2, {"pitchRate":0.27364,"pitchDepth":16.53878,"gainRate":0.23454,"gainDepth":0.05054,"brightnessMotionRate":0.19545,"brightnessMotionDepth":1332.29042}),
    characterEvent(9, "decay1", 0.4, {"pitchRate":0.27768,"pitchDepth":17.46765,"gainRate":0.23801,"gainDepth":0.05337,"brightnessMotionRate":0.19834,"brightnessMotionDepth":1407.11654}),
    characterEvent(10, "decay1", 0.6, {"pitchRate":0.27974,"pitchDepth":17.9405,"gainRate":0.23978,"gainDepth":0.05482,"brightnessMotionRate":0.19981,"brightnessMotionDepth":1445.20681}),
    characterEvent(11, "decay1", 0.8, {"pitchRate":0.27974,"pitchDepth":17.9405,"gainRate":0.23978,"gainDepth":0.05482,"brightnessMotionRate":0.19981,"brightnessMotionDepth":1445.20681}),
    characterEvent(12, "decay1", 1.0, {"pitchRate":0.27768,"pitchDepth":17.46765,"gainRate":0.23801,"gainDepth":0.05337,"brightnessMotionRate":0.19834,"brightnessMotionDepth":1407.11654}),
    characterEvent(13, "hold2", 0.0, {"pitchRate":0.27364,"pitchDepth":16.53878,"gainRate":0.23454,"gainDepth":0.05054,"brightnessMotionRate":0.19545,"brightnessMotionDepth":1332.29042}),
    characterEvent(14, "hold2", 0.2, {"pitchRate":0.26775,"pitchDepth":15.18711,"gainRate":0.2295,"gainDepth":0.04641,"brightnessMotionRate":0.19125,"brightnessMotionDepth":1223.40635}),
    characterEvent(15, "hold2", 0.4, {"pitchRate":0.26023,"pitchDepth":13.46164,"gainRate":0.22306,"gainDepth":0.04113,"brightnessMotionRate":0.18588,"brightnessMotionDepth":1084.41003}),
    characterEvent(16, "hold2", 0.6, {"pitchRate":0.25137,"pitchDepth":11.42629,"gainRate":0.21546,"gainDepth":0.03491,"brightnessMotionRate":0.17955,"brightnessMotionDepth":920.45109}),
    characterEvent(17, "hold2", 0.8, {"pitchRate":0.24149,"pitchDepth":9.15955,"gainRate":0.207,"gainDepth":0.02799,"brightnessMotionRate":0.1725,"brightnessMotionDepth":737.85252}),
    characterEvent(18, "hold2", 1.0, {"pitchRate":0.23103,"pitchDepth":6.75605,"gainRate":0.19802,"gainDepth":0.02064,"brightnessMotionRate":0.16502,"brightnessMotionDepth":544.23751}),
    characterEvent(19, "decay2", 0.0, {"pitchRate":0.22049,"pitchDepth":4.33677,"gainRate":0.18899,"gainDepth":0.01325,"brightnessMotionRate":0.15749,"brightnessMotionDepth":349.35081}),
    characterEvent(20, "decay2", 1.0, {"pitchRate":0.21101,"pitchDepth":2.16,"gainRate":0.18086,"gainDepth":0.0066,"brightnessMotionRate":0.15072,"brightnessMotionDepth":174.0}),
  ], { wave: "sine" }),
];
function timelineFor(envParams) {
  const mult = envParams.timeMultiplier;
  const durations = {
    attack: clamp(envParams.attack, 0, 60) * mult,
    hold1: clamp(envParams.hold1, 0, 60) * mult,
    decay1: clamp(envParams.decay1, 0, 60) * mult,
    hold2: clamp(envParams.hold2, 0, 60) * mult,
    decay2: clamp(envParams.decay2, 0, 60) * mult,
  };

  const points = { start: 0 };
  points.attackEnd = durations.attack;
  points.hold1End = points.attackEnd + durations.hold1;
  points.decay1End = points.hold1End + durations.decay1;
  points.hold2End = points.decay1End + durations.hold2;
  points.end = points.hold2End + durations.decay2;
  return { durations, points, total: points.end };
}

function sampleCurve(duration, evaluator, minimumSamples = 256) {
  const count = Math.max(minimumSamples, Math.min(4096, Math.ceil(duration * 480)));
  const curve = new Float32Array(count);
  for (let index = 0; index < count; index++) {
    const normalized = index / Math.max(1, count - 1);
    curve[index] = finite(evaluator(normalized, normalized * duration));
  }
  return curve;
}

function scheduleCurve(param, startTime, duration, curve) {
  param.cancelScheduledValues(startTime);
  if (duration <= 0.0001) {
    param.setValueAtTime(curve[curve.length - 1], startTime);
    return;
  }
  param.setValueCurveAtTime(curve, startTime, duration);
}

function interpolatePoints(points, normalized) {
  if (!points || !points.length) return 0;
  const x = clamp(normalized, 0, 1);
  if (x <= points[0][0]) return points[0][1];
  for (let index = 1; index < points.length; index++) {
    const left = points[index - 1];
    const right = points[index];
    if (x <= right[0]) {
      const span = Math.max(0.000001, right[0] - left[0]);
      return interpolate(left[1], right[1], smoothstep((x - left[0]) / span));
    }
  }
  return points[points.length - 1][1];
}



// ============================================================
// 20-EVENT PHASE-AWARE PERSONALITY ENGINE
// ============================================================
// Instrument Behaviors and Characters use the same event engine. A personality
// owns a flat list of exactly twenty behavioral events. Every event independently
// declares its AHDHD phase and its normalized position inside that phase.
// No phase receives a reserved number of events: all twenty may legally live in
// Attack, Hold 1, Decay 1, Hold 2, or Decay 2.
const MICRO_POINT_COUNT = 20;
const MICRO_PHASES = ["attack", "hold1", "decay1", "hold2", "decay2"];
const MICRO_PHASE_INDEX = Object.freeze(
  MICRO_PHASES.reduce((map, phase, index) => ({ ...map, [phase]: index }), {})
);
function requirePhaseName(phase) {
  if (!Object.prototype.hasOwnProperty.call(MICRO_PHASE_INDEX, phase)) {
    throw new Error(`Invalid personality phase: ${phase}`);
  }
  return phase;
}

function compileMicroProfile(profile, kind = profile?.kind) {
  if (!profile || !Array.isArray(profile.events) || profile.events.length !== MICRO_POINT_COUNT) {
    throw new Error(`Invalid personality profile: ${profile?.name || "Unnamed"}`);
  }
  const expectedKind = kind === "character" ? "character" : "instrument";
  if (profile.kind && profile.kind !== expectedKind) {
    throw new Error(`${profile.name} is not a ${expectedKind} profile`);
  }
  return {
    version: 3,
    pointCount: MICRO_POINT_COUNT,
    phases: MICRO_PHASES.slice(),
    events: profile.events,
  };
}

function phaseStartAndDuration(timeline, phase) {
  switch (requirePhaseName(phase)) {
    case "attack": return { start: 0, duration: timeline.durations.attack };
    case "hold1": return { start: timeline.points.attackEnd, duration: timeline.durations.hold1 };
    case "decay1": return { start: timeline.points.hold1End, duration: timeline.durations.decay1 };
    case "hold2": return { start: timeline.points.decay1End, duration: timeline.durations.hold2 };
    case "decay2": return { start: timeline.points.hold2End, duration: timeline.durations.decay2 };
    default: return { start: 0, duration: timeline.total };
  }
}

const resolvedEventCache = new WeakMap();

function resolvedMicroEvents(profile, kind, timeline) {
  if (!profile || !timeline) return [];
  let timelineCache = resolvedEventCache.get(timeline);
  if (!timelineCache) {
    timelineCache = new WeakMap();
    resolvedEventCache.set(timeline, timelineCache);
  }
  const cached = timelineCache.get(profile);
  if (cached) return cached;
  const micro = compileMicroProfile(profile, kind);
  if (!micro?.events?.length) return [];
  const sorted = micro.events.map((event, originalIndex) => {
    const phase = phaseStartAndDuration(timeline, event.phase);
    return {
      ...event,
      originalIndex,
      absoluteTime: phase.start + phase.duration * clamp(event.phasePosition, 0, 1),
    };
  }).sort((left, right) => {
    if (left.absoluteTime !== right.absoluteTime) return left.absoluteTime - right.absoluteTime;
    const phaseDifference = MICRO_PHASE_INDEX[left.phase] - MICRO_PHASE_INDEX[right.phase];
    return phaseDifference || left.phasePosition - right.phasePosition || left.originalIndex - right.originalIndex;
  });

  // Collapse anchors that resolve to the same instant (most commonly when an
  // AHDHD stage has zero duration). The later authored event wins, preventing
  // a one-sample intermediate value at a stage boundary.
  const resolved = [];
  const epsilon = 0.000001;
  for (const event of sorted) {
    const previous = resolved[resolved.length - 1];
    if (previous && Math.abs(event.absoluteTime - previous.absoluteTime) <= epsilon) {
      resolved[resolved.length - 1] = event;
    } else {
      resolved.push(event);
    }
  }
  timelineCache.set(profile, resolved);
  return resolved;
}

function microValue(profile, kind, key, timeline, time, fallback) {
  const events = resolvedMicroEvents(profile, kind, timeline);
  if (!events.length) return fallback;
  const firstValue = finite(events[0][key], fallback);
  if (time <= events[0].absoluteTime) return firstValue;

  for (let index = 1; index < events.length; index++) {
    const left = events[index - 1];
    const right = events[index];
    if (time <= right.absoluteTime) {
      const leftValue = finite(left[key], fallback);
      const rightValue = finite(right[key], fallback);
      const span = right.absoluteTime - left.absoluteTime;
      // Multiple events may intentionally occupy one instant (including a
      // zero-length phase). The later event wins without creating NaN values.
      if (span <= 0.000001) return rightValue;
      return interpolate(leftValue, rightValue, smoothstep((time - left.absoluteTime) / span));
    }
  }
  return finite(events[events.length - 1][key], fallback);
}

function modulationWindow(normalized) {
  const fade = 0.06;
  const fadeIn = smoothstep(normalized / fade);
  const fadeOut = smoothstep((1 - normalized) / fade);
  return Math.min(fadeIn, fadeOut);
}

function lfoCurves(config, duration, scale, options) {
  const timeline = options.timeline;
  const profile = options.profile;
  const kind = options.kind;
  const rateKey = options.rateKey;
  const depthKey = options.depthKey;
  const baseDepth = finite(config.depth) * scale;

  const depthCurve = sampleCurve(duration, (normalized, time) => {
    const microDepth = timeline && profile && depthKey
      ? microValue(profile, kind, depthKey, timeline, time, baseDepth)
      : baseDepth;
    return microDepth * modulationWindow(normalized);
  });

  // A neutral depth curve cannot affect the target. Avoid constructing and
  // scheduling an oscillator, gain node, and random-rate curve for it.
  const hasAudibleDepth = depthCurve.some(value => Math.abs(value) > 0.000001);
  if (!hasAudibleDepth) return null;

  const baseRate = clamp(config.rate, 0.01, 30);
  const randomAmount = clamp(config.randomRate, 0, 0.85);
  const randomSegment = clamp(config.randomSegment || 1, 0.20, 4.0);
  const randomPointCount = Math.max(3, Math.ceil(duration / randomSegment) + 2);
  const randomPoints = [];
  for (let i = 0; i < randomPointCount; i++) {
    const normalized = i / (randomPointCount - 1);
    const variation = randomAmount > 0 ? 1 + ((Math.random() * 2 - 1) * randomAmount) : 1;
    randomPoints.push([normalized, variation]);
  }

  const rateCurve = sampleCurve(duration, (normalized, time) => {
    const microRate = timeline && profile && rateKey
      ? microValue(profile, kind, rateKey, timeline, time, baseRate)
      : baseRate;
    return clamp(microRate * interpolatePoints(randomPoints, normalized), 0.01, 30);
  });

  return { rateCurve, depthCurve, wave: config.wave || "sine" };
}

function createContinuousLFO(ctx, targetParam, config, startTime, duration, scale = 1, options = {}) {
  if (!targetParam || !config || duration <= 0) return null;

  const curves = lfoCurves(config, duration, scale, options);
  if (!curves) return null;
  const { rateCurve, depthCurve } = curves;
  const oscillator = ctx.createOscillator();
  const depth = ctx.createGain();
  oscillator.type = config.wave || "sine";

  scheduleCurve(oscillator.frequency, startTime, duration, rateCurve);
  scheduleCurve(depth.gain, startTime, duration, depthCurve);
  oscillator.connect(depth);
  depth.connect(targetParam);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.01);
  return oscillator;
}

function profileAuthorsField(profile, key) {
  return Array.isArray(profile?.events) && profile.events.some(event =>
    Object.prototype.hasOwnProperty.call(event, key)
  );
}

function applyCompanionBehavior(companions, behavior, startTime, duration, timeline) {
  if (!Array.isArray(companions) || !companions.length || !behavior || duration <= 0) return;

  // Build 86 adds literal H1/H2 gain lanes. Existing factory behaviors still use
  // the older lower/equal/higher musical-classification curves, so they retain
  // their exact sound until each preset is deliberately re-authored.
  const usesH1Gain = profileAuthorsField(behavior, "h1Gain");
  const usesH2Gain = profileAuthorsField(behavior, "h2Gain");

  companions.forEach((companion) => {
    if (!companion?.gain) return;
    const laneGainKey = companion.laneIndex === 2 ? "h2Gain" : "h1Gain";
    const usesLaneGain = companion.laneIndex === 2 ? usesH2Gain : usesH1Gain;

    let gainKey = laneGainKey;
    if (!usesLaneGain) {
      const className = companion.classification === "lower"
        ? "lower"
        : companion.classification === "higher"
          ? "higher"
          : "equal";
      gainKey = className === "lower"
        ? "companionLower"
        : className === "higher"
          ? "companionHigher"
          : "companionEqual";
    }

    const baseGain = Math.max(0, finite(companion.baseGain));
    const curve = sampleCurve(duration, (_normalized, time) =>
      Math.max(0, baseGain * microValue(behavior, "instrument", gainKey, timeline, time, 1))
    );
    scheduleCurve(companion.gain, startTime, duration, curve);

    if (companion.detune) {
      const exciteKey = companion.laneIndex === 2 ? "h2ExciteCents" : "h1ExciteCents";
      const exciteCurve = sampleCurve(duration, (_normalized, time) =>
        microValue(behavior, "instrument", exciteKey, timeline, time, 0)
      );
      scheduleCurve(companion.detune, startTime, duration, exciteCurve);
    }
  });
}


function gainAutomation(noteLength, timeline, behavior, character) {
  const combinedCurve = sampleCurve(noteLength, (normalized) => {
    const time = normalized * noteLength;
    const behaviorGain = Math.max(0.02, microValue(behavior, "instrument", "volume", timeline, time, 1));
    const characterGain = Math.max(0.02, microValue(character, "character", "volume", timeline, time, 1));
    return behaviorGain * characterGain;
  });
  const motion = [
    [{ rate: 0.01, depth: 0 }, {
      timeline, profile: behavior, kind: "instrument", rateKey: "motionRate", depthKey: "motionDepth"
    }],
    [{ ...(character.gain || {}), wave: character.wave }, {
      timeline, profile: character, kind: "character", rateKey: "gainRate", depthKey: "gainDepth"
    }]
  ];
  return { combinedCurve, motion };
}

// Evaluate only gain automation. Pitch and filter motion never draw a line.
// Integrate the scheduled LFO rates without creating any Web Audio nodes.
function previewFmAmplitude(patch) {
  if (!patch.curve || (!patch.behavior && !patch.character)) return;
  const { combinedCurve, motion } = gainAutomation(patch.length, timelineFor(patch),
    INSTRUMENT_BEHAVIORS[patch.behavior] || INSTRUMENT_BEHAVIORS[0],
    CHARACTER_PRESETS[patch.character] || CHARACTER_PRESETS[0]);
  const step = patch.length / (combinedCurve.length - 1);
  for (const [config, options] of motion) {
    const curves = lfoCurves(config, patch.length, 1, options);
    if (!curves) continue;
    const { rateCurve, depthCurve, wave } = curves;
    let phase = 0;
    for (let i = 1; i < combinedCurve.length; i++) {
      phase += Math.PI * step * (rateCurve[i-1] + rateCurve[i]);
      const sine = Math.sin(phase);
      combinedCurve[i] += depthCurve[i] * (wave === "triangle" ? 2 * Math.asin(sine) / Math.PI : sine);
    }
  }
  let difference = 0;
  for (let i = 0; i < combinedCurve.length; i++) {
    const x = i * (patch.curve.length - 1) / (combinedCurve.length - 1);
    const j = Math.floor(x);
    const base = interpolate(patch.curve[j], patch.curve[j+1] ?? 0, x-j);
    const value = Math.abs(base * combinedCurve[i]);
    difference = Math.max(difference, Math.abs(value - base));
    combinedCurve[i] = value;
  }
  return difference > .0001 ? combinedCurve : undefined;
}

function applyFmPersonality(ctx, envelope, patch, modulationTargets) {
  if (!patch.behavior && !patch.character) return envelope;
  const timeline = timelineFor(patch);
  const noteLength = patch.length;
  const startTime = 0;
  const behavior = INSTRUMENT_BEHAVIORS[patch.behavior] || INSTRUMENT_BEHAVIORS[0];
  const character = CHARACTER_PRESETS[patch.character] || CHARACTER_PRESETS[0];
  let output = envelope;

  // Volume micro-envelopes are always compiled. Neutral profiles resolve to 1.0.
  const modifier = ctx.createGain();
  const { combinedCurve, motion } = gainAutomation(noteLength, timeline, behavior, character);
  scheduleCurve(modifier.gain, startTime, noteLength, combinedCurve);
  envelope.connect(modifier);
  output = modifier;
  for (const [config, options] of motion) {
    createContinuousLFO(ctx, modifier.gain, config, startTime, noteLength, 1, options);
  }

  // Instrument brightness and character tone are combined continuously.
  // Neutral values leave the filter effectively open.
  {
    const brightnessFilter = ctx.createBiquadFilter();
    brightnessFilter.type = "lowpass";
    brightnessFilter.Q.setValueAtTime(0.55, startTime);
    const nyquistSafe = Math.max(1000, ctx.sampleRate * 0.46);
    const brightnessCurve = sampleCurve(noteLength, (_normalized, time) => {
      let hz = microValue(behavior, "instrument", "brightness", timeline, time, nyquistSafe);
      hz = Math.min(hz, microValue(character, "character", "brightnessHz", timeline, time, nyquistSafe));
      hz *= microValue(character, "character", "brightness", timeline, time, 1);
      return clamp(hz, 180, nyquistSafe);
    });
    scheduleCurve(brightnessFilter.frequency, startTime, noteLength, brightnessCurve);
    createContinuousLFO(ctx, brightnessFilter.detune, character.brightnessMotion, startTime, noteLength, 1, {
      timeline, profile: character, kind: "character", rateKey: "brightnessMotionRate", depthKey: "brightnessMotionDepth"
    });
    output.connect(brightnessFilter);
    output = brightnessFilter;
  }

  if (modulationTargets.detune) {
    const pitchCurve = sampleCurve(noteLength, (_normalized, time) =>
      microValue(behavior, "instrument", "pitch", timeline, time, 0)
    );
    scheduleCurve(modulationTargets.detune, startTime, noteLength, pitchCurve);
  }
  createContinuousLFO(ctx, modulationTargets.detune, { ...(character.pitch || {}), wave: character.wave }, startTime, noteLength, 1, {
    timeline, profile: character, kind: "character", rateKey: "pitchRate", depthKey: "pitchDepth"
  });

  // Character is modulation/tone only; added dirt and noise belong to Noise Source.
  // Character and instrument behavior intentionally never touch FM amount.
  applyCompanionBehavior(modulationTargets.companions, behavior, startTime, noteLength, timeline);

  return output;
}
return { applyFmPersonality, previewFmAmplitude };
})();
