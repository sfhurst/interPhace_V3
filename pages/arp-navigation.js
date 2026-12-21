const ARP_COLOR = "color-ap-orange";
const ARP_VARIATION_CHANNELS = { p: "performance", c: "chance", v: "volume", g: "gate" };
const ARP_VARIATIONS = Object.keys(ARP_VARIATION_CHANNELS);
const ARP_ROOT_DEGREE = 40;
const ARP_STYLES = {
  get ideas(){return ideaMoods},
  producer: ["postal", "bears"],
  arp: ["sparse", "repeat", "motif", "phrase", "shuffle"]
};

const ARP_PATTERN_PRESETS = Object.freeze([
  { name: "Off", phrase: Array(16).fill(null) },

  { name: "Up", phrase: ["1","2","3","4","5","6","7","1↑","1","2","3","4","5","6","7","1↑"] },
  { name: "Down", phrase: ["1↑","7","6","5","4","3","2","1","1↑","7","6","5","4","3","2","1"] },
  { name: "Up Down", phrase: ["1","2","3","4","5","6","7","1↑","7","6","5","4","3","2","1","2"] },
  { name: "Down Up", phrase: ["1↑","7","6","5","4","3","2","1","2","3","4","5","6","7","1↑","7"] },

  { name: "Triad Up", phrase: ["1","3","5","1↑","3","5","1↑","3↑","1","3","5","1↑","3","5","1↑","3↑"] },
  { name: "Triad Down", phrase: ["1↑","5","3","1","5","3","1","5↓","1↑","5","3","1","5","3","1","5↓"] },
  { name: "Triad 3 Start", phrase: ["3","5","1↑","3↑","5","1↑","3↑","5↑","3","5","1↑","3↑","5","1↑","3↑","5↑"] },
  { name: "Triad 5 Start", phrase: ["5","1↑","3↑","5↑","1↑","3↑","5↑","1↑","5","1↑","3↑","5↑","1↑","3↑","5↑","1↑"] },

  { name: "Seventh Up", phrase: ["1","3","5","7","1↑","3↑","5↑","7↑","1","3","5","7","1↑","3↑","5↑","7↑"] },
  { name: "Seventh Down", phrase: ["7↑","5↑","3↑","1↑","7","5","3","1","7↑","5↑","3↑","1↑","7","5","3","1"] },

  { name: "1 3 2 4", phrase: ["1","3","2","4","3","5","4","6","5","7","6","1↑","7","2↑","1↑","3↑"] },
  { name: "1 5 3 7", phrase: ["1","5","3","7","2","6","4","1↑","3","7","5","2↑","4","1↑","6","3↑"] },
  { name: "Skip Up", phrase: ["1","3","5","2","4","6","3","5","7","4","6","1↑","5","7","2↑","1↑"] },
  { name: "Skip Down", phrase: ["1↑","6","7","5","6","4","5","3","4","2","3","1","2","7↓","1","6↓"] },

  { name: "Pendulum", phrase: ["1","5","2","5","3","5","4","5","6","5","7","5","1↑","5","3↑","5"] },
  { name: "Low High", phrase: ["1","1↑","2","7","3","6","4","5","5","4","6","3","7","2","1↑","1"] },
  { name: "Inside Out", phrase: ["4","5","3","6","2","7","1","1↑","5","4","6","3","7","2","1↑","1"] },
  { name: "Outside In", phrase: ["1","1↑","2","7","3","6","4","5","4","5","3","6","2","7","1","1↑"] },

  { name: "Broken", phrase: ["1","3","5","3","2","4","6","4","3","5","7","5","4","6","1↑","6"] },
  { name: "Wide Broken", phrase: ["1","5","3↑","1↑","2","6","4↑","2↑","3","7","5↑","3↑","4","1↑","6↑","4↑"] },
  { name: "Octaves", phrase: ["1","1↑","2","2↑","3","3↑","4","4↑","5","5↑","6","6↑","7","7↑","1↑","1"] },

  { name: "Up From 3", phrase: ["3","4","5","6","7","1↑","2↑","3↑","3","4","5","6","7","1↑","2↑","3↑"] },
  { name: "Up From 5", phrase: ["5","6","7","1↑","2↑","3↑","4↑","5↑","5","6","7","1↑","2↑","3↑","4↑","5↑"] },
  { name: "Down From 5", phrase: ["5","4","3","2","1","7↓","6↓","5↓","5","4","3","2","1","7↓","6↓","5↓"] },

  { name: "Up 4th Rest", phrase: ["1","2","3","4","5","6","7",null,"1","2","3","4","5","6","7",null] },
  { name: "Down 4th Rest", phrase: ["1↑","7","6","5","4","3","2",null,"1↑","7","6","5","4","3","2",null] },
  { name: "Up 3rd Rest", phrase: ["1","2","3","4",null,null,null,null,"5","6","7","1↑","1","2","3","4"] },
  { name: "Up 2+4 Rest", phrase: ["1","2","3",null,"5","6","7",null,"1","2","3",null,"5","6","7",null] },
  { name: "Call Answer", phrase: ["1","2","3","4",null,null,null,null,"5","6","7","1↑",null,null,null,null] },
  { name: "Triad 4th Rest", phrase: ["1","3","5","1↑","3","5","1↑",null,"1","3","5","1↑","3","5","1↑",null] },
]);

