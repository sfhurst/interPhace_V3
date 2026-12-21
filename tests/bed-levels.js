(async()=>{
 const assert=(v,m)=>{if(!v)throw Error(m)};
 const mix=DISPLAY_RECIPES["iP-b2-p1"];
 const db=(name,solo=false)=>Math.round(20*Math.log10(mix.channelGain("mixer."+name,solo))*10)/10;
 changeDisplay(mix.location,true);
 const legacy=JSON.parse(JSON.stringify(captureProjectDocument()));
 legacy.version=2;
 legacy.snapshots.iP=[structuredClone(legacy.state)];
 legacy.state.parameters["mixer.noise"]=-33;
 legacy.state.parameters["mixer.drone"]=-21;
 for(let i=0;i<2;i++){
  importProjectDocument(legacy);
  assert(parameterState["mixer.noise"]===-9&&parameterState["mixer.drone"]===-3,"readout");
  assert(db("noise")===-33&&db("drone")===-21&&db("noise",true)===-33&&db("drone",true)===-21,"legacy");
 }
 const next=JSON.parse(JSON.stringify(captureProjectDocument()));
 assert(next.version===4,"new format");
 importProjectDocument(next);
 assert(db("drone")===-21,"no second trim");
 loadSnapshot("iP",next.snapshots.iP[0]);
 changeDisplay(mix.location,true);
 assert(db("drone")===0&&db("noise")===0,"legacy default");
 const aligned=()=>{
  const inputs=[...document.querySelectorAll("#ui-sliders input")].filter(el=>el.dataset.parameterKey?.startsWith("mixer."));
  assert(inputs.length===6&&inputs.every(el=>+el.min===-60&&+el.max===6&&+el.step===.5&&+el.value===0),"uniform zero");
  const rect=inputs[0].getBoundingClientRect();
  assert(rect.width>0&&inputs.every(el=>el.getBoundingClientRect().left===rect.left&&el.getBoundingClientRect().width===rect.width),"track alignment");
 };
 aligned();
 const v3=structuredClone(legacy);v3.version=3;
 for(const state of [v3.state,v3.snapshots.iP[0]])Object.assign(state.parameters,{"mixer.legacyBeds":true,"mixer.noise":0,"mixer.drone":0});
 Object.assign(v3.snapshots.iP[0].parameters,{"mixer.noise":30,"mixer.drone":24});
 importProjectDocument(v3);aligned();
 assert(db("noise")===-24&&db("drone")===-18,"zeroed Update 56");
 importProjectDocument(JSON.parse(JSON.stringify(captureProjectDocument())));
 loadSnapshot("iP",snapshotCollection("iP")[0]);changeDisplay(mix.location,true);
 assert(db("noise")===6&&db("drone")===6&&db("noise",true)===6,"upper legacy gain");
 for(const k of pageParameterKeys(mix))delete parameterState[k];
 changeDisplay(mix.location,true);
 assert(db("noise")===-24&&db("drone")===-18&&db("noise",true)===0&&db("drone",true)===0,"new defaults");
 assert(+document.querySelector("#ui-slider-s05-input").max===6,"new range");
 assert(db("arpSynth")===0&&db("snare")===0,"unaffected");
 const orig=createBedAudition,flags=[];
 createBedAudition=(ctx,clock,backend)=>{flags.push(clock.bedSolo);return orig(ctx,clock,backend)};
 try{
  for(const loc of [mix.location,"dnP-b1-p1","nP-b1-p1"]){
   changeDisplay(loc,true);document.querySelector("#ui-top-transport").click();
   await new Promise(r=>setTimeout(r,650));
   changeDisplay(loc===mix.location?"nP-b1-p1":mix.location,true);
   playback.stop();
  }
  assert(flags.join()==="false,true,true","modes "+flags);
 }finally{createBedAudition=orig}
 return "levels passed "+innerWidth;
})();
