// A performance step holds four independent sets of absolute Phrase values.
// Missing fields continue the pass. -1 releases a field to each source's B2 value.
const performanceKey=(p,slot)=>"aP-b3-p"+p+"p:"+slot;
const performanceControls=()=>ideaPage(1).layouts.phrase;
const performanceLetters={family:"P",detail:"C",art:"A",variation:"V"};
const performanceEntryUsed=entry=>Object.keys(entry).length>0;
const PERFORMANCE_PASSES=4;
const hasPerformance=passes=>Array.isArray(passes)&&passes.some((entry,i)=>i<PERFORMANCE_PASSES&&performanceEntryUsed(entry));
// Keep legacy passes 5–8 at their original step for project round trips.
// They never enter the editor, clipboard, playback or audio export.
function savePerformanceStep(key,passes){
 const tail=gridState.get(key)?.slice(PERFORMANCE_PASSES)??[];
 if(passes.some(performanceEntryUsed)||tail.some(performanceEntryUsed))gridState.set(key,passes.concat(tail));
 else gridState.delete(key);
}
function clearPerformanceStep(key){
 if(!hasPerformance(gridState.get(key)))return false;
 savePerformanceStep(key,[{},{},{},{}]);
 return true;
}
function validPerformanceStep(slot,passes,field){
 return field===undefined&&Array.isArray(passes)&&[4,8].includes(passes.length)&&passes.every(pass=>
  pass&&typeof pass==="object"&&!Array.isArray(pass)&&Object.entries(pass).every(([key,value])=>
   Number.isInteger(value)&&value>=-1&&value<=performanceControls().find(c=>c.field===key)?.max));
}
function performanceLabel(passes){
 return passes.slice(0,PERFORMANCE_PASSES).map(pass=>{
  const keys=Object.keys(pass).filter(key=>pass[key]>=0);
  if(!keys.length&&Object.keys(pass).length)return "O";
  return keys.length>1?"+":keys.length?performanceLetters[keys[0]]:"-";
 }).join("");
}
let lastPerformanceChoice;
let performanceFocus={index:2,pass:1};
function performanceEditor(p,slot){
 const key=performanceKey(p,slot),controls=performanceControls();
 const stored=gridState.get(key);
 const initial=hasPerformance(stored)?stored:undefined;
 const remembered=initial?undefined:recentArpStep(lastPerformanceChoice);
 const sourcePasses=initial??remembered;
 const draft=Array.from({length:PERFORMANCE_PASSES},(_,i)=>({...sourcePasses?.[i]}));
 let {index,pass}=performanceFocus;
 // Reopen an occupied cell on a command that can actually be adjusted.
 if(!Object.hasOwn(draft[pass],controls[index].field)){
  const first=draft.findIndex(x=>Object.keys(x).length);
  if(first>=0){
   if(!Object.keys(draft[pass]).length)pass=first;
   index=controls.findIndex(c=>Object.hasOwn(draft[pass],c.field));
  }
 }
 // A rest has no source of its own. Use the next entry in this loop.
 const time=arpTimeIndex(slot),end=Math.max(time+1,arpLoopBars()*STEPS_PER_BAR);
 let sources=[];
 for(let t=time;t<end&&!sources.length;t++){
  for(const part of ["h","m"]){
   const source=arrangementCover(p,t,part)?.ref[part];
   if(source)sources.push({part:part.toUpperCase(),settings:ideaSettings(source,"phrase")});
  }
 }
 const values=[];
 const field=()=>controls[index].field;
 const original=()=>{
  const refs=sources.map(source=>source.settings[field()]);
  return refs.length&&refs.every(v=>v===refs[0])?refs[0]:undefined;
 };
 // Variation zero is the unvaried pattern. Original restores the B2 selection.
 const format=v=>field()==="variation"&&v===0?"Base":controls[index].displayValues?.[v]??(v+"%");
 const reference=()=>original()!==undefined?format(original()):
  sources.map(s=>s.part+" "+format(s.settings[field()])).join(" / ")||"-";
 // The slider has two distinct instructions before its normal range.
 // 0 deletes only this field, 1 restores B2, and 2 is the numeric value zero.
 const dimmed=()=>draft[pass][field()]===-1;
 function load(){values[0]=(draft[pass][field()]??-2)+2}
 function store(){
  const v=values[0]-2;
  if(v===-2)delete draft[pass][field()];
  else draft[pass][field()]=v===original()?-1:v;
 }
 function select(i,j){index=i;pass=j;load()}
 function clearPass(j){
  draft[j]={};
  select(index,j);
 }
 load();
 return {
  values,syncChoices:true,previewValue:store,dimmed,
  get label(){return controls[index].label+" · "+(pass+1)},
  get max(){return controls[index].max+2},
  get sourceDragPixels(){return controls[index].max<20?10:2},
  reference:()=>sources.length?"B2 · "+reference():"",
  format:v=>v===0?SLIDER_EMPTY_READOUT:dimmed()?"Original":format(v-2),
  choices:()=>[
   ...controls.map((c,i)=>({label:c.label[0]+c.label.slice(1).toLowerCase(),selected:index===i,run:()=>select(i,pass)})),
   ...draft.map((entry,j)=>({label:"Pass "+(j+1),selected:pass===j,
    filled:performanceEntryUsed(entry),run:()=>select(index,j),hold:()=>clearPass(j)}))
  ],
  // Like B1, the saved step is the copy source even when its draft is canceled.
  onClose(){
   if(initial&&gridState.get(key)===initial)lastPerformanceChoice=rememberArpStep(initial.slice(0,PERFORMANCE_PASSES));
  },
  acceptDisplay(){
   if(!remembered)return false;
   this.write();
   return true;
  },
  write(){
   performanceFocus={index,pass};
   savePerformanceStep(key,draft);
   lastPerformanceChoice=draft.some(performanceEntryUsed)?rememberArpStep(draft):undefined;
  }
 };
}
function changePerformance(page,p,generate){
 const N=arpLoopBars()*STEPS_PER_BAR;
 for(let t=0;t<(generate?N:visibleBars()*STEPS_PER_BAR);t++)
  clearPerformanceStep(performanceKey(p,arpMelodySlot(t)));
 if(generate){
  const low=25+Math.floor(Math.random()*21);
  const start=[{}, {art:low+25}, {art:low+55}, {art:low}];
  const middle=[{}, {art:-1}, {}, {variation:1+Math.floor(Math.random()*7)}];
  // Generate explicit returns for every control we change. The player still
  // carries blank commands across all boundaries, including pass 4 to 1.
  for(const step of [start,middle]){
   for(const entry of step.slice(1)){
    for(const [field,value] of Object.entries(entry))if(value>=0)start[0][field]=-1;
   }
  }
  savePerformanceStep(performanceKey(p,1),start);
  savePerformanceStep(performanceKey(p,arpMelodySlot(N/2)),middle);
 }
 renderGrid(page);playback.refreshArpCache();queueProjectSave();
}
for(let p=1;p<=4;p++){
 const page=arpWorkingRecipe(3,p,"p");
 DISPLAY_RECIPES[page.location]=Object.assign(page,{
  grid:{cells:arpGrid(1,128),visualState:(value,slot)=>hasPerformance(value)?"on":arrangementAt(p,slot)?"dim":"empty"},
  rowLabels:ALL_ROW_LABEL_ENTRIES,
  stepLabel:(slot,value)=>!hasPerformance(value)?(arrangementAt(p,slot)?"----":""):performanceLabel(value),
  clearStep(slot){
   // Only remove this performance instruction. The B1 source stays in place.
   if(!clearPerformanceStep(performanceKey(p,slot)))return false;
   lastPerformanceChoice=undefined;
   return true;
  },
  stepEditor:slot=>performanceEditor(p,slot),acceptsSavedStep:validPerformanceStep
 });
}

