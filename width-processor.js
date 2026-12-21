// Only the change in Side leaves this node. Summing it to mono is zero.
class WidthProcessor extends AudioWorkletProcessor {
  constructor({processorOptions:p}) {
    super();
    this.mode=p.mode;
    this.port.onmessage=()=>{this.stopped=true;};
    if(p.mode==="narrow") return;
    // Tight replaces low Side content with the high-passed signal.
    const k=Math.tan(Math.PI*p.hp/sampleRate), norm=1/(1+Math.SQRT2*k+k*k);
    this.a1=2*(k*k-1)*norm;
    this.a2=(1-Math.SQRT2*k+k*k)*norm;
    this.b=norm;
    this.midCoeff=-2;
    this.z1=this.z2=0;
    this.power=this.cross=this.correction=0;
    this.follow=1-Math.exp(-1/(.055*sampleRate));
    this.smooth=1-Math.exp(-1/(.012*sampleRate));
    if(p.mode==="phase"){
      const t=Math.tan(Math.PI*p.shape/sampleRate);
      this.a=(t-1)/(t+1);
      this.phaseState=0;
    }
    if(p.mode==="space"){
      this.offsets=p.shape.map(ms=>Math.round(ms*sampleRate/1000));
      const size=2**Math.ceil(Math.log2(Math.max(...this.offsets)+1));
      this.mask=size-1;
      this.history=new Float32Array(size);
      this.pos=0;
      const scale=p.gain/Math.hypot(...p.weights);
      this.weights=p.weights.map(w=>w*scale);
    }
  }
  process([input],[out]){
    if(this.stopped) return false;
    const left=input[0],right=input[1] || left,mode=this.mode;
    const fromMid=mode==="phase" || mode==="space";
    for(let i=0;i<out[0].length;i++){
      const l=left ? left[i] : 0, r=right ? right[i] : 0;
      const x=fromMid ? (l+r)*.5 : (l-r)*.5;
      let y=-x;
      if(mode!=="narrow"){
        const bx=x*this.b;
        y=bx+this.z1;
        this.z1=this.midCoeff*bx-this.a1*y+this.z2;
        this.z2=bx-this.a2*y;
        if(mode==="tight") y-=x;
        if(mode==="phase"){
          const v=this.a*y+this.phaseState;
          this.phaseState=y-this.a*v;
          y=v;
        }
        if(mode==="space"){
          this.history[this.pos]=y;
          y=0;
          for(let j=0;j<this.offsets.length;j++){
            y+=this.weights[j]*this.history[(this.pos-this.offsets[j])&this.mask];
          }
          this.pos=(this.pos+1)&this.mask;
        }
      }
      if(fromMid){
        // A steady partial can line up with its reflections, steering it
        // to one side. Remove only the excess correlated part of the new
        // Side signal. Never change the incoming stereo balance or Mid.
        this.power+=this.follow*(x*x-this.power);
        this.cross+=this.follow*(x*y-this.cross);
        const projection=this.cross/(this.power+1e-9);
        const target=projection-Math.max(-.135,Math.min(.135,projection));
        this.correction+=this.smooth*(target-this.correction);
        y-=this.correction*x;
      }
      out[0][i]=y;
      out[1][i]=-y;
    }
    return true;
  }
}
registerProcessor("interphace-width",WidthProcessor);
