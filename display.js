/* Fixed-chassis loader: start, clearDisplay, applyRecipe, handleControl, changeDisplay. */

const DISPLAY_COLOR_CLASSES = Object.freeze([
  "color-ip-white", "color-page-title", SYNTH_ACCENT_COLOR, "color-ap-orange", "color-dp-kick-red",
  "color-dp-snare-green", "color-dp-hat-yellow", "color-np-purple", "color-dnp-mint", "color-bp-slate"
]);
// One breakpoint drives both the chassis and the musical timeline.
// Project slots always use the original eight-column stride.
const compactScreen = window.matchMedia("(max-width: 700px)");
function visibleBars() { return compactScreen.matches ? 4 : 8; }
function visibleBarSlot(slot) { return (slot - 1) % 8 < visibleBars(); }
function arpLoopBars() { return Math.min(visibleBars(), (parameterState["arp.loopLength"] ?? 7) + 1); }
function applyGridWidth() {
  document.documentElement.dataset.columns = String(visibleBars());
}
applyGridWidth();
function syncGridWidth() {
  if (Number(document.documentElement.dataset.columns) === visibleBars()) return;
  // Retire the lookahead queue before changing the range of playable bars.
  playback.stop();
  applyGridWidth();
  changeDisplay(document.getElementById("ui-shell").dataset.displayLocation, true);
}
compactScreen.addEventListener("change", syncGridWidth);
window.addEventListener("resize", syncGridWidth);

const parameterState = Object.create(null);
const sliderDefinitions = new Map();
const sliderReadoutsByRecipe = new WeakMap();
const presetValuesBySlider = new Map();
const sliderControls = document.querySelectorAll(".slider-control");
// All aP grid writers (including import, reset and the modal editors) use
// this map. Keep a revision so patch edits never need to hash entire scores.
let arpGridRevision = 0;
class ProjectGrid extends Map {
  set(key, value) {
    if (typeof key === "string" && key.startsWith("aP-")) arpGridRevision++;
    return super.set(key, value);
  }
  delete(key) {
    const removed = super.delete(key);
    if (removed && typeof key === "string" && key.startsWith("aP-")) arpGridRevision++;
    return removed;
  }
  clear() {
    arpGridRevision++;
    super.clear();
  }
}
const gridState = new ProjectGrid();
const HOLD_MS = 900;
const GRID_LABEL_MODE_KEY = "interPhace.gridLabelMode.v1";
const buttonPressConfigs = new WeakMap();
let activePress;
let suppressPointerClick = false;
let gridRowLabelsHex = false;
let drawnEnvelopeEditor;
let stepEditor;
let playback;
const PHACE_INITIAL_DISPLAYS = Object.freeze({ iP: "iP-b1-p1", sP: "sP-b1-p1fm", aP: "aP-b1-p1", dP: "dP-b1-p1", nP: "nP-b1-p1", bP: "bP-b1-p1" });
const lastWorkingDisplayByPhace = Object.create(null);

Object.freeze(DISPLAY_RECIPES);

function start() {
  try {
    gridRowLabelsHex = localStorage.getItem(GRID_LABEL_MODE_KEY) === "hex";
  } catch {
    // Row labels still toggle for this session when storage is unavailable.
  }
  const shell = document.getElementById("ui-shell");
  const templateMode = new URLSearchParams(window.location.search).get("template") === "all";
  const initialLocation = templateMode ? "template-all" : "iP-b0-p0";
  for (const type of ["click", "input", "dblclick"]) {
    shell.addEventListener(type, (event) => {
      handleControl(event);
      const location = activeProjectLocation();
      if (type === "input") {
        // Phrase edits schedule their own plan. Entry defaults and live
        // part gains have no effect on cached notes.
        if (DISPLAY_RECIPES[location]?.eqBand !== undefined) eqView.refresh();
        if (location.startsWith("dP-b2-")) refreshDrumCache();
        if (/^(sP-|aP-b6|iP-b6)/.test(location)) {
          playback.checkTiming();
          playback.refreshArpCache();
        }
      } else {
        refreshDrumCache();
        playback.checkTiming();
        if (/^(aP-|sP-|iP-b6)/.test(location)) playback.refreshArpCache();
      }
      queueProjectSave();
    });
  }
  for (const type of ["change", "pointerup", "pointercancel", "keyup", "focusout"]) {
    window.addEventListener(type, () => playback.flushArpCache(), true);
  }
  for (const type of ["pointerdown", "pointermove", "pointerup", "pointercancel", "lostpointercapture", "keydown", "keyup", "focusout", "contextmenu"]) {
    shell.addEventListener(type, handleButtonPress);
    document.getElementById("ui-modal-grid").addEventListener(type, handleButtonPress);
  }
  new ResizeObserver(()=>drawPagePreview(DISPLAY_RECIPES[activeProjectLocation()])).observe(document.getElementById("ui-drawn-envelope-canvas"));
  drawnEnvelopeEditor = createDrawnEnvelopeEditor(document.getElementById("ui-drawn-envelope-canvas"));
  stepEditor = createStepEditor(document.getElementById("ui-modal"), document.getElementById("ui-grid"));
  indexSliderReadouts();
  playback = createPlayback(document.getElementById("ui-top-transport"));
  for (const recipe of Object.values(DISPLAY_RECIPES)) recipe.onStart?.();
  synthParameterKeys = stateScope("sP").parameterKeys;
  if (templateMode) changeDisplay(initialLocation, true);
  else if (!restoreWorkingProject()) changeDisplay(initialLocation, true);
}

