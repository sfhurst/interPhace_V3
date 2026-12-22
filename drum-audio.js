// The bank and cold-start fallback render the same mono voice at 48 kHz.
// Only the short texture changes between variants. The body always starts at phase zero.
function renderKickSamples(data, settings, strength, variant) {
  const [pitch, punch, sweepMs, decayMs, tone, noise, shape, trimDb = 0] = settings;
  const rate = 48000, step = 2 * Math.PI / rate;
  const k = tone / 100, n = noise / 100, s = shape / 100;
  const duration = decayMs / 1000, end = Math.round(duration * rate);
  // Ease Punch above the body when the requested frequencies would cross.
  const delta = punch - pitch;
  const bend = delta >= 24 ? delta : 24 * Math.exp((delta - 24) / 24);
  const drive = 1 + s * s * 7, driveScale = Math.tanh(drive);
  const attackLevel = Math.sqrt(strength);
  const slow = 1 - Math.exp(-step * (180 + 100 * n));
  const fast = 1 - Math.exp(-step * (750 + 850 * n));
  let phase = 0, beater = 0, tip = 0, low = 0, high = 0, power = 0;
  let seed = variant ? 0x27ab491b : 175;

  for (let i = 0; i < end; i++) {
    const t = i / rate, x = t / duration;
    const frequency = pitch + bend * Math.exp(-3.45 * t * 1000 / sweepMs);
    const envelope = (1 - Math.exp(-t / .00085)) * Math.exp(-3.75 * x - 3 * x * x)
      * Math.min(1, (1 - x) * 16);
    let body = Math.sin(phase);
    if (s) {
      body += s * .32 * Math.sin(2 * phase) * Math.exp(-t / .075);
      const taper = Math.exp(-1.25 * x);
      body = Math.tanh(body * drive * (.78 + .22 * strength) * taper) / (driveScale * taper);
    }

    let attack = 0;
    if (k) {
      attack = (.65 * Math.sin(beater) * Math.exp(-t / .013)
        + .09 * k * Math.sin(tip) * Math.exp(-t / .0035)) * k * (1 - Math.exp(-t / .00038));
      beater += step * (92 + 42 * k + (95 + 125 * k) * Math.exp(-t / .0038));
      tip += step * (820 + 3400 * k) * (.44 + .56 * Math.exp(-t / .002));
    }
    if (n) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const white = seed / 2147483648 - 1;
      low += slow * (white - low);
      high += fast * (white - high);
      attack += (high - low) * .45 * n * (1 - Math.exp(-t / .0003)) * Math.exp(-t / (.002 + .004 * n));
    }
    const y = body * envelope + attack * attackLevel * Math.min(1, (1 - x) * 10);
    data[i] = y;
    power += y * y;
    phase += step * frequency;
  }

  // Calibrate energy before applying preset trim. Strength stays continuous
  // when playback selects the next velocity layer.
  const gain = strength * Math.sqrt(rate * .008 * (duration / .35) ** .48 / power) * 10 ** (trimDb / 20);
  // Very short, hard custom settings can exceed full scale. Leave the
  // factory range untouched and round off only the highest peaks.
  for (let i = 0; i < end; i++) {
    const sample = data[i] * gain;
    const excess = Math.abs(sample) - .92;
    data[i] = excess <= 0 ? sample : Math.sign(sample) * (.92 + .07 * Math.tanh(excess / .07));
  }
}

function kickBuffer(settings, strength, variant) {
  const buffer = new AudioBuffer({numberOfChannels: 1, length: drumBankFrames(0, settings), sampleRate: 48000});
  renderKickSamples(buffer.getChannelData(0), settings, strength, variant);
  return buffer;
}

function scheduleKickVoice(ctx, destination, startTime, strength, settings, track) {
  const source = ctx.createBufferSource();
  const sample = drumSample(strength);
  source.buffer = kickBuffer(settings, (1 + Math.floor(sample.index / 2)) / 4, sample.index % 2);
  destination.gain.value = sample.gain;
  source.connect(destination);
  track(source);
  source.start(startTime);
}

