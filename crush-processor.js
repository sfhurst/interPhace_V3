// Both channels share one fractional sampling clock. No block buffering.
class CrushFilter {
  constructor([b,a1,a2]) {
    this.b=b; this.a1=a1; this.a2=a2;
    this.z1=0; this.z2=0;
  }
  tick(x) {
    const bx=this.b*x, y=bx+this.z1;
    this.z1=2*bx-this.a1*y+this.z2;
    this.z2=bx-this.a2*y;
    return y;
  }
}
class CrushProcessor extends AudioWorkletProcessor {
  constructor({processorOptions:p}) {
    super();
    this.p=p;
    this.scale=2**(p.bits-1);
    this.log=Math.log1p(p.mu);
    this.next=0;
    this.channels=[0,1].map(()=>({pre:p.pre && new CrushFilter(p.pre),
      post:p.post && new CrushFilter(p.post), last:0, held:0}));
    this.port.onmessage=()=>{this.stopped=true;};
  }
  quantize(x) {
    if (!this.p.bits) return x;
    const mu=this.p.mu, s=this.scale;
    if (mu) x=Math.sign(x)*Math.log1p(mu*Math.abs(x))/this.log;
    const q=Math.max(-s,Math.min(s-1,Math.round(x*s)))/s;
    return mu ? Math.sign(q)*Math.expm1(Math.abs(q)*this.log)/mu : q;
  }
  process([input],[out]) {
    if (this.stopped) return false;
    const {period,drive,trim}=this.p;
    for (let i=0;i<out[0].length;i++) {
      const sample=this.next<=0;
      const fraction=-this.next;
      for (let c=0;c<2;c++) {
        const ch=this.channels[c], src=input[c] || input[0];
        let x=src ? src[i] : 0;
        if (drive) x=ch.pre.tick(Math.tanh(x*drive)/drive);
        let y=ch.held;
        if (sample) {
          ch.held=this.quantize(x+(ch.last-x)*fraction);
          // Integrate the held waveform over this frame for sampler modes.
          // The diagnostic modes retain their raw staircase.
          if (!drive || period===1) y=ch.held;
          else y+=(ch.held-y)*fraction;
        }
        ch.last=x;
        out[c][i]=trim*(ch.post ? ch.post.tick(y) : y);
      }
      if (sample) this.next+=period;
      this.next--;
    }
    return true;
  }
}
registerProcessor("interphace-crush", CrushProcessor);
