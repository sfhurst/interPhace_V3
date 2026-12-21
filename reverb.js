// Stable B2 slots. Delay in ms, nominal low-frequency decay in seconds.
// The rack supplies the dry path. Only the return is filtered and widened.
const reverbPresets = [
  // name, amount, size, decay, pre-delay, damping Hz, diffusion, modulation ms, width, early, high-pass Hz
  ["Off",0],
  ["Tiny Room",10,.30,.32,2,4200,.38,.005,.35,1.05,190],
  ["Small Room",13,.44,.57,5,5600,.48,.012,.53,.94,170],
  ["Bedroom",16,.61,.82,8,3200,.56,.025,.65,.74,165],
  ["Living Room",19,.78,1.12,13,5100,.55,.034,.76,.82,150],
  ["Studio",22,.95,1.48,18,7900,.62,.045,.9,.63,145],
  ["Small Hall",26,1.12,2.2,24,6300,.63,.09,.93,.54,155],
  ["Concert Hall",45,1.45,4.8,56,6500,.68,.22,1,.42,155],
  ["Cathedral",34,2.12,7.2,82,5100,.73,.23,1.09,.34,135],
  ["Church",38,1.83,5.9,64,4200,.65,.13,.94,.49,130],
  ["Arena",42,2.38,6.5,91,7500,.58,.18,1.14,.78,180],
  ["Ambient",46,1.69,6.4,74,7200,.72,.38,1.08,.09,180],
  ["Dream Space",50,1.91,8.6,93,5400,.74,.54,1.12,.06,195],
  ["Infinite",54,2.15,16,123,6400,.78,.48,1.08,.025,205],
  ["Cosmic",58,2.25,11.5,147,10200,.74,.84,1.22,.06,230],
  ["Void",62,2.5,13,180,2900,.75,.42,1.12,.015,115],
  ["Dry Room",8,.32,.27,1.5,3300,.33,.005,.3,1.15,180],
  ["Tight Room",11,.40,.48,3,7200,.46,.009,.48,1.02,160],
  ["Wood Room",32,.5,.78,9,5100,.5,.025,.57,.89,155],
  ["Bright Room",18,.71,1.27,11,11200,.57,.023,.78,.82,185],
  ["Plate",42,.73,2.45,19,9800,.75,.08,1,.05,155],
  ["Dark Plate",25,.86,2.95,24,4000,.76,.115,.9,.04,120],
  ["Bright Plate",24,.68,2.25,17,13800,.73,.095,1.03,.06,245],
  ["Vocal Hall",28,1.24,3.1,45,7300,.71,.12,.85,.32,235],
  ["Dark Hall",32,1.57,4.45,55,3350,.68,.145,.96,.36,135],
  ["Bright Hall",31,1.51,3.87,50,10800,.66,.2,1.06,.39,225],
  ["Bloom",57,1.8,7.8,95,5600,.75,.48,1.12,.03,155],
  ["Cloud",40,1.58,6.9,86,4550,.78,.40,1.16,.04,200],
  ["Dream Hall",45,2.03,8.35,120,6000,.71,.44,1.11,.22,175],
  ["Shimmer Space",43,1.65,7.3,90,14500,.76,.65,1.15,.07,325],
  ["Black Space",60,1.65,9.4,114,2650,.72,.36,1.03,.08,155],
  ["Endless Air",56,2.31,12.2,180,11500,.79,.50,1.19,.02,300]
].map(([name,wet,size,rt,pre,hi,diff,mod,width,early,hp],index)=>
  ({index,name,wet,size,rt,pre,hi,diff,mod,width,early,hp}));

const reverbLoads = new WeakMap();
function prepareReverb(ctx) {
  if (!reverbLoads.has(ctx)) {
    reverbLoads.set(ctx,ctx.audioWorklet.addModule("./reverb-processor.js").catch(error=>{
      reverbLoads.delete(ctx);
      throw error;
    }));
  }
  return reverbLoads.get(ctx);
}

function reverbSlot(ctx) {
  const slot=liveEffectSlot(ctx,index=>{
    const p=reverbPresets[index],filter=ctx.createBiquadFilter();
    filter.type="highpass";
    filter.frequency.value=p.hp;
    filter.Q.value=-3;
    const node=new AudioWorkletNode(ctx,"interphace-reverb",{
      channelCount:2,channelCountMode:"explicit",outputChannelCount:[2],processorOptions:p
    });
    filter.connect(node);
    return {input:filter,node,select(next){
      if(next===index)return;
      index=next;
      const patch=reverbPresets[index];
      filter.frequency.setTargetAtTime(patch.hp,ctx.currentTime,.012);
      node.port.postMessage(patch);
    }};
  });
  return slot;
}
function createReverb(ctx,input,index,slot=reverbSlot(ctx)) {
  const p=reverbPresets[index];
  return slot.connect(input,index,p.rt+p.pre/1000);
}
