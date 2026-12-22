// Run with node tests/bed-merge.js from the source folder.
// Execute the actual classic-script registry with a minimal DOM stub, no audio/UI.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const scripts=[...fs.readFileSync('index.html','utf8').matchAll(/<script src="\.\/([^"]+)"/g)].map(x=>x[1]);
const shell={dataset:{displayLocation:'nP-b1-p1'}};
const ctx=vm.createContext({console,assert,structuredClone,window:{addEventListener(){},matchMedia(){return {matches:false,addEventListener(){}}}},
 document:{documentElement:{dataset:{}},addEventListener(){},querySelectorAll(){return []},getElementById(){return shell}},
 setTimeout,clearTimeout,performance,localStorage:{setItem(){}}});
for(const script of scripts){
 let code=fs.readFileSync(script,'utf8');
 if(script==='display.js')code=code.replace(/\nstart\(\);\s*$/,'\n');
 vm.runInContext(code,ctx,{filename:script});
}
vm.runInContext(`
  synthParameterKeys=stateScope("sP").parameterKeys;
  drawnEnvelopeEditor={readCurve:()=>Array(128).fill(0),restoreCurve(){}};
  playback={stop(){},sessionMute(){},setSessionMute(){}};
  changeDisplay=(id)=>{document.getElementById("ui-shell").dataset.displayLocation=id;
    if(/^nP-b[1-4]-/.test(id))lastWorkingDisplayByPhace.nP=id;};
  renderGrid=()=>{}; // This VM tests state/recipes rather than browser DOM painting.
  drawPagePreview=()=>{};
  indexSliderReadouts();
  for(const recipe of Object.values(DISPLAY_RECIPES)) recipe.onStart?.();
  const check=(v,m)=>assert.ok(v,m);
  check(!PHACE_INITIAL_DISPLAYS.dnP && PHACE_SELECTOR_BOTTOM.length===6 && PHACE_SELECTOR_BOTTOM[5].workingPhace==="bP","bass sixth slot");
  for(let bank=1;bank<=4;bank++)for(let page=1;page<=2;page++){
    const r=DISPLAY_RECIPES["nP-b"+bank+"-p"+page];
    check(r.color===(page===1?"color-np-purple":"color-dnp-mint"),"engine color");
    check(r.bottom[bank-1].target==="nP-b"+bank+"-p"+(3-page)&&r.bottom[bank-1].active,"active toggles");
    r.bottom.slice(0,4).forEach((b,i)=>check(b.target==="nP-b"+(i+1)+"-p"+(i+1===bank?3-page:page),"bank selection"));
    check(r.bottom[5].target==="nP-b6-p1","shared settings");
  }
  const generated=[];
  const originalRandomize=randomizeSliders, originalRender=renderSliderChanges;
  randomizeSliders=r=>generated.push(r.location);renderSliderChanges=()=>{};
  const active=DISPLAY_RECIPES["nP-b2-p2"];
  active.bottom[4].press.onClick(active);
  check(generated.join()==="nP-b2-p2","short generate");
  generated.length=0;active.bottom[4].press.onHold(active);
  check(generated.join()==="nP-b1-p2,nP-b2-p2,nP-b3-p2,nP-b4-p2","hold generate only selected engine");
  randomizeSliders=originalRandomize;renderSliderChanges=originalRender;
  changeDisplay("nP-b2-p2"); check(bedSourceFor("nP-b6-p1").name==="drone","B6 returns to drone");
  check(bedSourceFor("nP-b3-p1").name==="noise","noise audition");
  const mix=DISPLAY_RECIPES["iP-b2-p1"];
  const db=key=>Math.round(20*Math.log10(mix.channelGain(key)));
  for(const [name,trim] of Object.entries({arpSynth:-3,kick:0,snare:0,hat:0,noise:-27,drone:-21,bass:0})){
    const key="mixer."+name;
    check(db(key)===trim,"calibration "+name);
    check(mix.channelGain(key,true)===mix.channelGain(key),"no audition bypass "+name);
    for(const fader of [-60,-6,6]){
      parameterState[key]=fader;
      check(db(key)===trim+fader,"relative fader "+name);
    }
    delete parameterState[key];
    playback.sessionMute=k=>k===key;
    check(mix.channelGain(key)===0,"mute "+name);
    playback.sessionMute=()=>undefined;
  }
  const master=DISPLAY_RECIPES["iP-b2-p2"];
  check(master.pageTitle==="mastering"&&master.sliders.length===7&&!master.grid&&!master.toggles,"master uses slider-only faceplate");
  check(master.sliders.every(s=>s.value===0&&s.color==="color-ip-white"&&s.key.startsWith("master.")),"neutral independent controls");
  mix.onEnter();
  check(mix.bottom[1].active&&mix.bottom[1].pageNumber===1&&mix.bottom[1].target===master.location,"B2 P1 cycles to P2");
  master.onEnter();
  check(master.bottom[1].active&&master.bottom[1].pageNumber===2&&master.bottom[1].target===mix.location,"B2 P2 cycles to P1");
  check(ipWorkingButtons(1)[1].target===master.location,"B2 remembers mastering within navigation");
  check(validSavedLocation(master.location,"iP"),"master valid project location");
  for(const slider of master.sliders) {
    parameterState[slider.key]=slider.max;
    check(sliderValueText(slider,slider.max,master).endsWith(slider.format==="db"?" dB":"%"),"correct mastering units");
  }
  const masterSnapshot=captureSnapshot("iP");
  validateFileParameters(masterSnapshot.parameters,Object.values(DISPLAY_RECIPES));
  for(const slider of master.sliders)check(masterSnapshot.parameters[slider.key]===slider.max,"project snapshot stores mastering parameter");
  parameterState["mixer.kick"]=-4;
  const savedRenderSliders=renderSliderChanges;renderSliderChanges=()=>{};
  master.bottom[1].press.onHold(master);
  renderSliderChanges=savedRenderSliders;
  check(master.sliders.every(s=>parameterState[s.key]===0)&&parameterState["mixer.kick"]===-4,"master reset leaves mixer alone");
  master.sliders.forEach(s=>delete parameterState[s.key]);delete parameterState["mixer.kick"];
  mix.onEnter();
  const bass=DISPLAY_RECIPES["bP-b1-p1"];
  check(bass.grid.cells.length===128&&PHACE_INITIAL_DISPLAYS.bP===bass.location&&!bass.pageTitle,"bass pattern chassis without page title");
  check(bassPitchName(1)===ideaName(36+timing("rootClass")),"bass root register");
  const editor=bass.stepEditor(1);
  editor.values[0]=3;editor.values[1]=3;editor.write();
  check(bassNote(1)[0]===3&&bass.grid.visualState(null,9)==="dim"&&bass.grid.visualState(null,33)==="empty","pitch and duration");
  const performanceGrid=DISPLAY_RECIPES["bP-b3-p1"];
  check(!performanceGrid.pageTitle&&performanceGrid.grid.cells.length===128&&performanceGrid.rowLabels.length===16,"full untitled bass performance grid");
  check(gridStateKey(performanceGrid,1)===bassNoteKey(1)&&performanceGrid.grid.visualState(null,1)==="on"&&performanceGrid.grid.visualState(null,9)==="dim","performance grid follows B1");
  check(!performanceGrid.stepEditor,"no provisional performance editing");
  check(bass.acceptsSavedStep(1,bassNote(1),undefined)&&!bass.acceptsSavedStep(1,[1,99],undefined),"note validation");
  DISPLAY_RECIPES["bP-b2-p2"].onEnter();
  check(bass.bottom[1].target==="bP-b2-p2","remember pattern window");
  const b2a=DISPLAY_RECIPES["bP-b2-p1"],b2b=DISPLAY_RECIPES["bP-b2-p2"];
  check(b2a.grid.cells.length===64&&b2a.grid.cells[0].slot===65&&b2a.rowLabels[0].slot===9,"shared half grid");
  check(bassHalfSlot(1,65)===1&&bassHalfSlot(1,66)===65&&bassHalfSlot(2,65)===5,"desktop half grid maps B1 timeline");
  const halfEditor=b2a.stepEditor(65);
  halfEditor.values[0]=5;halfEditor.values[1]=4;halfEditor.write();
  check(bassNote(1)[0]===5&&b2a.stepLabel(65)===bass.stepLabel(1)&&gridStateKey(b2a,65)===bassNoteKey(1),"B2 edits B1 directly");
  check(b2a.grid.visualState(null,73)==="dim"&&bassPreview(1).events[0].gateSteps===6,"duration and preview");
  b2a.onTitleClick();
  check(b2a.mode()==="phrase"&&b2a.envelope&&!b2a.grid&&isPhrasePreview(b2a),"phrase canvas mode");
  b2a.onTitleClick();
  check(b2a.mode()==="grid"&&!b2a.envelope&&b2a.grid.cells.length===64,"half-grid mode");
  b2b.stepEditor(65).write();
  check(bassNote(5)[0]===1,"second window independent of first");
  compactScreen.matches=true;
  check(b2a.grid.cells.length===32&&bassHalfSlot(2,65)===3&&bassPreview(2).steps===32,"compact window mapping");
  compactScreen.matches=false;
  b2b.clearStep(65);check(!bassNote(5),"half-grid delete");
  bassWriteNote(1,3,3);
  const voice=DISPLAY_RECIPES["bP-b4-p1"],env=DISPLAY_RECIPES["bP-b4-p2"],tone=DISPLAY_RECIPES["bP-b4-p3"];
  for(const [page,next,key] of [[voice,env,"bass.voice.sub"],[env,tone,"bass.envelope.attack"],[tone,voice,"bass.synthesis.cutoff"]]){
    page.onEnter();
    check(page.bottom[3].target===next.location&&page.sliders[0].key===key,"sound page cycle");
  }
  check(bass.bottom[3].target===tone.location,"remember synthesis page");
  parameterState["bass.voice.sub"]=54;
  parameterState["bass.ducking"]=45;
  parameterState["mixer.bass"]=-6;
  const bassSnapshot=captureSnapshot("bP");
  bass.clearStep(1);parameterState["bass.ducking"]=0;
  applySnapshot("bP",bassSnapshot);
  check(bassNote(1)[0]===3&&parameterState["bass.ducking"]===45,"bass snapshot");
  const bassProject=JSON.parse(JSON.stringify(captureProjectDocument()));
  importProjectDocument(bassProject);
  check(bassNote(1)[0]===3&&parameterState["mixer.bass"]===-6&&parameterState["bass.voice.sub"]===54&&parameterState["bass.ui.voicePage"]===3,"bass project round trip");
  delete parameterState["mixer.bass"];
  parameterState["bass.pattern.density"]=100;parameterState["bass.pattern.syncopation"]=0;
  parameterState["bass.pattern.variety"]=0;parameterState["bass.pattern.length"]=3;
  generateBassPattern();
  check(bassNote(1)[0]===1&&bassNote(33)[0]===1&&bassNote(9)===undefined,"quarter-note generator");
  parameterState["bass.pattern.length"]=7;generateBassPattern();
  check(bassNote(1)[1]===7&&bassNote(33)===undefined,"long note generation avoids overlap");
  bassWriteNote(1,5,0);parameterState["bass.pattern.length"]=3;
  b2b.bottom[4].press.onClick(b2b);
  check(bassNote(1)[0]===5&&bassNote(5)[0]===1&&bassNote(37)[0]===1,"B2 generates only active window");
  bassWriteNote(121,1,7);bassWriteNote(2,3,0);
  check(bassPreview(1).events.some(e=>e.t===15&&e.gateSteps===1),"preview clips overlap at new onset");
  const scope=stateScope("nP");
  check(scope.recipes.length===9&&scope.parameterKeys.has("noise.noise.tone")&&scope.parameterKeys.has("drone.voice.source")&&scope.parameterKeys.has("droneNoiseOpposedOrbit"),"shared scope");
  const set=(k,v)=>parameterState[k]=v;
  set("noise.noise.tone",67);set("drone.voice.source",35);set("bed.ducking",45);set("bed.exportLength",1);set("droneNoiseOpposedOrbit",false);
  const slot=captureSnapshot("nP");
  set("noise.noise.tone",7);set("drone.voice.source",5);set("bed.ducking",0);set("droneNoiseOpposedOrbit",true);
  applySnapshot("nP",slot);
  check(parameterState["noise.noise.tone"]===67&&parameterState["drone.voice.source"]===35&&parameterState["bed.ducking"]===45&&parameterState.droneNoiseOpposedOrbit===false,"both engines restore");
  const legacy=JSON.parse(JSON.stringify(captureProjectDocument()));legacy.version=4;
  legacy.ui.location="dnP-b4-p1";
  const p=legacy.state.parameters;delete p["bed.ducking"];delete p["bed.exportLength"];
  Object.assign(p,{"noise.ducking":20,"drone.ducking":75,"noise.exportLength":0,"drone.exportLength":3,"drone.harmonyFollow":true});
  legacy.state.navigation={dnP:"dnP-b4-p1",nP:"nP-b2-p1"};
  legacy.snapshots.nP=[{parameters:{"noise.noise.tone":23,"noise.ducking":11},grid:[],navigation:{nP:"nP-b1-p1"},pageState:{}}];
  legacy.snapshots.dnP=[null,{parameters:{"drone.voice.source":29,"drone.ducking":66,"drone.harmonyFollow":true},grid:[],navigation:{dnP:"dnP-b1-p1"},pageState:{}}];
  importProjectDocument(legacy);
  check(activeProjectLocation()==="nP-b4-p2"&&lastWorkingDisplayByPhace.nP==="nP-b4-p2","legacy navigation");
  check(parameterState["bed.ducking"]===75&&parameterState["bed.exportLength"]===3&&!Object.hasOwn(parameterState,"drone.harmonyFollow"),"drone settings priority");
  check(snapshotCollection("nP").length===2&&snapshotCollection("nP")[0].parameters["drone.voice.source"]===29&&snapshotCollection("nP")[1].parameters["noise.noise.tone"]===23,"legacy bank priority");
  const doc=JSON.parse(JSON.stringify(captureProjectDocument()));check(doc.version===5&&!Object.hasOwn(doc.snapshots,"dnP"),"new project format");
  importProjectDocument(doc);
  const noisePatch=capturePatchDocument("noise"),dronePatch=capturePatchDocument("drone");
  check(!Object.hasOwn(noisePatch.state.parameters,"drone.voice.source")&&!Object.hasOwn(dronePatch.state.parameters,"noise.noise.tone"),"separate patch export");
  set("drone.voice.source",63);importProjectDocument(noisePatch);
  check(parameterState["drone.voice.source"]===63,"noise patch preserves drone");
  const kit={seconds:2,bars:1,tempo:120,tracks:[{index:0,events:[{bar:0,time:0,strength:1}]}]};
  const plans=planBedLoops(["noise","drone"],kit);
  check(plans.length===2&&plans.every(p=>p.seconds===120&&p.duck.amount===75&&!p.harmony),"shared WAV length and ducking");
  check(plans[0].state.values.app5_b1_p1_c2===67&&plans[1].state.values.app6_b1_p1_c1===63,"distinct DSP controls");
  console.log("Merged navigation, snapshot migration, patches, gain and export plans passed");
`,ctx);
