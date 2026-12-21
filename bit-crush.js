// Stable slot numbers for stored patches. A negative clock denotes a
// deliberate host-rate division on the three diagnostic SR settings.
const bitCrushPresets = [
  // name, wet %, bits, clock Hz, drive, input LP, output LP, trim, companding
  ["Off",0],
  ["Sheen",10,13,32000,1.1,15400,14900,1.02],
  ["Dust",16,10,21500,1.3,10400,9200,1.04,4],
  ["14-Bit",100,14], ["12-Bit",100,12], ["10-Bit",100,10],
  ["8-Bit",100,8], ["6-Bit",100,6],
  ["SR 1/2",100,0,-2], ["SR 1/4",100,0,-4], ["SR 1/8",100,0,-8],
  ["8-Bit + SR",100,8,12000],
  ["Classic 12",100,12,26040,1.4,11718,11000,1.05],
  ["Pitched",100,12,26040*2**(-7/12),2.6,26040*2**(-7/12)*.45,6600,1.15],
  ["Shaolin",100,16,17290,2.3,7780.5,7200,1.12],
  ["Pocket",100,12,24000,1.15,10800,10200,1.04],
  ["Dusty",100,12,12000,1.5,5400,5000,1.07],
  ["Basement",68,9,9600,1.6,9000,6200,1.08,5],
  ["Crushed",76,7,6900,1.75,7600,5000,1.1],
  ["Destroyed",86,5,4800,2,6200,3900,1.12],
  ["Obliterated",96,3,3400,2.35,4800,2800,1,3]
].map(([name,wet,bits,clock,drive,pre,post,trim=1,mu=0]) =>
  ({name,wet,bits,clock,drive,pre,post,trim,mu}));

const crushLoads = new WeakMap();
function prepareBitCrush(ctx) {
  if (!ctx.audioWorklet) throw new Error("Bit Crush requires AudioWorklet. Open interPhace on localhost.");
  if (!crushLoads.has(ctx)) {
    crushLoads.set(ctx, ctx.audioWorklet.addModule("./crush-processor.js").catch(error => {
      crushLoads.delete(ctx);
      throw error;
    }));
  }
  return crushLoads.get(ctx);
}

function createBitCrush(ctx, input, index) {
  const p = bitCrushPresets[index], rate = ctx.sampleRate;
  const period = p.clock < 0 ? -p.clock : Math.max(1,rate/(p.clock || rate));
  // Second-order Butterworth sections. Align the parallel path to the
  // low-frequency group delay, including the mean age of held samples.
  let frames = period === 1 ? 0 : p.drive ? (period+1)/2 : (period-1)/2;
  function filter(hz) {
    if (!hz) return null;
    const k = Math.tan(Math.PI*Math.min(.47,hz/rate));
    frames += Math.SQRT1_2/k;
    const a = 1/(1+Math.SQRT2*k+k*k);
    return [k*k*a, 2*(k*k-1)*a, (1-Math.SQRT2*k+k*k)*a];
  }
  const options = {...p, period, pre:filter(p.pre), post:filter(p.post)};
  const output = new AudioWorkletNode(ctx,"interphace-crush",{
    channelCount:2, channelCountMode:"explicit", outputChannelCount:[2], processorOptions:options
  });
  input.connect(output);
  return {output, latency:frames/rate, tail:.006, dispose() {
    input.disconnect(output);
    output.disconnect();
    output.port.postMessage("stop");
  }};
}
