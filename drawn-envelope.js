// The same 128 samples drive the preview and the offline renderer.
// Irregular accents are fixed so the patch survives cache rebuilds and reloads.
function drawnPreset(index) {
  const pulse = (x, width = .7) => x >= 0 && x < width ? Math.sin(Math.PI * x / width) ** 2 : 0;
  const beats = (x, n, width) => pulse((x * n) % 1, width);
  const accents = {
    11: [[0,.24,1],[.26,.19,.84],[.48,.15,.68],[.66,.11,.53],[.8,.08,.4],[.9,.06,.26]],
    17: [[0,.08,.65],[.12,.18,1],[.31,.07,.36],[.42,.12,.84],[.64,.08,.5],[.74,.16,.92],[.93,.06,.45]]
  };
  return Array.from({ length: 128 }, (_, i) => {
    if (!i || i === 127) return 0;
    const x = i / 127;
    switch (index) {
      case 1: return Math.exp(-10 * x);
      case 2: return Math.exp(-3.8 * x) * (1 - x ** 6);
      case 3: return pulse(x, 1);
      case 4: return x ** 3;
      case 5: case 6: case 7: case 8: return beats(x, [2, 3, 4, 8][index - 5]);
      case 9: case 10: return beats(x, 4) * .62 ** (index === 9 ? Math.floor(4*x) : 3 - Math.floor(4*x));
      case 11: case 17: return Math.max(...accents[index].map(([start, width, peak]) => peak * pulse(x - start, width)));
      case 12: return beats(x, 2, .19) + .65 * pulse((2*x)%1 - .26, .15);
      case 13: return beats(x, 3, 1);
      case 14: return .62 - .38 * Math.cos(16 * Math.PI * x);
      case 15: return (x * 8) % 1 < .32 ? 1 : 0;
      case 16: return 1 - Math.exp(-5 * ((x * 4) % 1));
      default: return 0;
    }
  });
}

