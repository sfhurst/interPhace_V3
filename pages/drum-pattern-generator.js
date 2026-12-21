// Build 178 V4 drum B1 adapter and drumPhace style engines.
function generateDrumPattern(instrument) {
  const selected = parameterState["style.drum"] ?? DRUM_STYLES[0];
  const styles = DRUM_STYLES.slice(1);
  const style = selected === "rand" ? styles[Math.floor(Math.random() * styles.length)] : selected;
  const name = DRUM_INSTRUMENTS[instrument - 1].name;

  if (style === "hampton") {
    generateHamptonPattern(instrument, name);
  } else {
    const styleKey = style === "boom bap" ? "boom" : style;
    const pattern = DRUM_STYLE_ENGINES[name][styleKey][32];
    // Grid slots are row-major. Roll the sequence down each column as V4 did.
    for (let column = 0; column < visibleBars(); column += 1) {
      for (let row = 0; row < 16; row += 1) {
        writeGeneratedDrumStep(instrument, row * 8 + column + 1, rollDrumStep(pattern[row * 2] || 0, styleKey));
      }
    }
  }
}

function writeGeneratedDrumStep(instrument, slot, state) {
  if (state === "empty") writeDrumValue(instrument, "v", slot, 0);
  else {
    const key = `dP-b1-p${instrument}:${slot}`;
    gridState.set(key, state);
    gridState.delete(`${key}:volumeBase`);
  }
}

function generateHamptonPattern(instrument, name) {
  let firstBars;
  for (let startColumn = 0; startColumn < visibleBars(); startColumn += 4) {
    HamptonDrumEngine.resetExisting();
    DRUM_INSTRUMENTS.forEach(({ name: other }, index) => {
      if (other === name) return;
      const bars = Array.from({ length: 4 }, (_, column) =>
        Array.from({ length: 16 }, (_, row) =>
          readDrumValue(index + 1, "v", row * 8 + startColumn + column + 1) > 0)
      );
      HamptonDrumEngine.setExistingBars(other, bars);
    });
    const { bars } = HamptonDrumEngine.generate(name);
    if (startColumn === 0) firstBars = bars.slice(0, 2);
    else bars.splice(0, 2, ...firstBars);
    bars.forEach((bar, column) => bar.forEach((hit, row) => {
      const slot = row * 8 + startColumn + column + 1;
      writeGeneratedDrumStep(instrument, slot, hit ? "on" : "empty");
    }));
  }
  HamptonDrumEngine.resetExisting();
}

function generateDrumStepVariation(page, instrument, variation) {
  for (const { slot } of page.grid.cells) {
    if (!visibleBarSlot(slot)) continue;
    const row = Math.floor((slot - 1) / 8) + 1;
    const key = gridStateKey(page, slot);
    const state = gridState.get(key);
    if (state !== "on" && state !== "dim") continue;
    if ((instrument === 1 && (slot === 1 || slot === 5)) || (instrument === 2 && row === 5)) continue;

    const snareBackbeat = instrument === 2 && row === 13;
    if (variation === "c") {
      const minimum = snareBackbeat ? 95 : 80;
      gridState.set(`${key}:c`, Math.round(minimum + Math.random() * (100 - minimum)));
    } else {
      const minimum = snareBackbeat ? 0.9 : 0.7;
      // Dimming the grid must not turn a generated full hit into a ghost on the next roll.
      const baseline = gridState.get(`${key}:volumeBase`) ?? (state === "dim" ? 50 : 100);
      writeDrumValue(instrument, "v", slot, Math.round(baseline * (minimum + Math.random() * (1 - minimum))));
    }
  }
}

function rollDrumStep(expect, style) {
  const thinning = {
    lofi: { full: 0.6, ghost: 0.4 }, boom: { full: 0.85, ghost: 0.6 },
    dilla: { full: 0.95, ghost: 0.55 }, romil: { full: 0.95, ghost: 0.55 }, dre: { full: 0.95, ghost: 0.55 },
  }[style] || { full: 1, ghost: 1 };
  if (expect === 1) {
    if ((Math.random() < 0.8 || Math.random() < 0.8) && Math.random() < thinning.full) return "on";
    if (Math.random() < 0.6 && Math.random() < thinning.ghost) return "dim";
  } else if (expect === 1.5) {
    if (Math.random() < 0.3 && Math.random() < thinning.full) return "on";
    if (Math.random() < 0.3 && Math.random() < thinning.ghost) return "dim";
  } else if (expect === 0.5 && !(Math.random() < 0.6 || Math.random() < 0.6) && Math.random() < thinning.ghost) return "dim";
  return "empty";
}