const RHYTHM_RECIPES_32 = Object.freeze([
  Object.freeze([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31]),
  Object.freeze([0,1,2,16,3,4,5,17,6,7,8,18,9,10,11,19,12,20,13,21,14,22,15,23,24,25,26,27,28,29,30,31]),
  Object.freeze([0,16,1,2,3,17,4,5,6,18,7,8,9,19,10,11,20,12,21,13,22,14,23,15,24,25,26,27,28,29,30,31]),
  Object.freeze([0,1,16,2,3,17,4,5,18,6,7,19,8,9,20,10,21,11,12,22,13,14,23,15,24,25,26,27,28,29,30,31]),
  Object.freeze([0,16,1,17,2,3,18,4,19,5,6,20,7,21,8,9,22,10,23,11,12,13,14,15,24,25,26,27,28,29,30,31]),
  Object.freeze([0,1,16,3,17,2,4,18,5,7,19,6,20,8,9,21,11,22,10,12,23,13,15,14,24,25,26,27,28,29,30,31]),
  Object.freeze([0,16,2,1,17,3,18,4,6,19,5,7,20,8,21,10,9,11,22,12,14,23,13,15,24,25,26,27,28,29,30,31]),
  Object.freeze([0,1,2,3,16,4,5,6,17,7,18,19,20,21,22,23,8,9,10,11,24,12,13,14,15,25,26,27,28,29,30,31]),
  Object.freeze([0,1,16,2,3,17,4,5,18,6,7,19,20,21,22,23,8,24,9,10,25,11,12,26,13,14,27,15,28,29,30,31]),
  Object.freeze([0,16,1,3,17,2,5,18,4,7,19,6,20,21,22,23,8,9,24,11,10,25,13,12,26,15,14,27,28,29,30,31]),
  Object.freeze([0,16,1,17,2,18,3,19,4,20,5,21,6,22,7,23,24,8,25,9,26,10,27,11,28,12,29,13,30,14,31,15]),
  Object.freeze([0,1,16,17,2,3,18,19,4,5,20,21,6,7,22,23,24,25,8,9,26,27,10,11,28,29,12,13,30,31,14,15]),
  Object.freeze([0,16,17,15,18,19,1,20,21,14,22,23,2,24,25,13,26,27,3,8,28,12,7,29,4,9,30,11,6,31,5,10]),
  Object.freeze([0,16,1,17,2,18,3,19,4,20,5,21,6,22,7,23,8,24,9,25,10,26,11,27,12,28,13,29,14,30,15,31]),
  Object.freeze([0,1,3,2,5,4,7,6,16,9,8,17,11,10,18,19,13,12,20,21,22,14,23,24,25,15,26,27,28,29,30,31]),
  Object.freeze([0,1,16,2,17,3,4,18,5,6,19,20,7,8,21,22,9,10,23,24,11,12,25,26,13,27,28,29,15,30,31,14]),
  Object.freeze([0,1,2,16,17,18,19,3,4,5,20,21,22,23,24,6,7,8,25,26,27,28,9,10,11,29,30,31,12,13,14,15]),
  Object.freeze([0,1,16,17,18,19,2,3,20,15,21,22,4,5,23,14,24,25,6,7,26,13,27,28,8,9,29,12,30,31,10,11]),
  Object.freeze([0,1,16,2,17,3,18,4,19,5,20,6,21,7,22,23,8,24,9,25,10,26,11,27,12,28,13,29,14,30,15,31]),
  Object.freeze([0,16,1,17,3,2,18,5,4,19,7,20,21,9,22,23,6,8,24,11,10,25,13,26,27,15,28,12,29,30,14,31]),
  Object.freeze([0,16,1,17,2,18,4,19,3,20,6,21,5,22,8,23,7,24,10,25,9,26,12,27,11,28,14,29,30,31,15,13]),
  Object.freeze([0,1,16,17,2,3,18,19,4,5,20,21,6,7,22,23,8,9,24,25,10,11,26,27,12,13,28,29,14,15,30,31]),
  Object.freeze([0,1,16,17,18,2,3,19,20,21,4,5,22,23,24,6,7,25,26,27,8,9,28,29,30,10,11,14,31,12,13,15]),
  Object.freeze([0,16,1,2,17,18,19,3,4,20,21,22,5,6,23,24,25,7,8,26,27,28,9,10,29,30,31,11,12,14,13,15]),
  Object.freeze([0,1,2,16,17,18,3,4,5,19,20,21,22,6,7,8,23,24,25,26,9,10,11,27,28,29,30,12,13,31,14,15]),
  Object.freeze([0,1,2,3,16,17,18,19,4,5,6,7,20,21,22,23,8,9,10,11,24,25,26,27,12,13,14,15,28,29,30,31]),
  Object.freeze([0,1,16,17,2,3,18,19,20,4,5,21,22,6,7,23,24,25,8,9,26,27,28,10,11,29,30,12,13,31,14,15]),
  Object.freeze([0,16,1,17,18,2,19,3,20,21,4,22,5,23,24,6,25,7,26,27,8,28,9,29,30,10,31,11,15,12,13,14]),
  Object.freeze([0,16,17,1,18,19,2,20,21,3,22,23,4,24,25,5,26,27,6,28,15,7,29,14,8,30,13,9,31,12,10,11])
]);

