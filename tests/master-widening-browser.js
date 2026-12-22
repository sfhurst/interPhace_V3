// Run with playback stopped. Native Web Audio test of the same Expand path.
(async()=>{
  const assert=(ok,label)=>{if(!ok)throw Error(label);};
  const rate=48000;
  const render=async(amount,hz,mono=false)=>{
    const c=new OfflineAudioContext(2,rate,rate),src=c.createBufferSource();
    src.buffer=c.createBuffer(2,rate,rate);
    const l=src.buffer.getChannelData(0),r=src.buffer.getChannelData(1);
    for(let i=0;i<rate;i++){
      const mid=.2*Math.sin(i*2*Math.PI*300/rate),side=mono?0:.12*Math.sin(i*2*Math.PI*hz/rate);
      l[i]=mid+side;r[i]=mid-side;
    }
    await prepareWidth(c);
    const widening=createMasterWidening(c,src);
    widening.sync(amount);widening.output.connect(c.destination);src.start();
    return c.startRendering();
  };
  const rmsSide=buffer=>{
    const l=buffer.getChannelData(0),r=buffer.getChannelData(1);
    let sum=0;for(let i=rate/2;i<rate;i++)sum+=((l[i]-r[i])/2)**2;
    return Math.sqrt(sum/(rate/2));
  };
  for(const hz of [45,3000]){
    const dry=await render(0,hz),wide=await render(100,hz);
    const dl=dry.getChannelData(0),dr=dry.getChannelData(1);
    const wl=wide.getChannelData(0),wr=wide.getChannelData(1);
    assert(dl.every((v,i)=>Math.abs(v+dr[i]-wl[i]-wr[i])<1e-6),"mono sum");
    const gain=rmsSide(wide)/rmsSide(dry);
    assert(hz===45?gain>.9&&gain<1.1:gain>1.95&&gain<2.05,"frequency-aware widening");
  }
  const mono=await render(100,3000,true);
  assert(mono.getChannelData(0).every((v,i)=>v===mono.getChannelData(1)[i]),"mono stays mono");
  return "Native master widening checks passed.";
})();
