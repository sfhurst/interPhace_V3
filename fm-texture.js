// B1 P3 is shared. Only audible layers participate in either cache key.
function readSynthTexture(values) {
  const layers = DISPLAY_RECIPES["sP-b1-p3"].sliders.map(s => parameterState[s.key] ?? s.value);
  const [noiseSource, noiseAmount, transientSource, transientAmount] = layers;
  if (noiseSource && noiseAmount) Object.assign(values, { noiseSource, noiseAmount });
  if (transientSource && transientAmount) Object.assign(values, { transientSource, transientAmount });
}

// One synchronized buffer per pitch. Only enabled layers consume channels.
function synthLayers(patch) {
  const layers = ["instrument"];
  if (patch.transientSource) layers.push("transient");
  if (patch.noiseSource) layers.push("noise");
  return layers;
}
const addSynthTexture = (() => {
const TEXTURE_PRESETS = [
  { name: "Off", kind: "off" },

  // Continuous analog/media beds
  { name: "Tape", kind: "tape", hiss: 0.30, low: 0.70, flutter: 0.10, hp: 42, lp: 6500, level: 1.00 },
  { name: "Cassette", kind: "cassette", hiss: 0.62, low: 0.38, flutter: 0.20, hp: 210, lp: 7600, level: 1.12 },

  // Surface/media artifacts
  { name: "Clean Vinyl", kind: "vinyl", hiss: 0.035, low: 0.11, crackle: 0.00042, pop: 0.000010, rumble: 0.075, motorHum: 0.020, hp: 32, lp: 7200, level: 0.82 },
  { name: "Dirty Vinyl", kind: "worn", hiss: 0.18, low: 0.55, crackle: 0.0028, pop: 0.000070, rumble: 0.15, motorHum: 0.035, darkDip: 0.22, flutter: 0.14, hp: 42, lp: 6500, level: 0.92, dirtyTransient: 1.0 },
  { name: "Dust", kind: "dust", hiss: 0.14, low: 0.86, crackle: 0.0120, hp: 180, lp: 8200 },

  // Instrument-air textures
  { name: "Air", kind: "air", hiss: 0.94, low: 0.06, flutter: 0.04, hp: 2200, lp: 14500 },
  { name: "Breath", kind: "breath", hiss: 0.58, low: 0.42, breath: 0.34, flutter: 0.18, hp: 420, lp: 9000 },
];

const TRANSIENT_SOURCE_PRESETS = Object.freeze([
  { name: "Off", key: "off", duration: 0 },
  { name: "Hammer", key: "hammer", duration: 0.050 },
  { name: "Felt Hammer", key: "felt", duration: 0.120 },
  { name: "Key Click", key: "keyClick", duration: 0.035 },
  { name: "Brass Blow", key: "brassBlow", duration: 0.460 },
  { name: "Breath / Air", key: "breath", duration: 0.220 },
  { name: "Mallet / Strike", key: "mallet", duration: 0.150 },
  { name: "Needle Drop", key: "needleDrop", duration: 0.666 },
  { name: "Quiet Needle", key: "saturationPop", duration: 0.032 },
]);

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number(value) || 0));
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => ((state = (state * 1664525 + 1013904223) >>> 0) / 4294967296);
}
function scheduleTextureMacroEnvelope(param, now, patch, peak) {
  const env = patch;
  const mult = Math.max(0.01, Number(env.envMult ?? env.multiplier ?? env.timeMultiplier ?? 1) || 1);
  const attack = Math.max(0, Number(env.attack ?? env.attack1 ?? 0) || 0) * mult;
  const hold1 = Math.max(0, Number(env.hold1 ?? 0) || 0) * mult;
  const decay1 = Math.max(0, Number(env.decay1 ?? 0) || 0) * mult;
  const hold2 = Math.max(0, Number(env.hold2 ?? 0) || 0) * mult;
  const decay2 = Math.max(0, Number(env.decay2 ?? 0) || 0) * mult;
  const tonalSustain = Math.max(0, Math.min(1, Number(env.decayPercent / 100) || 0));

  // Texture follows the tonal envelope, but its body is slightly leaner and its
  // final decay is 18% faster so noise feels attached to the instrument rather
  // than hanging over the tone.
  const textureSustain = Math.pow(tonalSustain, 1.18);
  const textureDecay2 = decay2 * 0.82;

  const tAttack = now + attack;
  const tHold1 = tAttack + hold1;
  const tDecay1 = tHold1 + decay1;
  const tHold2 = tDecay1 + hold2;
  const tDecay2 = tHold2 + textureDecay2;

  param.cancelScheduledValues(now);
  param.setValueAtTime(0.0001, now);

  if (attack > 0) param.linearRampToValueAtTime(peak, tAttack);
  else param.setValueAtTime(peak, now);

  param.setValueAtTime(peak, tHold1);

  const sustainLevel = Math.max(0.0001, peak * textureSustain);
  if (decay1 > 0) param.linearRampToValueAtTime(sustainLevel, tDecay1);
  else param.setValueAtTime(sustainLevel, tHold1);

  param.setValueAtTime(sustainLevel, tHold2);

  if (textureDecay2 > 0) {
    param.exponentialRampToValueAtTime(0.0001, tDecay2);
  } else {
    param.setValueAtTime(0.0001, tHold2);
  }

  return Math.max(0.01, tDecay2 - now);
}
async function makeNoiseBuffer(ctx, presetIndex, midiNote, current) {
  const frames = ctx.length;
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const rnd = seededRandom(991 + presetIndex * 7919 + midiNote * 104729);
  const preset = TEXTURE_PRESETS[presetIndex] || TEXTURE_PRESETS[0];

  let low = 0;
  let rumble = 0;
  let breath = 0;
  let flutterPhase = rnd() * Math.PI * 2;

  const sr = ctx.sampleRate;
  const flutterRate =
    preset.kind === "cassette" ? 0.42 :
    preset.kind === "worn" ? 0.27 :
    preset.kind === "breath" ? 0.55 :
    0.21;

  // Yield during long patches so slider input and clock callbacks can run.
  let sliceStart = performance.now();
  for (let i = 0; i < frames; i++) {
    if (i && !(i % 32768) && performance.now() - sliceStart >= 5) {
      await new Promise(resolve => setTimeout(resolve, 0));
      if (!current()) return null;
      sliceStart = performance.now();
    }
    const white = rnd() * 2 - 1;

    // Smooth low-frequency bed. This is the "body" of media noise rather than
    // simply low-passing white noise after the fact.
    low += 0.018 * (white - low);

    // Very slow rumble for vinyl only.
    rumble += 0.0012 * (white - rumble);

    // Breath is correlated/noisy rather than static hiss.
    breath += 0.055 * (white - breath);

    let sample =
      white * Number(preset.hiss || 0) +
      low * Number(preset.low || 0);

    if (preset.rumble) {
      sample += rumble * preset.rumble * 4.0;
    }

    // Very quiet turntable/motor component for vinyl sources. Two low
    // harmonics keep it from reading as a pure test-tone hum.
    if (preset.motorHum) {
      const t = i / sr;
      sample += (
        Math.sin(Math.PI * 2 * 60 * t) * 0.72 +
        Math.sin(Math.PI * 2 * 120 * t) * 0.28
      ) * preset.motorHum;
    }

    if (preset.breath) {
      const shapedBreath = breath * (0.65 + 0.35 * Math.abs(white));
      sample = sample * (1 - preset.breath) + shapedBreath * preset.breath * 2.2;
    }

    // Sparse short surface events instead of single-sample impulses. Using a
    // short decaying burst avoids the digital "tick" quality.
    if (preset.crackle && rnd() < preset.crackle) {
      const polarity = rnd() < 0.5 ? -1 : 1;
      const dirtyBoost = preset.dirtyTransient ? 1.85 : 1.0;
      const burst = (0.32 + rnd() * 0.42) * dirtyBoost;
      data[i] += polarity * burst;
      if (i + 1 < frames) data[i + 1] += polarity * burst * 0.62;
      if (i + 2 < frames) data[i + 2] += polarity * burst * 0.34;
      if (i + 3 < frames) data[i + 3] += polarity * burst * 0.16;
      if (preset.dirtyTransient && i + 5 < frames) {
        data[i + 4] += polarity * burst * 0.08;
        data[i + 5] += polarity * burst * 0.035;
      }
    }

    // Rare, larger record pops. These are deliberately much sparser than the
    // low-level surface crackle.
    if (preset.pop && rnd() < preset.pop) {
      const polarity = rnd() < 0.5 ? -1 : 1;
      const popBoost = preset.dirtyTransient ? 1.75 : 1.0;
      const pop = (0.75 + rnd() * 0.70) * popBoost;
      const popLength = preset.dirtyTransient ? 22 : 12;
      const popDecay = preset.dirtyTransient ? 5.2 : 3.2;
      for (let n = 0; n < popLength && i + n < frames; n++) {
        data[i + n] += polarity * pop * Math.exp(-n / popDecay);
      }
    }

    // Tiny slow amplitude motion for tape/cassette/worn/breath. This is much
    // shallower than an audible tremolo and gives the texture life.
    if (preset.flutter) {
      flutterPhase += (Math.PI * 2 * flutterRate) / sr;
      const flutter = 1 + Math.sin(flutterPhase) * preset.flutter * 0.20;
      sample *= flutter;
    }

    // Limit individual bursts so a later pop cannot change a cached prefix.
    data[i] = clamp(data[i] + sample, -1, 1);
  }

  return buffer;
}


