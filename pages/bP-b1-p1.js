DISPLAY_RECIPES["bP-b1-p1"] = Object.assign(bassWorkingRecipe(1),{
  rowLabels:ALL_ROW_LABEL_ENTRIES,
  grid:{
    cells:Array.from({length:128},(_,i)=>({slot:i+1,color:BASS_COLOR,state:"empty",divider:[4,8,12].includes(Math.ceil((i+1)/8))})),
    visualState:(_,slot)=>bassNote(slot)?"on":bassDurationAt(slot)?"dim":"empty"
  },
  stepLabel:slot=>bassNote(slot)?bassPitchName(bassNote(slot)[0]):"",
  stepEditor:bassNoteEditor,
  clearStep:slot=>gridState.delete(bassNoteKey(slot)),
  acceptsSavedStep:(slot,value,field)=>field===undefined&&Array.isArray(value)&&value.length===2&&
    Number.isInteger(value[0])&&value[0]>=1&&value[0]<=15&&
    Number.isInteger(value[1])&&value[1]>=0&&value[1]<BASS_LENGTHS.length
});
