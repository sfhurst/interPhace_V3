// Oscillator rotation avoids per-sample trigonometry. The extra modulation
// on string voices runs at 5.8 Hz with independent stereo phase.
class ChorusOscillator {
  constructor(hz,turns) {
    const step=2*Math.PI*hz/sampleRate;
    this.cos=Math.cos(step);
    this.sin=Math.sin(step);
    this.x=Math.cos(turns*2*Math.PI);
    this.y=Math.sin(turns*2*Math.PI);
  }
  next() {
    const y=this.y;
    this.y=y*this.cos+this.x*this.sin;
    this.x=this.x*this.cos-y*this.sin;
    return y;
  }
}
class ChorusTap {
  constructor([base,depth,rate,phase,width,fast=0],ch) {
    this.base=base*sampleRate/1000;
    this.depth=depth*sampleRate/1000;
    this.sweep=new ChorusOscillator(rate,phase+ch*width);
    this.fast=fast*sampleRate/1000;
    this.vibrato=fast ? new ChorusOscillator(5.8,phase*2+ch*.23) : null;
  }
  read(b,pos,mask) {
    let cursor=pos-this.base-this.depth*this.sweep.next();
    if(this.vibrato) cursor-=this.fast*this.vibrato.next();
    const j=Math.floor(cursor), v=b[j&mask];
    return v+(cursor-j)*(b[(j+1)&mask]-v);
  }
}
class ChorusProcessor extends AudioWorkletProcessor {
  constructor({processorOptions:{taps,side}}) {
    super();
    const maxMs=Math.max(...taps.map(t=>t[0]+t[1]+(t[5] || 0)));
    const size=2**Math.ceil(Math.log2(maxMs*sampleRate/1000+2));
    this.mask=size-1;
    this.pos=0;
    this.buffers=[new Float32Array(size),new Float32Array(size)];
    this.voices=[0,1].map(c=>taps.map(t=>new ChorusTap(t,c)));
    this.gain=1/Math.sqrt(taps.length);
    this.side=side;
    this.port.onmessage=()=>{this.stopped=true;};
  }
  process([input],[out]) {
    if(this.stopped) return false;
    for(let c=0;c<2;c++){
      const src=input[c] || input[0], dst=out[c], b=this.buffers[c], taps=this.voices[c];
      let pos=this.pos;
      for(let i=0;i<dst.length;i++){
        b[pos]=src ? src[i] : 0;
        let v=0;
        for(let j=0;j<taps.length;j++) v+=taps[j].read(b,pos,this.mask);
        dst[i]=v*this.gain;
        pos=(pos+1)&this.mask;
      }
    }
    if(this.side){
      for(let i=0;i<out[0].length;i++){
        const side=(out[0][i]-out[1][i])*Math.SQRT1_2;
        out[0][i]=side;
        out[1][i]=-side;
      }
    }
    this.pos=(this.pos+out[0].length)&this.mask;
    return true;
  }
}
registerProcessor("interphace-chorus",ChorusProcessor);
