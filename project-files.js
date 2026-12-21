const PROJECT_FILE_SCHEMA = "interPhace.project";
const PATCH_FILE_SCHEMA = "interPhace.patch";
const PROJECT_FILE_VERSION = 4;
const PATCH_FILE_VERSION = 1;
const WORKING_PROJECT_KEY = "interPhace.rebuild.workingProject";
let projectSaveTimer;
let lastSavedProject;
let restoringProject = false;
const PROJECT_FILE_LIMIT = 8 * 1024 * 1024;

function projectFileScope(type) {
  if (typeof type !== "string") return;
  const phaces = { drums: "dP", drone: "dnP", noise: "nP", synth: "sP" };
  if (Object.hasOwn(phaces, type)) {
    const phace = phaces[type];
    return { phace, scope: stateScope(phace) };
  }

  const drum = DRUM_INSTRUMENTS.findIndex(({ name }) => name === type) + 1;
  const prefix = drum ? new RegExp(`^dP-b[1-3]-p${drum}[cvr]?$`)
    : type === "arp" ? /^aP-b2-/
    : type === "melody" ? /^aP-b[13]-/
    : type === "sequencer" ? /^iP-b1-/ : null;
  if (prefix) {
    const recipes = Object.values(DISPLAY_RECIPES).filter(({ location }) => prefix.test(location));
    const locations = new Set(recipes.map(({ location }) => location));
    return {
      scope: {
        recipes,
        parameterKeys: new Set(recipes.flatMap(pageParameterKeys).filter((key) => !drum || key !== "style.drum")),
        ownsGridKey: (key) => locations.has(key.split(":")[0]),
        ownsNavigationKey: () => false
      }
    };
  }
}

function activeProjectLocation() {
  return document.getElementById("ui-shell").dataset.displayLocation;
}

// Detail editors share the parent page's return address, but their edits
// must be saved even if the user never leaves the editor.
function projectReturnLocation() {
  const location = activeProjectLocation();
  return DISPLAY_RECIPES[location]?.parentLocation ?? location;
}

function captureProjectDocument() {
  return {
    schema: PROJECT_FILE_SCHEMA,
    version: PROJECT_FILE_VERSION,
    state: captureSnapshot("iP"),
    snapshots: captureSnapshotBanks(),
    ui: { location: projectReturnLocation(), hexRows: gridRowLabelsHex }
  };
}

function capturePatchDocument(type) {
  const { phace, scope } = projectFileScope(type);
  const state = captureSnapshot(phace, scope);
  // A sequencer patch carries assignments only.
  if (type === "sequencer") state.pageState = {};
  return { schema: PATCH_FILE_SCHEMA, version: PATCH_FILE_VERSION, type, state };
}

async function exportProjectFiles(selected, audio = [], progress = () => {}) {
  const project = captureProjectDocument();
  const files = [{ name: "project.json", data: JSON.stringify(project, null, 2) }];
  for (const type of selected) {
    files.push({ name: `${type}.patch.json`, data: JSON.stringify(capturePatchDocument(type), null, 2) });
  }
  const name = String(project.state.parameters["project.name"] ?? "").trim()
    .replace(/[^a-z0-9_-]+/gi, "-").slice(0, 80).replace(/^-+|-+$/g, "") || "interPhace";
  const synth = audio.includes("synth") ? planSynthKit() : null;
  const melody = audio.includes("melody") ? planMelodyKit(synth) : null;
  const drums = planDrumKit(audio);
  const beds = planBedLoops(audio, drums, melody);
  let count = await exportDrumKit(drums, files, progress);
  for (const bed of beds) {
    files.push(await exportBedLoop(bed, progress));
    count++;
  }
  if (synth) count += await exportSynthKit(synth, files, progress);
  if (melody) count += await exportMelodyKit(melody, files, progress);
  if (count) {
    progress("Packing ZIP");
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  const url = URL.createObjectURL(createStoreZip(files));
  const link = document.getElementById("ui-project-download");
  link.href = url;
  link.download = `${name}.zip`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return count;
}

async function readProjectFile(file) {
  const head = new DataView(await file.slice(0, 4).arrayBuffer());
  const zipped = head.byteLength === 4 && head.getUint32(0, true) === 0x04034b50;
  if (zipped) return {data: await readProjectZip(file), zipped};
  if (file.size > PROJECT_FILE_LIMIT) throw new Error("The project file is too large.");
  const json = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
  return {data: JSON.parse(json), zipped};
}

function openProjectFile() {
  const input = document.getElementById("ui-project-file");
  input.value = "";
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    try {
      const {data, zipped} = await readProjectFile(file);
      importProjectDocument(data, zipped);
    } catch (error) {
      window.alert(`Import failed. ${error.message}`);
    }
  };
  input.click();
}

