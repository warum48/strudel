// Warps visualizer for the SFX panel.
//
// The Warps DSP is a WASM effect, so this display is parameter-driven: it
// mirrors the same cross-modulation formulas as src/warps.c (which follows the
// MIT Warps DSP) and draws
//   - a scope: sine input (faint) and the processed output (bright), with the
//     internal oscillator as modulator,
//   - the static transfer curve for the current modulator value, with the
//     operating point of the input,
//   - a phase wheel for the frequency-shifter algorithm,
//   - header/footer with algorithm, timbre and oscillator pitch.
//
// Nothing here touches the audio path.

import { clamp, clamp01, num } from './pure.js';
import { canObserve, createVizLoop } from './viz-loop.js';

const ALGOS = ['crossfade', 'wavefold', 'ring mod', 'digital ring', 'xor', 'comparator', 'freq shifter'];
const WAVES = ['sine', 'triangle', 'saw', 'square'];

const softclip = (x) => {
  if (x > 3) return 1;
  if (x < -3) return -1;
  return x * (27 + x * x) / (27 + 9 * x * x);
};

const diode = (x) => {
  const sign = x > 0 ? 1 : -1;
  let dz = Math.abs(x) - 0.667;
  dz += Math.abs(dz);
  dz *= dz;
  return 0.04324765822726063 * dz * sign;
};

export function warpsWave(shape, phase) {
  const ph = ((phase % 1) + 1) % 1;
  if (shape === 0) return Math.sin(2 * Math.PI * ph);
  if (shape === 1) return 1 - 4 * Math.abs(ph - 0.5);
  if (shape === 2) return 2 * ph - 1;
  return ph < 0.5 ? 1 : -1;
}

// Same formulas as the C switch (algorithms 0..5). Returns a bounded value.
export function warpsSample(algo, timbre, carrier, mod) {
  const t = clamp(timbre, 0, 1);
  switch (algo) {
    case 0:
      return carrier * (1 - t) + mod * t;
    case 1:
      return Math.sin((carrier + mod + carrier * mod * 0.25) * (0.15 + t * 1.6) * 1.6);
    case 2: {
      const c = carrier * 2;
      return softclip((diode(mod + c) + diode(mod - c)) * (4 + t * 24));
    }
    case 3: {
      const ring = 4 * mod * carrier * (1 + t * 8);
      return ring / (1 + Math.abs(ring));
    }
    case 4: {
      const a = Math.trunc(clamp(carrier, -1, 1) * 32767);
      const b = Math.trunc(clamp(mod, -1, 1) * 32767);
      const x = (((a ^ b) << 16) >> 16) / 32768;
      const sum = (carrier + mod) * 0.7;
      return clamp(sum + (x - sum) * t, -1, 1);
    }
    case 5: {
      const x = t * 2.995;
      const xi = Math.min(2, Math.floor(x));
      const xf = x - xi;
      const direct = mod < carrier ? mod : carrier;
      const window = Math.abs(mod) > Math.abs(carrier) ? mod : carrier;
      const window2 = Math.abs(mod) > Math.abs(carrier) ? Math.abs(mod) : -Math.abs(carrier);
      const threshold = carrier > 0.05 ? carrier : mod;
      const seq = [direct, threshold, window, window2];
      return seq[xi] + (seq[xi + 1] - seq[xi]) * xf;
    }
    default:
      return carrier;
  }
}

