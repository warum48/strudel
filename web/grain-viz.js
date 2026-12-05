// Compact waveform / slice / grain visualizer for one sample-based instrument.
//
// It reads the live Strudel pattern (not the source text), so striate(), slow(),
// fast(), sometimesBy(rev), masks and automation are reflected exactly as the
// engine will play them. The audio buffer is used only for the waveform and its
// duration; everything else comes from haps.
//
// All instances share one 30fps rAF loop and one pattern query per tick. Hidden
// groups are skipped entirely, so a collapsed TONE column costs nothing.

const PEAK_BUCKETS = 1024;
const MAX_BUFFER_CACHE = 8;
const MAX_TRAIL = 32;
const MAX_CLOUD = 220;
const BUFFER_CACHE = new Map();
const instances = new Set();
const canObserve = typeof IntersectionObserver === 'function';

let raf = 0;
let lastTick = 0;

const num = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const clamp01 = (n) => Math.max(0, Math.min(1, n));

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
  if (BUFFER_CACHE.size >= MAX_BUFFER_CACHE) {
    BUFFER_CACHE.delete(BUFFER_CACHE.keys().next().value);
  }
  BUFFER_CACHE.set(url, meta);
  return meta;
}

function hapWindow(hap) {
  const begin = clamp01(num(hap?.value?.begin, 0));
  const end = clamp01(num(hap?.value?.end, 1));
  return end > begin ? [begin, end] : [0, 1];
}

function inferSliceCount(haps) {
  for (const hap of haps) {
    const [begin, end] = hapWindow(hap);
    const width = end - begin;
    if (width > 0.0001 && width < 0.999) return Math.max(2, Math.round(1 / width));
  }
  const variants = haps
    .map((hap) => Number(hap?.value?.n))
    .filter((n) => Number.isFinite(n) && n >= 0);
  if (variants.length) return Math.max(...variants) + 1;
  return 0;
}

