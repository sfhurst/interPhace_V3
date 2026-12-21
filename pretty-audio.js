// Pretty Voice. Each mode defines its fundamental and upper partials.
// Rows are [frequency ratio, relative level, decay scale, attack scale].
// Decay scaling changes the rate of energy loss within the user's contour.
const PRETTY_VOICES = [
  { name: "Round", body: 1, partials: [[2,.22,1,1.3],[3,.075,.7,1],[4,.032,.5,.9]] },
  { name: "Hollow", body: .88, partials: [[3,.72,1.3,.8],[5,.32,.95,.65],[7,.14,.75,.5],[9,.055,.6,.5]] },
  { name: "Bell", body: .78, partials: [[2.006,.42,1.6,.5],[2.756,.68,1.85,.32],[4.07,.32,1.2,.3],[5.43,.19,.8,.24],[8.19,.09,.65,.22]] },
  { name: "Mallet", body: .96, partials: [[3.98,.69,.42,.22],[5.21,.32,.27,.18],[9.17,.21,.25,.16],[12.1,.10,.19,.15]] },
  { name: "Key", body: .90, partials: [[2,.55,1.4,.9],[3,.23,.96,.7],[5.02,.29,.58,.36],[7.03,.19,.48,.3],[10.06,.095,.35,.25]] }
];

function readPrettyPatch() {
  const p = {};
  for (const page of ["sP-b1-p1py", "sP-b4-p1py"]) {
    for (const s of DISPLAY_RECIPES[page].sliders) {
      if (!s.preset) p[s.key.split(".").pop()] = parameterState[s.key] ?? s.value;
    }
  }
  // With Blend off, changes to the wet path do not require new buffers.
  const [hollow, chime, tone, tremolo, blend] = DISPLAY_RECIPES["sP-b1-p2py"].sliders
    .map(s => parameterState[s.key] ?? s.value);
  if (blend) Object.assign(p, { hollow, chime, tone, tremolo, blend });
  readSynthTexture(p);
  // P1 auditions the native contour without changing the P2 selection.
  const page = DISPLAY_RECIPES["sP-b4-p2py"];
  const preset = parameterState[page.envelopePresetKey] ?? 0;
  if (preset && playback.auditionLocation() !== "sP-b4-p1py") {
    const [length, smoothing] = page.sliders.map(s => {
      const config = activeSliderConfig(s);
      return parameterState[config.storageKey ?? config.key] ?? config.value;
    });
    const curve = drawnEnvelopeEditor.playbackCurve(page.envelopeBinding, smoothing,
      preset === page.customPreset ? 0 : preset);
    if (curve) {
      // A drawing owns its whole timeline. Use the voice's standard spectral
      // balance, independent of edits to the alternate P1 envelope.
      Object.assign(p, { curve, length, attack: 0, bodyDecay: length,
        overtoneDecay: length, damp: 45, release: 0 });
      return { ...p, version: JSON.stringify(p) };
    }
  }
  p.attack = .003 + .0016 * p.attack;
  p.bodyDecay = .12 + .0118 * p.bodyDecay;
  p.overtoneDecay = .035 + .0062 * p.overtoneDecay;
  p.release = .015 + .0036 * p.release;
  p.length = p.attack + Math.max(p.bodyDecay, p.overtoneDecay) + p.release;
  return { ...p, version: JSON.stringify(p) };
}