// Reuse the current curve for each voice instead of rebuilding it per hit.
const drumShapeCurves = new Map();
function drumShapeCurve(shape, driveRange) {
  const previous = drumShapeCurves.get(driveRange);
  if (previous?.shape === shape) return previous.curve;
  const drive = 1 + shape * driveRange;
  const curve = new Float32Array(1024);
  const norm = Math.tanh(drive);
  for (let index = 0; index < curve.length; index++) {
    const input = index * 2 / (curve.length - 1) - 1;
    curve[index] = Math.tanh(input * drive) / norm;
  }
  drumShapeCurves.set(driveRange, { shape, curve });
  return curve;
}

function makeNoiseBuffer(ctx, seconds, random = Math.random) {
  const length = Math.max(1, Math.ceil(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = random() * 2 - 1;
  return buffer;
}

// Keep the original snare graph. Capture its dry and shaped paths from
// the same noise realization so the first few Shape ticks can blend cleanly.
// Milliseconds of hidden decay and raised-sine fade, interpolated between auditions.
function snareBrush(value = 0) {
  if (!value) return null;
  const x = value / 25;
  const i = Math.min(3, Math.floor(x));
  const interpolate = a => a[i] + (a[i + 1] - a[i]) * (x - i);
  const delay = interpolate([0, 15, 25, 35, 45]);
  const fade = interpolate([0, 18, 30, 45, 60]);
  const level = .355 ** Math.min(1, x);
  return {delay, fade, level};
}

let drumShaperFrames;
async function renderShapedBank(index, settings, frames, current) {
  const snare = index === 1;
  const brush = snare && snareBrush(settings[7]);
  // Trim only complete silent frames. Keep the fade and level measurement
  // on the original waveform, then pad the end to preserve bank length.
  const trimFrames = brush ? Math.floor(brush.delay * 48) : 0;
  const blend = Math.min(1, settings[6] / 5);
  const soften = snare && Math.max(0, 1 - settings[1] / 50);
  if (blend && drumShaperFrames === undefined) {
    drumShaperFrames = await measureShaperFrames(48000, "2x");
  }
  const delay = blend ? drumShaperFrames : 0;
  const buffers = [], levels = [];
  let reference = 0;
  for (let i = 0; i < 8; i++) {
    if (!current()) return;
    const strength = (1 + (i >> 1)) / 4;
    const ctx = new OfflineAudioContext(blend ? 2 : 1, frames + delay, 48000);
    const output = blend ? ctx.createChannelMerger(2) : ctx.destination;
    if (blend) output.connect(ctx.destination);
    // Repeatable pairs keep timbre consistent during edits and WAV export.
    let seed = 1831 + i * 99973;
    const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
    drumVoices[index](ctx, output, 0, strength, settings, () => {}, random);
    const rendered = await ctx.startRendering();
    const dry = rendered.getChannelData(0);
    const wet = blend ? rendered.getChannelData(1) : null;
    const buffer = ctx.createBuffer(1, frames, 48000);
    const pcm = buffer.getChannelData(0);
    let power = 0, dryPower = 0;
    for (let j = 0; j < frames; j++) {
      dryPower += dry[j] * dry[j];
      let sample = wet ? dry[j] * (1 - blend) + wet[j + delay] * blend : dry[j];
      if (soften && j < 576) sample *= snareAttack(soften, j / 576);
      if (brush && j < (brush.delay + brush.fade) * 48) {
        const phase = Math.max(0, (j / 48 - brush.delay) / brush.fade);
        sample *= Math.sin(phase * Math.PI / 2) ** 2;
      }
      pcm[j] = sample;
      power += sample * sample;
    }
    if (trimFrames) pcm.copyWithin(0, trimFrames).fill(0, frames - trimFrames);
    if (i >= 6) reference += Math.sqrt(dryPower) / 2;
    levels.push(power ? strength / Math.sqrt(power) : 0);
    buffers.push(buffer);
  }
  // Normalize against the unshaped full hits, preserving the relative
  // strength of all four velocity layers and keeping silent patches silent.
  let peak = 0;
  buffers.forEach((buffer, i) => {
    const pcm = buffer.getChannelData(0);
    // Bound compensation for very short tails and noise-only settings.
    const gain = brush ? Math.min(128, reference * levels[i] * brush.level) : reference * levels[i];
    for (let j = 0; j < frames; j++) {
      pcm[j] *= gain;
      peak = Math.max(peak, Math.abs(pcm[j]));
    }
  });
  if (peak > .99) {
    for (const buffer of buffers) {
      const pcm = buffer.getChannelData(0);
      for (let j = 0; j < frames; j++) pcm[j] *= .99 / peak;
    }
  }
  return buffers;
}

function snareAttack(amount, position) {
  return 1 - .95 * amount * (1 - position) ** 1.4;
}

function scheduleSnareVoice(ctx, destination, startTime, strength, settings, track, bankRandom) {
  const [bodyAmount, snapAmount, noiseAmount, toneAmount, decayAmount, ringAmount, shapeAmount] = settings;

  const bodyMacro = Math.max(0, Math.min(1, (Number(bodyAmount) || 0) / 100));
  const snap = Math.max(0, Math.min(1, (Number(snapAmount) || 0) / 100));
  const noiseMacro = Math.max(0, Math.min(1, (Number(noiseAmount) || 0) / 100));
  const tone = Math.max(0, Math.min(1, (Number(toneAmount) || 0) / 100));
  const decay = Math.max(0, Math.min(1, (Number(decayAmount) || 0) / 100));
  const ring = Math.max(0, Math.min(1, (Number(ringAmount) || 0) / 100));
  const shape = Math.max(0, Math.min(1, (Number(shapeAmount) || 0) / 100));

  // INIT maps exactly to the legacy snare:
  // 1850 Hz / Q .7 noise, .64 peak, 135 ms noise decay,
  // triangle body 185 -> 145 Hz in 70 ms, .22 peak, 90 ms body decay.
  const noiseCenter = 850 + tone * 2000;              // tone 50 -> 1850 Hz
  const noiseQ = 0.45 + tone * 0.50;                  // tone 50 -> .70
  const noiseDecay = 0.060 + decay * 0.150;           // decay 50 -> 135 ms
  const bodyStartHz = 135 + bodyMacro * 100;           // body 50 -> 185 Hz
  const bodyEndHz = 105 + bodyMacro * 80;              // body 50 -> 145 Hz
  const bodySweep = 0.045 + decay * 0.050;             // decay 50 -> 70 ms
  const bodyDecay = 0.050 + decay * 0.080;             // decay 50 -> 90 ms

  const snareBus = ctx.createGain();

  if (bankRandom) {
    snareBus.connect(destination);
    if (shape) {
      const shaper = ctx.createWaveShaper();
      const makeup = ctx.createGain();
      shaper.curve = drumShapeCurve(shape, 4);
      shaper.oversample = "2x";
      makeup.gain.value = 1 / (1 + shape * .30);
      snareBus.connect(shaper).connect(makeup).connect(destination, 0, 1);
    }
  } else {
    // Cold start only. Avoid oversampling delay until the bank is ready.
    let output = snareBus;
    if (shape) {
      const shaper = ctx.createWaveShaper();
      const drive = 1 + 4 * shape;
      const blend = Math.min(1, shape * 20);
      shaper.curve = drumShapeCurve(shape, 4).map((y, i, curve) =>
        (1 - blend) * (2 * i / (curve.length - 1) - 1) + blend * y * Math.tanh(drive) / drive);
      output = output.connect(shaper);
    }
    if (snap < .5) {
      const attack = ctx.createGain();
      const curve = Float32Array.from({length: 65}, (_, i) => snareAttack(1 - 2 * snap, i / 64));
      attack.gain.setValueCurveAtTime(curve, startTime, .012);
      output = output.connect(attack);
    }
    const brush = snareBrush(settings[7]);
    if (brush) {
      const gate = ctx.createGain();
      const gain = Math.min(12, brush.level * Math.exp((brush.delay + brush.fade * .45) / (noiseDecay * 120)));
      gate.gain.value = 0;
      const curve = Float32Array.from({length: 65}, (_, i) => gain * Math.sin(Math.PI * i / 128) ** 2);
      gate.gain.setValueCurveAtTime(curve, startTime + brush.delay / 1000, brush.fade / 1000);
      output = output.connect(gate);
    }
    output.connect(destination);
  }

  // Wire/noise layer.
  if (noiseMacro > 0.0001) {
    const noise = ctx.createBufferSource();
    const noiseFilter = ctx.createBiquadFilter();
    const noiseGain = ctx.createGain();
    const noiseLength = Math.max(0.16, noiseDecay + 0.025);

    noise.buffer = makeNoiseBuffer(ctx, noiseLength, bankRandom);
    noiseFilter.type = "bandpass";
    noiseFilter.frequency.setValueAtTime(noiseCenter, startTime);
    noiseFilter.Q.setValueAtTime(noiseQ, startTime);

    const noisePeak = 0.64 * strength * noiseMacro;
    noiseGain.gain.setValueAtTime(0.0001, startTime);
    noiseGain.gain.exponentialRampToValueAtTime(Math.max(0.0002, noisePeak), startTime + 0.0015);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, startTime + noiseDecay);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(snareBus);
    track(noise);
    noise.start(startTime);
    noise.stop(startTime + noiseLength);
  }

  // Pitched shell/body layer.
  if (bodyMacro > 0.0001) {
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = "triangle";
    body.frequency.setValueAtTime(bodyStartHz, startTime);
    body.frequency.exponentialRampToValueAtTime(bodyEndHz, startTime + bodySweep);
    bodyGain.gain.setValueAtTime(0.0001, startTime);
    bodyGain.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.44 * bodyMacro * strength), startTime + 0.001);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, startTime + bodyDecay);
    body.connect(bodyGain);
    bodyGain.connect(snareBus);
    track(body);
    body.start(startTime);
    body.stop(startTime + bodyDecay + 0.010);
  }

  // Snap layer. At INIT 50 it contributes zero so the legacy sound is exact.
  const snapExtra = Math.max(0, (snap - 0.5) * 2);
  if (snapExtra > 0.0001) {
    const snapNoise = ctx.createBufferSource();
    const snapHP = ctx.createBiquadFilter();
    const snapGain = ctx.createGain();
    snapNoise.buffer = makeNoiseBuffer(ctx, 0.018, bankRandom);
    snapHP.type = "highpass";
    snapHP.frequency.setValueAtTime(3500 + tone * 4500, startTime);
    snapGain.gain.setValueAtTime(0.0001, startTime);
    snapGain.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.16 * snapExtra * strength), startTime + 0.0008);
    snapGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.012);
    snapNoise.connect(snapHP);
    snapHP.connect(snapGain);
    snapGain.connect(snareBus);
    track(snapNoise);
    snapNoise.start(startTime);
    snapNoise.stop(startTime + 0.018);
  }

  // Ring layer. INIT = 0.
  if (ring > 0.0001) {
    const ringOsc = ctx.createOscillator();
    const ringGain = ctx.createGain();
    const ringHz = 155 + bodyMacro * 115;
    const ringDecay = 0.070 + decay * 0.220;
    ringOsc.type = "sine";
    ringOsc.frequency.setValueAtTime(ringHz, startTime);
    ringGain.gain.setValueAtTime(0.0001, startTime);
    ringGain.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.16 * ring * strength), startTime + 0.002);
    ringGain.gain.exponentialRampToValueAtTime(0.0001, startTime + ringDecay);
    ringOsc.connect(ringGain);
    ringGain.connect(snareBus);
    track(ringOsc);
    ringOsc.start(startTime);
    ringOsc.stop(startTime + ringDecay + 0.012);
  }
}