function clearDisplay() {
  clearButtonPress();
  for (const name of document.querySelectorAll(".slider-control [data-other-label]")) {
    delete name.dataset.otherLabel;
    name.removeAttribute("aria-pressed");
    name.removeAttribute("aria-label");
  }
  stepEditor.close();
  eqView.show();
  for(const control of document.querySelectorAll(".slider-control.is-dual")) clearDualSlider(control);
  drawnEnvelopeEditor.show();
  const shell = document.getElementById("ui-shell");
  for(const cell of shell.querySelectorAll(".grid-readout")){
    cell.classList.remove("grid-readout");
    cell.removeAttribute("aria-live");
  }
  shell.classList.remove(...DISPLAY_COLOR_CLASSES);
  document.getElementById("ui-top-phace").textContent = "";
  const mainTitle = document.getElementById("ui-main-title");
  mainTitle.removeAttribute("role");
  mainTitle.removeAttribute("tabindex");
  mainTitle.removeAttribute("aria-label");
  mainTitle.onclick = mainTitle.onkeydown = null;
  mainTitle.classList.add("is-hidden"); mainTitle.textContent = "";
  document.getElementById("ui-splash").classList.add("is-hidden");
  document.getElementById("ui-splash").classList.remove("is-active");
  ["ui-grid-labels", "ui-grid", "ui-sliders", "ui-toggles", "ui-drawn-envelope", "ui-help"].forEach((id) => document.getElementById(id).classList.add("is-hidden"));
  document.querySelectorAll("#ui-grid button").forEach((cell) => { buttonPressConfigs.delete(cell); cell.classList.add("is-grid-cell-hidden"); cell.classList.remove("is-routing-focus", "is-grid-cell-on", "is-grid-cell-dim", "has-grid-divider", "has-step-border-top", "has-step-border-bottom", ...DISPLAY_COLOR_CLASSES); cell.textContent = ""; cell.style.removeProperty("--step-brightness"); cell.style.removeProperty("--step-markers"); cell.style.removeProperty("--step-border-top"); cell.style.removeProperty("--step-border-bottom"); delete cell.dataset.gridSlot; cell.removeAttribute("aria-label"); cell.removeAttribute("aria-pressed"); cell.removeAttribute("aria-disabled"); });
  document.querySelectorAll("#ui-grid-labels button").forEach((label) => { label.classList.add("is-row-label-hidden"); label.classList.remove(...DISPLAY_COLOR_CLASSES); label.textContent = ""; });
  document.querySelectorAll(".slider-control, #ui-toggles button").forEach((control) => { control.classList.add("is-hidden"); control.classList.remove(...DISPLAY_COLOR_CLASSES); control.removeAttribute("data-parameter-key"); control.querySelector("input")?.removeAttribute("data-parameter-key"); });
  document.querySelectorAll(".bottom-row button").forEach((button) => { buttonPressConfigs.delete(button); button.classList.remove("is-display-active", ...DISPLAY_COLOR_CLASSES); button.removeAttribute("aria-current"); button.disabled = false; delete button.dataset.displayTarget; delete button.dataset.workingPhace; delete button.dataset.bottomAction; delete button.dataset.choiceKey; });
  const projectName = document.getElementById("ui-project-name");
  projectName.classList.add("is-hidden"); projectName.classList.remove(...DISPLAY_COLOR_CLASSES); projectName.value = ""; delete projectName.dataset.parameterKey;
  const snapshotsLabel = document.getElementById("ui-snapshots-label");
  snapshotsLabel.classList.add("is-hidden"); snapshotsLabel.classList.remove(...DISPLAY_COLOR_CLASSES); snapshotsLabel.textContent = "";
}

const PHACE_NAMES = {
  iP: "interPhace", sP: "synthPhace", dP: "drumPhace",
  aP: "arpPhace", nP: "noisePhace", bP: "bassPhace"
};

