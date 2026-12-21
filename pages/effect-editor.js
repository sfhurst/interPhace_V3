// An effect detail page belongs to the bank page that opened it. Bind
// by key so dragging modules in routing never changes which editor opens.
function registerEffectEditor(id, title, sliders, reset) {
  const location="sP-b2-p1"+id;
  const page=DISPLAY_RECIPES[location]={
    location,pageTitle:title,parentLocation:"sP-b2-p1",sliders,
    get titleTarget(){return this.parentLocation;},
    color:SYNTH_ACCENT_COLOR,bottomMode:"page-navigation",randomizeDisabled:true,
    onEnter(){DISPLAY_RECIPES[this.parentLocation].onEnter();},
    get bottom(){
      const buttons=DISPLAY_RECIPES[this.parentLocation].bottom;
      buttons[1].target=this.parentLocation;
      buttons[1].press={onHold(){reset();renderSliderChanges(page);queueProjectSave();}};
      delete buttons[4].press;
      return buttons;
    }
  };
  for(const [parent,suffix] of [["sP-b2-p1","Preset"],["sP-b2-p2","Wet"]]){
    const control=DISPLAY_RECIPES[parent].sliders.find(s=>s.key==="synth.effects."+id+suffix);
    control.onNameClick=()=>{page.parentLocation=parent;changeDisplay(location);};
  }
}
{
  const defaults=()=> (delayPresets[parameterState[delayKey+"Preset"]]||delayPresets[0]).defaults;
  function enable(){
    if(!parameterState[delayKey+"Preset"]){
      parameterState[delayKey+"Preset"]=10;
      if(!parameterState[delayKey+"Wet"])parameterState[delayKey+"Wet"]=delayPresets[10].wet;
    }
  }
  const fields=[
    ["TIME",0,delayTimes.length-1],["FEEDBACK",0,86],["STEREO",0,101],["TONE",300,18000],
    ["DIFFUSION",0,80],["MODULATION",0,600],["SATURATION",0,500],["DUCKING",0,100]
  ];
  const sliders=fields.map(([label,min,max],i)=>({
    slot:i+1,key:delayKeys[i],label,min,max,step:1,format:"percent",onInput:enable,
    get value(){return defaults()[i];}
  }));
  Object.assign(sliders[0],{
    rangeKey:delayKeys[9],alternateKey:delayKeys[8],
    ranges:{sync:{displayValues:delayTimes},ms:{min:10,max:4000,step:1,
      storageKey:delayKeys[8],get value(){return defaults()[8];},format:"suffix",displayFormat:{type:"suffix",value:" ms"}}},
    onValueClick(){
      enable();
      parameterState[delayKeys[9]]=(parameterState[delayKeys[9]]??defaults()[9])==="ms"?"sync":"ms";
    }
  });
  Object.defineProperty(sliders[0],"rangeDefault",{get:()=>defaults()[9]});
  sliders[2].displayValues=Array.from({length:102},(_,i)=>i===101?"Ping-Pong":i?i+"% Cross":"Independent");
  sliders[3].displayFormat={type:"suffix",value:" Hz"};
  sliders[5].displayValues=Array.from({length:601},(_,i)=>(i/100).toFixed(2)+" ms");
  sliders[6].displayValues=Array.from({length:501},(_,i)=>i?(i/100).toFixed(2)+"×":"Off");
  registerEffectEditor("delay","delay",sliders,clearDelayEdits);
  const preset=DISPLAY_RECIPES["sP-b2-p1"].sliders.find(s=>s.key===delayKey+"Preset");
  preset.modified=()=>delayKeys.some((key,i)=>Object.hasOwn(parameterState,key)&&parameterState[key]!==defaults()[i]);
}
{
  const defaults=()=> (convolutionPresets[parameterState[convolutionKey+"Preset"]||1] || convolutionPresets[1]).defaults;
  function enable(){
    if(!parameterState[convolutionKey+"Preset"]){
      parameterState[convolutionKey+"Preset"]=1;
      if(!parameterState[convolutionKey+"Wet"])parameterState[convolutionKey+"Wet"]=convolutionPresets[1].wet;
    }
  }
  const sliders=[
    ["SIZE",50,200,"%"],["LENGTH",40,6000," ms"],["PRE-DELAY",0,300," ms"],
    ["BODY",0,100,"%"],["REFLECTIONS",0,100,"%"],["DAMPING",0,100,"%"],
    ["TONE",-9,9," dB"],["WIDTH",0,150,"%"]
  ].map(([label,min,max,value],i)=>({
    slot:i+1,key:convolutionKeys[i],label,min,max,step:1,onInput:enable,
    displayFormat:{type:i===6?"signed-suffix":"suffix",value},
    get value(){return defaults()[i];}
  }));
  registerEffectEditor("convolution","convolution",sliders,clearConvolutionEdits);
  const preset=DISPLAY_RECIPES["sP-b2-p1"].sliders.find(s=>s.key===convolutionKey+"Preset");
  preset.modified=()=>convolutionKeys.some((key,i)=>Object.hasOwn(parameterState,key)&&parameterState[key]!==defaults()[i]);
}