const HAT_CHOKE_SECONDS = .003;

function hatTail(settings) {
  const open = (settings[7] ?? 0) / 100;
  return .8 * open ** 1.4;
}

function scheduleHatVoice(ctx, destination, startTime, strength, settings, track, bankRandom) {
  const extra = hatTail(settings);
  const [toneAmount, metalAmount, noiseAmount, clickAmount, ringAmount, decayMs, shapeAmount] = settings;

  const tone = Math.max(0, Math.min(1, (Number(toneAmount) || 0) / 100));
  const metal = Math.max(0, Math.min(1, (Number(metalAmount) || 0) / 100));
  const noiseMix = Math.max(0, Math.min(1, (Number(noiseAmount) || 0) / 100));
  const click = Math.max(0, Math.min(1, (Number(clickAmount) || 0) / 100));
  const ring = Math.max(0, Math.min(1, (Number(ringAmount) || 0) / 100));
  const decay = Math.max(0.008, Math.min(0.140, (Number(decayMs) || 32) / 1000));
  const shape = Math.max(0, Math.min(1, (Number(shapeAmount) || 0) / 100));

  const hatBus = ctx.createGain();
  const masterGain = ctx.createGain();

  // Final post-sum transient envelope. Do the timing math before playback:
  // 1.6 ms is ~71 samples at 44.1 kHz, long enough to suppress a discontinuity
  // while remaining far below even the shortest 8 ms CHH decay.
  const masterAttack = 0.0016;
  hatBus.gain.value = 10 ** ((settings[8] ?? 0) / 20);
  masterGain.gain.setValueAtTime(0.0001, startTime);
  masterGain.gain.linearRampToValueAtTime(1, startTime + masterAttack);

  // Tone controls spectral center across the active layers.
  // 50 is neutral and maps the noise layer to the original 7.2 kHz HPF.
  // Preserve INIT at the midpoint and the original endpoints.
  const noiseHighpass = tone <= .5 ? 4200 + tone * 6000 : 7200 + (tone - .5) * 8000;

  if (bankRandom || !shape) masterGain.connect(destination);
  if (shape) {
    const shaper = ctx.createWaveShaper();
    if (bankRandom) {
      shaper.curve = drumShapeCurve(shape, 5);
      shaper.oversample = "2x";
      masterGain.connect(shaper).connect(destination, 0, 1);
    } else {
      // Cold start: match the small-signal slope without adding latency.
      const drive = 1 + 5 * shape;
      shaper.curve = drumShapeCurve(shape, 5).map(v => v * Math.tanh(drive) / drive);
      masterGain.connect(shaper).connect(destination);
    }
  }
  hatBus.connect(masterGain);

  // 1) Noise body. INIT reproduces the original CHH exactly in architecture:
  // 45 ms source, 7.2 kHz HPF, 0.30 peak, 1.6 ms attack, 32 ms decay.
  if (noiseMix > 0.0001) {
    const noise = ctx.createBufferSource();
    const highpass = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const noiseDecay = decay + extra;
    const sourceLength = Math.max(0.045, noiseDecay + 0.013);
    noise.buffer = makeNoiseBuffer(ctx, sourceLength, bankRandom);

    highpass.type = "highpass";
    highpass.frequency.setValueAtTime(noiseHighpass, startTime);
    if (extra) highpass.frequency.exponentialRampToValueAtTime(
      noiseHighpass * (1 - .45 * extra), startTime + noiseDecay * .45);
    highpass.Q.setValueAtTime(0.6 + metal * 0.5, startTime);

    const peak = 0.30 * strength * noiseMix;
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), startTime + 0.0016);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + noiseDecay);

    noise.connect(highpass);
    highpass.connect(gain);
    gain.connect(hatBus);
    track(noise);
    noise.start(startTime);
    noise.stop(startTime + sourceLength);
  }

  // 2) Metallic inharmonic cluster. Independent from Noise.
  if (metal > 0.0001) {
    const base = 3900 + tone * 5200;
    const ratios = [1.00, 1.29, 1.58, 1.93, 2.31, 2.73];
    const metalBus = ctx.createGain();
    const metalHP = ctx.createBiquadFilter();
    const metalGain = ctx.createGain();

    metalHP.type = "highpass";
    metalHP.frequency.setValueAtTime(Math.max(2800, 3600 + tone * 4200), startTime);
    metalHP.Q.setValueAtTime(0.55 + metal * 0.9, startTime);

    const metalDecay = Math.max(0.006, Math.min(0.110, decay * (0.62 + metal * 0.34))) + extra * .66;
    const metalPeak = Math.max(0.0002, strength * metal * (0.18 + .11 * metal));
    metalGain.gain.setValueAtTime(0.0001, startTime);
    metalGain.gain.exponentialRampToValueAtTime(metalPeak, startTime + 0.0020);
    metalGain.gain.exponentialRampToValueAtTime(0.0001, startTime + metalDecay);

    ratios.forEach((ratio, index) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = index % 2 === 0 ? "square" : "triangle";
      // Compress only the upper partials so they never pile up at 19 kHz.
      const hz = base * ratio;
      const pitch = hz <= 15000 ? hz : 15000 + 4000 * (1 - Math.exp((15000 - hz) / 4000));
      osc.frequency.setValueAtTime(pitch, startTime);
      if (extra) osc.frequency.exponentialRampToValueAtTime(
        pitch * (1 - extra * (.012 + .004 * index)), startTime + metalDecay);
      oscGain.gain.value = 0.16 * (1 - index * 0.08);
      osc.connect(oscGain);
      oscGain.connect(metalBus);
      const stagger = index * 0.00012;
      track(osc, startTime + stagger);
      osc.start(startTime + stagger);
      osc.stop(startTime + metalDecay + 0.012);
    });

    metalBus.connect(metalHP);
    metalHP.connect(metalGain);
    metalGain.connect(hatBus);
  }

  // 3) Click transient. Extremely short, useful for needle-tight digital hats.
  if (click > 0.0001) {
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    const clickHP = ctx.createBiquadFilter();

    clickOsc.type = "triangle";
    clickOsc.frequency.setValueAtTime(5000 + tone * 9000, startTime);
    clickOsc.frequency.exponentialRampToValueAtTime(2200 + tone * 3500, startTime + 0.004);

    clickHP.type = "highpass";
    clickHP.frequency.setValueAtTime(4200 + tone * 6800, startTime);
    clickHP.Q.setValueAtTime(0.5, startTime);

    const clickDecay = 0.0022 + click * 0.0048;
    const clickPeak = Math.max(0.0002, strength * click * (.075 + .10 * click));
    clickGain.gain.setValueAtTime(0.0001, startTime);
    clickGain.gain.exponentialRampToValueAtTime(clickPeak, startTime + 0.0009);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, startTime + clickDecay);

    clickOsc.connect(clickHP);
    clickHP.connect(clickGain);
    clickGain.connect(hatBus);
    track(clickOsc);
    clickOsc.start(startTime);
    clickOsc.stop(startTime + clickDecay + 0.004);
  }

  // 4) Ring body. Short resonant struck-metal layer with its own envelope.
  if (ring > 0.0001) {
    const ringOscA = ctx.createOscillator();
    const ringOscB = ctx.createOscillator();
    const ringGain = ctx.createGain();
    const ringBP = ctx.createBiquadFilter();

    const ringBase = 4700 + tone * 4300;
    ringOscA.type = "sine";
    ringOscB.type = "triangle";
    ringOscA.frequency.setValueAtTime(ringBase, startTime);
    ringOscB.frequency.setValueAtTime(Math.min(18000, ringBase * 1.47), startTime);

    ringBP.type = "bandpass";
    ringBP.frequency.setValueAtTime(Math.min(14000, ringBase * 1.10), startTime);
    ringBP.Q.setValueAtTime(2.0 + ring * 8.0, startTime);

    const ringDecay = Math.max(0.010, Math.min(0.140, decay * (0.72 + ring * 0.55))) + extra * .90;
    const ringPeak = Math.max(0.0002, strength * ring * 0.15);
    ringGain.gain.setValueAtTime(0.0001, startTime);
    ringGain.gain.exponentialRampToValueAtTime(ringPeak, startTime + 0.0020);
    ringGain.gain.exponentialRampToValueAtTime(0.0001, startTime + ringDecay);

    ringOscA.connect(ringBP);
    ringOscB.connect(ringBP);
    ringBP.connect(ringGain);
    ringGain.connect(hatBus);

    track(ringOscA);

    ringOscA.start(startTime);
    track(ringOscB);
    ringOscB.start(startTime);
    ringOscA.stop(startTime + ringDecay + 0.015);
    ringOscB.stop(startTime + ringDecay + 0.015);
  }
}