function applyRecipe(recipe) {
  const shell = document.getElementById("ui-shell");
  shell.classList.add(recipe.color); shell.dataset.displayLocation = recipe.location;
  document.getElementById("ui-top-phace").textContent = PHACE_NAMES[recipe.location.split("-")[0]] ?? recipe.title;
  document.getElementById("ui-top-nameplate").textContent = recipe.nameplate ?? "hurst.audio";
  if (recipe.help) document.getElementById("ui-help").classList.remove("is-hidden");
  if (recipe.pageTitle) {
    const mainTitle = document.getElementById("ui-main-title");
    mainTitle.classList.remove("is-hidden"); mainTitle.textContent = recipe.pageTitle;
    if (recipe.titleTarget || recipe.onTitleClick) {
      const activate = recipe.onTitleClick ?? (() => changeDisplay(recipe.titleTarget));
      const action = recipe.titleActionLabel ?? ("open " + DISPLAY_RECIPES[recipe.titleTarget].pageTitle);
      mainTitle.setAttribute("role", "button");
      mainTitle.tabIndex = 0;
      mainTitle.setAttribute("aria-label", recipe.pageTitle + ", " + action);
      mainTitle.onclick = activate;
      mainTitle.onkeydown = event => {
        if (!event.repeat && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          activate();
          if (recipe.onTitleClick) mainTitle.focus();
        }
      };
    }
  }
  if (recipe.splash) { const splash = document.getElementById("ui-splash"); splash.classList.remove("is-hidden"); splash.classList.add("is-active"); }
  if (recipe.envelope) document.getElementById("ui-drawn-envelope").classList.remove("is-hidden");
  if (recipe.envelopeBinding) {
    const smoothing = recipe.sliders.find((slider) => slider.key === recipe.envelopeSmoothingKey);
    drawnEnvelopeEditor.show({
      key: recipe.envelopeBinding,
      smoothing: () => parameterState[smoothing.key] ?? smoothing.value,
      preview: recipe.envelopePreview,
      onCommit() {
        if (recipe.envelopePresetKey) {
          parameterState[recipe.envelopePresetKey] = recipe.customPreset;
          renderSliders(recipe);
        }
        recipe.onStateChange?.();
      }
    });
  }

  document.querySelector(".bottom-row").classList.toggle("is-phace-selector", recipe.bottomMode === "phace-selector");
  const bottom = recipe.bottom;
  document.querySelectorAll(".bottom-row button").forEach((button, index) => {
    const config = bottom[index] || {};
    if (config.color) button.classList.add(config.color);
    const iconSlot = button.querySelector(".bottom-icon");
    const iconUse = iconSlot.querySelector("use");
    const numberSlot = iconSlot.querySelector(".bottom-page-number");
    const labelSlot = button.querySelector(".bottom-label");
    const text = config.choices ? parameterState[config.choiceKey] ?? config.choices[0] : config.text;
    const showIcon = Boolean(config.icon && !text);
    iconSlot.classList.toggle("is-hidden", !showIcon);
    if (showIcon) iconUse.setAttribute("href", `#icon-${config.icon}`);
    else iconUse.removeAttribute("href");
    numberSlot.textContent = config.pageNumber ?? "";
    numberSlot.classList.toggle("is-hidden", config.pageNumber == null);
    labelSlot.textContent = text ?? "";
    labelSlot.classList.toggle("is-hidden", !text);
    if (config.target) button.dataset.displayTarget = config.target;
    if (config.workingPhace) button.dataset.workingPhace = config.workingPhace;
    if (config.action) button.dataset.bottomAction = config.action;
    if (config.choices) button.dataset.choiceKey = config.choiceKey;
    if (config.press) buttonPressConfigs.set(button, {
      ...config.press,
      onClick: config.target ? () => changeDisplay(config.target)
        : config.workingPhace ? () => resumePhace(config.workingPhace)
        : () => config.press.onClick?.(recipe),
      ...(config.press.onHold && { onHold: () => config.press.onHold(recipe) })
    });
    button.disabled = !config.target && !config.workingPhace && !config.action && !config.choices && !config.press;
    button.classList.toggle("is-display-active", !!config.active);
    if (config.active) button.setAttribute("aria-current", "page");
    const label = config.label || config.icon || config.text || "Unavailable display";
    const detail = config.choices ? text : config.pageNumber;
    button.setAttribute("aria-label", detail == null ? label : `${label} ${detail}`);
  });

  renderGrid(recipe);
  renderGridRowLabels(recipe);

  if (recipe.sliders?.length) {
    document.getElementById("ui-sliders").classList.remove("is-hidden");
    renderSliders(recipe);
  }
  if (recipe.toggles?.length) {
    document.getElementById("ui-toggles").classList.remove("is-hidden");
    recipe.toggles.forEach((config) => {
      const control = document.getElementById(`ui-toggle-t${String(config.slot).padStart(2, "0")}`); const state = parameterState[config.key] ?? config.value;
      control.classList.remove("is-hidden"); control.classList.add(state ? config.color : config.colorOff ?? config.color); control.querySelector(".toggle-name").textContent = config.label;
      control.dataset.parameterKey = config.key; control.dataset.alwaysLit = String(!!config.alwaysLit); control.setAttribute("aria-pressed", String(state)); control.classList.toggle("is-toggle-active", Boolean(state || config.alwaysLit));
    });
  }
  if (recipe.projectName) {
    const control = document.getElementById("ui-project-name"); const config = recipe.projectName;
    control.classList.remove("is-hidden"); control.classList.add(config.color); control.placeholder = config.placeholder || "project name"; control.value = parameterState[config.key] ?? config.value ?? ""; control.dataset.parameterKey = config.key;
  }
  if (recipe.snapshotsLabel) {
    const label = document.getElementById("ui-snapshots-label");
    label.classList.remove("is-hidden"); label.classList.add(recipe.snapshotsLabel.color); label.textContent = recipe.snapshotsLabel.text;
  }
}

function renderGridRowLabels(recipe) {
  if (!recipe.rowLabels?.length) return;
  document.getElementById("ui-grid-labels").classList.remove("is-hidden");
  const labels = document.querySelectorAll("#ui-grid-labels button");
  for (const { slot, text, color } of recipe.rowLabels) {
    const label = labels[slot - 1];
    const value = String(text ?? slot);
    label.classList.remove("is-row-label-hidden");
    if (color) label.classList.add(color);
    label.textContent = gridRowLabelsHex && /^[1-9]\d*$/.test(value)
      ? (Number(value) - 1).toString(16).toUpperCase()
      : value;
  }
}

