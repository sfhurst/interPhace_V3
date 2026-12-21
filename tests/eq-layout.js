// Browser regression check. Run in a disposable test session with playback stopped.
// This file is never loaded by the application.
(() => {
  const shell=document.getElementById("ui-shell");
  const canvas=document.getElementById("ui-drawn-envelope-canvas");
  const controls=[...shell.querySelectorAll("*")];
  const initial=shell.dataset.displayLocation;
  const check=(pass,message)=>{if(!pass)throw new Error(message);};
  const ctx=document.getElementById("ui-response-cache").getContext("2d");
  const draw=ctx.fillRect;
  let lines=[],expected;
  ctx.fillRect=function(x,y,width,height){
    if(width===1 && height>30)lines.push(x);
    return draw.apply(this,arguments);
  };
  try {
    for(const n of [1,2,3,4,1]){
      lines=[];
      changeDisplay("sP-b3-p"+n,true);
      const current=shell.querySelectorAll("*");
      check(current.length===controls.length && controls.every((el,i)=>current[i]===el),"Changed shell elements");
      const box=canvas.getBoundingClientRect();
      const inset=parseFloat(getComputedStyle(canvas).getPropertyValue("--envelope-inline-inset"));
      check(lines.length>=2 && Math.abs(lines[0]-inset)<.01 && Math.abs(lines[lines.length-1]-box.width+inset)<.01,"Grid endpoints");
      const result=JSON.stringify([box.x,box.y,box.width,box.height,lines]);
      if(!expected)expected=result;
      check(result===expected,"Grid changed on p"+n);
      const rails=[...shell.querySelectorAll(".dual-rail")].filter(el=>el.getClientRects().length);
      check(rails.length===(n===1?1:0),"Dual slider visibility");
      if(n===1){
        const rail=rails[0].getBoundingClientRect();
        check(Math.abs(rail.left-box.left-inset)<.1 && Math.abs(box.right-rail.right-inset)<.1,"Rail alignment");
      }
    }
    console.log("EQ layout passed",expected);
  } finally {
    delete ctx.fillRect;
    changeDisplay(initial,true);
  }
})();
