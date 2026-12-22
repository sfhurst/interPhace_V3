// One stereo output per playback session. Source-level fades and mixer
// calibration remain upstream; offline note and WAV renderers are separate.
function masterToneSettings(value) {
  const tone = Number.isFinite(value) ? Math.max(-6,Math.min(6,value)) : 0;
  return {tone, low: -tone/2, high: tone/2};
}

// Level-sensitive harmonic coloration with a unity small-signal slope.
// Retain only the nonlinear residue: the original mix is never
// passed through the waveshaper or delayed to match its oversampling.
const MASTER_WARMTH_HEADROOM = 4;
function masterWarmthResidual(x) {
  // The previous curve needed a relatively hot input before producing
  // appreciable harmonics. Use an asymmetric, level-sensitive harmonic
  // component with a low knee, and a restrained symmetric rounding term.
  // The even component is bounded at hot levels, rather than growing
  // quadratically into hard distortion. Both vanish at silence.
  const a=Math.abs(x), drive=6;
  const even=.90*x*x/(.045+a)/(1+(a/.38)**2);
  const odd=.45*(Math.tanh(drive*x)/drive-x);
  return even+odd;
}
const masterWarmthCurve = (() => {
  const length=4097, scale=MASTER_WARMTH_HEADROOM;
  return Float32Array.from({length},(_,i)=>
    masterWarmthResidual((2*i/(length-1)-1)*scale)/scale);
})();
function masterWarmthGain(value) {
  const amount=Number.isFinite(value)?Math.max(0,Math.min(100,value)):0;
  return MASTER_WARMTH_HEADROOM*.70*(amount/100);
}
function createMasterWarmth(context,source) {
  const sum=context.createGain(), wet=context.createGain();
  const bandLow=context.createBiquadFilter(), bandHigh=context.createBiquadFilter();
  const pre=context.createGain(), shaper=context.createWaveShaper();
  const dc=context.createBiquadFilter(), polish=context.createBiquadFilter();
  bandLow.type="highpass";bandLow.frequency.value=24;bandLow.Q.value=.707;
  bandHigh.type="lowpass";bandHigh.frequency.value=2800;bandHigh.Q.value=.707;
  pre.gain.value=1/MASTER_WARMTH_HEADROOM;
  shaper.curve=masterWarmthCurve;
  shaper.oversample="2x";
  dc.type="highpass";dc.frequency.value=18;dc.Q.value=.707;
  polish.type="lowpass";polish.frequency.value=6500;polish.Q.value=.707;
  wet.gain.value=0;
  source.connect(sum);
  source.connect(bandLow).connect(bandHigh).connect(pre).connect(shaper)
    .connect(dc).connect(polish).connect(wet).connect(sum);
  let previous;
  function sync(value) {
    const gain=masterWarmthGain(value);
    if(previous===gain)return;
    const now=context.currentTime;
    if(previous===undefined)wet.gain.setValueAtTime(gain,now);
    else {
      wet.gain.cancelAndHoldAtTime(now);
      wet.gain.linearRampToValueAtTime(gain,now+.025);
    }
    previous=gain;
  }
  function dispose() {
    for(const node of [bandLow,bandHigh,pre,shaper,dc,polish,wet,sum])node.disconnect();
  }
  return {output:sum,sync,dispose};
}

// Load once per AudioContext, alongside the existing live worklet modules.
const masterCompressionModules=new WeakMap();
const masterCompressionReady=new WeakSet();
function prepareMasterCompression(context) {
  if(!context.audioWorklet)return Promise.resolve(false);
  if(!masterCompressionModules.has(context)){
    masterCompressionModules.set(context,context.audioWorklet.addModule("./master-compressor.js")
      .then(()=>{masterCompressionReady.add(context);return true;})
      .catch(error=>{masterCompressionModules.delete(context);throw error;}));
  }
  return masterCompressionModules.get(context);
}
function createMasterDynamics(context,source,key,name) {
  // Direct graph tests and native offline contexts without a worklet retain
  // the direct path. Live transport always prepares the module first.
  if(!masterCompressionReady.has(context))return {output:source,sync(){},dispose(){}};
  const read=value=>Number.isFinite(value)?Math.max(0,Math.min(100,value)):0;
  let previous=read(parameterState[key]??0);
  const node=new AudioWorkletNode(context,name,{
    numberOfInputs:1,numberOfOutputs:1,channelCount:2,channelCountMode:"explicit",
    channelInterpretation:"speakers",outputChannelCount:[2],processorOptions:{amount:previous}
  });
  source.connect(node);
  return {
    output:node,
    sync(value){
      const amount=read(value);
      if(amount===previous)return;
      node.port.postMessage(amount);previous=amount;
    },
    dispose(){node.port.postMessage(null);node.disconnect();}
  };
}