function renderGrid(recipe) {
  const gridCells = recipe.grid?.cells || [];
  if (gridCells.length) {
    const grid = document.getElementById("ui-grid");
    grid.setAttribute("aria-label", "16 by " + visibleBars() + " control grid");
    grid.classList.remove("is-hidden");
    grid.classList.toggle("has-step-editor", Boolean(recipe.stepEditor));
    const cells = document.querySelectorAll("#ui-grid button");
    if (recipe.grid.dynamic) {
      for (const cell of cells) {
        if (cell.classList.contains("is-grid-cell-hidden")) continue;
        cell.textContent = "";
        cell.classList.add("is-grid-cell-hidden");
        cell.classList.remove("is-routing-focus");
        delete cell.dataset.gridSlot;
      }
    }
    gridCells.forEach((config) => {
      if (config.highlighted) cells[config.slot - 1].classList.add("is-routing-focus");
      const cell = cells[config.slot - 1];
      cell.classList.remove("is-grid-cell-hidden"); cell.classList.add(config.color ?? recipe.color);
      if (config.readout) {
        cell.classList.add("grid-readout");
        cell.setAttribute("aria-live", "polite");
      }
      const choice = config.rangeChoice;
      const selected = renderGridCellState(recipe, config, cell);
      cell.classList.toggle("has-grid-divider", !!config.divider);
      const locked = config.locked;
      const interactive = !locked && Boolean(recipe.stepEditor || config.states || choice || config.onClick || config.press);
      cell.tabIndex = interactive ? 0 : -1;
      if (interactive) cell.dataset.gridSlot = config.slot;
      else delete cell.dataset.gridSlot;
      buttonPressConfigs.delete(cell);
      if (interactive && config.press) buttonPressConfigs.set(cell, config.press);
      if (config.onClick && typeof selected === "boolean") cell.setAttribute("aria-pressed", String(selected));
      if (locked) cell.setAttribute("aria-disabled", "true");
      else cell.removeAttribute("aria-disabled");
    });
  }
}

function renderGridCellState(recipe, config, cell) {
  const state = gridState.get(gridStateKey(recipe, config.slot)) ?? config.state;
  const choice = config.rangeChoice;
  const selected = choice ? (parameterState[choice.key] ?? choice.defaultValue) === choice.value : config.selected;
  const visualState = recipe.grid.visualState?.(state, config.slot) ?? state;
  updateGridCell(cell, visualState, selected, recipe.stepBrightness?.(config.slot));
  if (recipe.stepBorders) {
    const borders = recipe.stepBorders(config.slot);
    for (const edge of ["top", "bottom"]) {
      const property = `--step-border-${edge}`;
      const color = borders?.[edge];
      cell.classList.toggle(`has-step-border-${edge}`, Boolean(color));
      if (color) cell.style.setProperty(property, color);
      else cell.style.removeProperty(property);
    }
  }
  cell.textContent = recipe.stepLabel?.(config.slot, state) ?? config.stateLabels?.[state] ?? config.label ?? "";
  const markers = state === "empty" ? null : recipe.stepMarkers?.(config.slot);
  if (markers?.hits.length) {
    const dots = markers.hits.map(([offset, gain]) => {
      const position = Math.round((8 + offset * 84) * 100) / 100;
      const radius = Math.round((0.8 + gain * 0.98) * 100) / 100;
      return `radial-gradient(circle at ${position}% 50%, currentColor ${radius}px, transparent ${radius + 0.22}px)`;
    });
    cell.style.setProperty("--step-markers", dots.join(", "));
  } else if (recipe.stepMarkers) cell.style.removeProperty("--step-markers");
  const row = (recipe.rowOffset ?? 0) + Math.floor((config.slot - 1) / 8) + 1;
  const column = (config.slot - 1) % 8 + 1;
  const detail = (markers?.hits.length && markers.label) || cell.textContent
    || (visualState === "dim" ? "soft hit" : visualState === "on" || selected ? "active" : "empty");
  cell.setAttribute("aria-label", config.ariaLabel ?? `Row ${row} column ${column}, ${detail}`);
  return selected;
}

function showPressFill(button,press={}) {
  button.style.setProperty("--press-hold-duration", `${HOLD_MS}ms`);
  button.style.setProperty("--press-fill-delay", `${press.fillDelay ?? 200}ms`);
  button.dataset.pressFill = press.onLongerHold ? "three" : "two";
}

function hidePressFill(button) {
  button.removeAttribute("data-press-fill");
  button.style.removeProperty("--press-fill-delay");
  button.style.removeProperty("--press-hold-duration");
}

function clearButtonPress() {
  if (!activePress) return;
  hidePressFill(activePress.button);
  activePress = undefined;
}

function handleButtonPress(event) {
  if (event.type === "pointerdown") suppressPointerClick = false;
  const button = event.target.closest("button");
  const press = buttonPressConfigs.get(button);
  if (!press || (!press.onHold && !press.onLongerHold)) return;

  if (event.type === "contextmenu") {
    event.preventDefault();
    return;
  }
  const keyboard = event.type.startsWith("key");
  if (keyboard && event.key !== " " && event.key !== "Enter") return;
  if (keyboard) event.preventDefault();

  if (event.type === "pointerdown" || event.type === "keydown") {
    if (activePress || (keyboard ? event.repeat : event.button !== 0)) return;
    activePress = { button, pointerId: event.pointerId, key: event.key, started: performance.now() };
    showPressFill(button,press);
    if (!keyboard) button.setPointerCapture(event.pointerId);
    return;
  }

  if (activePress?.button !== button) return;
  if (event.type === "focusout") {
    if (activePress.key) clearButtonPress();
    return;
  }
  if (keyboard ? activePress.key !== event.key : activePress.pointerId !== event.pointerId) return;

  if (event.type === "pointermove" || event.type === "pointerup") {
    const bounds = button.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) {
      clearButtonPress();
      return;
    }
    if (event.type === "pointermove") return;
  }

  const elapsed = performance.now() - activePress.started;
  clearButtonPress();
  if (event.type !== "pointerup" && event.type !== "keyup") return;
  // The release can switch pages and rebind the same button before its native click.
  if (event.type === "pointerup" && !press.draftOnly) suppressPointerClick = true;
  if (elapsed >= 2 * HOLD_MS && press.onLongerHold) press.onLongerHold();
  else if (elapsed >= HOLD_MS) press.onHold?.();
  else press.onClick?.();
  if (press.draftOnly) return;
  refreshDrumCache();
  if (/^(aP-|sP-)/.test(activeProjectLocation())) playback.refreshArpCache();
  queueProjectSave();
}

