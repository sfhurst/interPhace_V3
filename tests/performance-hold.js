// Run on a disposable project after phrase-performance.js.
(async()=>{
 const ok=(v,label)=>{if(!v)throw Error(label)};
 const grid=document.getElementById("ui-grid"),cell=grid.children[0],dialog=document.getElementById("ui-modal");
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 changeDisplay("aP-b3-p1p",true);
 const key=performanceKey(1,1),source=arrangementAt(1,1),other=performanceKey(1,9);
 const commands=[{art:22,detail:34},{art:21},{},{},{},{},{},{variation:-1}];
 gridState.set(key,commands);gridState.set(other,[{art:40},{},{},{}]);
 const capture=grid.setPointerCapture;
 grid.setPointerCapture=()=>{};
 const pointer=(type,dx=0)=> (type==="pointerdown"?cell:grid).dispatchEvent(new PointerEvent(type,{
  pointerId:6,pointerType:"touch",button:0,bubbles:true,cancelable:true,clientX:60+dx,clientY:80}));
 try{
  pointer("pointerdown");pointer("pointerup");
  ok(dialog.open,"short tap opens");stepEditor.close();
  pointer("pointerdown");pointer("pointercancel");
  ok(!dialog.open&&!cell.dataset.pressFill&&gridState.has(key),"cancel");
  pointer("pointerdown");pointer("pointermove",18);
  ok(dialog.open&&!cell.dataset.pressFill,"drag cancels hold");
  await wait(HOLD_MS+40);pointer("pointerup",18);await wait(250);
  ok(!dialog.open&&gridState.has(key)&&gridState.get(key)!==commands,"long drag commits");
  pointer("pointerdown");pointer("pointermove",2);
  ok(cell.dataset.pressFill==="two","press feedback");
  await wait(HOLD_MS+40);
  ok(!dialog.open&&gridState.has(key),"pending release");
  pointer("pointerup",2);
  ok(!dialog.open&&!cell.dataset.pressFill&&!hasPerformance(gridState.get(key))&&gridState.get(key)[7].variation===-1,"clear without opening");
  ok(source&&arrangementAt(1,1)===source&&cell.textContent==="----","source preserved");
  ok(gridState.get(other)[0].art===40&&!lastPerformanceChoice,"neighbors and copy");
 }finally{grid.setPointerCapture=capture}
 return "hold passed "+innerWidth;
})();