let arpMelody = 1;
let arpPattern = 1;
const arpVariationByMelody = ["p", "p", "p", "p"];

function arpWorkingRecipe(bank, phrase, variation = "") {
  const location = `aP-b${bank}-p${phrase}${variation}`;
  const channel = ARP_VARIATION_CHANNELS[variation];
  return {
    location, color: ARP_COLOR, title: "interPhace", bottomMode: "page-navigation",
    ...(bank === 1 && {
      stepEditor: (slot) => arpStepEditor(phrase, slot),
      stepLabel: slot => compositionLabel(phrase,slot)
    }),
    ...(bank === 2 && {
      stepEditor: (slot) => arpPatternEditor(location, slot),
      stepLabel: (slot, value) => hasArpPatternValue(value) ? value.split(",").map((note) => note || "—").join("·") : ""
    }),
    ...(bank === 3 && {
      stepEditor: (slot) => arpVariationEditor(phrase, slot, channel),
      stepLabel(slot, state) {
        const value = readArpVariation(phrase, slot, channel);
        return (channel === "gate" ? !value : state === "empty") ? "" : `${value}%`;
      }
    }),
    ...(bank === 2 && {
      onReset: () => arpGenerateSources.delete(location),
      captureSnapshotState: () => arpGenerateSources.get(location)?.slice(),
      restoreSnapshotState(source) {
        if (source) arpGenerateSources.set(location, source);
        else arpGenerateSources.delete(location);
      }
    }),
    onEnter() {
      if (bank === 2) arpPattern = phrase;
      else arpMelody = phrase;
      if (variation) arpVariationByMelody[phrase - 1] = variation;
    },
    get bottom() {
      const currentVariation = arpVariationByMelody[arpMelody - 1];
      const nextVariation = ARP_VARIATIONS[(ARP_VARIATIONS.indexOf(currentVariation) + 1) % ARP_VARIATIONS.length];
      const melodyTarget = bank === 1 ? arpMelody % 4 + 1 : arpMelody;
      const patternTarget = bank === 2 ? arpPattern % 4 + 1 : arpPattern;
      const styleSet = bank === 2 ? "ideas" : "producer";
      return [
        { icon: "melody", label: "Arrangement", pageNumber: arpMelody, target: `aP-b1-p${melodyTarget}`, active: bank === 1 },
        { icon: "arp-pattern", label: "Ideas", pageNumber: arpPattern, target: `aP-b2-p${patternTarget}`, active: bank === 2 },
        { icon: "drum-chance", label: "Arp variation", pageNumber: `${arpMelody}${currentVariation.toUpperCase()}`, target: `aP-b3-p${arpMelody}${bank === 3 ? nextVariation : currentVariation}`, active: bank === 3 },
        { label: "Generate style", choiceKey: `style.${styleSet}`, choices: ARP_STYLES[styleSet],
          ...(bank === 2 && { onChoiceChange: () => arpGenerateSources.clear() }) },
        { icon: "random", label: "Generate", ...(bank === 1 ? { press: { onClick: (page) => generateArpMelody(page, phrase) } }
          : bank === 2 ? { press: { onClick: page=>updateIdea(page,"generate") } }
          : variation === "p" ? { press: { onClick: page => changePerformance(page,phrase,true) } }
          : channel !== "gate" ? { press: { onClick: (page) => generateArpVariation(page, phrase, channel) } } : {}) },
        { icon: "phace", label: "arpPhace settings", target: "aP-b6-p1", press: { onHold: resetPhace } }
      ].map((config) => ({
        ...config, color: ARP_COLOR,
        ...(config.active && { press: { onHold: (page) => resetArpPage(page, bank, phrase) } })
      }));
    }
  };
}