function gridStateKey(recipe, slot) {
  if (recipe.grid.stateKey) return recipe.grid.stateKey(recipe.location, slot);
  return `${recipe.grid.sourceLocation ?? recipe.location}:${recipe.grid.stateSlot?.(slot) ?? slot}`;
}

function stepBrightnessPercent(brightness) {
  return `${Math.max(25, brightness)}%`;
}

function updateGridCell(cell, state, selected, brightness) {
  if (brightness > 0) cell.style.setProperty("--step-brightness", stepBrightnessPercent(brightness));
  else cell.style.removeProperty("--step-brightness");
  cell.classList.toggle("is-grid-cell-on", state === "on" || selected === true);
  cell.classList.toggle("is-grid-cell-dim", state === "dim");
}

function activeSliderConfig(slider) {
  const range = slider.ranges?.[parameterState[slider.rangeKey] ?? slider.rangeDefault];
  return range ? { ...slider, ...range } : slider;
}

function presetTargets(recipe) {
  return recipe.sliders.filter(item => !item.preset).map(item => item.key)
    .concat(recipe.extraPresetKeys ?? []);
}

function indexSliderReadouts() {
  for (const recipe of Object.values(DISPLAY_RECIPES)) {
    const readouts = new Map();
    sliderReadoutsByRecipe.set(recipe, readouts);
    for (const slider of recipe.allSliders ?? recipe.sliders ?? []) {
      sliderDefinitions.set(slider.key, slider);
      if (slider.rangeKey) sliderDefinitions.set(slider.rangeKey, {value: slider.rangeDefault});
      if (slider.alternateLabel) sliderDefinitions.set(slider.alternateKey,
        Object.values(slider.ranges).find(r => r.storageKey === slider.alternateKey));
      const keys = new Set([slider.key, slider.displayFormat?.multiplierKey]);
      if (recipe.matchPresets && slider.preset) {
        const targets = presetTargets(recipe);
        const presetValues = (slider.presetEntries ?? recipe.presets).map(({ values }) => {
          if (!values) return null;
          if (!Array.isArray(values)) return Object.entries(values);
          return targets.flatMap((key, index) => values[index] == null ? [] : [[key, values[index]]]);
        });
        presetValuesBySlider.set(slider.key, presetValues);
        for (const values of presetValues) {
          if (values) for (const [key] of values) keys.add(key);
        }
      }
      for (const key of keys) {
        if (!key) continue;
        if (!readouts.has(key)) readouts.set(key, []);
        readouts.get(key).push(slider);
      }
    }
  }
}

function renderSliders(recipe) {
  const pairs=new Set();
  recipe.normalize?.();
  for (const slider of recipe.sliders) {
    const active = activeSliderConfig(slider);
    const config = recipe.sliderDisplay?.(active) ?? active;
    const control = sliderControls[config.slot - 1];
    if(config.positions){
      if(!pairs.has(config.slot)){
        pairs.add(config.slot);
        const sides=recipe.sliders.filter(s=>s.slot===config.slot).sort((a,b)=>a.positions[0]-b.positions[0]);
        configureDualSlider(control,recipe,sides);
      }
      continue;
    }
    const input = control.querySelector("input");
    const appearance = config.appearance?.(parameterState) ?? config;
    control.classList.remove("is-hidden", ...DISPLAY_COLOR_CLASSES);
    control.classList.add(appearance.color ?? recipe.color);
    const name = control.querySelector("button:first-child");
    name.textContent = appearance.label;
    if (config.alternateLabel) {
      const alternate = config.storageKey === config.alternateKey;
      const active = alternate ? config.alternateLabel : config.label;
      const other = alternate ? config.label : config.alternateLabel;
      name.dataset.otherLabel = other;
      name.textContent = active;
      const separator = document.createElement("span");
      separator.textContent = " : ";
      const next = document.createElement("span");
      next.textContent = other;
      name.append(separator, next);
      name.setAttribute("aria-label", active + ", switch to " + other);
    }
    input.disabled = Boolean(config.disabledWhen?.());
    for (const button of control.querySelectorAll("button")) button.disabled = input.disabled;
    input.min = config.detents ? 0 : config.min;
    input.max = config.key === "arp.loopLength" ? visibleBars() - 1
      : config.key === "drum.loopLength" ? visibleBars() : config.max;
    if (config.detents) input.max = config.detents.length - 1;
    input.step = config.detents ? 1 : config.step;
    input.dataset.parameterKey = config.key;
    renderSliderReadout(recipe, config);
  }
}

function renderSliderReadout(recipe, config) {
  const control = sliderControls[config.slot - 1];
  const value = config.displayValue ?? parameterState[config.storageKey ?? config.key] ?? config.value;
  const match = recipe.matchPresets && config.preset ? matchingPreset(config, value, recipe.presetFeedback === "selected") : -1;
  control.classList.toggle("is-preset-modified", Boolean(recipe.matchPresets && config.preset && (match < 0 || config.modified?.())));
  updateSliderValue(control.querySelector("input"), config, match < 0 ? value : match, recipe);
}

