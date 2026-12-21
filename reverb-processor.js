// Two bounded networks share a worklet. Size the rings for the largest
// preset at the context's rate. No buffer allocation on preset changes.
class ReverbSpace {
  constructor(){
    const ms=sampleRate/1000;
    this.ms=ms;
    this.input=[new Float32Array(Math.ceil(250*ms)),new Float32Array(Math.ceil(250*ms))];
    this.lines=[23.39,27.71,31.81,34.57,38.83,41.33,45.11,49.91].map(base=>
      ({base,buf:new Float32Array(Math.ceil(127*ms))}));
    this.ap=[0,1].map(c=>[3.67,5.89,8.31,11.73].map(base=>{
      const duration=base*ms*(1+c*.075);
      return {duration,buf:new Float32Array(Math.ceil(duration*2.5))};
    }));
    this.taps=[1,1.37,1.92,2.8,3.27,4.3].map(scale=>({scale}));
    this.v=new Float64Array(8);
    this.drive=new Float64Array(2);
  }
  reset(p){
    this.p=p;
    this.pos=0;
    const ms=this.ms;
    this.pre=Math.round(p.pre*ms);
    for(let i=0;i<2;i++){
      this.input[i].fill(0);
      for(let j=0;j<4;j++){
        const f=this.ap[i][j];
        f.pos=0;
        f.size=Math.round(f.duration*p.size);
        f.buf.fill(0,0,f.size);
      }
    }
    for(let i=0;i<8;i++){
      const l=this.lines[i];
      l.len=l.base*p.size*ms;
      l.gain=10**(-3*l.len/(sampleRate*p.rt));
      l.low=0;
      l.pos=0;
      l.buf.fill(0);
      const step=(.18+.039*i)*6.283/sampleRate;
      l.x=Math.cos(i*2.1); l.y=Math.sin(i*2.1);
      l.cos=Math.cos(step); l.sin=Math.sin(step);
    }
    for(let i=0;i<6;i++){
      const tap=this.taps[i];
      tap.left=Math.round((p.pre+tap.scale*6*p.size)*ms);
      tap.right=tap.left+Math.round(47*i*sampleRate/48000);
      tap.level=p.early*(.60-.065*i);
    }
    this.mag=ms*p.mod;
    this.alpha=1-Math.exp(-6.283*p.hi/sampleRate);
    this.decay=Math.sqrt(1-10**(-6*.036*p.size/p.rt))*.5;
  }
  tick(left,right){
    const p=this.p,v=this.v,z=this.drive,t=this.pos,len=this.input[0].length;
    this.input[0][t]=left;
    this.input[1][t]=right;
    // Four short all-pass sections diffuse each channel separately.
    for(let c=0;c<2;c++){
      let a=this.input[c][t<this.pre?t+len-this.pre:t-this.pre];
      for(let j=0;j<4;j++){
        const f=this.ap[c][j], m=f.buf[f.pos]-p.diff*a;
        f.buf[f.pos]=a+p.diff*m;
        if(++f.pos===f.size) f.pos=0;
        a=m;
      }
      z[c]=a*this.decay;
    }
    for(let j=0;j<8;j++){
      const l=this.lines[j];
      let q=l.pos-l.len-this.mag*l.y;
      if(q<0) q+=l.buf.length;
      const k=Math.floor(q),a=l.buf[k];
      const b=a+(q-k)*(l.buf[k+1===l.buf.length?0:k+1]-a);
      const x=l.x;
      l.x=x*l.cos-l.y*l.sin;
      l.y=l.y*l.cos+x*l.sin;
      l.low+=this.alpha*(b-l.low);
      v[j]=l.low;
    }
    let L=(v[0]+v[1]-v[2]-v[3]+v[4]-v[5]+v[6]-v[7])*.64;
    let R=(v[0]-v[1]+v[2]-v[3]-v[4]+v[5]+v[6]-v[7])*.64;
    for(let j=0;j<6;j++){
      const tap=this.taps[j];
      L+=tap.level*(j%3===0?-1:1)*this.input[j%2][t<tap.left?t+len-tap.left:t-tap.left];
      R+=tap.level*(j%3===2?-1:1)*this.input[1-j%2][t<tap.right?t+len-tap.right:t-tap.right];
    }
    // Normalized Hadamard feedback. Each pass loses energy according
    // to line length; the low-pass inside each loop darkens the tail.
    for(let h=1;h<8;h*=2)for(let j=0;j<8;j+=h*2)for(let k=j;k<j+h;k++){
      const a=v[k],b=v[k+h];v[k]=a+b;v[k+h]=a-b;
    }
    for(let j=0;j<8;j++){
      const l=this.lines[j];
      l.buf[l.pos]=v[j]*.35355339*l.gain+z[j%2]*(j<4?1:-1);
      if(++l.pos===l.buf.length) l.pos=0;
    }
    this.pos=t+1===len?0:t+1;
    const mid=(L+R)*.5,side=(L-R)*.5*p.width;
    this.left=mid+side;
    this.right=mid-side;
  }
}

class InterPhaceReverb extends AudioWorkletProcessor {
  constructor({processorOptions:p}){
    super();
    this.active=new ReverbSpace();
    this.previous=new ReverbSpace();
    this.active.reset(p);
    this.fade=0;
    this.port.onmessage=({data})=>{
      if (!data) this.stopped=true;
      else this.pending=data.index===this.active.p.index ? null : data;
    };
  }
  process([input],[out]){
    if(this.stopped) return false;
    if(this.pending && this.fade===0){
      const old=this.active;
      this.active=this.previous;
      this.previous=old;
      this.active.reset(this.pending);
      this.pending=null;
      this.fade=1;
      this.step=1/(.45*sampleRate);
    }
    // Coalesce a sweep. Shorten the old space from its current level,
    // then reuse it for the most recently selected preset.
    if(this.pending) this.step=Math.max(this.step,1/(.045*sampleRate));
    const l=input[0],r=input[1] || l,a=this.active,b=this.previous;
    for(let i=0;i<out[0].length;i++){
      a.tick(l?l[i]:0,r?r[i]:0);
      let L=a.left,R=a.right;
      if(this.fade>0){
        b.tick(0,0);
        const f=this.fade;
        const gain=f*f*(3-2*f);
        L+=gain*b.left; R+=gain*b.right;
        this.fade=Math.max(0,f-this.step);
      }
      out[0][i]=L;out[1][i]=R;
    }
    return true;
  }
}
registerProcessor("interphace-reverb",InterPhaceReverb);