const ARP_PATTERN_FIRST_SLOT = 65;
const ARP_PATTERN_STEPS = 32;

function arpPatternStep(slot) {
  const offset = slot - ARP_PATTERN_FIRST_SLOT;
  return (offset % 4) * 8 + Math.floor(offset / 8);
}

function arpPatternSlot(step) {
  return ARP_PATTERN_FIRST_SLOT + (step % 8) * 8 + Math.floor(step / 8);
}

function hasArpPatternValue(value) {
  return typeof value === "string" && /^[=1-7,]/.test(value);
}

function arpPatternGrid() {
  return {
    cells: arpGrid(65, 128),
    stateSlot: (slot) => ARP_PATTERN_FIRST_SLOT + arpPatternStep(slot),
    visualState: (value) => hasArpPatternValue(value) ? "on" : "empty"
  };
}

function arpPatternSliders(phrase) {
  const prefix = `arp.p${phrase}`;
  const controls = [
    { field: "pattern", value: 0, displayValues: ARP_PATTERN_PRESETS.map(({ name }) => name) },
    { field: "rate", value: 1, displayValues: ["1/32", "1/16", "1/8", "1/4", "1/2", "1/1"] },
    { field: "gate", value: 75, min: 10, max: 100, format: "percent" },
    { field: "rhythm", value: 0, displayValues: ["Off", "Push", "Pull", "Skip 2", "Skip 3", "Backstep", "Forward Step", "Split", "Half Turn", "Pair Turn", "Alternating", "Cross", "Outside In", "Inside Out", "Zigzag", "Wide Zigzag", "Cluster", "Open Cluster", "Drift", "Scatter", "Scatter Wide", "Repeat 1", "Repeat 2", "Repeat 3", "Repeat 4", "Rest 1", "Rest 2", "Rest 3", "Rest 4"] }
  ];
  return controls.map(({ field, value, min = 0, max, displayValues, format }, index) => ({
    slot: index + 1, key: `${prefix}.${field}`, label: field.toUpperCase(), color: ARP_COLOR,
    value, min, max: max ?? displayValues.length - 1, step: 1, displayValues, format,
    onInput: (next, page) => updateArpPattern(prefix, page, field, next)
  }));
}

function arpCanonicalKey(page) {
  return `${page.location}:canonical`;
}

function readArpPattern(page) {
  return Array.from({ length: ARP_PATTERN_STEPS }, (_, step) => {
    const value = gridState.get(`${page.location}:${ARP_PATTERN_FIRST_SLOT + step}`);
    return hasArpPatternValue(value) ? value : "";
  });
}

function writeArpPattern(page, cells) {
  cells.forEach((cell, step) => {
    const key = `${page.location}:${ARP_PATTERN_FIRST_SLOT + step}`;
    if (cell) gridState.set(key, cell);
    else gridState.delete(key);
  });
  renderGrid(page);
}

