// Run in the browser console with playback stopped. Native worklet test.
(async()=>{
  const saved=parameterState["master.softClip"],had=Object.hasOwn(parameterState,"master.softClip");
  const rate=48000;
  const assert=(ok,m)=>{if(!ok)throw Error(m);};
  async function render(amount,bypass=false,amplitude=.9){
    const ctx=new OfflineAudioContext(2,rate,rate),src=ctx.createBufferSource();
    src.buffer=ctx.createBuffer(2,rate,rate);
    const l=src.buffer.getChannelData(0),r=src.buffer.getChannelData(1);
    for(let i=0;i<rate;i++){l[i]=amplitude*Math.sin(i*2*Math.PI*110/rate);r[i]=l[i]*.3;}
    if(bypass)src.connect(ctx.destination);
    else{
      await prepareMasterCompression(ctx);
      parameterState["master.softClip"]=amount;
      createMasterSoftClip(ctx,src).output.connect(ctx.destination);
    }
    src.start();return ctx.startRendering();
  }
  try{
    const dry=await render(0,true),off=await render(0),high=await render(100);
    for(let c=0;c<2;c++)assert(dry.getChannelData(c).every((v,i)=>v===off.getChannelData(c)[i]),"zero parity");
    const l=high.getChannelData(0),r=high.getChannelData(1);
    assert(l.every((v,i)=>Math.abs(r[i]-v*.3)<1e-7),"stereo link");
    assert(l.every(v=>Math.abs(v)<=10**(-7/20)+1e-7),"bounded peaks");
    const small=await render(100,false,.1),smallDry=await render(0,true,.1);
    assert(small.getChannelData(0).every((v,i)=>v===smallDry.getChannelData(0)[i]),"quiet signal parity");
    return "Native Soft Clip checks passed.";
  }finally{if(had)parameterState["master.softClip"]=saved;else delete parameterState["master.softClip"];}
})();
