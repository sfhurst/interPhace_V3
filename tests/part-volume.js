// Disposable project. Requires Web Audio and permission for playback.
(async()=>{
 const ok=(v,label)=>{if(!v)throw Error(label)};
 const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const original=createIdeaMix,ports=new Map();
 const board=DISPLAY_RECIPES["aP-b1-p1"];
 const h=ideaLevelKey(1,"harmony"),m=ideaLevelKey(2,"melody");
 const note=(d,v)=>({d,v,l:16,o:0});
 const score={harmony:[{t:0,notes:[note(0,70),note(2,50)],pin:true}],melody:[{t:0,notes:[note(7,48)]}],links:{harmony:[],melody:[]}};
 const json=x=>JSON.stringify(x);
 const open=(p,part)=>{
  parameterState["arp.p"+p+".view"]=part;
  changeDisplay(ideaPage(p).location,true);
 };
 const set=v=>{
  const input=document.getElementById("ui-slider-s02-input");
  input.value=v;input.dispatchEvent(new Event("input",{bubbles:true}));
 };
 parameterState["arp.loopLength"]=0;
 parameterState["project.tempo"]=60;
 // Keep the Pretty envelope sounding through all three fader gestures.
 parameterState["synth.pretty.contour.bodyDecay"]=100;
 parameterState["synth.pretty.contour.release"]=100;
 changeDisplay(board.location,true);resetArpPage(board,1,1);
 for(const p of [1,2])gridState.set(ideaKey(p),structuredClone(score));
 placeArrangement(1,0,1,2,1,16);
 createIdeaMix=(ctx,outputs)=>{
  const mix=original(ctx,outputs),route=mix.route;
  mix.route=(key,v)=>{
   const inputs=route(key,v);
   ports.set(key,inputs);
   return inputs;
  };
  return mix;
 };
 const play=document.getElementById("ui-top-transport");
 const gain=key=>ports.get(key)?.instrument.gain.value;
 try{
  for(const kind of ["tone","fm","pretty"]){
   const tone=kind==="tone";
   parameterState.synthEnginePretty=kind==="pretty";
   parameterState["arp.tone"]=tone;
   parameterState[h]=75;parameterState[m]=75;
   ports.clear();changeDisplay(board.location,true);playback.refreshArpCache();
   await delay(950);play.click();await delay(850);
   ok(gain(h)===1&&gain(m)===1,"mixed source routing "+tone+" "+[...ports.keys()]);
   open(1,"harmony");set(0);await delay(180);
   ok(gain(h)<.001&&gain(m)===1,"harmony only");
   set(30);await delay(160);
   ok(Math.abs(gain(h)-.4)<.001&&gain(m)===1,"restore held note");
   open(2,"melody");set(100);await delay(160);
   ok(Math.abs(gain(m)-4/3)<.001&&Math.abs(gain(h)-.4)<.001,"melody only");
   ok(json(ideaScore(1))===json(score)&&json(ideaScore(2))===json(score),"unchanged velocities");
   playback.stop();await delay(250);
  }
  parameterState["arp.tone"]=true;
  open(1,"phrase");ports.clear();play.click();await delay(800);
  ok(gain(ideaLevelKey(1,"melody"))===1&&Math.abs(gain(h)-.4)<.001,"B2 phrase");
  playback.stop();
 }finally{playback.stop();createIdeaMix=original}
 const patch=JSON.parse(json(capturePatchDocument("arp")));
 parameterState[h]=0;importProjectDocument(patch);
 ok(ideaLevel(h)===.4&&ideaLevel(m)===4/3,"patch");
 delete patch.state.parameters[h];patch.state.parameters["arp.p1.entry.harmony.volume"]=15;
 importProjectDocument(patch);
 ok(ideaLevel(h)===1&&json(ideaScore(1))===json(score),"old patch");
 parameterState[m]=0;
 const plan=v=>{parameterState[h]=v;return planMelodyKit()};
 const full=plan(75),half=plan(30),silent=plan(0);
 const peak=async plan=>{
  const events=plan.phrases.find(x=>x.phrase===1).events;
  const wav=await melodyCut(plan,events,null,0,plan.barTime);
  return wav[0].reduce((a,v)=>Math.max(a,Math.abs(v)),0);
 };
 const a=await peak(full),b=await peak(half),c=await peak(silent);
 ok(a>.0001&&Math.abs(b/a-.4)<.002&&c===0,"WAV "+[a,b,c]);
 return "part gains and WAVs "+[a,b,c];
})();