function arpPatternTicks(cells, scale = 1) {
  const ticks = Array(ARP_PATTERN_STEPS * 2).fill("");
  cells.forEach((cell, step) => {
    if (!cell) return;
    cell.split(",", 2).forEach((note, half) => {
      const target = Math.round((step * 2 + half) * scale);
      if (note && target < ticks.length && !ticks[target]) ticks[target] = note;
    });
  });
  return ticks;
}

function packArpPattern(ticks, normalize = false) {
  const offset = normalize ? Math.max(0, ticks.findIndex(Boolean)) : 0;
  return Array.from({ length: ARP_PATTERN_STEPS }, (_, step) => {
    const first = ticks[offset + step * 2] ?? "";
    const second = ticks[offset + step * 2 + 1] ?? "";
    return second ? `${first},${second}` : first;
  });
}

function updateArpPattern(prefix, page, field, value) {
  arpGenerateSources.delete(page.location);
  if (field === "gate") return;

  const canonicalKey = arpCanonicalKey(page);
  const previousRate = parameterState[`${prefix}.rate`] ?? 1;
  const canonical = gridState.get(canonicalKey);
  if (canonical && field === "rate") {
    if (value === previousRate) return;
    const result = packArpPattern(arpPatternTicks(readArpPattern(page), 2 ** (value - previousRate)));
    gridState.set(canonicalKey, result);
    writeArpPattern(page, result);
    return;
  }

  const read = (key, fallback) => key === field ? value : parameterState[`${prefix}.${key}`] ?? fallback;
  const rhythm = RHYTHM_RECIPES_32[read("rhythm", 0)];
  if (canonical && field === "rhythm") {
    const cells = rhythm.map((source) => canonical[source]);
    writeArpPattern(page, packArpPattern(arpPatternTicks(cells), true));
    return;
  }

  gridState.delete(canonicalKey);
  const notes = ARP_PATTERN_PRESETS[read("pattern", 0)].phrase;
  const cells = rhythm.map((source) => notes[source]);
  writeArpPattern(page, packArpPattern(arpPatternTicks(cells, 2 ** (read("rate", 1) - 1)), true));
}

function resetArpPage(page, bank, phrase) {
  if (bank === 3 && page.location.endsWith("p")) return changePerformance(page,phrase,false);
  if (bank === 2) {
    resetPageSliders(page);
    return updateIdea(page,"clear");
  }
  for (const { slot, binding } of page.grid.cells) {
    if (bank !== 2 && !visibleBarSlot(slot)) continue;
    if (bank === 1) writeArpDegrees(phrase, slot, []);
    else {
      const key = bank === 2 ? `${page.location}:${slot}` : gridStateKey(page, slot);
      gridState.delete(bank === 3 ? `${key}:${binding.channel}` : key);
      if (bank === 3 && binding.channel === "chance") gridState.delete(`${key}:chanceBeforeGenerate`);
    }
  }
  renderGrid(page);
}

function arpGrid(firstSlot, lastSlot, binding, states) {
  return Array.from({ length: lastSlot - firstSlot + 1 }, (_, index) => ({
    slot: firstSlot + index, color: ARP_COLOR, state: "empty",
    divider: [4, 8, 12].includes(Math.ceil((firstSlot + index) / 8)),
    ...(binding && { binding }), ...(states && { states })
  }));
}

function readArpDegrees(phrase, slot) {
  if(arrangementAt(phrase,slot))return [ARP_ROOT_DEGREE];
  const pair=compositionParts(phrase,slot);
  const entry=pair[1]??pair[0];
  return entry ? [(8+phraseLab.mod(entry.notes[0].d,ideaScale().length))*5] : legacyDegrees(phrase,slot);
}

function legacyDegrees(phrase, slot) {
  const key = `aP-b1-p${phrase}:${slot}`;
  return gridState.get(`${key}:degrees`) ?? (gridState.get(key) === "on" && !arrangementAt(phrase,slot) && !compositionParts(phrase,slot).some(Boolean) ? [ARP_ROOT_DEGREE] : []);
}