function hasSliceWidth(haps) {
  return haps.some((hap) => {
    const [begin, end] = hapWindow(hap);
    const width = end - begin;
    return width > 0.0001 && width < 0.999;
  });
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

function drawState(ctx, w, h, meta, haps, now, controls, opts, playing, colors) {
  const overlayColors = new Map((opts.overlays || []).map((o) => [o.label, o.color]));
  const isOverlay = (hap) => overlayColors.has(hap?.value?.label);
  const colorFor = (hap) => overlayColors.get(hap?.value?.label) || colors.head;

  const useAuthoredWindow = opts.windowMode !== 'sample';
  const authoredBegin = useAuthoredWindow ? Number(controls.begin) : NaN;
  const authoredEnd = useAuthoredWindow ? Number(controls.end) : NaN;
  let [windowBegin, windowEnd] = Number.isFinite(authoredBegin) && Number.isFinite(authoredEnd)
    ? [authoredBegin, authoredEnd]
    : [0, 1];
  if (!(windowEnd > windowBegin)) [windowBegin, windowEnd] = [0, 1];
  windowBegin = clamp01(windowBegin);
  windowEnd = clamp01(windowEnd);

  const cloudH = opts.mode === 'break' ? 20 : 17;
  const waveH = h - cloudH - 2;
  const x0 = 7;
  const plotW = Math.max(1, w - x0 * 2);
  const xOf = (p) => x0 + clamp01(p) * plotW;

  drawBackdrop(ctx, w, h);
  drawWaveform(ctx, w, waveH, meta?.peaks);

  ctx.fillStyle = 'rgba(3, 5, 2, 0.56)';
  ctx.fillRect(0, 0, xOf(windowBegin), waveH);
  ctx.fillRect(xOf(windowEnd), 0, w - xOf(windowEnd), waveH);
  ctx.strokeStyle = colors.accent;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.moveTo(xOf(windowBegin), 0);
  ctx.lineTo(xOf(windowBegin), waveH);
  ctx.moveTo(xOf(windowEnd), 0);
  ctx.lineTo(xOf(windowEnd), waveH);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const widthSlices = hasSliceWidth(haps) ? inferSliceCount(haps) : 0;
  const controlSlices = Math.floor(num(controls.slices, widthSlices || 0));
  const sliceBegins = controlSlices > 1
    ? Array.from(
      { length: controlSlices },
      (_, i) => windowBegin + ((windowEnd - windowBegin) * i) / controlSlices,
    )
    : [...new Set(haps.map((hap) => num(hap.value?.begin, 0)))]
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
      ctx.lineTo(x, waveH - 3);
    }
    ctx.stroke();
  }

  const scan = num(controls.scan, 0);
  const density = Math.max(0.01, num(controls.density, 1));
  if (scan > 0) {
    const coarse = ((now * density) / scan) % 1;
    const p = windowBegin + (windowEnd - windowBegin) * (coarse < 0 ? coarse + 1 : coarse);
    const x = xOf(p);
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = colors.scan;
    ctx.fillRect(x - 3, 0, 6, waveH);
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = colors.scan;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, waveH);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = colors.scan;
    ctx.beginPath();
    ctx.moveTo(x - 4, 0);
    ctx.lineTo(x + 4, 0);
    ctx.lineTo(x, 6);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const cps = Math.max(1e-6, num(opts.getCps?.(), 1));
  const trailSec = 0.3 + Math.min(0.8, Math.max(0, num(controls.echo, 0)) * 1.1);

  // A Hap's duration getter already multiplies by clip; this is the same
  // event length the scheduler hands to superdough. Without clip, a sample is
  // cut to its slice duration instead.
  const audibleCycles = (hap) => {
    if (hap?.value?.clip != null) {
      return Math.max(1e-9, num(hap.duration, num(hap.whole?.duration, 1)));
    }
    const [begin, end] = hapWindow(hap);
    const speed = Math.abs(num(hap.value?.speed, 1)) || 1;
    const bufferDuration = num(meta?.buffer?.duration, 0);
    if (!(bufferDuration > 0)) return Math.max(1e-9, num(hap.whole?.duration, 1));
    return Math.max(1e-9, ((end - begin) * bufferDuration / speed) * cps);
  };

  const isAudible = (hap) => {
    const start = num(hap.whole?.begin, 0);
    return now >= start && now < start + audibleCycles(hap);
  };

  // With .clip(...) present, the source runs for the (clip-scaled) event
  // duration and can continue past `end`, covering several slice cells.
  const audibleWindow = (hap) => {
    const [begin, end] = hapWindow(hap);
    if (hap?.value?.clip == null) return [begin, end];
    const bufferDuration = num(meta?.buffer?.duration, 0);
    const eventSeconds = audibleCycles(hap) / cps;
    const speed = Math.abs(num(hap.value?.speed, 1)) || 1;
    if (!(bufferDuration > 0) || !(eventSeconds > 0)) return [begin, end];
    const heardEnd = clamp01(begin + (eventSeconds * speed) / bufferDuration);
    return [begin, Math.max(begin + 0.0005, heardEnd)];
  };

  if (playing) {
    let trail = 0;
    for (const hap of haps) {
      if (isOverlay(hap)) continue;
      const start = num(hap.whole?.begin, 0);
      const age = (now - start) / cps;
      if (age < 0 || age > trailSec) continue;
      const [begin, end] = audibleWindow(hap);
      const alpha = (1 - age / trailSec) * 0.2;
      ctx.globalAlpha = Math.max(0.02, alpha);
      ctx.fillStyle = colors.active;
      ctx.fillRect(xOf(begin), 1, Math.max(1, xOf(end) - xOf(begin)), waveH - 2);
      ctx.globalAlpha = 1;
      if (++trail >= MAX_TRAIL) break;
    }
  }

  let activeCount = 0;
  if (playing) {
    for (const hap of haps) {
      if (!isAudible(hap)) continue;
      if (num(hap.value?.gain, 1) <= 0.0005) continue;
      activeCount++;
      const [begin, end] = audibleWindow(hap);
      let u = (now - num(hap.whole?.begin, 0)) / audibleCycles(hap);
      u = clamp01(u);
      if (num(hap.value?.speed, 1) < 0) u = 1 - u;
      const x = xOf(begin + (end - begin) * u);
      const color = colorFor(hap);
      ctx.globalAlpha = 0.13;
      ctx.fillStyle = color;
      ctx.fillRect(xOf(begin), 2, Math.max(1, xOf(end) - xOf(begin)), waveH - 4);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x, 5);
      ctx.lineTo(x, waveH - 5);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, 4, 2.3, 0, Math.PI * 2);
      ctx.fill();
      if (activeCount >= 24) break;
    }
  }

  const t0 = now - 1;
  const t1 = now + 1;
  const stripY = waveH + 4;
  ctx.strokeStyle = '#25301f';
  ctx.beginPath();
  ctx.moveTo(0, stripY - 1);
  ctx.lineTo(w, stripY - 1);
  ctx.stroke();

  if (opts.mode === 'break') {
    // Slice sequencer: the order/repeats matter more than a grain cloud.
    const cycle = Math.floor(now);
    const seq = haps
      .filter((hap) => !isOverlay(hap))
      .filter((hap) => {
        const b = num(hap.whole?.begin, 0);
        return b >= cycle && b < cycle + 1;
      })
      .sort((a, b) => num(a.whole?.begin, 0) - num(b.whole?.begin, 0));
    const count = Math.max(1, hasSliceWidth(haps)
      ? inferSliceCount(haps)
      : (num(opts.stepHint, 0) || seq.length || 16));
    const slot = 1 / count;
    const stripTop = waveH + 3;
    const stripH = h - stripTop - 1;
    ctx.fillStyle = '#090c07';
    ctx.fillRect(0, stripTop, w, stripH);
    let drawn = 0;
    for (const hap of seq) {
      const start = num(hap.whole?.begin, 0);
      const nRaw = Number(hap.value?.n);
      const [begin] = hapWindow(hap);
      const idx = Number.isFinite(nRaw) ? Math.floor(nRaw) : Math.round(begin / slot) % count;
      const cellW = Math.max(5, w * slot - 1);
      const x = Math.max(0, Math.min(w - cellW, (start - cycle) * w));
      const activeNow = isAudible(hap) && now >= start;
      ctx.fillStyle = activeNow ? colors.head : (start < now ? '#34402a' : '#1d2519');
      ctx.fillRect(x, stripTop, cellW, stripH);
      ctx.fillStyle = activeNow ? '#0d140b' : '#8b9a7a';
      ctx.font = '7px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(idx), x + cellW / 2, stripTop + stripH / 2 + 0.5);
      if (++drawn >= 64) break;
    }
  } else {
    // Grain rain: events on a short time axis, so fast densities are visible
    // even when each individual head is too short to catch in a 30fps frame.
    let cloud = 0;
    for (const hap of haps) {
      if (isOverlay(hap)) continue;
      const start = num(hap.whole?.begin, 0);
      if (start < t0 || start > t1) continue;
      const x = (clamp01((start - t0) / (t1 - t0)) * w);
      const gain = clamp01(num(hap.value?.gain, 1));
      ctx.globalAlpha = start <= now ? 0.8 : 0.28;
      ctx.fillStyle = start <= now ? colors.head : colors.grid;
      const hgt = 3 + gain * (cloudH - 5);
      ctx.fillRect(x - 1, h - 2 - hgt, 2, hgt);
      ctx.globalAlpha = 1;
      if (++cloud >= MAX_CLOUD) break;
    }
  }

  return activeCount;
}

