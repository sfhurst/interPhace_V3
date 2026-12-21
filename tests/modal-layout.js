// Disposable browser project. Compare visible controls to dP Chance.
(()=>{
 const dialog=document.getElementById("ui-modal");
 const output=document.getElementById("ui-modal-display");
 const slider=document.getElementById("ui-modal-slider-1");
 const input=slider.querySelector("input");
 const ok=(test,msg)=>{if(!test)throw Error(msg)};
 const show=(id,slot=1)=>{
  stepEditor.close();changeDisplay(id,true);
  ok(stepEditor.open(DISPLAY_RECIPES[id],slot),id);
 };
 const size=()=>[getComputedStyle(output).fontSize,output.offsetHeight,output.clientWidth,slider.offsetHeight,input.clientWidth,getComputedStyle(slider).fontWeight].join("/");
 const textWidth=()=>{const range=document.createRange();range.selectNodeContents(output);return range.getBoundingClientRect().width};
 show("dP-b3-p1c");
 const valueSize=()=>getComputedStyle(slider.querySelector("output")).fontSize;
 const standard=valueSize();
 const reference=size(),base=parseFloat(getComputedStyle(output).fontSize);
 ok(base===Math.min(82,Math.max(36,innerWidth*.1)),"reference size");
 ok(getComputedStyle(slider).fontWeight==="650","label weight");
 for(const id of ["dP-b3-p1v","dP-b3-p1r","aP-b3-p1g","aP-b3-p1p","iP-b1-p1","aP-b1-p1"]){
  if(id==="aP-b1-p1")placeArrangement(1,0,2,1,2,8,2);
  show(id);
  ok(valueSize()===standard&&reference===size()&&textWidth()<=output.clientWidth,id+" "+size());
 }
 for(const mode of ["harmony","melody"]){
  parameterState["arp.p1.view"]=mode;
  show("aP-b2-p1",65);
  ok(reference===size(),mode);
 }
 // Exercise overflow using a deliberately long value in a disposable editor.
 const page=DISPLAY_RECIPES["dP-b3-p1c"];
 show(page.location);
 ok(!document.getElementById("ui-modal-label-1").dataset.reference,"no stale reference");
 const original=page.stepEditor;
 const top=slider.offsetTop,height=output.offsetHeight;
 try{
  page.stepEditor=()=>({label:"TEST",max:1,values:[0],format:v=>v?"100%":"A1MA2H 2.3 A1MA2H 2.3",write(){}});
  for(const label of ["Ghost Drag","A1MA2H 2.3","F♯dim (vii°)","F♯madd9 (vii)"]){
   const testEditor=page.stepEditor;
   page.stepEditor=()=>({...testEditor(),format:()=>label});
   stepEditor.open(page,1);
   ok(textWidth()<=output.clientWidth&&size()===reference,"standard size "+label);
   page.stepEditor=testEditor;
  }
  stepEditor.open(page,1);
  ok(textWidth()<=output.clientWidth&&parseFloat(getComputedStyle(output).fontSize)<base,"overflow fit");
  ok(output.offsetHeight===height&&slider.offsetTop===top,"fixed slot");
  input.value=1;input.dispatchEvent(new Event("input"));
  ok(size()===reference&&slider.offsetTop===top,"restore size");
 }finally{stepEditor.close();page.stepEditor=original}
 return "modal geometry passed "+innerWidth+" "+reference;
})();
