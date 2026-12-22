// Run in the browser console with playback stopped. Native final-stage check.
(async()=>{
  const saved=parameterState["master.limiter"],had=Object.hasOwn(parameterState,"master.limiter");
  const rate=48000;
  const assert=(ok,m)=>{if(!ok)throw Error(m);};
  async function render(amount,bypass=false){
    const ctx=new OfflineAudioContext(2,rate,rate),src=ctx.createBufferSource();
    src.buffer=ctx.createBuffer(2,rate,rate);
    const l=src.buffer.getChannelData(0),r=src.buffer.getChannelData(1);
    for(let i=0;i<rate;i++){l[i]=1.8*Math.cos(i*2*Math.PI*110/rate);r[i]=l[i]*.3;}
    if(bypass)src.connect(ctx.destination);
    else{
      await prepareMasterCompression(ctx);
      parameterState["master.limiter"]=amount;
      createMasterLimiter(ctx,src).output.connect(ctx.destination);
    }
    src.start();return ctx.startRendering();
  }
  try{
    const dry=await render(0,true),off=await render(0);
    for(let c=0;c<2;c++)assert(dry.getChannelData(c).every((v,i)=>v===off.getChannelData(c)[i]),"zero parity");
    for(const amount of [1,50,100]){
      const limited=await render(amount),l=limited.getChannelData(0),r=limited.getChannelData(1);
      const ceiling=10**((-1-5*amount/100)/20);
      assert(l.every(v=>Math.abs(v)<=ceiling+1e-7),"sample peak protection");
      assert(Math.abs(l[0]-ceiling)<1e-7,"zero latency first sample");
      assert(l.every((v,i)=>Math.abs(r[i]-v*.3)<1e-7),"stereo link");
    }
    return "Native master limiter checks passed.";
  }finally{if(had)parameterState["master.limiter"]=saved;else delete parameterState["master.limiter"];}
})();
