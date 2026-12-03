// Compact waveform / slice / grain visualizer for one sample-based instrument.
//
// It reads the live Strudel pattern (not the source text), so striate(), slow(),
// fast(), sometimesBy(rev), masks and automation are reflected exactly as the
// engine will play them. The audio buffer is used only for the waveform and its
// duration; everything else comes from haps.

const PEAK_BUCKETS = 1024;
const BUFFER_CACHE = new Map();

const num = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

function sampleBase(value) {
  if (typeof value !== 'string') return null;
  return value.replace(/[:*!?@].*$/, '').trim() || null;
}

function makePeaks(buffer) {
  const data = buffer?.getChannelData?.(0);
  if (!data?.length) return null;
  const peaks = new Float32Array(PEAK_BUCKETS * 2);
  const step = data.length / PEAK_BUCKETS;
  for (let i = 0; i < PEAK_BUCKETS; i++) {
    const from = Math.floor(i * step);
    const to = Math.min(data.length, Math.floor((i + 1) * step));
    let lo = 1;
    let hi = -1;
    for (let j = from; j < to; j++) {
      const v = data[j];
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    peaks[i * 2] = lo;
    peaks[i * 2 + 1] = hi;
  }
  return peaks;
}

async function loadSample(wa, sample, hap) {
  const key = sampleBase(hap?.value?.s) || sample;
  if (!key) throw new Error('no sample');
  const sound = wa?.getSound?.(key);
  const data = sound?.data;
  if (!data || data.type !== 'sample' || !Array.isArray(data.samples) || !data.samples.length) {
    throw new Error('no waveform');
  }
  const n = Math.floor(num(hap?.value?.n, 0));
  const index = ((n % data.samples.length) + data.samples.length) % data.samples.length;
  let url = data.samples[index] || data.samples[0];
  if (data.baseUrl && !/^(?:[a-z]+:|\/|data:)/i.test(url)) {
    url = data.baseUrl.replace(/\/?$/, '/') + url;
  }
  const cached = BUFFER_CACHE.get(url);
  if (cached) return cached;
  const buffer = wa.getLoadedBuffer?.(url)
    || await wa.loadBuffer(url, wa.getAudioContext(), data.label || key, index);
  const meta = { url, buffer, peaks: makePeaks(buffer) };
  BUFFER_CACHE.set(url, meta);
  return meta;
}

function active(hap, now) {
  const begin = num(hap?.whole?.begin, 0);
  const duration = Math.max(1e-9, num(hap?.whole?.duration, 1));
  return now >= begin && now < begin + duration;
}

function hapWindow(hap) {
  const begin = Math.max(0, Math.min(1, num(hap?.value?.begin, 0)));
  const end = Math.max(0, Math.min(1, num(hap?.value?.end, 1)));
  return end > begin ? [begin, end] : [0, 1];
}

function drawBackdrop(ctx, w, h) {
  ctx.fillStyle = '#0d100b';
  ctx.fillRect(0, 0, w, h);
}

function drawWaveform(ctx, w, h, peaks) {
  if (!peaks) return;
  const x0 = 7;
  const y0 = 7;
  const plotW = Math.max(1, w - x0 * 2);
  const plotH = Math.max(1, h - y0 * 2);
  const mid = y0 + plotH / 2;
  const amp = plotH * 0.46;
  ctx.strokeStyle = '#4f5f3d';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < PEAK_BUCKETS; i++) {
    const x = x0 + (i / (PEAK_BUCKETS - 1)) * plotW;
    const lo = peaks[i * 2];
    const hi = peaks[i * 2 + 1];
    ctx.moveTo(x, mid - hi * amp);
    ctx.lineTo(x, mid - lo * amp);
  }
  ctx.stroke();
}