const drumVoices = [scheduleKickVoice, scheduleSnareVoice, scheduleHatVoice];
const drumCacheState = [];

function drumSettings(index) {
  const page = DISPLAY_RECIPES[`dP-b2-p${index + 1}`];
  const values = page.sliders
    .filter(slider => !slider.preset)
    .map(({ key, value }) => parameterState[key] ?? value);
  if (index === 2) values.push(parameterState["drum.hat.open"] ?? 0,
    page.presets[parameterState["drum.hat.preset"] ?? 0]?.trimDb ?? 0);
  if (index === 1) values.push(parameterState["drum.snare.brush"] ?? 0);
  if (index === 0) values.push(page.presets[parameterState["drum.kick.preset"] ?? 0]?.trimDb ?? 0);
  return values;
}

function drumBankFrames(index, settings) {
  // Cover the last source stop plus filter decay, including the longest kick.
  const duration = [(settings[3] || 420) / 1000 + 0.06, 0.32, 0.18 + hatTail(settings)][index];
  return Math.ceil(duration * 48000);
}

async function renderDrumBank(index, settings, current) {
  const frames = drumBankFrames(index, settings);
  if (index !== 0) return renderShapedBank(index, settings, frames, current);
  const buffers = [];
  for (let layer = 1; layer <= 4; layer++) {
    for (let variant = 0; variant < 2; variant++) {
      if (!current()) return;
      buffers.push(kickBuffer(settings, layer / 4, variant));
    }
    if (layer < 4) await new Promise(resolve => setTimeout(resolve, 0));
  }
  return buffers;
}