// Carry each field until another instruction for that field. A release (-1)
// stays source-relative so a later B1 entry reads its own B2 value.
function applyPerformanceStep(current,entry){
 return entry&&performanceEntryUsed(entry)?{...current,...entry}:current;
}

// Planning starts from a fresh Play. Cache planning also covers the repeating
// cycle when its opening settings differ from the first time through.
function performanceTimeline(p,length,includeRepeat=false){
 const steps=Array.from({length},(_,t)=>gridState.get(performanceKey(p,arpMelodySlot(t))));
 if(!steps.some(hasPerformance))return [Array(length).fill(undefined)];
 let state;
 const cycle=()=>Array.from({length:PERFORMANCE_PASSES},(_,pass)=>
  steps.map(step=>state=applyPerformanceStep(state,step?.[pass])));
 const first=cycle();
 if(includeRepeat&&state&&Object.values(state).some(value=>value>=0))return first.concat(cycle());
 return first;
}

// Resolve new instructions in playback order, including skipped scheduler ticks.
// Only the audio scheduler advances this state. UI reads and cache scans cannot
// change it, and editing a past step cannot undo a command that already played.
function createPerformanceReader(){
 let current={},next=0;
 return (p,step,positionAt)=>{
  for(;next<=step;next++){
   const {localStep,pass}=positionAt(next);
   const entry=gridState.get(performanceKey(p,arpMelodySlot(localStep)))?.[pass];
   current=applyPerformanceStep(current,entry);
  }
  return current;
 };
}
function performanceAt(p,step,pass){
 if(pass>=PERFORMANCE_PASSES)return {};
 return performanceTimeline(p,arpLoopBars()*STEPS_PER_BAR)[pass]?.[step]??{};
}
const performedScores=new WeakMap();
function performedEvents(p,step,root,scale,settings){
 const score=gridState.get(ideaKey(p));
 if(!score||!settings||!Object.keys(settings).length)return ideaEvents(p,step,root,scale);
 const base=ideaSettings(p,"phrase"),cfg={...base};
 for(const [key,value] of Object.entries(settings))if(value>=0)cfg[key]=value;
 if(Object.keys(base).every(key=>cfg[key]===base[key]))return ideaEvents(p,step,root,scale);
 let variants=performedScores.get(score);
 if(!variants)performedScores.set(score,variants=new Map());
 const id=JSON.stringify([cfg,timing("tempo"),timing("scale")]);
 if(!variants.has(id)){
  const next={...score},studies=new Map();
  for(const part of ["harmony","melody"]){
   const links=score.links[part];
   const kept=score[part].filter(e=>e.pin||!links[Math.floor(e.t/32)]);
   const occupied=new Set(kept.map(e=>e.t));
   next[part]=kept.slice();
   links.forEach((link,i)=>{
    if(!link)return;
    const key=link.mood+"/"+link.seed;
    if(!studies.has(key))studies.set(key,ideaStudy(p,link,false,cfg));
    for(const e of studies.get(key)[part])
     if(Math.floor(e.t/32)===i&&!occupied.has(e.t))next[part].push(e);
   });
   next[part].sort((a,b)=>a.t-b.t);
  }
  if(variants.size>=32)variants.delete(variants.keys().next().value);
  variants.set(id,next);
 }
 return scoreEvents(variants.get(id),step,ideaSize(),root,scale);
}