async function addNoise(ctx, inputNode, patch, midiNote, current) {
  const presetIndex = patch.noiseSource;
  const preset = TEXTURE_PRESETS[presetIndex];
  const amount = patch.noiseAmount / 100;
  const duration = ctx.length / ctx.sampleRate;
  const source = ctx.createBufferSource();
  const buffer = await makeNoiseBuffer(ctx, presetIndex, midiNote, current);
  if (!buffer) return {};
  source.buffer = buffer;

  const hp = ctx.createBiquadFilter();
  const lp = ctx.createBiquadFilter();
  hp.type = "highpass";
  lp.type = "lowpass";
  hp.Q.value = lp.Q.value = 0.42;
  hp.frequency.value = Number(preset.hp) || 90;
  lp.frequency.value = Number(preset.lp) || 7600;

  const env = ctx.createGain();
  const now = ctx.currentTime;
  const peak = amount * 0.105 * (Number(preset.level) || 1);
  const envelope = patch.curve ?? patch.noiseContour;
  if (envelope) {
    env.gain.setValueCurveAtTime(Float32Array.from(envelope, v => v * peak), now, patch.length);
  } else {
    scheduleTextureMacroEnvelope(env.gain, now, patch, peak);
  }
  source.connect(hp).connect(lp).connect(env);
  source.start(now);
  source.stop(now + duration);

  if (preset.darkDip) {
    // Dirty Vinyl can briefly lose clarity in the actual instrument, not just
    // in the added surface noise. This is coloration, never a volume dropout.
    const wornFilter = ctx.createBiquadFilter();
    wornFilter.type = "lowpass";
    wornFilter.Q.value = 0.35;
    wornFilter.frequency.setValueAtTime(ctx.sampleRate * .46, now);

    const rnd = seededRandom(44021 + midiNote * 131 + presetIndex * 997);
    let cursor = now + 0.35 + rnd() * 0.8;
    const endTime = now + duration;
    while (cursor < endTime) {
      if (rnd() < preset.darkDip) {
        const dipStart = cursor;
        const dipBottom = dipStart + 0.018 + rnd() * 0.025;
        const dipEnd = dipBottom + 0.055 + rnd() * 0.120;
        const cutoff = 18000 - amount * (16200 - rnd() * 2600);
        wornFilter.frequency.setValueAtTime(ctx.sampleRate * .46, dipStart);
        wornFilter.frequency.exponentialRampToValueAtTime(cutoff, dipBottom);
        wornFilter.frequency.exponentialRampToValueAtTime(ctx.sampleRate * .46, dipEnd);
      }
      cursor += 0.22 + rnd() * 0.75;
    }

    // Record wear belongs to the instrument. Its additive surface noise
    // can travel independently through the routing graph.
    inputNode = inputNode.connect(wornFilter);
  }
  return { instrument: inputNode, noise: env };
}

