// Disposable browser project. Exercise B2, B1, audible part selection and WAVs.
(async()=>{
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 changeDisplay("dnP-b6-p1",true);
 const btn=document.querySelector('#ui-toggles [data-parameter-key="drone.harmonyFollow"]');
 check(btn&&btn.getAttribute("aria-pressed")==="false","follow default");
 btn.click();
 check(captureSnapshot("dnP").parameters["drone.harmonyFollow"],"follow snapshot");
 const score={melody:[],harmony:[{t:0,pin:true,notes:[1,3,5].map((d,j)=>({d,o:j*.15,l:4,v:72}))}],links:{melody:[],harmony:[]}};
 gridState.set(ideaKey(1),score);
 parameterState["arp.p1.view"]="phrase";
 changeDisplay("aP-b2-p1",true);
 changeDisplay("iP-b2-p1",true);
 const plan=()=>planBedLoops(["drone"])[0];
 check(plan().harmony.chords[0].notes.length===3,"B2 roll");
 parameterState["arp.p1.view"]="melody";
 check(!plan().harmony,"solo melody");
 parameterState["arp.p1.view"]="phrase";
 placeArrangement(1,0,1,1,1,16);
 changeDisplay("aP-b1-p1",true);
 changeDisplay("iP-b2-p1",true);
 const p=plan();
 check(p.harmony.chords[0].notes.length===3,"B1 chord");
 const before=createBedAudition;
 const seen=[];
 createBedAudition=(ctx,clock,backend)=>before(ctx,clock,(name,state)=>{
   const node=backend(name,state);
   const send=node.port.postMessage.bind(node.port);
   node.port.postMessage=d=>{if(d?.type==="harmony")seen.push(d.notes);send(d)};
   return node;
 });
 try{
  document.querySelector("#ui-top-transport").click();
  for(let i=0;i<45&&!seen.some(x=>x.length===3);i++)await wait(100);
  check(seen.some(x=>x.length===3),"live chord "+JSON.stringify(seen));
  changeDisplay("dnP-b6-p1",true);
  btn.click();await wait(180);
  check(seen.at(-1).length===0,"return to original");
 }finally{playback.stop();createBedAudition=before}
 const rendered=await renderBedLoop({...p,seconds:2},()=>{});
 check(rendered.data.length>300000,"drone WAV");
 return "harmony "+innerWidth;
})();
