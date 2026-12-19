// Jungle Drummer visualizer for the JUNGLE DRUMMER complex instrument.
//
// Mirrors web/dnb-drummer-viz.js: reads the live TONE controls, calls the same
// pure planBar() the helper plays, and draws
//   - one row per family (KCK / SNR / HAT / BRK / PRC / CYM) over the 32nd grid,
//   - a 4-bar phrase strip (the drummer builds 4-bar phrases),
//   - the voice ids of the current step,
//   - header/footer with density, humanize and the current step.
//
// All instances share one rAF loop; hidden groups are skipped.

import { planBar } from '/web/jungle-drummer.js';
import { clamp01, num } from '/web/pure.js';
import { canObserve, createVizLoop } from '/web/viz-loop.js';

const STEPS = 32;
const ROWS = [
  { label: 'KCK', kinds: ['kick'], color: '#a9c72a' },
  { label: 'SNR', kinds: ['snare', 'ghost'], color: '#7fb0ff' },
  { label: 'HAT', kinds: ['hat', 'oh'], color: '#e8d24a' },
  { label: 'BRK', kinds: ['break'], color: '#ff8a3d' },
  { label: 'PRC', kinds: ['perc'], color: '#c77a5a' },
  { label: 'CYM', kinds: ['ride', 'crash'], color: '#d9e86b' },
];
const COLORS = {
  bg: '#0d100b',
  grid: '#1c2318',
  beat: '#2f3c25',
  cell: '#0a0d08',
  textDim: '#5c6850',
  playhead: '#e3f07a',
};

const rowOf = (kind) => ROWS.findIndex((r) => r.kinds.includes(kind));

function drawJungle(ctx, w, h, controls, now, playing) {
  const bar = Math.floor(now + 1e-9);
  const frac = clamp01(now - bar);
  const stepNow = Math.min(STEPS - 1, Math.floor(frac * STEPS));
  const plan = planBar(controls, bar);
  const cur = plan.steps[stepNow];

  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, w, h);

  const left = 27;
  const top = 5;
  const plotW = Math.max(60, w - left - 6);
  const colW = plotW / STEPS;
  const rowH = 11;

  if (playing) {
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = COLORS.playhead;
    ctx.fillRect(left + stepNow * colW, top, colW, h - top - 4);
    ctx.globalAlpha = 1;
  }

  ctx.font = '7px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  for (let r = 0; r < ROWS.length; r++) {
    const y = top + r * rowH;
    ctx.fillStyle = ROWS[r].color;
    ctx.fillText(ROWS[r].label, left - 4, y + rowH / 2);
    for (let s = 0; s < STEPS; s++) {
      const x = left + s * colW;
      ctx.fillStyle = COLORS.cell;
      ctx.fillRect(x + 0.5, y + 0.5, colW - 1, rowH - 1);
      const hit = plan.steps[s].hits.find((hh) => rowOf(hh.kind) === r);
      if (hit) {
        ctx.globalAlpha = 0.4 + 0.6 * clamp01(hit.vel);
        ctx.fillStyle = ROWS[r].color;
        const bh = Math.max(2, (rowH - 2) * clamp01(hit.vel));
        if (hit.ratchet > 1) {
          const sw = (colW - 1) / hit.ratchet;
          for (let k = 0; k < hit.ratchet; k++) ctx.fillRect(x + 0.5 + k * sw, y + 1, Math.max(1, sw - 0.4), bh);
        } else if (hit.slot > 0) {
          ctx.fillRect(x + 0.5 + (hit.slot / 4) * colW, y + 1, Math.max(1, colW / 4 - 0.4), bh);
        } else {
          ctx.fillRect(x + 0.5, y + 1, colW - 1, bh);
        }
        ctx.globalAlpha = 1;
      }
      if (playing && s === stepNow) {
        ctx.strokeStyle = COLORS.playhead;
        ctx.strokeRect(x + 1.5, y + 1.5, colW - 3, rowH - 3);
      }
    }
    ctx.strokeStyle = COLORS.grid;
    ctx.beginPath();
    ctx.moveTo(left, y + rowH + 0.5);
    ctx.lineTo(left + plotW, y + rowH + 0.5);
    ctx.stroke();
  }

  // 4-bar phrase strip
  const py = top + ROWS.length * rowH + 8;
  const cellW = plotW / 4;
  const barInPhrase = ((bar % 4) + 4) % 4;
  ctx.textAlign = 'left';
  for (let b = 0; b < 4; b++) {
    const x = left + b * cellW;
    ctx.fillStyle = b === barInPhrase ? '#1f2a16' : '#11150e';
    ctx.fillRect(x + 1, py, cellW - 2, 12);
    ctx.strokeStyle = b === barInPhrase ? COLORS.playhead : COLORS.grid;
    ctx.strokeRect(x + 1.5, py + 0.5, cellW - 3, 11);
    ctx.fillStyle = b === barInPhrase ? COLORS.playhead : COLORS.textDim;
    ctx.fillText(String(b + 1), x + 4, py + 6.5);
  }

  // voice ids of the current step
  const vy = py + 12 + 10;
  let vx = left;
  if (cur.hits.length) {
    for (const hit of cur.hits) {
      const text = hit.id;
      const tw = ctx.measureText(text).width + 8;
      const color = ROWS[Math.max(0, rowOf(hit.kind))]?.color || COLORS.textDim;
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.22;
      ctx.fillRect(vx, vy - 6, tw, 12);
      ctx.globalAlpha = 1;
      ctx.fillStyle = color;
      ctx.fillText(text, vx + 4, vy + 0.5);
      vx += tw + 4;
    }
  } else {
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText('–', vx, vy + 0.5);
  }

  for (let s = 0; s <= STEPS; s += 4) {
    const x = left + s * colW;
    ctx.strokeStyle = s % 16 === 0 ? COLORS.beat : COLORS.grid;
    ctx.beginPath();
    ctx.moveTo(Math.round(x) + 0.5, top);
    ctx.lineTo(Math.round(x) + 0.5, py + 12);
    ctx.stroke();
  }
  if (playing) {
    const x = left + frac * STEPS * colW;
    ctx.strokeStyle = COLORS.playhead;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, py + 12);
    ctx.stroke();
  }

  return { plan, stepNow, cur, barInPhrase };
}

const vizLoop = createVizLoop((visible) => {
  const first = visible[0];
  const now = num(first.now(), 0);
  for (const inst of visible) inst.update(now);
});
const { instances, ensureLoop } = vizLoop;

export function createJungleDrummerViz(opts) {
  const el = document.createElement('div');
  el.className = 'jungle-viz';
  const head = document.createElement('div');
  head.className = 'jg-head';
  const canvas = document.createElement('canvas');
  canvas.className = 'jg-canvas';
  const foot = document.createElement('div');
  foot.className = 'jg-foot';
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
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const controls = readControls();
    const playing = !!opts.isPlaying?.();
    const { plan, stepNow, cur, barInPhrase } = drawJungle(ctx, width, height, controls, now, playing);

    const headText = `Jungle Drummer · dens ${num(controls.dens, 0).toFixed(2)}`
      + ` · human ${num(controls.human, 0).toFixed(2)} · seed ${Math.round(num(controls.seed, 0))}`;
    if (headText !== lastHead) {
      head.textContent = headText;
      lastHead = headText;
    }
    const voices = cur.hits.map((hh) => hh.id).join(' ') || '–';
    const footText = `bar ${plan.bar} · ${barInPhrase + 1}/4 · step ${stepNow + 1}/${STEPS} · ${voices}`;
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
