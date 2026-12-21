function createStepEditor(dialog, grid) {
  const display = dialog.querySelector("#ui-modal-display");
  const choices = [...dialog.querySelectorAll("#ui-modal-grid button")];
  const choiceGrid = dialog.querySelector("#ui-modal-grid");
  const sliders = [...dialog.querySelectorAll(".slider-control")].map((control) => ({
    control,
    input: control.querySelector("input"),
    label: control.querySelector("span"),
    output: control.querySelector("output")
  }));
  let session;
  let drag;
  let sliderDrag;
  let timer;
  let color;

  function cancelStepHold() {
    if (!drag?.holdCell) return;
    hidePressFill(drag.holdCell);
    drag.holdCell = undefined;
  }

  function close() {
    cancelStepHold();
    clearTimeout(timer);
    const editor = session?.editor;
    if(activePress && choiceGrid.contains(activePress.button))clearButtonPress();
    choices.forEach(button=>buttonPressConfigs.delete(button));
    if (drag && grid.hasPointerCapture(drag.id)) grid.releasePointerCapture(drag.id);
    drag = undefined;
    sliderDrag = undefined;
    session = undefined;
    if (dialog.open) dialog.close();
    editor?.onClose?.();
  }

  function acceptDisplay(){
    if(!session || session.recipe.directGrid || drag)return;
    const {editor,changed,index}=session;
    if(changed){
      editor.write(index);
      if(!editor.deferSlider)persistEdit();
    }else if(editor.acceptDisplay?.())persistEdit();
    close();
  }
  display.addEventListener("click",acceptDisplay);
  display.addEventListener("keydown",event=>{
    if(session&&["Enter"," "].includes(event.key)){
      event.preventDefault();
      acceptDisplay();
    }
  });

  function scheduleClose() {
    clearTimeout(timer);
    if (session && !session.autoAccept && !drag && !sliderDrag && !(activePress && choiceGrid.contains(activePress.button))) {
      // An untouched preview can contain a suggested value for a blank step.
      timer = setTimeout(() => session?.changed ? acceptDisplay() : close(), 2000);
    }
  }

  // Measure the actual string in the shared slot, independent of the recipe.
  // A centered overflowing line can extend beyond both sides of the output.
  const readoutText = document.createRange();
  function fitReadout() {
    display.style.removeProperty("--readout-fit");
    if (!dialog.open || !display.clientWidth) return;
    readoutText.selectNodeContents(display);
    const available = display.clientWidth;
    const width = readoutText.getBoundingClientRect().width;
    if (width <= available) return;
    // Letter spacing is inherited in pixels and does not scale with the font.
    const spacing = parseFloat(getComputedStyle(display).letterSpacing) || 0;
    const fixed = spacing * Array.from(display.textContent).length;
    const scale = (available - fixed - 2) / (width - fixed);
    display.style.setProperty("--readout-fit", String(scale));
  }
  new ResizeObserver(fitReadout).observe(display);

  function renderDisplayValue() {
    const { values, format } = session.editor;
    const dim=Boolean(session.editor.dimmed?.());
    display.classList.toggle("is-original-value",dim);
    display.textContent = session.editor.gridReadout?.() ?? values.map((value) => format(value) || SLIDER_EMPTY_READOUT).join("·");
    fitReadout();
  }

  function renderSliderValue(index) {
    const { values, format } = session.editor;
    const { input, output } = sliders[index];
    input.value = values[index];
    output.textContent = format(values[index], index) || SLIDER_EMPTY_READOUT;
  }

  function renderChoices() {
    const options = session.showChoices ? session.editor.choices() : [];
    choiceGrid.classList.toggle("is-hidden", !options.length);
    choices.forEach((button, index) => {
      const option = options[index];
      button.classList.toggle("is-hidden", !option);
      button.classList.toggle("is-grid-cell-on", Boolean(option?.selected));
      button.classList.toggle("has-step-value",Boolean(option?.filled));
      buttonPressConfigs.delete(button);
      if(option?.hold){
        buttonPressConfigs.set(button,{draftOnly:true,onClick:()=>choose(index),onHold:()=>choose(index,true)});
        button.setAttribute("aria-label",option.label+(option.filled?", modulated":"")+", hold to clear");
        button.setAttribute("aria-pressed",String(option.selected));
      }else{
        button.removeAttribute("aria-label");
        button.removeAttribute("aria-pressed");
      }
      button.disabled = Boolean(option?.disabled);
      button.textContent = option?.label ?? "";
    });
  }

  function render() {
    const { values, label, max } = session.editor;
    display.classList.remove("is-hidden");
    display.setAttribute("role","button");
    display.tabIndex=0;
    display.title="Accept";
    renderDisplayValue();
    renderChoices();
    sliders.forEach((slider, index) => {
      const inactive = dialog.classList.contains("is-direct-edit") && index !== (session.editor.dragIndex ?? 0);
      const hidden = inactive || values[index] === undefined;
      slider.control.classList.toggle("is-hidden", hidden);
      if (hidden) return;
      slider.label.textContent = session.editor.labels?.[index] ?? label;
      const reference=session.editor.reference?.(index);
      if(reference)slider.label.dataset.reference=reference;
      else delete slider.label.dataset.reference;
      slider.input.max = session.editor.limits?.[index] ?? max;
      slider.input.disabled = Number(slider.input.max)===0;
      renderSliderValue(index);
    });
  }

  function persistEdit() {
    if (/^(aP-|iP-b1-)/.test(session.recipe.location)) playback.refreshArpCache();
    queueProjectSave();
    session.refresh();
  }

  function preview(index, value) {
    if (!session) return;
    const { editor } = session;
    editor.values[index] = Math.min(editor.limits?.[index] ?? editor.max, Math.max(0, Number(value)));
    editor.previewValue?.(index);
    session.changed=true;
    session.index=index;
    if (drag && !dialog.open) return present(true);
    if(editor.refreshControls && index===0){render();scheduleClose();return}
    renderDisplayValue();
    renderSliderValue(index);
    if(editor.syncChoices)renderChoices();
    scheduleClose();
  }

  function open(recipe, slot, direct = false) {
    close();
    const editor = recipe.stepEditor(slot);
    if (!editor || (recipe.directGrid && !direct)) return false;
    const config = recipe.grid.cells.find((cell) => cell.slot === slot);
    const cell = document.querySelectorAll("#ui-grid button")[slot - 1];
    session = {
      editor, recipe,
      refresh: editor.refresh ?? (() => renderGridCellState(recipe, config, cell)),
      showChoices: false
    };
    if (recipe.directGrid) {
      session.refresh();
      return true;
    }
    if (color) dialog.classList.remove(color);
    color = config.color ?? recipe.color;
    dialog.classList.add(color);
    // A pointer press can still become either a tap or a drag.
    // Keyboard activation already identifies a full editor.
    if (!direct) present(false);
    return true;
  }

  function present(direct) {
    dialog.classList.toggle("is-direct-edit", direct);
    session.showChoices = !direct && Boolean(session.editor.choices);
    render();
    session.refresh();
    dialog.show();
    fitReadout();
    if (direct) clearTimeout(timer);
    else scheduleClose();
  }

  // Both axes contribute throughout the gesture, including after a turn.
  function dragValue(event, start, index) {
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    // Grid clicks tolerate hand movement. Subtract the initial travel
    // so crossing the threshold advances only one tick. Keep range input live.
    const threshold = start.threshold ?? 0;
    const travel = dx - dy;
    const pixels = index===0 ? session.editor.sourceDragPixels ?? 2 : 2;
    if (pixels>2 && threshold) {
      // A short drag advances once. Keep the origin fixed when reversing.
      if(!start.moved&&Math.max(Math.abs(dx),Math.abs(dy))<threshold)return;
      const ticks=Math.abs(travel)<threshold?0:Math.sign(travel)*(1+Math.floor((Math.abs(travel)-threshold)/pixels));
      if(!ticks&&!start.moved)return;
      start.moved=true;
      preview(index,start.value+ticks);
      return;
    }
    if (!start.moved && threshold) {
      const distance=Math.max(Math.abs(dx),Math.abs(dy));
      if(distance<threshold || Math.abs(travel)<threshold)return;
      start.x += Math.sign(travel)*(Math.min(Math.abs(travel),threshold+Math.min(Math.abs(dx),Math.abs(dy)))-2);
    }
    const delta = Math.round((event.clientX - start.x - dy) / pixels);
    if (!delta && !start.moved) return;
    if (!start.moved && start.value === 0 && session.editor.dragRoot && start.row) {
      // The first movement plays home. Measure subsequent travel from here.
      start.value = session.editor.dragRoot;
      start.x = event.clientX;
      start.y = event.clientY;
      start.moved = true;
      preview(index, start.value);
      return;
    }
    start.moved = true;
    preview(index, start.value + delta);
  }

  // Use the fixed grid geometry even in gaps and over hidden cells.
  function moveByCell(event) {
    const first = grid.children[0].getBoundingClientRect();
    const dx = grid.children[1].getBoundingClientRect().left - first.left;
    const dy = grid.children[8].getBoundingClientRect().top - first.top;
    if (dx <= 0 || dy <= 0) return;
    const row = Math.max(2, Math.round((event.clientY - first.top - first.height / 2) / dy) + 1);
    const column = event.clientX < first.left + (first.width + dx) / 2 ? 1 : 2;
    if (row === drag.row && column === drag.column) return;
    drag.row = row;
    drag.column = column;
    drag.moved = true;
    session.editor.moveTo(row, column);
  }

  grid.addEventListener("contextmenu", event => {
    if (DISPLAY_RECIPES[activeProjectLocation()]?.clearStep && event.target.closest("button[data-grid-slot]")) event.preventDefault();
  });
  grid.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || session) return;
    const slot = Number(event.target.closest("button")?.dataset.gridSlot);
    const recipe = DISPLAY_RECIPES[document.getElementById("ui-shell").dataset.displayLocation];
    if (!slot || !recipe?.stepEditor || !open(recipe, slot, true)) return;
    event.preventDefault();
    grid.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY,
      threshold: event.pointerType === "touch" ? 9 : 6, index: session.editor.dragIndex ?? 0,
      value: session.editor.values?.[session.editor.dragIndex ?? 0], moved: false,
      row: Math.floor((slot - 1) / 8) + 1, column: (slot - 1) % 8 ? 2 : 1 };
    if (recipe.clearStep) {
      drag.holdCell = grid.children[slot-1];
      drag.started = performance.now();
      drag.slot = slot;
      showPressFill(drag.holdCell);
    }
  });
  grid.addEventListener("pointermove", (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    if (session.editor.moveTo) moveByCell(event);
    else dragValue(event, drag, drag.index);
    if (drag.holdCell && (drag.moved || Math.max(Math.abs(event.clientX-drag.x),Math.abs(event.clientY-drag.y))>=drag.threshold)) cancelStepHold();
  });
  function finishDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    if (event.type === "pointerup" && session.editor.moveTo) {
      moveByCell(event);
      if (drag.moved) session.editor.commit();
    }
    const click = !drag.moved && event.type === "pointerup";
    const heldSlot = click && drag.holdCell && performance.now()-drag.started>=HOLD_MS &&
      Math.max(Math.abs(event.clientX-drag.x),Math.abs(event.clientY-drag.y))<drag.threshold ? drag.slot : 0;
    cancelStepHold();
    drag = undefined;
    if (event.type === "pointerup") suppressPointerClick = true;
    if (heldSlot) {
      if (session.recipe.clearStep(heldSlot)) persistEdit();
      return close();
    }
    if (session.recipe.directGrid) return close();
    if (event.type !== "pointerup") return close();
    if (!click) {
      // Allow the final value to be read without requiring a confirmation tap.
      session.autoAccept=true;
      clearTimeout(timer);
      timer=setTimeout(acceptDisplay,180);
      return;
    }
    present(false);
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    grid.addEventListener(type, finishDrag);
  }

  const arrows = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
  function endDirectEdit() {
    if (session?.recipe.directGrid || drag?.holdCell) close();
  }
  grid.addEventListener("keydown", event => {
    if (drag || !arrows.includes(event.key)) return;
    const slot = Number(event.target.dataset.gridSlot);
    const page = DISPLAY_RECIPES[activeProjectLocation()];
    if (!slot || !page?.directGrid || !open(page, slot, true)) return;
    event.preventDefault();
    session.editor.arrow(event.key);
    const focus = grid.querySelector(".is-routing-focus");
    session.editor.commit();
    close();
    focus?.focus({ preventScroll: true });
  });
  window.addEventListener("blur", endDirectEdit);

  sliders.forEach(({ input }, index) => {
    input.addEventListener("input", () => preview(index, input.value));
    input.addEventListener("pointerdown", (event) => {
      if (!session || event.button !== 0) return;
      clearTimeout(timer);
      sliderDrag = { id: event.pointerId, x: event.clientX, y: event.clientY,
        value: session.editor.values[index], moved: false };
    });
    input.addEventListener("pointermove", (event) => {
      if (!sliderDrag || sliderDrag.id !== event.pointerId) return;
      dragValue(event, sliderDrag, index);
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      input.addEventListener(type, () => { sliderDrag = undefined; scheduleClose(); });
    }
  });
  function choose(index,hold=false){
    const choice = session?.editor.choices?.()[index];
    if (!choice || choice.disabled) return;
    // All button and slider changes stay local until acceptance.
    session.changed=true;
    if(hold)choice.hold?.();else choice.run();
    render();
    scheduleClose();
  }
  choices.forEach((button,index)=>button.addEventListener("click",event=>{
    if(event.detail===0||!buttonPressConfigs.has(button))choose(index);
  }));
  for(const type of ["pointerup","pointercancel","lostpointercapture","keyup","focusout"])
    dialog.addEventListener(type,scheduleClose);
  dialog.addEventListener("pointerdown", scheduleClose);
  dialog.addEventListener("focusin", scheduleClose);
  dialog.addEventListener("pointermove", scheduleClose);
  dialog.addEventListener("cancel", close);
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") close(); });
  document.addEventListener("pointerdown", (event) => {
    // A rapid next gesture finishes the previous drag before opening its cell.
    if (session?.autoAccept) return acceptDisplay();
    if (!session || drag || sliderDrag || dialog.contains(event.target)) return;
    close();
    event.preventDefault();
    event.stopPropagation();
    suppressPointerClick = true;
  }, true);
  return { open, close };
}
