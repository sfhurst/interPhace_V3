// Build 178 V4 melody generation and workspace mutation.
const arpGenerateSources = new Map();
const pickArpValue = (values) => values[Math.floor(Math.random() * values.length)];
const clampArpValue = (value, min, max) => Math.max(min, Math.min(max, value));
const cloneRealB2Grid = (grid) => Array.from({ length: ARP_PATTERN_STEPS }, (_, index) => grid[index] ?? "");

function generateArpMelody(page, phrase) {
  // Use populated source bars only. Empty workspaces leave the board intact.
  const options=[];
  for(let a=1;a<=4;a++){
    const score=ideaScore(a);
    for(let t=0;t<ideaSize();t+=16){
      if(["melody","harmony"].some(k=>score[k].some(e=>e.notes.length&&e.t>=t&&e.t<t+16)))
        options.push({a,bar:1+t/16});
    }
  }
  if(!options.length)return;
  resetArpPage(page,1,phrase);
  for(let t=0;t<visibleBars()*16;t+=16){
    const {a,bar}=pickArpValue(options);
    placeArrangement(phrase,t,a,a,bar,16);
  }
  renderGrid(page);
  playback.refreshArpCache();
  queueProjectSave();
}

function generateArpWorkspace(page) {
  const source = arpGenerateSources.get(page.location) ?? readArpPattern(page);
  if (!source.some(Boolean)) return;
  arpGenerateSources.set(page.location, source);
  const style = parameterState["style.arp"] ?? "sparse";
  const pattern = (ARP_PATTERN_MUTATORS[style] ?? shuffleStyle)(source);
  gridState.set(arpCanonicalKey(page), pattern);
  writeArpPattern(page, pattern);
}

function generateArpVariation(page, phrase, channel) {
  const notes = Array.from({ length: visibleBars() * STEPS_PER_BAR }, (_, time) => {
    const slot = arpMelodySlot(time);
    const degrees = readArpDegrees(phrase, slot);
    return { time, slot, degrees };
  }).filter(({ degrees }) => degrees.some(formatArpStep));

  if (channel === "volume") {
    notes.forEach(({ time, slot }, index) => {
      if (index === 0 || time - notes[index - 1].time >= 4) return;
      gridState.set(`${gridStateKey(page, slot)}:volume`, 85 + Math.floor(Math.random() * 16));
    });
  } else {
    const candidatesByBar = Array.from({ length: visibleBars() }, () => []);
    const protectedBars = new Set();
    notes.forEach(({ time, slot, degrees }, index) => {
      const previous = notes[index - 1];
      const following = notes[index + 1];
      const eligible = degrees.length === 1 && previous && following
        && time - previous.time < 4 && following.time - time < 4;
      const bar = Math.floor(time / 16);
      const key = gridStateKey(page, slot);
      const saved = `${key}:chanceBeforeGenerate`;
      const chance = `${key}:chance`;
      if (gridState.has(saved)) {
        if (!eligible) {
          protectedBars.add(bar);
          return;
        }
        const previousChance = gridState.get(saved);
        if (previousChance === null) gridState.delete(chance);
        else gridState.set(chance, previousChance);
        gridState.delete(saved);
      }
      if (eligible) candidatesByBar[bar].push({ key, repeated: [previous, following].some(
        (neighbor) => neighbor.degrees.includes(degrees[0])
      ) });
    });

    candidatesByBar.forEach((candidates, bar) => {
      if (!candidates.length || protectedBars.has(bar)) return;
      const repeated = candidates.filter((note) => note.repeated);
      const { key } = pickArpValue(repeated.length ? repeated : candidates);
      gridState.set(`${key}:chanceBeforeGenerate`, gridState.get(`${key}:chance`) ?? null);
      gridState.set(`${key}:chance`, 90 + Math.floor(Math.random() * 9));
    });
  }
  renderGrid(page);
}

function mapArpToken(raw, mapper) {
  const text = String(raw ?? "");
  if (!text || text === "=") return text;
  return text.split(",").map(part => {
    const token = part.trim();
    if (!token) return "";
    const match = token.match(/^([1-7])([↓↑]?)$/);
    if (!match) return token;
    return mapper(Number(match[1]), match[2] || "");
  }).join(",");
}

function arpActiveEvents(grid) {
  return Array.from({ length: ARP_PATTERN_STEPS }, (_, index) => {
    const value = String(grid?.[index] ?? "").trim();
    return value ? { index, value } : null;
  }).filter(Boolean);
}

function normalizeStyleGrid(grid) {
  const out = cloneRealB2Grid(grid);
  const first = out.findIndex(value => String(value ?? "").trim() !== "");
  if (first <= 0) return out;
  const normalized = Array(ARP_PATTERN_STEPS).fill("");
  for (let i = first; i < ARP_PATTERN_STEPS; i += 1) normalized[i - first] = out[i];
  return normalized;
}

