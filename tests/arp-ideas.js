// Run in a disposable fresh browser project. Includes import and reset.
(()=>{
const assert=(v,x)=>{if(!v)throw Error(x)};
const copy=x=>JSON.parse(JSON.stringify(x)),json=JSON.stringify;
const title=document.getElementById("ui-main-title");
const input=i=>document.getElementById("ui-slider-s0"+i+"-input");
const set=(i,v)=>{input(i).value=v;input(i).dispatchEvent(new Event("input",{bubbles:true}))};
const p=ideaPage(1),go=()=>changeDisplay(p.location,true),data=()=>ideaScore(1);
const generate=()=>document.querySelectorAll(".bottom-row button")[4].click();
go();assert(p.mode()==="phrase","mode");
for(const mood of ideaMoods){
 parameterState["style.ideas"]=mood;
 generate();
 const x=data();
 assert(validIdeaScore(x)&&x.melody.length&&x.harmony.length,"bad "+mood);
 assert(ideaEvents(1,0,pitchedRoot(),ideaScale()).length,"audio");
 const first=x.harmony[0].notes[0];
 const voice=ideaEvents(1,0,pitchedRoot(),ideaScale()).find(e=>e.part==="harmony");
 assert(voice.offset===0&&Math.abs(voice.volumeMultiplier-first.v*.0083)<1e-8,"lab downbeat balance");
 const before=json(x);
 document.querySelectorAll(".bottom-row button")[3].click();
 assert(before===json(data()),"queued style");
 set(2,75);set(2,50);assert(json(data())===before,"reversible shape");
}
title.click();assert(p.mode()==="harmony","harmony");
const e=p.stepEditor(65);e.values[0]++;e.write();
const chord=json(data().harmony[0]);
title.click();generate();
assert(chord===json(data().harmony[0]),"overwrite");
title.click();set(2,79);
assert(chord===json(data().harmony[0]),"pin");
const doc=copy(captureProjectDocument());
importProjectDocument(doc);
assert(chord===json(data().harmony[0]),"import");
const patch=copy(capturePatchDocument("arp"));
importProjectDocument(patch);go();
assert(chord===json(data().harmony[0]),"patch");
const x=copy(data());
if(ideaSize()===32){
 x.harmony.push({t:33,notes:[{d:1,l:2,o:0,v:99}]});saveIdea(p,x);
 generate();assert(data().harmony.at(-1).t===33,"hidden bar");
}
resetArpPage(p,2,1);
title.click();set(4,60);set(2,67);
const cell=i=>document.querySelectorAll("#ui-grid button")[i-1];
cell(65).click();
assert(document.getElementById("ui-modal").open,"dialog");
document.querySelectorAll("#ui-modal-grid button")[1].click();
document.getElementById("ui-modal-display").click();
const h=data().harmony[0];
assert(h.notes.length===3&&h.notes[2].o>0&&h.notes.every(x=>x.v===75&&x.l===16),"roll");
assert(cell(65).textContent&&cell(73).textContent===""&&cell(73).classList.contains("is-grid-cell-on"),"sustain");
set(2,90);assert(data().harmony[0].notes[0].v===75,"frozen");
title.click();set(4,3);set(1,5);const m1=p.stepEditor(66);m1.values[0]=m1.dragRoot;m1.write();
const after=json(data().melody[0]);set(1,9);const m2=p.stepEditor(65);m2.values[0]=m2.dragRoot;m2.write();
assert(data().melody[1].notes.length===3&&json(data().melody[1])===after,"overlap");
const erase=p.stepEditor(65);erase.values[0]=0;erase.write();
assert(data().melody[0].notes.length===0,"erase");
title.click();generate();title.click();title.click();
const first=data().melody[0].t,ed=p.stepEditor(arpPatternSlot(first));
ed.values[0]=0;ed.write();
title.click();set(2,90);
assert(data().melody.find(x=>x.t===first)?.notes.length===0,"protected deletion");
const legacy=copy(capturePatchDocument("arp"));
legacy.state.grid=[["aP-b2-p2:65","1,3"],["aP-b2-p2:66","="]];
legacy.state.parameters={"style.arp":"repeat","arp.p2.idea":"arpeggio","arp.p2.rate":1};
importProjectDocument(legacy);assert(ideaScore(2).melody[0].notes.length===2,"legacy split");
return "Ideas passed";
})();