// Use integer positions on the range input while keeping saved patch units.
function sliderPosition(config, value) {
  if (!config?.detents) return value;
  return Math.round((value - config.min) / (config.max - config.min) * (config.detents.length - 1));
}

function sliderStoredValue(config, position) {
  if (!config.detents) return position;
  return Math.round(config.min + position / (config.detents.length - 1) * (config.max - config.min));
}

function matchingPreset(slider, selected, selectedOnly) {
  const entries = presetValuesBySlider.get(slider.key);
  const matches = (values) => values?.every(([key, expected]) => {
    const definition = sliderDefinitions.get(key);
    const actual = parameterState[key] ?? (definition && (definition.alternateLabel ? definition.value : activeSliderConfig(definition).value));
    return sliderPosition(definition, actual) === sliderPosition(definition, expected);
  });
  if (matches(entries[selected])) return selected;
  return selectedOnly ? -1 : entries.findIndex(matches);
}

function updateSliderValue(input, config, value, recipe) {
  input.value = sliderPosition(config, value);
  const control = input.closest(".slider-control");
  const display = control.querySelector("button:nth-child(2)");
  if (config.key === "arp.loopLength" || config.key === "drum.loopLength") value = Number(input.value);
  const text = config.detents?.[Number(input.value)] ?? sliderValueText(config, value, recipe);
  if (config.detents) input.setAttribute("aria-valuetext", text);
  else input.removeAttribute("aria-valuetext");
  const appearance = config.valueAppearance?.(control.querySelector("button:first-child").textContent, text);
  display.textContent = appearance?.text ?? text;
  control.classList.toggle("is-slider-dimmed", input.disabled || Boolean(appearance?.dimmed));
  if (appearance) {
    display.setAttribute("aria-label", appearance.label);
    display.setAttribute("aria-pressed", String(appearance.pressed));
  } else {
    display.removeAttribute("aria-label");
    display.removeAttribute("aria-pressed");
  }
}

function sliderValueText(config, value, recipe) {
  if (config.preset) return (config.presetEntries ?? recipe.presets)[value]?.name ?? String(value);
  if (config.displayValues) return config.displayValues[value] ?? String(value);
  const format = config.displayFormat;
  if (Number.isInteger(config.step) &&
      (format?.value === "%" || config.format === "percent" || config.suffix === "%")) {
    value = Math.round(value);
  }
  switch (format?.type ?? config.format) {
    case "suffix": return `${value}${format.value}`;
    case "signed-suffix": return `${value > 0 ? "+" : ""}${value}${format.value}`;
    case "fixed": return Number(value).toFixed(format.digits);
    case "fixed-suffix": return `${Number(value).toFixed(format.digits)}${format.value}`;
    case "bars": return formatBars(value);
    case "db": return `${value > 0 ? "+" : ""}${Number.isInteger(value) ? value : Number(value).toFixed(1)} dB`;
    case "multiplied-seconds": {
      const multiplier = recipe.sliders.find((item) => item.key === format.multiplierKey);
      const factor = parameterState[format.multiplierKey] ?? multiplier?.value ?? 1;
      return `${(value * factor).toFixed(format.digits ?? 3)} s`;
    }
    default: {
      const unit = config.suffix ?? ({ bpm: " BPM", percent: "%" }[config.format] || "");
      return `${value}${unit}`;
    }
  }
}

function setSliderState(recipe, slider, value) {
  parameterState[slider.storageKey ?? slider.key] = value;
  if (!slider.preset) return [slider.key];
  const values = (slider.presetEntries ?? recipe.presets)[value]?.values;
  if (slider.key === delayKey+"Preset" || (values && Object.hasOwn(values,delayKey+"Preset"))) clearDelayEdits();
  if (slider.key === convolutionKey+"Preset" || (values && Object.hasOwn(values,convolutionKey+"Preset"))) clearConvolutionEdits();
  const changed = [slider.key];
  if (Array.isArray(values)) {
    presetTargets(recipe).forEach((key, index) => {
      if (values[index] != null) {
        parameterState[key] = values[index];
        changed.push(key);
      }
    });
  } else if (values) {
    if(slider.key==="synth.fm.patchPreset")synthEq.clearMemory();
    Object.assign(parameterState, values);
    changed.push(...Object.keys(values));
  }
  return changed;
}

function randomizeSliders(recipe) {
  if (recipe.randomizeDisabled) return;
  for (const item of recipe.sliders) {
    if (item.disabledWhen?.() || (item.preset && !recipe.randomizePresets) || recipe.randomizeExclude?.includes(item.key)) continue;
    const slider = activeSliderConfig(item);
    if (slider.detents) {
      setSliderState(recipe, slider, sliderStoredValue(slider, Math.floor(Math.random() * slider.detents.length)));
      continue;
    }
    const { min, max, step } = slider;
    const steps = Math.floor((max - min) / step + 1e-9);
    const value = Number((min + Math.floor(Math.random() * (steps + 1)) * step).toPrecision(12));
    setSliderState(recipe, slider, value);
  }
  recipe.normalize?.();
}

function phaceRecipes(phace) {
  return Object.values(DISPLAY_RECIPES).filter((recipe) => recipe.location.startsWith(`${phace}-`));
}

