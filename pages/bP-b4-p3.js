DISPLAY_RECIPES["bP-b4-p3"] = Object.assign(bassWorkingRecipe(4,3),{
  pageTitle:"bass tone",
  sliders:[
    bassSlider(1,"synthesis.cutoff","CUTOFF",180,40,2000,10,{suffix:" Hz"}),
    bassSlider(2,"synthesis.resonance","RESONANCE",5,0,60,1,{displayValues:Array.from({length:61},(_,v)=>Math.round(v*100/60)+"%")}),
    bassSlider(3,"synthesis.drive","DRIVE",10,0,60,1,{displayValues:Array.from({length:61},(_,v)=>Math.round(v*100/60)+"%")}),
    bassSlider(4,"synthesis.filterEnvelope","FILTER ENVELOPE",15,0,100,1,{format:"percent"})
  ]
});
