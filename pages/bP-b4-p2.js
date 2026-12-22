DISPLAY_RECIPES["bP-b4-p2"] = Object.assign(bassWorkingRecipe(4,2),{
  pageTitle:"bass envelope",
  sliders:[
    bassSlider(1,"envelope.attack","ATTACK",5,0,200,1,{displayValues:Array.from({length:201},(_,v)=>Math.max(3,v)+" ms")}),
    bassSlider(2,"envelope.decay","DECAY",180,20,600,5,{suffix:" ms"}),
    bassSlider(3,"envelope.sustain","SUSTAIN",80,0,100,1,{format:"percent"}),
    bassSlider(4,"envelope.release","RELEASE",100,10,500,5,{suffix:" ms"})
  ]
});
