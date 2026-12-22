// Independent bass recipes; reuse the fixed chassis and editor, not arp audio/state.
const BASS_COLOR = "color-bp-slate";
const BASS_PATTERN = "bP-b1-p1";
const BASS_LENGTHS = [1,2,3,4,6,8,12,16];
const BASS_LENGTH_LABELS = ["1/16","1/8","3/16","1/4","3/8","1/2","3/4","1 bar"];
const bassSynthPage = () => parameterState["bass.ui.voicePage"] ?? 1;
const bassPatternPage = () => parameterState["bass.ui.patternPage"] ?? 1;
const bassPatternMode = () => parameterState["bass.ui.patternView"] ?? "grid";

function bassSlider(slot, key, label, value, min=0, max=100, step=1, options={}) {
  return {slot,key:"bass."+key,label,value,min,max,step,color:BASS_COLOR,...options};
}
function bassValue(key) {
  const slider=sliderDefinitions.get("bass."+key);
  return parameterState[slider.key] ?? slider.value;
}
function bassWorkingRecipe(bank, page=1) {
  const location=`bP-b${bank}-p${page}`;
  function reset(recipe) {
    if(bank===1||bank===2) {
      const window=bank===1?{start:0,bars:8}:bassWindow(page);
      clearBassWindow(window.start,window.bars);
      if(bank===2)resetPageSliders(recipe);
      refreshBassWorkspace();
    } else if(bank===4) resetPageSliders(recipe);
  }
  function generate(recipe) {
    if(bank===1) generateBassPattern();
    else if(bank===2) {
      const window=bassWindow(page);
      generateBassPattern(window.start,window.bars);
    } else if(bank===4){randomizeSliders(recipe);renderSliderChanges(recipe);}
  }
  return {
    location,color:BASS_COLOR,title:"interPhace",bottomMode:"page-navigation",
    onEnter(){
      if(bank===2)parameterState["bass.ui.patternPage"]=page;
      if(bank===4)parameterState["bass.ui.voicePage"]=page;
    },
    get bottom(){
      const entries=[
        {icon:"melody",label:"Pattern",target:BASS_PATTERN},
        {icon:"arp-pattern",label:"Pattern design",pageNumber:bassPatternPage(),target:`bP-b2-p${bank===2?3-page:bassPatternPage()}`},
        {icon:"drum-chance",label:"Performance",target:"bP-b3-p1"},
        {icon:"noise-controls",label:"Synthesis",pageNumber:bassSynthPage(),target:`bP-b4-p${bank===4?page%3+1:bassSynthPage()}`},
        {icon:"random",label:"Generate",press:{onClick:generate,onHold:()=>{
          generateBassPattern();
          for(const loc of ["bP-b4-p1","bP-b4-p2","bP-b4-p3"])randomizeSliders(DISPLAY_RECIPES[loc]);
          if(bank===4)renderSliderChanges(DISPLAY_RECIPES[location]);
          refreshBassWorkspace();
        }}},
        {icon:"phace",label:"bassPhace settings",target:"bP-b6-p1",press:{onHold:resetPhace}}
      ];
      return entries.map((config,i)=>({...config,color:BASS_COLOR,active:i+1===bank,
        ...(i+1===bank&&{press:{onHold:reset}})}));
    }
  };
}
function bassNoteKey(slot){return BASS_PATTERN+":"+slot;}
function bassNote(slot){return gridState.get(bassNoteKey(slot));}
function bassWriteNote(slot, pitch, length){
  if(!pitch) return gridState.delete(bassNoteKey(slot));
  gridState.set(bassNoteKey(slot),[pitch,length]);
  return true;
}
function bassRoot(){return 12*(bassValue("octave")+1)+timing("rootClass");}
function bassMidi(pitch){
  const scale=projectScaleSteps(timing("scale"));
  const degree=pitch-1;
  return bassRoot()+scale[degree%scale.length]+12*Math.floor(degree/scale.length);
}
function bassPitchName(pitch){return pitch?ideaName(bassMidi(pitch)):"—";}
function bassDurationAt(slot){
  const time=((slot-1)%8)*16+Math.floor((slot-1)/8);
  for(let t=time-1;t>=Math.max(0,time-15);t--){
    const prior=bassNote((t%16)*8+Math.floor(t/16)+1);
    if(prior)return time-t<BASS_LENGTHS[prior[1]];
  }
  return false;
}
function bassNoteEditor(slot,recipe=DISPLAY_RECIPES[BASS_PATTERN]){
  const note=bassNote(slot);
  const values=note?[...note]:[1,bassValue("pattern.length")];
  function write(){bassWriteNote(slot,values[0],values[1]);}
  return {values,labels:["NOTE","DURATION"],limits:[15,BASS_LENGTHS.length-1],
    format:(value,i)=>i===1?BASS_LENGTH_LABELS[value]:bassPitchName(value),
    gridReadout:()=>bassPitchName(values[0])+" · "+BASS_LENGTH_LABELS[values[1]],
    write,acceptDisplay(){write();return true;},
    refresh:()=>renderGrid(recipe),
    choices:()=>[{label:"CLEAR",selected:values[0]===0,run(){values[0]=0;}}]};
}
function clearBassWindow(start,bars){
  for(let col=start;col<start+bars;col++)
    for(let row=0;row<16;row++)gridState.delete(bassNoteKey(row*8+col+1));
}
function refreshBassWorkspace(){
  const page=DISPLAY_RECIPES[activeProjectLocation()];
  if(page?.location===BASS_PATTERN||page?.location==="bP-b3-p1"||(/^bP-b2-/.test(page?.location??"")&&page.mode()==="grid"))renderGrid(page);
  else if(page?.phrasePreview)drawPagePreview(page);
}
function generateBassPattern(start=0,count=visibleBars()){
  const end=Math.min(start+count,visibleBars(),bassValue("loopLength"));
  const density=bassValue("pattern.density")/100;
  const variation=bassValue("pattern.variety")/100;
  const sync=bassValue("pattern.syncopation")/100;
  const length=bassValue("pattern.length");
  for(let col=start;col<end;col++){
    for(let row=0;row<16;row++)gridState.delete(bassNoteKey(row*8+col+1));
    let nextFree=0;
    for(let row=0;row<16;row+=4){
      if(row!==0 && Math.random()>=density)continue;
      const offset=row!==0&&Math.random()<sync?1:0;
      if(row+offset<nextFree)continue;
      const pitch=Math.random()<variation?[1,3,5][Math.floor(Math.random()*3)]:1;
      const maxSteps=16-row-offset;
      let dur=length;
      while(BASS_LENGTHS[dur]>maxSteps&&dur>0)dur--;
      // Long notes take precedence over subsequent quarter-note positions.
      nextFree=row+offset+BASS_LENGTHS[dur];
      bassWriteNote((row+offset)*8+col+1,pitch,dur);
    }
  }
  refreshBassWorkspace();
}