function randomSourceCell(events, minLength, maxLength) {
  if (!events.length) return [];
  const maximum = Math.min(maxLength, events.length);
  const minimum = Math.min(minLength, maximum);
  const length = minimum + Math.floor(Math.random() * Math.max(1, maximum - minimum + 1));
  const start = Math.floor(Math.random() * Math.max(1, events.length - length + 1));
  return events.slice(start, start + length).map(event => event.value);
}

function placeStyleCell(target, cell, start, spacing = 1) {
  cell.forEach((value, offset) => {
    const index = start + offset * spacing;
    if (index >= 0 && index < ARP_PATTERN_STEPS && value) target[index] = value;
  });
}

function sparseStyle(source) {
  const events = arpActiveEvents(source);
  if (!events.length) return cloneRealB2Grid(source);
  const out = Array(ARP_PATTERN_STEPS).fill("");
  const action = pickArpValue(["thin","islands","extract","answer","trail"]);

  if (action === "thin") {
    const count = Math.min(events.length, pickArpValue([4,5,6,7,8]));
    const picks = [events[0]];
    const pool = events.slice(1);
    while (picks.length < count && pool.length) picks.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
    picks.forEach(event => { out[event.index] = event.value; });
  } else if (action === "islands") {
    const starts = pickArpValue([[0,10,24],[0,14,27],[0,18,28]]);
    starts.forEach((start,i) => placeStyleCell(out, randomSourceCell(events, i===0?2:1, 3), start));
  } else if (action === "extract") {
    placeStyleCell(out, randomSourceCell(events,2,4),0,pickArpValue([1,2]));
    placeStyleCell(out, randomSourceCell(events,1,2),pickArpValue([20,24,28]));
  } else if (action === "answer") {
    placeStyleCell(out,randomSourceCell(events,2,4),0);
    placeStyleCell(out,randomSourceCell(events,2,4),pickArpValue([18,22,26]));
  } else {
    [0,8,16,24,31].forEach(target => {
      const nearest=events.reduce((best,event)=>Math.abs(event.index-target)<Math.abs(best.index-target)?event:best,events[0]);
      out[nearest.index]=nearest.value;
    });
  }
  return normalizeStyleGrid(out);
}

function repeatStyle(source) {
  const events=arpActiveEvents(source);
  if (!events.length) return cloneRealB2Grid(source);
  const out=Array(ARP_PATTERN_STEPS).fill("");
  const action=pickArpValue(["one","two","three","change","break","octave"]);
  const cell=randomSourceCell(events, action==="one"||action==="octave"?1:2, action==="three"?3:2);
  const base=cell.length?cell:[events[0].value];
  const spacing=pickArpValue([2,2,4]);

  for (let i=0;i<ARP_PATTERN_STEPS;i+=spacing) out[i]=base[(i/spacing)%base.length];

  if (action==="one") {
    for (let i=0;i<ARP_PATTERN_STEPS;i+=spacing) out[i]=base[0];
  } else if (action==="change") {
    const changes=randomSourceCell(events,1,2);
    [pickArpValue([12,16,20]),pickArpValue([26,28,30])].forEach((at,i)=>out[at]=changes[i%changes.length]||base[0]);
  } else if (action==="break") {
    const at=pickArpValue([12,16,20]);
    for(let i=at;i<Math.min(32,at+4);i++)out[i]="";
    placeStyleCell(out,randomSourceCell(events,2,4),at);
  } else if (action==="octave") {
    const at=pickArpValue([12,20,28]);
    out[at]=mapArpToken(base[0],(degree,suffix)=>`${degree}${suffix==="↑"?"":"↑"}`);
  }
  return normalizeStyleGrid(out);
}

