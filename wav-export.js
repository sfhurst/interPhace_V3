// PCM samples stay in floating point until the final interleaving pass.
function encodeWav(channels, rate, gain = 1) {
  const frames = channels[0].length, stride = channels.length * 2;
  const bytes = new Uint8Array(44 + frames * stride);
  const header = new DataView(bytes.buffer);
  const text = (offset, id) => bytes.set(new TextEncoder().encode(id), offset);
  text(0, "RIFF");
  header.setUint32(4, bytes.length - 8, true);
  text(8, "WAVEfmt ");
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, channels.length, true);
  header.setUint32(24, rate, true);
  header.setUint32(28, rate * stride, true);
  header.setUint16(32, stride, true);
  header.setUint16(34, 16, true);
  text(36, "data");
  header.setUint32(40, bytes.length - 44, true);
  let offset = 44;
  for (let i = 0; i < frames; i++) {
    for (const channel of channels) {
      const v = Math.min(1, Math.max(-1, channel[i] * gain));
      header.setInt16(offset, Math.round(v * (v < 0 ? 32768 : 32767)), true);
      offset += 2;
    }
  }
  return bytes;
}

// Capture all mutable project inputs before the first await. Edits made
// while packaging cannot mix a new patch with the old pattern or JSON.
function planDrumKit(selection) {
  const combined = selection.includes("drums");
  const tempo = timing("tempo"), bars = drumLoopBars();
  const clock = stepTiming(tempo, timing("swing"));
  const seconds = clock.secondsPerStep * STEPS_PER_BAR;
  const tracks = [];
  DRUM_INSTRUMENTS.forEach(({name}, index) => {
    if (!combined && !selection.includes(name)) return;
    const settings = drumSettings(index);
    const bank = audioCache.read("drum." + name, JSON.stringify(settings));
    const gain = Math.pow(10, (parameterState[drumMixerKey(index + 1)] ?? 0) / 20);
    const events = [];
    for (let bar = 0; bar < bars; bar++) {
      for (let row = 0; row < STEPS_PER_BAR; row++) {
        visitDrumStep(index + 1, row * 8 + bar + 1, clock.stepTime(row), clock.secondsPerStep,
          (time, strength) => events.push({bar, time, strength, sample:drumSample(strength)}));
      }
    }
    tracks.push({name, index, settings, bank, gain, events});
  });
  return {tracks, combined, tempo, bars, seconds, glue: drumGlueAmount()};
}

async function exportDrumKit(plan, files, progress) {
  const {tracks, combined, tempo, bars, seconds} = plan;
  if (!tracks.length) return 0;
  const rate = 48000;
  const frames = t => Math.round(rate * t);
  const mix = combined ? new Float32Array(frames(seconds * bars)) : null;
  const key = mix && plan.glue ? new Float32Array(mix.length) : null;
  const kit = [];
  let peak = 0;
  function add(name, pcm) {
    let level = 0;
    for (const v of pcm) level = Math.max(level, Math.abs(v));
    if (level < 1/65536) return;
    peak = Math.max(peak, level);
    kit.push({name:"audio/drums/" + name + ".wav", pcm});
  }
  for (const track of tracks) {
    const {index, name, settings, events, gain} = track;
    progress("Preparing " + name);
    const bank = track.bank || await renderDrumBank(index, settings, () => true);
    for (const layer of [4,3,2,1]) {
      add(name + "-" + layer * 25, bank[2 * (layer - 1)].getChannelData(0));
    }
    const chokeAt = new Map();
    const fade = frames(HAT_CHOKE_SECONDS);
    if (index === 2 && events.length) {
      // Follow the actual hits, including repeats and the next loop's first hit.
      const startOf = e => frames(e.bar * seconds + e.time);
      const ordered = events.slice().sort((a,b) => startOf(a) - startOf(b));
      ordered.forEach((e,i) => {
        const next = ordered[i+1] ?? ordered[0];
        const wrap = i === ordered.length - 1 ? frames(bars * seconds) : 0;
        chokeAt.set(e, startOf(next) + wrap - startOf(e));
      });
    }
    for (let bar = 0; bar < bars; bar++) {
      const hits = events.filter(e => e.bar === bar);
      if (!hits.length) continue;
      const length = Math.max(frames(seconds), ...hits.map(e => frames(e.time) + bank[e.sample.index].length));
      const part = new Float32Array(length);
      for (const event of hits) {
        const {time, sample} = event;
        const choke = chokeAt.get(event) ?? Infinity;
        const pcm = bank[sample.index].getChannelData(0);
        const start = frames(time), absolute = frames(bar * seconds + time);
        for (let i = 0; i < Math.min(pcm.length, choke + fade); i++) {
          const value = pcm[i] * sample.gain * (i <= choke ? 1 : 1 - (i - choke) / fade);
          part[start + i] += value;
          // Keep isolated bars intact. Wrap final tails into the exact-length loop.
          if (mix) {
            const slot = (absolute + i) % mix.length;
            mix[slot] += value * gain;
            if (key && gain) key[slot] += value;
          }
        }
      }
      add(name + "-bar" + (bar + 1) + "-" + tempo + "bpm", part);
    }
  }
  if (mix && plan.glue) {
    const compressor = new DrumGlue(rate, plan.glue);
    // Prime the detector with the preceding loop so the seam has no gain jump.
    const scratch = new Float32Array(mix.length);
    for (let i = 0; i < Math.ceil(3 * rate / mix.length); i++) compressor.process(mix, scratch, key);
    compressor.process(mix, mix, key);
  }
  if (mix) add("drums-" + bars + "bar-" + tempo + "bpm", mix);
  // One shared reduction only if necessary. Never maximize quiet layers.
  const gain = peak > 1 ? .99 / peak : 1;
  for (let i = 0; i < kit.length; i++) {
    const {name, pcm} = kit[i];
    progress((i+1) + " / " + kit.length + " WAV");
    if (i % 4 === 0) await new Promise(resolve => setTimeout(resolve, 16));
    files.push({name, data:encodeWav([pcm], rate, gain)});
  }
  return kit.length;
}