function pageParameterKeys(recipe) {
  return [
    ...Object.keys(recipe.parameterChecks ?? {}),
    ...(recipe.allSliders ?? recipe.sliders ?? []).flatMap((slider) => [slider.key, slider.rangeKey, slider.alternateKey]),
    ...(recipe.toggles ?? []).filter((toggle) => !toggle.mirror).map((toggle) => toggle.key),
    ...(recipe.bottom ?? []).map((button) => button.choiceKey),
    recipe.projectName?.key
  ].filter(Boolean);
}

function stateScope(phace) {
  const recipes = phace ? phaceRecipes(phace) : Object.values(DISPLAY_RECIPES);
  return {
    recipes,
    parameterKeys: new Set(phace ? recipes.flatMap(pageParameterKeys) : Object.keys(parameterState)),
    ownsGridKey: (key) => !phace || key.startsWith(`${phace}-`),
    ownsNavigationKey: (key) => !phace || key === phace
  };
}

function clearStateScope(scope) {
  for (const key of scope.parameterKeys) delete parameterState[key];
  for (const key of gridState.keys()) {
    if (scope.ownsGridKey(key)) gridState.delete(key);
  }
  for (const key of Object.keys(lastWorkingDisplayByPhace)) {
    if (scope.ownsNavigationKey(key)) delete lastWorkingDisplayByPhace[key];
  }
}

function resetState(activePage, scope) {
  const previousOrbit=parameterState.droneNoiseOpposedOrbit ?? true;
  clearStateScope(scope);
  for (const recipe of scope.recipes) {
    if (recipe.envelopeBinding) drawnEnvelopeEditor.restoreCurve(recipe.envelopeBinding);
    recipe.onReset?.();
  }
  changeDisplay(activePage.location, true);
  const linked=parameterState.droneNoiseOpposedOrbit ?? true;
  if (previousOrbit!==linked) playback?.opposedOrbitChanged?.(linked,activePage.location);
}

function resetPhace(activePage) {
  resetState(activePage, stateScope(activePage.location.split("-")[0]));
}

function resetProject(activePage) {
  playback.stop();
  replaceSnapshotBanks();
  resetState(activePage, stateScope());
  flushProjectSave();
}

function resetPhaceSettings(phace) {
  const settings = DISPLAY_RECIPES[`${phace}-b6-p1`];
  const previousOrbit=parameterState.droneNoiseOpposedOrbit ?? true;
  for (const key of pageParameterKeys(settings)) delete parameterState[key];
  changeDisplay(settings.location, true);
  const linked=parameterState.droneNoiseOpposedOrbit ?? true;
  if (previousOrbit!==linked) playback?.opposedOrbitChanged?.(linked,settings.location);
  settings.onStateChange?.();
}

function resumePhace(phace) {
  changeDisplay(phace === "sP" ? synthResumePage() : lastWorkingDisplayByPhace[phace] || PHACE_INITIAL_DISPLAYS[phace]);
}

function resetPageSliders(recipe) {
  for (const item of recipe.sliders) {
    if (item.alternateKey) {
      delete parameterState[item.rangeKey];
      delete parameterState[item.alternateKey];
    }
  }
  for (const slider of recipe.sliders.map(activeSliderConfig)) {
    const value = slider.resetValue ?? slider.value;
    if (recipe.resetAppliesPresets) setSliderState(recipe, slider, value);
    else parameterState[slider.key] = value;
  }
  renderSliderChanges(recipe);
}

function renderSliderChanges(recipe) {
  renderSliders(recipe);
  eqView.refresh();
  if (recipe.envelopeBinding) drawnEnvelopeEditor.draw();
  recipe.onStateChange?.();
}

