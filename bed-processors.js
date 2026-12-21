// Both Web Audio automation and offline rendering use the same envelope.
function bedDuckEnvelope(amount, strength, tempo) {
  return {floor:1 - .94 * amount / 100 * Math.min(1,strength),
    attack:.0015, hold:.012, recovery:12 / tempo};
}

function bedOrbitPan(depth, elapsed, phase) {
    const angle = phase + 0.72 * depth * Math.sin(2 * Math.PI * (0.0037 + 0.006 * depth) * elapsed + 0.4);
    const radius = depth * (0.28 + 0.68 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 0.0063 * elapsed + 1.1)));
    return Math.sin(angle) * radius;
}

// Shared with the live controller so equivalent voicings do not restart a drone.
function droneFrequencies(state, rate = 48000) {
  const v = (id, fallback) => Math.max(0, Math.min(100, Number(state.values?.[id] ?? fallback) || 0)) / 100;
  const scale = state.project?.scaleSteps ?? [0];
  const family = [[0,7,12,19,24],[0,7,16,12,19],[0,7,16,14,19],[0,7,17,14,19],[0,7,16,21,19],[0,7,16,22,19],[0,12,24,36,48],[0,12,16,19,26],[0,2,7,12,14],[0,7,16,24,31],[0,7,14,19,26],[0,12,19,28,38]][Math.round(v("app6_b1_p1_c2", 18) * 11)] || [0,7,16,14,19];
  const shifts = [[0,0,-12,-12,-12],[0,0,0,-12,0],[0,0,0,0,0],[0,0,0,12,12],[0,0,12,12,24]][Math.round(v("app6_b1_p1_c5", 50) * 4)] || [0,0,0,0,0];
  const n = 1 + Math.round(v("app6_b1_p1_c3", 100) * 4), register = [-24,-12,0,12,24][Math.round(v("app6_b1_p1_c4", 50) * 4)] || 0, root = 48 + ((Number(state.project?.root) || 60) % 12) + register;
  const freq = new Float64Array(n);
  for (let j = 0; j < n; j++) {
    const target = family[j]+(state.project?.degreeShift??0), center = Math.floor(target / 12);
    let best = 0, distance = Infinity;
    // Ascending search keeps the lower pitch on a tie.
    for (let octave = center - 1; octave <= center + 1; octave++) {
      for (const degree of scale) {
        const candidate = degree + octave * 12, delta = Math.abs(candidate - target);
        if (delta < distance) { distance = delta; best = candidate; }
      }
    }
    let hz = 440 * Math.pow(2, (root + best + shifts[j] - 69) / 12);
    // Preserve pitch class and use the same ceiling for ordinary playback and export.
    const ceiling = Math.min(16000, rate * .4);
    while (hz > ceiling) hz /= 2;
    freq[j] = hz;
  }
  return freq;
}

// Anchor each voice to its original register. Keep common tones and prefer
// unused chord tones when distances are close. Never accumulate octave drift.
function followDroneChord(base,current,notes,rate) {
  if (!notes.length) return base;
  const used=new Set(), next=current.slice();
  const midi=hz=>Math.round(69+12*Math.log2(hz/440));
  const keep=Array.from(current,hz=>notes.includes(midi(hz)%12));
  keep.forEach((yes,j)=>{if(yes)used.add(midi(current[j]))});
  for(let j=0;j<base.length;j++){
    if(keep[j]) continue;
    const center=midi(base[j]), prior=midi(current[j]);
    let best=Infinity, choice=center;
    for(let n=center-12;n<=center+12;n++){
      if(!notes.includes(n%12) || 440*2**((n-69)/12)>Math.min(16000,rate*.4))continue;
      const cost=Math.abs(n-center)+Math.abs(n-prior)*.65+(used.has(n)?9:0)
        +(Array.from(used).some(m=>m%12===n%12)?3:0);
      if(cost<best){best=cost;choice=n}
    }
    used.add(choice);
    next[j]=440*2**((choice-69)/12);
  }
  return next;
}

