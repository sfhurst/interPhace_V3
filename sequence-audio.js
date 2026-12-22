// One transport bar per row. All seven lanes participate in arrangement length.
function sequenceCell(row,lane,mode="") {
  const page=Math.floor(row/16)+1;
  return ipSequenceStateKey("iP-b"+(mode?3:1)+"-p"+page+mode,(row%16)*8+lane+1);
}
function sequenceLength(){
  for(let row=IP_SEQUENCE_PAGE_COUNT*16-1;row>=0;row--)
    for(let lane=0;lane<IP_SEQUENCE_LANE_COUNT;lane++)if(gridState.has(sequenceCell(row,lane)))return row+1;
  return 0;
}
function sequenceLaneAssigned(lane){
  for(let row=0;row<IP_SEQUENCE_PAGE_COUNT*16;row++)
    if(gridState.has(sequenceCell(row,lane)))return true;
  return false;
}
// Prioritize the next assigned phrase, even when the song opens on drums.
function sequencePlan(bar) {
  const length=sequenceLength();
  for(let offset=0;offset<length;offset++){
    const value=gridState.get(sequenceCell((bar+offset)%length,0));
    const match=/^M([1-4])B([1-8])$/.exec(value);
    if(match)return {phrase:+match[1],pattern:false,column:+match[2]-1,offset};
  }
}
const sequenceTypes=["","Level","Fade","Duck","Fall","Dip","Swell","Gate","Pulse"];
function parseSequenceCommand(text){
  if(typeof text!=="string")return;
  const match=/^([A-Za-z]+) (100|[1-9]?\d) ([1248])$/.exec(text);
  if(!match)return;
  const type=sequenceTypes.indexOf(match[1]),bars=+match[3];
  if(type>0&&(type!==1||bars===1))return {type,amount:+match[2],bars};
}
function sequenceCommand(row,lane){
  if(!gridState.has(sequenceCell(row,lane)))return;
  const fade=gridState.get(sequenceCell(row,lane,"f"));
  const cmd=parseSequenceCommand(fade);
  if(cmd)return cmd;
  const level=gridState.get(sequenceCell(row,lane,"v"));
  if(!level&&!fade)return;
  // Update 58 overrides lasted exactly one bar, including explicit starts.
  const from=fade==="Rise"?0:parseInt(level??"100",10);
  const to=fade==="Decay"?0:fade==="Rise"?100:fade?parseInt(fade,10):from;
  const type=from===to?1:from===0&&to===100?3:from===100&&to===0?4:2;
  return {type,amount:type>=3?100:to,bars:1,legacy:[from/100,to/100]};
}