function noiseBuffer(ctx, duration, seed, color = 0) {
  const frames = Math.max(1, Math.ceil(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const rnd = seededRandom(seed);
  let low = 0;
  for (let i = 0; i < frames; i++) {
    const white = rnd() * 2 - 1;
    low += 0.035 * (white - low);
    data[i] = white * (1 - color) + low * color;
  }
  return buffer;
}

function connectNoise(ctx, out, config) {
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx, config.duration, config.seed, config.color || 0);
  let node = source;

  if (config.hp) {
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = config.hp;
    hp.Q.value = config.hpQ || 0.55;
    node.connect(hp);
    node = hp;
  }
  if (config.bp) {
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = config.bp;
    bp.Q.value = config.bpQ || 0.8;
    node.connect(bp);
    node = bp;
  }
  if (config.lp) {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = config.lp;
    lp.Q.value = config.lpQ || 0.55;
    node.connect(lp);
    node = lp;
  }

  const gain = ctx.createGain();
  const t = config.startTime;
  const peak = Math.max(0.0001, config.peak);
  gain.gain.setValueAtTime(0.0001, t);
  if (config.attack > 0) {
    gain.gain.linearRampToValueAtTime(peak, t + config.attack);
  } else {
    gain.gain.setValueAtTime(peak, t);
  }
  gain.gain.exponentialRampToValueAtTime(0.0001, t + config.duration);
  node.connect(gain).connect(out);
  source.start(t);
  source.stop(t + config.duration);
}

function addPitchedKnock(ctx, out, startTime, rootHz, volume, type = "triangle", duration = 0.035, ratio = 2.0) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  const startHz = clamp(rootHz * ratio, 90, 2400);
  const endHz = clamp(rootHz * Math.max(0.7, ratio * 0.68), 70, 1800);
  osc.frequency.setValueAtTime(startHz, startTime);
  osc.frequency.exponentialRampToValueAtTime(endHz, startTime + duration * 0.72);
  gain.gain.setValueAtTime(Math.max(0.0001, volume), startTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  osc.connect(gain).connect(out);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.005);
}


