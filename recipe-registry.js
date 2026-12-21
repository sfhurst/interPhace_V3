// Classic scripts share this registry so index.html can also open from disk.
const DISPLAY_RECIPES = Object.create(null);
const SYNTH_ACCENT_COLOR = "color-sp-accent";

function formatArpStep(value) {
  const position = Math.floor(value / 5);
  if (position < 1 || position > 21) return "";
  return `${(position - 1) % 7 + 1}${position < 8 ? "↓" : position > 14 ? "↑" : ""}`;
}

function workingPageButtons(buttons, location) {
  return buttons.map((button) => button.target === location
    ? { ...button, active: true, press: { onHold: (page) => resetPageSliders(page) } }
    : button);
}

function generatePress(enginePages) {
  function generate(activePage, locations) {
    for (const location of locations) randomizeSliders(DISPLAY_RECIPES[location]);
    renderSliderChanges(activePage);
  }

  return {
    onClick: (page) => generate(page, [page.location]),
    onHold: (page) => generate(page, enginePages())
  };
}

const IP_INTERNAL_BOTTOM = Object.freeze([
  { icon: "sequencer", color: "color-ip-white" },
  { icon: "mixer", target: "iP-b2-p1", color: "color-ip-white" },
  { icon: "sequencer", color: "color-ip-white" },
  { icon: "export", target: "iP-b4-p1", color: "color-ip-white" },
  { text: "Help", target: "iP-b5-p1", color: "color-ip-white" },
  { icon: "phace", target: "iP-b6-p1", press: { onHold: (page) => resetProject(page) }, color: "color-ip-white" }
]);
let ipSequencePage = 1;
const IP_SEQUENCE_PAGE_COUNT = 4;

function ipWorkingButtons(bank, onHold) {
  const page = ipSequencePage;
  const next = page % IP_SEQUENCE_PAGE_COUNT + 1;
  return IP_INTERNAL_BOTTOM.map((button, index) => {
    const active = index + 1 === bank;
    const config = { ...button, active, ...(active && onHold && { press: { onHold } }) };
    if (index === 0) return { ...config, pageNumber: page, target: `iP-b1-p${active ? next : page}` };
    if (index === 2) return {
      ...config, pageNumber: page, label: "Fades",
      target: `iP-b3-p${active ? next : page}f`
    };
    return config;
  });
}

const DRONE_INTERNAL_BOTTOM = Object.freeze([
  { icon: "noise-controls", label: "voice", target: "dnP-b1-p1", color: "color-dnp-mint" },
  { icon: "noise-controls", label: "tone", target: "dnP-b2-p1", color: "color-dnp-mint" },
  { icon: "noise-controls", label: "movement", target: "dnP-b3-p1", color: "color-dnp-mint" },
  { icon: "noise-controls", label: "space", target: "dnP-b4-p1", color: "color-dnp-mint" },
  { icon: "random", label: "Randomize", press: generatePress(() => DRONE_INTERNAL_BOTTOM.slice(0, 4).map((button) => button.target)), color: "color-dnp-mint" },
  { icon: "phace", label: "dronePhace settings", target: "dnP-b6-p1", press: { onHold: (page) => resetPhace(page) }, color: "color-dnp-mint" }
]);
const NOISE_INTERNAL_BOTTOM = Object.freeze([
  { icon: "noise-controls", label: "noise", target: "nP-b1-p1", color: "color-np-purple" },
  { icon: "noise-controls", label: "artifact", target: "nP-b2-p1", color: "color-np-purple" },
  { icon: "noise-controls", label: "movement", target: "nP-b3-p1", color: "color-np-purple" },
  { icon: "noise-controls", label: "space", target: "nP-b4-p1", color: "color-np-purple" },
  { icon: "random", label: "Randomize", press: generatePress(() => NOISE_INTERNAL_BOTTOM.slice(0, 4).map((button) => button.target)), color: "color-np-purple" },
  { icon: "phace", label: "noisePhace settings", target: "nP-b6-p1", press: { onHold: (page) => resetPhace(page) }, color: "color-np-purple" }
]);
const PHACE_SELECTOR_BOTTOM = Object.freeze([
  { text: "iP", workingPhace: "iP", color: "color-ip-white" }, { text: "sP", workingPhace: "sP", color: SYNTH_ACCENT_COLOR },
  { text: "aP", workingPhace: "aP", color: "color-ap-orange" }, { text: "dP", workingPhace: "dP", color: "color-dp-kick-red" },
  { text: "nP", workingPhace: "nP", color: "color-np-purple" }, { text: "dnP", workingPhace: "dnP", color: "color-dnp-mint" }
].map((button) => ({
  ...button,
  press: { onHold: () => resetPhaceSettings(button.workingPhace) }
})));

const ALL_ROW_LABEL_ENTRIES = Object.freeze(Array.from({ length: 16 }, (_, index) => Object.freeze({ slot: index + 1, text: String(index + 1) })));

const BED_EXPORT_SECONDS = Object.freeze([15, 30, 60, 120, 180, 300]);

function pitchedOctaveSlider(color) {
  return {slot: 2, key: "synth.settings.octave", label: "OCTAVE", color,
    min: 1, max: 7, step: 1, value: 4};
}

function bedExportLengthSlider(key, color) {
  return {
    slot: 1, key, label: "EXPORT LENGTH", color,
    value: BED_EXPORT_SECONDS.indexOf(60), min: 0, max: BED_EXPORT_SECONDS.length - 1, step: 1,
    displayValues: BED_EXPORT_SECONDS.map((seconds) => `${seconds} s`)
  };
}

const SLIDER_EMPTY_READOUT = "—";

function formatBars(value) {
  return `${value} ${value === 1 ? "bar" : "bars"}`;
}

function opposedOrbitToggle(slot, color) {
  return { slot, key: "droneNoiseOpposedOrbit", label: "DRONE / NOISE OPPOSED ORBIT", value: true, color,
    onChange: (linked, page) => playback.opposedOrbitChanged(linked, page.location) };
}

function ipSequenceStateKey(location, slot, arp = parameterState.arpPlayback === true) {
  const synthLane = (slot - 1) % 8 === 0 && !arp;
  return `${location}:${slot}${synthLane ? ":synth" : ""}`;
}

const PROJECT_SCALES = [
  { name: "Major", steps: [0, 2, 4, 5, 7, 9, 11] },
  { name: "Minor", steps: [0, 2, 3, 5, 7, 8, 10] },
  { name: "Dorian", steps: [0, 2, 3, 5, 7, 9, 10] },
  { name: "Major Pentatonic", steps: [0, 2, 4, 7, 9] },
  { name: "Minor Pentatonic", steps: [0, 3, 5, 7, 10] },
  { name: "Hirajoshi", steps: [0, 2, 3, 7, 8] }
];

function projectScaleSteps(index) {
  return (PROJECT_SCALES[index] ?? PROJECT_SCALES[0]).steps;
}