function fileCheck(condition, field) {
  if (!condition) throw new Error(`Invalid ${field} in the interPhace file.`);
}

function fileRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validSavedLocation(location, phace) {
  return typeof location === "string" && Object.hasOwn(DISPLAY_RECIPES, location) && !DISPLAY_RECIPES[location].parentLocation &&
    (phace ? location.startsWith(`${phace}-b`) : location !== "template-all");
}

function fileSliderCheck(slider, range) {
  const {min, max, step} = range ?? slider;
  // Some factory drum presets use whole milliseconds between slider ticks.
  // Discrete selectors still require whole values, including every grid index.
  return value => Number.isFinite(value) && value >= min && value <= max &&
    (!Number.isInteger(step) || Number.isInteger(value));
}

function validateFileParameters(parameters, recipes, ownsKey = () => true) {
  fileCheck(fileRecord(parameters), "parameters");
  const checks = new Map();
  for (const page of recipes) {
    for (const [key, check] of Object.entries(page.parameterChecks ?? {})) checks.set(key, check);
    for (const slider of page.allSliders ?? page.sliders ?? []) {
      // EQ shares one storage key across ranges. Delay and drawing length
      // keep separate values, so validate both even when one is hidden.
      const range = slider.rangeKey && !slider.alternateKey
        ? slider.ranges[parameters[slider.rangeKey] ?? slider.rangeDefault] : undefined;
      checks.set(slider.key, fileSliderCheck(slider, range));
      if (slider.alternateKey) {
        const alternate = Object.values(slider.ranges).find(r => r.storageKey === slider.alternateKey);
        checks.set(slider.alternateKey, fileSliderCheck(slider, alternate));
      }
      if (slider.rangeKey) checks.set(slider.rangeKey, (value) => typeof value === "string" && Object.hasOwn(slider.ranges, value));
    }
    for (const toggle of page.toggles ?? []) checks.set(toggle.key, (value) => typeof value === "boolean");
    for (const button of page.bottom ?? []) {
      if (button.choiceKey) checks.set(button.choiceKey, (value) => button.choices.includes(value));
    }
    if (page.projectName) checks.set(page.projectName.key, (value) => typeof value === "string");
  }
  for (const [key, value] of Object.entries(parameters)) {
    fileCheck(ownsKey(key) && checks.get(key)?.(value), `parameter ${key}`);
  }
}

