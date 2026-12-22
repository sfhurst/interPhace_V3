// Run in a disposable browser session with a fresh project. Changes temporary grid data.
(async () => {
 const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
 const previousAlert = window.alert;
 try {
  const assert=(v,m)=>{if(!v)throw Error(m)};
  const play=document.getElementById("ui-top-transport"),go=id=>{changeDisplay(id);assert(activeProjectLocation()===id,id)};
  const mix="iP-b2-p1",keys=DISPLAY_RECIPES[mix].sliders.map(s=>s.key),active=()=>keys.filter(k=>!playback.sessionMute(k)).map(k=>k.slice(6)).join();
  const errors=[];window.alert=m=>errors.push(m);
  parameterState["project.tempo"]=150;
  for(let i=1;i<=121;i+=8){
   for(let n=1;n<=3;n++)gridState.set("dP-b1-p"+n+":"+i,"on");
   gridState.set("aP-b1-p2:"+i,"on");
  }
  for(let i=65;i<97;i++)gridState.set("aP-b2-p3:"+i,"1");
  parameterState.droneNoiseOpposedOrbit=false;
  const drum="kick,snare,hat",full="arpSynth,"+drum+",noise,drone,bass";
  for(const [id,want] of [["dP-b1-p1",drum],["dP-b3-p2c",drum],["dP-b2-p1","kick"],["dP-b2-p2","snare"],["dP-b2-p3","hat"],["aP-b1-p2","arpSynth"],["aP-b2-p3","arpSynth"],["sP-b1-p1fm","arpSynth"],["nP-b1-p1","noise"],["nP-b1-p2","drone"],["bP-b1-p1","bass"],["bP-b2-p1","bass"],["bP-b4-p1","bass"],[mix,full]]){
   go(id);if(id===mix)parameterState.arpPlayback=false;
   cacheDiagnostics.reset();play.click();
   const mode=parameterState.arpPlayback;
   for(const view of ["dP-b2-p3","sP-b4-p1fm","aP-b1-p4","aP-b2-p1","nP-b1-p2","nP-b1-p1",mix,"dP-b1-p2"]){
   go(view);assert(playback.auditionLocation()===id && active()===want && parameterState.arpPlayback===mode,id+" changed on "+view+" "+active());
   }
   await sleep(670);
   assert(!errors.length,errors.join());assert(active()===want,id+" after startup");
   const counts=cacheDiagnostics().playback;
   const heard=Object.keys(counts).filter(k=>counts[k].hits+counts[k].liveFallbacks);
   console.error(id,active(),heard.join());
   for(const key of ["kick","snare","hat"])assert(heard.includes(key)===want.includes(key),id+" "+key);
   if(id.startsWith("aP"))assert(heard.includes("arpTone"),"arp phrase");
   if(id.startsWith("sP")||id===mix)assert(heard.includes("fm"),"FM");
   if(id===mix){
   go("dP-b2-p2");const x=document.getElementById("ui-slider-s01-input");x.value=81;x.dispatchEvent(new Event("input",{bubbles:true}));
   await sleep(650);assert(audioCache.read("drum.snare",JSON.stringify(drumSettings(1)))&&drumSettings(1)[0]===81&&active()===full,"edit in mix");
   }
   play.click();await sleep(180);
  }
  return "Navigation checks passed";
 } finally {
   playback.stop();
   window.alert = previousAlert;
 }
})();
