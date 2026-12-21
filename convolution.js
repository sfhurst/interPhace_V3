// Body and Reflections are relative amounts. Time is in milliseconds.
// Each recipe owns its acoustic dimensions, independent of its slot.
const convolutionKey="synth.effects.convolution";
const convolutionKeys=["size","length","pre","body","reflections","damping","tone","width"].map(k=>convolutionKey+"."+k);
const convolutionPresets=[
  ["Off",0],
  ["Piano Body",22,"body",360,68,2700,[105,154,217,284,357,484,593,875,1154,1581],[.76,1.4,3.1,5.8,8.6]],
  ["Rhodes Body",24,"body",285,95,4900,[175,241,412,820,1490,1980,3120],[.6,2.8,4.5,7]],
  ["Wood Box",20,"body",120,140,2200,[224,356,548,707],[.28,.51,1.33]],
  ["Large Wood Box",26,"body",310,58,1800,[87,132,188,290,539],[1.8,3.5,7.2,11]],
  ["Metal Box",22,"body",415,180,9500,[302,619,887,1525,2434,4450],[.19,.43,.85,1.36]],
  ["Glass",18,"body",580,710,12100,[764,1033,1390,1863,2321,3452,4715,6256],[.51,1.21,4.5]],
  ["Small Speaker",24,"speaker",70,240,5300,[360,920,1840],[.12,.55,1]],
  ["Radio",28,"speaker",80,620,2520,[815,1470],[.38,1.1,2.7]],
  ["Telephone",32,"speaker",50,1150,1990,[1400,1730],[.16,.31,.49]],
  ["Bass Cabinet",26,"speaker",240,32,950,[72,112,237,488],[1.4,2.6,4.1]],
  ["Vintage Cabinet",24,"speaker",220,82,3600,[122,305,740,1610],[.72,1.6,3.9]],
  ["Drum Shell",22,"body",210,72,4900,[142,238,377,510,730],[.89,1.78,2.67,3.56]],
  ["Mallet Body",18,"body",185,173,7150,[274,560,1230,2350],[.4,.77,1.4]],
  ["Small Room",18,"space",420,95,8300,[],[3,5,8,12,19,24],7,.006],
  ["Dark Room",22,"space",600,58,2500,[],[6,13,19,32,42,56],6,.012],
  ["Bright Room",20,"space",520,115,14100,[],[4,9,13,17,26,33,38],6,.008],
  ["Concrete",28,"space",900,104,11000,[],[12,24,36,48,60,72,84,96],5,.017],
  ["Stairwell",30,"space",1600,210,6450,[],[17,34,53,78,99,123,151,196,229,290,375,465],7,.03],
  ["Tunnel",32,"space",1850,72,4900,[],[33,67,101,137,173,210,248,288,330,374,420],5,.048],
  ["Short Plate",24,"plate",700,151,13500,[],[2,5,7,11,13],6,.002],
  ["Long Plate",30,"plate",2400,105,9800,[],[6,9,15,21,30],5,.008],
  ["Spring",28,"spring",1900,220,6700,[],[8,37,69,111,137],6,.004],
  ["Air Chamber",24,"space",1500,280,14900,[],[14,21,28,32,44],5,.044],
  ["Dark Chamber",30,"space",2000,56,2700,[],[24,33,47,80,113],5,.039],
  ["Stone Chamber",32,"space",2500,86,9700,[],[17,32,46,63,87,108,140],4.9,.042],
  ["Cathedral",36,"space",4800,78,9400,[],[53,97,123,180,225,320,445,610],5.3,.125],
  ["Ghost Chamber",34,"ghost",3600,220,3300,[],[],9,.12],
  ["Abyss",40,"space",5800,36,1950,[],[120,238,410,702,970],4.5,.41]
].map(([name,wet,kind,length,lo,hi,modes,taps,loss=8,rise=0])=>({
  name,wet,kind,lo,hi,modes,taps,loss,rise,defaults:[100,length,0,50,50,kind==="space"?48:23,0,100]
}));

function clearConvolutionEdits(){
  for(const k of convolutionKeys)delete parameterState[k];
}
function convolutionSpec(ctx,index,state=parameterState){
  const recipe=convolutionPresets[index];
  const values=convolutionKeys.map((k,i)=>state[k]??recipe.defaults[i]);
  const shape=[values[0],values[1],values[3],values[4],values[5]];
  const sr=ctx.sampleRate;
  return {recipe,sr,shape,values,key:[1,sr,recipe.name,...shape].join("/")};
}

