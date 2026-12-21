// Run in a disposable project. Synthetic pointer events cannot claim native capture.
(async()=>{
 const ok=(condition,label)=>{if(!condition)throw Error(label)};
 const grid=document.getElementById("ui-grid"),dialog=document.getElementById("ui-modal");
 const display=document.getElementById("ui-modal-display");
 const lengthHidden=()=>document.getElementById("ui-modal-slider-2").classList.contains("is-hidden");
 const options=document.querySelectorAll("#ui-modal-grid button");
 const tap=i=>grid.children[i-1].click();
 const cancel=()=>document.body.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,cancelable:true}));
 const slide=v=>{const input=dialog.querySelector("input");input.value=v;input.dispatchEvent(new Event("input",{bubbles:true}))};
 const go=id=>changeDisplay(id,true);
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const pointer=(el,type,x,y)=>el.dispatchEvent(new PointerEvent(type,{pointerId:4,pointerType:"mouse",clientX:x,clientY:y,bubbles:true,cancelable:true,button:0}));
 const board=DISPLAY_RECIPES["aP-b1-p1"];
 go(board.location);resetArpPage(board,1,1);lastArrangementChoice=undefined;
 const ref=()=>arrangementAt(1,1);
 const show=dialog.show,layouts=[];
 dialog.show=function(){
  layouts.push([lengthHidden(),options[0].classList.contains("is-hidden")]);
  return show.call(this);
 };
 const capture=grid.setPointerCapture;
 grid.setPointerCapture=()=>{};
 try{
  pointer(grid.children[0],"pointerdown",50,50);
  ok(!dialog.open,"press stays hidden");
  pointer(grid,"pointermove",54,47);await wait(280);
  ok(!dialog.open&&!layouts.length,"no partial frame during press");
  pointer(grid,"pointerup",54,47);
  ok(JSON.stringify(layouts)==="[[false,false]]","full layout at first show");
  ok(!lengthHidden(),"click restores length");
  ok(dialog.open&&!ref()&&!options[0].classList.contains("is-hidden"),"slow click with jitter");
  options[1].click();cancel();ok(!ref(),"outside cancels buttons");
  tap(1);slide(7);display.click();ok(ref()?.h===2&&ref().m===2,"display accepts");
  tap(1);slide(3);options[6].click();await wait(2200);ok(!dialog.open&&ref().beat===2&&ref().m!==2,"timeout accepts slider and button");
  tap(1);slide(7);options[4].click();display.click();
  tap(1);slide(3);options[3].click();cancel();ok(ref().beat===0&&ref().h===2,"cancel whole draft");
  pointer(grid.children[0],"pointerdown",50,50);pointer(grid,"pointermove",56,50);pointer(grid,"pointerup",56,50);
  ok(layouts.at(-1).every(Boolean),"only source at first drag frame");
  ok(dialog.open&&lengthHidden()&&ref().beat===0,"brief delay");await wait(260);
  ok(!dialog.open&&ref().beat===0&&ref().m===2&&ref().h===0,"intentional slide");
 }finally{grid.setPointerCapture=capture;dialog.show=show}
 writeDrumValue(1,"v",1,100);
 go("iP-b1-p1");
 const key=gridStateKey(DISPLAY_RECIPES["iP-b1-p1"],2);
 gridState.delete(key);tap(2);await wait(2150);ok(!dialog.open&&!gridState.has(key),"untouched timeout");
 tap(2);cancel();ok(!gridState.has(key),"sequencer cancel");
 tap(2);display.click();ok(gridState.has(key),"sequencer accept");
 for(const mode of ["v","f"]){
  const id="iP-b3-p1"+mode;
  go(id);
  const original=JSON.stringify(captureSnapshot("iP").grid);
  tap(2);slide(2);cancel();ok(JSON.stringify(captureSnapshot("iP").grid)===original,"automation cancel");
  tap(2);slide(2);display.click();
  ok(gridState.get(sequenceCell(0,1,"f"))==="Fade 100 1","automation "+id);
 }
 for(const id of ["aP-b3-p1c","aP-b3-p1v","dP-b3-p1c"]){
  go(id);const before=JSON.stringify([...gridState]);
  tap(1);ok(dialog.open,"open "+id);slide(0);cancel();
  ok(before===JSON.stringify([...gridState]),"cancel "+id);
  tap(1);slide(76);display.click();
  ok(!dialog.open&&DISPLAY_RECIPES[id].stepEditor(1).values[0]===76,"accepted "+id);
 }
 const chance=()=>readDrumValue(1,"c",1);
 const snap=()=>JSON.stringify(captureSnapshot("dP").grid);
 const saved=snap();
 tap(1);slide(0);ok(display.textContent==="0%"&&snap()===saved,"erase preview");
 cancel();ok(snap()===saved,"cancel preserves drum metadata");
 tap(1);slide(42);await wait(2150);ok(!dialog.open&&chance()===42,"chance timeout accepts");
 tap(1);slide(57);display.click();ok(chance()===57,"chance accept");
 grid.setPointerCapture=()=>{};
 try{
  pointer(grid.children[0],"pointerdown",50,50);pointer(grid,"pointermove",60,50);
  ok(chance()===57&&display.textContent==="60%","chance drag preview");
  pointer(grid,"pointerup",60,50);await wait(260);
  ok(chance()===60&&!dialog.open,"chance auto accept");
 }finally{grid.setPointerCapture=capture}
 go("aP-b3-p1g");const gate=arpGateKey(1,1);
 gridState.delete(gate);tap(1);cancel();ok(!gridState.has(gate),"no default gate");
 tap(1);display.click();ok(gridState.get(gate)===100,"gate accept");
 tap(1);slide(55);cancel();ok(gridState.get(gate)===100,"gate slide");
 go("dP-b3-p1v");tap(1);slide(64);display.click();ok(readDrumValue(1,"v",1)===64,"drum slide");
 go("dP-b3-p1r");tap(1);slide(6);display.click();ok(drumRepeatOption(1,1)[0]==="2","repeat");
 parameterState["arp.p1.view"]="harmony";go(ideaPage(1).location);
 const before=JSON.stringify(ideaScore(1));
 tap(65);options[2].click();cancel();ok(before===JSON.stringify(ideaScore(1)),"harmony cancel");
 tap(65);options[2].click();display.click();ok(ideaScore(1).harmony[0].notes.length===4,"harmony accept");
 return "modal passed "+innerWidth;
})();
