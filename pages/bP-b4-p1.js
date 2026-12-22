DISPLAY_RECIPES["bP-b4-p1"] = Object.assign(bassWorkingRecipe(4,1),{
  pageTitle:"bass voice",
  sliders:[
    bassSlider(1,"voice.sub","SUB",80,0,100,1,{format:"percent"}),
    bassSlider(2,"voice.harmonics","HARMONICS",18,0,100,1,{format:"percent"}),
    bassSlider(3,"voice.shape","SHAPE",0,0,100,1,{displayValues:Array.from({length:101},(_,v)=>v===0?"TRI":v===100?"SAW":v+"%")}),
    bassSlider(4,"voice.glide","GLIDE",65,0,300,5,{suffix:" ms"})
  ]
});
