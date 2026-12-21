// A moving read head changes pitch by changing the age of the input
// sample. Replace it before it catches the writer or runs out of history.
class DetuneHead {
  constructor(pair,c) {
    this.age=pair[c]*sampleRate/1000;
    this.bias=1-2**(pair[2+c]/1200);
    this.level=pair[7] ?? 1;
    this.speed=2*Math.PI*(pair[5+c] || 0)/sampleRate;
    this.phase=0;
    this.wander=(pair[4] || 0)*Math.LN2/1200*(c ? .87 : 1);
    this.double=pair.length>8;
    if(this.double) this.wander=pair[c ? 8 : 4]*Math.LN2/1200;
    this.secondary=c ? .43 : .37;
    this.fade=0;
    this.fadeStep=1/(sampleRate*.012);
  }
  // Match recent waveform history before handing off. A bounded coarse
  // search followed by a sample-accurate refinement avoids a hard splice.
  match(b,mask,pos,sign) {
    const start=pos-Math.round(this.age);
    let best=Infinity, shift=0;
    const stride=Math.max(1,Math.round(sampleRate/8000));
    for(let pass=0;pass<2;pass++){
      const low=pass ? shift-stride : Math.round(.014*sampleRate);
      const high=pass ? shift+stride : Math.round(.036*sampleRate);
      for(let n=low;n<=high;n+=pass ? 1 : stride){
        let error=0;
        for(let j=0;j<32;j++){
          const i=start-j*stride-(j%3);
          const d=b[i&mask]-b[(i-sign*n)&mask];
          error+=d*d;
          if(error>=best) break;
        }
        if(error<best){best=error;shift=n;}
      }
    }
    this.offset=sign*shift;
    this.fade=this.fadeStep;
  }
  read(b,mask,pos) {
    const i=Math.floor(pos);
    return b[i&mask]+(pos-i)*(b[(i+1)&mask]-b[i&mask]);
  }
  tick(b,mask,pos) {
    if(!this.fade && (this.age<.002*sampleRate || this.age>.05*sampleRate))
      this.match(b,mask,pos,this.age<.002*sampleRate ? 1 : -1);
    let y=this.read(b,mask,pos-this.age);
    if(this.fade){
      const f=this.fade;
      y+=(this.read(b,mask,pos-this.age-this.offset)-y)*f*f*(3-2*f);
      this.fade+=this.fadeStep;
      if(this.fade>=1){ this.age+=this.offset; this.fade=0; }
    }
    this.age+=this.bias;
    if(this.wander){
      const t=this.phase;
      if(this.double) this.age-=(1-this.bias)*Math.expm1(this.wander*Math.sin(t));
      else this.age-=this.wander*(.85*Math.sin(t)+.15*Math.sin(t*this.secondary));
      this.phase+=this.speed;
    }
    return y*this.level;
  }
}
class DetuneProcessor extends AudioWorkletProcessor {
  constructor({processorOptions:{pairs}}) {
    super();
    const size=2**Math.ceil(Math.log2(.064*sampleRate));
    this.mask=size-1;
    this.pos=0;
    this.buffers=[new Float32Array(size),new Float32Array(size)];
    this.heads=[0,1].map(c=>pairs.map(pair=>new DetuneHead(pair,c)));
    this.port.onmessage=()=>{this.stopped=true;};
  }
  process([input],[out]) {
    if(this.stopped) return false;
    for(let c=0;c<2;c++){
      const src=input[c] || input[0], dst=out[c], b=this.buffers[c], heads=this.heads[c];
      let pos=this.pos;
      for(let i=0;i<dst.length;i++){
        b[pos]=src ? src[i] : 0;
        let y=0;
        for(let j=0;j<heads.length;j++) y+=heads[j].tick(b,this.mask,pos);
        dst[i]=y;
        pos=(pos+1)&this.mask;
      }
    }
    this.pos=(this.pos+out[0].length)&this.mask;
    return true;
  }
}
registerProcessor("interphace-detune",DetuneProcessor);