function addBrassBlowBody(ctx, out, startTime, rootHz, volume, duration, seed) {
  const osc = ctx.createOscillator();
  const bodyFilter = ctx.createBiquadFilter();
  const bodyGain = ctx.createGain();
  const rnd = seededRandom(seed ^ 0x5a17);

  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(rootHz, startTime);

  // This source began as an attempted bowed-string model but auditioned as a
  // useful brass-like mouth blow. Preserve its unstable onset and settling pitch.
  const catchTimes = [0, 0.018, 0.038, 0.065, 0.095, 0.125];
  catchTimes.forEach((dt, i) => {
    const cents = i === catchTimes.length - 1
      ? 0
      : (rnd() * 2 - 1) * (i < 3 ? 11 : 7);
    osc.detune.linearRampToValueAtTime(cents, startTime + dt);
  });

  const settleStart = startTime + 0.125;
  const settleEnd = startTime + duration;
  const vibratoRate = 5.2;
  const vibratoDepth = 5.0;
  const vibratoSteps = Math.max(8, Math.floor((duration - 0.125) * vibratoRate * 8));
  for (let i = 1; i <= vibratoSteps; i++) {
    const progress = i / vibratoSteps;
    const t = settleStart + (settleEnd - settleStart) * progress;
    const cents = Math.sin(progress * (duration - 0.125) * vibratoRate * Math.PI * 2) * vibratoDepth;
    osc.detune.linearRampToValueAtTime(cents, t);
  }

  bodyFilter.type = "lowpass";
  bodyFilter.frequency.setValueAtTime(clamp(rootHz * 7.5, 900, 5200), startTime);
  bodyFilter.frequency.exponentialRampToValueAtTime(clamp(rootHz * 5.2, 700, 3600), startTime + duration);
  bodyFilter.Q.value = 0.8;

  // Irregular pressure during the onset becomes smoother once the tone speaks.
  // These are authored gain points, not a clean LFO.
  const peak = Math.max(0.0001, volume * 0.30);
  bodyGain.gain.setValueAtTime(0.0001, startTime);
  bodyGain.gain.linearRampToValueAtTime(peak * 0.18, startTime + 0.018);
  bodyGain.gain.linearRampToValueAtTime(peak * 0.72, startTime + 0.050);
  bodyGain.gain.linearRampToValueAtTime(peak * 0.48, startTime + 0.078);
  bodyGain.gain.linearRampToValueAtTime(peak, startTime + 0.125);

  const tremRate = 7.0;
  const tremDepth = 0.13;
  const tremSteps = Math.max(10, Math.floor((duration - 0.125) * tremRate * 8));
  for (let i = 1; i <= tremSteps; i++) {
    const progress = i / tremSteps;
    const t = settleStart + (settleEnd - settleStart) * progress;
    const trem = 1 - tremDepth * 0.5 + Math.sin(progress * (duration - 0.125) * tremRate * Math.PI * 2) * tremDepth * 0.5;
    const tail = 1 - progress * 0.22;
    bodyGain.gain.linearRampToValueAtTime(Math.max(0.0001, peak * trem * tail), t);
  }
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(bodyFilter).connect(bodyGain).connect(out);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.01);
}