function motifStyle(source) {
  const events = arpActiveEvents(source);
  if (!events.length) return cloneRealB2Grid(source);

  const out = Array(ARP_PATTERN_STEPS).fill("");
  const eventCount = Math.min(events.length, pickArpValue([3,4,4,5,5,6]));
  const sourceCell = randomSourceCell(events, eventCount, eventCount);
  const cell = sourceCell.length ? sourceCell.slice() : [events[0].value];

  // Short melodic seed inside steps 1-10 with gaps and occasional adjacent-note bop.
  const shapesByCount = {
    3: [[0,2,5],[0,1,4],[0,3,6],[0,2,8],[0,1,7]],
    4: [[0,2,3,7],[0,1,4,8],[0,3,5,9],[0,2,6,7],[0,1,5,9],[0,3,4,8]],
    5: [[0,1,3,6,9],[0,2,3,7,9],[0,1,5,7,8],[0,3,4,6,9],[0,2,5,6,9]],
    6: [[0,1,3,4,7,9],[0,2,3,5,8,9],[0,1,4,5,7,9],[0,2,4,5,8,9]]
  };
  const positions = pickArpValue(shapesByCount[cell.length] || shapesByCount[3]);

  // One restrained melodic gesture sometimes.
  if (cell.length > 2 && Math.random() < 0.45) {
    const index = 1 + Math.floor(Math.random() * (cell.length - 1));
    const mode = pickArpValue(["neighbor","neighbor","repeat","octave"]);
    if (mode === "neighbor") {
      cell[index] = mapArpToken(cell[index], (degree, suffix) =>
        `${clampArpValue(degree + pickArpValue([-1,1]), 1, 7)}${suffix}`
      );
    } else if (mode === "repeat") {
      cell[index] = cell[Math.max(0, index - 1)];
    } else {
      cell[index] = mapArpToken(cell[index], (degree, suffix) =>
        `${degree}${suffix === "↑" ? "" : "↑"}`
      );
    }
  }

  positions.forEach((position, index) => {
    if (cell[index]) out[position] = cell[index];
  });

  // Motif is deliberately different from Sparse: repeat the entire first
  // 16-step half exactly in steps 17-32.
  for (let index = 0; index < 16; index += 1) {
    out[index + 16] = out[index];
  }

  return normalizeStyleGrid(out);
}


function shuffleStyle(source) {
  const out = cloneRealB2Grid(source);
  const active = arpActiveEvents(source);
  if (!active.length) return out;

  active.forEach((event, eventIndex) => {
    // Most notes change, but not every note has to. Timing is never touched.
    if (Math.random() >= 0.72) return;

    const mode = pickArpValue(["neighbor","neighbor","neighbor","second","repeat","keep","octave"]);
    if (mode === "keep") return;

    if (mode === "repeat" && eventIndex > 0) {
      out[event.index] = active[eventIndex - 1].value;
      return;
    }

    if (mode === "octave") {
      out[event.index] = mapArpToken(event.value, (degree, suffix) =>
        `${degree}${suffix === "↑" ? "" : "↑"}`
      );
      return;
    }

    const distance = mode === "second" ? pickArpValue([-2,2]) : pickArpValue([-1,1]);
    out[event.index] = mapArpToken(event.value, (degree, suffix) =>
      `${clampArpValue(degree + distance, 1, 7)}${suffix}`
    );
  });

  return normalizeStyleGrid(out);
}

function phraseStyle(source) {
  const out=Array(ARP_PATTERN_STEPS).fill("");
  const chunks=[0,8,16,24].map(start=>source.slice(start,start+8));
  const put=(chunk,start)=>chunk.forEach((value,i)=>{if(start+i<ARP_PATTERN_STEPS)out[start+i]=value||"";});
  const vary=chunk=>{
    const next=chunk.slice();
    const active=next.map((v,i)=>String(v??"").trim()?i:-1).filter(i=>i>=0);
    if(active.length){
      const i=pickArpValue(active);
      if(Math.random()<0.5)next[i]="";
      else next[i]=mapArpToken(next[i],(degree,suffix)=>`${clampArpValue(degree+pickArpValue([-1,1]),1,7)}${suffix}`);
    }
    return next;
  };
  const action=pickArpValue(["abab","aaba","aa","swap","rotate","build","strip","return"]);

  if(action==="abab") [chunks[0],chunks[1],chunks[0],vary(chunks[1])].forEach((c,i)=>put(c,i*8));
  else if(action==="aaba") [chunks[0],chunks[0],chunks[1],vary(chunks[0])].forEach((c,i)=>put(c,i*8));
  else if(action==="aa") [chunks[0],vary(chunks[0]),chunks[0],vary(vary(chunks[0]))].forEach((c,i)=>put(c,i*8));
  else if(action==="swap") [chunks[2],chunks[3],chunks[0],chunks[1]].forEach((c,i)=>put(c,i*8));
  else if(action==="rotate") {
    pickArpValue([[1,2,3,0],[2,3,0,1],[0,2,1,3],[3,0,1,2]]).forEach((which,i)=>put(chunks[which],i*8));
  } else if(action==="build") {
    put(chunks[0].map((v,i)=>i<4?v:""),0); put(chunks[0],8); put(chunks[0],16); put(vary(chunks[0]),24);
  } else if(action==="strip") {
    chunks.forEach((c,i)=>put(i===2?c.map((v,j)=>j%2===0?v:""):c,i*8));
  } else {
    put(chunks[0],0); put(chunks[1],8); put(chunks[2],16); put(vary(chunks[0]),24);
  }
  return normalizeStyleGrid(out);
}

const ARP_PATTERN_MUTATORS = {
  sparse: sparseStyle, repeat: repeatStyle, motif: motifStyle, phrase: phraseStyle, shuffle: shuffleStyle
};