// B2 uses the identical 65–128 cell layout as aP-B2. Two windows cover
// all the B1 bars (4+4 desktop or 2+2 phone) without a second note store.
function bassWindow(page){
  const bars=visibleBars()/2;
  return {start:(page-1)*bars,bars};
}
function bassTimeSlot(time){return (time%16)*8+Math.floor(time/16)+1;}
function bassHalfSlot(page,slot){
  const t=((slot-65)%8)*8+Math.floor((slot-65)/8);
  return bassTimeSlot(bassWindow(page).start*16+t);
}
function bassPreview(page){
  const {start,bars}=bassWindow(page),from=start*16,to=from+bars*16;
  const events=[];
  // Clip note duration at the next onset and at the view boundary.
  let prior;
  for(let t=0;t<=to;t++){
    const note=t===to?null:bassNote(bassTimeSlot(t));
    if(!note&&t!==to)continue;
    if(prior){
      const end=Math.min(prior.t+BASS_LENGTHS[prior.note[1]],t);
      const begin=Math.max(prior.t,from);
      if(end>begin)events.push({t:begin-from,midiNote:bassMidi(prior.note[0]),gateSteps:end-begin,volumeMultiplier:1,part:"bass"});
    }
    prior=note?{t,note}:null;
  }
  return {events,steps:bars*16,root:bassRoot(),color:BASS_COLOR};
}
function bassPatternWorkspace(page){
  const recipe=bassWorkingRecipe(2,page),mode=bassPatternMode;
  const canonical=slot=>bassHalfSlot(page,slot);
  const cells=Array.from({length:64},(_,i)=>({slot:65+i,color:BASS_COLOR,state:"empty",divider:(Math.floor(i/8)+1)%4===0}));
  const grid={
    get cells(){return cells.filter(c=>visibleBarSlot(c.slot));},
    stateKey:(_,slot)=>bassNoteKey(canonical(slot)),
    visualState:(_,slot)=>bassNote(canonical(slot))?"on":bassDurationAt(canonical(slot))?"dim":"empty"
  };
  Object.assign(recipe,{
    mode,
    sliders:[
      bassSlider(1,"pattern.density","DENSITY",35,0,100,1,{format:"percent"}),
      bassSlider(2,"pattern.variety","PITCH VARIETY",15,0,100,1,{format:"percent"}),
      bassSlider(3,"pattern.syncopation","SYNCOPATION",0,0,100,1,{format:"percent"}),
      bassSlider(4,"pattern.length","DURATION",3,0,BASS_LENGTHS.length-1,1,{displayValues:BASS_LENGTH_LABELS})
    ],
    stepLabel:slot=>bassNote(canonical(slot))?bassPitchName(bassNote(canonical(slot))[0]):"",
    stepEditor:slot=>bassNoteEditor(canonical(slot),recipe),
    clearStep:slot=>gridState.delete(bassNoteKey(canonical(slot))),
    onTitleClick(){parameterState["bass.ui.patternView"]=mode()==="phrase"?"grid":"phrase";changeDisplay(recipe.location,true);},
    phrasePreview:()=>bassPreview(page)
  });
  Object.defineProperties(recipe,{
    pageTitle:{get:()=> (mode()==="phrase"?"phrase ":"pattern ")+page},
    titleActionLabel:{get:()=> "switch to "+(mode()==="phrase"?"pattern":"phrase")+" "+page},
    envelope:{get:()=>mode()==="phrase"},
    grid:{get:()=>mode()==="grid"?grid:undefined},
    rowLabels:{get:()=>mode()==="grid"?Array.from({length:8},(_,i)=>({slot:9+i,text:String(i+1)})):[]}
  });
  return recipe;
}
