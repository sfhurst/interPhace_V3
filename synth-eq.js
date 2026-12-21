// B3 page recipes own the frequency steps. Convert once at load time.
const synthEq = (() => {
  const pages=[1,2,3,4].map(i=>DISPLAY_RECIPES["sP-b3-p"+i]);
  const [highCut,lowCut]=pages[0].sliders;
  const bands=pages.slice(1).map(p=>p.sliders);
  const keys=pages.flatMap(p=>p.sliders.flatMap(s=>s.rangeKey?[s.key,s.rangeKey]:[s.key]));
  const hz=values=>values.map(label=>parseFloat(label)*(label.endsWith("kHz")?1000:1));
  const ranges=Object.fromEntries(Object.entries(SYNTH_EQ_FREQUENCIES).map(([id,values])=>[id,hz(values)]));
  const high=hz(highCut.displayValues),low=hz(lowCut.displayValues);
  highCut.displayValues[highCut.max]="Off";
  lowCut.displayValues[lowCut.min]="Off";
  function value(s,max=s.max,state=parameterState){
    return Math.max(s.min,Math.min(max,state[s.key]??s.value));
  }
  function enabled(){
    return value(highCut)!==highCut.max || value(lowCut)!==lowCut.min || bands.some(([,g])=>value(g)!==0);
  }
  // The FM bank stores indices relative to the original low/mid/high tables.
  // Declare those ranges explicitly so selecting a patch also resets its grid.
  const factory=DISPLAY_RECIPES["sP-b1-p1fm"].sliders.find(s=>s.key==="synth.fm.patchPreset");
  for(const entry of factory.presetEntries){
    for(const [f] of bands)if(Object.hasOwn(entry.values,f.key))entry.values[f.rangeKey]=f.rangeDefault;
  }

  const cuts=pages[0];
  lowCut.positions=low.map(f=>Math.log10(f/20)/3);
  highCut.positions=high.map(f=>Math.log10(f/20)/3);
  lowCut.slot=highCut.slot;
  lowCut.dualSteps=30;
  cuts.normalize=()=>{
    if(low[value(lowCut)]>=high[value(highCut)])parameterState[highCut.key]=Math.min(highCut.max,value(lowCut));
  };
  pages.forEach((page,index)=>page.eqBand=index);
  for(const page of pages.slice(1)){
    const [f]=page.sliders;
    const memory=(s,r)=>s.key+".memory."+r;
    page.parameterChecks={};
    for(const r of Object.keys(f.ranges)){
      for(const s of page.sliders)page.parameterChecks[memory(s,r)]=fileSliderCheck(s,s.ranges?.[r]);
    }
    page.selectRange=r=>{
      const prior=parameterState[f.rangeKey]??f.rangeDefault;
      if(prior===r)return;
      for(const s of page.sliders){
        parameterState[memory(s,prior)]=parameterState[s.key]??s.value;
        parameterState[s.key]=parameterState[memory(s,r)]??s.ranges?.[r].resetValue??s.value;
        delete parameterState[memory(s,r)];
      }
      parameterState[f.rangeKey]=r;
    };
  }
  function clearMemory(){
    for(const page of pages.slice(1))for(const key of Object.keys(page.parameterChecks))delete parameterState[key];
  }
  function settings(){
    return [
      {band:0,type:"highpass",active:value(lowCut)!==lowCut.min,freq:low[value(lowCut)],q:-3.0103,gain:0},
      {band:0,type:"lowpass",active:value(highCut)!==highCut.max,freq:high[value(highCut)],q:-3.0103,gain:0},
      ...bands.map(([f,g,q],i)=>{
        const table=ranges[parameterState[f.rangeKey]??f.rangeDefault];
        return {band:i+1,type:"peaking",active:value(g)!==0,freq:table[Math.round(value(f,table.length-1))],gain:value(g),q:value(q)};
      })
    ];
  }

  function create(ctx,input,state=parameterState){
    const readValue=(s,max)=>value(s,max,state);
    const nodes=[],edits=[];
    function node(n){nodes.push(n);return n;}
    function param(target,read){
      let previous;
      edits.push(()=>{
        const next=read();
        if(next===previous)return;
        if(previous===undefined)target.value=next;
        else target.setTargetAtTime(next,ctx.currentTime,.012);
        previous=next;
      });
    }
    function tune(filter,read){
      param(filter.frequency,()=>Math.min(ctx.sampleRate*.49,read()));
    }
    function cut(source,type,slider,table,off){
      const filter=node(ctx.createBiquadFilter());
      filter.type=type;
      // Web Audio specifies high/low-pass Q in dB. Butterworth, 12 dB/oct.
      filter.Q.value=-3.0103;
      const index=()=>Math.round(readValue(slider));
      const active=()=>index()!==off;
      // Park a bypassed filter at the adjacent setting and ramp its mix.
      tune(filter,()=>table[active()?index():off===0?1:off-1]);
      const direct=node(ctx.createGain()),wet=node(ctx.createGain()),sum=node(ctx.createGain());
      source.connect(direct).connect(sum);
      source.connect(filter).connect(wet).connect(sum);
      param(direct.gain,()=>active()?0:1);
      param(wet.gain,()=>active()?1:0);
      return sum;
    }
    let output=cut(input,"highpass",lowCut,low,lowCut.min);
    output=cut(output,"lowpass",highCut,high,highCut.max);
    for(const [f,g,q] of bands){
      const filter=node(ctx.createBiquadFilter());
      filter.type="peaking";
      tune(filter,()=>{
        const table=ranges[state[f.rangeKey]??f.rangeDefault];
        return table[Math.round(readValue(f,table.length-1))];
      });
      param(filter.gain,()=>readValue(g));
      param(filter.Q,()=>readValue(q));
      output=output.connect(filter);
    }
    function update(){for(const edit of edits)edit();}
    update();
    const release=eqView.monitor(output);
    return {output,update,dispose(){release();for(const n of nodes)n.disconnect();}};
  }
  return {keys,enabled,create,settings,clearMemory};
})();
