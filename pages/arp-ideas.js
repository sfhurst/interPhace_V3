// Phrase Lab 03. Keep the seeded musical choices independent of the UI.
const phraseLab = (()=>{
const families=['Drift','Question','Answer','Rise','Fall','Return','Suspension','Bloom','Echo','Conversation','Floating','Pulse'];
const scales={Major:[0,2,4,5,7,9,11],Minor:[0,2,3,5,7,8,10],Dorian:[0,2,3,5,7,9,10],'Major pentatonic':[0,2,4,7,9],'Minor pentatonic':[0,3,5,7,10],Hirajoshi:[0,2,3,7,8]};
const keys=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];

const mod=(i,n)=>((i%n)+n)%n;
function spacious(s){
 const {seed,root,scale,tempo,mood,family:f,detail,art,variation:v}=s;
 // Addressable choices keep early decisions independent of added notes.
 function roll(id){
   let x=(seed+Math.imul(id,0x9e3779b9))|0;
   x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);
   return ((x^(x>>>16))>>>0)/4294967296;
 }
 const pick=(id,a)=>a[Math.floor(roll(id)*a.length)];
 const steps=scales[scale],n=steps.length,base=48+root,beat=15/tempo;
 const midi=d=>base+steps[mod(d,n)]+12*Math.floor(d/n);
 const postal=mood===0,bears=mood===1,quiet=mood===2;
 const I=pick(1,postal?[0,3,3,5,0,4]:bears?[1,3,5,2,3,0]:[0,3,0,5,1]);
 const bass=mod(I,n)-n;
 const shift=pick(2,[1,3,4,-2]);
 const dual=[2,7,9,11].includes(f)||bears&&roll(3)>.42;
 const bass2=dual?mod(bass+shift,n)-n:bass;
 const voicing=pick(4,quiet?[0,0,1]:bears?[1,2,2]:[0,1,2]);
 const list=[];
 function note(d,t,len,amp,pan,role){
  const pitch=midi(d);list.push({degree:d,pitch,t,len,amp,pan,role});
 }
 function chord(b,t,span){
  const fifth=n===7?4:3,third=n===7?2:1;
  let intervals=[[0,fifth,n+1,n+third],[0,fifth,n,n+third],[0,n-1,n+third,n+fifth]][voicing];
  if(n===5)intervals=[[0,3,5,6],[0,3,5,7],[0,4,6,8]][voicing];
  if(quiet&&detail<55)intervals=intervals.slice(0,3);
  if(detail>=82&&!quiet)intervals=[...new Set([...intervals,n+fifth])].sort((a,b)=>a-b);
  const offsets=quiet?[0,.055,.15,.26,.31]:bears?[0,.025,.11,.21,.29]:[0,.016,.037,.062,.086];
  intervals.forEach((i,k)=>{
   const onset=offsets[k]*(.72+roll(5)*.48)/beat;
   note(b+i,t+onset,Math.max(1,span*(.49+.49*art/100)-onset),[.134,.094,.084,.076,.058][k],[-.04,.23,-.26,.12,-.17][k],'chord');
  });
 }
 if(dual){chord(bass,0,16);chord(bass2,16,16)}else chord(bass,0,32);
 const jumps=pick(6,[1,2,2,3]),sign=pick(7,[-1,1]);
 const middle=n+mod(I,n)-Math.floor(n/2);
 let start=middle+pick(8,[-1,0,0,1,2]),fin=mod(bass2,n)+n;
 if(fin>start+2)fin-=n;
 const gap=pick(9,[0,0,1,-1]),lag=pick(10,[0,1,2,3]);
 // Each contour specifies the clock positions first, then the pitch relationships.
 const tables=[
 [[5,9,13,17],[2,0,-1,-3]],
 [[2,6,10,17,23],[0,-1,0,jumps,jumps+1]],
 [[3,9,11,19,25,27],[0,-jumps,-jumps-1,-jumps,-jumps-1,-jumps-3]],
 [[2,7,12,18,24,27],[-3,-2,-1,0,1,1+jumps]],
 [[1,7,11,17,23,27],[3,2,1,0,-1,-1-jumps]],
 [[2,6,12,17,22,27],[0,sign,sign*jumps,sign*(jumps+1),sign,0]],
 [[1,9,16,25],[0,2,1,0]],
 [[5,15,19,22,25,27],[-2,-1,1,0,jumps,1+jumps]],
 [[2,5,10,18,21,26],[0,sign*jumps,sign,0,sign*jumps,sign]],
 [[1,5,10,17,20,26],[0,sign,jumps,-3,-2,-3+sign]],
 [[3,12,21],[1,-1,2]],
 [[1,5,9,12,17,21,25,28],[0,0,jumps,1,0,0,sign*jumps,1]]
 ];
 let [times,offsets]=tables[f];
 const maxD=2*n+1,minD=1;
 const fit=d=>Math.max(minD,Math.min(maxD,d));
 const lead=times.map((at,i)=>{
  let d=start+offsets[i];
  if(f===6&&i>=2)d=fin+(i===2?1:0);
  if(f===1&&i===4)d=fin+1;
  if(f===2&&i===5)d=fin;
  if(f===3||f===4)d=Math.min(n+1,start)+offsets[i];
  if(f===0)d=middle+offsets[i];
  const repeatIndex=i%Math.ceil(times.length/2);
  // Preserve the call's rhythm on answers and echoes.
  const accent=pick(11,[0,0,1,-1]);
  const delta=repeatIndex===1 ? gap : repeatIndex===2 && f!==11 ? accent : 0;
  return {t:at+Math.min(lag,2)+delta,d:fit(d),i,weight:0};
 });
 const last=lead.length-1;
 // An ordered set of edits, always applied to the original motif.
 if(v>=10)lead[last].d=fit(lead[last].d+(lead[last].d>=maxD-1?-2:2));
 if(v>=25)lead[last-1].d=fit(lead[last-1].d+sign);
 if(v>=40)lead[last].d=fit(fin+pick(18,[1,3,-1]));
 if(v>=55){
  const at=lead[last-1].t;
  lead[last-1].t=at+(lead[last].t-at===1 ? -1 : 1);
 }
 if(v>=70)for(let i=Math.ceil(lead.length/2);i<=last;i++)lead[i].d=fit(2*start-lead[i].d);
 if(v>=85){lead[last].d=fit(fin);lead[last-1].d=fit(fin+sign)}
 if(v===100)lead[last].d=fit(fin+2);
 for(let i=1;i<=last;i++)lead[i].t=Math.max(lead[i].t,lead[i-1].t+1);
 const order=[0,last,...(lead.length>4?[Math.ceil(lead.length/2),1]:[]),...lead.map(e=>e.i)];
 const priority=[...new Set(order)];
 const budget=detail===0?0:Math.min(lead.length,Math.ceil(detail*(quiet?.066:postal?.135:.11)));
 let active=lead.filter(e=>priority.indexOf(e.i)<budget);
 if(detail>54){
   const extra=Math.floor((detail-54)*(quiet?3:bears?7:5)/46);
   const filled=new Set(lead.map(e=>e.t));
   const candidates=[];
   for(let i=1;i<lead.length;i++){
     const a=lead[i-1],z=lead[i];
     if(z.t-a.t>=3)candidates.push({t:z.t-2,d:fit(z.d+Math.sign(a.d-z.d||sign)),rank:roll(100+i)});
   }
   for(let t=2;t<=29;t+=2)if(!filled.has(t)&&!filled.has(t+1)&&!filled.has(t-1))
      candidates.push({t,d:fit(start+pick(150+t,[-2,-1,1,2])),rank:1+roll(200+t)});
   for(const e of candidates.sort((a,b)=>a.rank-b.rank)){
     if(active.length>=budget+extra)break;
     if(!filled.has(e.t)){active.push({...e,weight:1});filled.add(e.t)}
   }
 }
 active.sort((a,b)=>a.t-b.t);
 active.forEach((e,i)=>{
  const space=(active[i+1]?.t??32)-e.t;
  const length=.55+Math.min(space,5)*Math.pow(art/100,1.2)+Math.max(0,art-50)*.047;
  const reply=e.t>=16;
  const amp=(e.weight?.121:.219)*(.9+roll(300+e.t)*.19)*(f===8&&reply?.57:1);
  const pan=f===9?(reply?.33:-.33):((bears?.25:.09)*(roll(400+e.t)-.5));
  note(e.d,e.t,Math.min(32.2-e.t,length*(e.weight?.65:f===10?1.65:1)),amp,pan,e.weight?'detail':'lead');
 });
 return list;
}
const stepsFor=s=>s.mood===2?32:64;
// Scale degrees relative to the root. Keep the bass and common tones separate.
const chords=[[-4,0,2,5],[-9,0,2,6],[-7,-1,1,4],[-10,-1,1,5]];
const hooks=[
 [[0,7],[2,4],[3,9],[5,11],[6,7],[8,5],[9,7],[11,9],[13,4],[14,7],[15,6]],
 [[0,7],[2,4],[3,9],[5,11],[6,7],[8,6],[10,8],[11,7],[13,5],[15,4]],
 [[0,7],[2,4],[3,9],[5,11],[6,7],[8,8],[9,9],[11,11],[12,9],[13,8],[14,7]],
 [[0,6],[2,4],[3,8],[5,11],[6,6],[8,7],[9,6],[11,4],[13,1],[15,4]]
];
const shapes=[[0,-1,-2,-2],[0,0,1,2],[0,0,0,0],[-2,-1,0,2],[2,1,0,-2],[0,2,-1,0],[0,1,1,0],[-1,0,1,2],[0,0,-1,-1],[1,-2,1,-2],[0,1,0,-1],[0,-1,0,-1]];
function compose(s){
 if(s.mood===2)return spacious(s);
 const {seed,root,scale,family:f,art,variation:v,detail}=s;
 const postal=s.mood===0,ref=seed===23107,notes=[],steps=scales[scale],n=steps.length;
 let state=seed;
 function pick(a){
  state=(Math.imul(1664525,state)+1013904223)>>>0;
  return a[Math.floor(a.length*state/4294967296)];
 }
 const order=ref?[0,1,2,3]:pick([[0,1,2,3],[1,0,2,3],[2,3,1,0],[2,0,1,3],[0,2,3,1],[1,3,0,2]]);
 const key=ref?0:pick([-2,-1,0,0,1,2]);
 const motif=ref?[0,0,0,0,0]:[0,pick([-1,0,1,3]),pick([-3,-1,0,1]),pick([-2,-1,0,2]),pick([-1,0,1])];
 const rhythm=ref?[0,2,3,5,6]:pick([[0,2,3,5,6],[0,1,3,4,6],[0,2,4,5,7],[0,1,3,5,6]]);
 const counter=ref?[0,0,0,0]:Array.from({length:4},()=>pick([-1,0,0,1]));
 const spread=ref?1:pick([.55,.8,1,1.3]);
 function add(d,t,len,amp,pan=0,role='chord'){
  const k=Math.round((d+key)*n/7);
  const pitch=48+root+steps[mod(k,n)]+12*Math.floor(k/n);
  notes.push({degree:k,pitch,t,len,amp,pan,role});
 }
 for(let j=0;j<4;j++){
  const b=j*16,c=chords[order[j]],last=j===3;
  const shape=shapes[f][j],end=last?[0,2,-1,3,1,-2,0,4][[0,10,25,40,55,70,85,100].indexOf(v)]:0;
  const weight=f===8&&j%2?.6:1;
  if(postal){
   const length=.43+art*.015;
   const line=hooks[j];
   line.forEach(([step,p],i)=>{
    const close=i===line.length-1;
    if(detail<([1,29,8,22,34,5,32,14,41,46,50][i])&&!close||detail===0)return;
    if(f===7&&j===0&&i%2)return;
    let t=i<5?rhythm[i]:step;
    if(last&&v>=55&&i===5)t++;
    let d=p+shape+(i<5?motif[i]:counter[j]);
    if(f===11&&i<5)d=7+shape+(i%2?2:0);
    if(f===6&&close)d=8;
    if(f===5&&last&&close)d=7;
    if(last&&v>=25&&i===line.length-2)d++;
    if(last&&v===70&&i>=5)d=14-d;
    if(close)d+=end;
    const len=[1.18,.56,.86,.68,.96,.66,.74,.68,.8,.62,.52][i];
    add(d,b+t,len*length*(f===10?1.32:1),weight*(i===0?.26:[1,4,8].includes(i)?.112:.216),f===9?(j%2?.3:-.3):i%2?.13:-.12,'lead');
   });
   for(const [t,g] of [[0,.145],[7,.086],[10,.105]]){
    if(t&&detail<(t===7?38:22))continue;
    add(c[0]+(t===7?7:0)+(last&&v>=85?1:0),b+t,(t? .84:2.2)*length,g);
   }
   if(detail>50)for(const e of [[1,4,58],[4,7,69],[7,5,82],[12,6,93]]){
    if(detail>=e[2]&&!notes.some(x=>x.t===b+e[0]&&x.role!=='chord'))add(e[1]+shape,b+e[0],.46*length,.092,.22,'detail');
   }
  }else{
   const length=.19+.009*art,baseline=f===7?0:f===2&&j>1?-1:shape;
   c.forEach((d,i)=>{
    if(detail<[0,0,14,30][i])return;
    const move=i===3?baseline+counter[j]+end:0;
    add(d+move,b+[0,.24,.64,1.14][i]*spread,(19-i*.3)*length,[.16,.1,.11,.13][i],[-.03,.27,-.32,.07][i]);
   });
   if(j%2===0&&detail>=22)add(11,b+.66,33*length,.074,.18);
   if(detail>=8){
    let d=[7,9,8,6][j]+baseline+counter[j];
    if(f===6&&last)d=8;else if(f===11)d=7;
    if(last&&v===70)d=14-d;
    add(d+end,b+(last&&v>=55?10.8:8.8),9.2*length,.098*weight,f===9&&j%2?.24:-.24,'lead');
   }
   if(detail>=59)add(c[2]+7,b+5.2,8*length,.063,.28,'detail');
   if(detail>=74)add(c[1]+7+baseline,b+13,6*length,.072,-.16,'detail');
   if(detail>=90)add(c[0]+7,b+2,12*length,.06);
  }
 }
 return notes;
}
return {compose,stepsFor,families,keys,scales,mod};
})();
// A score belongs to one workspace. Entries store scale degrees, offsets and
// lengths in sixteenths. A pinned empty entry is a deliberate rest. Each pair
// of bars keeps its own generation link so hidden bars survive phone edits.
const ideaModes=["phrase","harmony","melody"];
const ideaMoods=["hiroshi","postal","bears"];
const ideaLength=[.5,1,1.5,2,3,4,6,8,12,16,24,32,48,64];
const ideaVariants=[0,10,25,40,55,70,85,100];
const ideaSize=()=>visibleBars()*8;
const ideaStep=slot=>((slot-65)%8)*8+Math.floor((slot-65)/8);
const ideaPage=p=>DISPLAY_RECIPES["aP-b2-p"+p];
const ideaScale=()=>projectScaleSteps(timing("scale"));
const ideaMood=()=>["postal","bears","hiroshi"].indexOf(parameterState["style.ideas"]??"hiroshi");
function ideaMidi(d,root=pitchedRoot(),sc=ideaScale()){
 let m=root+sc[phraseLab.mod(d,sc.length)]+12*Math.floor(d/sc.length);
 while(m<21)m+=12;
 while(m>108)m-=12;
 return m;
}
const ideaName=m=>phraseLab.keys[m%12]+(Math.floor(m/12)-1);
function ideaChord(notes){
 const mid=notes.map(n=>ideaMidi(n.d)),root=mid[0],pitch=phraseLab.keys[root%12];
 if(mid.length===1)return ideaName(root);
 const ints=new Set(mid.map(m=>phraseLab.mod(m-root,12)));
 const minor=ints.has(3),dim=minor&&ints.has(6);
 const base=dim?"dim":minor?"m":ints.has(4)?"":ints.has(5)?"sus4":ints.has(2)?"sus2":ints.has(7)?"5":"";
 return pitch+base+(ints.has(11)?"M7":ints.has(10)?"7":ints.has(2)&&base!=="sus2"?"add9":ints.has(9)?"6":"");
}
// Label the pitches stored at this onset, independent of the entry defaults.
function ideaGridLabel(entry,mode){
 const notes=entry.notes,d=notes[0].d,scale=ideaScale();
 const degree=phraseLab.mod(d,scale.length);
 if(mode==="melody"||notes.length===1){
  return ideaName(ideaMidi(d))+" ("+(degree+1)+")";
 }
 const name=ideaChord(notes);
 const intervals=notes.map(note=>phraseLab.mod(ideaMidi(note.d)-ideaMidi(d),12));
 const minor=intervals.includes(3),dim=minor&&intervals.includes(6);
 let numeral=["I","II","III","IV","V","VI","VII"][degree];
 if(minor)numeral=numeral.toLowerCase();
 return name+" ("+numeral+(dim?"°":"")+")";
}
const ideaKey=p=>"aP-b2-p"+p+":score";
function ideaScore(p){
 const score=gridState.get(ideaKey(p));
 if(score)return score;
 // Legacy B2 stored split triggers and ties in one 32-step pattern.
 const old=readArpPattern(ideaPage(p)),melody=[];
 old.forEach((cell,t)=>{
  if(!cell||cell==="=")return;
  let ties=0;while(old[t+ties+1]==="=")ties++;
  const notes=[];
  cell.split(",",2).forEach((token,i)=>{
   const m=/^([1-7])([↑↓]?)$/.exec(token);
   if(m)notes.push({d:+m[1]-1+(m[2]==="↑"?1:m[2]==="↓"?-1:0)*ideaScale().length,o:i*.5,l:Math.min(i===0&&cell.includes(",")?.5:64,arpArticulation(p)+ties),v:75});
  });
  if(notes.length)melody.push({t,notes});
 });
 return {melody,harmony:[],links:{melody:[],harmony:[]}};
}
function validIdeaScore(x,capacity=64){
 const range=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
 return ["melody","harmony"].every(k=>{
  const a=x?.[k],links=x?.links?.[k];
  return Array.isArray(a)&&a.length<=capacity&&new Set(a.map(e=>e?.t)).size===a.length&&
   a.every(e=>Number.isInteger(e?.t)&&range(e.t,0,capacity-1)&&(e.type==null||Number.isInteger(e.type)&&range(e.type,0,5))&&Array.isArray(e.notes)&&e.notes.length<=12&&
    e.notes.every(n=>Number.isInteger(n?.d)&&range(n.d,-64,64)&&range(n.o,-.49,64)&&range(n.l,.001,128)&&range(n.v,0,100)))&&
   Array.isArray(links)&&links.length<=2&&links.every(z=>z==null||Number.isInteger(z.seed)&&range(z.seed,1,999999)&&[0,1,2].includes(z.mood));
 });
}
function ideaSettings(p,mode){
 return Object.fromEntries(ideaPage(p).layouts[mode].map(c=>[c.field,parameterState[c.key]??c.value]));
}
function ideaStudy(p,link,independent=false,overrides){
 const cfg=independent?{family:[2,7,10][link.mood],detail:50,art:75,variation:0}:(overrides??ideaSettings(p,"phrase")),s={...cfg,...link,variation:ideaVariants[cfg.variation],tempo:timing("tempo"),root:0,scale:Object.keys(phraseLab.scales)[timing("scale")]};
 const out={melody:[],harmony:[]};
 for(const e of phraseLab.compose(s)){
  const chord=e.role==="chord",a=chord?out.harmony:out.melody;
  const start=chord&&s.mood!==0?16*Math.floor(e.t/16):Math.floor(e.t);
  let group=a.find(x=>x.t===start);
  if(!group){group={t:start,notes:[],composed:true};a.push(group)}
  group.notes.push({d:e.degree,o:e.t-start,l:e.len,v:Math.round(e.amp*350)});
 }
 for(const a of Object.values(out)){
  if(phraseLab.stepsFor(s)===32)a.push(...a.map(e=>({...e,t:e.t+32})));
 }
 return out;
}
// Note velocity lives in the score. The B2 fader is independent of entry
// and generation, with unity at the historical default.
const IDEA_UNITY=75;
const ideaLevelKey=(p,part)=>"arp.p"+p+".level."+part;
const ideaLevel=key=>key?(parameterState[key]??IDEA_UNITY)/IDEA_UNITY:1;
function ideaEntry(t,d,mode,cfg,mood,type=1){
 const len=ideaLength[cfg.length],notes=[],n=ideaScale().length;
 if(mode==="melody"){
  for(let j=0;j<cfg.repeat;j++)notes.push({d,o:cfg.timing/100+j*len/cfg.repeat,l:len/cfg.repeat,v:IDEA_UNITY});
 }else{
  const tones=[[0],[0,2,4],[0,2,4,6],[0,2,4,8],[0,4],[0,3,4]][type];
  const offsets=[[0,.32,.64,1],[0,.2,.53,1],[0,.18,.48,1]][mood];
  const spread=Math.min(len*.9,[.9,3,5][mood]*(cfg.roll/100)**1.55);
  tones.forEach((q,i)=>{
   const wide=(cfg.voicing>=2&&i===1)||(cfg.voicing===3&&i===2);
   const interval=n===5?[0,1,1,2,3,4,4,5,6][q]:q;
   const o=i?spread*offsets[i]/offsets[tones.length-1]:0;
   notes.push({d:d+interval+(wide?n:0)-(cfg.voicing===0&&i>0&&interval>=n/2?n:0),o,l:len,v:IDEA_UNITY});
  });
 }
 return {t,notes,type};
}
function ideaPart(p,mode,score,link){
 const cfg=ideaSettings(p,mode),m=link.mood,N=ideaSize(),n=ideaScale().length;
 const phrase=ideaStudy(p,link,true),out=[],mel=mode==="melody";
 const degrees=new Map(phrase[mode].flatMap(e=>e.notes.length?[[e.t,e.notes[0].d]]:[]));
 const at=t=>[...degrees.keys()].sort((a,b)=>Math.abs(a-t)-Math.abs(b-t))[0];
 const len=ideaLength[cfg.length];
 let positions;
 if(mel){
  // Preserve the characteristic rhythm, thinning or adding offbeats by density.
  const target=Math.min(N,Math.max(2,Math.round(N*[.42,.115,.075][m]*(1+(cfg.repeat-1)*.55))));
  const rank=Array.from({length:N},(_,t)=>({t,w:(degrees.has(t)?3:0)+(t%4===0?1:0)+Math.random()}));
  positions=rank.sort((a,b)=>b.w-a.w).slice(0,target).map(x=>x.t).sort((a,b)=>a-b);
 }else{
  positions=[];for(let t=0;t<N;t+=Math.max(1,Math.round(len)))positions.push(t);
 }
 for(const t of positions){
  let d=degrees.get(at(t))??Math.floor(Math.random()*n);
  if(mel){
   const h=score.harmony.filter(e=>e.notes.length&&e.t<=t).at(-1);
   if(h&&t%4===0){
    const ds=h.notes.map(x=>x.d+Math.round((d-x.d)/n)*n);
    d=ds.sort((a,b)=>Math.abs(a-d)-Math.abs(b-d))[0];
   }else if(!degrees.has(t))d+=Math.random()<.5?-1:1;
  }else{
   const lead=score.melody.find(e=>e.notes.length&&e.t<N&&e.t>=t&&e.t<t+len);
   if(lead){
    const candidates=[0,n===5?1:2,n===5?3:4].map(i=>lead.notes[0].d-i);
    d=candidates.map(x=>x+Math.round((d-x)/n)*n).sort((a,b)=>Math.abs(a-d)-Math.abs(b-d))[0];
   }
  }
  const e=ideaEntry(t,d,mode,{...cfg,repeat:1},m,mel?0:[1,2,3][m]);
  for(const note of e.notes){
   note.l*=mel?[.58,1.03,1.17][m]*(.87+Math.random()*.26):[.85,1.08,1.14][m];
   note.v=Math.min(100,Math.round(note.v*(.83+Math.random()*.23+(t%4?0:.07))));
  }
  out.push(e);
 }
 return out;
}
function saveIdea(page,x,deferPlan=false){
 const p=page.ideaSlot;
 x.harmony.sort((a,b)=>a.t-b.t);x.melody.sort((a,b)=>a.t-b.t);
 gridState.set(ideaKey(p),x);
 for(let i=65;i<=96;i++)gridState.delete(page.location+":"+i);
 gridState.delete(arpCanonicalKey(page));arpGenerateSources.delete(page.location);
 if(page.mode()==="phrase")drawIdea(page);else renderGrid(page);
 if(deferPlan)playback.scheduleArpCache();else playback.refreshArpCache();
 queueProjectSave();
}
function updateIdea(page,action){
 const p=page.ideaSlot,score=structuredClone(ideaScore(p)),mode=page.mode(),N=ideaSize();
 const link={seed:1+Math.floor(Math.random()*999999),mood:ideaMood()};
 const full=mode==="phrase";
 const studies=new Map();
 const study=full&&action==="generate"?ideaStudy(p,link):null;
 for(const part of full?["harmony","melody"]:[mode]){
  const links=score.links[part],old=score[part];
  if(action==="reshape"){
   const pinned=new Set(old.filter(e=>e.pin).map(e=>e.t));
   for(let i=0;i<N/32;i++){
    const link=links[i];
    if(!link)continue;
    const key=link.mood+"/"+link.seed;
    if(!studies.has(key))studies.set(key,ideaStudy(p,link));
    const generated=studies.get(key)[part].filter(e=>Math.floor(e.t/32)===i&&!pinned.has(e.t));
    score[part]=score[part].filter(e=>e.pin||Math.floor(e.t/32)!==i).concat(generated);
   }
  }else{
   const next=action==="clear"?[]:full?study[part]:ideaPart(p,part,score,link);
   score[part]=old.filter(e=>e.t>=N).concat(next.filter(e=>e.t<N));
   for(let i=0;i<N/32;i++)links[i]=study?link:null;
  }
 }
 saveIdea(page,score,action==="reshape");
}
function ideaAt(page,t){
 const events=ideaScore(page.ideaSlot)[page.mode()];
 return events.filter(e=>e.t<=t&&e.notes.some(n=>e.t===t||e.t+n.o+n.l>t)).at(-1);
}
function ideaEditor(page,t){
 const p=page.ideaSlot,mode=page.mode(),h=mode==="harmony",n=ideaScale().length;
 const cfg=ideaSettings(p,mode),m=ideaMood(),base=ideaScore(p);
 if(t>=ideaSize())return;
 // Melody continuation cells are insertion points. Harmony retains New.
 const existing=h?ideaAt(page,t):base.melody.find(e=>e.t===t&&e.notes.length);
 const start=existing?.t??t;
 let pos=start,source=existing,degree=existing?.notes[0].d??(h?-n:0),kind=existing?.type??(existing?.notes.length===1?0:1);
 let useEntrySettings=!existing;
 // Reserve zero for erase without dropping the lowest playable pitch.
 const origin=4*n+1;
 const values=[existing?degree+origin:0];
 function draft(){
  const d=values[0]-origin;
  if(h&&source&&!useEntrySettings){
   return {...source,notes:source.notes.map(x=>({...x,d:Math.max(-64,Math.min(64,x.d+d-degree))}))};
  }
  return ideaEntry(pos,d,mode,cfg,m,kind);
 }
 function write(remove=false){
  const score=structuredClone(base),events=score[mode];
  const entry=draft();
  if(source&&!useEntrySettings&&entry.composed==null)entry.composed=!source.pin&&!!score.links[mode][Math.floor(pos/32)];
  if(remove)entry.notes=[];
  // A new melody onset takes priority over an older sustain. Never erase
  // the next entry. Harmony remains polyphonic, including delayed releases.
  if(!h&&!remove){
   function bound(item,end){
    item.notes=item.notes.filter(x=>x.o<end).map(x=>({...x,l:Math.max(.001,Math.min(x.l,end-x.o))}));
   }
   const after=events.find(e=>e.t>pos&&e.t<ideaSize()&&e.notes.length);
   if(after)bound(entry,after.t-pos);
   for(const prev of events)if(prev.t<pos&&prev.notes.some(x=>x.o+x.l>pos-prev.t)){
    bound(prev,pos-prev.t);prev.pin=true;
   }
  }
  score[mode]=events.filter(e=>e.t!==pos).concat({...entry,pin:true});
  saveIdea(page,score);
 }
 const editor={
  label:h?"ROOT":"NOTE",max:8*n+1,dragRoot:origin,values,
  format:v=>v===0?SLIDER_EMPTY_READOUT:ideaName(ideaMidi(v-origin)),
  gridReadout:()=>values[0]===0?SLIDER_EMPTY_READOUT:ideaGridLabel(draft(),mode),
  write:()=>write(values[0]===0),refresh:()=>renderGrid(page)
 };
 if(h){
  function apply(){
   if(!values[0])values[0]=origin;
   useEntrySettings=true;
  }
  editor.choices=()=>[
   ...compositionTypes.map((label,i)=>({label,selected:!!values[0]&&kind===i,run(){kind=i;apply()}})),
   ...(start===t?[]:[{label:"New",run(){pos=t;source=null;apply()}}])
  ];
  editor.syncChoices=true;
 }
 return editor;
}
const ideaTimelines=new WeakMap();
function ideaEvents(p,step,root,scale){
 const N=ideaSize(),stored=gridState.get(ideaKey(p));
 return scoreEvents(stored??ideaScore(p),step,N,root,scale);
}
function scoreEvents(stored,step,N,root,scale){
 const cached=ideaTimelines.get(stored);
 if(cached&&cached.root===root&&cached.scale===scale&&cached.N===N)return cached.steps[step]??[];
 const score=stored,steps=Array.from({length:N},()=>[]);
 for(const part of ["harmony","melody"]){
  for(const e of score[part]){
   if(e.t>=N)continue;
   for(const note of e.notes){
    const at=phraseLab.mod(e.t+note.o,N);
    if(!note.v)continue;
    // Phrase Lab already weighted the chord members against the lead.
    // Keep the separate chord trim for the grid's stored note velocities.
    const composed=e.composed??(!e.pin&&!!score.links[part][Math.floor(e.t/32)]);
    const gain=part==="harmony"&&!composed ? .46 : .83;
    steps[Math.floor(at)].push({midiNote:ideaMidi(note.d,root,scale),offset:at%1,gateSteps:note.l,
     volumeMultiplier:note.v/100*gain,part,originStep:e.t});
   }
  }
 }
 if(stored)ideaTimelines.set(stored,{root,scale,N,steps});
 return steps[step]??[];
}
function drawPhrasePreview({events,steps:N,root,color},position){
 const canvas=document.getElementById("ui-drawn-envelope-canvas"),rect=canvas.getBoundingClientRect();
 if(!rect.width||!rect.height)return;
 const scale=devicePixelRatio||1,w=rect.width,h=rect.height;
 const ctx=canvas.getContext("2d");
 if(canvas.width!==Math.round(w*scale))canvas.width=Math.round(w*scale);
 if(canvas.height!==Math.round(h*scale))canvas.height=Math.round(h*scale);
 ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,w,h);
 const lo=Math.min(root-12,...events.map(e=>e.midiNote))-2,hi=Math.max(root+12,...events.map(e=>e.midiNote))+2;
 const dx=w/N,dy=h/(hi-lo);
 for(let i=0;i<N;i++){
  ctx.fillStyle=i%16===0?"#ffffff55":i%4===0?"#ffffff25":"#ffffff0b";ctx.fillRect(i*dx,0,1,h);
 }
 ctx.fillStyle=getComputedStyle(canvas).getPropertyValue("--"+color).trim()||"#ffffff";
 for(const e of events.slice().sort((a,b)=>a.part.localeCompare(b.part))){
  ctx.globalAlpha=Math.min(1,.2+e.volumeMultiplier);
  ctx.fillRect(e.t*dx,(hi-e.midiNote)*dy,Math.max(1,e.gateSteps*dx),Math.max(2,dy*.76));
 }
 ctx.globalAlpha=1;
 if(position!=null){ctx.fillStyle="white";ctx.fillRect(position*dx,0,1.5,h)}
 canvas.setAttribute("aria-label",N/16+" bars, "+events.length+" notes");
}
function drawIdea(page,position){
 if(!page?.ideaSlot||page.mode()!=="phrase"||activeProjectLocation()!==page.location)return;
 const root=pitchedRoot(),scale=ideaScale(),N=ideaSize(),events=[];
 for(let i=0;i<N;i++)for(const e of ideaEvents(page.ideaSlot,i,root,scale))events.push({...e,t:i+e.offset});
 drawPhrasePreview({events,steps:N,root,color:ARP_COLOR},position);
}
function isPhrasePreview(page){
 return Boolean((page?.ideaSlot||page?.phrasePreview)&&page.mode()==="phrase");
}
function drawPagePreview(page,position){
 if(!isPhrasePreview(page)||activeProjectLocation()!==page.location)return;
 if(page.phrasePreview)drawPhrasePreview(page.phrasePreview(),position);
 else drawIdea(page,position);
}
function arpIdeaWorkspace(p){
 const page=arpWorkingRecipe(2,p),key="arp.p"+p+".view";
 const mode=()=>parameterState[key]??"phrase",next=()=>ideaModes[(ideaModes.indexOf(mode())+1)%3];
 function layout(name,items){
  return items.map(([field,value,values,min=0,max=100,label],i)=>({
   slot:i+1,field,key:field==="volume"?ideaLevelKey(p,name):"arp.p"+p+".entry."+name+"."+field,label:label??field.toUpperCase(),color:ARP_COLOR,
   min,max:values?values.length-1:max,value,step:1,...(values?{displayValues:values}:{format:"percent"})
  }));
 }
 const duration=["1/32","1/16","3/32","1/8","3/16","1/4","3/8","1/2","3/4","1 bar","1½ bars","2 bars","3 bars","4 bars"];
 const timingLabels=Array(46);
 for(let i=-45;i<=45;i++)timingLabels[i]=i===0?"On time":Math.abs(i)+"% "+(i<0?"early":"late");
 const layouts={
  phrase:layout("phrase",[["family",10,phraseLab.families,0,11,"PHRASE"],["detail",50,null,0,100,"COMPLEXITY"],["art",94,null,0,100,"ARTICULATION"],["variation",0,["Original","New ending","Turn","Open","Shift","Mirror","Settle","Reach"]]]),
  harmony:layout("harmony",[["length",9,duration],["volume",IDEA_UNITY],["voicing",1,["Inverted","Root","Open","Spread"]],["roll",15]]),
  melody:layout("melody",[["length",3,duration],["volume",IDEA_UNITY],["timing",0,timingLabels,-45,45],["repeat",1,["","1×","2×","3×","4×","5×","6×","7×","8×"],1,8,"REPEAT : DENSITY"]])
 };
 const cells=arpGrid(65,128);
 const grid={get cells(){return cells.filter(c=>visibleBarSlot(c.slot))},visualState:(_,s)=>ideaAt(page,ideaStep(s))?"on":"empty"};
 Object.assign(page,{ideaSlot:p,layouts,mode,parameterChecks:{[key]:v=>ideaModes.includes(v)},
  allSliders:[...Object.values(layouts).flat(),...arpPatternSliders(p)],
  stepEditor:s=>ideaEditor(page,ideaStep(s)),
  stepBrightness(s){return Math.max(1,ideaAt(page,ideaStep(s))?.notes[0]?.v??0)},
  stepLabel(s){const t=ideaStep(s),e=ideaAt(page,t);return e?.t!==t?"":ideaGridLabel(e,mode())},
  onTitleClick(){parameterState[key]=next();changeDisplay(page.location,true)},
  onStateChange(){if(mode()==="phrase")updateIdea(page,"reshape")}
 });
 Object.defineProperties(page,{
  pageTitle:{get:()=>mode()+" "+p},sliders:{get:()=>layouts[mode()]},titleActionLabel:{get:()=>"switch to "+next()+" "+p},
  envelope:{get:()=>mode()==="phrase"},grid:{get:()=>mode()==="phrase"?undefined:grid},
  rowLabels:{get:()=>mode()==="phrase"?[]:Array.from({length:8},(_,i)=>({slot:9+i,text:String(i+1)}))}
 });
 return page;
}