function validateFileSynth(state) {
  fileCheck(fileRecord(state) && fileRecord(state.curves) && fileRecord(state.pages), "synth state");
  fileCheck(fileRecord(state.parameters), "synth parameters");
  delete state.parameters["synth.settings.effectsRelease"];
  const decay = "synth.fm.envelope.decayPercent";
  const percent = state.parameters[decay];
  if (Number.isFinite(percent) && Math.abs(percent-Math.round(percent)) < 1e-7) {
    state.parameters[decay] = Math.round(percent);
  }
  // Older width slots used a different table. Convert before checking today's bounds.
  const width = state.parameters["synth.effects.widthPreset"];
  if (state.widthVersion === undefined && width !== undefined) {
    fileCheck(Number.isInteger(width) && width >= 0 && width < oldWidthSlots.length, "legacy width");
  }
  migrateWidth(state);
  validateFileParameters(state.parameters, phaceRecipes("sP"));
  // Before 141, Custom was index zero and only the remembered P3 used drawings.
  if (state.envelopeVersion === undefined) {
    const old = state.parameters[FM_DRAWN_PRESET] ?? 0;
    state.parameters[FM_DRAWN_PRESET] = state.pages["4:fm"] === "p3fm"
      ? (old || (state.curves["synth.fm.drawn"] ? FM_CUSTOM_PRESET : 0)) : 0;
    state.envelopeVersion = 1;
  }
  for (const id of ["sP-b4-p3fm", "sP-b4-p2py"]) {
    const recipe = DISPLAY_RECIPES[id];
    const length = recipe.sliders[0];
    const long = state.parameters[length.alternateKey] ?? 20;
    fileCheck(Number.isInteger(long * 2), "extended envelope length");
  }
  for (const [key, curve] of Object.entries(state.curves)) {
    fileCheck(SYNTH_CURVE_KEYS.includes(key) && Array.isArray(curve) && curve.length === 128 &&
      curve.every((value) => Number.isFinite(value) && value >= 0 && value <= 1), "drawn envelope");
  }
  const bankOptions = new Map(Object.entries(SYNTH_BANKS).flatMap(([bank, pages]) =>
    Object.entries(Array.isArray(pages) ? { shared: pages } : pages).map(([engine, options]) => [`${bank}:${engine}`, options])));
  for (const [bank, page] of Object.entries(state.pages)) fileCheck(bankOptions.get(bank)?.includes(page), "synth page");
  fileCheck(validSavedLocation(state.location, "sP"), "synth location");
}

function validSavedPattern(value) {
  return Array.isArray(value) && value.length === ARP_PATTERN_STEPS &&
    value.every((cell) => typeof cell === "string" && (cell === "" || hasArpPatternValue(cell)));
}

function validSavedGridStep(key, value, scope) {
  const [location, position, field, ...extra] = key.split(":");
  if (!scope.ownsGridKey(key) || extra.length) return false;
  const recipe = DISPLAY_RECIPES[location];
  if (!recipe) return false;
  if (location.startsWith("aP-b1-") && position==="score" && field===undefined) return validIdeaScore(value,128);
  if (location.startsWith("aP-b2-")) {
    if(position==="score" && field===undefined)return validIdeaScore(value);
    return field === undefined && (position === "canonical" ? validSavedPattern(value)
      : /^[0-9]+$/.test(position) && +position >= ARP_PATTERN_FIRST_SLOT &&
        +position < ARP_PATTERN_FIRST_SLOT + ARP_PATTERN_STEPS && hasArpPatternValue(value));
  }
  if (!/^[0-9]+$/.test(position) || +position < 1 || +position > 128) return false;
  if (recipe.acceptsSavedStep) return recipe.acceptsSavedStep(+position, value, field);
  if (location.startsWith("dP-b1-")) {
    if (field === undefined) return ["on", "dim", "empty"].includes(value);
    if (field === "r") return DRUM_REPEAT_OPTIONS.some(([code]) => code === value && code !== "");
    return ["c", "v", "volumeBase"].includes(field) && Number.isInteger(value) && value >= 0 && value <= 100;
  }
  if (location.startsWith("aP-b1-")) {
    if (field === undefined) return value === "on";
    if (field === "ref") return fileRecord(value) && ["h","m"].every(k=>Number.isInteger(value[k]) && value[k]>=0 && value[k]<=4)
      && !!(value.h||value.m) && Number.isInteger(value.bar) && value.bar>=1 && value.bar<=4
      && (value.beat===undefined||(Number.isInteger(value.beat)&&value.beat>=0&&value.beat<=3))
      && Number.isInteger(value.steps) && value.steps>=1 && value.steps<=16;
    if (field === "degrees") return Array.isArray(value) && value.length >= 1 && value.length <= 2 &&
      value.every((note) => Number.isInteger(note) && note >= 0 && note <= 114) && value.some(formatArpStep);
    return (field === "chanceBeforeGenerate" && value === null) ||
      (["chance", "volume", "gate", "chanceBeforeGenerate"].includes(field) &&
        Number.isInteger(value) && value >= 0 && value <= 100);
  }
  return false;
}