// Each lane keeps its underlying level separately from temporary attenuation.
// The segments are shared by the audio gates and the kick sidechain.
function sequenceEnvelope(row,lane,state){
  const cmd=sequenceCommand(row,lane);
  if(cmd){
    // A new fade can take over midway through a temporary cut.
    if(cmd.type===2 && state.active)state.level=state.active.last;
    state.active=undefined;
    if(cmd.legacy)return cmd.legacy;
    if(cmd.type===1)state.level=cmd.amount/100;
    else state.active={...cmd,elapsed:0,start:state.level};
  }
  const a=state.active;
  if(!a)return [state.level,state.level];
  const level=a.start,low=level*(1-a.amount/100);
  const shape=t=>{
    switch(a.type){
      case 2:return level+(a.amount/100-level)*t;
      case 3:return low+(level-low)*t;
      case 4:return level+(low-level)*t;
      case 5:return low+(level-low)*Math.abs(2*t-1);
      case 6:return level-(level-low)*Math.abs(2*t-1);
      case 7:return low;
      case 8:return level-(level-low)*Math.abs(2*((t*a.bars*4)%1)-1);
    }
  };
  const count=a.type===8?8:2;
  const points=Array.from({length:count+1},(_,i)=>shape((a.elapsed+i/count)/a.bars));
  a.last=points[count];
  if(a.type===2)state.level=a.last;
  if(++a.elapsed===a.bars)state.active=undefined;
  return points;
}
function sequenceLevel(points,f){
  const x=Math.max(0,Math.min(1,f))*(points.length-1);
  const i=Math.min(Math.floor(x),points.length-2);
  return points[i]+(points[i+1]-points[i])*(x-i);
}
function sequencePitch(value,scale){
  const match=/^Degree ([1-7])([↓↑]?)$/.exec(value);
  if(!match)return 0;
  const degree=+match[1]-1;
  return scale[degree%scale.length]+12*(Math.floor(degree/scale.length)+(match[2]==="↑"?1:match[2]==="↓"?-1:0));
}
function createSequence(context,clock){
  const rows=new Map(), gates=[];
  const passes=new Map();
  let next=0,states,previous=-1;
  function advance(index){
    if(!index)states=Array.from({length:IP_SEQUENCE_LANE_COUNT},()=>({level:1}));
    return states.map((state,lane)=>{
      const points=sequenceEnvelope(index,lane,state);
      const value=gridState.get(sequenceCell(index,lane));
      if(value)return {value,points};
    });
  }
  function at(bar){
    if(rows.has(bar))return rows.get(bar);
    const length=sequenceLength(), index=bar%(length||1);
    // Rebuild the prefix only on a seek or a skipped bar.
    if(index!==previous+1)for(let i=0;i<index;i++)advance(i);
    const lanes=advance(index);
    previous=index;
    const match=/^M([1-4])B([1-8])$/.exec(lanes[0]?.value);
    let source;
    if(match){
      const phrase=+match[1],column=+match[2]-1;
      const prior=passes.get(phrase);
      const pass=prior?(prior.pass+Number(column<=prior.column))%4:0;
      source={phrase,pattern:false,column,pass};
      passes.set(phrase,source);
    }
    const data={index,length,lanes,source};
    rows.set(bar,data);
    for(const old of rows.keys())if(old<bar-2)rows.delete(old);
    return data;
  }
  function scheduleGate(g,bar){
    const entry=at(bar).lanes[g.lane];
    const start=clock.stepTime(bar*16),end=clock.stepTime((bar+1)*16);
    const now=context.currentTime;
    const edge=g.lane===4||g.lane===5 ? .025 : .005;
    const param=g.node.gain;
    const begin=Math.max(start,now);
    if(begin>=end)return;
    // Ramp out before a rest, and into a part from silence. Consecutive
    // bars with the same level never retrigger or dip at the boundary.
    if(!entry){
      param.setValueAtTime(g.last,Math.max(now,start-edge));
      param.linearRampToValueAtTime(0,begin);
    }else{
      const points=entry.points, duration=end-start;
      const attack=Math.min(end-edge,begin+edge);
      param.setValueAtTime(g.last,begin);
      if(attack>begin)param.linearRampToValueAtTime(sequenceLevel(points,(attack-start)/duration),attack);
      for(let i=1;i<points.length;i++){
        const time=Math.min(end-edge,start+duration*i/(points.length-1));
        if(time>Math.max(begin,attack))param.linearRampToValueAtTime(points[i],time);
      }
    }
    g.last=entry?entry.points[entry.points.length-1]:0;
  }
  function schedule(){
    const now=context.currentTime;
    next=Math.max(next,clock.position()?.bar??0);
    while(clock.stepTime(next*16)<=now+NOTE_LOOKAHEAD_SECONDS){
      at(next);
      for(const g of gates)scheduleGate(g,next);
      next++;
    }
  }
  function gate(lane){
    const node=context.createGain();
    node.gain.value=0;
    const g={lane,node,last:0};
    gates.push(g);
    for(let bar=clock.position()?.bar??0;bar<next;bar++)scheduleGate(g,bar);
    return node;
  }
  function intensity(bar,lane,time){
    const entry=at(bar).lanes[lane];
    if(!entry)return 0;
    const f=Math.max(0,Math.min(1,(time-clock.stepTime(bar*16))/(16*clock.secondsPerStep)));
    return sequenceLevel(entry.points,f);
  }
  function drumSlot(step,instrument){
    const value=at(Math.floor(step/16)).lanes[instrument]?.value;
    return value?step%16*8+Number(value.slice(1)):0;
  }
  return {at,gate,schedule,drumSlot,intensity};
}
