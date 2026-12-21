// Disposable browser project with Web Audio.
(async()=>{
 const ok=(v,m)=>{if(!v)throw Error(m)};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const go=id=>changeDisplay(id,true),play=()=>document.getElementById("ui-top-transport").click();
 const put=(r,l,v)=>gridState.set(sequenceCell(r,l),v);
 const clear=()=>{for(const k of gridState.keys())if(/^iP-b[13]-/.test(k))gridState.delete(k)};
 parameterState["project.tempo"]=300;parameterState.arpPlayback=true;
 const page=DISPLAY_RECIPES["iP-b1-p1"];
 go(page.location);clear();
 ok(sequenceLength()===0,"empty");
 writeArpDegrees(2,arpMelodySlot(16),[40]);
 for(let i=1;i<=3;i++)for(let bar=1;bar<=4;bar++)writeDrumValue(i,"v",bar,100);
 const gen=document.querySelector(".bottom-row button:nth-child(5)");
 gen.click();ok(sequenceLength()===16,"generate");
 ok([...gridState.values()].includes("M2B2"),"generated available melody");
 put(16,2,"B4");gen.click();ok(sequenceLength()===17,"leave later pages");
 clear();
 ok(!page.stepEditor(5)&&!page.stepEditor(6),"toggle without modal");
 put(0,1,"B2");put(0,2,"B3");put(0,3,"B4");put(0,0,"M2B2");put(0,4,"Degree 1");put(2,5,"Degree 1");
 const ctx=new OfflineAudioContext(1,3*48000,48000);
 const c={...stepTiming(240,0),position:()=>null};
 const s=createSequence(ctx,c);
 ok(s.drumSlot(0,1)===2&&s.drumSlot(0,2)===3&&s.drumSlot(0,3)===4,"independent drums");
 ok(s.at(1).lanes.every(x=>!x)&&s.at(3).index===0,"gap/loop");
 const orig=createSequence,hook=visitDrumStep,heard=[];
 let active;
 createSequence=(...args)=>active=orig(...args);
 visitDrumStep=(i,slot,...a)=>{heard.push([i,slot]);return hook(i,slot,...a)};
 try{
  await wait(650);cacheDiagnostics.reset();play();await wait(680);
  ok(active,"sequencer launched");
  ok(heard.some(([i,v])=>i===1&&v===2)&&heard.some(([i,v])=>i===2&&v===3)&&heard.some(([i,v])=>i===3&&v===4),"live drums");
  ok(cacheDiagnostics().playback.arpTone.hits+cacheDiagnostics().playback.arpTone.liveFallbacks>0,"arp tone");
  go("iP-b2-p1");await wait(900);const n=heard.length;
  await wait(800);ok(heard.length===n,"blank bars silent");
  await wait(900);ok(heard.length>n,"wrapped after row 3");play();await wait(250);
  clear();parameterState.arpPlayback=false;put(0,0,"Step 4");go("iP-b3-p1v");
  cacheDiagnostics.reset();play();await wait(1000);ok(cacheDiagnostics().playback.fm.hits>0,"synth step");
 }finally{playback.stop();createSequence=orig;visitDrumStep=hook}
 return "sequence passed "+innerWidth;
})();
