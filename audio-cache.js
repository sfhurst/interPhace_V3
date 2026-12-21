// One renderer at a time. A slot keeps its last complete bank until replacement.
function createAudioCache(limitBytes = 128 * 1024 * 1024) {
  const banks = new Map();
  const pending = new Map();
  let planning = false;
  const queue = [];
  let bytes = 0;
  let busy = false;

  // Measurements stay in RAM. Inspect banks directly so diagnostics never
  // count as playback or change which entry is least recently used.
  const targets = new Map();
  let firstRequest, startupMs = null, rendering = null;
  let peakBytes = 0, completed = 0, superseded = 0, failures = 0, evictions = 0;
  const round = value => Math.round(value * 100) / 100;

  function isReady(key, target) {
    return banks.get(key)?.version === target.version;
  }

  function report() {
    let ready = 0, expected = 0, resident = 0, deferred = 0;
    const entries = {};
    for (const [key, target] of targets) {
      const bank = banks.get(key);
      const job = pending.get(key);
      const current = isReady(key, target);
      if (target.deferred) deferred += target.count;
      expected += target.count;
      resident += bank?.buffers.length ?? 0;
      if (current) ready += target.count;
      entries[key] = {
        status: current ? "ready" : target.deferred ? "deferred" : job ? (job === rendering ? "rendering" : "pending")
          : target.error ? "failed" : "evicted",
        priority: target.priority,
        buffers: bank?.buffers.length ?? 0,
        bytes: bank?.bytes ?? 0,
        secondsPerBuffer: bank?.buffers[0]?.duration ?? null,
        renderMs: bank?.renderMs ?? null,
        builds: target.builds,
        ...(target.error && { error: target.error })
      };
    }
    return {
      startupMs, ready, expected, resident, deferred,
      readyPercent: expected ? round(100 * ready / expected) : 0,
      bytes, peakBytes, limitBytes, pending: pending.size,
      rendering: rendering?.key ?? null,
      completed, superseded, failures, evictions, entries
    };
  }

  function remove(key) {
    const bank = banks.get(key);
    if (bank) bytes -= bank.bytes;
    banks.delete(key);
  }

  function cancel(key) {
    const job = pending.get(key);
    if (!job) return;
    superseded++;
    clearTimeout(job.timer);
    pending.delete(key);
  }

  function checkStartup() {
    if (startupMs === null && firstRequest !== undefined &&
        [...targets].every(([key,t]) => t.deferred || isReady(key,t))) {
      startupMs = round(performance.now() - firstRequest);
    }
  }

  // Collect the whole synchronous refresh before assigning space. Reserve PCM
  // for upcoming attacks even while an edit timer or a long render is pending.
  function plan() {
    planning = false;
    let space = limitBytes;
    const order = [...targets].sort((a,b) => a[1].priority - b[1].priority);
    for (const [key,t] of order) {
      t.deferred = t.size > space;
      if (t.deferred) {
        cancel(key);
        if (banks.has(key)) { remove(key); evictions++; }
        continue;
      }
      space -= t.size;
      if (isReady(key,t) || pending.has(key) || t.error) continue;
      const job = { key, version:t.version, render:t.render, priority:t.priority };
      pending.set(key,job);
      job.timer = setTimeout(() => {
        queue.push(job);
        drain();
      }, Math.max(0,t.after-performance.now()));
    }
    // A shrinking replacement can temporarily occupy more than its reservation.
    // Drop only obsolete versions if they block another admitted buffer.
    for (const [key,t] of order) {
      const excess = (banks.get(key)?.bytes ?? 0) - t.size;
      if (excess <= 0) continue;
      if (excess <= space) space -= excess;
      else { remove(key); evictions++; }
    }
    checkStartup();
  }

  function replan() {
    if (planning) return;
    planning = true;
    queueMicrotask(plan);
  }

  async function drain() {
    if (busy) return;
    busy = true;
    try {
      while (queue.length) {
        queue.sort((a, b) => a.priority - b.priority);
        const job = queue.shift();
        const { key, version } = job;
        const current = () => pending.get(key) === job;
        if (!current()) continue;
        try {
          rendering = job;
          const started = performance.now();
          const buffers = await job.render(current);
          const renderMs = round(performance.now() - started);
          if (!current()) continue;
          const size = buffers.reduce((sum, b) => sum + b.length * b.numberOfChannels * 4, 0);
          const extra = size - (banks.get(key)?.bytes ?? 0);
          if (size !== targets.get(key).size || bytes + extra > limitBytes)
            throw new Error("Audio cache reservation mismatch");
          remove(key);
          banks.set(key, { version, buffers, bytes: size, renderMs });
          bytes += size;
          peakBytes = Math.max(peakBytes, bytes);
          completed++;
          targets.get(key).builds++;
          checkStartup();
        } catch (error) {
          if (current()) {
            failures++;
            targets.get(key).error = String(error);
            console.warn("Audio cache render failed", key, error);
          }
        } finally {
          rendering = null;
          if (current()) pending.delete(key);
        }
      }
    } finally {
      busy = false;
    }
  }

  function request(key, version, render, { size, delay = 0, priority = 0, count = 1 }) {
    if (!Number.isSafeInteger(size) || size <= 0) throw new Error("Invalid cache reservation");
    const previous = targets.get(key);
    if (previous?.version === version && !previous.error) {
      if (previous.priority === priority) return;
      previous.priority = priority;
      const job = pending.get(key);
      if (job) job.priority = priority;
    } else {
      cancel(key);
      if (firstRequest === undefined) firstRequest = performance.now();
      targets.set(key, {version, count, size, render, priority,
        after:performance.now()+delay, builds:previous?.builds ?? 0});
    }
    replan();
  }

  function discard(key) {
    targets.delete(key);
    cancel(key);
    remove(key);
    replan();
  }

  function read(key, version) {
    const bank = banks.get(key);
    if (version !== undefined && bank?.version !== version) return;
    return bank?.buffers;
  }

  return { request, read, discard, report, limitBytes, get bytes() { return bytes; } };
}

const audioCache = createAudioCache();

// Count only decisions made by the playback scheduler, never cache planning.
function newPlaybackCounters() {
  return { hits: 0, misses: 0, liveFallbacks: 0, skipped: 0, shortened: 0, chanceSkips: 0 };
}
const cachePlayback = {
  kick: newPlaybackCounters(), snare: newPlaybackCounters(),
  hat: newPlaybackCounters(), arpTone: newPlaybackCounters(), fm: newPlaybackCounters(), pretty: newPlaybackCounters()
};

// Console snapshots are detached from the live counters and audio buffers.
window.cacheDiagnostics = function cacheDiagnostics() {
  const playback = {};
  const totals = newPlaybackCounters();
  for (const [name, stats] of Object.entries(cachePlayback)) {
    playback[name] = { ...stats };
    for (const field of Object.keys(totals)) totals[field] += stats[field];
  }
  return { ...audioCache.report(), totals, playback };
};
window.cacheDiagnostics.reset = function resetPlaybackCounters() {
  for (const stats of Object.values(cachePlayback)) Object.assign(stats, newPlaybackCounters());
};