function createDrawnEnvelopeEditor(canvas) {
  const curves = new Map();
  const clamp = (value) => Math.max(0, Math.min(1, value));
  let config;
  let drawing;

  function metrics() {
    const rect = canvas.getBoundingClientRect();
    const style = getComputedStyle(canvas);
    const padX = parseFloat(style.getPropertyValue("--envelope-inline-inset"));
    const padY = parseFloat(style.getPropertyValue("--envelope-block-inset"));
    return { rect, style, padX, padY, width: rect.width - 2 * padX, height: rect.height - 2 * padY };
  }

  function draw() {
    if (!config) return;
    const { rect, style, padX, padY, width, height } = metrics();
    if (width <= 0 || height <= 0) return;
    const ratio = window.devicePixelRatio || 1;
    const pixelsWide = Math.round(rect.width * ratio);
    const pixelsHigh = Math.round(rect.height * ratio);
    if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
    if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
    const context = canvas.getContext("2d");
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, rect.width, rect.height);

    const baseline = rect.height - padY;
    context.strokeStyle = style.getPropertyValue("--ui-line").trim();
    context.lineWidth = 1;
    context.setLineDash([3, 4]);
    context.beginPath();
    context.moveTo(padX, baseline);
    context.lineTo(padX + width, baseline);
    context.moveTo(padX, padY);
    context.lineTo(padX + width, padY);
    context.stroke();
    context.setLineDash([]);

    const color = style.getPropertyValue("--ui-control-color").trim();
    function trace(points, opacity, weight) {
      context.globalAlpha = opacity;
      context.strokeStyle = color;
      context.lineWidth = weight;
      context.lineJoin = "round";
      context.lineCap = "round";
      context.beginPath();
      context.moveTo(padX, baseline);
      for (const [x, y] of points) context.lineTo(padX + x * width, baseline - y * height);
      context.stroke();
      context.globalAlpha = 1;
    }
    if (drawing) return trace(drawing.points, 1, 2.25);
    const preview = config.preview?.() ?? { curve: playbackCurve(config.key, config.smoothing()) };
    const points = values => Array.from(values, (y, i) => [i / (values.length - 1), y]);
    if (preview.overlay) trace(points(preview.overlay), .5, 1.7);
    if (preview.points) trace(preview.points, 1, 2.25);
    else if (preview.curve) trace(points(preview.curve), 1, 2.25);
  }

  function playbackCurve(key, percent, preset = 0) {
    const curve = preset ? drawnPreset(preset) : curves.get(key);
    return curve && smooth(curve, percent);
  }

  function sample(points) {
    const count = 128;
    let right = 1;
    const result = Array.from({ length: count }, (_, index) => {
      const x = index / (count - 1);
      while (right < points.length - 1 && points[right][0] < x) right++;
      const [leftX, leftY] = points[right - 1];
      const [rightX, rightY] = points[right];
      const span = rightX - leftX;
      return span ? leftY + (rightY - leftY) * clamp((x - leftX) / span) : rightY;
    });
    result[0] = 0;
    result[count - 1] = 0;
    return result;
  }

  function smooth(curve, percent) {
    const amount = clamp(percent / 100);
    let result = curve.map((value, index) => {
      const neighbors = curve.slice(Math.max(0, index - 2), index + 3);
      const average = neighbors.reduce((sum, sample) => sum + sample, 0) / neighbors.length;
      return value * (1 - amount) + average * amount;
    });
    // Add two progressively blended passes above 65%. Keep rests silent.
    const extra = clamp((amount - .65) / .35) ** 2;
    result = result.map((v, i) => curve[i] === 0 ? 0 : v);
    if (extra) for (let pass = 0; pass < 2; pass++) {
      result = result.map((v, i) => {
        if (!curve[i]) return 0;
        const mean = ((result[i-2] || 0) + (result[i-1] || 0) + v +
          (result[i+1] || 0) + (result[i+2] || 0)) / 5;
        return v + extra * (mean - v);
      });
    }
    result[0] = 0;
    result[result.length - 1] = 0;
    const peak = Math.max(...result);
    return peak > 0.0001 ? result.map((value) => value / peak) : result;
  }

  function recordPoint(event) {
    const { rect, padX, padY, width, height } = metrics();
    if (width <= 0 || height <= 0) return;
    const points = drawing.points;
    const x = Math.max(points.at(-1)[0], clamp((event.clientX - rect.left - padX) / width));
    const y = clamp((rect.bottom - padY - event.clientY) / height);
    const last = points.at(-1);
    if (points.length === 1 && x > 0) points.push([x, 0]);
    // Keep vertical edges, even when the pointer moves back over the stroke.
    if (x !== last[0] || y !== last[1]) points.push([x, y]);
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (!config || drawing || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    drawing = { pointerId: event.pointerId, points: [[0, 0]] };
    recordPoint(event);
    drawing.startX = drawing.points.at(-1)[0];
    draw();
  });
  canvas.addEventListener("pointermove", (event) => {
    if (drawing?.pointerId !== event.pointerId) return;
    recordPoint(event);
    draw();
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(type, (event) => {
      if (drawing?.pointerId !== event.pointerId) return;
      if (type === "pointerup") {
        recordPoint(event);
        if (drawing.points.at(-1)[0] > drawing.startX) {
          const end = drawing.points.at(-1)[0];
          curves.set(config.key, sample([...drawing.points, [end, 0], [1, 0]]));
          config.onCommit?.();
          queueProjectSave();
        }
      }
      drawing = undefined;
      draw();
    });
  }

  new ResizeObserver(draw).observe(canvas);
  return {
    // Use the canvas smoothing and peak normalization for playback as well.
    playbackCurve,
    readCurve(key) {
      return curves.get(key)?.slice();
    },
    restoreCurve(key, curve) {
      if (Array.isArray(curve) && curve.length === 128 &&
          curve.every((point) => Number.isFinite(point) && point >= 0 && point <= 1)) {
        curves.set(key, curve.slice());
      } else {
        curves.delete(key);
      }
    },
    show(nextConfig) {
      if (drawing && canvas.hasPointerCapture(drawing.pointerId)) {
        canvas.releasePointerCapture(drawing.pointerId);
      }
      drawing = undefined;
      config = nextConfig;
      draw();
    },
    draw
  };
}