function writeArpDegrees(phrase, slot, degrees, keepExpression=false) {
  gridState.delete(arrangementKey(phrase,slot));
  const score=gridState.get(compositionKey(phrase));
  if(score){
    const t=arpTimeIndex(slot);
    gridState.set(compositionKey(phrase),{...score,
      melody:score.melody.filter(e=>e.t!==t),harmony:score.harmony.filter(e=>e.t!==t)});
  }
  const key = `aP-b1-p${phrase}:${slot}`;
  if (degrees.some(formatArpStep)) {
    gridState.set(key, "on");
    gridState.set(`${key}:degrees`, [...degrees]);
  } else {
    gridState.delete(key);
    gridState.delete(`${key}:degrees`);
    if(keepExpression)return;
    gridState.delete(`${key}:chanceBeforeGenerate`);
    for (const channel of ["chance", "volume"]) gridState.delete(`${key}:${channel}`);
  }
}

function readArpVariation(phrase, slot, channel) {
  return gridState.get(`aP-b1-p${phrase}:${slot}:${channel}`) ?? (channel === "gate" ? 0 : 100);
}

function arpVariationEditor(phrase, slot, channel) {
  if (channel === "gate") {
    const key = arpGateKey(phrase, slot);
    const values = [gridState.get(key) || 100];
    const write = () => values[0] ? gridState.set(key, values[0]) : gridState.delete(key);
    return { values, write, acceptDisplay(){
      if(gridState.has(key)||!values[0])return false;
      write();
      return true;
    }, label: "GATE", max: 100, format: value => value + "%" };
  }
  const initial = readArpDegrees(phrase, slot);
  if (!initial.length) return;
  const values = [readArpVariation(phrase, slot, channel)];
  return {
    values, label: channel.toUpperCase(), max: 100,
    format: (value) => `${value}%`,
    write() {
      const [value] = values;
      if (value === 0 && !arrangementAt(phrase,slot)) {
        writeArpDegrees(phrase, slot, []);
        return;
      }
      if (!readArpDegrees(phrase, slot).length) writeArpDegrees(phrase, slot, initial);
      const key = `aP-b1-p${phrase}:${slot}`;
      if (channel === "chance") gridState.delete(`${key}:chanceBeforeGenerate`);
      gridState.set(`${key}:${channel}`, value);
    }
  };
}

function arpMelodySlot(time) {
  return (time % 16) * 8 + Math.floor(time / 16) + 1;
}

function arpGateKey(phrase, slot) {
  return `aP-b1-p${phrase}:${slot}:gate`;
}

function arpArticulation(pattern) {
  const prefix = `arp.p${pattern}`;
  const rate = ARP_RATE_IN_STEPS[parameterState[prefix + ".rate"] ?? 1];
  const percent = parameterState[prefix + ".gate"] ?? 75;
  return rate * percent / 100;
}

// A second trigger starts half a step later and gets its own full duration.
function arpReleaseOffset(pattern, second, ties) {
  return (second ? .5 : 0) + arpArticulation(pattern) + ties;
}

// Gate commands belong to the timeline. Only write a new command if it
// can affect this note. Never replace an earlier release or cross a trigger.
function placeArpGate(phrase, start, pattern, split, ties = 0) {
  const end = start + arpReleaseOffset(pattern, split, ties);
  const last = Math.ceil(end - 1e-8) - 1;
  if (last >= visibleBars() * STEPS_PER_BAR) return;
  for (let step = start; step <= last; step++) {
    const slot = arpMelodySlot(step);
    if (step > start && readArpDegrees(phrase, slot).length) return;
    const key = arpGateKey(phrase, slot);
    const old = gridState.get(key);
    if (old && split && step === start && old <= 50) {
      // An early command affects only the first trigger. Keep that command.
      if (step === last) return;
      continue;
    }
    if (old && step + old / 100 <= end + 1e-8) return;
    if (step === last) {
      gridState.set(key, Math.max(1, Math.round((end - last) * 100)));
      return () => old ? gridState.set(key, old) : gridState.delete(key);
    }
  }
}

function arpDegreeValue(token) {
  const match = token.trim().match(/^([1-7])([↑↓])?$/);
  return match ? (Number(match[1]) + (match[2] === "↓" ? 0 : match[2] === "↑" ? 14 : 7)) * 5 : 0;
}

function arpPatternEditor(location, slot) {
  const page = DISPLAY_RECIPES[location];
  const step = arpPatternStep(slot);
  const text = readArpPattern(page)[step];
  const values = text && text !== "=" ? text.split(",").map(arpDegreeValue) : [ARP_ROOT_DEGREE];
  function write() {
    const cells = readArpPattern(page);
    const notes = values.map(formatArpStep);
    cells[step] = notes.some(Boolean) ? notes.join(",") : "";
    arpGenerateSources.delete(location);
    gridState.set(arpCanonicalKey(page), cells);
    writeArpPattern(page, cells);
  }
  return degreeEditor(values, write);
}

