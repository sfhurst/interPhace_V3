DISPLAY_RECIPES["bP-b6-p1"] = {
  location:"bP-b6-p1",color:BASS_COLOR,title:"interPhace",pageTitle:"bassPhace settings",
  bottomMode:"phace-selector",
  bottom:PHACE_SELECTOR_BOTTOM.map(item=>({...item,active:item.workingPhace==="bP"})),
  sliders:[
    bassSlider(1,"loopLength","LOOP LENGTH",8,1,8,1,{format:"bars"}),
    bassSlider(2,"octave","OCTAVE",2,1,4),
    bassSlider(3,"ducking","DUCKING",0,0,100,1,{suffix:"%"})
  ],
  get grid(){return snapshotGrid("bP");},
  snapshotsLabel:{text:"SNAPSHOTS",color:"color-ip-white"},
  parameterChecks:{"bass.ui.voicePage":v=>Number.isInteger(v)&&v>=1&&v<=3,
    "bass.ui.patternPage":v=>v===1||v===2,"bass.ui.patternView":v=>v==="phrase"||v==="grid"}
};