function refreshDrumCache() {
  if (typeof OfflineAudioContext === "undefined") return;
  DRUM_INSTRUMENTS.forEach(({ name }, index) => {
    const settings = drumSettings(index);
    const version = JSON.stringify(settings);
    const previous = drumCacheState[index];
    if (previous === version) return;
    drumCacheState[index] = version;
    audioCache.request(`drum.${name}`, version, current => renderDrumBank(index, settings, current),
      { delay: previous === undefined ? 0 : 150, size: drumBankFrames(index, settings)*8*4, count: 8, priority: 30 });
  });
}

// One short lookahead queue reads the same committed drum bar as the follower.
function drumMixerKey(instrument) {
  return `mixer.${DRUM_INSTRUMENTS[instrument - 1].name}`;
}

function drumLoopBars() {
  return Math.max(1, Math.min(visibleBars(), Math.round(parameterState["drum.loopLength"] ?? 8)));
}

// Resolve a step once, before placing its repeats. Export and playback
// use identical timing, velocity and chance rules.
function visitDrumStep(instrument, slot, time, secondsPerStep, emit, stats) {
  const volume = readDrumValue(instrument, "v", slot) / 100;
  if (volume <= 0) return;
  if (Math.random() >= readDrumValue(instrument, "c", slot) / 100) {
    if (stats) stats.chanceSkips++;
    return;
  }
  const [, , repeats] = drumRepeatOption(instrument, slot);
  if (!repeats.length) emit(time, volume);
  else for (const [offset, strength] of repeats) emit(time + offset * secondsPerStep, volume * strength);
}

