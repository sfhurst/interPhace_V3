// Stable storage order. Each pair contains two independent read heads.
// Columns: initial delays (ms), tuning offsets (cents), wander depth
// (cents), rates (Hz), relative level, optional independent right depth for doubles.
const detunePresets = [
  ["Off",0],
  ["Micro",14,[4,4.3,0,0,.7,.16,.132]],
  ["Tight",17,[4.3,4.55,0,0,1.2,.20,.166]],
  ["Natural",20,[4.75,5,0,0,2,.24,.19]],
  ["Wide",23,[6,9,0,0,2.8,.28,.21]],
  ["Airy",25,[7,10,0,0,3.8,.32,.27]],
  ["Shimmer",28,[7,10,-3,4,1.3,.21,.31]],
  ["Float",31,[13,21,-5,5,2,.12,.09]],
  ["Drift",29,[9,11,0,0,6,.30,.25]],
  ["Double",32,[11,18,-6,8,2,3/(2*Math.PI),2/(2*Math.PI),1,2.3]],
  ["Sway",33,[9,13,0,0,11,.40,.33]],
  ["Warble",36,[10,14,0,0,22,.68,.56]],
  ["Ensemble",36,[5,7,-3,4,1.6,1.5/(2*Math.PI),1.8/(2*Math.PI),.77,1],[16,12,7,-9,1.4,1/(2*Math.PI),1.3/(2*Math.PI),.645,2.5]],
  ["Underwater",38,[14,19,0,0,22,.48,.37]],
  ["Drunk",41,[16,22,0,0,44,.82,.61]],
  ["Chaos",44,[18,24,0,0,67,1,.83]],
  ["Static ±2",24,[30,30,-2,2]],
  ["Static ±4",32,[30,30,-4,4]],
  ["Asymmetric",34,[30,30,-2,5]],
  ["Slightly Flat",28,[30,30,-3,-1]],
  ["Slightly Sharp",28,[30,30,1,3]],
  ["Slow Drift",26,[12,13.7,0,0,1.1,.075,.061]],
  ["Loose",32,[12,13.7,0,0,3.1,.13,.087]],
  ["Independent",38,[12,13.7,0,0,6.2,.19,.113]],
  ["Unstable",42,[15,18,0,0,15,.31,.173]]
].map(([name,wet,...pairs])=>({name,wet,pairs}));

const detuneLoads = new WeakMap();
function prepareDetune(ctx) {
  if (!detuneLoads.has(ctx)) {
    detuneLoads.set(ctx, ctx.audioWorklet.addModule("./detune-processor.js").catch(error=>{
      detuneLoads.delete(ctx);
      throw error;
    }));
  }
  return detuneLoads.get(ctx);
}
function createDetune(ctx,input,index) {
  const output = new AudioWorkletNode(ctx,"interphace-detune",{
    channelCount:2,channelCountMode:"explicit",outputChannelCount:[2],
    processorOptions:detunePresets[index]
  });
  input.connect(output);
  // The voice separation is intentional. Keep the original attack on time.
  return {output,latency:0,warmup:.033,tail:.055,dispose(){
    input.disconnect(output);
    output.disconnect();
    output.port.postMessage("stop");
  }};
}