// Cache raw impulse PCM separately from note audio. One worker per context,
// one pending request, no backlog of obsolete slider positions.
const convolutionStores=new WeakMap();
function convolutionStore(ctx){
  if(convolutionStores.has(ctx))return convolutionStores.get(ctx);
  const cache=new Map(),limit=16*1024*1024;
  let bytes=0,worker,job,failed;
  function cancel(){
    if(!job)return;
    if(job.timer)clearTimeout(job.timer);
    else {worker.terminate();worker=null;}
    job.resolve(null);job=null;
  }
  function load(spec,immediate=false){
    const {key}=spec;
    if(job && job.key!==key)cancel();
    if(cache.has(key)){
      const saved=cache.get(key);
      cache.delete(key);cache.set(key,saved);
      return Promise.resolve(saved);
    }
    if(job)return job.promise;
    let resolve;
    const promise=new Promise(done=>{resolve=done;});
    const pending=job={key,promise,resolve};
    function fail(error){
      if(job!==pending)return;
      console.error("Convolution impulse unavailable",error);
      failed=key;worker?.terminate();worker=null;job=null;resolve(null);
    }
    function start(){
      pending.timer=null;
      try{
        if(!worker)worker=new Worker("./convolution-worker.js");
        worker.onerror=fail;
        worker.onmessage=({data})=>{
          if(job!==pending)return;
          try{
            const b=ctx.createBuffer(2,data[0].length,spec.sr);
            data.forEach((a,c)=>b.copyToChannel(a,c));
            cache.set(key,b);bytes+=8*b.length;
            while(bytes>limit && cache.size>1){
              const first=cache.keys().next().value;
              bytes-=8*cache.get(first).length;cache.delete(first);
            }
            failed=null;job=null;resolve(b);
          }catch(error){fail(error);}
        };
        worker.postMessage(spec);
      }catch(error){fail(error);}
    }
    if(immediate)start();else pending.timer=setTimeout(start,85);
    return promise;
  }
  const store={load,close(){cancel();worker?.terminate();worker=null;},peek:key=>cache.get(key),cancel,failed:key=>failed===key};
  convolutionStores.set(ctx,store);
  return store;
}
function prepareConvolution(ctx){
  const index=parameterState[convolutionKey+"Preset"];
  if(index && convolutionPresets[index] && parameterState[convolutionKey+"Wet"]>0)
    return convolutionStore(ctx).load(convolutionSpec(ctx,index),true);
}
function convolutionSlot(ctx,state=parameterState,impulse){
  const slot=liveEffectSlot(ctx,index=>{
    const input=ctx.createGain(),bus=ctx.createGain(),pre=ctx.createDelay(.5);
    const tone=ctx.createBiquadFilter(),split=ctx.createChannelSplitter(2),merge=ctx.createChannelMerger(2);
    const node=ctx.createGain(),matrix=[];
    input.channelCountMode="explicit";input.channelCount=2;
    tone.type="highshelf";tone.frequency.value=1800;
    bus.connect(pre).connect(tone).connect(split);
    for(let i=0;i<4;i++){
      const tap=ctx.createGain();
      split.connect(tap,i>>1);tap.connect(merge,0,i%2);matrix.push(tap);
    }
    merge.connect(node);
    let active,retiring,waiting,closed=false;
    function remove(path){
      if(!path)return;
      input.disconnect(path.conv);path.conv.disconnect();path.gain.disconnect();
    }
    function install(key,buffer){
      waiting=null;
      if(active?.key===key || closed)return;
      if(retiring){waiting={key,buffer};return;}
      const conv=ctx.createConvolver(),gain=ctx.createGain();
      conv.normalize=false;conv.buffer=buffer;
      gain.gain.value=active?0:1;
      input.connect(conv).connect(gain).connect(bus);
      if(active){
        retiring=active;
        const start=ctx.currentTime+.008,end=start+.12;
        retiring.gain.gain.setValueAtTime(1,start);
        retiring.gain.gain.linearRampToValueAtTime(0,end);
        gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(1,end);
        afterAudioTime(ctx,end+.005,()=>{
          if(closed)return;
          remove(retiring);retiring=null;
          if(waiting)install(waiting.key,waiting.buffer);
        });
      }
      active={conv,gain,key};
    }
    function select(i){
      const {key,values}=convolutionSpec(ctx,i,state);
      const b=impulse || convolutionStore(ctx).peek(key);
      if(!b)return;
      function smooth(param,value){
        if(active)param.setTargetAtTime(value,ctx.currentTime,.015);
        else param.value=value;
      }
      smooth(pre.delayTime,values[2]/1000);
      smooth(tone.gain,values[6]);
      const w=values[7]/100;
      matrix.forEach((tap,j)=>smooth(tap.gain,.5*(1+(j===0||j===3?w:-w))));
      install(key,b);
    }
    select(index);
    return {input,node,select,dispose(){
      closed=true;waiting=null;remove(active);remove(retiring);
      for(const n of [bus,pre,tone,split,merge,...matrix])n.disconnect();
    }};
  });
  return {...slot,state};
}
function createConvolution(ctx,input,index,slot=convolutionSlot(ctx)){
  const {values}=convolutionSpec(ctx,index,slot.state);
  return slot.connect(input,index,(values[1]+values[2])/1000);
}