function drawState(ctx, w, h, meta, haps, now, controls, playing, colors) {
  // Prefer the authored begin/end window. The haps in a short look-ahead only
  // cover the slices currently being scanned (slow(scan) may stretch them over
  // many cycles), so their min/max is not the whole sample window.
  const authoredBegin = Number(controls.begin);
  const authoredEnd = Number(controls.end);
  let [windowBegin, windowEnd] = Number.isFinite(authoredBegin) && Number.isFinite(authoredEnd)
    ? [authoredBegin, authoredEnd]
    : [0, 1];
  if (!(windowEnd > windowBegin)) [windowBegin, windowEnd] = [0, 1];
  windowBegin = Math.max(0, Math.min(1, windowBegin));
  windowEnd = Math.max(0, Math.min(1, windowEnd));

  drawBackdrop(ctx, w, h);
  drawWaveform(ctx, w, h, meta?.peaks);

  const x0 = 7;
  const plotW = Math.max(1, w - x0 * 2);
  const xOf = (p) => x0 + Math.max(0, Math.min(1, p)) * plotW;

  // Dim everything outside begin/end, then mark the window edges.
  ctx.fillStyle = 'rgba(3, 5, 2, 0.56)';
  ctx.fillRect(0, 0, xOf(windowBegin), h);
  ctx.fillRect(xOf(windowEnd), 0, w - xOf(windowEnd), h);
  ctx.strokeStyle = colors.accent;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.moveTo(xOf(windowBegin), 0);
  ctx.lineTo(xOf(windowBegin), h);
  ctx.moveTo(xOf(windowEnd), 0);
  ctx.lineTo(xOf(windowEnd), h);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const controlSlices = Math.floor(num(controls.slices, 0));
  const sliceBegins = controlSlices > 1
    ? Array.from(
      { length: controlSlices },
      (_, i) => windowBegin + ((windowEnd - windowBegin) * i) / controlSlices,
    )
    : [...new Set(haps.map((h) => num(h.value?.begin, 0)))]
      .filter((p) => p >= windowBegin && p <= windowEnd)
      .sort((a, b) => a - b);
  if (sliceBegins.length) {
    const stride = Math.max(1, Math.ceil(sliceBegins.length / 90));
    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < sliceBegins.length; i += stride) {
      const x = xOf(sliceBegins[i]);
      ctx.moveTo(x, 3);
      ctx.lineTo(x, h - 3);
    }
    ctx.stroke();
  }

  if (!playing) return;

  let heads = 0;
  for (const hap of haps) {
    if (!active(hap, now)) continue;
    if (num(hap.value?.gain, 1) <= 0.0005) continue;
    const [begin, end] = hapWindow(hap);
    let u = (now - num(hap.whole?.begin, 0)) / Math.max(1e-9, num(hap.whole?.duration, 1));
    u = Math.max(0, Math.min(1, u));
    if (num(hap.value?.speed, 1) < 0) u = 1 - u;
    const x = xOf(begin + (end - begin) * u);
    ctx.fillStyle = colors.active;
    ctx.globalAlpha = 0.12;
    ctx.fillRect(xOf(begin), 2, Math.max(1, xOf(end) - xOf(begin)), h - 4);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = colors.head;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, 5);
    ctx.lineTo(x, h - 5);
    ctx.stroke();
    ctx.fillStyle = colors.head;
    ctx.beginPath();
    ctx.arc(x, 4, 2.3, 0, Math.PI * 2);
    ctx.fill();
    if (++heads >= 24) break;
  }
}

export function createGrainViz(opts) {
  const el = document.createElement('div');
  el.className = 'grain-viz';
  const head = document.createElement('div');
  head.className = 'gv-head';
  const canvas = document.createElement('canvas');
  canvas.className = 'gv-canvas';
  const foot = document.createElement('div');
  foot.className = 'gv-foot';
  el.append(head, canvas, foot);

  const ctx = canvas.getContext('2d');
  const colors = {
    accent: '#b3d80d',
    head: '#e3f07a',
    grid: '#35402a',
    active: '#b3d80d',
  };
  const readControls = () => (typeof opts.controls === 'function'
    ? opts.controls()
    : (opts.controls || {}));
  const match = (hap) => {
    if (opts.label) return hap?.value?.label === opts.label;
    return !!opts.sample && sampleBase(hap?.value?.s) === opts.sample;
  };

  let meta = null;
  let loading = false;
  let loadError = '';
  let raf = 0;
  let destroyed = false;
  let last = 0;
  let lastHead = '';
  let lastFoot = '';
  let requested = false;

  const ensureBuffer = (haps) => {
    if (meta || loading || requested) return;
    requested = true;
    const hap = haps.find((h) => sampleBase(h.value?.s));
    loading = true;
    loadSample(opts.wa, opts.sample, hap)
      .then((m) => {
        if (destroyed) return;
        meta = m;
        loading = false;
      })
      .catch((e) => {
        if (destroyed) return;
        loading = false;
        loadError = e?.message || 'no waveform';
      });
  };

  const draw = () => {
    if (destroyed) return;
    const width = Math.max(120, Math.floor((el.clientWidth || 240) - 12));
    const height = 82;
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const now = num(opts.getNow?.(), 0);
    const pat = opts.getPattern?.();
    let haps = [];
    if (pat?.queryArc) {
      try {
        haps = pat.queryArc(Math.max(0, now - 1), now + 2).filter(match);
      } catch {}
    }
    ensureBuffer(haps);

    const controls = readControls();
    const slices = Math.max(2, Math.floor(num(controls.slices, haps.length || 2)));
    const duration = meta?.buffer?.duration;
    const headText = loadError
      ? `${opts.sample || 'sample'} · ${loadError}`
      : `${opts.sample || 'sample'} · ${slices} slices${duration ? ` · ${duration.toFixed(1)}s` : ''}`;
    if (headText !== lastHead) {
      head.textContent = headText;
      lastHead = headText;
    }

    const footText = `begin ${num(controls.begin, 0).toFixed(2)} · end ${num(controls.end, 1).toFixed(2)}`
      + ` · speed ${num(controls.speed, 1).toFixed(2)} · clip ${num(controls.clip, 1).toFixed(2)}`;
    if (footText !== lastFoot) {
      foot.textContent = footText;
      lastFoot = footText;
    }

    if (!meta) {
      drawBackdrop(ctx, width, height);
      ctx.fillStyle = '#768268';
      ctx.font = '9px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(loading ? 'loading waveform…' : 'waveform unavailable', width / 2, height / 2);
      return;
    }

    drawState(ctx, width, height, meta, haps, now, controls, !!opts.isPlaying?.(), colors);
  };

  const loop = (t) => {
    if (destroyed) return;
    if (!last || t - last > 33) {
      last = t;
      draw();
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return {
    el,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
    },
  };
}