function validFilePageState(location, value) {
  const index = (item, max) => Number.isInteger(item) && item >= 1 && item <= max;
  const list = (items, length, allowed) => Array.isArray(items) && items.length === length &&
    items.every((item) => allowed.includes(item));
  if (location === "iP-b1-p1") return Array.isArray(value) && value.length === 2 &&
    index(value[0], IP_SEQUENCE_PAGE_COUNT) && typeof value[1] === "boolean";
  if (location === "iP-b2-p1") return Array.isArray(value) &&
    value.every((key) => DISPLAY_RECIPES[location].sliders.some((slider) => slider.key === key));
  if (location === "iP-b4-p1") return DISPLAY_RECIPES[location].acceptsSavedSelection(value);
  if (location === "aP-b6-p1") return fileRecord(value) && index(value.melody, 4) && index(value.pattern, 4) &&
    list(value.variations, 4, ARP_VARIATIONS);
  if (location === "dP-b6-p1") return list(value, 3, DRUM_VARIATIONS);
  if (location.startsWith("aP-b2-")) return validSavedPattern(value);
  return false;
}

function validateFileState(state, scope, project, type, legacyProject = false) {
  fileCheck(fileRecord(state) && Array.isArray(state.grid) && fileRecord(state.navigation) && fileRecord(state.pageState), "state");
  // Retire old B6 settings before validating projects, patches and snapshot slots.
  if (fileRecord(state.parameters)) {
    delete state.parameters["arp.effectsRelease"];
    delete state.parameters["style.arp"];
    // Pre-51 entry volumes already live in note velocities. Applying those
    // values again as part gains would change the balance of saved music.
    for(const k of Object.keys(state.parameters)){
      if(/^arp\.p[1-4]\.entry\.(harmony|melody)\.volume$/.test(k))delete state.parameters[k];
      if(/^arp\.p[1-4]\.(idea$|(?:phrase|chords|melody)\.)/.test(k))delete state.parameters[k];
    }
    // Store the five original register positions. Fold Update 11's extra
    // octave into Register before dropping the temporary bed controls.
    const params = state.parameters;
    const reg = params["drone.voice.register"];
    const offset = params["drone.octave"];
    if (reg !== undefined || offset !== undefined) {
      fileCheck((reg === undefined || (Number.isInteger(reg) && reg >= 0 && reg <= 100)) &&
        (offset === undefined || [-1,0,1].includes(offset)), "drone register");
      const slot = Math.round((reg ?? 50) / 25) + (offset ?? 0);
      params["drone.voice.register"] = 25 * Math.max(0, Math.min(4, slot));
    }
    delete params["drone.octave"];
    delete params["noise.octave"];
    for (const bed of ["noise", "drone"]) {
      delete state.parameters[`${bed}.startOffset`];
      delete state.parameters[`${bed}.fadeIn`];
    }
  }
  // Split legacy project and iP snapshot MIDI roots. Preserve pitch class at both limits.
  const midi = state.parameters?.["project.rootNote"];
  if (project && midi !== undefined) {
    fileCheck(Number.isInteger(midi) && midi >= 21 && midi <= 108 &&
      fileRecord(state.synth?.parameters), "legacy root");
    state.parameters["project.rootClass"] = midi % 12;
    state.synth.parameters["synth.settings.octave"] = Math.max(1, Math.min(7, Math.floor(midi / 12) - 1));
    delete state.parameters["project.rootNote"];
  }
  // Old drum projects could store a raw loop value outside the bar range.
  const drumLoop = state.parameters?.["drum.loopLength"];
  if (legacyProject && Number.isFinite(drumLoop) && (drumLoop < 1 || drumLoop > 8)) {
    delete state.parameters["drum.loopLength"];
  }
  validateFileParameters(state.parameters, scope.recipes, (key) => project ? !synthParameterKeys.has(key) : scope.parameterKeys.has(key));
  if (project && !state.parameters["mixer.legacyBeds"]) {
    for (const key of Object.keys(BED_TRIM_DB)) fileCheck(!state.parameters[key+".originalGain"],"mixer gain");
  }
  const gridKeys = new Set();
  for (const entry of state.grid) {
    fileCheck(Array.isArray(entry) && entry.length === 2 && typeof entry[0] === "string" &&
      !gridKeys.has(entry[0]) && validSavedGridStep(entry[0], entry[1], scope), "grid entry");
    gridKeys.add(entry[0]);
  }
  for (const [phace, location] of Object.entries(state.navigation)) {
    fileCheck(Object.hasOwn(PHACE_INITIAL_DISPLAYS, phace) && scope.ownsNavigationKey(phace) &&
      validSavedLocation(location, phace), "Phace navigation");
  }
  const pageLocations = new Set(scope.recipes.map(({ location }) => location));
  for (const [location, value] of Object.entries(state.pageState)) {
    fileCheck(type !== "sequencer" && pageLocations.has(location) && validFilePageState(location, value), "page state");
  }
  if (project) validateFileSynth(state.synth);
}

