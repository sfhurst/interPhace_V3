// Indexed by sP-b2-p1. The page owns the names and default amounts.
const SATURATION_PRESETS = [
{drive:1.00, tone:20000, bias:0.00, asymmetry:0.00},
  {drive:1.18, tone:18000, bias:0.00, asymmetry:0.05},
  {drive:1.35, tone:15500, bias:0.01, asymmetry:0.08},
  {drive:1.55, tone:16500, bias:0.02, asymmetry:0.12},
  {drive:1.80, tone:14500, bias:0.01, asymmetry:0.10},
  {drive:2.20, tone:13000, bias:0.02, asymmetry:0.14},
  {drive:2.75, tone:11500, bias:0.03, asymmetry:0.18},
  {drive:3.50, tone:10000, bias:0.04, asymmetry:0.22},
  {drive:4.50, tone:8500, bias:0.05, asymmetry:0.28},
  {drive:6.00, tone:7000, bias:0.06, asymmetry:0.34},
  {drive:8.00, tone:5600, bias:0.08, asymmetry:0.42},
  {drive:11.00, tone:4400, bias:0.10, asymmetry:0.50},
  {mode:'soft', drive:1.12, tone:19000, curve:.55},
  {mode:'soft', drive:1.35, tone:17000, curve:.72},
  {mode:'tape', drive:1.45, tone:14500, bias:.015, hysteresis:.10},
  {mode:'tape', drive:2.10, tone:11800, bias:.025, hysteresis:.18},
  {mode:'tube', drive:1.60, tone:16500, asymmetry:.18},
  {mode:'tube', drive:2.60, tone:13500, asymmetry:.30},
  {mode:'console', drive:1.45, tone:18000, knee:.75},
  {mode:'console', drive:2.40, tone:15000, knee:.58},
  {mode:'transformer', drive:2.00, tone:12500, asymmetry:.12},
  {mode:'diode', drive:2.80, tone:12000, threshold:.42},
  {mode:'clip', drive:2.20, tone:15500, threshold:.72, softness:.34},
  {mode:'clip', drive:4.00, tone:12000, threshold:.48, softness:.24},
  {mode:'rectify', drive:2.20, tone:11000, amount:.22},
  {mode:'tube', drive:4.60, tone:9000, asymmetry:.52},
  {mode:'console', drive:5.20, tone:8200, knee:.35},
  {mode:'fuzz', drive:6.50, tone:7200, threshold:.30},
  {mode:'fuzz', drive:9.00, tone:5600, threshold:.20, gate:.08},
  {mode:'fuzz', drive:12.0, tone:4300, threshold:.14, gate:.14}
];
// Generate each transfer once. Subtract the origin so biased curves cannot
// generate a pulse when an idle processor connects to an already running bus.
const saturationCurves = new Map();
function saturationCurve(index) {
  if (saturationCurves.has(index)) return saturationCurves.get(index);
  const p = SATURATION_PRESETS[index];
  const { tanh, abs, sign, PI, sin } = Math;
  function shape(x) {
    const y = x * p.drive;
    const a = abs(y);
    const t = p.threshold;
    switch (p.mode) {
      case "soft": return tanh(y * p.curve) / tanh(p.curve);
      case "tape": {
        const z = y + p.bias;
        return tanh(z * (1.4 + p.hysteresis * 3)) + sin(z * PI) * p.hysteresis * .08;
      }
      case "tube": {
        const k = 1.6 * (1 + sign(y) * p.asymmetry);
        return tanh(y * k) / tanh(k);
      }
      case "console": {
        const room = 1 - p.knee;
        return a <= p.knee ? y : sign(y) * (1 - room * Math.exp((p.knee - a) / room));
      }
      case "transformer": return tanh(y * 1.8 + p.asymmetry * y * y);
      case "diode": return a <= t ? y : sign(y) * (t + (1 - t) * tanh((a - t) * 3));
      case "clip": return t * tanh(y / (t * p.softness)) / tanh(1 / p.softness);
      case "rectify": return (1 - p.amount) * tanh(y) + p.amount * abs(tanh(y));
      case "fuzz": {
        const gate = p.gate ? Math.min(1, abs(x) / p.gate) : 1;
        return gate * tanh(y / (t + .22));
      }
      default: {
        const z = x + p.bias;
        const k = p.drive * (1 + sign(z) * p.asymmetry);
        return tanh(z * k) / tanh(k);
      }
    }
  }
  const zero = shape(0);
  const transfer = x => Math.max(-1, Math.min(1, shape(x) - zero));
  // Match the AC energy of a typical synth note at the live bus level.
  // One fixed trim per shape preserves dynamics without a follower or AGC.
  let sum = 0, squares = 0;
  const ref = .22;
  for (let i = 0; i < 256; i++) {
    const y = transfer(ref * sin(i * PI / 128));
    sum += y;
    squares += y * y;
  }
  const trim = ref / Math.sqrt(2 * (squares / 256 - (sum / 256) ** 2));
  const curve = new Float32Array(8193);
  for (let i = 0; i < curve.length; i++) curve[i] = trim * transfer(i / 4096 - 1);
  saturationCurves.set(index, curve);
  return curve;
}

// Measure the browser's own oversampling delay once, before starting the
// clock. Use the result for both dry/wet and parallel branch alignment.
const saturationLatency = new Map();
async function measureSaturationLatency(rate) {
  if (saturationLatency.has(rate)) return;
  saturationLatency.set(rate, (await measureShaperFrames(rate, "4x")) / rate);
}

async function measureShaperFrames(rate, oversample) {
  const ctx = new OfflineAudioContext(1, 2048, rate);
  const src = ctx.createBufferSource();
  src.buffer = ctx.createBuffer(1, 2048, rate);
  src.buffer.getChannelData(0)[0] = .5;
  const shaper = ctx.createWaveShaper();
  shaper.curve = new Float32Array([-1, 0, 1]);
  shaper.oversample = oversample;
  src.connect(shaper).connect(ctx.destination);
  src.start();
  const samples = (await ctx.startRendering()).getChannelData(0);
  let peak = 0;
  for (let i = 1; i < samples.length; i++) {
    if (Math.abs(samples[i]) > Math.abs(samples[peak])) peak = i;
  }
  return peak;
}

function createSaturation(ctx, input, index) {
  const shaper = ctx.createWaveShaper();
  shaper.curve = saturationCurve(index);
  shaper.oversample = "4x";
  const dc = ctx.createBiquadFilter();
  dc.type = "highpass";
  dc.frequency.value = 12;
  dc.Q.value = .5;
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = Math.min(ctx.sampleRate * .46, SATURATION_PRESETS[index].tone);
  tone.Q.value = .45;
  input.connect(shaper).connect(dc).connect(tone);
  return { output: tone, latency: saturationLatency.get(ctx.sampleRate) ?? 0, tail: .12,
    dispose() { shaper.disconnect(); dc.disconnect(); tone.disconnect(); } };
}
