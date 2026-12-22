// Full-size performance grid shares the B1 note timeline. Actual performance
// values and editing actions are deliberately deferred until their design.
DISPLAY_RECIPES["bP-b3-p1"] = Object.assign(bassWorkingRecipe(3),{
  rowLabels:ALL_ROW_LABEL_ENTRIES,
  grid:{...DISPLAY_RECIPES[BASS_PATTERN].grid,sourceLocation:BASS_PATTERN}
});
