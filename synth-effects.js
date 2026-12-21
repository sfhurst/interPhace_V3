// A processor accepts (context, input, preset) and returns a fully wet
// output, latency and tail in seconds, and a disposal hook. Only register
// working processors. Bypassed and unfinished stages never add dry copies.
const synthProcessors = new Map([["saturation", createSaturation], ["bitCrush", createBitCrush], ["detune", createDetune], ["chorus", createChorus], ["width", createWidth], ["reverb", createReverb], ["delay",createDelayEffect], ["convolution",createConvolution]]);

function readSynthRoute() {
  return synthRouting.stages().map(group => group.flatMap(({id}) => {
    if (id === "eq" || id === "noise" || id === "transient") return [{ id }];
    if (!synthProcessors.has(id)) return [];
    const key = "synth.effects." + id;
    const preset = parameterState[key + "Preset"];
    const amount = Math.min(100, parameterState[key + "Wet"] || 0) / 100;
    if (id === "convolution" && !convolutionPresets[preset]) return [];
    if (id === "delay" && !delayPresets[preset]) return [];
    if (id === "reverb" && !reverbPresets[preset]) return [];
    if (id === "width" && !widthPresets[preset]) return [];
    if (id === "chorus" && !chorusPresets[preset]) return [];
    if (id === "detune" && !detunePresets[preset]) return [];
    if (id === "bitCrush" && !bitCrushPresets[preset]) return [];
    if (id === "saturation" && !SATURATION_PRESETS[preset]) return [];
    return preset > 0 && amount > 0 ? [{ id, preset, amount }] : [];
  })).filter(group => group.length);
}

function buildSynthRoute(ctx, inputs, route, slots = {}) {
  const tails = {};
  let equalizer;
  const nodes = [], processors = [], mixes = [];
  function track(node) { nodes.push(node); return node; }
  function align(node, seconds) {
    if (!seconds) return node;
    const delay = track(ctx.createDelay());
    delay.delayTime.value = seconds;
    return node.connect(delay);
  }
  let signal = inputs.instrument, latency = 0, tail = 0, warmup = 0;
  for (const group of route) {
    const sum = track(ctx.createGain());
    // EQ owns the single through path. Sends on the same row tap its
    // input. Noise and transient on this row still join after processing.
    let through=signal;
    if(group.some(e=>e.id==="eq")){
      equalizer=synthEq.create(ctx,signal,slots.eqState);
      processors.push(equalizer);
      through=equalizer.output;
    }
    const effects = group.filter(item => synthProcessors.has(item.id));
    const branches = effects.map(({id, preset}) => synthProcessors.get(id)(ctx, signal, preset, slots[id]));
    effects.forEach(({id}, i) => { if (branches[i].select) tails[id]=branches[i]; });
    processors.push(...branches);
    const longest = Math.max(0, ...branches.map(b => b.latency));
    warmup += Math.max(0, ...branches.map(b => b.warmup || 0));
    tail += Math.max(0, ...branches.map(b => b.tail));
    if (branches.length) {
      const taps = [align(through, longest), ...branches.map(b => align(b.output, longest - b.latency))]
        .map(node => {
          const tap = track(ctx.createGain());
          node.connect(tap).connect(sum);
          return tap.gain;
        });
      // A single dry path. Share the wet budget between parallel processors.
      mixes.push((amounts, immediate) => {
        const weights = effects.map(e => amounts[e.id]);
        const total = weights.reduce((a, b) => a + b, 0);
        const wet = Math.max(...weights);
        const values = [1 - wet, ...weights.map(v => total ? wet * v / total : 0)];
        // Decorrelated copies use the audition's equal-power balance.
        // Parallel stages keep the existing shared wet budget.
        // Width and Dimension may share a row. Each contributes only
        // its Side delta, so restore both shares of the original signal.
        branches.forEach((branch,i) => {
          if (branch.side) values[0] += values[i+1];
        });
        if (effects.length === 1 && !branches[0].side && ["detune","chorus","reverb","delay"].includes(effects[0].id)) {
          values[0] = Math.cos(wet * Math.PI / 2);
          values[1] = Math.sin(wet * Math.PI / 2);
        }
        // Preserve the existing equal-power mix at either end of the
        // Reverb / Convolution row. Share its return by energy, not voltage.
        if (effects.some(e=>e.id==="convolution") &&
            effects.every((e,i)=>!branches[i].side && ["convolution","reverb","delay","chorus","detune"].includes(e.id))) {
          const norm=Math.hypot(...weights)||1;
          values[0]=Math.cos(wet*Math.PI/2);
          weights.forEach((w,i)=>values[i+1]=Math.sin(wet*Math.PI/2)*w/norm);
        }
        taps.forEach((param, i) => {
          if (immediate) param.value = values[i];
          else param.setTargetAtTime(values[i], ctx.currentTime, .006);
        });
      });
    } else through.connect(sum);
    latency += longest;
    for (const {id} of group) {
      if (inputs[id]) align(inputs[id], latency).connect(sum);
    }
    signal = sum;
  }
  function update(next, immediate = false) {
    equalizer?.update();
    for (const e of next.flat()) tails[e.id]?.select(e.preset);
    const amounts = Object.fromEntries(next.flat().map(e => [e.id, e.amount]));
    for (const mix of mixes) mix(amounts, immediate);
  }
  update(route, true);
  return { output: signal, tails, latency, warmup, tail, update, dispose() {
    for (const p of processors) p.dispose();
    for (const node of nodes) node.disconnect();
  } };
}

