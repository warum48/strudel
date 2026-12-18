// Glitch Master visualizer for the SFX panel.
//
// The Glitch DSP lives inside an AssemblyScript WASM module, so the panel can
// only see its parameters, not its internal state. This display follows the
// same per-1/32-tick scheduling logic as src-assembly/index.ts (burst lengths,
// probability factors, kick/snare accent tables) with a deterministic display
// RNG: it shows the character and density of the glitch, not the exact
// samples. Nothing here touches the audio path.
//
// All instances share one rAF loop; detached hosts are skipped.

import { clamp, clamp01, hash4, num } from './pure.js';
import { canObserve, createVizLoop } from './viz-loop.js';

const TICKS = 32;
const KW = [1.0, 0.15, 0.25, 0.1, 0.35, 0.1, 0.55, 0.2, 0.7, 0.1, 0.3, 0.15, 0.3, 0.25, 0.5, 0.15];
const SW = [0.0, 0.0, 0.1, 0.05, 0.9, 0.1, 0.15, 0.3, 0.1, 0.05, 0.2, 0.1, 0.85, 0.15, 0.3, 0.4];
const LANES = [
  { id: 'repeat', label: 'REP', p: 'repeat', factor: 0.22, hold: true, color: '#a9c72a' },
  { id: 'reverse', label: 'REV', p: 'reverse', factor: 0.15, hold: true, color: '#7fb0ff' },
  { id: 'grain', label: 'GRN', p: 'grain', factor: 0.07, hold: true, color: '#e8d24a' },
  { id: 'stutter', label: 'STU', p: 'stutter', factor: 0.12, hold: true, color: '#ff8a3d' },
  { id: 'tape', label: 'TAP', p: 'tape', factor: 0.05, hold: true, color: '#c77a5a' },
  { id: 'crush', label: 'CRS', p: 'crush', factor: 0.1, hold: true, color: '#d9e86b' },
];
const DISPLAY_SEED = 7;

// Display-only mirror of the Glitch scheduling. Returns per-tick lane rows and
// the synthetic kick/snare marks of one bar.
export function planGlitch(P, bar) {
  const amount = clamp(num(P.amount, 0.6), 0, 1);
  const chaos = clamp(num(P.chaos, 0.5), 0, 1);
  const kickD = clamp(num(P.kick, 0), 0, 1);
  const snareD = clamp(num(P.snare, 0), 0, 1);
  const barN = Math.floor(Number(bar) || 0);
  const rows = LANES.map(() => new Array(TICKS).fill(0));
  const bursts = LANES.map(() => 0);
  const kicks = new Array(TICKS).fill(0);
  const snares = new Array(TICKS).fill(0);

  for (let t = 0; t < TICKS; t++) {
    const abs = barN * TICKS + t;
    if ((t & 1) === 0) {
      const s16 = t >> 1;
      if (hash4(DISPLAY_SEED, 201, abs, 0) < kickD * KW[s16] * 1.3) kicks[t] = 1;
      if (hash4(DISPLAY_SEED, 202, abs, 0) < snareD * SW[s16] * 1.3) snares[t] = 1;
    }
    LANES.forEach((lane, li) => {
      if (bursts[li] > 0) {
        bursts[li]--;
        rows[li][t] = 1;
        return;
      }
      const prob = clamp(num(P[lane.p], 0), 0, 1) * amount * lane.factor;
      if (hash4(DISPLAY_SEED, 210 + li, abs, 0) < prob) {
        rows[li][t] = 1;
        bursts[li] = lane.hold ? 2 + Math.floor(hash4(DISPLAY_SEED, 230 + li, abs, 0) * 15) : 1;
      }
    });
  }
  return { bar: barN, rows, kicks, snares, amount, chaos };
}

function drawGlitch(ctx, w, h, controls, now, playing) {
  const bar = Math.floor(now + 1e-9);
  const frac = clamp01(now - bar);
  const tickNow = Math.min(TICKS - 1, Math.floor(frac * TICKS));
  const plan = planGlitch(controls, bar);

  ctx.fillStyle = '#0d100b';
  ctx.fillRect(0, 0, w, h);

  const left = 28;
  const top = 5;
  const plotW = Math.max(60, w - left - 6);
  const colW = plotW / TICKS;
  const rowH = 11;

  if (playing) {
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#e3f07a';
    ctx.fillRect(left + tickNow * colW, top, colW, h - top - 4);
    ctx.globalAlpha = 1;
  }

  ctx.font = '7px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  LANES.forEach((lane, li) => {
    const y = top + li * rowH;
    ctx.fillStyle = lane.color;
    ctx.fillText(lane.label, left - 4, y + rowH / 2);
    for (let t = 0; t < TICKS; t++) {
      const x = left + t * colW;
      ctx.fillStyle = '#0a0d08';
      ctx.fillRect(x + 0.5, y + 0.5, colW - 1, rowH - 1);
      if (plan.rows[li][t]) {
        ctx.fillStyle = lane.color;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(x + 1, y + 1, colW - 2, rowH - 2);
        ctx.globalAlpha = 1;
      }
    }
  });

  const dy = top + LANES.length * rowH + 5;
  for (const [label, arr, color] of [['KCK', plan.kicks, '#a9c72a'], ['SNR', plan.snares, '#7fb0ff']]) {
    const r = label === 'KCK' ? 0 : 1;
    ctx.fillStyle = color;
    ctx.fillText(label, left - 4, dy + r * (rowH + 1) + rowH / 2);
    for (let t = 0; t < TICKS; t++) {
      const x = left + t * colW;
      ctx.fillStyle = arr[t] ? color : '#0a0d08';
      ctx.fillRect(x + 0.5, dy + r * (rowH + 1), colW - 1, rowH - 1);
    }
  }

  for (let t = 0; t <= TICKS; t += 4) {
    const x = left + t * colW;
    ctx.strokeStyle = t % 16 === 0 ? '#2f3c25' : '#1c2318';
    ctx.beginPath();
    ctx.moveTo(Math.round(x) + 0.5, top);
    ctx.lineTo(Math.round(x) + 0.5, dy + 2 * (rowH + 1));
    ctx.stroke();
  }
  if (playing) {
    const x = left + frac * TICKS * colW;
    ctx.strokeStyle = '#e3f07a';
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, dy + 2 * (rowH + 1));
    ctx.stroke();
  }

  const active = LANES.filter((lane, li) => plan.rows[li][tickNow]).map((lane) => lane.label);
  return { plan, tickNow, active };
}

const vizLoop = createVizLoop((visible) => {
  const first = visible[0];
  const now = num(first.now(), 0);
  for (const inst of visible) inst.update(now);
});
const { instances, ensureLoop } = vizLoop;

export function createGlitchViz(opts) {
  const el = document.createElement('div');
  el.className = 'glitch-viz';
  const head = document.createElement('div');
  head.className = 'gv2-head';
  const canvas = document.createElement('canvas');
  canvas.className = 'gv2-canvas';
  const foot = document.createElement('div');
  foot.className = 'gv2-foot';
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
    const { plan, tickNow, active } = drawGlitch(ctx, width, height, controls, now, playing);

    const headText = `Glitch Master · amount ${plan.amount.toFixed(2)}`
      + ` · chaos ${Math.round(plan.chaos * 100)} · BPM ${Math.round(num(controls.bpm, 120))}`;
    if (headText !== lastHead) {
      head.textContent = headText;
      lastHead = headText;
    }
    const footText = `bar ${plan.bar} · tick ${tickNow + 1}/${TICKS}`
      + ` · ${active.join(' ') || '–'}`;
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