function addNeedleDrop(ctx, out, startTime, volume, seed) {
  const dustDuration = 0.450;
  const dustSource = ctx.createBufferSource();
  const dustBuffer = noiseBuffer(ctx, dustDuration, seed ^ 0x6d21, 0.91);
  const dustData = dustBuffer.getChannelData(0);
  const dustRnd = seededRandom(seed ^ 0xd057);

  // Same Dust texture character: sparse particulate static.
  for (let i = 0; i < dustData.length; i++) {
    if (dustRnd() < 0.0030) {
      const polarity = dustRnd() < 0.5 ? -1 : 1;
      const burst = 0.18 + dustRnd() * 0.28;
      dustData[i] += polarity * burst;
      if (i + 1 < dustData.length) dustData[i + 1] += polarity * burst * 0.55;
      if (i + 2 < dustData.length) dustData[i + 2] += polarity * burst * 0.28;
      if (i + 3 < dustData.length) dustData[i + 3] += polarity * burst * 0.12;
    }
  }

  dustSource.buffer = dustBuffer;
  const dustHp = ctx.createBiquadFilter();
  const dustLp = ctx.createBiquadFilter();
  const dustGain = ctx.createGain();
  dustHp.type = "highpass";
  dustHp.frequency.value = 90;
  dustHp.Q.value = 0.42;
  dustLp.type = "lowpass";
  dustLp.frequency.value = 5600;
  dustLp.Q.value = 0.42;

  // Turn the Dust up a little, then let it naturally disappear.
  const dustAttack = 0.315;
  const dustHold = 0.140;
  dustGain.gain.setValueAtTime(0.0001, startTime);
  dustGain.gain.linearRampToValueAtTime(volume * 0.18, startTime + dustAttack);
  dustGain.gain.setValueAtTime(volume * 0.18, startTime + dustAttack + dustHold);
  dustGain.gain.exponentialRampToValueAtTime(0.0001, startTime + dustDuration);

  dustSource.connect(dustHp).connect(dustLp).connect(dustGain).connect(out);

  // Very subtle short time-based echo: 34 ms, one quiet parallel repeat.
  const microDelay = ctx.createDelay(0.100);
  const microDelayGain = ctx.createGain();
  microDelay.delayTime.value = 0.034;
  microDelayGain.gain.value = 0.16;
  dustGain.connect(microDelay).connect(microDelayGain).connect(out);

  dustSource.start(startTime);
  dustSource.stop(startTime + dustDuration);
}


