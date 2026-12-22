{
  const rowsPerPage = 16;
  const columns = 8;
  const clear = SLIDER_EMPTY_READOUT;
  const ticksPerOption = 5;
  const bars = Array.from({ length: 8 }, (_, index) => `B${index + 1}`);
  const melodies = [1, 2, 3, 4].flatMap((melody) => bars.map((bar) => `M${melody}${bar}`));
  const degreeEntries = Array.from({ length: 21 }, (_, index) =>
    `Degree ${formatArpStep((index + 1) * ticksPerOption)}`);
  const volumeEntries = Array.from({ length: 101 }, (_, level) => `${level}%`);
  const synthLane = {
    label: "SYNTH",
    color: SYNTH_ACCENT_COLOR,
    entries: Array.from({ length: 16 }, (_, index) => `Step ${index + 1}`)
  };
  const lanes = [
    { label: "ARP", color: "color-ap-orange", entries: melodies },
    { label: "KICK", color: "color-dp-kick-red", entries: bars },
    { label: "SNARE", color: "color-dp-snare-green", entries: bars },
    { label: "HAT", color: "color-dp-hat-yellow", entries: bars },
    { label: "DRONE", color: "color-dnp-mint", entries: ["On", ...degreeEntries] },
    { label: "NOISE", color: "color-np-purple", entries: ["On", ...degreeEntries] },
    { label: "BASS", color: "color-bp-slate", entries: bars }
  ];

  function laneAt(slot, arp = parameterState.arpPlayback === true) {
    const index = (slot - 1) % columns;
    return index === 0 && !arp ? synthLane : lanes[index];
  }

  function savedLane(slot, field) {
    if (field === undefined) return laneAt(slot, true);
    if (field === "synth" && (slot - 1) % columns === 0) return synthLane;
  }

  function sequencerKey(index) {
    const cellsPerPage = rowsPerPage * columns;
    const page = Math.floor(index / cellsPerPage) + 1;
    return ipSequenceStateKey(`iP-b1-p${page}`, index % cellsPerPage + 1);
  }

  // Resolve choices at open time. Never filter the validation tables used by
  // project import: a saved source can be hidden or temporarily empty.
  function sourceOptions(lane,current){
    const {entries}=lane;
    if(lane===synthLane)return entries;
    const count=visibleBars(),instrument=lanes.indexOf(lane);
    if(instrument===IP_SEQUENCE_BASS_LANE)return entries.filter((entry,bar)=>{
      if(entry===current)return true;
      if(bar>=count)return false;
      for(let step=0;step<16;step++)if(bassNote(bassTimeSlot(bar*16+step)))return true;
      return false;
    });
    const root=pitchedRoot(),scale=projectScaleSteps(timing("scale"));
    return entries.filter((entry,index)=>{
      if(entry===current)return true;
      const bar=index%bars.length;
      if(bar>=count)return false;
      const source={phrase:1+Math.floor(index/bars.length),pattern:false};
      const passes=instrument?[[]]:performanceTimeline(source.phrase,count*STEPS_PER_BAR,true);
      for(const pass of passes)for(let i=0;i<STEPS_PER_BAR;i++){
        const step=bar*STEPS_PER_BAR+i;
        if(instrument){
          const slot=arpMelodySlot(step);
          if(readDrumValue(instrument,"v",slot)>0&&readDrumValue(instrument,"c",slot)>0)return true;
        }else{
          // Planning mode includes possible triggers without rolling chance.
          const events=arpToneEvents(source,step,count*STEPS_PER_BAR,root,scale,true,pass[step]??{});
          if(events.some(e=>e.volumeMultiplier>0&&readArpVariation(source.phrase,arpMelodySlot(e.originStep??step),"chance")>0))return true;
        }
      }
      return false;
    });
  }

  function sequencerEditor(slot, rowOffset) {
    const lane = laneAt(slot);
    if (!lane || [4,5].includes((slot-1)%columns)) return;
    const { label } = lane;
    const index = rowOffset * columns + slot - 1;
    const key = sequencerKey(index);
    const current = gridState.get(key);
    const options=sourceOptions(lane,current);
    if(!options.length)return {values:[0],label,max:0,format:()=>clear,write(){}};
    let selection = options.indexOf(current);
    if (selection < 0) {
      selection = 0;
      for (let previous = index - columns; lane !== synthLane && previous >= 0; previous -= columns) {
        const entryIndex = options.indexOf(gridState.get(sequencerKey(previous)));
        if (entryIndex < 0) continue;
        selection = (entryIndex + 1) % options.length;
        break;
      }

    }

    const editor=entryEditor(key, options, selection, label, ticksPerOption, () => clearBarAutomation(key));
    if(current===undefined)editor.acceptDisplay=()=>{
      if(gridState.has(key))return false;
      editor.write();
      return true;
    };
    return editor;
  }

  function clearBarAutomation(sequenceKey) {
    for (const mode of ["v", "f"]) {
      gridState.delete(sequenceKey.replace(/^iP-b1-p([1-4]):/, `iP-b3-p$1${mode}:`));
    }
  }

  function generateSequence(page) {
    const arp=parameterState.arpPlayback===true;
    const parts=lanes.slice(0,4).map((lane,i)=>i===0&&!arp?["Step 1"]:sourceOptions(lane));
    const bassParts=sourceOptions(lanes[IP_SEQUENCE_BASS_LANE]);
    const melodies=[1,2,3,4].map(n=>parts[0].filter(x=>x.startsWith("M"+n))).filter(a=>a.length);
    const wide=visibleBars()>4;
    const drums=parts.slice(1).some(list=>list.length);
    const intros=["full"];
    if(drums)intros.push("drums");
    if(wide)intros.push("ambient");
    if(!wide&&!drums&&!parts[0].length)return;
    const pick=a=>a[Math.floor(Math.random()*a.length)];
    const intro=pick(intros),lead=intro==="full"?0:pick([2,4]);
    const main=pick(melodies),other=pick(melodies.filter(x=>x!==main))??main;
    const last=pick(["full","break","fade"]);
    const number=page.rowOffset/16+1;
    for(let r=0;r<16;r++){
      const entering=r<lead,ending=r>=12;
      for(let i=0;i<(wide?IP_SEQUENCE_LANE_COUNT:4);i++){
        const slot=r*8+i+1,key=gridStateKey(page,slot);
        gridState.delete(key);clearBarAutomation(key);
        if(entering && (intro==="ambient"?(i<4||i===IP_SEQUENCE_BASS_LANE):!(i>=1&&i<=3)))continue;
        if(ending&&last==="break"&&i===2&&r<15)continue;
        if(ending&&last==="fade"&&i<4&&r>=14&&wide)continue;
        if(i===4||i===5){
          gridState.set(key,"On");
          const start=intro==="drums"?lead:0;
          if(r===start && intro!=="full"){
            gridState.set(ipSequenceStateKey("iP-b3-p"+number+"f",slot),"Duck 100 1");
          }
          if(r===15&&last==="fade")gridState.set(ipSequenceStateKey("iP-b3-p"+number+"f",slot),"Fade 0 1");
          continue;
        }
        const options=i===IP_SEQUENCE_BASS_LANE?bassParts:i===0&&arp?(r>=8&&r<12?other:main):parts[i];
        if(!options?.length)continue;
        const pos=r-(intro==="drums"&&i>0?0:lead);
        const offset=r>=8&&r<12&&options.length>4?4:0;
        gridState.set(key,options[offset+pos%4]??options[pos%Math.min(4,options.length)]);
        if(i===IP_SEQUENCE_BASS_LANE&&r===15&&last==="fade")
          gridState.set(ipSequenceStateKey("iP-b3-p"+number+"f",slot),"Fade 0 1");
      }
    }
    renderGrid(page);playback.refreshArpCache();queueProjectSave();
  }

  function resetGridPage(page) {
    for (const { slot } of page.grid.cells) {
      const key = gridStateKey(page, slot);
      gridState.delete(key);
      clearBarAutomation(key.replace(/^iP-b3-p([1-4])[vf]:/, "iP-b1-p$1:"));
    }
    renderGrid(page);
  }

  function entryEditor(key, options, selection, label, ticks, onClear) {
    const optionAt = (value) => options[Math.floor(value / ticks) - 1];
    const values = [(selection + 1) * ticks + Math.floor(ticks / 2)];
    return {
      values, label, max: (options.length + 2) * ticks - 1,
      format: (value) => optionAt(value) ?? clear,
      write() {
        const entry = optionAt(values[0]);
        if (entry === undefined) {
          gridState.delete(key);
          onClear?.();
        } else {
          if(!gridState.has(key))onClear?.();
          gridState.set(key, entry);
        }
      }
    };
  }

  function automationEditor(page,slot) {
    const row=page.rowOffset+Math.floor((slot-1)/columns), lane=(slot-1)%columns;
    if(lane>=IP_SEQUENCE_LANE_COUNT||!gridState.has(sequenceCell(row,lane)))return;
    const current=sequenceCommand(row,lane);
    const values=[current?.type??0,current?.amount??100];
    let span=current?.bars??1;
    return {
      values, limits:[sequenceTypes.length-1,100], sourceDragPixels:18, refreshControls:true,
      get labels(){return ["TYPE",values[0]>2?"DEPTH":"TARGET"]},
      choices:()=>[1,2,4,8].map(n=>({
        label:n===1?"1 Bar":n+" Bars",selected:n===span,disabled:values[0]===1,
        run(){span=n}
      })),
      previewValue(index){if(index===0&&values[0]===1)span=1},
      format:(value,index)=>index?value+"%":sequenceTypes[value]||clear,
      gridReadout:()=>values[0]?sequenceTypes[values[0]]+" "+values[1]+"%":clear,
      write(){
        clearBarAutomation(sequenceCell(row,lane));
        if(values[0])gridState.set(sequenceCell(row,lane,"f"),sequenceTypes[values[0]]+" "+values[1]+" "+span);
      },
      refresh:()=>renderGrid(page)
    };
  }

  function automationLabel(row,lane){
    const cmd=sequenceCommand(row,lane);
    if(cmd)return sequenceTypes[cmd.type]+" "+cmd.amount+"%";
    for(let i=1;i<=7&&i<=row;i++){
      const prior=sequenceCommand(row-i,lane);
      if(prior)return prior.bars>i?"":clear;
    }
    return clear;
  }

  const grid = {
    stateKey: ipSequenceStateKey,
    cells: Array.from({ length: rowsPerPage * columns }, (_, index) => {
      const slot = index + 1;
      return {
        slot, get color() { return laneAt(slot)?.color ?? "color-ip-white"; },
        state: "empty", locked: !laneAt(slot, true)
      };
    }),
    visualState: (value) => value === "empty" ? "empty" : "on"
  };

  for (let page = 1; page <= IP_SEQUENCE_PAGE_COUNT; page += 1) {
    const rowOffset = (page - 1) * rowsPerPage;
    const rowLabels = ALL_ROW_LABEL_ENTRIES.map(({ slot }) => ({ slot, text: String(rowOffset + slot) }));
    const shared = {
      color: "color-ip-white", title: "interPhace", bottomMode: "page-navigation",
      grid, rowOffset, rowLabels
    };

    const location = `iP-b1-p${page}`;
    const sequenceActive = (slot) => Boolean(laneAt(slot) && gridState.has(ipSequenceStateKey(location, slot)));
    const automationGrid = {
      ...grid,
      cells: grid.cells.map((cell) => ({
        slot: cell.slot, state: cell.state,
        get color() { return cell.color; },
        get locked() { return !sequenceActive(cell.slot); }
      })),
      visualState: (value, slot) => sequenceActive(slot) ? "on" : "empty"
    };
    DISPLAY_RECIPES[location] = {
      ...shared, location,
      grid:{...grid,cells:grid.cells.map(cell=>{
        const lane=(cell.slot-1)%columns;
        if(lane!==4&&lane!==5)return cell;
        return {slot:cell.slot,state:cell.state,color:lanes[lane].color,press:{onClick(){
          const key=ipSequenceStateKey(location,cell.slot);
          if(gridState.has(key))gridState.delete(key);
          else gridState.set(key,"On");
          clearBarAutomation(key);
          renderGrid(DISPLAY_RECIPES[location]);
          queueProjectSave();
        }}};
      })},
      get bottom() {
        const buttons=ipWorkingButtons(1,resetGridPage);
        buttons[4]={icon:"random",label:"Generate",color:"color-ip-white",press:{onClick:generateSequence}};
        return buttons;
      },
      onEnter() { ipSequencePage = page; },
      ...(page === 1 && {
        onReset() { ipSequencePage = 1; },
        captureSnapshotState: () => [ipSequencePage, true],
        restoreSnapshotState([page = 1] = []) {
          ipSequencePage = page;
        }
      }),
      acceptsSavedStep: (slot, value, field) => savedLane(slot, field)?.entries.includes(value),
      stepEditor: (slot) => sequencerEditor(slot, rowOffset),
      stepLabel(slot,value) {
        if(value==="empty")return "";
        return [4,5].includes((slot-1)%columns)?"On":value.replace(/^Step /,"");
      }
    };

    // Both saved locations resolve to the same editor for old project cursors.
    for (const mode of ["v","f"]) {
      const id = `iP-b3-p${page}${mode}`;
      DISPLAY_RECIPES[id] = {
        ...shared, location:id, grid:automationGrid, nameplate:"fades",
        get bottom(){return ipWorkingButtons(3,resetGridPage)},
        onEnter(){ipSequencePage=page},
        acceptsSavedStep:(slot,value,field)=>Boolean(savedLane(slot,field) &&
          (volumeEntries.includes(value)||mode==="f"&&(["Rise","Decay"].includes(value)||parseSequenceCommand(value)))),
        stepEditor:slot=>automationEditor(DISPLAY_RECIPES[id],slot),
        stepLabel:slot=>sequenceActive(slot)?automationLabel(rowOffset+Math.floor((slot-1)/columns),(slot-1)%columns):""
      };
    }
  }
}
