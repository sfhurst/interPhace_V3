// Run in a disposable browser project with Web Audio enabled.
(async()=>{
 const ok=(v,msg)=>{if(!v)throw Error(msg)};
 const page=ideaPage(1);
 parameterState["arp.p1.view"]="phrase";
 changeDisplay(page.location,true);
 updateIdea(page,"generate");
 await Promise.resolve();
 const events=arpToneEvents,prepare=prepareSynthNotes,study=ideaStudy,drums=refreshDrumCache;
 let scans=0,plans=0,studies=0,banks=0,last;
 arpToneEvents=(...args)=>{scans++;return events(...args)};
 prepareSynthNotes=plan=>{plans++;last=plan;prepare(plan)};
 ideaStudy=(...args)=>{studies++;return study(...args)};
 refreshDrumCache=()=>{banks++;drums()};
 try{
  const el=document.querySelector("#ui-slider-s03-input");
  const move=v=>{el.value=v;el.dispatchEvent(new Event("input",{bubbles:true}))};
  const current=()=>JSON.stringify([...last.playing]);
  const source={phrase:1,pattern:true};
  const plan=(step,swing=timing("swing"))=>prepareArpTones(source,step,pitchedRoot(),
    projectScaleSteps(timing("scale")),timing("tempo"),swing);
  for(const v of [25,47,68])move(v);
  await Promise.resolve();
  ok(studies===3&&plans===0&&!banks,"one composition per input, no immediate bank work");
  el.dispatchEvent(new Event("change",{bubbles:true}));
  await Promise.resolve();
  ok(plans===1&&scans>0&&ideaSettings(1,"phrase").art===68,"release submits last value");
  const first=current();
  scans=0;
  plan(0);
  ok(scans===0&&current()===first,"reused release plan");
  plan(7);
  const rotated=current();
  const expected=new Map([[pitchedRoot(),1]]);
  for(let i=0;i<ideaSize();i++){
   const step=(i+7)%ideaSize();
   for(const e of events(source,step,ideaSize(),pitchedRoot(),projectScaleSteps(timing("scale")),true,{}))
    expected.set(e.midiNote,Math.max(expected.get(e.midiNote)??1,arpGateSeconds(step,e,15/timing("tempo"),timing("swing"))));
  }
  ok(scans===0&&rotated===JSON.stringify([...expected]),"priority order and maximum gates");
  plan(7,timing("swing")+1);
  ok(scans>0,"timing invalidation");
  plan(0);
  scans=0;
  move(37);
  await new Promise(r=>setTimeout(r,160));
  ok(scans>0&&ideaSettings(1,"phrase").art===37,"timer submits edits without release");
  changeDisplay("sP-b1-p1fm",true);
  await Promise.resolve();
  scans=0;banks=0;
  const fm=document.querySelector("#ui-slider-s01-input");
  fm.value=Number(fm.min)+(fm.max-fm.min)*.39;
  fm.dispatchEvent(new Event("input",{bubbles:true}));
  await Promise.resolve();
  ok(!scans&&!banks&&synthBanks.fm.patch.version===readFmPatch().version,"patch only");
  gridState.delete(ideaKey(1));
  plan(0);
  ok(scans>0&&last.playing.size===1,"removed notes invalidate the plan");
  return "cache planning passed";
 }finally{
  arpToneEvents=events;prepareSynthNotes=prepare;ideaStudy=study;refreshDrumCache=drums;
 }
})();
