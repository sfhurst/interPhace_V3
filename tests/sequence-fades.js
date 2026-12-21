// Disposable browser test using real Web Audio gain nodes.
(async()=>{
 const assert=(v,m)=>{if(!v)throw Error(m)};
 const go=x=>changeDisplay(x,true);
 const slot=n=>document.querySelectorAll("#ui-grid button")[n-1];
 const dialog=document.querySelector("#ui-modal");
 const slide=(i,v)=>{
   const input=dialog.querySelectorAll("input")[i];
   input.value=v;input.dispatchEvent(new Event("input",{bubbles:true}));
 };
 const clear=()=>{for(const k of gridState.keys())if(/^iP-b[13]-/.test(k))gridState.delete(k)};
 clear();go("iP-b1-p1");
 if(visibleBars()===8){
   for(const id of [5,6]){
     slot(id).click();
     assert(gridState.get(sequenceCell(0,id-1))==="On"&&!dialog.open,"one tap on");
     slot(id).click();
     assert(!sequenceLength()&&!dialog.open,"one tap off");
   }
 }
 gridState.set(sequenceCell(0,1),"B1");
 go("iP-b3-p1f");
 slot(2).click();slide(0,3);
 assert(dialog.textContent.includes("DEPTH"),"depth label");
 slide(0,2);slide(1,35);
 document.querySelectorAll("#ui-modal-grid button")[1].click();
 document.querySelector("#ui-modal-display").click();
 assert(gridState.get(sequenceCell(0,1,"f"))==="Fade 35 2","modal fade");
 slot(2).click();slide(0,0);document.querySelector("#ui-modal-display").click();
 assert(!sequenceCommand(0,1),"clear");
 clear();
 const put=(row,lane,cmd)=>{
   gridState.set(sequenceCell(row,lane),"On");
   if(cmd)gridState.set(sequenceCell(row,lane,"f"),cmd);
 };
 for(const lane of [4,5]){
   ["Level 83 1","Fade 35 2",null,null,"Fade 83 2",null,"Duck 100 1","Dip 50 1",null].forEach((cmd,r)=>put(r,lane,cmd));
   put(10,lane,"Level 0 1");
 }
 const doc=JSON.parse(JSON.stringify(captureProjectDocument()));
 importProjectDocument(doc);
 assert(sequenceLength()===11&&sequenceCommand(1,4).amount===35,"restore");
 const ctx=new OfflineAudioContext(2,48000*12,48000);
 let now=0;
 const clock={...stepTiming(240,0),position:()=>({bar:Math.floor(now)})};
 const scheduler=createSequence({get currentTime(){return now},createGain:()=>ctx.createGain()},clock);
 const merge=ctx.createChannelMerger(2);merge.connect(ctx.destination);
 for(let i=0;i<2;i++){
   const source=ctx.createConstantSource();source.connect(scheduler.gate(i+4)).connect(merge,0,i);source.start();
 }
 for(now=0;now<12;now+=.025)scheduler.schedule();
 const result=await ctx.startRendering();
 for(let c=0;c<2;c++){
   const data=result.getChannelData(c);
   for(const [time,expected] of [[.5,.83],[1.5,.71],[2,.59],[2.5,.47],[3.5,.35],[4.5,.47],[5,.59],[5.5,.71],[6.5,.415],[7.5,.415],[8.25,.83],[9.5,0],[10.5,0],[11.5,.83]]){
     const actual=data[Math.round(time*48000)];
     assert(Math.abs(actual-expected)<.002,"level "+time+" got "+actual);
   }
   for(let i=1;i<data.length;i++)assert(Math.abs(data[i]-data[i-1])<.002,"edge");
 }
 clear();
 put(15,4,"Fade 0 4");put(16,4);put(17,4,"Level 75 1");
 const s=createSequence(ctx,clock);
 assert(s.at(16).lanes[4].points[0]===.75&&s.at(17).lanes[4].points[0]===.75,"page boundary and interruption");
 for(const type of sequenceTypes.slice(3)){
   const state={level:.83};
   put(0,5,type+" 100 1");put(1,5);
   const curve=sequenceEnvelope(0,5,state);
   assert(Math.min(...curve)===0&&sequenceEnvelope(1,5,state)[0]===.83,type);
 }
 const state={level:.8};
 put(0,5,"Duck 100 4");put(1,5,"Fade 0 1");
 sequenceEnvelope(0,5,state);
 assert(sequenceEnvelope(1,5,state)[0]===.2,"take over from playing level");
 gridState.set(sequenceCell(0,5,"v"),"0%");
 gridState.set(sequenceCell(0,5,"f"),"100%");
 assert(sequenceEnvelope(0,5,{level:1}).join()==="0,1","legacy");
 return "fades passed "+innerWidth;
})();
