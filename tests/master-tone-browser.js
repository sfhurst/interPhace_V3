// Run in the browser console with playback stopped. Native Web Audio checks
// for neutral parity, mono upmix, stereo separation and actual shelf response.
(async()=>{
  const assert=(ok,label)=>{if(!ok)throw Error(label);};
  const saved=parameterState["master.tone"], had=Object.hasOwn(parameterState,"master.tone");
  const savedWarmth=parameterState["master.warmth"], hadWarmth=Object.hasOwn(parameterState,"master.warmth");
  const render=async(tone,channels,bypass=false,warmth=0,body=.12)=>{
    const rate=48000,frames=rate,ctx=new OfflineAudioContext(2,frames,rate);
    const src=ctx.createBufferSource();
    src.buffer=ctx.createBuffer(channels,frames,rate);
    for(let c=0;c<channels;c++){
      const data=src.buffer.getChannelData(c);
      for(let i=0;i<frames;i++){
        const t=i/rate;
        data[i]=body*Math.sin(2*Math.PI*(c?160:80)*t)+.08*Math.sin(2*Math.PI*(c?6500:8000)*t);
      }
    }
    parameterState["master.tone"]=tone;parameterState["master.warmth"]=warmth;
    src.connect(bypass?ctx.destination:createMasterBus(ctx).input);
    src.start();
    return ctx.startRendering();
  };
  function component(data,hz) {
    let p=0,q=0;
    for(let i=12000;i<data.length;i++){
      const phase=2*Math.PI*hz*i/48000;
      p+=data[i]*Math.cos(phase);q+=data[i]*Math.sin(phase);
    }
    return Math.hypot(p,q);
  }
  try{
    for(const channels of [1,2]){
      const direct=await render(0,channels,true),neutral=await render(0,channels);
      for(let c=0;c<2;c++){
        const a=direct.getChannelData(c),b=neutral.getChannelData(c);
        let max=0;
        for(let i=0;i<a.length;i++)max=Math.max(max,Math.abs(a[i]-b[i]));
        assert(max<1e-5,"neutral output parity "+channels+"/"+c);
      }
    }
    const bright=(await render(6,1)).getChannelData(0),dark=(await render(-6,1)).getChannelData(0);
    assert(component(bright,8000)>component(dark,8000)*1.7,"positive high shelf");
    assert(component(dark,80)>component(bright,80)*1.7,"negative low shelf");
    const dry=(await render(0,1,false,0,.4)).getChannelData(0);
    const warm=(await render(0,1,false,100,.4)).getChannelData(0);
    assert(component(warm,160)>component(dry,160)+component(dry,80)*.01,"warmth even harmonics");
    assert(component(warm,240)>component(dry,240)+component(dry,80)*.005,"warmth odd harmonics");
    assert(component(warm,80)>.6*component(dry,80),"retain fundamental");
    // A quieter source must still produce a measurable second harmonic.
    const quietDry=(await render(0,1,false,0,.05)).getChannelData(0);
    const quietWarm=(await render(0,1,false,100,.05)).getChannelData(0);
    assert(component(quietWarm,160)>component(quietDry,160)+component(quietDry,80)*.045,"warmth at quiet input");
    return "Native master Tone and Warmth checks passed.";
  }finally{
    if(had)parameterState["master.tone"]=saved;else delete parameterState["master.tone"];
    if(hadWarmth)parameterState["master.warmth"]=savedWarmth;else delete parameterState["master.warmth"];
  }
})();
