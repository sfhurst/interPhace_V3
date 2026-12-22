// Run in the browser console with playback stopped; checks native worklet
// timing and stereo linked compression. Does not edit the project.
(async()=>{
  const saved=parameterState["master.compression"],had=Object.hasOwn(parameterState,"master.compression");
  const rate=48000,frames=rate*2;
  const assert=(ok,label)=>{if(!ok)throw Error(label);};
  async function render(amount,bypass=false){
    const c=new OfflineAudioContext(2,frames,rate);
    const src=c.createBufferSource();
    src.buffer=c.createBuffer(2,frames,rate);
    for(let i=0;i<frames;i++){
      const x=.2*Math.sin(i*2*Math.PI*500/rate);
      src.buffer.getChannelData(0)[i]=x;src.buffer.getChannelData(1)[i]=x*.25;
    }
    if(bypass)src.connect(c.destination);
    else{
      await prepareMasterCompression(c);
      parameterState["master.compression"]=amount;
      createMasterCompression(c,src).output.connect(c.destination);
    }
    src.start();return c.startRendering();
  }
  const rms=data=>Math.sqrt(data.subarray(rate).reduce((s,v)=>s+v*v,0)/rate);
  try{
    const dry=await render(0,true),neutral=await render(0),strong=await render(100);
    for(let c=0;c<2;c++)assert(dry.getChannelData(c).every((v,i)=>v===neutral.getChannelData(c)[i]),"exact neutral and timing");
    const l=strong.getChannelData(0),r=strong.getChannelData(1);
    assert(l.every((v,i)=>Math.abs(r[i]-v*.25)<1e-7),"stereo link");
    const reduction=20*Math.log10(rms(l)/rms(dry.getChannelData(0)));
    assert(reduction < -6 && reduction > -12,"strong compression level");
    return "Native stereo compression passed: "+reduction.toFixed(2)+" dB steady reduction at 100%.";
  }finally{
    if(had)parameterState["master.compression"]=saved;else delete parameterState["master.compression"];
  }
})();
