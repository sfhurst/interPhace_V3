// The rack supplies the through signal once. Each preset adds a signed
// difference to Side. The four controls only modify existing stereo.
const widthPresets = [
  ["Off",0],
  ["Mono",100,"narrow"],
  ["Focus",68,"narrow"],
  ["Tight",85,"tight",240],
  ["Expand",72,"expand",180],
  ["Touch",24,"phase",270,190],
  ["Silk",48,"phase",210,150],
  ["Open",43,"space",200,[2.3,5,8,11.6],[1,-1,.55,-.55]],
  ["Wide",55,"space",215,[4.5,10.5,15.2,18.9],[1,-.95,-.6,.55]],
  ["Air",93,"space",880,[1.7,3.7,6.4,9.3],[1,-1,.8,-.8]],
  ["Shimmer",74,"space",1250,[.9,2.3,4,6.2,8.3,10.3],[1,-1,.8,-.8,.56,-.56]],
  ["High Wide",80,"space",650,[4.2,10.5,16.5,23],[1,-1,-.73,.73]],
  ["Upper Split",85,"space",1650,[3.1,9.2,14.8,19.3],[1,-.88,.5,-.62]],
  ["Space",64,"space",195,[6.5,10.1,13.3,17.8,23.5,29],[1,-.92,-.76,.72,.55,-.5]],
  ["Spacious",72,"space",210,[4.2,8.5,15.7,20.3,27.7,35],[1,-.9,.73,-.74,-.53,.44]],
  ["Huge",81,"space",235,[8,14.5,21.7,28.9,38.2,46.1],[1,-.92,-.77,.72,.61,-.54]],
  ["Immense",93,"space",250,[12.2,18.7,24.9,33.4,40,47.2,53.1,59],[1,-.88,.76,-.61,-.52,.44,-.39,.27]],
  ["Surround",88,"space",285,[9.7,17.2,25.5,32,42.7,52.7,64.3,73],[1,-.9,-.79,.72,-.6,.53,.44,-.4]],
  ["Insane",96,"space",320,[15,32.8,44,57.6,69,82.3],[1,-.8,-.69,.55,.43,-.38],1.25]
].map(([name,wet,mode,hp,shape,weights,gain=1])=>({name,wet,mode,hp,shape,weights,gain}));

// Old B2 labels and FM factory entries used a different numbering scheme.
const oldWidthSlots = [0,3,6,8,14,9,10,11,13,15,16,16,18,17,17,18,5,6,11,9,12,13,14,16,15,12];
function migrateWidth(state) {
  if (state.widthVersion !== undefined) return;
  const key="synth.effects.widthPreset";
  if (Object.hasOwn(state.parameters,key)) state.parameters[key]=oldWidthSlots[state.parameters[key]] ?? 0;
  state.widthVersion=1;
}

const widthLoads = new WeakMap();
function prepareWidth(ctx) {
  if (!widthLoads.has(ctx)) {
    widthLoads.set(ctx,ctx.audioWorklet.addModule("./width-processor.js").catch(error=>{
      widthLoads.delete(ctx);
      throw error;
    }));
  }
  return widthLoads.get(ctx);
}
function createWidth(ctx,input,index) {
  const preset=widthPresets[index];
  const output=new AudioWorkletNode(ctx,"interphace-width",{
    channelCount:2,channelCountMode:"explicit",outputChannelCount:[2],processorOptions:preset
  });
  input.connect(output);
  const warmup=preset.mode==="space" ? Math.max(...preset.shape)/1000 : 0;
  return {output,side:true,latency:0,warmup,tail:warmup+.015,dispose(){
    input.disconnect(output);
    output.disconnect();
    output.port.postMessage("stop");
  }};
}
