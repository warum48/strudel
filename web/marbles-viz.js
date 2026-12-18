// Marbles visualizer for the MARBLES complex instrument.
//
// Mirrors web/riff-viz.js: reads the live TONE controls, calls the same pure
// planBar() the helper plays, and draws
//   - the T gate strip,
//   - the X / Y curves (-1..1) with the deja vu repeats ringed,
//   - the quantized degree row and the deja vu distance row,
//   - header/footer with rates, bias, spread and the current step.
//
// All instances share one rAF loop; hidden groups are skipped.

import { STEPS, planBar } from '/web/marbles.js';
import { clamp01, num } from '/web/pure.js';
import { canObserve, createVizLoop } from '/web/viz-loop.js';

const COLORS = {
  bg: '#0d100b',
  grid: '#1c2318',
  beat: '#2f3c25',
  cell: '#0a0d08',
  text: '#8b9a7a',
  textDim: '#5c6850',
  playhead: '#e3f07a',
  x: '#a9c72a',
  y: '#7fb0ff',
  repeat: '#ff8a3d',
  gate: '#e8d24a',
};

function drawMarbles(ctx, w, h, controls, now, playing) {
  const bar = Math.floor(now + 1e-9);
  const frac = clamp01(now - bar);
  const stepNow = Math.min(STEPS - 1, Math.floor(frac * STEPS));
  const plan = planBar(controls, bar);
  const cur = plan.steps[stepNow];

  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, w, h);

  const left = 24;
  const top = 5;
  const plotW = Math.max(60, w - left - 6);
  const colW = plotW / STEPS;

  if (playing) {
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = COLORS.playhead;
    ctx.fillRect(left + stepNow * colW, top, colW, 126);
    ctx.globalAlpha = 1;
  }

  ctx.font = '7px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  // T gates
  ctx.fillStyle = COLORS.gate;
  ctx.fillText('T', left - 4, top + 4);
  for (let s = 0; s < STEPS; s++) {
    const g = plan.steps[s].gate;
    ctx.fillStyle = g ? COLORS.gate : COLORS.cell;
    ctx.globalAlpha = g ? 0.9 : 1;
    ctx.fillRect(left + s * colW + 0.5, top, colW - 1, 8);
    ctx.globalAlpha = 1;
    if (playing && s === stepNow) {
      ctx.strokeStyle = COLORS.playhead;
      ctx.strokeRect(left + s * colW + 1.5, top + 1.5, colW - 3, 5);
    }
  }

  // X / Y curves
  const curveTop = top + 8 + 7;
  const curveH = 56;
  const yOf = (v) => curveTop + (1 - (v + 1) / 2) * curveH;
  ctx.fillStyle = '#0a0d08';
  ctx.fillRect(left, curveTop, plotW, curveH);
  for (let k = -1; k <= 1; k++) {
    const y = yOf(k);
    ctx.strokeStyle = k === 0 ? COLORS.beat : COLORS.grid;
    ctx.beginPath();
    ctx.moveTo(left, Math.round(y) + 0.5);
    ctx.lineTo(left + plotW, Math.round(y) + 0.5);
    ctx.stroke();
  }
  for (let s = 0; s <= STEPS; s += 4) {
    const x = left + s * colW;
    ctx.strokeStyle = COLORS.grid;
    ctx.beginPath();
    ctx.moveTo(Math.round(x) + 0.5, curveTop);
    ctx.lineTo(Math.round(x) + 0.5, curveTop + curveH);
    ctx.stroke();
  }
  const poly = (key, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    plan.steps.forEach((st, s) => {
      const x = left + (s + 0.5) * colW;
      const y = yOf(st[key]);
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.lineWidth = 1;
  };
  poly('y', COLORS.y);
  poly('x', COLORS.x);
  for (let s = 0; s < STEPS; s++) {
    const st = plan.steps[s];
    const x = left + (s + 0.5) * colW;
    ctx.fillStyle = COLORS.x;
    ctx.beginPath();
    ctx.arc(x, yOf(st.x), 1.6, 0, Math.PI * 2);
    ctx.fill();
    if (st.repeat > 0) {
      ctx.strokeStyle = COLORS.repeat;
      ctx.beginPath();
      ctx.arc(x, yOf(st.x), 3.2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Quantized degree row
  const degTop = curveTop + curveH + 6;
  const degH = 17;
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('DEG', left - 4, degTop + degH / 2);
  ctx.fillStyle = '#0a0d08';
  ctx.fillRect(left, degTop, plotW, degH);
  for (let s = 0; s < STEPS; s++) {
    const st = plan.steps[s];
    if (!st.gate) continue;
    const x = left + (s + 0.5) * colW;
    const y = degTop + degH - 2 - (st.degree / Math.max(1, plan.span)) * (degH - 4);
    ctx.fillStyle = COLORS.x;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(x - Math.max(1, colW / 2 - 1), y - 1.5, Math.max(2, colW - 2), 3);
    ctx.globalAlpha = 1;
  }

  // Deja vu distance row
  const repTop = degTop + degH + 5;
  const repH = 16;
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('DJV', left - 4, repTop + repH / 2);
  ctx.fillStyle = '#0a0d08';
  ctx.fillRect(left, repTop, plotW, repH);
  for (let s = 0; s < STEPS; s++) {
    const r = plan.steps[s].repeat;
    if (!r) continue;
    const x = left + s * colW;
    const bh = Math.max(2, (Math.min(r, 16) / 16) * (repH - 2));
    ctx.fillStyle = COLORS.repeat;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(x + 0.5, repTop + repH - 1 - bh, colW - 1, bh);
    ctx.globalAlpha = 1;
  }

  if (playing) {
    const x = left + frac * STEPS * colW;
    ctx.strokeStyle = COLORS.playhead;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, repTop + repH);
    ctx.stroke();
  }

  return { plan, stepNow, cur };
}

const vizLoop = createVizLoop((visible) => {
  const first = visible[0];
  const now = num(first.now(), 0);
  for (const inst of visible) inst.update(now);
});
const { instances, ensureLoop } = vizLoop;

export const pokeMarblesViz = vizLoop.poke;

export function createMarblesViz(opts) {
  const el = document.createElement('div');
  el.className = 'marbles-viz';
  const head = document.createElement('div');
  head.className = 'mb-head';
  const canvas = document.createElement('canvas');
  canvas.className = 'mb-canvas';
  const foot = document.createElement('div');
  foot.className = 'mb-foot';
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
    if (!onScreen) return false;
    if (!el.getClientRects().length) return false;
    return true;
  };

  const update = (now) => {
    if (destroyed) return;
    const width = Math.max(160, Math.floor((el.clientWidth || 280) - 12));
    const height = 152;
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
    const playing = !!opts.isPlaying?.();
    const { plan, stepNow, cur } = drawMarbles(ctx, width, height, controls, now, playing);

    const headText = `Marbles · T ${plan.rate.toFixed(2)} · X ${plan.span} deg`
      + ` · déja vu ${Math.round(plan.dejaVu * 100)} · seed ${plan.seed}`;
    if (headText !== lastHead) {
      head.textContent = headText;
      lastHead = headText;
    }
    const footText = `bar ${plan.bar} · step ${stepNow + 1}/${STEPS} · ${cur.gate ? 'gate' : 'rest'}`
      + ` · X ${cur.x.toFixed(2)} Y ${cur.y.toFixed(2)} · deg ${cur.degree}`
      + ` · repeat ${cur.repeat}`;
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
