// Build only the selected response, outside both playback threads. Frequencies
// describe the material. Neither the note being played nor slot order tunes it.
function transform(re,im,inverse){
  const n=re.length;
  for(let i=1,j=0;i<n;i++){
    let bit=n>>1;
    for(;j&bit;bit>>=1)j^=bit;
    j^=bit;
    if(i<j){
      let t=re[j];re[j]=re[i];re[i]=t;
      t=im[j];im[j]=im[i];im[i]=t;
    }
  }
  for(let m=2;m<=n;m*=2){
    const angle=(inverse?2:-2)*Math.PI/m,cos=Math.cos(angle),sin=Math.sin(angle);
    for(let start=0;start<n;start+=m){
      let x=1,y=0;
      for(let j=start;j<start+m/2;j++){
        const k=j+m/2,a=x*re[k]-y*im[k],b=y*re[k]+x*im[k];
        re[k]=re[j]-a;im[k]=im[j]-b;re[j]+=a;im[j]+=b;
        const nx=x*cos-y*sin;y=x*sin+y*cos;x=nx;
      }
    }
  }
  if(inverse)for(let i=0;i<n;i++){re[i]/=n;im[i]/=n;}
}

// Control narrow peaks in the frequency domain. Recheck after trimming
// because windowing can raise the maximum again.
function calibrate(samples,sr){
  const len=samples.length,n=2**Math.ceil(Math.log2(2*len));
  const re=new Float64Array(n),im=new Float64Array(n);
  re.set(samples);transform(re,im,false);
  const bins=Math.floor(3500*n/sr);
  let power=0;
  for(let i=1;i<=bins;i++)power+=re[i]**2+im[i]**2;
  const ref=Math.max(1e-12,power/bins);
  for(let i=0;i<n;i++){
    const scale=1/Math.sqrt(ref+(re[i]**2+im[i]**2)/4.41);
    re[i]*=scale;im[i]*=scale;
  }
  transform(re,im,true);
  for(let i=0;i<len;i++)samples[i]=re[i]*Math.min(1,(len-1-i)/(.01*sr));
  re.fill(0);im.fill(0);re.set(samples);transform(re,im,false);
  let max=0;
  for(let i=0;i<=n/2;i++)max=Math.max(max,re[i]**2+im[i]**2);
  return Math.min(1,1.83/Math.sqrt(max||1));
}
function makeResponse({sr,recipe,shape}){
  const {name,kind,lo,hi,modes,taps,loss,rise}=recipe;
  const [sizePct,length,bodyPct,refPct,damp]=shape;
  const size=sizePct/100,seconds=length/1000,frames=Math.round(sr*seconds);
  const body=bodyPct/50,early=refPct/50;
  const channels=[];
  let trim=1;
  for(let ch=0;ch<2;ch++){
    let seed=91+ch;
    for(const letter of name)seed=Math.imul(seed,31)+letter.charCodeAt(0);
    const noise=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2147483648-1;};
    const a=new Float32Array(frames);
    const room=kind==="space",box=kind==="speaker",material=kind==="body";
    const spread=1+(ch-.5)*.042;
    const grain=Math.sqrt(48000/sr);
    const freq=f=>1-Math.exp(-2*Math.PI*f/sr);
    const low=freq(lo/size),bright=freq(hi/Math.sqrt(size));
    let bass=0,top=0,shade=0;
    for(let i=0;i<frames;i++){
      const u=i/frames,t=i/sr;
      const onset=rise?1-Math.exp(-t/(rise*size)):1;
      const level=material?.013:box?.003:room?.053:.27;
      let v=noise()*level*grain*Math.exp(-loss*u)*onset;
      if(kind==="ghost")v*=.14+body*(1-Math.exp(-t*6))*Math.exp(-((t/seconds-.21)**2)/.115);
      if(kind==="plate")v*=.3+body*(.65+.28*Math.sin(23*t/size));
      if(kind==="spring")v*=.5;
      if(room)v*=.28+.72*body;
      a[i]=v;
    }
    // Short resonances have independent losses and small stereo offsets.
    modes.forEach((f,j)=>{
      const hz=f*(1+(ch-.5)*.003)/size,omega=2*Math.PI*hz/sr;
      const duration=seconds*(.58+.22*noise())/(1+.105*j);
      const decay=Math.exp(-6.908/(sr*duration));
      const co=decay*Math.cos(omega),si=decay*Math.sin(omega);
      let x=.011*body*48000/sr/Math.sqrt(1+j),y=0;
      for(let i=0;i<frames;i++){
        a[i]+=x;const nx=co*x-si*y;y=si*x+co*y;x=nx;
      }
    });
    if(material||box)a[0]+=box?1:name==="Glass"?.33:.64;
    taps.forEach((ms,j)=>{
      const i=Math.round(ms*.001*sr*size*spread);
      if(i<frames)a[i]+=early*(j%3===1?-1:1)*(room?.86:.39)*Math.exp(-j*.162-i/frames*1.4);
    });
    if(kind==="spring"){
      for(let j=0;j<14;j++){
        const start=Math.round((.012+j*(.068+.002*ch))*size*sr);
        const f0=(4800-85*j)/size,f1=(365+10*j)/size,k=(f0/f1-1)/(.07*size);
        for(let i=start;i<Math.min(frames,start+.27*size*sr);i++){
          const u=(i-start)/sr;
          a[i]+=body*grain*Math.cos(2*Math.PI*f0*Math.log1p(k*u)/k)*Math.exp(-u*19/size-j*.28-i/frames*2);
        }
      }
    }
    if(kind==="ghost"){
      for(let j=0;j<6;j++){
        let l=0,h=0;
        const lf=freq((410+j*112)/size),hf=freq((820+j*200)/size);
        for(let i=0;i<frames;i++){
          const u=(i/frames*3.6-.17-j*.16)/.16;
          if(Math.abs(u)>3)continue;
          l+=lf*(noise()-l);h+=hf*(l-h);
          a[i]+=(l-h)*.31*early*grain*Math.exp(-u*u);
        }
      }
    }
    // Frequency-dependent loss over the response, not a filter on dry audio.
    for(let i=0;i<frames;i++){
      top+=bright*(a[i]-top);bass+=low*(top-bass);
      const x=top-bass;
      shade+=freq(hi/(1+(damp/10)**2*i/frames))*(x-shade);
      a[i]=shade;
    }
    trim=Math.min(trim,calibrate(a,sr));
    channels.push(a);
  }
  for(const a of channels)for(let i=0;i<frames;i++)a[i]*=trim;
  return channels;
}
self.onmessage=({data})=>{
  const channels=makeResponse(data);
  self.postMessage(channels,channels.map(c=>c.buffer));
};