const DRUM_STYLE_ENGINES = {
  kick: {
    lofi: {
      32: [
        // ---- Beat 1 (steps 0–7) ----
        1,0,0,0, 0,0.5,0,0,
        // Lofi almost always starts with a kick on 1
        // No syncopation, no chatter

        // ---- Beat 2 (steps 8–15) ----
        0.5,0,0.5,0, 0.5,0,0.5,0,
        // Lofi rarely places a kick on beat 2

        // ---- Beat 3 (steps 16–23) ----
        0.5,0,0.5,0, 0,0.5,0,0,
        // Beat 3 is the “optional” lofi kick
        // 1.5 = could be full, ghost, or blank → perfect for lofi looseness

        // ---- Beat 4 (steps 24–31) ----
        0.5,0,0,0.5, 0,0,0,0.5
        // Lofi almost never hits on 4
      ],
      
    },
    boom: {
      32: [
        // ---- Beat 1 (steps 0–7) ----
        1, 0.5, 1.5, 0.5,   // 0–3: strong 1, syncopation on the "e"
        0.5, 0, 0, 0, // 4–7: classic boom-bap 16th-note kick grid

        // ---- Beat 2 (steps 8–15) ----
        0, 0, 1.5, 0.5,   // 8–11: avoid kick on 9 (step 8), syncopation after
        0, 0, 0, 0, // 12–15: busy but pocketed

        // ---- Beat 3 (steps 16–23) ----
        1, 0.5, 1.5, 0.5,   // 16–19: strong kick on beat 3
        0.5, 0, 0, 0, // 20–23: syncopation grid

        // ---- Beat 4 (steps 24–31) ----
        0, 0, 1.5, 0.5,   // 24–27: avoid kick on 25 (step 24)
        0, 0, 0, 0  // 28–31: end-of-bar syncopation
      ],
      
    },
    dilla: {
      32: [
        // ---- Beat 1 (steps 0–7) ----
        1, 0.5, 1.5, 0.5,   // 0–3: strong 1, but everything after is loose
        0.5, 0.5, 1.5, 0.5, // 4–7: Dilla’s “drunken” early-bar kicks

        // ---- Beat 2 (steps 8–15) ----
        0.5, 0.5, 1.5, 0.5,   // 8–11: often NO kick on 9, but lots of ghost options
        0.5, 1.5, 0.5, 1.5, // 12–15: Dilla’s mid-bar swing zone

        // ---- Beat 3 (steps 16–23) ----
        1, 0.5, 1.5, 0.5,     // 16–19: displaced kicks, sometimes doubled
        0.5, 1.5, 0.5, 1.5, // 20–23: ghost-heavy lead-in

        // ---- Beat 4 (steps 24–31) ----
        0.5, 0.5, 1.5, 0.5, // 24–27: Dilla often avoids a strong 4
        1.5, 0.5, 1, 0.5    // 28–31: late-bar anchor kick
      ],
      
    },
    romil: {
      32: [
        // ---- Beat 1 (steps 0–7) ----
        1, 0, 0, 0,      // 0–3: strong downbeat
        0.5, 0, 0, 0,    // 4–7: ghost-only pickup after the upbeat (NEVER a full kick)

        // ---- Beat 2 (steps 8–15) ----
        0, 0, 1, 0,      // 8–11: real syncopated kick on step 10
        0, 0, 0.5, 0,      // 12–15: leave space (Romil does this a lot)

        // ---- Beat 3 (steps 16–23) ----
        1, 0, 0, 0,    // 16–19: ghost-only early pickup (never a full kick)
        0.5, 0, 0, 0,      // 20–23: real upbeat kick on step 20

        // ---- Beat 4 (steps 24–31) ----
        0, 0, 1, 0,      // 24–27: real late-bar kick on step 26
        0, 0, 0.5, 0       // 28–31: clean tail
      ],
      
    },
    dre: {
      32: [
        // ---- Beat 1 (steps 0–7) ----
        1, 0, 0, 0,      // 0–3: strong downbeat
        0, 0, 0, 0,      // 4–7: upbeat 8th on step 4 (classic bounce)

        // ---- Beat 2 (steps 8–15) ----
        0, 0, 1.5, 0,      // 8–11: mid‑bar kick on the “&” of 2 (step 10)
        0, 0, 0, 0,      // 12–15: leave space for snare + bass

        // ---- Beat 3 (steps 16–23) ----
        1, 0, 0, 0,      // 16–19: downbeat of beat 3
        1, 0, 0, 0,      // 20–23: upbeat 8th on step 20

        // ---- Beat 4 (steps 24–31) ----
        0, 0, 1.5, 0,      // 24–27: syncopated kick on step 26
        0, 0, 0, 0       // 28–31: clean tail
      ],
      
    },
  },

  snare: {
    lofi: {
      32: [
        // ---- Beat 1 (steps 0–7) ----
        0,0,0,0, 0,0,0,0, 
        // Lofi NEVER hits on beat 1, no ghosts either

        // ---- Beat 2 (steps 8–15) ----
        1,0,0,0, 0,0,0,0,
        // Strong backbeat on 8, no chatter before or after

        // ---- Beat 3 (steps 16–23) ----
        0,0,0,0, 0,0,0,0,
        // Lofi NEVER hits on beat 3

        // ---- Beat 4 (steps 24–31) ----
        1,0,0,0, 0,0,0,0
        // Strong backbeat on 24, no chatter
      ],
      
    },
    boom: {
      32: [
        // ---- Beat 1 (steps 0–7) ----
        0, 0, 0.5, 0.5,     // 0–3: NEVER ghost here (between kicks)
        0, 0, 0.5, 0.5, // 4–7: lead-in ghosts into snare on 8

        // ---- Beat 2 (steps 8–15) ----
        1, 0.5, 0.5, 1.5,   // 8–11: snare on 8, optional ghost after
        0, 0, 0.5, 0.5,     // 12–15: usually blank

        // ---- Beat 3 (steps 16–23) ----
        0, 0, 0.5, 0.5,     // 16–19: no ghosts here
        0, 0, 0.5, 0.5, // 20–23: lead-in ghosts into snare on 24

        // ---- Beat 4 (steps 24–31) ----
        1, 0.5, 0.5, 1.5,   // 24–27: snare on 24, optional ghost after
        0, 0, 0.5, 0.5      // 28–31: usually blank
      ],
      
    },
    dilla: {
      32: [
        // ---- Beat 1 (steps 0–7) ----
        0, 0.5, 0.5, 0.5,   // 0–3: Dilla allows early ghosts (lazy, dragged feel)
        0.5, 0.5, 0.5, 0.5, // 4–7: more ghost chatter leading into 8

        // ---- Beat 2 (steps 8–15) ----
        1, 1.5, 0.5, 0.5,   // 8–11: snare on 8, but often LATE → ghost cluster after
        0.5, 0.5, 0.5, 0.5,   // 12–15: Dilla sometimes doubles the backbeat feel

        // ---- Beat 3 (steps 16–23) ----
        0, 0.5, 0.5, 0.5,   // 16–19: ghosty lead-in to 24
        0.5, 0.5, 0.5, 0.5, // 20–23: heavy ghost zone before snare on 24

        // ---- Beat 4 (steps 24–31) ----
        1, 0.5, 1.5, 0.5,   // 24–27: snare on 24, again often LATE
        0.5, 0.5, 1.5, 0.5    // 28–31: Dilla sometimes drags into the next bar
      ],
      
    },
    romil: {
      32: [
        // ---- Beat 1 (steps 0–7) ----
        0, 0, 0, 0,      // 0–3: no early snares
        0.5, 0, 0, 0,      // 4–7: snare on beat 2 (clean, modern)

        // ---- Beat 2 (steps 8–15) ----
        1, 1.5, 0, 0,      // 8–11: space for melodic kicks
        0, 0, 0, 0,      // 12–15: snare on beat 4

        // ---- Beat 3 (steps 16–23) ----
        0, 0, 0, 0,      // 16–19: repeat structure for consistency
        0.5, 0, 0, 0,      // 20–23: snare on beat 2 (bar 2 feel)

        // ---- Beat 4 (steps 24–31) ----
        1, 1.5, 0, 0,      // 24–27: space before final snare
        0, 0, 1, 0     // 28–31: ghost → flam → snare on beat 4
      ],
      
    },
    dre: {
      32: [
        // ---- Beat 1 (steps 0–7) ----
        0, 0, 0, 0,      // 0–3: no early snare
        0, 0, 0, 0,      // 4–7: snare on beat 2 (tight, bright)

        // ---- Beat 2 (steps 8–15) ----
        1, 0.5, 0, 0,      // 8–11: clean pocket
        0, 0, 0, 0,      // 12–15: snare on beat 4

        // ---- Beat 3 (steps 16–23) ----
        0, 0, 0, 0,      // 16–19: repeat structure
        0, 0, 0, 0,      // 20–23: snare on beat 2 (bar 2 feel)

        // ---- Beat 4 (steps 24–31) ----
        1, 0.5, 0, 0,      // 24–27: no ghosting (West Coast stays clean)
        0, 0, 0, 0       // 28–31: snare on beat 4, no flam
      ],
      
    },
  },
  hat: {
    lofi: {
      32: [
        // 8th-note lazy hats: hits on 0,4,8,12,16,20,24,28
        0.5,0,0.5,0, 0.5,0,0.5,0,
        0.5,0,0.5,0, 0.5,0,0.5,0,
        0.5,0,0.5,0, 0.5,0,0.5,0,
        0.5,0,0.5,0, 0.5,0,0.5,0
      ],
      
    },
    boom: {
      32: [
        // 16th-note hats: hits on every even step (0,2,4,...,30)
        1,0, 1,0, 1,0, 1,0,
        1,0, 1,0, 1,0, 1,0,
        1,0, 1,0, 1,0, 1,0,
        1,0, 1,0, 1,0, 1,0
      ],
      
    },
    dilla: {
      32: [
        // 16th hats with 32nd ghost flavor:
        // full on evens, ghost-eligible on odds → drunken, busy, but still gridded
        1,0.5, 1,0.5, 1,0.5, 1,0.5,
        1,0.5, 1,0.5, 1,0.5, 1,0.5,
        1,0.5, 1,0.5, 1,0.5, 1,0.5,
        1,0.5, 1,0.5, 1,0.5, 1,0.5
      ],
      
    },
    romil: {
      32: [
        // ---- Beat 1 (steps 0–7) ----
        1, 0.5, 1.5, 0.5,    // 0–3: clean 16ths w/ ghost option
        1, 0.5, 1.5, 0.5,    // 4–7: modern roll potential

        // ---- Beat 2 (steps 8–15) ----
        1, 0.5, 1.5, 0.5,    // 8–11: consistent but not rigid
        1, 0.5, 1.5, 0.5,    // 12–15: tasteful 32nd ghost

        // ---- Beat 3 (steps 16–23) ----
        1, 0.5, 1.5, 0.5,    // 16–19: repeat the groove
        1, 0.5, 1.5, 0.5,    // 20–23: subtle variation

        // ---- Beat 4 (steps 24–31) ----
        1, 0.5, 1.5, 0.5,    // 24–27: keep the modern feel
        1, 0.5, 1.5, 0.5     // 28–31: final ghost option
      ],
      
    },
    dre: {
      32: [
        // ---- Beat 1 (steps 0–7) ----
        1, 0, 1, 0,      // 0–3: straight 16ths, no ghosts
        1, 0, 1, 0,      // 4–7: classic Dre-style tight hats

        // ---- Beat 2 (steps 8–15) ----
        1, 0, 1, 0,      // 8–11: keep it clean
        1, 0, 1, 0,      // 12–15: no rolls, no stutters

        // ---- Beat 3 (steps 16–23) ----
        1, 0, 1, 0,      // 16–19: repeat the groove
        1, 0, 1, 0,      // 20–23: consistent 16ths

        // ---- Beat 4 (steps 24–31) ----
        1, 0, 1, 0,      // 24–27: keep the pocket tight
        1, 0, 1, 0       // 28–31: no ghosting, no variation
      ],
      
    },
  },
};

