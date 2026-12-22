// Disposable browser project, with audio enabled.
(async()=>{
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 changeDisplay("nP-b6-p1",true);
 const s=document.querySelector("#ui-slider-s02-input");
 check(s.dataset.parameterKey==="bed.ducking"&&Number(s.value)===0,"default");
 s.value=65;s.dispatchEvent(new Event("input",{bubbles:true}));
 check(captureSnapshot("nP").parameters["bed.ducking"]===65,"snapshot");
 writeDrumValue(1,"v",1,100);
 writeDrumValue(1,"c",1,100);
 const kit=planDrumKit(["kick"]);
 const plans=planBedLoops(["noise","drone"],kit);
 check(plans.every(p=>p.duck.hits.length===kit.tracks[0].events.length),"shared drum take");
 const levels=plans.map(p=>{
  const c=[new Float32Array(48000).fill(1),new Float32Array(48000).fill(1)];
  duckBedLoop(c,48000,p.duck);
  check(c[0][580]===c[1][580]&&c[0][580]<c[0][9000],"stereo recovery");
  return c[0][580];
 });
 check(levels[1]===levels[0],"shared amounts");
 const ctx=new OfflineAudioContext(2,48000,48000);
 const clock={...stepTiming(120,0),tempo:120,startAt:0,kicks:[{time:.05,strength:1}]};
 const bed=createBedAudition(ctx,clock,()=>{const node=ctx.createConstantSource();node.port={postMessage(){}};node.start();return node});
 const out=(await ctx.startRendering()).getChannelData(0);
 bed.stop();
 check(out[0]===0&&out[3000]<out[2200]&&out[17000]>out[3000],"audio gain envelope");
 parameterState["bed.ducking"]=0;
 check(!planBedLoops(["noise"],kit)[0].duck,"bypass");
 return "ducking "+innerWidth;
})();
