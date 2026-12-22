// Causal stereo-linked bus compressor. No lookahead or output clipping.
// The detector de-emphasizes sub-bass; both channels receive one gain.
function masterCompressionAmount(value) {
  return Number.isFinite(value)?Math.max(0,Math.min(100,value)):0;
}
function masterCompressionSettings(value,rate) {
  const amount=masterCompressionAmount(value)/100;
  const coefficient=ms=>1-Math.exp(-1000/(rate*ms));
  return {
    threshold:-10-24*amount,
    slope:1-1/(1+3.5*amount),
    attack:coefficient(28-20*amount),
    release:coefficient(180-85*amount),
    wet:.80*Math.min(1,amount*10)
  };
}
class MasterCompressor {
  constructor(rate,amount=0) {
    this.rate=rate;
    this.amount=masterCompressionAmount(amount);
    this.settings=masterCompressionSettings(this.amount,rate);
    this.remaining=0;
    this.peakDecay=Math.exp(-1/(.012*rate));
    this.sidechainCoefficient=1-Math.exp(-2*Math.PI*75/rate);
    this.makeupCoefficient=1-Math.exp(-1/(.8*rate));
    this.reset();
  }
  reset() {
    this.peak=this.reduction=this.makeup=this.lowL=this.lowR=0;
  }
  setAmount(value) {
    const amount=masterCompressionAmount(value);
    if(amount===this.amount)return;
    this.amount=amount;
    this.target=masterCompressionSettings(amount,this.rate);
    this.remaining=Math.max(1,Math.round(.025*this.rate));
  }
  process(left,right,outL,outR) {
    const p=this.settings;
    let peak=this.peak,reduction=this.reduction,makeup=this.makeup;
    let lowL=this.lowL,lowR=this.lowR,remaining=this.remaining;
    for(let i=0;i<outL.length;i++){
      if(remaining){
        const t=this.target;
        p.threshold+=(t.threshold-p.threshold)/remaining;
        p.slope+=(t.slope-p.slope)/remaining;
        p.attack+=(t.attack-p.attack)/remaining;
        p.release+=(t.release-p.release)/remaining;
        p.wet+=(t.wet-p.wet)/remaining;
        remaining--;
      }
      if(!remaining&&!this.amount){
        // Exact unity passthrough at zero, including after a live reset.
        for(;i<outL.length;i++){outL[i]=left[i];outR[i]=right[i];}
        this.remaining=0;this.reset();return;
      }
      const l=left[i],r=right[i];
      lowL+=this.sidechainCoefficient*(l-lowL);
      lowR+=this.sidechainCoefficient*(r-lowR);
      const detector=Math.max(Math.abs(l-.65*lowL),Math.abs(r-.65*lowR));
      peak=Math.max(detector,peak*this.peakDecay);
      const over=20*Math.log10(peak+1e-10)-p.threshold;
      const target=p.slope*(over<=-3?0:over>=3?over:(over+3)**2/12);
      reduction+=(target-reduction)*(target>reduction?p.attack:p.release);
      // Recover part of the average reduction (at most 3 dB) slowly.
      // Never amplify the uncompressed signal; Output Gain is separate.
      makeup+=(Math.min(3,reduction*.35)-makeup)*this.makeupCoefficient;
      const attenuated=10**(-(reduction-Math.min(reduction,makeup))/20);
      // Retain a small dry share even at maximum: no extra path or latency.
      const gain=1+p.wet*(attenuated-1);
      outL[i]=l*gain;outR[i]=r*gain;
    }
    this.peak=peak;this.reduction=reduction;this.makeup=makeup;
    this.lowL=lowL;this.lowR=lowR;this.remaining=remaining;
  }
}
// Soft clipping is a memoryless peak treatment, not another compressor.
// Signals below the knee remain bit-identical; above it the tanh curve
// enters smoothly with slope one and approaches a bounded ceiling.
function masterSoftClipSettings(value) {
  const amount=masterCompressionAmount(value)/100;
  return {
    knee:10**((-.5-17.5*amount)/20),
    ceiling:10**((-.1-6.9*amount)/20),
    wet:Math.min(1,amount*10)
  };
}
function masterSoftClipPeak(peak,knee,ceiling) {
  if(peak<=knee)return peak;
  const width=ceiling-knee;
  return knee+width*Math.tanh((peak-knee)/width);
}
class MasterSoftClip {
  constructor(rate,amount=0) {
    this.rate=rate;
    this.amount=masterCompressionAmount(amount);
    this.settings=masterSoftClipSettings(this.amount);
    this.remaining=0;
  }
  setAmount(value) {
    const amount=masterCompressionAmount(value);
    if(amount===this.amount)return;
    this.amount=amount;this.target=masterSoftClipSettings(amount);
    this.remaining=Math.max(1,Math.round(.025*this.rate));
  }
  process(left,right,outL,outR) {
    const p=this.settings;
    let remaining=this.remaining;
    for(let i=0;i<outL.length;i++){
      if(remaining){
        const t=this.target;
        p.knee+=(t.knee-p.knee)/remaining;
        p.ceiling+=(t.ceiling-p.ceiling)/remaining;
        p.wet+=(t.wet-p.wet)/remaining;
        remaining--;
      }
      if(!remaining&&!this.amount){
        for(;i<outL.length;i++){outL[i]=left[i];outR[i]=right[i];}
        this.remaining=0;return;
      }
      const l=left[i],r=right[i],peak=Math.max(Math.abs(l),Math.abs(r));
      // Stereo-linked instantaneous peak rounding, without normalizing,
      // delaying, or boosting either channel.
      const gain=peak<=p.knee?1:1+p.wet*(masterSoftClipPeak(peak,p.knee,p.ceiling)/peak-1);
      outL[i]=l*gain;outR[i]=r*gain;
    }
    this.remaining=remaining;
  }
}