const HamptonDrumEngine = (() => {
const LEVEL = Object.freeze({
  FORBIDDEN: 0,
  RARELY: 1,
  SOMETIMES: 2,
  MOSTLY: 3,
  ANCHOR: 4
});

const TABLES = {
  kick: {
    A: [4,0,2,1, 0,2,3,1, 2,3,1,2, 0,2,3,2],
    B: [1,2,1,2, 0,3,2,3, 1,2,3,2, 0,3,2,3]
  },

  snare: {
    // User-facing priorities:
    // 1 Always, 2 Mostly, 3 Sometimes, 4 Rarely, 5 Forbidden
    // Internal: 4 Always, 3 Mostly, 2 Sometimes, 1 Rarely, 0 Forbidden
    A: [0,1,0,1, 4,1,1,2, 0,1,0,1, 4,1,2,2],
    B: [0,1,0,1, 3,1,2,2, 0,1,0,1, 3,2,2,2]
  },

  hat: {
    A: [3,2,3,2, 3,2,3,2, 3,2,3,2, 3,2,3,2],
    B: [3,2,3,2, 3,2,3,2, 3,2,3,2, 3,2,3,2]
  }
};

const PROFILE = {
  kick: {
    stepChance: { mostly: 0.80, sometimes: 0.40, rarely: 0.15 },

    // Hampton Kick density ranges:
    // Sparse 2-3 = 15%
    // Medium 3-5 = 50%
    // Heavy 5-7 = 35%
    densityRanges: [
      { label: "Sparse", min: 2, max: 3, chance: 0.15 },
      { label: "Medium", min: 3, max: 5, chance: 0.50 },
      { label: "Heavy", min: 5, max: 7, chance: 0.35 }
    ],

    shapeChance: {
      front: 0.45,
      middle: 0.25,
      back: 0.65
    },

    shapeRegions: {
      front:  [0,1,2,3],
      middle: [2,3,4,5,6,7,8,9,10,11,12,13],
      back:   [12,13,14,15]
    }
  },

  snare: {
    stepChance: { mostly: 0.93, sometimes: 0.20, rarely: 0.05 },
    AMax: 3,
    BMax: 4,
    halfChance: { front: 0.50, back: 0.50 }
  },

  hat: {
    stepChance: { mostly: 0.82, sometimes: 0.48, rarely: 0.16 },
    densityRanges: [
      { label: "Sparse", min: 4, max: 6, chance: 0.33 },
      { label: "Medium", min: 5, max: 10, chance: 0.34 },
      { label: "Heavy", min: 8, max: 16, chance: 0.33 }
    ]
  }
};

function weightedChoice(entries) {
  const total = entries.reduce((sum, entry) => sum + entry[1], 0);
  let roll = Math.random() * total;

  for (const [value, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return value;
  }

  return entries[entries.length - 1][0];
}

function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function rollDensity(config) {
  const ranges = config.densityRanges;
  const roll = Math.random();

  let cursor = 0;
  for (const entry of ranges) {
    cursor += entry.chance;
    if (roll <= cursor) {
      return {
        label: entry.label,
        max: randInt(entry.min, entry.max)
      };
    }
  }

  const fallback = ranges[ranges.length - 1];
  return {
    label: fallback.label,
    max: randInt(fallback.min, fallback.max)
  };
}

function rollShapeOrder(config) {
  const remaining = ["front", "middle", "back"];
  const order = [];

  while (remaining.length > 1) {
    const sorted = remaining
      .slice()
      .sort((a,b) => config.shapeChance[b] - config.shapeChance[a]);

    let winner = null;

    while (!winner) {
      for (const shape of sorted) {
        if (Math.random() < config.shapeChance[shape]) {
          winner = shape;
          break;
        }
      }
    }

    order.push(winner);
    remaining.splice(remaining.indexOf(winner), 1);
  }

  order.push(remaining[0]);
  return order;
}

function stepShapePriority(step, config, shapeOrder) {
  let best = 99;

  for (let priority = 0; priority < shapeOrder.length; priority++) {
    const shape = shapeOrder[priority];
    if (config.shapeRegions[shape].includes(step)) {
      best = Math.min(best, priority + 1);
    }
  }

  return best === 99 ? 3 : best;
}

function priorityName(priority) {
  if (priority === LEVEL.ANCHOR) return "always";
  if (priority === LEVEL.MOSTLY) return "mostly";
  if (priority === LEVEL.SOMETIMES) return "sometimes";
  if (priority === LEVEL.RARELY) return "rarely";
  return "forbidden";
}

function effectiveStepChance(priority, shapePriority, config) {
  if (priority === LEVEL.ANCHOR) return 1;
  if (priority === LEVEL.FORBIDDEN) return 0;

  const base = config.stepChance[priorityName(priority)] ?? 0;
  const penalty = (shapePriority - 1) * 0.10;
  return Math.max(0, base - penalty);
}


const LAST_GENERATED = { kick: null, snare: null, hat: null };

function applyKickForbiddenMap(table, barIndex) {
  const effective = table.slice();
  const snare = LAST_GENERATED.snare?.bars?.[barIndex];

  // Hampton overlap rule:
  // when generating Kick, every active Snare step becomes Forbidden first.
  if (!snare) return effective;

  for (let step = 0; step < 16; step++) {
    if (snare[step]) effective[step] = LEVEL.FORBIDDEN;
  }

  return effective;
}

function kickSpacingAllows(hits, step) {
  const on = i => i >= 0 && i < 16 && hits[i];

  // Never create a 3-hit run inside the bar.
  if (on(step - 2) && on(step - 1)) return false;
  if (on(step - 1) && on(step + 1)) return false;
  if (on(step + 1) && on(step + 2)) return false;

  // If K . K already exists, the middle gap stays empty.
  if (on(step - 1) && on(step + 1)) return false;

  return true;
}

function buildPhrase(type, tableName, barIndex = 0, previousBar = null) {
  const config = PROFILE[type];
  const density = rollDensity(config);
  const shapeOrder = rollShapeOrder(config);
  const sourceTable = TABLES[type][tableName];
  const table = type === "kick"
    ? applyKickForbiddenMap(sourceTable, barIndex)
    : sourceTable.slice();

  const hits = Array(16).fill(false);

  const candidates = table.map((priority, step) => ({
    step,
    priority,
    shapePriority: stepShapePriority(step, config, shapeOrder),
    randomOrder: Math.random()
  }));

  // A = step priority, B = shape priority, C = random tie-break.
  candidates.sort((a,b) =>
    b.priority - a.priority ||
    a.shapePriority - b.shapePriority ||
    a.randomOrder - b.randomOrder
  );

  let count = 0;

  for (const candidate of candidates) {
    if (candidate.priority === LEVEL.FORBIDDEN) continue;
    if (count >= density.max) break;

    if (type === "kick") {
      if (!kickSpacingAllows(hits, candidate.step)) continue;

      // Normal phrase boundaries obey the same no-3-hit-run rule.
      // This does NOT wrap the last loop bar back to Bar 1; that exception
      // belongs to later turnaround/mutation logic.
      if (previousBar && candidate.step <= 1) {
        const p14 = !!previousBar[14];
        const p15 = !!previousBar[15];

        // ... K K | K ... would make three consecutive primary kicks.
        if (candidate.step === 0 && p14 && p15) continue;

        // ... . K | K K ... would also make three across the boundary
        // once step 0 is already active in this bar.
        if (candidate.step === 1 && p15 && hits[0]) continue;
      }
    }

    const chance = effectiveStepChance(
      candidate.priority,
      candidate.shapePriority,
      config
    );

    const passed =
      candidate.priority === LEVEL.ANCHOR ||
      Math.random() < chance;

    if (passed) {
      hits[candidate.step] = true;
      count++;
    }
  }

  return {
    hits,
    densityName: density.label.toLowerCase(),
    densityMax: density.max,
    shapeOrder
  };
}

function chooseTopology() {
  return weightedChoice([
    ["A-B-A′-B′", 0.62],
    ["A-A′-A″-A‴", 0.28],
    ["A-A′-B-B′", 0.10]
  ]);
}

function densityLabelFromCount(type, count) {
  const profile = PROFILE[type];

  // Kick now uses densityRanges rather than the older densityCeilings array.
  const entries = (profile.densityRanges || profile.densityCeilings || [])
    .slice()
    .sort((a,b) => a.max - b.max);

  if (!entries.length) return "Base";

  for (const entry of entries) {
    if (count <= entry.max) return entry.label;
  }

  return entries[entries.length - 1].label;
}

function barMeta(role, type, hits, baseMeta, turnaround = false) {
  return {
    role,
    densityName: densityLabelFromCount(type, hits.filter(Boolean).length).toLowerCase(),
    densityMax: baseMeta.densityMax,
    actualHits: hits.filter(Boolean).length,
    shapeOrder: baseMeta.shapeOrder.slice(),
    turnaround
  };
}


function cloneHits(hits) {
  return hits.slice();
}

function countHits(hits, start = 0, end = 16) {
  let count = 0;
  for (let i = start; i < end; i++) if (hits[i]) count++;
  return count;
}

function derivedMatchedTable(parentHits, originalTable, start = 0, end = 16) {
  const table = Array(16).fill(LEVEL.FORBIDDEN);

  for (let step = start; step < end; step++) {
    if (parentHits[step]) {
      table[step] = LEVEL.MOSTLY;
      continue;
    }

    const original = originalTable[step];

    if (original === LEVEL.MOSTLY) table[step] = LEVEL.SOMETIMES;
    else if (original === LEVEL.SOMETIMES) table[step] = LEVEL.SOMETIMES;
    else if (original === LEVEL.RARELY) table[step] = LEVEL.RARELY;
    else if (original === LEVEL.ANCHOR) table[step] = LEVEL.SOMETIMES;
    else table[step] = LEVEL.FORBIDDEN;
  }

  return table;
}

function buildMatchedFromTable(type, table, maxHits, start = 0, end = 16) {
  const config = PROFILE[type];
  const hits = Array(16).fill(false);

  const candidates = [];
  for (let step = start; step < end; step++) {
    const priority = table[step];
    if (priority === LEVEL.FORBIDDEN) continue;

    candidates.push({
      step,
      priority,
      randomOrder: Math.random()
    });
  }

  candidates.sort((a,b) =>
    b.priority - a.priority ||
    a.randomOrder - b.randomOrder
  );

  let count = 0;

  for (const candidate of candidates) {
    if (count >= maxHits) break;

    let chance = 0;
    if (candidate.priority === LEVEL.MOSTLY) chance = config.stepChance.mostly;
    else if (candidate.priority === LEVEL.SOMETIMES) chance = config.stepChance.sometimes;
    else if (candidate.priority === LEVEL.RARELY) chance = config.stepChance.rarely;
    else if (candidate.priority === LEVEL.ANCHOR) chance = 1;

    if (Math.random() < chance) {
      hits[candidate.step] = true;
      count++;
    }
  }

  return hits;
}

function mutationMatched(type, parentHits, originalTable) {
  const table = derivedMatchedTable(parentHits, originalTable);
  return buildMatchedFromTable(type, table, countHits(parentHits));
}

function mutationBackHalfFront(type, parentHits, originalTable) {
  const result = Array(16).fill(false);

  for (let i = 0; i < 8; i++) {
    result[i] = parentHits[i + 8];
  }

  const table = derivedMatchedTable(parentHits, originalTable, 8, 16);
  const rerolled = buildMatchedFromTable(
    type,
    table,
    countHits(parentHits, 8, 16),
    8,
    16
  );

  for (let i = 8; i < 16; i++) result[i] = rerolled[i];
  return result;
}

function mutationFrontHalfBack(type, parentHits, originalTable) {
  const result = Array(16).fill(false);

  for (let i = 0; i < 8; i++) {
    result[i + 8] = parentHits[i];
  }

  const table = derivedMatchedTable(parentHits, originalTable, 0, 8);
  const rerolled = buildMatchedFromTable(
    type,
    table,
    countHits(parentHits, 0, 8),
    0,
    8
  );

  for (let i = 0; i < 8; i++) result[i] = rerolled[i];
  return result;
}

function quarterRange(index) {
  return [index * 4, index * 4 + 4];
}

function quarterCounts(hits) {
  return [0,1,2,3].map(q => {
    const [start,end] = quarterRange(q);
    return countHits(hits, start, end);
  });
}

function chooseAddCandidate(type, hits, originalTable, allowedSteps, baseMeta = null) {
  const config = PROFILE[type];
  const candidates = [];

  for (const step of allowedSteps) {
    if (hits[step]) continue;

    const priority = originalTable[step];
    if (priority === LEVEL.FORBIDDEN) continue;

    let shapePriority = 1;
    if (baseMeta?.shapeOrder) {
      shapePriority = stepShapePriority(step, config, baseMeta.shapeOrder);
    }

    candidates.push({
      step,
      priority,
      chance: effectiveStepChance(priority, shapePriority, config),
      randomOrder: Math.random()
    });
  }

  candidates.sort((a,b) =>
    b.priority - a.priority ||
    a.randomOrder - b.randomOrder
  );

  for (const candidate of candidates) {
    if (type === "kick" && !kickSpacingAllows(hits, candidate.step)) continue;
    if (Math.random() < candidate.chance) return candidate.step;
  }

  return null;
}

function chooseRemoveCandidate(type, hits, originalTable, allowedSteps, baseMeta = null, preferLeastShape = false) {
  const candidates = [];

  for (const step of allowedSteps) {
    if (!hits[step]) continue;

    let shapePriority = 1;
    if (baseMeta?.shapeOrder) {
      shapePriority = stepShapePriority(step, PROFILE[type], baseMeta.shapeOrder);
    }

    candidates.push({
      step,
      originalPriority: originalTable[step],
      shapePriority,
      randomOrder: Math.random()
    });
  }

  if (!candidates.length) return null;

  candidates.sort((a,b) => {
    if (preferLeastShape && a.shapePriority !== b.shapePriority) {
      return b.shapePriority - a.shapePriority;
    }
    return a.originalPriority - b.originalPriority || a.randomOrder - b.randomOrder;
  });

  return candidates[0].step;
}

function mutationDensityPlusMinus(type, parentHits, originalTable, baseMeta) {
  const result = cloneHits(parentHits);
  const total = countHits(result);

  if (total <= 2) {
    const step = chooseAddCandidate(
      type,
      result,
      originalTable,
      [...Array(16).keys()],
      baseMeta
    );

    if (step === null) return { hits: result, applied: false, detail: "not eligible" };

    result[step] = true;
    return { hits: result, applied: true, detail: "+1" };
  }

  if (total >= 5) {
    const step = chooseRemoveCandidate(
      type,
      result,
      originalTable,
      [...Array(16).keys()],
      baseMeta,
      true
    );

    if (step === null) return { hits: result, applied: false, detail: "not eligible" };

    result[step] = false;
    return { hits: result, applied: true, detail: "-1" };
  }

  return { hits: result, applied: false, detail: "not eligible" };
}

function mutationSwap(parentHits) {
  const counts = quarterCounts(parentHits);
  const blank = counts.map((c,i)=>c===0?i:null).filter(v=>v!==null);
  const nonblank = counts.map((c,i)=>c>0?i:null).filter(v=>v!==null);

  if (!blank.length || !nonblank.length) {
    return { hits: cloneHits(parentHits), applied: false, detail: "not eligible" };
  }

  const qBlank = blank[Math.floor(Math.random()*blank.length)];
  const qFilled = nonblank[Math.floor(Math.random()*nonblank.length)];
  const result = cloneHits(parentHits);

  const [b0,b1] = quarterRange(qBlank);
  const [f0,f1] = quarterRange(qFilled);

  const blankSlice = result.slice(b0,b1);
  const filledSlice = result.slice(f0,f1);

  for (let i=0;i<4;i++) {
    result[b0+i] = filledSlice[i];
    result[f0+i] = blankSlice[i];
  }

  return {
    hits: result,
    applied: true,
    detail: `Q${qFilled+1} ↔ Q${qBlank+1}`
  };
}

function mutationShapeCorrection(type, parentHits, originalTable, baseMeta, direction = "balance") {
  const result = cloneHits(parentHits);
  const counts = quarterCounts(result);

  let fromQ;
  let toQ;

  if (direction === "front") {
    const frontQs = [0,1];
    const backQs = [2,3];
    fromQ = backQs.slice().sort((a,b)=>counts[b]-counts[a])[0];
    toQ = frontQs.slice().sort((a,b)=>counts[a]-counts[b])[0];
  } else if (direction === "back") {
    const frontQs = [0,1];
    const backQs = [2,3];
    fromQ = frontQs.slice().sort((a,b)=>counts[b]-counts[a])[0];
    toQ = backQs.slice().sort((a,b)=>counts[a]-counts[b])[0];
  } else {
    fromQ = [0,1,2,3].slice().sort((a,b)=>counts[b]-counts[a])[0];
    toQ = [0,1,2,3].slice().sort((a,b)=>counts[a]-counts[b])[0];
  }

  if (fromQ === toQ || counts[fromQ] === 0) {
    return { hits: result, applied: false, detail: "not eligible" };
  }

  const [fromStart, fromEnd] = quarterRange(fromQ);
  const [toStart, toEnd] = quarterRange(toQ);

  const removeStep = chooseRemoveCandidate(
    type,
    result,
    originalTable,
    Array.from({length:fromEnd-fromStart},(_,i)=>fromStart+i),
    baseMeta,
    true
  );

  if (removeStep === null) {
    return { hits: result, applied: false, detail: "no removable note" };
  }

  result[removeStep] = false;

  const addStep = chooseAddCandidate(
    type,
    result,
    originalTable,
    Array.from({length:toEnd-toStart},(_,i)=>toStart+i),
    baseMeta
  );

  if (addStep === null) {
    result[removeStep] = true;
    return { hits: result, applied: false, detail: "no legal add" };
  }

  result[addStep] = true;

  return {
    hits: result,
    applied: true,
    detail: `${direction}: Q${fromQ+1} → Q${toQ+1}`
  };
}

function samePattern(a,b) {
  return a.every((v,i)=>v===b[i]);
}

function mutatePrimePhrase(type, parentHits, originalTable, baseMeta, role) {
  const options = [];

  if (role === "A′") {
    options.push(["Back Half Front", 0.30]);
    options.push(["Matched", 0.30]);
    options.push(["Density +/-1", 0.15]);
    options.push(["Swap", 0.10]);
    options.push(["Shape Correction", 0.15]);
  } else if (role === "A‴") {
    options.push(["Front Half Back", 0.30]);
    options.push(["Matched", 0.30]);
    options.push(["Density +/-1", 0.15]);
    options.push(["Swap", 0.10]);
    options.push(["Shape Correction", 0.15]);
  } else {
    options.push(["Matched", 0.40]);
    options.push(["Density +/-1", 0.20]);
    options.push(["Swap", 0.15]);
    options.push(["Shape Correction", 0.25]);
  }

  for (let attempt = 0; attempt < 8; attempt++) {
    const mutation = weightedChoice(options);
    let result = null;
    let detail = "";

    if (mutation === "Matched") {
      result = mutationMatched(type, parentHits, originalTable);
    }

    else if (mutation === "Back Half Front") {
      result = mutationBackHalfFront(type, parentHits, originalTable);
    }

    else if (mutation === "Front Half Back") {
      result = mutationFrontHalfBack(type, parentHits, originalTable);
    }

    else if (mutation === "Density +/-1") {
      const out = mutationDensityPlusMinus(type, parentHits, originalTable, baseMeta);
      if (!out.applied) continue;
      result = out.hits;
      detail = out.detail;

      if (Math.random() < 0.35) {
        const matched = mutationMatched(type, result, originalTable);
        if (!samePattern(matched, result)) {
          result = matched;
          detail += " + Matched";
        }
      }
    }

    else if (mutation === "Swap") {
      const out = mutationSwap(parentHits);
      if (!out.applied) continue;
      result = out.hits;
      detail = out.detail;
    }

    else if (mutation === "Shape Correction") {
      const direction = weightedChoice([
        ["balance", 0.40],
        ["front", 0.30],
        ["back", 0.30]
      ]);

      const out = mutationShapeCorrection(
        type,
        parentHits,
        originalTable,
        baseMeta,
        direction
      );

      if (!out.applied) continue;
      result = out.hits;
      detail = out.detail;
    }

    if (!result || samePattern(result, parentHits)) continue;

    return {
      hits: result,
      mutation: detail ? `${mutation} (${detail})` : mutation
    };
  }

  return {
    hits: cloneHits(parentHits),
    mutation: "No Change"
  };
}


function chooseLowestPriorityStep(steps, priorityTable) {
  if (!steps.length) return null;

  // Internal priority numbers are inverted relative to the user-facing map:
  // 4 Always, 3 Mostly, 2 Sometimes, 1 Rarely, 0 Forbidden.
  // Lowest musical priority therefore means the smallest internal number.
  let lowest = Infinity;

  for (const step of steps) {
    lowest = Math.min(lowest, priorityTable[step]);
  }

  const tied = steps.filter(step => priorityTable[step] === lowest);
  return tied[Math.floor(Math.random() * tied.length)];
}

function removeTripleRuns(hits, priorityTable) {
  const result = hits.slice();

  // Repeat until no run of 3+ remains. This also safely handles 4+ runs.
  let changed = true;

  while (changed) {
    changed = false;

    for (let start = 0; start <= 13; start++) {
      if (result[start] && result[start + 1] && result[start + 2]) {
        const removeStep = chooseLowestPriorityStep(
          [start, start + 1, start + 2],
          priorityTable
        );

        if (removeStep !== null) {
          result[removeStep] = false;
          changed = true;
          break;
        }
      }
    }
  }

  return result;
}

function validateKickPhrase(hits, priorityTable) {
  return removeTripleRuns(hits, priorityTable);
}

function validatePrimeDifference({
  type,
  role,
  parentHits,
  candidateHits,
  originalTable,
  baseMeta,
  earlierBars
}) {
  let candidate = candidateHits.slice();
  let mutationName = null;

  const matchesEarlier = hits =>
    earlierBars.some(existing => samePattern(existing, hits));

  // If it duplicates any earlier phrase, recreate the later prime.
  // We allow several attempts because mutation eligibility can be narrow.
  for (let attempt = 0; attempt < 12 && matchesEarlier(candidate); attempt++) {
    const rerolled = mutatePrimePhrase(
      type,
      parentHits,
      originalTable,
      baseMeta,
      role
    );

    candidate = rerolled.hits.slice();
    mutationName = rerolled.mutation;

    if (type === "kick") {
      candidate = validateKickPhrase(candidate, originalTable);
    }
  }

  return {
    hits: candidate,
    mutation: mutationName
  };
}

function validateBaseOrPrime(type, hits, priorityTable) {
  if (type !== "kick") return hits.slice();
  return validateKickPhrase(hits, priorityTable);
}


function rollSnareHalf() { return Math.random() < 0.5 ? "front" : "back"; }

function buildSnarePhrase(tableName, barIndex = 0) {
  const table = TABLES.snare[tableName].slice();
  const maxHits = tableName === "A" ? PROFILE.snare.AMax : PROFILE.snare.BMax;
  const preferredHalf = rollSnareHalf();
  const hits = Array(16).fill(false);
  const kickBar = LAST_GENERATED.kick?.bars?.[barIndex];

  // Hampton overlap rule:
  // when generating Snare, every active Kick step becomes Forbidden first.
  if (kickBar) {
    for (let i = 0; i < 16; i++) {
      if (kickBar[i]) table[i] = LEVEL.FORBIDDEN;
    }
  }
  const candidates = table.map((priority,step)=>({
    step, priority,
    halfPriority: preferredHalf === "front" ? (step<8?1:2) : (step>=8?1:2),
    randomOrder: Math.random()
  })).sort((a,b)=>b.priority-a.priority || a.halfPriority-b.halfPriority || a.randomOrder-b.randomOrder);
  let count=0;
  for (const c of candidates) {
    if (c.priority===LEVEL.FORBIDDEN || count>=maxHits) continue;
    let chance=0;
    if (c.priority===LEVEL.ANCHOR) chance=1;
    else if (c.priority===LEVEL.MOSTLY) chance=PROFILE.snare.stepChance.mostly;
    else if (c.priority===LEVEL.SOMETIMES) chance=PROFILE.snare.stepChance.sometimes;
    else if (c.priority===LEVEL.RARELY) chance=PROFILE.snare.stepChance.rarely;
    if (c.priority!==LEVEL.ANCHOR && c.halfPriority===2) chance=Math.max(0,chance-.10);
    if (Math.random()<chance) { hits[c.step]=true; count++; }
  }
  return {hits,densityMax:maxHits,actualHits:count,preferredHalf};
}

function mutateSnareHalf(parentHits, originalTable, preferredHalf) {
  const result=parentHits.slice();
  const start=preferredHalf==="front"?0:8, end=start+8;
  const table=derivedMatchedTable(parentHits, originalTable, start, end);
  const rerolled=buildMatchedFromTable("snare", table, countHits(parentHits,start,end), start, end);
  for (let i=start;i<end;i++) result[i]=rerolled[i];
  if (samePattern(result,parentHits)) {
    const empty=[], active=[];
    for (let i=start;i<end;i++) {
      if (result[i]) active.push(i);
      else if (originalTable[i]!==LEVEL.FORBIDDEN) empty.push(i);
    }
    if (empty.length) result[empty[Math.floor(Math.random()*empty.length)]]=true;
    else if (active.length>1) result[active[Math.floor(Math.random()*active.length)]]=false;
  }
  return result;
}

function rollHatDensity() {
  let r=Math.random(), c=0;
  for (const x of PROFILE.hat.densityRanges) {
    c+=x.chance;
    if (r<=c) return {label:x.label,target:randInt(x.min,x.max)};
  }
  const x=PROFILE.hat.densityRanges.at(-1); return {label:x.label,target:randInt(x.min,x.max)};
}
function uniqueQuarterDistributions(total) {
  const out=[];
  for(let a=0;a<=4;a++) for(let b=a;b<=4;b++) for(let c=b;c<=4;c++) for(let d=c;d<=4;d++) if(a+b+c+d===total) out.push([a,b,c,d]);
  return out;
}
function shuffle4(v){ const a=v.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]];} return a; }
function buildHatPhrase(tableName) {
  const density=rollHatDensity();
  const combos=uniqueQuarterDistributions(density.target);
  const quarterTargets=shuffle4(combos[Math.floor(Math.random()*combos.length)]);
  const table=TABLES.hat[tableName], hits=Array(16).fill(false);
  for(let q=0;q<4;q++){
    const target=quarterTargets[q]; if(!target) continue;
    const start=q*4;
    const candidates=[];
    for(let step=start;step<start+4;step++) candidates.push({step,priority:table[step],randomOrder:Math.random()});
    candidates.sort((a,b)=>b.priority-a.priority || a.randomOrder-b.randomOrder);
    let placed=0;
    for(const c of candidates){
      if(placed>=target) break;
      let chance=c.priority===LEVEL.ANCHOR?1:c.priority===LEVEL.MOSTLY?PROFILE.hat.stepChance.mostly:c.priority===LEVEL.SOMETIMES?PROFILE.hat.stepChance.sometimes:c.priority===LEVEL.RARELY?PROFILE.hat.stepChance.rarely:0;
      if(Math.random()<chance){hits[c.step]=true;placed++;}
    }
  }
  return {hits,densityName:density.label.toLowerCase(),densityMax:density.target,actualHits:countHits(hits),quarterTargets};
}