function arpTimeIndex(slot) {
  return ((slot - 1) % 8) * 16 + Math.floor((slot - 1) / 8);
}

function degreeEditor(values, write, choices = []) {
  return {
    values, write, acceptDisplay(){write();return true}, label: "DEGREE", max: 114, format: formatArpStep,
    choices: () => [...choices, {
      label: "32", selected: values.length === 2,
      run() {
        if (values.length === 2) values.pop();
        else values.push(values[0]);
      }
    }]
  };
}

// Retain existing Update 31 compositions and earlier split steps until replaced.
const compositionTypes=["Note","Triad","7th","Add9","5th","Sus4"];
const compositionPartsOrder=["harmony","melody"];
const compositionKey=p=>"aP-b1-p"+p+":score";
function compositionParts(p,slot){
 const score=gridState.get(compositionKey(p)),t=arpTimeIndex(slot);
 return compositionPartsOrder.map(part=>score?.[part].find(e=>e.t===t&&e.notes.length));
}
function compositionCell(p,slot){
 const pair=compositionParts(p,slot);
 if(!pair[1]){
  const n=ideaScale().length,notes=[];
  legacyDegrees(p,slot).forEach((v,i)=>{
   const token=formatArpStep(v);
   if(token)notes.push({d:Number(token[0])-1+(token.endsWith("↑")?n:token.endsWith("↓")?-n:0),o:i/2});
  });
  if(notes.length)pair[1]={notes};
 }
 return pair;
}
function compositionLabel(p,slot){
 const ref=arrangementAt(p,slot);
 if(ref)return arrangementLabel(ref);
 const [h,m]=compositionCell(p,slot);
 return [m&&ideaName(ideaMidi(m.notes[0].d)),h&&ideaChord(h.notes)].filter(Boolean).join(" · ");
}

