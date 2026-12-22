(async()=>{
 const assert=(v,m)=>{if(!v)throw Error(m)};
 const mix=DISPLAY_RECIPES["iP-b2-p1"];
 const db=name=>Math.round(20*Math.log10(mix.channelGain("mixer."+name))*10)/10;
 changeDisplay(mix.location,true);
 const legacy=JSON.parse(JSON.stringify(captureProjectDocument()));
 legacy.version=4;
 legacy.state.parameters["mixer.noise"]=0;
 legacy.state.parameters["mixer.drone"]=0;
 importProjectDocument(legacy);
 assert(db("noise")===-27&&db("drone")===-21,"new trim at zero");
 const next=JSON.parse(JSON.stringify(captureProjectDocument()));
 assert(next.version===5,"new format");
 importProjectDocument(next);
 assert(db("drone")===-21,"no second trim");
 const aligned=()=>{
  const inputs=[...document.querySelectorAll("#ui-sliders input")].filter(el=>el.dataset.parameterKey?.startsWith("mixer."));
  assert(inputs.length===7&&inputs.every(el=>+el.min===-60&&+el.max===6&&+el.step===.5&&+el.value===0),"uniform zero");
  const rect=inputs[0].getBoundingClientRect();
  assert(rect.width>0&&inputs.every(el=>el.getBoundingClientRect().left===rect.left&&el.getBoundingClientRect().width===rect.width),"track alignment");
 };
 aligned();
 assert(db("noise")===-27&&db("drone")===-21,"new defaults");
 assert(+document.querySelector("#ui-slider-s05-input").max===6,"new range");
 assert(db("arpSynth")===-3&&db("kick")===0&&db("snare")===0&&db("hat")===0,"drum reference");
 const orig=mix.channelGain, calls=[];
 mix.channelGain=function(key,...args){
  const gain=orig.call(this,key,...args);
  if(key==="mixer.noise"||key==="mixer.drone")calls.push({key,gain,args});
  return gain;
 };
 try{
  for(const loc of [mix.location,"nP-b1-p2","nP-b1-p1"]){
   calls.length=0;
   changeDisplay(loc,true);document.querySelector("#ui-top-transport").click();
   await new Promise(r=>setTimeout(r,650));
   changeDisplay(loc===mix.location?"nP-b1-p1":mix.location,true);
   await new Promise(r=>setTimeout(r,250));
   const audible=calls.filter(c=>c.gain>0);
   assert(audible.length>0,"audible playback "+loc);
   for(const c of audible){
    const target=c.key==="mixer.noise"?-27:-21;
    assert(c.args.length===0&&Math.abs(20*Math.log10(c.gain)-target)<.01,"same gain "+loc+" "+c.key);
   }
   playback.stop();
  }
 }finally{playback.stop();mix.channelGain=orig}
 return "levels passed "+innerWidth;
})();