// Final sample-peak protection. Instant attack, smooth recovery, common
// stereo gain. No automatic loudness boost or delayed lookahead.
function masterLimiterSettings(value,rate) {
  const amount=masterCompressionAmount(value)/100;
  return {
    ceiling:amount?10**((-1-5*amount)/20):1,
    release:Math.exp(-1/(rate*(.160-.070*amount))),
    wet:amount?1:0
  };
}
class MasterLimiter {
  constructor(rate,amount=0) {
    this.rate=rate;this.amount=masterCompressionAmount(amount);
    this.settings=masterLimiterSettings(this.amount,rate);
    this.gain=1;this.remaining=0;
  }
  setAmount(value) {
    const amount=masterCompressionAmount(value);
    if(amount===this.amount)return;
    // When engaging, protect at the current ceiling immediately. The
    // ceiling then descends smoothly; disengaging fades to dry.
    if(amount>0)this.settings.wet=1;
    this.amount=amount;this.target=masterLimiterSettings(amount,this.rate);
    this.remaining=Math.max(1,Math.round(.025*this.rate));
  }
  process(left,right,outL,outR) {
    const p=this.settings;
    let gain=this.gain,remaining=this.remaining;
    for(let i=0;i<outL.length;i++){
      if(remaining){
        const t=this.target;
        p.ceiling+=(t.ceiling-p.ceiling)/remaining;
        p.release+=(t.release-p.release)/remaining;
        p.wet+=(t.wet-p.wet)/remaining;
        remaining--;
      }
      if(!remaining&&!this.amount){
        for(;i<outL.length;i++){outL[i]=left[i];outR[i]=right[i];}
        this.remaining=0;this.gain=1;return;
      }
      const l=left[i],r=right[i],peak=Math.max(Math.abs(l),Math.abs(r));
      const required=peak>p.ceiling?p.ceiling/peak:1;
      const recovered=1-(1-gain)*p.release;
      // Every enabled sample fits the active ceiling, including the
      // first transient. Release controls prevent rapid repeated clipping.
      gain=Math.min(required,recovered);
      if(1-gain<1e-8&&required===1)gain=1;
      const applied=1+p.wet*(gain-1);
      outL[i]=l*applied;outR[i]=r*applied;
    }
    this.gain=gain;this.remaining=remaining;
  }
}

// All three master dynamics stages are loaded by the existing single module.
if(typeof AudioWorkletProcessor!=="undefined"){
  function registerMasterDynamics(name,Effect){
    registerProcessor(name,class extends AudioWorkletProcessor{
      constructor(options){
        super();
        this.effect=new Effect(sampleRate,options.processorOptions?.amount??0);
        this.port.onmessage=({data})=>{
          if(data===null)this.stopped=true;
          else this.effect.setAmount(data);
        };
      }
      process(inputs,outputs){
        if(this.stopped)return false;
        const [outL,outR]=outputs[0];
        const left=inputs[0]?.[0]??outL,right=inputs[0]?.[1]??left;
        this.effect.process(left,right,outL,outR);
        return true;
      }
    });
  }
  registerMasterDynamics("interphace-master-compression",MasterCompressor);
  registerMasterDynamics("interphace-master-soft-clip",MasterSoftClip);
  registerMasterDynamics("interphace-master-limiter",MasterLimiter);
}