// Share one live rack across every note. The scheduler checks for changes
// once per tick. Amount sweeps use gain automation on the existing graph.
function createSynthRack(ctx, bus) {
  const factories={convolution:convolutionSlot,reverb:reverbSlot,delay:delaySlot};
  const slots={convolution:convolutionSlot(ctx),reverb:reverbSlot(ctx),delay:delaySlot(ctx)};
  const store=convolutionStore(ctx);
  let dirty=false,previousPosition={},releasePrevious,loadedCV;
  const inputs = { instrument: ctx.createGain(), transient: ctx.createGain(), noise: ctx.createGain() };
  // No graph traversal or allocation on unchanged scheduler ticks.
  const keys = synthRouting.modules.flatMap(({id, key}) => synthProcessors.has(id)
    ? [key, "synth.effects." + id + "Preset", "synth.effects." + id + "Wet"] : [key]);
  const editKeys=[...delayKeys,...convolutionKeys,...synthEq.keys];
  keys.push(...editKeys);
  const previous = [];
  let active, signature, levels, switchingUntil = 0;
  function mount(route, first) {
    const local = {};
    for (const [key, node] of Object.entries(inputs)) local[key] = node.connect(ctx.createGain());
    // Share tail processors only when their order is compatible in both
    // graphs. Keep Convolution first in priority, then Reverb and Delay.
    const position={},shared=[];
    for(const id of Object.keys(slots)){
      const at=route.findIndex(g=>g.some(e=>e.id===id));
      if(at<0)continue;
      position[id]=at;
      if(previousPosition[id]===undefined)continue;
      if(shared.some(other=>(at-position[other])*(previousPosition[id]-previousPosition[other])<0)){
        slots[id]=factories[id](ctx);
      }else shared.push(id);
    }
    previousPosition=position;
    const graph = buildSynthRoute(ctx, local, route, slots);
    const fade = ctx.createGain();
    fade.gain.value = first ? 1 : 0;
    graph.output.connect(fade).connect(bus);
    return { graph, fade, dispose() {
      for (const [key, node] of Object.entries(inputs)) node.disconnect(local[key]);
      graph.dispose();
      fade.disconnect();
    }};
  }
  function sync() {
    // Finish one handoff before reading the latest slider position. No
    // queue of obsolete presets, and no partially faded path cut short.
    if (ctx.currentTime < switchingUntil) return;
    if(releasePrevious)releasePrevious();
    let changed = !active || dirty;
    dirty=false;
    for (let i = 0; i < keys.length; i++) {
      const value = parameterState[keys[i]];
      if (value !== previous[i]) {
        previous[i] = value;
        changed = true;
      }
    }
    if (!changed) return;
    let next = readSynthRoute();
    const cv=next.flat().find(e=>e.id==="convolution");
    if(cv){
      const spec=convolutionSpec(ctx,cv.preset);
      if(store.peek(spec.key)){
        store.cancel();
        loadedCV={...cv};
      }else{
        // Keep playing the previous space until the replacement is ready.
        // Unrelated sliders and scheduled notes continue to work meanwhile.
        if(!store.failed(spec.key))store.load(spec).then(()=>{dirty=true;});
        if(loadedCV)Object.assign(cv,loadedCV);
        else next=next.map(group=>group.filter(e=>e!==cv)).filter(group=>group.length);
      }
    }else{store.cancel();loadedCV=null;}
    const key = next.map(group => group.map(e => e.id + (slots[e.id] ? "" : e.preset || "")).join("+")).join("/");
    const amountKey = next.flat().map(e => slots[e.id] ? e.preset + ":" + e.amount : e.amount).concat(editKeys.map(k=>parameterState[k])).join(",");
    if (key !== signature) {
      const old = active;
      active = mount(next, !old);
      if (old) {
        // Fill the oversampler and delay lines while muted. Anchor both
        // ramps explicitly so neither can start at the graph's creation.
        const start = ctx.currentTime + active.graph.latency + active.graph.warmup + .008;
        switchingUntil = start + .032;
        for(const [id,branch] of Object.entries(active.graph.tails)){
          const prior=old.graph.tails[id];
          if(prior && prior.select===branch.select){
            prior.handoff(start,switchingUntil,false);
            branch.handoff(start,switchingUntil,true);
          } else branch.activate();
        }
        old.fade.gain.setValueAtTime(1, start);
        active.fade.gain.setValueAtTime(0, start);
        old.fade.gain.linearRampToValueAtTime(0, switchingUntil);
        active.fade.gain.linearRampToValueAtTime(1, switchingUntil);
        const release=()=>{
          if(releasePrevious===release){releasePrevious=null;old.dispose();}
        };
        releasePrevious=release;
        afterAudioTime(ctx,switchingUntil+.005,release);
      }
      signature = key;
    } else if (amountKey !== levels || cv) active.graph.update(next);
    levels = amountKey;
  }
  return { inputs, sync, dispose() { releasePrevious?.(); active?.dispose(); } };
}

// One persistent stereo processor per rack. Both sides of a route
// transition read its output and crossfade their sends.
function liveEffectSlot(ctx,create){
  let refs=0,effect;
  function connect(input,index,tail){
    if(!effect)effect=create(index);
    const node=effect.node;
    const send=ctx.createGain(),output=ctx.createGain();
    send.gain.value=refs++ ? 0 : 1;
    input.connect(send).connect(effect.input);
    node.connect(output);
    return {output,latency:0,tail,select:effect.select,
      activate(){send.gain.value=1;},
      handoff(start,end,incoming){
        send.gain.setValueAtTime(incoming?0:1,start);
        send.gain.linearRampToValueAtTime(incoming?1:0,end);
      },
      dispose(){
        input.disconnect(send);
        send.disconnect();
        node.disconnect(output);
        output.disconnect();
        if (--refs===0) {
          if(effect.dispose)effect.dispose();
          else node.port.postMessage(null);
          effect.input.disconnect();
          node.disconnect();
          effect=null;
        }
      }
    };
  }
  return {connect};
}