// The preview and renderer use the same partial levels, attack times and losses.
function prettyPartials(p, root, dry, wet, partial) {
  const voice = PRETTY_VOICES[p.voice];
  const warmth = p.body / 100;
  const bright = p.harmonics / 100;
  const damp = p.damp / 100;
  const hollow = (p.hollow || 0) / 100;
  const tone = (p.tone || 0) / 100;
  const ring = (p.chime || 0) / 100;
  const fundamental = voice.body * (.48 + .80 * warmth);
  partial(root, fundamental, p.bodyDecay, 1.05 + 3.1 * damp, 1, .46);
  // A rounded lower octave grows mainly in the upper half of Body's travel.
  if (root >= 42) partial(root / 2, .27 * warmth ** 3, p.bodyDecay, 1.5 + 3 * damp, 1, 0);
  const strength = (.13 + 1.24 * Math.sqrt(bright)) * (1.15 - .32 * warmth);
  // Track pitch by shaping ratios instead of applying a fixed-Hz filter.
  // Keep the fundamental intact even in the highest octave.
  function color(ratio) {
    const slope = Math.min(1.65, Math.log2(ratio));
    return (.20 + 1.12 * Math.sqrt(tone)) ** slope;
  }
  function cavity(ratio) {
    return Math.round(ratio) % 2 ? 1 + .55 * hollow : 1 - .94 * hollow;
  }
  voice.partials.forEach(([ratio, gain, scale, rise], i) => {
    const tilt = (1 + (bright - .4) * .22 * i);
    const amplitude = gain * strength * tilt;
    const loss = (1.25 + 4.25 * damp + i * .18) / scale;
    const direction = i % 2 ? -1 : 1;
    if (dry) partial(root * ratio, amplitude, p.overtoneDecay, loss, rise, direction, dry);
    if (wet) {
      const shift = 1 + direction * .009 * hollow ** 2;
      partial(root * ratio * shift, amplitude * color(ratio) * cavity(ratio),
        p.overtoneDecay, loss, rise, direction, wet);
    }
  });
  if (wet) {
    // Supply odd modes even on voices whose natural spectrum is mostly even.
    for (const [ratio, amount] of [[3,.44], [5,.18]]) {
      partial(root * ratio, amount * hollow * (.7 + .5 * tone),
        p.overtoneDecay, 1.45 + 3.2 * damp, .85, 0, wet);
    }
    // A clean bright edge remains available with Harmonics turned down.
    for (const [ratio, amount] of [[2,.31], [3,.16], [4,.095]]) {
      partial(root * ratio, amount * tone ** 1.65 * cavity(ratio),
        p.overtoneDecay, 1.8 + 4 * damp, .7, 0, wet);
    }
    // Inharmonic ringing has its own decay. Dark settings soften the strike
    // without filtering it out of higher notes.
    for (const [ratio, amount, speed] of [[2.76,.42,1], [4.13,.25,1.35], [5.41,.16,1.7]]) {
      partial(root * ratio, amount * ring ** 1.35 * (.75 + .45 * tone),
        p.overtoneDecay, (1.1 + 3.3 * damp) * speed, .38, 0, wet);
    }
  }
}

function prettyPulse(motion, time) {
  const rate = .6 + 8.4 * motion ** 1.25;
  return 1 - .96 * motion * Math.sin(Math.PI * rate * Math.max(0, time)) ** 2;
}

function prettyAttack(p, rise, decay) {
  return Math.max(.001, Math.min(p.attack * rise, p.attack + decay * .5));
}

// Shared by the display and the noise gain. Deliberately independent of
// Pretty Volume so individual layers can be auditioned in isolation.
function prettyContourCurve(p) {
  const blend = (p.blend || 0) / 100;
  // Approximate amplitude from the energy in each partial, without trying
  // to show phase beating or individual oscillator cycles.
  const energy = new Float64Array(1025);
  prettyPartials(p, 440, 1 - blend, blend, (_, amp, decay, loss, rise, path = 1) => {
    const attack = prettyAttack(p, rise, decay);
    const end = p.attack + decay;
    for (let i = 0; i < energy.length; i++) {
      const t = i * p.length / (energy.length - 1);
      if (t >= end + p.release) break;
      const release = (t - end) / p.release;
      const gain = t < attack ? t / attack
        : t < end ? Math.exp(-loss * (t - attack) / (end - attack))
        : Math.exp(-loss) * (release < .92 ? .006 ** (release / .92) : .006 * (1 - release) / .08);
      energy[i] += (amp * path * gain) ** 2;
    }
  });
  const peak = Math.max(...energy) || 1;
  return Array.from(energy, x => Math.sqrt(x / peak));
}

function prettyEnvelopePreview() {
  const p = readPrettyPatch();
  if (!p.curve && parameterState[DISPLAY_RECIPES["sP-b4-p2py"].envelopePresetKey]) return {};
  const blend = (p.blend || 0) / 100;
  const motion = (p.tremolo || 0) / 100;
  const curve = p.curve ?? prettyContourCurve(p);
  if (!motion || !blend) return { curve };
  // Sample the overlay separately so a long drawing does not alias tremolo.
  const n = Math.max(1024, Math.ceil(p.length * 64));
  const overlay = Array.from({length: n + 1}, (_, i) => {
    const pos = i / n * (curve.length - 1);
    const left = Math.floor(pos);
    const y = curve[left] + (curve[Math.ceil(pos)] - curve[left]) * (pos - left);
    return y * (1 - blend + blend * prettyPulse(motion, i / n * p.length - p.attack));
  });
  return { curve, overlay };
}

// Each uninterrupted stroke gets its own spectral decay. Restore brightness
// only at silent knots. A late first stroke should still have a fresh attack.
function prettyStrokeTimes(p) {
  const spans = [];
  const dt = p.length / (p.curve.length - 1);
  for (let i = 1; i < p.curve.length; i++) {
    if (!p.curve[i]) continue;
    const start = i - 1;
    while (i < p.curve.length && p.curve[i]) i++;
    spans.push([start * dt, (i - 1) * dt, i * dt]);
  }
  return spans;
}

