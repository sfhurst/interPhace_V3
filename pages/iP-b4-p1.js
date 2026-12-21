{
  const exportGroups = {
    project: [[17, "JSON"], [25, "M8S"]],
    patches: [[18, "SYNTH"], [26, "DRUMS"], [34, "KICK"], [42, "SNARE"], [50, "HAT"], [58, "DRONE"], [66, "NOISE"], [74, "ARP"], [82, "MELODY"], [90, "SEQUENCER"]],
    midi: [[19, "DRUMS"], [27, "KICK"], [35, "SNARE"], [43, "HAT"], [51, "MELODY"]],
    audio: [[20, "SYNTH"], [28, "DRUMS"], [36, "KICK"], [44, "SNARE"], [52, "HAT"], [60, "DRONE"], [68, "NOISE"], [76, "MELODY"]]
  };
  const lockedSlot = 17;
  const selected = new Set([lockedSlot]);

  function toggleSelection(slots) {
    const selectable = slots.filter((slot) => slot !== lockedSlot);
    const select = !selectable.every((slot) => selected.has(slot));
    for (const slot of selectable) {
      if (select) selected.add(slot);
      else selected.delete(slot);
    }
  }

  function cell(slot, label, config) {
    return { slot, label, color: "color-ip-white", state: "empty", ...config };
  }

  function commitButton(slot, label, onHold) {
    return cell(slot, label, { press: { fillDelay: 0, onHold } });
  }

  const groups = Object.entries(exportGroups);
  const headers = groups.map(([group, entries], index) => cell(9 + index, group.toUpperCase(), {
    onClick() {
      const targets = group === "project" ? Object.values(exportGroups).flat() : entries;
      toggleSelection(targets.map(([slot]) => slot));
    }
  }));
  const options = Object.values(exportGroups).flat().map(([slot, label]) => ({
    ...cell(slot, label),
    locked: slot === lockedSlot,
    get selected() { return selected.has(slot); },
    onClick() { toggleSelection([slot]); }
  }));

  const patchSlots = new Map(exportGroups.patches.map(([slot, label]) => [label.toLowerCase(), slot]));
  const patchTypesBySlot = new Map([...patchSlots].map(([type, slot]) => [slot, type]));
  const optionSlots = new Set(options.map(({ slot }) => slot));
  const savedSlot = (choice) => patchSlots.get(choice) ?? choice;

  let busy = false, clearTimer;
  const status = cell(113, "", { readout: true });
  function report(message) {
    status.label = message;
    if (activeProjectLocation() === page.location) {
      const output = document.getElementById("ui-grid-r15-c01");
      output.textContent = message;
      output.setAttribute("aria-label", message || "Export progress");
    }
  }
  async function runExport() {
    if (busy) return;
    busy = true;
    clearTimeout(clearTimer);
    const selectedTypes = entries => entries.filter(([slot]) => selected.has(slot)).map(([,label]) => label.toLowerCase());
    const audio = selectedTypes(exportGroups.audio);
    const pending = selected.has(25) || selectedTypes(exportGroups.midi).length;
    try {
      report("Preparing ZIP");
      const count = await exportProjectFiles(selectedTypes(exportGroups.patches), audio, report);
      const done = count ? count + " WAV" : "ZIP";
      report(pending ? done + " • partial" :
        !count && audio.includes("melody") ? "ZIP • no notes" : done + " complete");
    } catch(error) {
      report("Export failed");
      window.alert("Export failed. " + error.message);
    } finally {
      busy = false;
      clearTimer = setTimeout(() => report(""), 5000);
    }
  }

  const page = {
    location: "iP-b4-p1",
    color: "color-ip-white",
    title: "interPhace",
    bottomMode: "page-navigation",
    get bottom() { return ipWorkingButtons(4); },
    onReset() { selected.clear(); selected.add(lockedSlot); },
    captureSnapshotState() {
      return options.filter(({ slot }) => slot !== lockedSlot && selected.has(slot))
        .map(({ slot }) => patchTypesBySlot.get(slot) ?? slot);
    },
    acceptsSavedSelection(choices) {
      return Array.isArray(choices) && choices.every((choice) => optionSlots.has(savedSlot(choice)));
    },
    restoreSnapshotState(slots = [lockedSlot]) {
      selected.clear();
      selected.add(lockedSlot);
      for (const choice of slots) {
        const slot = savedSlot(choice);
        if (optionSlots.has(slot)) selected.add(slot);
      }
    },
    grid: {
      cells: [
        ...headers,
        ...options,
        status,
        commitButton(121, "EXPORT", runExport),
        commitButton(122, "NEW", () => resetProject(page)),
        commitButton(123, "IMPORT", () => openProjectFile())
      ]
    }
  };

  DISPLAY_RECIPES[page.location] = page;
}
