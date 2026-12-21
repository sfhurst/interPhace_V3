DISPLAY_RECIPES["sP-b4-p3fm"] = synthDrawingRecipe("fm", "p3fm", "AHDHD",
  () => readFmPatch().length, () => fmEnvelopePreview());

const FM_DRAWN_PRESET = DISPLAY_RECIPES["sP-b4-p3fm"].envelopePresetKey;
const FM_CUSTOM_PRESET = DISPLAY_RECIPES["sP-b4-p3fm"].customPreset;
const fmUsesAhdhd = () => !parameterState[FM_DRAWN_PRESET];