function tick(t) {
  const visible = [...instances].filter((inst) => inst.visible());
  if (!instances.size || (!visible.length && canObserve)) {
    raf = 0;
    return;
  }
  raf = requestAnimationFrame(tick);
  if (!visible.length) return;
  const live = visible.some((inst) => inst.playing());
  if (t - lastTick < (live ? 33 : 120)) return;
  lastTick = t;
  const first = visible[0];
  const now = num(first.now(), 0);
  const pattern = first.pattern();
  let haps = [];
  if (pattern?.queryArc) {
    try {
      haps = pattern.queryArc(Math.max(0, now - 1.5), now + 2.5);
    } catch {}
  }
  for (const inst of visible) inst.update({ now, haps });
}

function ensureLoop() {
  if (!raf) raf = requestAnimationFrame(tick);
}

export function pokeGrainViz() {
  for (const inst of instances) inst.poke();
  ensureLoop();
}

if (typeof window !== 'undefined') {
  window.addEventListener('strudex:flyout-moved', pokeGrainViz);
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
    scan: '#ff8a3d',
  };
  const overlayLabels = new Set((opts.overlays || []).map((o) => o.label));
  const readControls = () => (typeof opts.controls === 'function'
    ? opts.controls()
    : (opts.controls || {}));
  const match = (hap) => {
    const label = hap?.value?.label;
    if (opts.label && label === opts.label) return true;
    if (overlayLabels.has(label)) return true;
    return !opts.label && !!opts.sample && sampleBase(hap?.value?.s) === opts.sample;
  };

  let meta = null;
  let metaKey = null;
  let loading = false;
  let loadError = '';
  let destroyed = false;
  let lastHead = '';
  let lastFoot = '';

  const ensureBuffer = (haps) => {
    const hap = haps.find((h) => sampleBase(h.value?.s));
    const key = sampleBase(hap?.value?.s) || opts.sample;
    if (!key) return;
    if (meta && metaKey === key) return;
    if (loading && metaKey === key) return;
    metaKey = key;
    meta = null;
    loading = true;
    loadError = '';
    loadSample(opts.wa, opts.sample, hap)
      .then((m) => {
        if (destroyed || metaKey !== key) return;
        meta = m;
        loading = false;
      })
      .catch((e) => {
        if (destroyed || metaKey !== key) return;
        loading = false;
        loadError = e?.message || 'no waveform';
      });
  };

  let onScreen = true;
  const observer = canObserve
    ? new IntersectionObserver((entries) => {
      onScreen = entries.some((entry) => entry.isIntersecting);
      if (onScreen) ensureLoop();
    })
    : null;
  observer?.observe(el);

  const visible = () => {
    if (destroyed) return false;
    if (!onScreen) return false;
    if (!el.getClientRects().length) return false;
    return true;
  };

  const update = ({ now, haps }) => {
    if (destroyed) return;
    const width = Math.max(120, Math.floor((el.clientWidth || 240) - 12));
    const height = 101;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const controls = readControls();
    const mine = haps.filter(match);
    ensureBuffer(mine);

    const sampleName = sampleBase(mine.find((h) => h.value?.s)?.value?.s) || opts.sample || 'sample';
    const widthSlices = hasSliceWidth(mine) ? inferSliceCount(mine) : 0;
    const inferred = opts.mode === 'break'
      ? (widthSlices || num(opts.stepHint, 0) || 0)
      : 0;
    const slices = Math.max(2, Math.floor(num(
      controls.slices,
      inferred || (opts.mode === 'break' ? 16 : 0) || mine.length || 2,
    )));
    const duration = meta?.buffer?.duration;
    let activeCount = 0;
    if (meta) {
      activeCount = drawState(
        ctx, width, height, meta, mine, now, controls, opts, !!opts.isPlaying?.(), colors,
      ) || 0;
    } else {
      drawBackdrop(ctx, width, height);
      ctx.fillStyle = '#768268';
      ctx.font = '9px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(loading ? 'loading waveform…' : 'waveform unavailable', width / 2, height / 2);
    }

    const headText = loadError
      ? `${sampleName} · ${loadError}`
      : `${sampleName} · ${slices} ${opts.mode === 'break' ? 'steps' : 'slices'}`
        + `${duration ? ` · ${duration.toFixed(1)}s` : ''}`
        + `${activeCount ? ` · ${activeCount} live` : ''}`;
    if (headText !== lastHead) {
      head.textContent = headText;
      lastHead = headText;
    }

    const authoredWindow = opts.windowMode !== 'sample';
    const winBegin = authoredWindow ? num(controls.begin, 0) : 0;
    const winEnd = authoredWindow ? num(controls.end, 1) : 1;
    const footText = opts.mode === 'break'
      ? `win ${winBegin.toFixed(2)}–${winEnd.toFixed(2)}`
        + ` · steps ${slices} · clip ${num(controls.clip, 1).toFixed(2)}`
      : `win ${winBegin.toFixed(2)}–${winEnd.toFixed(2)}`
        + ` · scan ${num(controls.scan, 0)} · dens ${num(controls.density, 1).toFixed(2)}`
        + ` · spd ${num(controls.speed, 1).toFixed(2)} · clip ${num(controls.clip, 1).toFixed(2)}`;
    if (footText !== lastFoot) {
      foot.textContent = footText;
      lastFoot = footText;
    }
  };

  const instance = {
    el,
    now: () => opts.getNow?.(),
    pattern: () => opts.getPattern?.(),
    playing: () => !!opts.isPlaying?.(),
    visible,
    update,
    poke() {
      onScreen = true;
      ensureLoop();
    },
    destroy() {
      destroyed = true;
      observer?.disconnect();
      instances.delete(instance);
    },
  };
  instances.add(instance);
  ensureLoop();

  return { el, destroy: () => instance.destroy() };
}