function createMasterCompression(context,source) {
  return createMasterDynamics(context,source,"master.compression","interphace-master-compression");
}
function createMasterSoftClip(context,source) {
  return createMasterDynamics(context,source,"master.softClip","interphace-master-soft-clip");
}
function createMasterLimiter(context,source) {
  return createMasterDynamics(context,source,"master.limiter","interphace-master-limiter");
}

// Reuse the synth rack's Expand processor. It returns only a high-passed
// Side correction (+S, -S), so the original Mid and low end stay intact.
// No decorrelation, Haas delay, or artificial stereo from mono material.
function masterWideningGain(value) {
  return Number.isFinite(value)?Math.max(0,Math.min(100,value))/100:0;
}
function createMasterWidening(context,source) {
  // The live transport already awaits prepareWidth(context).
  if(!widthLoads.has(context))return {output:source,sync(){},dispose(){}};
  const sum=context.createGain(),side=context.createGain();
  side.gain.value=0;
  const expand=createWidth(context,source,widthPresets.findIndex(p=>p.mode==="expand"));
  source.connect(sum);
  expand.output.connect(side).connect(sum);
  let previous;
  function sync(value) {
    const gain=masterWideningGain(value);
    if(previous===gain)return;
    const now=context.currentTime;
    if(previous===undefined)side.gain.setValueAtTime(gain,now);
    else{
      side.gain.cancelAndHoldAtTime(now);
      side.gain.linearRampToValueAtTime(gain,now+.025);
    }
    previous=gain;
  }
  function dispose(){
    expand.dispose();
    side.disconnect();sum.disconnect();
  }
  return {output:sum,sync,dispose};
}

// Output trim acts on the complete processed stereo mix. It does not
// drive the preceding stages; the final limiter follows this node.
function masterOutputGain(value) {
  const db=Number.isFinite(value)?Math.max(-12,Math.min(6,value)):0;
  return 10**(db/20);
}
function createMasterOutputGain(context,source) {
  const output=context.createGain();
  source.connect(output);
  let previous;
  function sync(value) {
    const gain=masterOutputGain(value);
    if(previous===gain)return;
    const now=context.currentTime;
    if(previous===undefined)output.gain.setValueAtTime(gain,now);
    else{
      output.gain.cancelAndHoldAtTime(now);
      output.gain.linearRampToValueAtTime(gain,now+.025);
    }
    previous=gain;
  }
  return {output,sync,dispose(){output.disconnect();}};
}

function createMasterBus(context) {
  const input = context.createGain();
  // Match destination speaker upmix: centered mono sources are duplicated,
  // while stereo sources retain their left/right channels.
  input.channelCount = 2;
  input.channelCountMode = "explicit";
  input.channelInterpretation = "speakers";
  const low = context.createBiquadFilter();
  low.type = "lowshelf";
  low.frequency.value = 250;
  const high = context.createBiquadFilter();
  high.type = "highshelf";
  high.frequency.value = 3000;
  input.connect(low).connect(high);
  const warmth=createMasterWarmth(context,high);
  const compression=createMasterCompression(context,warmth.output);
  const widening=createMasterWidening(context,compression.output);
  const softClip=createMasterSoftClip(context,widening.output);
  const outputGain=createMasterOutputGain(context,softClip.output);
  const limiter=createMasterLimiter(context,outputGain.output);
  limiter.output.connect(context.destination);
  let previous, disposed = false, closing = false;
  function sync() {
    if(closing || disposed)return;
    const setting=masterToneSettings(parameterState["master.tone"] ?? 0);
    warmth.sync(parameterState["master.warmth"] ?? 0);
    compression.sync(parameterState["master.compression"] ?? 0);
    widening.sync(parameterState["master.widening"] ?? 0);
    softClip.sync(parameterState["master.softClip"] ?? 0);
    outputGain.sync(parameterState["master.outputGain"] ?? 0);
    limiter.sync(parameterState["master.limiter"] ?? 0);
    if(setting.tone===previous)return;
    const now=context.currentTime;
    if(previous===undefined){
      low.gain.setValueAtTime(setting.low,now);
      high.gain.setValueAtTime(setting.high,now);
    } else {
      // Smooth shelf gains without graph switching or oscillator reset.
      low.gain.setTargetAtTime(setting.low,now,.015);
      high.gain.setTargetAtTime(setting.high,now,.015);
    }
    previous=setting.tone;
  }
  function close() {
    if(closing || disposed)return;
    closing=true;
    // The individual engines already perform the existing 120 ms stop fade.
    // Keep the output path alive through that fade, then detach this session.
    afterAudioTime(context,context.currentTime+STOP_FADE_SECONDS,()=>{
      if(disposed)return;
      disposed=true;
      limiter.dispose();outputGain.dispose();softClip.dispose();widening.dispose();compression.dispose();warmth.dispose();
      input.disconnect();low.disconnect();high.disconnect();
    });
  }
  sync();
  return {input,sync,close};
}
