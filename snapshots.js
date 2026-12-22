const SNAPSHOT_GRID_SLOTS = [113, 114, 115, 116, 121, 122, 123, 124];
const snapshotsByPhace = new Map();

function snapshotCollection(phace) {
  if (!snapshotsByPhace.has(phace)) snapshotsByPhace.set(phace, []);
  return snapshotsByPhace.get(phace);
}

function captureSnapshotBanks() {
  return Object.fromEntries(Object.keys(PHACE_INITIAL_DISPLAYS).map((phace) => [phace, snapshotCollection(phace)]));
}

function replaceSnapshotBanks(banks = {}) {
  snapshotsByPhace.clear();
  for (const phace of Object.keys(PHACE_INITIAL_DISPLAYS)) {
    snapshotsByPhace.set(phace, (banks[phace] ?? []).slice());
  }
}

function snapshotGrid(phace) {
  const slots = snapshotCollection(phace);
  return { cells: SNAPSHOT_GRID_SLOTS.map((slot, index) => {
    const filled = Boolean(slots[index]);
    return {
      slot,
      label: String(index + 1),
      state: filled ? "on" : "empty",
      color: "color-ip-white",
      ariaLabel: `Snapshot ${index + 1} ${filled ? "saved" : "empty"}`,
      press: {
        onClick: filled ? () => loadSnapshot(phace, slots[index]) : undefined,
        onHold: () => toggleSnapshot(phace, index)
      }
    };
  }) };
}

function captureSnapshot(phace, scope = stateScope(phace === "iP" ? undefined : phace)) {
  if (phace === "sP") return captureSynthState();
  const project = phace === "iP";
  return {
    parameters: Object.fromEntries([...scope.parameterKeys]
      .filter((key) => Object.hasOwn(parameterState, key) && (!project || !synthParameterKeys.has(key)))
      .map((key) => [key, parameterState[key]])),
    grid: [...gridState].filter(([key]) => scope.ownsGridKey(key)),
    navigation: Object.fromEntries(Object.entries(lastWorkingDisplayByPhace)
      .filter(([key]) => scope.ownsNavigationKey(key) && (!project || key !== "sP"))),
    pageState: Object.fromEntries(scope.recipes.filter((recipe) => recipe.captureSnapshotState)
      .map((recipe) => [recipe.location, recipe.captureSnapshotState()])),
    ...(project && { synth: captureSynthState() })
  };
}

function loadSnapshot(phace, saved) {
  if (!saved?.parameters) return;
  applySnapshot(phace, saved);
  changeDisplay(`${phace}-b6-p1`, true);
}

function applySnapshot(phace, saved, scope = stateScope(phace === "iP" ? undefined : phace)) {
  if (phace === "sP") {
    applySynthState(saved);
  } else {
    const project = phace === "iP";
    const previousOrbit=parameterState.droneNoiseOpposedOrbit ?? true;
    clearStateScope(scope);
    for (const [key, value] of Object.entries(saved.parameters)) {
      if ((project || scope.parameterKeys.has(key)) && !(project && saved.synth && synthParameterKeys.has(key))) {
        parameterState[key] = value;
      }
    }
    for (const [key, value] of saved.grid ?? []) {
      if (scope.ownsGridKey(key)) gridState.set(key, value);
    }
    for (const [key, value] of Object.entries(saved.navigation ?? {})) {
      if (scope.ownsNavigationKey(key) && !(project && saved.synth && key === "sP")) {
        lastWorkingDisplayByPhace[key] = value;
      }
    }
    for (const recipe of scope.recipes) recipe.restoreSnapshotState?.(saved.pageState?.[recipe.location]);
    if (project && saved.synth) {
      applySynthState(saved.synth);
    }
    const linked=parameterState.droneNoiseOpposedOrbit ?? true;
    if (!project && previousOrbit!==linked) playback?.opposedOrbitChanged?.(linked,activeProjectLocation());
  }
}

function toggleSnapshot(phace, index) {
  const slots = snapshotCollection(phace);
  slots[index] = slots[index] ? null : captureSnapshot(phace);
  changeDisplay(`${phace}-b6-p1`, true);
  flushProjectSave();
}