function addNeedleScratch(ctx, out, startTime, volume, seed) {
  const amount = 0.28;
  const attack = 0.115;
  const hold = 0.100;
  const decay = 0.180;
  const duration = attack + hold + decay;
  const tone = 4950;
  const roughness = 1.00;
  const movement = 0.35;
  const pan = 0.21;

  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx, duration, seed ^ 0x7331, 0.30 + roughness * 0.45);

  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = 0.35 + roughness * 1.2;
  bp.frequency.setValueAtTime(tone, startTime);
  bp.frequency.linearRampToValueAtTime(
    tone * (0.80 + movement * 0.25),
    startTime + Math.max(0.020, duration * 0.50)
  );
  bp.frequency.linearRampToValueAtTime(
    tone * (0.90 + movement * 0.12),
    startTime + duration
  );

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(volume * amount, startTime + attack);
  gain.gain.setValueAtTime(volume * amount, startTime + attack + hold);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
  if (panner.pan) panner.pan.value = pan;

  source.connect(bp).connect(gain).connect(panner).connect(out);
  source.start(startTime);
  source.stop(startTime + duration);
}
function addChosenClick(ctx, out, startTime, volume, seed, variant) {
  // Audition bank is intentionally hot so character is easy to judge.
  volume = volume * 6.0;
  const alternate = variant > 10;
  const scale = alternate ? 1.08 : 1.0;
  if (variant === 9) {
    // Midrange snap with a short body.
    connectNoise(ctx, out, {
      duration: 0.015, seed, color: 0.22, hp: 500, bp: alternate ? 1750 : 2300,
      bpQ: 0.70, lp: 7200, peak: volume * 0.32 * scale, attack: 0, startTime,
    });
    connectNoise(ctx, out, {
      duration: 0.045, seed: seed ^ 0x9292, color: 0.70, hp: 120, lp: 2800,
      peak: volume * 0.08, attack: 0.004, startTime: startTime + 0.006,
    });
  } else {
    // Low wood/plastic contact.
    connectNoise(ctx, out, {
      duration: alternate ? 0.030 : 0.022, seed, color: 0.62,
      hp: 180, bp: alternate ? 850 : 1150, bpQ: 0.62, lp: 4200,
      peak: volume * 0.30 * scale, attack: 0.002, startTime,
    });
    addPitchedKnock(ctx, out, startTime, alternate ? 150 : 190, volume * 0.09, "sine", 0.045, 0.82);
  }
}

function addNeedleDropClicks(ctx, out, startTime, volume, seed) {
  const spacing = 0.016;
  const repeatLevel = 0.89;
  const pans = [0.59, -0.26];

  for (let n = 0; n < 2; n++) {
    const t = startTime + n * spacing;
    const hitVolume = volume * (n === 0 ? 1 : repeatLevel) * 6.0;

    // Click 33 noise: user-finalized darker color 0.72.
    const bus = ctx.createGain();
    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    if (panner.pan) panner.pan.value = pans[n];
    bus.connect(panner).connect(out);

    connectNoise(ctx, bus, {
      duration: 0.014,
      seed: seed ^ (n * 0x3311),
      color: 0.72,
      hp: 260,
      lp: 4300,
      peak: hitVolume * 0.22,
      attack: 0.001,
      startTime: t,
    });

    // User-finalized tone gain 0.20; remaining Click 33 tone values unchanged.
    addPitchedKnock(ctx, bus, t, 62, hitVolume * 0.20, "sine", 0.055, 0.68);
  }
}