function validateSnapshotBank(phace, slots) {
  fileCheck(Array.isArray(slots) && slots.length <= SNAPSHOT_GRID_SLOTS.length, "snapshot slots");
  for (const slot of slots) {
    if (slot === null) continue;
    if (phace === "sP") validateFileSynth(slot);
    else {
      const project = phace === "iP";
      validateFileState(slot, stateScope(project ? undefined : phace), project);
    }
  }
}

function validateSnapshotBanks(banks) {
  fileCheck(fileRecord(banks), "snapshot banks");
  for (const [phace, slots] of Object.entries(banks)) {
    fileCheck(Object.hasOwn(PHACE_INITIAL_DISPLAYS, phace), "snapshot bank");
    validateSnapshotBank(phace, slots);
  }
}

// Update 56 allowed compensated faders past +6. Keep a loud channel
// on its original gain scale instead of moving the physical zero point.
function compensateBedLevels(state, version=2) {
  const p=state.parameters;
  if (!fileRecord(p) || (version===3 && !p["mixer.legacyBeds"])) return;
  for (const [key,trim] of Object.entries(BED_TRIM_DB)) {
    const value = Object.hasOwn(p,key) ? p[key] : 0;
    fileCheck(Number.isFinite(value) && value>=-60 && value<=6+(version===3?trim:0),"legacy mixer gain");
    const adjusted = version===3 ? value : value+trim;
    if (adjusted>6) {
      p[key]=adjusted-trim;
      p[key+".originalGain"]=true;
    } else p[key]=adjusted;
  }
  p["mixer.legacyBeds"]=true;
}