function drumSample(strength) {
  const layer = Math.max(1, Math.min(4, Math.round(strength * 4)));
  return {index: 2 * (layer - 1) + Math.floor(Math.random() * 2), gain: strength * 4 / layer};
}

function drumGlueAmount() { return parameterState["drum.glue"] ?? 0; }

const drumGlueLoads = new WeakMap();
function prepareDrumGlue(context) {
  if (!drumGlueLoads.has(context)) {
    drumGlueLoads.set(context, context.audioWorklet.addModule("./drum-glue.js").catch(error => {
      drumGlueLoads.delete(context);
      throw error;
    }));
  }
  return drumGlueLoads.get(context);
}

function createDrumAudition(context, clock) {
  const master = context.createGain();
  master.connect(clock.output ?? context.destination);
  let amount = drumGlueAmount();
  // Direct offline grid tests can run without loading audio modules.
  const glue = drumGlueLoads.has(context) ? new AudioWorkletNode(context, "dp-glue", {
    numberOfInputs: 2, channelCount: 1, channelCountMode: "explicit", outputChannelCount: [1],
    processorOptions: {amount}
  }) : null;
  if (glue) glue.connect(master);
  const sources = new Map();
  refreshDrumCache();
  const instruments = DRUM_INSTRUMENTS.map((_, index) => {
    const bus = context.createGain();
    bus.connect(glue ?? master);
    // A shared pre-fader detector follows hit velocities, solos and mutes.
    const keyBus = glue ? context.createGain() : null;
    if (keyBus) keyBus.connect(glue, 0, 1);
    const instrument = index + 1;
    const gate=clock.sequence?.gate(instrument);
    if(gate){gate.connect(bus);if(keyBus)gate.connect(keyBus)}
    return { gate, mixerKey: drumMixerKey(instrument), instrument, bus, keyBus, index,
      stats: cachePlayback[DRUM_INSTRUMENTS[index].name], cacheKey: `drum.${DRUM_INSTRUMENTS[index].name}`, gain: undefined };
  });
  let nextBar = 0;
  let column = 0;
  let loopBars = 0;
  const columns = new Map();

  function hit(channel, time, strength) {
    if (strength <= 0) return;
    if (channel.index === 0) {
      const bar=Math.floor((time-clock.startAt)/(16*clock.secondsPerStep)+1e-7);
      const level=clock.sequence?.intensity(bar,1,time)??1;
      if(level>0)clock.bedKick?.(time,strength*level);
    }
    const bank = audioCache.read(channel.cacheKey);
    const destination = context.createGain();
    destination.connect(channel.gate??channel.bus);
    if (channel.keyBus && !channel.gate) destination.connect(channel.keyBus);
    if (channel.index === 2) {
      const previous = channel.lastHat;
      if (previous) {
        previous.setValueAtTime(previous.value, time);
        previous.linearRampToValueAtTime(0, time + HAT_CHOKE_SECONDS);
      }
      channel.lastHat = destination.gain;
    }
    if (bank) {
      channel.stats.hits++;
      const sample = drumSample(strength);
      const source = context.createBufferSource();
      source.buffer = bank[sample.index];
      destination.gain.value = sample.gain;
      source.connect(destination);
      sources.set(source, time);
      source.onended = () => {
        sources.delete(source);
        source.disconnect();
        destination.disconnect();
      };
      source.start(time);
      return;
    }

    channel.stats.misses++;
    channel.stats.liveFallbacks++;
    // Cover immediate Play on a cold start or an unavailable offline renderer.
    let pending = 0;
    drumVoices[channel.index](context, destination, time, strength, drumSettings(channel.index), (source, start = time) => {
      pending += 1;
      sources.set(source, start);
      source.onended = () => {
        sources.delete(source);
        if (--pending === 0) destination.disconnect();
      };
    });
    if (pending === 0) destination.disconnect();
  }

  function slotAt(step,instrument=1) {
    if(clock.sequence)return clock.sequence.drumSlot(step,instrument);
    const bar = Math.floor(step / STEPS_PER_BAR);
    while (nextBar <= bar) {
      if (column === 0) {
        loopBars = drumLoopBars();
      }
      columns.set(nextBar++, column);
      column = (column + 1) % loopBars;
    }
    return step % STEPS_PER_BAR * 8 + columns.get(bar) + 1;
  }

  function updateMix() {
    const now = context.currentTime;
    for (const channel of instruments) {
      const target = DISPLAY_RECIPES["iP-b2-p1"].channelGain(channel.mixerKey);
      if (target === channel.gain) continue;
      if (channel.gain === undefined) channel.bus.gain.setValueAtTime(target, now);
      else channel.bus.gain.setTargetAtTime(target, now, 0.005);
      if (channel.keyBus && (channel.gain === undefined || Boolean(target) !== Boolean(channel.gain))) {
        const key = channel.keyBus.gain;
        if (channel.gain === undefined) key.setValueAtTime(target ? 1 : 0, now);
        else key.setTargetAtTime(target ? 1 : 0, now, .005);
      }
      channel.gain = target;
    }
  }

  // A swung repeat can fall after the next step. Commit hits in time order.
  const pendingHats = [];
  function schedule() {
    const now = context.currentTime;
    updateMix();
    const nextAmount = drumGlueAmount();
    if (glue && nextAmount !== amount) {
      amount = nextAmount;
      glue.port.postMessage(amount);
    }
    const current = clock.position();
    for (const bar of columns.keys()) {
      if (bar < (current?.bar ?? 0)) columns.delete(bar);
    }
    lookAhead(now, current);
    pendingHats.sort((a,b) => a.at - b.at);
    while (pendingHats.length && pendingHats[0].at <= now + NOTE_LOOKAHEAD_SECONDS) {
      const {at, strength} = pendingHats.shift();
      hit(instruments[2], at, strength);
    }
  }

  const lookAhead = createStepLookahead(clock, (step, time) => {
    for (const channel of instruments) {
      const slot=slotAt(step,channel.instrument);
      if(!slot)continue;
      if (channel.gain === 0) continue;
      visitDrumStep(channel.instrument, slot, time, clock.secondsPerStep,
        (at, strength) => {
          if(clock.sequence && at>=clock.stepTime(step-step%16+16))return;
          if (channel.index === 2) pendingHats.push({at, strength});
          else hit(channel, at, strength);
        }, channel.stats);
    }
  }, { skipCurrent: true });

  return { slotAt, schedule, stop: () => releaseScheduledVoices(context, master, sources, () => {
    if (glue) {
      glue.port.postMessage(null);
      glue.disconnect();
    }
  }) };
}