function drawWarps(ctx, w, h, controls, now, playing) {
  const algo = Math.min(ALGOS.length - 1, Math.max(0, Math.round(num(controls.algo, 1))));
  const timbre = clamp01(num(controls.timbre, 0.5));
  const oscMix = clamp01(num(controls.osc_mix, 0.3));
  const drive = 0.6 + clamp01(num(controls.drive, 0.4)) * 3.4;
  const wave = Math.min(3, Math.max(0, Math.round(num(controls.wave, 2))));
  const pitch = num(controls.pitch, 0);
  const freq = 220 * 2 ** (pitch / 12);
  const ratio = clamp(freq / 220, 0.05, 8);
  const algoName = ALGOS[algo];

  ctx.fillStyle = '#0d100b';
  ctx.fillRect(0, 0, w, h);
  ctx.font = '7px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'middle';

  const left = 6;
  const plotW = Math.max(60, w - 12);
  const scopeTop = 5;
  const scopeH = 58;
  const curveTop = scopeTop + scopeH + 14;
  const curveH = Math.max(30, h - curveTop - 14);

  // scope
  ctx.fillStyle = '#0a0d08';
  ctx.fillRect(left, scopeTop, plotW, scopeH);
  ctx.strokeStyle = '#1c2318';
  ctx.beginPath();
  ctx.moveTo(left, scopeTop + scopeH / 2 + 0.5);
  ctx.lineTo(left + plotW, scopeTop + scopeH / 2 + 0.5);
  ctx.stroke();

  const drift = (now * 0.35) % 1;
  const point = (px) => {
    const t = (px / plotW) * 2;
    const inp = Math.sin(2 * Math.PI * t);
    const osc = warpsWave(wave, t * ratio + drift);
    const carrier = clamp(inp * (1 - oscMix) + osc * oscMix, -1.5, 1.5) * drive;
    const out = algo === 6
      ? Math.sin(2 * Math.PI * (t - timbre * 2))
      : softclip(warpsSample(algo, timbre, carrier, osc));
    return { inp, out };
  };
  ctx.strokeStyle = '#3a4432';
  ctx.beginPath();
  for (let px = 0; px <= plotW; px++) {
    const { inp } = point(px);
    const y = scopeTop + scopeH / 2 - inp * (scopeH / 2 - 3);
    if (px === 0) ctx.moveTo(left + px, y);
    else ctx.lineTo(left + px, y);
  }
  ctx.stroke();
  ctx.strokeStyle = '#a9c72a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let px = 0; px <= plotW; px++) {
    const { out } = point(px);
    const y = scopeTop + scopeH / 2 - clamp(out, -1, 1) * (scopeH / 2 - 3);
    if (px === 0) ctx.moveTo(left + px, y);
    else ctx.lineTo(left + px, y);
  }
  ctx.stroke();
  ctx.lineWidth = 1;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#5c6850';
  ctx.fillText('in', left + 2, scopeTop + 7);
  ctx.fillStyle = '#a9c72a';
  ctx.fillText('out', left + 18, scopeTop + 7);

  if (algo === 6) {
    // phase wheel
    const cx = left + plotW / 2;
    const cy = curveTop + curveH / 2;
    const r = Math.min(curveH, plotW) / 2 - 6;
    ctx.strokeStyle = '#1c2318';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    const ang = 2 * Math.PI * timbre + now * 0.5;
    const ex = cx + Math.cos(ang) * r;
    const ey = cy - Math.sin(ang) * r;
    ctx.strokeStyle = '#ff8a3d';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.fillStyle = '#ff8a3d';
    ctx.beginPath();
    ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // transfer curve at the current modulator value
    const osc = warpsWave(wave, drift);
    ctx.fillStyle = '#0a0d08';
    ctx.fillRect(left, curveTop, plotW, curveH);
    ctx.strokeStyle = '#1c2318';
    ctx.beginPath();
    ctx.moveTo(left, curveTop + curveH / 2 + 0.5);
    ctx.lineTo(left + plotW, curveTop + curveH / 2 + 0.5);
    ctx.stroke();
    ctx.strokeStyle = '#7fb0ff';
    ctx.beginPath();
    for (let px = 0; px <= plotW; px++) {
      const x = (px / plotW) * 2 - 1;
      const yv = softclip(warpsSample(algo, timbre, x * drive, osc));
      const y = curveTop + curveH / 2 - clamp(yv, -1, 1) * (curveH / 2 - 3);
      if (px === 0) ctx.moveTo(left + px, y);
      else ctx.lineTo(left + px, y);
    }
    ctx.stroke();
    const x0 = 0;
    const y0 = softclip(warpsSample(algo, timbre, x0 * drive, osc));
    ctx.fillStyle = '#e3f07a';
    ctx.beginPath();
    ctx.arc(left + plotW / 2, curveTop + curveH / 2 - clamp(y0, -1, 1) * (curveH / 2 - 3), 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return { algo, algoName, timbre, freq, wave, oscMix };
}

const vizLoop = createVizLoop((visible) => {
  const first = visible[0];
  const now = num(first.now(), 0);
  for (const inst of visible) inst.update(now);
});
const { instances, ensureLoop } = vizLoop;

export function createWarpsViz(opts) {
  const el = document.createElement('div');
  el.className = 'warps-viz';
  const head = document.createElement('div');
  head.className = 'wp-head';
  const canvas = document.createElement('canvas');
  canvas.className = 'wp-canvas';
  const foot = document.createElement('div');
  foot.className = 'wp-foot';
  el.append(head, canvas, foot);

  const ctx = canvas.getContext('2d');
  const readControls = () => (typeof opts.controls === 'function' ? opts.controls() : (opts.controls || {}));

  let destroyed = false;
  let onScreen = true;
  let lastHead = '';
  let lastFoot = '';

  const observer = canObserve
    ? new IntersectionObserver((entries) => {
      onScreen = entries.some((entry) => entry.isIntersecting);
      if (onScreen) ensureLoop();
    })
    : null;
  observer?.observe(el);

  const visible = () => {
    if (destroyed) return false;
    if (!el.isConnected) return false;
    if (!onScreen) return false;
    if (!el.getClientRects().length) return false;
    return true;
  };

  const update = (now) => {
    if (destroyed) return;
    if (!el.isConnected) { instances.delete(instance); return; }
    const width = Math.max(160, Math.floor((el.clientWidth || 280) - 12));
    const height = 128;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const controls = readControls();
    const playing = !!opts.isPlaying?.();
    const info = drawWarps(ctx, width, height, controls, now, playing);

    const headText = `Warps · ${info.algoName} · timbre ${info.timbre.toFixed(2)}`
      + ` · osc ${Math.round(info.freq)} Hz ${WAVES[info.wave]}`;
    if (headText !== lastHead) {
      head.textContent = headText;
      lastHead = headText;
    }
    const footText = `algo ${info.algo} ${info.algoName} · osc blend ${info.oscMix.toFixed(2)}`;
    if (footText !== lastFoot) {
      foot.textContent = footText;
      lastFoot = footText;
    }
  };

  const instance = {
    el,
    now: () => opts.getNow?.(),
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