function importProjectDocument(doc, projectOnly = false) {
  const project = doc?.schema === PROJECT_FILE_SCHEMA;
  if (!(project || (!projectOnly && doc?.schema === PATCH_FILE_SCHEMA))) {
    throw new Error("Choose an interPhace project or patch exported by this rebuild.");
  }
  const legacyProject = project && doc.version === 1;
  if (!(project && [1,2,3].includes(doc.version)) && doc.version !== (project ? PROJECT_FILE_VERSION : PATCH_FILE_VERSION)) {
    throw new Error("This interPhace file version is unsupported.");
  }
  const target = project ? { phace: "iP", scope: stateScope() } : projectFileScope(doc.type);
  if (!target) throw new Error("This interPhace patch type is unsupported.");

  const migrate = project && doc.version < PROJECT_FILE_VERSION;
  if (migrate) {
    doc = structuredClone(doc);
    if (fileRecord(doc.state)) compensateBedLevels(doc.state,doc.version);
    if (!legacyProject && Array.isArray(doc.snapshots?.iP)) {
      for (const slot of doc.snapshots.iP) if (fileRecord(slot)) compensateBedLevels(slot,doc.version);
    }
  }
  // Validate the whole payload before touching the current project.
  if (target.phace === "sP") validateFileSynth(doc.state);
  else validateFileState(doc.state, target.scope, project, doc.type, legacyProject);
  if (project) {
    if (!legacyProject) validateSnapshotBanks(doc.snapshots);
    fileCheck(fileRecord(doc.ui) && validSavedLocation(doc.ui.location) && typeof doc.ui.hexRows === "boolean", "project display");
  }

  // The sequencer patch owns grid assignments, leaving its cursor and automation in place.
  const scope = doc.type === "sequencer" && !project ? { ...target.scope, recipes: [] } : target.scope;
  if (project) playback.stop();
  applySnapshot(target.phace, doc.state, scope);
  if (project) {
    replaceSnapshotBanks(legacyProject ? undefined : doc.snapshots);
    gridRowLabelsHex = doc.ui.hexRows;
    try {
      localStorage.setItem(GRID_LABEL_MODE_KEY, gridRowLabelsHex ? "hex" : "res");
    } catch {
      // The imported preference still applies for this session.
    }
  }
  changeDisplay(project ? doc.ui.location : activeProjectLocation(), true);
  if (!restoringProject) flushProjectSave();
}

function queueProjectSave() {
  if (restoringProject || !validSavedLocation(projectReturnLocation())) return;
  clearTimeout(projectSaveTimer);
  projectSaveTimer = setTimeout(flushProjectSave, 250);
}

function flushProjectSave() {
  clearTimeout(projectSaveTimer);
  projectSaveTimer = undefined;
  if (restoringProject || !validSavedLocation(projectReturnLocation())) return;
  const saved = JSON.stringify(captureProjectDocument());
  if (saved === lastSavedProject) return;
  try {
    localStorage.setItem(WORKING_PROJECT_KEY, saved);
    lastSavedProject = saved;
  } catch {
    // Keep the working project available for this session and for export.
  }
}

function restoreWorkingProject() {
  let saved;
  try {
    saved = localStorage.getItem(WORKING_PROJECT_KEY);
  } catch {
    return false;
  }

  restoringProject = true;
  try {
    if (saved != null) {
      importProjectDocument(JSON.parse(saved), true);
      lastSavedProject = saved;
      return true;
    }
    restoreLegacyWorkingState();
  } catch {
    // Missing or invalid stored state must not prevent startup.
  } finally {
    restoringProject = false;
  }
  return false;
}

function restoreLegacyWorkingState() {
  const read = (key) => {
    try { return JSON.parse(localStorage.getItem(key)); }
    catch { return null; }
  };
  const synthKey = "interPhace.rebuild.synth.v1";
  const legacySynth = read(synthKey);
  const synth = read(`${synthKey}.current`) ?? legacySynth?.current;
  if (synth) {
    try {
      validateFileSynth(synth);
      applySynthState(synth);
    } catch {
      // Ignore a damaged legacy synth without dropping other banks.
    }
  }

  for (const phace of Object.keys(PHACE_INITIAL_DISPLAYS)) {
    const slots = phace === "sP" ? (read(`${synthKey}.snapshots`) ?? legacySynth?.snapshots)
      : read(`interPhace.rebuild.snapshots.${phace}.v1`);
    if (!Array.isArray(slots)) continue;
    snapshotsByPhace.set(phace, slots.slice(0, SNAPSHOT_GRID_SLOTS.length).map((slot) => {
      try {
        validateSnapshotBank(phace, [slot]);
        if (phace==="iP" && slot) compensateBedLevels(slot);
        return slot;
      } catch {
        return null;
      }
    }));
  }
}

window.addEventListener("pagehide", flushProjectSave);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden" && projectSaveTimer !== undefined) flushProjectSave();
});