// Keep the requested span. Playback resolves interruptions separately for
// each part so deleting an intervening start can reveal the original again.
const arrangementKey=(p,slot)=>`aP-b1-p${p}:${slot}:ref`;
const arrangementAt=(p,slot)=>gridState.get(arrangementKey(p,slot));
const arrangementFrom=r=>(r.bar-1)*16+(r.beat??0)*4;
// Slider order is independent of the stored B2 slot numbers.
const arrangementSlots=[1,2,3,4];
const arrangementSources=[
 {m:0,h:0},
 ...arrangementSlots.flatMap(m=>[
  {m,h:m}, {m,h:0}, {m:0,h:m},
  ...arrangementSlots.filter(h=>h!==m).map(h=>({m,h}))
 ])
];
function arrangementName({m,h}){
 if(!m&&!h)return SLIDER_EMPTY_READOUT;
 if(m===h)return "A"+m;
 return (m?"A"+m+"M":"")+(h?"A"+h+"H":"");
}
function arrangementLabel(ref,separator=ref.m===ref.h?" ":""){
 if(!ref.m&&!ref.h)return SLIDER_EMPTY_READOUT;
 return arrangementName(ref)+separator+ref.bar+"."+((ref.beat??0)+1);
}
function arrangementDuration(beats){
 return Math.floor(beats/4)+"."+(beats%4);
}
// Resolve each lane once, in time order. A new start replaces the previous
// slice on its own lane, even if the replacement ends before the old slice.
const arrangementLanes=new Map();
function arrangementCover(p,time,key){
 let lanes=arrangementLanes.get(p);
 if(lanes?.revision!==arpGridRevision){
  lanes={revision:arpGridRevision,h:[],m:[]};
  arrangementLanes.set(p,lanes);
 }
 while(lanes.h.length<=time){
  const t=lanes.h.length,ref=arrangementAt(p,arpMelodySlot(t));
  for(const part of ["h","m"]){
   const lane=lanes[part],prior=lane[t-1];
   const slice=ref?.[part]?ref:prior?.ref;
   const offset=ref?.[part]?0:(prior?.offset??0)+1;
   lane.push(slice&&offset<16&&offset<slice.steps?{ref:slice,offset}:null);
  }
 }
 return lanes[key][time]??null;
}
function placeArrangement(p,start,h,m,bar,length,beat=0){
 if(!bar||!(h||m)){
  writeArpDegrees(p,arpMelodySlot(start),[]);
  return;
 }
 const end=Math.min(visibleBars()*16,start+length);
 for(let t=start;t<end;t+=16){
  const dest=arpMelodySlot(t);
  // A later occupied bar belongs to its own modal. Never silently replace it.
  if(t!==start&&arrangementAt(p,dest))break;
  for(let i=t;i<Math.min(t+16,end);i++){
   const slot=arpMelodySlot(i);
   if(i===t||!arrangementAt(p,slot))writeArpDegrees(p,slot,[],i===t);
  }
  const sourceBar=t===start?bar:1+((bar-1+(t-start)/16)%(ideaSize()/16));
  gridState.set(arrangementKey(p,dest),{h,m,bar:sourceBar,beat,steps:Math.min(16,start+length-t)});
  gridState.set(`aP-b1-p${p}:${dest}`,"on");
 }
}
// Freeze the list for one gesture. Keep the stored pair selectable even
// after its B2 source is cleared, without offering it in new cells.
function availableArrangementSources(initial){
 const end=ideaSize();
 const parts=arrangementSlots.map(slot=>{
  const score=ideaScore(slot);
  const present=events=>events.some(e=>e.t<end&&e.notes.length>0);
  return {m:present(score.melody),h:present(score.harmony)};
 });
 return arrangementSources.filter(({m,h})=>
  (initial?.m===m&&initial.h===h)||
  ((!m||parts[m-1].m)&&(!h||parts[h-1].h)));
}
// Keep B1 and B3 copies separate, with the same window after closing a source.
const rememberArpStep=value=>({value,until:performance.now()+3000});
const recentArpStep=copy=>copy&&performance.now()<copy.until?copy.value:undefined;
let lastArrangementChoice;
function arpStepEditor(p,slot){
 if(!visibleBarSlot(slot))return;
 const initial=arrangementAt(p,slot),start=arpTimeIndex(slot);
 const blank=!initial&&!compositionCell(p,slot).some(Boolean);
 const sources=availableArrangementSources(initial);
 const remembered=blank&&recentArpStep(lastArrangementChoice);
 const preset=initial||(remembered&&sources.some(r=>r.m===remembered.m&&r.h===remembered.h)?remembered:null);
 const availableBars=ideaSize()/16;
 let bar=preset?.bar??1,beat=preset?.beat??0,commit;
 if(!initial&&bar>availableBars)bar=1;
 const source=preset?sources.findIndex(r=>r.m===preset.m&&r.h===preset.h):0;
 // Position counts from 1. Duration counts completed bars plus extra beats.
 const values=[Math.max(0,source),Math.ceil((preset?.steps??16)/4)-1];
 const choice=()=>({...sources[values[0]],bar,beat,steps:4*(values[1]+1)});
 return {
  labels:["SOURCE","LENGTH"],values,limits:[sources.length-1,15],
  // More travel per choice with a short list. The full list fits in 144px.
  sourceDragPixels:Math.min(12,Math.ceil(144/Math.max(1,sources.length-1))),
  gridReadout:()=>arrangementLabel(choice()," "),
  format:(v,i)=>i?arrangementDuration(v+1):arrangementName(sources[v]),
  deferSlider:true,
  acceptDisplay(){if(blank&&values[0])commit=choice()},
  write(){commit=choice()},refresh(){},
  choices:()=>[
   ...arrangementSlots.map(n=>({label:"Bar "+n,selected:bar===n,disabled:n>availableBars,run(){bar=n}})),
   ...arrangementSlots.map(n=>({label:"Beat "+n,selected:beat===n-1,run(){beat=n-1}}))
  ],
  onClose(){
   if(arrangementAt(p,slot)!==initial)return;
   if(!commit){
    if(initial)lastArrangementChoice=rememberArpStep(initial);
    return;
   }
   const r=commit;
   if(!r.h&&!r.m&&blank)return;
   if(r.h||r.m)lastArrangementChoice=rememberArpStep(r);
   placeArrangement(p,start,r.h,r.m,r.bar,r.steps,r.beat);
   if(activeProjectLocation()==="aP-b1-p"+p)renderGrid(DISPLAY_RECIPES[activeProjectLocation()]);
   playback.refreshArpCache();queueProjectSave();
  }
 };
}