function handleControl(event) {
  if (event.type === "click" && event.detail > 0 && suppressPointerClick) {
    suppressPointerClick = false;
    return;
  }
  const control = event.target.closest("button, input");
  if (!control || control.closest(".slider-control.is-dual")) return;
  const recipe = DISPLAY_RECIPES[event.currentTarget.dataset.displayLocation];
  if (event.type === "dblclick") {
    const isValueLabel = control.matches(".slider-control button:nth-child(2)");
    if (!isValueLabel && !control.matches(".slider-control input")) return;
    const input = control.closest(".slider-control").querySelector("input");
    const slider = recipe.sliders?.find((item) => item.key === input.dataset.parameterKey);
    if (!slider || slider.disabledWhen?.() || (slider.onValueClick && !slider.alternateKey && !(isValueLabel && slider.resetOnValueDoubleClick))) return;
    const config = activeSliderConfig(slider);
    const value = config.resetValue ?? config.value;
    config.onInput?.(value, recipe);
    setSliderState(recipe, config, value);
    renderSliderChanges(recipe);
    return;
  }
  if (event.type === "click") {
    if (control.matches("#ui-grid-labels button")) {
      if (control.classList.contains("is-row-label-hidden")) return;
      gridRowLabelsHex = !gridRowLabelsHex;
      try {
        localStorage.setItem(GRID_LABEL_MODE_KEY, gridRowLabelsHex ? "hex" : "res");
      } catch {
        // Keep the current preference in memory.
      }
      renderGridRowLabels(recipe);
      return;
    }
    const press = buttonPressConfigs.get(control);
    if (press) {
      if (event.detail === 0 || (!press.onHold && !press.onLongerHold)) press.onClick?.();
      return;
    }
    const bottomButton = control.closest(".bottom-row button");
    if (bottomButton?.dataset.displayTarget) { changeDisplay(bottomButton.dataset.displayTarget); return; }
    if (bottomButton?.dataset.workingPhace) { resumePhace(bottomButton.dataset.workingPhace); return; }
    if (bottomButton?.dataset.choiceKey) {
      const { choiceKey, choices, label, onChoiceChange } = recipe.bottom.find((config) => config.choiceKey === bottomButton.dataset.choiceKey);
      const current = parameterState[choiceKey] ?? choices[0];
      const next = choices[(choices.indexOf(current) + 1) % choices.length];
      parameterState[choiceKey] = next;
      onChoiceChange?.();
      bottomButton.querySelector(".bottom-label").textContent = next;
      bottomButton.setAttribute("aria-label", label ? `${label} ${next}` : next);
      return;
    }
    if (bottomButton?.dataset.bottomAction === "randomizeSliders") {
      randomizeSliders(recipe);
      renderSliderChanges(recipe);
      return;
    }
    if (control.dataset.gridSlot) {
      const slot = Number(control.dataset.gridSlot);
      const config = recipe.grid.cells.find((item) => item.slot === slot);
      if (config.locked || config.press) return;
      if (recipe.stepEditor) {
        if (event.detail === 0) stepEditor.open(recipe, slot);
        return;
      }
      if (config.onClick) {
        config.onClick();
        renderGrid(recipe);
        return;
      }
      if (config.rangeChoice) {
        recipe.selectRange(config.rangeChoice.value);
        changeDisplay(recipe.location, true);
        recipe.onStateChange?.();
        return;
      }
      const key = gridStateKey(recipe, slot);
      const current = gridState.get(key) ?? config.state;
      const next = recipe.nextGridState
        ? recipe.nextGridState(slot)
        : config.states[(config.states.indexOf(current) + 1) % config.states.length];
      if (!recipe.nextGridState) gridState.set(key, next);
      renderGridCellState(recipe, config, control);
      return;
    }
    if (control.matches(".slider-control button:first-child")) {
      const key = control.parentElement.querySelector("input").dataset.parameterKey;
      recipe.sliders?.find(s => s.key === key)?.onNameClick?.();
      return;
    }
    if (control.matches(".slider-control button:nth-child(2)")) {
      const input = control.parentElement.querySelector("input");
      const slider = recipe.sliders?.find((item) => item.key === input.dataset.parameterKey);
      if (slider?.onValueClick && !slider.disabledWhen?.() && event.detail <= 1) {
        slider.onValueClick();
        if (slider.alternateKey) return renderSliderChanges(recipe);
        updateSliderValue(input, activeSliderConfig(slider), Number(input.value), recipe);
      }
      return;
    }
    const toggle = control.closest("#ui-toggles button");
    if (toggle?.dataset.parameterKey) {
      const nextState = toggle.getAttribute("aria-pressed") !== "true";
      const config = recipe.toggles.find((item) => item.key === toggle.dataset.parameterKey);
      if (config.colorOff) {
        toggle.classList.remove(config.colorOff, config.color);
        toggle.classList.add(nextState ? config.color : config.colorOff);
      }
      parameterState[toggle.dataset.parameterKey] = nextState; toggle.setAttribute("aria-pressed", String(nextState)); toggle.classList.toggle("is-toggle-active", nextState || toggle.dataset.alwaysLit === "true");
      config.onChange?.(nextState, recipe);
      if (config.refreshDisplay) changeDisplay(recipe.location, true);
      recipe.onStateChange?.();
    }
    return;
  }
  if (control.matches(".slider-control input") && control.dataset.parameterKey) {
    const slider = recipe.sliders.find((item) => item.key === control.dataset.parameterKey);
    if (slider.disabledWhen?.()) return;
    const config = activeSliderConfig(slider);
    const value = sliderStoredValue(config, Number(control.value));
    config.onInput?.(value, recipe);
    const changed = setSliderState(recipe, config, value);
    if (config.key === recipe.envelopePresetKey) return renderSliderChanges(recipe);
    const dependencies = sliderReadoutsByRecipe.get(recipe);
    const readouts = new Set(changed.flatMap((key) => dependencies.get(key) ?? []));
    for (const slider of readouts) renderSliderReadout(recipe, activeSliderConfig(slider));
    if (recipe.envelopeBinding) drawnEnvelopeEditor.draw();
    recipe.onStateChange?.();
  }
  if (control.id === "ui-project-name" && control.dataset.parameterKey) parameterState[control.dataset.parameterKey] = control.value;
}

function changeDisplay(targetLocation, force = false) {
  targetLocation = synthEngineLocation(targetLocation);
  const shell = document.getElementById("ui-shell");
  const recipe = DISPLAY_RECIPES[targetLocation];
  if (!recipe || (!force && targetLocation === shell.dataset.displayLocation)) return;
  document.documentElement.dataset.synthEngine = synthEngine();
  clearDisplay();
  recipe.onEnter?.();
  applyRecipe(recipe);
  const plot=document.getElementById("ui-drawn-envelope");
  plot.classList.toggle("idea-preview",isPhrasePreview(recipe));
  drawPagePreview(recipe);
  if(recipe.eqBand!==undefined)eqView.show(recipe.eqBand);
  playback.onDisplayChange(targetLocation);
  const locationParts = targetLocation.match(/^(iP|sP|aP|dP|nP|bP)-b([1-5])-/);
  if (locationParts) lastWorkingDisplayByPhace[locationParts[1]] = recipe.parentLocation ?? targetLocation;
  refreshDrumCache();
  if (targetLocation !== "iP-b0-p0") queueProjectSave();
}

start();
