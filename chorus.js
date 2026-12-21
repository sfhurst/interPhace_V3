// Slots are stable across projects. Each tap specifies delay and excursion
// in ms, rate in Hz, phase and stereo offset in turns, and fast depth in ms.
const chorusPresets = (() => {
  const spread = (n,base,step,depth,rate,width,fast=0) =>
    Array.from({length:n},(_,j)=>[base+j*step,depth,rate,j/n,width,fast]);
  const cloud = (n,base,step,depth,rate,width) =>
    Array.from({length:n},(_,j)=>[base+j*step,depth+.3*j,rate+.011*j,j/n,width,0]);
  return [
    ["Off",0],
    ["Gentle",10,150,12600,[[9,.9,.2,0,.25]]],
    ["Soft",13,140,8600,[[12,1.5,.24,.18,.33]]],
    ["Natural",16,165,11200,spread(2,10,1.9,1.7,.27,.21)],
    ["Warm",19,130,6100,[[15,2.3,.31,.125,.5]]],
    ["Rich",22,175,8700,spread(3,13,1.5,2.1,.37,.18)],
    ["Lush",25,155,9600,spread(4,14,1.9,3.3,.25,.37)],
    ["Wide",28,205,12300,[[11,2.8,.32,.12,.5]]],
    ["Shimmer",31,260,14600,spread(3,10,.9,2.2,.38,.3,.18)],
    ["Sparkle",34,320,15400,spread(2,8,2.2,1.95,.79,.38,.23)],
    ["Dream",37,175,8100,cloud(4,20,1.7,3.9,.145,.31)],
    ["Thick",40,135,7300,spread(3,10,3.7,4.1,.34,.27)],
    ["Ensemble",43,170,10600,spread(4,16,1.45,2.8,.42,.2,.14)],
    ["Wash",46,200,9200,cloud(4,19,2.5,5.3,.23,.37)],
    ["Ocean",49,165,7800,cloud(5,24,2.2,7,.16,.45)],
    ["Infinite",52,190,8400,cloud(6,20,3.5,8,.33,.43)],
    ["Double",18,120,12000,[[11,1.1,.23,0,.35]]],
    ["Triple",24,140,11500,spread(2,12,3.5,1.4,.27,.24)],
    ["Small Ensemble",30,160,10500,spread(2,13,5,1.7,.21,.35)],
    ["Strings",47,170,9700,spread(3,16,.7,2.25,.61,.21,.29)],
    ["Dimension",49,165,12200,[[9,1.65,.26,.03,.5]],true],
    ["Analog",41,140,6900,[[13,2.6,.58,.14,.5]]],
    ["Liquid",54,195,9400,[[18,4,.34,0,.25],[15,3.7,.415,.34,.25],[22,5,.24,.63,.25]]],
    ["Wide Ensemble",40,200,11500,spread(3,11,3,1.8,.22,.46,.09)],
    ["Ambient",57,210,6400,cloud(5,25,2,4,.10,.4)],
    ["Swim",52,160,10000,spread(3,14,4,5.5,.41,.33)],
    ["Seasick",58,230,8500,[[20,8,.72,.2,.42],[24,6,.55,.7,.4]]],
    ["Melt",62,245,7200,cloud(4,23,3,9,.46,.39)]
  ].map(([name,wet,hp,lp,taps,side=false])=>({name,wet,hp,lp,taps,side}));
})();

const chorusLoads = new WeakMap();
function prepareChorus(ctx) {
  if (!chorusLoads.has(ctx)) {
    chorusLoads.set(ctx,ctx.audioWorklet.addModule("./chorus-processor.js").catch(error=>{
      chorusLoads.delete(ctx);
      throw error;
    }));
  }
  return chorusLoads.get(ctx);
}

// Bilinear transform of the audition's second-order Butterworth prototype
// mapped to a bandpass. Filter each input channel once before the taps.
function chorusBand(ctx, hp, lp) {
  const lo=Math.tan(Math.PI*hp/ctx.sampleRate);
  const hi=Math.tan(Math.PI*Math.min(.46,lp/ctx.sampleRate));
  const bw=hi-lo, center=hi*lo;
  const a=Math.SQRT2*bw, b=2*center+bw*bw, c=a*center, d=center*center;
  const g=bw*bw;
  return ctx.createIIRFilter([g,0,-2*g,0,g],
    [1+a+b+c+d,-4-2*a+2*c+4*d,6-2*b+6*d,-4+2*a-2*c+4*d,1-a+b-c+d]);
}

function createChorus(ctx,input,index) {
  const preset=chorusPresets[index];
  const band=chorusBand(ctx,preset.hp,preset.lp);
  const output=new AudioWorkletNode(ctx,"interphace-chorus",{
    channelCount:2, channelCountMode:"explicit", outputChannelCount:[2], processorOptions:preset
  });
  input.connect(band).connect(output);
  const warmup=.001*Math.max(...preset.taps.map(t=>t[0]+t[1]+(t[5] || 0)));
  return {output,latency:0,warmup,tail:warmup+.018,side:preset.side,dispose(){
    input.disconnect(band);
    band.disconnect();
    output.disconnect();
    output.port.postMessage("stop");
  }};
}