// Build 178 streaming DSP, shared by both Web Audio playback paths.
function registerBedProcessors(AudioWorkletProcessor, registerProcessor, sampleRate, readFrame) {
  // The noise filters, random stream and effect network run in WAV sample units.
  const noiseRate = 48000;
  let noiseKernel;
  function conversionKernel() {
    // One normalized, Blackman-windowed sinc for each fractional sample position.
    // Common ratios use 147 phases (44.1 kHz) or two (96 kHz).
    let a=sampleRate,b=noiseRate;
    while(b) {const r=a%b; a=b; b=r;}
    const phases=Math.min(512,sampleRate/a), cutoff=sampleRate<noiseRate ? .946*sampleRate/noiseRate : 1;
    const taps=new Float64Array(phases*64);
    for(let i=0;i<phases;i++){
      let sum=0;
      for(let k=0;k<64;k++){
        const x=k-31-i/phases, angle=Math.PI*x;
        const window=.42+.5*Math.cos(angle/32)+.08*Math.cos(angle/16);
        const value=window*(x===0?cutoff:Math.sin(cutoff*angle)/angle);
        taps[64*i+k]=value;
        sum+=value;
      }
      for(let k=0;k<64;k++)taps[64*i+k]/=sum;
    }
    return {phases,taps};
  }

  class LiveNoiseProcessor extends AudioWorkletProcessor {
    constructor(options) {
      super();
      this.state = options.processorOptions?.state || { values: {} };
      this.seed = (Date.now() & 0xffffffff) >>> 0 || 1;
      this.fastL = this.fastR = this.midL = this.midR = this.slowL = this.slowR = 0;
      this.delayL = new Float32Array(Math.ceil(noiseRate * 0.7));
      this.delayR = new Float32Array(Math.ceil(noiseRate * 0.7));
      this.delayIndex = 0;
      this.warmL = this.warmR = 0;
      this.echoAlpha=.35;
      this.roomAlpha=.48;
      this.room = [1423,1601,1867,2063,2311,2593,2861,3163].map(n=>new Float64Array(n));
      if(sampleRate!==noiseRate){
        if(!noiseKernel) noiseKernel=conversionKernel();
        this.phaseUnits=0;
        const capacity=64+Math.ceil(128*noiseRate/sampleRate);
        this.historyL=new Float32Array(capacity);
        this.historyR=new Float32Array(capacity);
      }
      this.eventLimit=0;
      this.roomHeads = new Uint32Array(8);
      this.roomLow = new Float64Array(8);
      this.events = Array.from({ length: 40 }, () => ({ remaining: 0, length: 0, amp: 0, pan: 0, pop: false, low: 0, previous: 0, polarity: 1 }));
      this.active = true;
      this.orbitBlend = this.state.linked ? 0 : 1;
      this.orbitTarget = this.orbitBlend;
      this.p = this.controls();
      this.cacheControls();
      this.remaining = this.tapRemaining = 0;
      this.tapFrames = Math.round(noiseRate * .030);
      this.taps = this.requested = this.delayTaps(this.p.delay);
      this.phase = new Float64Array(9);
      this.port.onmessage = ({data}) => {
        if (data?.type === "shutdown") this.active = false;
        else if (data?.type === "orbit") this.orbitTarget = data.linked ? 0 : 1;
        else if (data?.type === "controls") {
          this.state.values = data.values;
          this.target = this.controls();
          this.fields = Object.keys(this.target).filter(k => this.p[k] !== this.target[k]);
          this.remaining = this.fields.length ? Math.round(noiseRate * .045) : 0;
          this.requested = this.delayTaps(this.target.delay);
        }
      };
    }

    diffuse(l,r) {
      // Damped eight-line network. Read all lines before an orthogonal reflection.
      let sum=0, wetL=0, wetR=0;
      const low=this.roomLow, heads=this.roomHeads;
      for (let k=0;k<8;k++) {
        const z=this.room[k][heads[k]];
        low[k]+=this.roomAlpha*(z-low[k]);
        sum+=low[k];
        wetL+=(k&2)?z:-z;
        wetR+=(k&4)?z:-z;
      }
      for (let k=0;k<8;k++) {
        const line=this.room[k], i=heads[k];
        line[i]=((k&1)?l:r)*((k&2)?1:-1)+.846*(low[k]-.25*sum);
        heads[k]=i+1===line.length?0:i+1;
      }
      this.wetL=wetL;
      this.wetR=wetR;
    }

    delayTaps(delay) {
      return [Math.floor((.071+.061*delay)*noiseRate), Math.floor((.143+.097*delay)*noiseRate)];
    }

    controls() {
      const v = (b, c, fallback=50) => this.value('app5_b'+b+'_p1_c'+c, fallback);
      const speed = v(3,5), space = v(4,4,0);
      const rate = (slow,fast) => slow * Math.pow(fast / slow, speed);
      return {
        color:v(1,1), tone:v(1,2), body:v(1,3), air:v(1,4), amount:v(1,5)*.2,
        character:v(2,1), density:v(2,2), size:v(2,3), eventTone:v(2,4), eventAmount:v(2,5)*.50,
        volumeMotion:v(3,1,0), densityMotion:v(3,2,0), timbreMotion:v(3,3,0), stereoMotion:v(3,4,0),
        width:v(4,1), delay:v(4,2,0), reverb:v(4,3,0), space, distance:v(4,5,0),
        r0:rate(.0028,.105), r1:rate(.0017,.071), r2:rate(.0035,.137), r3:rate(.0035,.137)*.61,
        r4:rate(.0022,.089), r5:rate(.0041,.151), r6:rate(.0026,.123), r7:rate(.0019,.081),
        r8:.010+.045*space
      };
    }

    cacheControls() {
      const {tone,body,color,air,density,width,delay}=this.p;
      this.fast=.045+tone*.18;
      this.mid=.010+.035*(.25+tone*.75);
      this.slow=.0012+body*.0085;
      this.lowW=.24+(1-color)*.78+body*.34;
      this.midW=.38+(1-Math.abs(color-.48)*1.35)*.28+body*.16;
      this.highW=.10+color*.70+tone*.18;
      this.airW=air*(.08+tone*.18);
      this.probability=(.10+Math.pow(density,1.75)*42)/noiseRate;
      this.w1=.10+.43*delay;
      this.w2=.07+.32*delay;
      this.warmth=Math.min(1,delay/.70);
      this.feedback=Math.min(1,.78/(this.w1+this.w2));
      this.sideGain=.15+width*1.45;
    }

    smooth(t) {
      const p = this.p;
      for (let j=0; j<this.fields.length; j++) {
        const k=this.fields[j], old=p[k];
        p[k] = this.remaining===1 ? this.target[k] : old + (this.target[k]-old)/this.remaining;
        // Anchor each oscillator at this sample when changing its angular speed.
        if (k.length===2 && k[0]==="r") this.phase[Number(k[1])] += 2*Math.PI*(old-p[k])*t;
      }
      this.remaining--;
      this.cacheControls();
    }

    random() { this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0; return this.seed / 4294967296; }
    value(id, fallback = 0) { return Math.max(0, Math.min(100, Number(this.state?.values?.[id] ?? fallback) || 0)) / 100; }
    motionAt(t) {
      const p=this.p, phase=this.phase;
      if(p.volumeMotion){
        const volume=Math.max(0,Math.min(1,.5+.31*Math.sin(2*Math.PI*p.r0*t+phase[0]+.8)
          +.19*Math.sin(2*Math.PI*p.r1*t+phase[1]+2.2)));
        this.motionVolume=1-p.volumeMotion*.82*Math.pow(1-volume,1.65);
      } else this.motionVolume=1;
      this.motionTimbre=p.timbreMotion ? Math.max(0,Math.min(1,.5+.30*Math.sin(2*Math.PI*p.r4*t+phase[4]+2.7)
          +.20*Math.sin(2*Math.PI*p.r5*t+phase[5]+.2))) : .5;
      this.motionStereo=p.stereoMotion ? Math.max(-1,Math.min(1,.64*Math.sin(2*Math.PI*p.r6*t+phase[6]+.35)
        +.36*Math.sin(2*Math.PI*p.r7*t+phase[7]+3.3))) : 0;
    }
    spawnArtifact(motion) {
      const density = this.p.density, amount = this.p.eventAmount;
      if (amount <= 0 || this.random() > density) return;
      // Build 178 offline Density Motion thins artifact events at the low point.
      const retention = 1 - this.p.densityMotion * 0.82 * (1 - motion);
      if (retention < 1 && this.random() > retention) return;
      let slot=0;
      while(slot<this.events.length && this.events[slot].remaining>0) slot++;
      if(slot===this.events.length) return;
      const event=this.events[slot];
      this.eventLimit=Math.max(this.eventLimit,slot+1);
      // A pop already in flight keeps its envelope and synthesis family.
      const {character,size,eventTone} = this.p;
      event.character=character; event.size=size; event.tone=eventTone;
      const pop = this.random() < .04 + size*.22 + Math.max(0,character-.72)*.16;
      event.length = Math.max(2, Math.round(noiseRate * ((pop ? 6+size*46 : .6+size*7.5) * (.55+this.random()*1.1))/1000));
      event.remaining = event.length; event.amp = (.20+this.random()*.80)*(pop ? (.55+size*.75) : (.24+(.22+character*.78)*.42))*amount;
      event.pan = Math.max(-.96, Math.min(.96, this.motionStereo*this.p.stereoMotion*.82 + (this.random()*2-1)*(.25+character*.55)*(1-this.p.stereoMotion*.35)));
      event.gl=Math.sqrt((1-event.pan)*.5);
      event.gr=Math.sqrt((1+event.pan)*.5);
      event.decay=pop?3+(1-size)*5.5:8+(.22+character*.78)*15;
      event.pop = pop; event.low = event.previous = 0; event.polarity = this.random()<.5?-1:1;
    }
    artifact(t) {
      // Always consume the proposal draw so the background stays seed-compatible.
      if(this.random()<this.probability) {
        const p=this.p;
        const density=p.densityMotion ? Math.max(0,Math.min(1,.5+
          .34*Math.sin(2*Math.PI*p.r2*t+this.phase[2]+1.7)+
          .16*Math.sin(2*Math.PI*p.r3*t+this.phase[3]+4))) : 1;
        this.spawnArtifact(density);
      }
      // Preserve slot order for overlapping events, including holes in the pool.
      let l=0,r=0;
      for (let jEvent=0; jEvent<this.eventLimit; jEvent++) {
        const e=this.events[jEvent];
        if (e.remaining <= 0) continue;
        const {character,tone}=e;
        const j=e.length-e.remaining, x=j/Math.max(1,e.length-1);
        const env=Math.exp(-x*e.decay);
        const n=this.random()*2-1;
        const coeff=.025+(1-Math.max(0,Math.min(1,tone+(this.motionTimbre-.5)*2*this.p.timbreMotion*.42)))*.16;
        e.low+=coeff*(n-e.low);
        const high=n-e.low;
        let s;
        if(character<.33)s=e.low*(.72+tone*.28);
        else if(character<.72)s=(j===0?e.polarity*(.7+this.random()*.3)*.65:0)+high*(.25+tone*.45)+e.low*.24;
        else {
          const d=high-e.previous;
          e.previous=high;
          s=d*(.55+tone*.55)+high*.18;
        }
        s=Math.tanh(s*e.amp*(e.pop?1.4:1))*env;
        l+=s*e.gl;
        r+=s*e.gr;
        e.remaining--;
      }
      while(this.eventLimit && !this.events[this.eventLimit-1].remaining) this.eventLimit--;
      this.artifactL = l;
      this.artifactR = r;
    }
    process(_, outputs) {
      if (!this.active) return false;
      const out=outputs[0];
      if(!out?.[0]||!out?.[1]) return true;
      const L=out[0],R=out[1],frame=readFrame();
      if(sampleRate===noiseRate) this.render(L,R,0,L.length,frame);
      else this.convert(L,R,frame);
      return true;
    }

    convert(L,R,frame) {
      // Integer phase accumulation prevents clock drift. Reuse the previous 64
      // source samples so no future audio is requested across live edits.
      const left=this.historyL, right=this.historyR, {phases,taps}=noiseKernel;
      let units=this.phaseUnits;
      let origin=Math.round((frame*noiseRate-units)/sampleRate);
      for(let base=0;base<L.length;base+=128){
        const size=Math.min(128,L.length-base);
        const n=Math.floor((units+size*noiseRate)/sampleRate);
        this.render(left,right,64,n,origin);
        origin+=n;
        let index=0;
        for(let i=base;i<base+size;i++){
          if(units===0 && sampleRate>noiseRate){
            L[i]=left[index+31]; R[i]=right[index+31];
          }else{
            const offset=Math.floor(units*phases/sampleRate)*64;
            let l=0,r=0;
            for(let k=0;k<64;k++){
              const w=taps[offset+k];
              l+=left[index+k]*w;
              r+=right[index+k]*w;
            }
            L[i]=l; R[i]=r;
          }
          units+=noiseRate;
          while(units>=sampleRate){units-=sampleRate;index++;}
        }
        left.copyWithin(0,n,n+64);
        right.copyWithin(0,n,n+64);
      }
      this.phaseUnits=units;
    }

    render(L,R,start,count,frame) {
      const p=this.p;
      for(let i=start;i<start+count;i++){
        const t=(frame+i-start)/noiseRate;
        if (this.remaining) this.smooth(t);
        const {color,tone,body,amount,reverb,distance,space:motionDepth}=p;
        const {fast,mid,slow,lowW,midW,highW,airW}=this;
        this.orbitBlend += (this.orbitTarget - this.orbitBlend) / (noiseRate * 0.04);
        this.motionAt(t);
        const wl=this.random()*2-1,wr=this.random()*2-1;
        this.fastL+=fast*(wl-this.fastL);
        this.fastR+=fast*(wr-this.fastR);
        this.midL+=mid*(wl-this.midL);
        this.midR+=mid*(wr-this.midR);
        this.slowL+=slow*(wl-this.slowL);
        this.slowR+=slow*(wr-this.slowR);
        const movingTone=Math.max(0,Math.min(1,tone+(this.motionTimbre-.5)*2*this.p.timbreMotion*.30)), movingColor=Math.max(0,Math.min(1,color+(this.motionTimbre-.5)*2*this.p.timbreMotion*.24)), open=.65+movingTone*.55, breath=.78+.1175*Math.sin(2*Math.PI*.075*t-.5)+.065*Math.sin(2*Math.PI*.029*t+1.1);
        let l=this.slowL*lowW+(this.midL-this.slowL)*midW+(this.fastL-this.midL)*(.16+movingTone*.34)+(wl-this.fastL)*highW*(.72+movingColor*.56)*open+(wl-this.fastL)*airW;
        let r=this.slowR*lowW+(this.midR-this.slowR)*midW+(this.fastR-this.midR)*(.16+movingTone*.34)+(wr-this.fastR)*highW*(.72+movingColor*.56)*open+(wr-this.fastR)*airW;
        l=Math.tanh(l*breath*(.78+body*.18))*amount*this.motionVolume;
        r=Math.tanh(r*breath*(.78+body*.18))*amount*this.motionVolume;
        this.artifact(t);
        l+=this.artifactL;
        r+=this.artifactR;
        // Crossfade stationary reads. During rapid edits only queue the newest pair.
        const di=this.delayIndex, len=this.delayL.length;
        if (!this.tapRemaining && (this.taps[0]!==this.requested[0] || this.taps[1]!==this.requested[1])) {
          this.next=this.requested;
          this.tapRemaining=this.tapFrames;
        }
        const d1=(di-this.taps[0]+len)%len, d2=(di-this.taps[1]+len)%len;
        const {w1,w2,warmth,feedback}=this;
        let dl=this.delayR[d1]*w1+this.delayR[d2]*w2;
        let dr=this.delayL[d1]*w1+this.delayL[d2]*w2;
        if (this.tapRemaining) {
          const a=(di-this.next[0]+len)%len, b=(di-this.next[1]+len)%len;
          const mix=1-this.tapRemaining/this.tapFrames;
          dl+=(this.delayR[a]*w1+this.delayR[b]*w2-dl)*mix;
          dr+=(this.delayL[a]*w1+this.delayL[b]*w2-dr)*mix;
          if (!--this.tapRemaining) this.taps=this.next;
        }
        // Keep the original zero-position ambience. Reach full filtering at C's 70%.
        this.warmL+=this.echoAlpha*(dl-this.warmL);
        this.warmR+=this.echoAlpha*(dr-this.warmR);

        dl=warmth===1 ? this.warmL : dl+warmth*(this.warmL-dl);
        dr=warmth===1 ? this.warmR : dr+warmth*(this.warmR-dr);
        // Keep the first echoes strong but cap recirculation at the top of the range.
        // With the original .08 memory return, total feedback stays at or below .86.

        this.delayL[di]=(l+dl*feedback)+this.delayL[di]*reverb*.08;
        this.delayR[di]=(r+dr*feedback)+this.delayR[di]*reverb*.08;
        this.delayIndex=(di+1)%this.delayL.length;
        l+=dl;
        r+=dr;
        // Keep room history live through edits. Never route the room back into Delay.
        this.diffuse(l,r);
        l+=this.wetL*.21*reverb;
        r+=this.wetR*.21*reverb;
        const direct=1-distance*.42;
        l*=direct;r*=direct;
        const pan=Math.max(-.97,Math.min(.97,this.motionStereo*this.p.stereoMotion*.72+Math.sin(2*Math.PI*p.r8*t+this.phase[8])*motionDepth*.5*this.orbitBlend));
        const pl=Math.sqrt((1-pan)*.5)*Math.SQRT2,pr=Math.sqrt((1+pan)*.5)*Math.SQRT2;
        const m=(l+r)*.5,s=(l-r)*.5*this.sideGain;
        L[i]=Math.tanh((m+s)*pl);
        R[i]=Math.tanh((m-s)*pr);
      }
    }
  }
  registerProcessor("interphace-live-noise", LiveNoiseProcessor);

  function droneWave(phase,band,p,timbre) { return Math.sin(phase) + p.h2 * band[2] * timbre * Math.sin(2 * phase) + p.h3 * band[3] * timbre * Math.sin(3 * phase) + p.h4 * band[4] * (0.88 * timbre + 0.12) * Math.sin(4 * phase) + p.h5 * band[5] * Math.sin(5 * phase) + p.h7 * band[7] * Math.sin(7 * phase); }

  class LiveDroneProcessor extends AudioWorkletProcessor {
    constructor(options) {
      super();
      this.s = options.processorOptions?.state || {};
      this.phL = new Float64Array(5); this.phR = new Float64Array(5);
      this.dL = new Float32Array(sampleRate * 4); this.dR = new Float32Array(sampleRate * 4);
      this.hist = new Float32Array(160); this.di = this.hi = 0; this.seed = 42;
      this.lpL = this.lpR = this.satL = this.satR = 0; this.active = true; this.orbitBlend = this.s.linked ? 0 : 1; this.orbitTarget = this.orbitBlend; this.refresh();
      this.base=this.freq;
      this.fadeFrames=Math.round(.72*sampleRate);
      this.changing=null;
      this.motionOffset = this.spaceOffset = this.remaining = 0;
      this.tap = this.nextTap = this.requestedTap = this.delaySamples(this.p.delay);
      this.tapFrames = Math.round(sampleRate * .030);
      this.tapRemaining = 0;
      this.port.onmessage = ({data}) => {
        if (data?.type === "shutdown") this.active = false;
        else if (data?.type === "orbit") this.orbitTarget = data.linked ? 0 : 1;
        else if (data?.type === "harmony") this.pendingChord=data.notes;
        else if (data?.type === "controls") {
          this.s.values = data.values;
          this.target = this.controls();
          this.fields = Object.keys(this.target).filter(k => this.p[k] !== this.target[k]);
          this.remaining = Math.round(sampleRate * .045);
          this.requestedTap = this.delaySamples(this.target.delay);
        }
      };
    }
    delaySamples(delay) {
      return Math.floor((.19 * (.82 + delay * .36)) * sampleRate);
    }
    smooth(time) {
      const p = this.p, previousSpeed = p.motionSpeed, previousSpace = p.space;
      for (let k = 0; k < this.fields.length; k++) {
        const key = this.fields[k];
        p[key] += (this.target[key] - p[key]) / this.remaining;
      }
      this.remaining--;
      // Keep each LFO at its current phase as its rate changes, even late in a session.
      this.motionOffset += (previousSpeed - p.motionSpeed) * 1.35 * time;
      this.spaceOffset += (previousSpace - p.space) * .045 * time;
    }
    v(id, fallback = 0) { return Math.max(0, Math.min(100, Number(this.s.values?.[id] ?? fallback) || 0)) / 100; }
    rnd() { this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0; return this.seed / 4294967296 * 2 - 1; }
    macro(x, key) { if (x <= .7) return x / .7; return 1 + Math.pow((x - .7) / .3, 1.45) * ({ v: .34, p: .55, t: .65, s: .8, m: 2.2 }[key] || .5); }
    dip(t, center, down, hold, up) { const start = center - down - hold * .5, downEnd = center - hold * .5, upStart = center + hold * .5, end = upStart + up; if (t <= start || t >= end) return 0; const smooth = x => x * x * (3 - 2 * x); return t < downEnd ? smooth((t - start) / down) : t <= upStart ? 1 : 1 - smooth((t - upStart) / up); }
    refresh() {
      this.freq = droneFrequencies(this.s, sampleRate);
      this.bands=this.bandLimits(this.freq);
      this.p = this.controls();
    }
    bandLimits(freq) {
      return Array.from(freq, hz => [0,1,2,3,4,5,6,7].map(order => {
        const ratio = hz * order / sampleRate;
        if (ratio <= .40) return 1;
        if (ratio >= .48) return 0;
        return .5 + .5 * Math.cos(Math.PI * (ratio - .40) / .08);
      }));
    }
    startChord() {
      const freq=followDroneChord(this.base,this.freq,this.pendingChord,sampleRate);
      this.pendingChord=null;
      if(freq.every((f,j)=>f===this.freq[j]))return;
      this.changing={freq,bands:this.bandLimits(freq),left:this.phL.slice(),right:this.phR.slice(),age:0};
    }
    controls() {
      const n = this.freq.length;
      const h = this.v("app6_b2_p1_c1", 22), brightness = this.v("app6_b2_p1_c2", 42), resonance = this.v("app6_b2_p1_c3", 8), air = this.v("app6_b2_p1_c4", 28), saturation = this.v("app6_b2_p1_c5", 18);
      const voiceMotion = this.macro(this.v("app6_b3_p1_c1", 48), "v"), pitchDrift = this.macro(this.v("app6_b3_p1_c2", 18), "p"), timbreMotion = this.macro(this.v("app6_b3_p1_c3", 10), "t"), stereoMotion = this.macro(this.v("app6_b3_p1_c4", 32), "s"), motionSpeed = this.macro(this.v("app6_b3_p1_c5", 28), "m");
      const width = this.v("app6_b4_p1_c1", 58), delay = this.v("app6_b4_p1_c2", 42), reverb = this.v("app6_b4_p1_c3", 24), space = this.v("app6_b4_p1_c4", 18), distance = this.v("app6_b4_p1_c5", 20);
      // Source adds the fourth harmonic, as in the Build 178 offline voice.
      const h4 = Math.min(0.10, this.v("app6_b1_p1_c1") * Math.pow(h, 1.25) * (0.04 + 0.08 * brightness));
      return { n, h4, h2: Math.min(.34, .075 * Math.pow(h / .22, .82) * (brightness >= .42 ? 1 + (brightness - .42) / .58 * 1.15 : 1 + (brightness - .42) / .42 * .72)), h3: Math.min(.16, .022 * Math.pow(h / .22, 1.05)), h5: Math.min(.11, resonance * (.01 + .1 * brightness)), h7: Math.min(.065, Math.pow(resonance, 1.35) * (.012 + .055 * h)), alpha: 1 - Math.exp(-2 * Math.PI * (700 * Math.pow(26, brightness)) / sampleRate), air, saturation, voiceMotion, pitchDrift, timbreMotion, stereoMotion, motionSpeed, width, delay, reverb, space, distance };
    }
    process(_, outputs) {
      if (!this.active) return false;
      const left = outputs[0][0], right = outputs[0][1]; if (!left || !right) return true;
      const frame = readFrame();
      if(this.pendingChord && !this.changing)this.startChord();
      const p = this.p, weights = [.32,.25,.20,.13,.08];
      for (let i = 0; i < left.length; i++) {
        this.orbitBlend += (this.orbitTarget - this.orbitBlend) / (sampleRate * 0.04);
        const time = (frame + i) / sampleRate, dip = this.dip(time, 34, 8, 3, 8); let l = 0, r = 0;
        if (this.remaining) this.smooth(time);
        const speed = .42 + p.motionSpeed * 1.35, drift = .0001 + p.pitchDrift * .00315;
        for (let j = 0; j < p.n; j++) {
          const f = this.freq[j], movement = Math.max(.015, 1 - (.05 + p.voiceMotion * .38) * (.5 + .5 * Math.sin(2 * Math.PI * (.012 + j * .0037) * speed * time + 2 * Math.PI * (.012 + j * .0037) * this.motionOffset + j)) * .7 - dip * .25);
          const dl = 2 * Math.PI * f * (1 + drift * Math.sin(2 * Math.PI * (.021 + j * .0042) * speed * time + 2 * Math.PI * (.021 + j * .0042) * this.motionOffset + j)) / sampleRate; const dright = 2 * Math.PI * f * (1 + drift * Math.sin(2 * Math.PI * (.018 + j * .0048) * speed * time + 2 * Math.PI * (.018 + j * .0048) * this.motionOffset + j + 1.2)) / sampleRate;
          this.phL[j]+=dl;this.phR[j]+=dright;
          const timbre = 1 - Math.min(.96, p.timbreMotion * (.26 + .46 * (.5 + .5 * Math.sin(2 * Math.PI * (.01 + j * .0028) * speed * time + 2 * Math.PI * (.01 + j * .0028) * this.motionOffset + j)) + .48 * dip));
          const band = this.bands[j];
          const pan = Math.max(-.96, Math.min(.96, p.stereoMotion * .8 * Math.sin(2 * Math.PI * (.01 + j * .0024) * speed * time + 2 * Math.PI * (.01 + j * .0024) * this.motionOffset + j)));
          let sl=droneWave(this.phL[j],band,p,timbre), sr=droneWave(this.phR[j],band,p,timbre);
          const change=this.changing;
          if (change && change.freq[j]!==f) {
            const ratio=change.freq[j]/f, x=change.age/this.fadeFrames;
            const blend=x*x*(3-2*x);
            change.left[j]+=dl*ratio;change.right[j]+=dright*ratio;
            sl+=blend*(droneWave(change.left[j],change.bands[j],p,timbre)-sl);
            sr+=blend*(droneWave(change.right[j],change.bands[j],p,timbre)-sr);
          }
          l += weights[j] * movement * sl * Math.sqrt((1 - pan) * .5) * Math.SQRT2; r += weights[j] * movement * sr * Math.sqrt((1 + pan) * .5) * Math.SQRT2;
        }
        if (this.changing && ++this.changing.age>=this.fadeFrames) {
          const change=this.changing;
          for(let j=0;j<p.n;j++)if(change.freq[j]!==this.freq[j]){
            this.phL[j]=change.left[j];this.phR[j]=change.right[j];
          }
          this.freq=change.freq;this.bands=change.bands;this.changing=null;
        }
        this.lpL += p.alpha * (l - this.lpL); this.lpR += p.alpha * (r - this.lpR);
        const noise = this.rnd(), slot = this.hi++ % 160, average = this.hist[slot], high = noise - average; this.hist[slot] = noise; this.lpL += high * (.0005 + Math.pow(p.air, 1.15) * .026); this.lpR += high * (.0005 + Math.pow(p.air, 1.15) * .026);
        // Blend fixed taps in the existing buffer. Moving a single read head bends pitch.
        if (!this.tapRemaining && this.tap !== this.requestedTap) {
          this.nextTap = this.requestedTap;
          this.tapRemaining = this.tapFrames;
        }
        const read = (this.di - this.tap + this.dL.length) % this.dL.length;
        let dl = this.dL[read], dr = this.dR[read];
        if (this.tapRemaining) {
          const next = (this.di - this.nextTap + this.dL.length) % this.dL.length;
          const mix = 1 - (--this.tapRemaining / this.tapFrames);
          dl += (this.dL[next] - dl) * mix;
          dr += (this.dR[next] - dr) * mix;
          if (!this.tapRemaining) this.tap = this.nextTap;
        }
        this.dL[this.di] = this.lpL + dr * (.04 + p.reverb * .12); this.dR[this.di] = this.lpR + dl * (.04 + p.reverb * .12); this.di = (this.di + 1) % this.dL.length;
        const mid = (this.lpL + this.lpR) * .5, side = (this.lpL - this.lpR) * .5 * (.04 + Math.pow(p.width, 1.15) * 2.05), angle = 2 * Math.PI * (.01 + .045 * p.space) * time + 2 * Math.PI * this.spaceOffset, pan = Math.sin(angle) * p.space * .6 * this.orbitBlend, outL = (mid + side + dr * p.delay * .16) * (1 - p.distance * .42), outR = (mid - side + dl * p.delay * .16) * (1 - p.distance * .42);
        this.satL += .035 * (outL - this.satL); this.satR += .035 * (outR - this.satR); const drive = .64 + p.saturation + p.saturation * p.saturation * 1.1;
        left[i] = Math.tanh((outL + this.satL * Math.pow(p.saturation, 1.4) * .08) * drive) * Math.sqrt((1 - pan) * .5) * Math.SQRT2 * .8; right[i] = Math.tanh((outR + this.satR * Math.pow(p.saturation, 1.4) * .08) * drive) * Math.sqrt((1 + pan) * .5) * Math.SQRT2 * .8;
      }
      return true;
    }
  }
  registerProcessor("interphace-live-drone", LiveDroneProcessor);
}


// When loaded by audioWorklet.addModule, register in the audio thread.
if (typeof registerProcessor === "function") {
  registerBedProcessors(AudioWorkletProcessor, registerProcessor, sampleRate, () => currentFrame);
}