function addSaturationPop(ctx, out, startTime, volume) {
  // Intentional test transient: this recreates the former saturation/DC-blocker
  // onset as a short source, without retaining that fault in Saturation itself.
  const step = ctx.createConstantSource();
  const dcBlock = ctx.createBiquadFilter();
  const lowpass = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  const end = startTime + 0.032;

  step.offset.value = 0.69;
  dcBlock.type = "highpass";
  dcBlock.frequency.value = 12;
  dcBlock.Q.value = 0.5;
  lowpass.type = "lowpass";
  lowpass.frequency.value = 11000;
  lowpass.Q.value = 0.5;
  // 50% now matches Build 532's full-scale audition level; the upper half
  // is available when the source needs to sit louder in a mix.
  gain.gain.setValueAtTime(Math.max(0.0001, volume * 1.44), startTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  step.connect(dcBlock).connect(lowpass).connect(gain).connect(out);
  step.start(startTime);
  step.stop(end + 0.002);
}


function addChosenRepeatingClick(ctx, out, startTime, volume, seed, variant) {
  const local = variant - 20;           // 1..20
  const baseVariant = local;            // reuse Click 01..20 timbre families
  const rnd = seededRandom(seed ^ (variant * 15401));

  // Alternate 2 and 3 strikes, with a broad range of very short spacings.
  const repeats = (local % 3 === 0 || local % 5 === 0) ? 3 : 2;
  const spacingTable = [
    0.008, 0.011, 0.014, 0.017, 0.020,
    0.023, 0.026, 0.030, 0.034, 0.038,
    0.010, 0.013, 0.016, 0.019, 0.022,
    0.025, 0.029, 0.033, 0.037, 0.042
  ];
  const spacing = spacingTable[local - 1];

  for (let n = 0; n < repeats; n++) {
    // Small natural variation so repeated contacts do not sound copy/pasted.
    const jitter = n === 0 ? 0 : (rnd() - 0.5) * 0.002;
    const hitVolume = n === 0 ? volume : volume * (0.82 + rnd() * 0.14);
    addChosenClick(
      ctx, out,
      startTime + n * spacing + jitter,
      hitVolume,
      seed ^ (n * 0x3311),
      baseVariant
    );
  }
}

async function addTransient(ctx, patch, midiNote) {
  const preset = TRANSIENT_SOURCE_PRESETS[patch.transientSource];
  const volume = patch.transientAmount / 100;
  // The contact belongs to the first stroke only. Respect leading rests,
  // silent drawings and a gate that crops the attack out of the cached note.
  let startTime = 0;
  let end = patch.length;
  if (patch.curve) {
    const first = patch.curve.findIndex(v => v > 0);
    if (first < 0) return;
    const spacing = patch.length / (patch.curve.length - 1);
    startTime = Math.max(0, first - 1) * spacing;
    if (startTime >= ctx.length / ctx.sampleRate) return;
    const rest = patch.curve.findIndex((v, i) => i > first && !v);
    if (rest >= 0) end = rest * spacing;
  }
  const midi = Number.isFinite(Number(midiNote)) ? Number(midiNote) : 60;
  const rootHz = 440 * Math.pow(2, (midi - 69) / 12);
  const out = ctx.createGain();
  const seed = 1709 + midi * 101 + preset.key.length * 7919 + (patch.needleVariant || 0) * 104729;

  switch (preset.key) {
    case "hammer":
      // Hammer now uses the exact Click 22 audition sound.
      addChosenRepeatingClick(ctx, out, startTime, volume, seed, 22);
      break;
    case "felt":
      // Felt Hammer now uses the exact Click 12 audition sound.
      addChosenClick(ctx, out, startTime, volume, seed, 12);
      break;
    case "keyClick":
      // Key Click now uses the exact Click 09 audition sound.
      addChosenClick(ctx, out, startTime, volume, seed, 9);
      break;
    case "brassBlow":
      // Build 83's attempted bow became a useful breathy brass-like articulation.
      // Preserve it intentionally as Brass Blow rather than discarding the sound.
      connectNoise(ctx, out, {
        duration: preset.duration, seed, color: 0.40, hp: 260,
        bp: clamp(rootHz * 3.8, 850, 4600), bpQ: 0.72, lp: 7200,
        peak: volume * 0.19, attack: 0.010, startTime,
      });
      addBrassBlowBody(ctx, out, startTime, rootHz, volume, preset.duration, seed);
      break;

    case "breath":
      connectNoise(ctx, out, {
        duration: preset.duration, seed, color: 0.16, hp: 900, bp: 3200, bpQ: 0.55, lp: 11500,
        peak: volume * 0.20, attack: 0.025, startTime,
      });
      break;

    case "needleDrop": {
      // Render the accepted Dust + Click 33 composite and replay it -3 semitones.
      // Playback rate changes pitch and speed together, like pitching a sample.
      const shiftRate = Math.pow(2, -3 / 12);
      // Resolve the pitched composite before starting the parent render.
      const offline = new OfflineAudioContext(1, Math.ceil(ctx.sampleRate * .56), ctx.sampleRate);
      addNeedleDrop(offline, offline.destination, 0, volume, seed);
      addNeedleDropClicks(offline, offline.destination, 0, volume * 2, seed ^ 0x33ad);
      addNeedleScratch(offline, offline.destination, 0, volume, seed);
      const shifted = ctx.createBufferSource();
      shifted.buffer = await offline.startRendering();
      shifted.playbackRate.value = shiftRate;
      shifted.connect(out);
      shifted.start(startTime);
      break;
    }
    case "saturationPop":
      addSaturationPop(ctx, out, startTime, volume);
      break;
    case "mallet":
      // Physical contact plus a note-relative resonant body. This is the useful
      // "kur-thump" character from the earlier Needle Drop experiment.
      connectNoise(ctx, out, {
        duration: 0.014, seed: seed ^ 0x1837, color: 0.34, hp: 900, lp: 6500,
        peak: volume * 0.16, attack: 0.001, startTime,
      });
      addPitchedKnock(ctx, out, startTime, rootHz, volume * 0.44, "sine", 0.105, 0.72);
      addPitchedKnock(ctx, out, startTime, rootHz, volume * 0.17, "triangle", 0.060, 1.12);
      connectNoise(ctx, out, {
        duration: 0.105, seed: seed ^ 0x4a91, color: 0.88, hp: 45, lp: 850,
        peak: volume * 0.16, attack: 0.003, startTime: startTime + 0.004,
      });
      break;
  }

  // Each transient has its own attack. Do not bury a short strike under
  // the carrier's slow attack. Taper it before the first rest.

  end = Math.min(end, startTime + preset.duration);
  const release = ctx.createGain();
  release.gain.setValueAtTime(1, end - Math.min(.012, (end - startTime) / 4));
  release.gain.linearRampToValueAtTime(0, end);
  return out.connect(release);
}

return async function addSynthTexture(ctx, input, patch, midi, current) {
  const transient = patch.transientSource ? await addTransient(ctx, patch, midi) : null;
  const stems = patch.noiseSource && current()
    ? await addNoise(ctx, input, patch, midi, current) : { instrument: input };
  stems.transient = transient;
  const layers = synthLayers(patch);
  const merge = ctx.createChannelMerger(layers.length);
  layers.forEach((key, i) => stems[key]?.connect(merge, 0, i));
  return merge;
};
})();
