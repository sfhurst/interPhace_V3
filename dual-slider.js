// A pair of ordinary slider definitions can share one slot. Each side
// supplies ascending normalized positions for its own existing value table.
function configureDualSlider(control, recipe, sides) {
  control.classList.remove("is-hidden","is-slider-dimmed","is-preset-modified");
  control.classList.add("is-dual",recipe.color);
  const rail=control.querySelector(".dual-rail");
  const knobs=[...rail.querySelectorAll("[role=slider]")];
  const labels=[...control.querySelectorAll("button")];
  for(const label of labels){
    label.disabled=false;
    label.removeAttribute("aria-label");
    label.removeAttribute("aria-pressed");
  }
  const points=sides.map(s=>s.positions);
  const indices=sides.map(s=>Math.round(((parameterState[s.key]??s.value)-s.min)/s.step));
  function paint(){
    sides.forEach((s,i)=>{
      const n=indices[i], value=s.min+n*s.step;
      const text=sliderValueText(s,value,recipe);
      labels[i].textContent=s.label+"   "+text;
      rail.style.setProperty(i?"--end":"--start",points[i][n]*100+"%");
      const knob=knobs[i];
      knob.setAttribute("aria-label",s.label);
      knob.setAttribute("aria-valuenow",value);
      knob.setAttribute("aria-valuetext",text);
      knob.setAttribute("aria-valuemin",s.min);
      knob.setAttribute("aria-valuemax",s.max);
    });
  }
  function commit(a,b){
    if(a===indices[0] && b===indices[1])return;
    indices[0]=a; indices[1]=b;
    sides.forEach((s,i)=>setSliderState(recipe,s,s.min+indices[i]*s.step));
    paint();
    recipe.onStateChange?.();
    control.dispatchEvent(new Event("input",{bubbles:true}));
  }
  function move(i,n){
    const p=points[i], other=points[1-i][indices[1-i]];
    n=Math.max(0,Math.min(p.length-1,n));
    while(n>=0 && n<p.length && (i?p[n]<=other:p[n]>=other))n+=i?1:-1;
    if(n>=0 && n<p.length)commit(i?indices[0]:n,i?n:indices[1]);
  }
  knobs.forEach((knob,i)=>{
    const s=sides[i];
    labels[i].ondblclick=knob.ondblclick=()=>move(i,Math.round(((s.resetValue??s.value)-s.min)/s.step));
    knob.onkeydown=e=>{
      const n=indices[i];
      const next={ArrowLeft:n-1,ArrowDown:n-1,ArrowRight:n+1,ArrowUp:n+1,Home:0,End:points[i].length-1}[e.key];
      if(next!==undefined){e.preventDefault();move(i,next);}
    };
  });
  let drag;
  rail.onpointerdown=e=>{
    if(e.button!==0||drag)return;
    const {left,width}=rail.getBoundingClientRect();
    const x=(e.clientX-left)/width;
    const [a,b]=indices, l=points[0][a],r=points[1][b];
    let i=knobs.indexOf(e.target);
    if(i<0 && (x<=l||x>=r)){i=x<=l?0:1;move(i,points[i].reduce((best,p,n)=>Math.abs(p-x)<Math.abs(points[i][best]-x)?n:best,0));}
    if(i>=0)knobs[i].focus({preventScroll:true});
    drag={id:e.pointerId,i,x:e.clientX,width,base:indices.slice()};
    e.target.setPointerCapture(e.pointerId);
    e.preventDefault();
  };
  rail.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const {i,x,width,base}=drag, dx=(e.clientX-x)/width;
    if(i<0){
      // Move by equal table steps on the shared logarithmic scale.
      const [a,b]=base;
      const shift=Math.max(-a,Math.min(points[1].length-1-b,Math.round(dx*sides[0].dualSteps)));
      if(points[0][a+shift]<points[1][b+shift])commit(a+shift,b+shift);
    }else{
      const target=points[i][base[i]]+dx;
      move(i,points[i].reduce((best,p,n)=>Math.abs(p-target)<Math.abs(points[i][best]-target)?n:best,0));
    }
  };
  rail.onlostpointercapture=rail.onpointercancel=rail.onpointerup=()=>{drag=null;};
  paint();
}

function clearDualSlider(control){
  control.classList.remove("is-dual");
  const rail=control.querySelector(".dual-rail");
  for(const label of control.querySelectorAll("button"))label.ondblclick=null;
  for(const knob of rail.children)knob.ondblclick=knob.onkeydown=null;
  rail.onpointerdown=rail.onpointermove=rail.onpointerup=rail.onpointercancel=rail.onlostpointercapture=null;
}