function generateKickExisting(topology) {
  const type = "kick";
  const tableA = TABLES[type].A;
  const tableB = TABLES[type].B;

  const Araw = buildPhrase(type, "A", 0);
  const A = {
    ...Araw,
    hits: validateBaseOrPrime(type, Araw.hits, tableA)
  };

  let bars;
  let metas;

  if (topology === "A-B-A′-B′") {
    const Braw = buildPhrase(type, "B", 1, type === "kick" ? A.hits : null);
    const B = {
      ...Braw,
      hits: validateBaseOrPrime(type, Braw.hits, tableB)
    };

    let A1 = mutatePrimePhrase(type, A.hits, tableA, A, "A′");
    A1.hits = validateBaseOrPrime(type, A1.hits, tableA);

    const A1check = validatePrimeDifference({
      type,
      role: "A′",
      parentHits: A.hits,
      candidateHits: A1.hits,
      originalTable: tableA,
      baseMeta: A,
      earlierBars: [A.hits, B.hits]
    });

    if (A1check.mutation) A1.mutation = A1check.mutation;
    A1.hits = A1check.hits;

    let B1 = mutatePrimePhrase(type, B.hits, tableB, B, "B′");
    B1.hits = validateBaseOrPrime(type, B1.hits, tableB);

    const B1check = validatePrimeDifference({
      type,
      role: "B′",
      parentHits: B.hits,
      candidateHits: B1.hits,
      originalTable: tableB,
      baseMeta: B,
      earlierBars: [A.hits, B.hits, A1.hits]
    });

    if (B1check.mutation) B1.mutation = B1check.mutation;
    B1.hits = B1check.hits;

    bars = [A.hits, B.hits, A1.hits, B1.hits];

    metas = [
      { role:"A", densityName:A.densityName, densityMax:A.densityMax, actualHits:countHits(A.hits), shapeOrder:A.shapeOrder.slice(), mutation:"Base" },
      { role:"B", densityName:B.densityName, densityMax:B.densityMax, actualHits:countHits(B.hits), shapeOrder:B.shapeOrder.slice(), mutation:"Base" },
      { ...barMeta("A′", type, A1.hits, A), mutation:A1.mutation },
      { ...barMeta("B′", type, B1.hits, B, true), mutation:B1.mutation }
    ];
  }

  else if (topology === "A-A′-B-B′") {
    let A1 = mutatePrimePhrase(type, A.hits, tableA, A, "A′");
    A1.hits = validateBaseOrPrime(type, A1.hits, tableA);

    const A1check = validatePrimeDifference({
      type,
      role: "A′",
      parentHits: A.hits,
      candidateHits: A1.hits,
      originalTable: tableA,
      baseMeta: A,
      earlierBars: [A.hits]
    });

    if (A1check.mutation) A1.mutation = A1check.mutation;
    A1.hits = A1check.hits;

    const Braw = buildPhrase(type, "B", 2);
    const B = {
      ...Braw,
      hits: validateBaseOrPrime(type, Braw.hits, tableB)
    };

    let B1 = mutatePrimePhrase(type, B.hits, tableB, B, "B′");
    B1.hits = validateBaseOrPrime(type, B1.hits, tableB);

    const B1check = validatePrimeDifference({
      type,
      role: "B′",
      parentHits: B.hits,
      candidateHits: B1.hits,
      originalTable: tableB,
      baseMeta: B,
      earlierBars: [A.hits, A1.hits, B.hits]
    });

    if (B1check.mutation) B1.mutation = B1check.mutation;
    B1.hits = B1check.hits;

    bars = [A.hits, A1.hits, B.hits, B1.hits];

    metas = [
      { role:"A", densityName:A.densityName, densityMax:A.densityMax, actualHits:countHits(A.hits), shapeOrder:A.shapeOrder.slice(), mutation:"Base" },
      { ...barMeta("A′", type, A1.hits, A), mutation:A1.mutation },
      { role:"B", densityName:B.densityName, densityMax:B.densityMax, actualHits:countHits(B.hits), shapeOrder:B.shapeOrder.slice(), mutation:"Base" },
      { ...barMeta("B′", type, B1.hits, B, true), mutation:B1.mutation }
    ];
  }

  else {
    let A1 = mutatePrimePhrase(type, A.hits, tableA, A, "A′");
    A1.hits = validateBaseOrPrime(type, A1.hits, tableA);

    let checked = validatePrimeDifference({
      type,
      role: "A′",
      parentHits: A.hits,
      candidateHits: A1.hits,
      originalTable: tableA,
      baseMeta: A,
      earlierBars: [A.hits]
    });

    if (checked.mutation) A1.mutation = checked.mutation;
    A1.hits = checked.hits;

    let A2 = mutatePrimePhrase(type, A1.hits, tableA, A, "A″");
    A2.hits = validateBaseOrPrime(type, A2.hits, tableA);

    checked = validatePrimeDifference({
      type,
      role: "A″",
      parentHits: A1.hits,
      candidateHits: A2.hits,
      originalTable: tableA,
      baseMeta: A,
      earlierBars: [A.hits, A1.hits]
    });

    if (checked.mutation) A2.mutation = checked.mutation;
    A2.hits = checked.hits;

    let A3 = mutatePrimePhrase(type, A2.hits, tableA, A, "A‴");
    A3.hits = validateBaseOrPrime(type, A3.hits, tableA);

    checked = validatePrimeDifference({
      type,
      role: "A‴",
      parentHits: A2.hits,
      candidateHits: A3.hits,
      originalTable: tableA,
      baseMeta: A,
      earlierBars: [A.hits, A1.hits, A2.hits]
    });

    if (checked.mutation) A3.mutation = checked.mutation;
    A3.hits = checked.hits;

    bars = [A.hits, A1.hits, A2.hits, A3.hits];

    metas = [
      { role:"A", densityName:A.densityName, densityMax:A.densityMax, actualHits:countHits(A.hits), shapeOrder:A.shapeOrder.slice(), mutation:"Base" },
      { ...barMeta("A′", type, A1.hits, A), mutation:A1.mutation },
      { ...barMeta("A″", type, A2.hits, A), mutation:A2.mutation },
      { ...barMeta("A‴", type, A3.hits, A, true), mutation:A3.mutation }
    ];
  }

  return { topology, bars, metas };
}