async function renderPrettyNote(p, midi, frames, current = () => true) {
  const ctx = new OfflineAudioContext(synthLayers(p).length, frames, SYNTH_RATE);
  const root = 440 * 2 ** ((midi - 69) / 12);
  const spread = p.spread / 100;
  const spans = p.curve && prettyStrokeTimes(p);
  const textured = p.noiseSource || p.transientSource;
  const output = p.curve || textured ? ctx.createGain() : ctx.destination;
  if (p.curve) {
    // Interpolate continuously over the full drawing even for a cropped note.
    output.gain.setValueCurveAtTime(Float32Array.from(p.curve), 0, p.length);
  }
  const level = .80 * (p.volume / 80);
  const side = .48 * spread;
  const cents = 19 * spread;

  // Keep the dry graph exactly as in 143. Blend is linear because both
  // paths share a phase-aligned fundamental.
  const blend = (p.blend || 0) / 100;
  const motion = (p.tremolo || 0) / 100;
  function bus(amount) {
    const node = ctx.createGain();
    node.gain.value = amount;
    node.connect(output);
    return node;
  }
  const dry = !blend ? output : blend < 1 ? bus(1 - blend) : null;
  const wet = blend ? bus(blend) : null;
  if (wet && motion) {
    // Start at unity and phase the first trough relative to the attack.
    // Use seconds, so cropping to an aP gate cannot speed up the pulse.
    const duration = p.length - p.attack;
    const curve = new Float32Array(Math.ceil(duration * 400) + 1);
    for (let i = 0; i < curve.length; i++) {
      const time = duration * i / (curve.length - 1);
      curve[i] = blend * prettyPulse(motion, time);
    }
    wet.gain.setValueAtTime(blend, 0);
    wet.gain.setValueCurveAtTime(curve, p.attack, duration);
  }

  function partial(hz, amplitude, decay, loss, rise, detune, path) {
    if (!level || amplitude <= 0 || hz >= SYNTH_RATE * .49) return;
    const attack = prettyAttack(p, rise, decay);
    const releaseAt = p.attack + decay;
    // Independent tails keep a long ringing partial from sustaining the body.
    const remaining = Math.exp(-loss);
    function sine(frequency, weight) {
      if (!weight || frequency >= SYNTH_RATE * .49) return;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      const peak = level * amplitude * weight;
      osc.frequency.value = frequency;
      if (spans) {
        amp.gain.value = peak;
        if (hz > root && spans.length) {
          // The fundamental follows the drawing. Keep some upper energy on
          // sustained notes, with faster fading for short-lived mallet modes.
          const tail = peak * (.20 + .80 * Math.exp(-loss * .55));
          for (const [start, last, end] of spans) {
            amp.gain.setValueAtTime(peak, start);
            if (last > start) amp.gain.exponentialRampToValueAtTime(tail, last);
            amp.gain.linearRampToValueAtTime(peak, end);
          }
        }
      } else {
        amp.gain.setValueAtTime(0, 0);
        amp.gain.linearRampToValueAtTime(peak, attack);
        amp.gain.exponentialRampToValueAtTime(peak * remaining, releaseAt);
        amp.gain.exponentialRampToValueAtTime(peak * remaining * .006, releaseAt + .92 * p.release);
        amp.gain.linearRampToValueAtTime(0, releaseAt + p.release);
      }
      osc.connect(amp);
      if (path) amp.connect(path);
      else {
        if (dry) amp.connect(dry);
        if (wet) amp.connect(wet);
      }
      osc.start(0);
      osc.stop(releaseAt + p.release);
    }
    // Split energy between static companions. No panning or master pitch shift.
    const mix = side * Math.abs(detune);
    sine(hz, 1 - mix);
    sine(hz * 2 ** (cents * detune / 1200), mix);
  }

  prettyPartials(p, root, dry, wet, partial);
  // Apply the drawing to the tonal voice only once. Noise has its own
  // envelope and contact starts at the first stroke, even on slow attacks.
  if (textured) {
    // Only the first note actually rendered for a settled patch pays for
    // this contour. All pitches rendering that snapshot share it.
    if (p.noiseSource && !p.curve && !p.noiseContour) p.noiseContour = prettyContourCurve(p);
    const mix = await addSynthTexture(ctx, output, p, midi, current);
    if (!current()) return [];
    mix.connect(ctx.destination);
  } else if (p.curve) output.connect(ctx.destination);
  const buffer = await ctx.startRendering();
  // Reserve headroom for unusually strong coincident partials. The player
  // applies 0.24 gain. Leave the dry graph and ordinary samples untouched.
  if (wet || textured) {
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const x = samples[i];
      if (Math.abs(x) > 2.8) {
        samples[i] = Math.sign(x) * (2.8 + .95 * Math.tanh((Math.abs(x) - 2.8) / .95));
      }
    }
  }
  return [buffer];
}
