// Benjolin visualizer for the BENJOLIN complex instrument.
//
// Mirrors web/riff-viz.js: reads the live TONE controls, calls the same pure
// planBar() the helper plays, and draws
//   - oscillator A / B square states per step,
//   - the 8-bit rungler register (one row per bit),
//   - the DAC voltage curve,
//   - the voice events (lead / pulse / sub / noise),
//   - header/footer with rates, feedback, seed, register and clock counts.
//
// All instances share one rAF loop; hidden groups are skipped.

import { BITS, STEPS, planBar, regBits } from '/web/benjolin.js';
import { clamp01, num } from '/web/pure.js';
import { canObserve, createVizLoop } from '/web/viz-loop.js';

const COLORS = {
  bg: '#0d100b',
  grid: '#1c2318',
  cell: '#0a0d08',
  text: '#8b9a7a',
  textDim: '#5c6850',
  playhead: '#e3f07a',
  oscA: '#a9c72a',
  oscB: '#7fb0ff',
  bit: '#d9e86b',
  dac: '#ff8a3d',
  kind: { lead: '#a9c72a', pulse: '#7fb0ff', sub: '#e8d24a', noise: '#c77a5a' },
};

function drawBenjolin(ctx, w, h, controls, now, playing) {
  const bar = Math.floor(now + 1e-9);
  const frac = clamp01(now - bar);
  const stepNow = Math.min(STEPS - 1, Math.floor(frac * STEPS));
  const plan = planBar(controls, bar);
  const cur = plan.steps[stepNow];

  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, w, h);

  const left = 25;
  const top = 4;
  const plotW = Math.max(60, w - left - 6);
  const colW = plotW / STEPS;

  // playhead column
  if (playing) {
    ctx.globalAlpha = 0.09;
    ctx.fillStyle = COLORS.playhead;
    ctx.fillRect(left + stepNow * colW, top, colW, h - top - 4);
    ctx.globalAlpha = 1;
  }

  // oscillator squares
  const sqH = 8;
  const sqRows = [
    { label: 'A', key: 'sqA', color: COLORS.oscA, y: top },
    { label: 'B', key: 'sqB', color: COLORS.oscB, y: top + sqH + 1 },
  ];
  ctx.font = '7px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const row of sqRows) {
    ctx.fillStyle = row.color;
    ctx.fillText(row.label, left - 4, row.y + sqH / 2 + 0.5);
    for (let s = 0; s < STEPS; s++) {
      ctx.fillStyle = plan.steps[s][row.key] ? row.color : COLORS.cell;
      ctx.globalAlpha = plan.steps[s][row.key] ? 0.85 : 1;
      ctx.fillRect(left + s * colW + 0.5, row.y, colW - 1, sqH);
      ctx.globalAlpha = 1;
    }
  }

  // rungler register: one row per bit, newest bit on the left
  const bitY = top + 2 * (sqH + 1) + 7;
  const bitH = 4;
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('REG', left - 4, bitY + (BITS * (bitH + 1)) / 2);
  for (let s = 0; s < STEPS; s++) {
    const bits = regBits(plan.steps[s].reg);
    for (let b = 0; b < BITS; b++) {
      ctx.fillStyle = bits[b] ? COLORS.bit : COLORS.cell;
      ctx.globalAlpha = bits[b] ? 0.9 : 1;
      ctx.fillRect(left + s * colW + 0.5, bitY + b * (bitH + 1), colW - 1, bitH);
      ctx.globalAlpha = 1;
    }
  }

  // DAC curve
  const dacY = bitY + BITS * (bitH + 1) + 7;
  const dacH = 24;
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('DAC', left - 4, dacY + dacH / 2);
  ctx.strokeStyle = COLORS.grid;
  ctx.strokeRect(left + 0.5, dacY + 0.5, plotW - 1, dacH - 1);
  ctx.strokeStyle = COLORS.dac;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let s = 0; s < STEPS; s++) {
    const x = left + (s + 0.5) * colW;
    const y = dacY + dacH - 2 - plan.steps[s].dac * (dacH - 4);
    if (s === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = COLORS.playhead;
  ctx.beginPath();
  ctx.arc(left + (stepNow + 0.5) * colW, dacY + dacH - 2 - cur.dac * (dacH - 4), 2, 0, Math.PI * 2);
  ctx.fill();

  // voice events
  const evY = dacY + dacH + 7;
  const kinds = ['lead', 'pulse', 'sub', 'noise'];
  const evH = 4;
  kinds.forEach((kind, r) => {
    const y = evY + r * (evH + 1);
    ctx.fillStyle = COLORS.kind[kind];
    ctx.fillText(kind.toUpperCase().slice(0, 4), left - 4, y + evH / 2);
    for (let s = 0; s < STEPS; s++) {
      const on = plan.steps[s].events.some((e) => e.kind === kind);
      ctx.fillStyle = on ? COLORS.kind[kind] : COLORS.cell;
      ctx.globalAlpha = on ? 0.95 : 1;
      ctx.fillRect(left + s * colW + 0.5, y, colW - 1, evH);
      ctx.globalAlpha = 1;
    }
  });

  // beat lines
  for (let s = 0; s <= STEPS; s += 4) {
    const x = left + s * colW;
    ctx.strokeStyle = s === 0 ? COLORS.grid : COLORS.grid;
    ctx.beginPath();
    ctx.moveTo(Math.round(x) + 0.5, top);
    ctx.lineTo(Math.round(x) + 0.5, evY + kinds.length * (evH + 1));
    ctx.stroke();
  }

  // playhead line
  if (playing) {
    const x = left + frac * STEPS * colW;
    ctx.strokeStyle = COLORS.playhead;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, evY + kinds.length * (evH + 1));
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

export const pokeBenjolinViz = vizLoop.poke;

export function createBenjolinViz(opts) {
  const el = document.createElement('div');
  el.className = 'benjolin-viz';
  const head = document.createElement('div');
  head.className = 'bj-head';
  const canvas = document.createElement('canvas');
  canvas.className = 'bj-canvas';
  const foot = document.createElement('div');
  foot.className = 'bj-foot';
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
    const { plan, stepNow, cur } = drawBenjolin(ctx, width, height, controls, now, playing);

    const headText = `Benjolin · A ${plan.rateA.toFixed(2)} B ${plan.rateB.toFixed(2)}`
      + ` · feedback ${Math.round(plan.feedback * 100)} · seed ${plan.seed}`;
    if (headText !== lastHead) {
      head.textContent = headText;
      lastHead = headText;
    }
    const bits = regBits(cur.reg).join('');
    const kinds = cur.events.map((e) => e.kind).join(' ') || '–';
    const footText = `bar ${plan.bar} · step ${stepNow + 1}/${STEPS} · reg ${bits} (${cur.reg})`
      + ` · dac ${cur.dac.toFixed(2)} · clocks A ${cur.clocksA} B ${cur.clocksB} · ${kinds}`;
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