function generate(type) {
  const topology=chooseTopology();
  if(type==="kick") return generateKickExisting(topology);

  if(type==="snare"){
    const A=buildSnarePhrase("A",0), B=buildSnarePhrase("B",1);
    const meta=(role,obj,hits,mutation)=>({role,densityMax:obj.densityMax,actualHits:countHits(hits),half:obj.preferredHalf,mutation});
    if(topology==="A-B-A′-B′"){
      const A1=mutateSnareHalf(A.hits,TABLES.snare.A,A.preferredHalf), B1=mutateSnareHalf(B.hits,TABLES.snare.B,B.preferredHalf);
      return {topology,bars:[A.hits,B.hits,A1,B1],metas:[meta("A",A,A.hits,"Base"),meta("B",B,B.hits,"Base"),meta("A′",A,A1,`Matched ${A.preferredHalf} half`),meta("B′",B,B1,`Matched ${B.preferredHalf} half`)]};
    }
    if(topology==="A-A′-B-B′"){
      const A1=mutateSnareHalf(A.hits,TABLES.snare.A,A.preferredHalf), B1=mutateSnareHalf(B.hits,TABLES.snare.B,B.preferredHalf);
      return {topology,bars:[A.hits,A1,B.hits,B1],metas:[meta("A",A,A.hits,"Base"),meta("A′",A,A1,`Matched ${A.preferredHalf} half`),meta("B",B,B.hits,"Base"),meta("B′",B,B1,`Matched ${B.preferredHalf} half`)]};
    }
    const A1=mutateSnareHalf(A.hits,TABLES.snare.A,A.preferredHalf), A2=mutateSnareHalf(A1,TABLES.snare.A,A.preferredHalf), A3=mutateSnareHalf(A2,TABLES.snare.A,A.preferredHalf);
    return {topology,bars:[A.hits,A1,A2,A3],metas:[meta("A",A,A.hits,"Base"),meta("A′",A,A1,`Matched ${A.preferredHalf} half`),meta("A″",A,A2,`Matched ${A.preferredHalf} half`),meta("A‴",A,A3,`Matched ${A.preferredHalf} half`)]};
  }

  const A=buildHatPhrase("A"), B=buildHatPhrase("B");
  const hm=(role,x,mutation)=>({role,densityName:x.densityName,densityMax:x.densityMax,actualHits:x.actualHits,quarterTargets:x.quarterTargets,mutation});
  if(topology==="A-B-A′-B′"){
    const A1=buildHatPhrase("A"), B1=buildHatPhrase("B");
    return {topology,bars:[A.hits,B.hits,A1.hits,B1.hits],metas:[hm("A",A,"Base"),hm("B",B,"Base"),hm("A′",A1,"Distribution reroll"),hm("B′",B1,"Distribution reroll")]};
  }
  if(topology==="A-A′-B-B′"){
    const A1=buildHatPhrase("A"), B1=buildHatPhrase("B");
    return {topology,bars:[A.hits,A1.hits,B.hits,B1.hits],metas:[hm("A",A,"Base"),hm("A′",A1,"Distribution reroll"),hm("B",B,"Base"),hm("B′",B1,"Distribution reroll")]};
  }
  const A1=buildHatPhrase("A"),A2=buildHatPhrase("A"),A3=buildHatPhrase("A");
  return {topology,bars:[A.hits,A1.hits,A2.hits,A3.hits],metas:[hm("A",A,"Base"),hm("A′",A1,"Distribution reroll"),hm("A″",A2,"Distribution reroll"),hm("A‴",A3,"Distribution reroll")]};
}

  function setExistingBars(type, bars) {
    if (!["kick", "snare", "hat"].includes(type)) return;
    LAST_GENERATED[type] = bars
      ? { topology: "existing", bars: bars.map(bar => bar.slice()), metas: [] }
      : null;
  }

  function resetExisting() {
    LAST_GENERATED.kick = null;
    LAST_GENERATED.snare = null;
    LAST_GENERATED.hat = null;
  }

  return Object.freeze({
    generate,
    setExistingBars,
    resetExisting,
  });
})();
