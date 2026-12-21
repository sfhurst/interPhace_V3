// The response uses disconnected filters. Only the spectrum reads live audio.
const eqView=(()=>{
  let view,source,tap,analyser,data,frame,last=0,model,observer;
  function detach(){
    if(tap)tap.disconnect(analyser);
    tap=analyser=data=undefined;
    cancelAnimationFrame(frame);
  }
  function attach(){
    detach();
    if(!view||!source)return;
    tap=source;
    analyser=tap.context.createAnalyser();
    analyser.fftSize=8192;
    analyser.smoothingTimeConstant=.7;
    data=new Float32Array(analyser.frequencyBinCount);
    tap.connect(analyser);
    frame=requestAnimationFrame(tick);
  }
  function tick(t){
    if(!analyser)return;
    if(t-last>=40){last=t;paint();}
    frame=requestAnimationFrame(tick);
  }
  function refresh(){
    if(!view)return;
    const {canvas,band}=view;
    const bounds=canvas.getBoundingClientRect(), w=bounds.width,h=bounds.height;
    if(w<40||h<40)return;
    const scale=window.devicePixelRatio||1;
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
    const rate=source?.context.sampleRate||48000;
    if(model?.sampleRate!==rate)model=new OfflineAudioContext(1,1,rate);
    const pad=parseFloat(getComputedStyle(canvas).getPropertyValue("--envelope-inline-inset"));
    const width=w-2*pad, mid=(h-16)/2, count=Math.ceil(width)+1;
    const hz=Float32Array.from({length:count},(_,i)=>20*1000**(i/(count-1)));
    const x=f=>pad+width*Math.log10(f/20)/3;
    const all=new Float32Array(count), selected=new Float32Array(count);
    const mag=new Float32Array(count), phase=new Float32Array(count);
    const specs=synthEq.settings();
    for(const s of specs){
      if(!s.active)continue;
      const filter=model.createBiquadFilter();
      filter.type=s.type;filter.Q.value=s.q;filter.gain.value=s.gain;
      filter.frequency.value=Math.min(rate*.49,s.freq);
      filter.getFrequencyResponse(hz,mag,phase);
      for(let j=0;j<count;j++){
        const db=20*Math.log10(Math.max(1e-7,mag[j]));
        all[j]+=db;
        if(s.band===band)selected[j]+=db;
      }
    }
    const limit=Math.max(15,Math.ceil(Math.max(...all)/6)*6);
    const y=db=>mid-Math.max(-limit,Math.min(limit,db))*(mid-6)/limit;
    const layer=document.getElementById("ui-response-cache");
    layer.width=canvas.width;layer.height=canvas.height;
    const g=layer.getContext("2d");
    g.scale(scale,scale);
    const color=getComputedStyle(canvas).color;
    g.fillStyle=g.strokeStyle=color;
    g.font="10px sans-serif";
    g.lineWidth=1;
    for(const f of [20,50,100,200,500,1000,2000,5000,10000,20000]){
      if(width<460&&[50,200,2000,5000,10000].includes(f))continue;
      g.globalAlpha=.13;g.fillRect(x(f),6,1,2*mid-12);
      g.globalAlpha=.65;g.textAlign=f===20?"left":f===20000?"right":"center";
      g.fillText(f>=1000?f/1000+"k":f,x(f),h-3);
    }
    g.globalAlpha=.42;g.setLineDash([4,5]);g.beginPath();g.moveTo(pad,mid);g.lineTo(w-pad,mid);g.stroke();g.setLineDash([]);
    g.textAlign="left";
    for(const db of [-12,0,12])g.fillText((db>0?"+":"")+db+" dB",pad+4,y(db)-3);
    function line(values,alpha,size){
      g.globalAlpha=alpha;g.lineWidth=size;g.beginPath();
      for(let i=0;i<count;i++)g.lineTo(pad+i*width/(count-1),y(values[i]));
      g.stroke();
    }
    line(selected,.38,1.5);line(all,1,2);
    for(const s of specs)if(s.band===band&&(band||s.active)){
      g.beginPath();g.arc(x(s.freq),y(band?s.gain:-3),4,0,Math.PI*2);g.fill();
    }
    Object.assign(view,{layer,hz,scale,pad,mid,width,color,rate});
    paint();
  }
  function paint(){
    const {canvas,layer,hz,scale,pad,mid,width,color,rate}=view;
    if(!layer)return;
    const g=canvas.getContext("2d");
    g.clearRect(0,0,canvas.width,canvas.height);
    if(analyser&&tap.context.state==="running"){
      analyser.getFloatFrequencyData(data);
      g.save();g.scale(scale,scale);g.fillStyle=color;g.globalAlpha=.18;
      const base=2*mid-6;
      g.beginPath();g.moveTo(pad,base);
      let k=0;
      for(let i=0;i<hz.length;i++){
        const end=Math.min(data.length-1,Math.round(hz[i]*analyser.fftSize/rate));
        let peak=data[end];
        while(k<=end)peak=Math.max(peak,data[k++]);
        g.lineTo(pad+width*i/(hz.length-1),base-(base-6)*Math.min(1,Math.max(0,(peak+96)/90)));
      }
      g.lineTo(pad+width,base);g.fill();g.restore();
    }
    g.drawImage(layer,0,0);
  }
  function show(band){
    observer?.disconnect();detach();view=undefined;
    const box=document.getElementById("ui-drawn-envelope");
    box.classList.toggle("eq-view",band!==undefined);
    box.setAttribute("aria-label",band===undefined?"Wave drawing control":"EQ response and live output spectrum");
    if(band===undefined)return;
    box.classList.remove("is-hidden");
    view={canvas:box.querySelector("canvas"),band};
    observer=new ResizeObserver(refresh);observer.observe(view.canvas);
    attach();refresh();
  }
  function monitor(output){
    if(output.context instanceof OfflineAudioContext)return ()=>{};
    source=output;attach();refresh();
    return ()=>{if(source===output){source=undefined;detach();paintIfVisible();}};
  }
  function paintIfVisible(){if(view)paint();}
  return {monitor,show,refresh};
})();
