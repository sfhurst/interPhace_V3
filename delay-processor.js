// One stereo history per active rack. The audio thread never allocates a
// new ring for an edit. Time jumps use complementary reads of that history.
class EchoLine {
  constructor(c){
    this.buf=new Float32Array(Math.ceil(sampleRate*12.01));
    this.lo=this.bass=this.ret=0;
    this.ap=[.009,.017,.031,.043].map(t=>({pos:0,b:new Float32Array(Math.round(sampleRate*t*(1+c*.13)))}));
  }
  read(q){
    if(q<0)q+=this.buf.length;
    const i=Math.floor(q),v=this.buf[i];
    return v+(q-i)*(this.buf[i+1===this.buf.length?0:i+1]-v);
  }
}
class InterPhaceDelay extends AudioWorkletProcessor{
  constructor({processorOptions:p}){
    super();
    this.lines=[new EchoLine(0),new EchoLine(1)];
    this.k=this.t=this.env=this.fade=0;
    this.ms=sampleRate/1000;
    this.smooth=1-Math.exp(-1/(sampleRate*.009));
    this.attack=1-Math.pow(.992,48000/sampleRate);
    this.release=1-Math.pow(.99986,48000/sampleRate);
    this.hp=1-Math.pow(.986,48000/sampleRate);
    this.select(p);
    this.now={...this.target};
    this.time=this.next=this.wanted;
    this.port.onmessage=({data})=>{if(data)this.select(data);else this.stopped=true;};
  }
  select(p){
    this.wanted=[p.left*this.ms,p.right*this.ms];
    this.target={fb:Math.min(.86,Math.max(0,p.feedback)),cross:p.cross,alt:+p.alternate,
      lp:1-Math.exp(-2*Math.PI*p.hz/sampleRate),ap:p.diff,mag:p.mod*this.ms,
      drive:p.drive,trim:Math.min(1.3,1+.3*Math.max(0,(p.drive-.6)/.4)),duck:p.duck};
  }
  process([x],[y]){
    if(this.stopped)return false;
    const s=this.now,p=this.target,h=this.smooth,A=this.lines[0],B=this.lines[1];
    if(!this.fade && (this.wanted[0]!==this.time[0]||this.wanted[1]!==this.time[1])){
      this.next=this.wanted;
      this.fade=1;
    }
    const left=x[0],right=x[1]||left;
    for(let j=0;j<y[0].length;j++){
      const l=left?left[j]:0,r=right?right[j]:0,k=this.k;
      s.fb+=(p.fb-s.fb)*h;s.cross+=(p.cross-s.cross)*h;s.alt+=(p.alt-s.alt)*h;
      s.lp+=(p.lp-s.lp)*h;s.ap+=(p.ap-s.ap)*h;s.mag+=(p.mag-s.mag)*h;
      s.drive+=(p.drive-s.drive)*h;s.trim+=(p.trim-s.trim)*h;s.duck+=(p.duck-s.duck)*h;
      const level=Math.max(Math.abs(l),Math.abs(r));
      this.env+=(level-this.env)*(level>this.env?this.attack:this.release);
      const gain=(1-s.duck*Math.min(1,this.env*3.6))*s.trim;
      const f=this.fade*this.fade*(3-2*this.fade);
      for(let c=0;c<2;c++){
        const line=this.lines[c],t=this.t;
        const pos=k-(s.mag>.00001?s.mag*(.83*Math.sin(t*.00005+c)+.17*Math.sin(t*.00057+c*2)):0);
        let v=line.read(pos-this.time[c]);
        if(this.fade)v=f*v+(1-f)*line.read(pos-this.next[c]);
        line.bass+=this.hp*(v-line.bass);
        line.lo+=s.lp*(v-line.bass-line.lo);
        v=s.drive>.00001?Math.tanh(s.drive*line.lo)/s.drive:line.lo;
        // Keep the diffuser primed. Fade it out near zero to avoid a
        // discontinuous jump between bypass and four all-pass sections.
        const clean=v;
        for(let i=0;i<4;i++){
          const a=line.ap[i],z=a.b[a.pos]-s.ap*v;
          a.b[a.pos]=v+s.ap*z;
          if(++a.pos===a.b.length)a.pos=0;
          v=z;
        }
        line.ret=clean+Math.min(1,s.ap*20)*(v-clean);
        y[c][j]=line.ret*gain;
      }
      // Crossfeed is a convex mix. Ducking and trim only affect the return.
      A.buf[k]=l+.5*s.alt*(r-l)+s.fb*((1-s.cross)*A.ret+s.cross*B.ret);
      B.buf[k]=(1-s.alt)*r+s.fb*((1-s.cross)*B.ret+s.cross*A.ret);
      if(++this.k===A.buf.length)this.k=0;
      this.t+=48000/sampleRate;
      if(this.fade>0 && (this.fade-=1/(32*this.ms))<=0){this.fade=0;this.time=this.next;}
    }
    return true;
  }
}
registerProcessor("interphace-delay",InterPhaceDelay);
