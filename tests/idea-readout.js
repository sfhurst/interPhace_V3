// Run on a disposable project.
(() => {
 const assert=(x,label)=>{if(!x)throw Error(label)};
 const p=ideaPage(1);
 parameterState["project.rootClass"]=7;
 parameterState["project.scale"]=0;
 parameterState["synth.settings.octave"]=3;
 parameterState["arp.p1.view"]="harmony";
 gridState.delete(ideaKey(1));
 changeDisplay(p.location,true);
 const cell=i=>document.querySelectorAll("#ui-grid button")[i-1];
 const display=document.getElementById("ui-modal-display");
 const root=document.querySelector("#ui-modal-slider-1 input");
 const choices=document.querySelectorAll("#ui-modal-grid button");
 const move=v=>{root.value=v;root.dispatchEvent(new Event("input",{bubbles:true}))};
 const match=()=>{
  const preview=display.textContent;
  display.click();
  assert(preview===cell(65).textContent&&!!preview,"grid mismatch "+preview+" / "+cell(65).textContent);
  cell(65).click();
 };
 cell(65).click();move(21);match();
 assert(display.textContent==="F♯dim (vii°)"&&document.querySelector("#ui-modal-slider-1 output").textContent==="F♯2","diminished");
 for(let i=0;i<6;i++){choices[i].click();move(22);match();move(21);match()}
 choices[0].click();move(22);match();assert(display.textContent==="G2 (1)","single pitch");
 stepEditor.close();cell(73).click();match();stepEditor.close();
 // Reopen an existing diminished triad in E minor, select Note with no
 // subsequent root motion, then verify the grid independently of the modal.
 parameterState["project.rootClass"]=4;
 parameterState["project.scale"]=1;
 for(const slot of [65,arpPatternSlot(ideaSize()-1)]){
  gridState.delete(ideaKey(1));changeDisplay(p.location,true);
  cell(slot).click();move(23);choices[1].click();display.click();
  assert(cell(slot).textContent==="F♯dim (ii°)","E minor triad");
  cell(slot).click();choices[0].click();
  const verify=()=>assert(cell(slot).textContent==="F♯2 (2)"&&ideaScore(1).harmony[0].notes.length===1,"single note on grid");
  assert(cell(slot).textContent==="F♯dim (ii°)","pending chord");display.click();verify();
  changeDisplay(ideaPage(2).location,true);changeDisplay(p.location,true);verify();
  cell(slot).click();choices[1].click();display.click();
  assert(cell(slot).textContent==="F♯dim (ii°)","return to triad");
 }
 parameterState["style.ideas"]="postal";p.onTitleClick();p.onTitleClick();
 updateIdea(p,"generate");p.onTitleClick();cell(65).click();match();
 assert(choices[0].classList.contains("is-grid-cell-on"),"Postal bass");
 stepEditor.close();p.onTitleClick();updateIdea(p,"clear");cell(65).click();move(21);match();stepEditor.close();
})();
