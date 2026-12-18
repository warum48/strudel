// IDM Drummer visualizer for the IDM DRUMMER complex instrument.
//
// Mirrors web/riff-viz.js: reads the live TONE controls, calls the same pure
// planBar() the helper plays, and draws
//   - one row per family (KICK / SNARE / CLICK) over the 32nd-note grid,
//     with layer colour, velocity height, ratchet subdivisions and micro slots,
//   - the four layer rows (which layer fired per step),
//   - the voice ids of the current step (k2, s4, c7 ...),
//   - header/footer with density, chaos, seed and the current step.
//
// All instances share one rAF loop; hidden groups are skipped.

import { planBar } from '/web/idm-drummer.js';
import { clamp01, num } from '/web/pure.js';
import { canObserve, createVizLoop } from '/web/viz-loop.js';

const STEPS = 32;
const COLORS = {
  bg: '#0d100b',
  grid: '#1c2318',
  beat: '#2f3c25',
  cell: '#0a0d08',
  text: '#8b9a7a',
  textDim: '#5c6850',
  playhead: '#e3f07a',
  families: ['#a9c72a', '#7fb0ff', '#e8d24a'],
  labels: ['KICK', 'SNR', 'CLK'],
};

function drawIdm(ctx, w, h, controls, now, playing) {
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
  const rowH = 17;

  if (playing) {
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = COLORS.playhead;
    ctx.fillRect(left + stepNow * colW, top, colW, h - top - 4);
    ctx.globalAlpha = 1;
  }

  ctx.font = '7px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  // family rows
  for (let r = 0; r < 3; r++) {
    const y = top + r * rowH;
    ctx.fillStyle = COLORS.families[r];
    ctx.fillText(COLORS.labels[r], left - 4, y + rowH / 2);
    for (let s = 0; s < STEPS; s++) {
      const x = left + s * colW;
      ctx.fillStyle = COLORS.cell;
      ctx.fillRect(x + 0.5, y + 0.5, colW - 1, rowH - 1);
      const hit = plan.steps[s].hits.find((hh) => hh.kind === r);
      if (hit) {
        const a = 0.45 + 0.55 * clamp01(hit.vel);
        ctx.globalAlpha = a;
        ctx.fillStyle = COLORS.families[r];
        const bh = Math.max(2, (rowH - 2) * clamp01(hit.vel));
        if (hit.ratchet > 1) {
          const sw = (colW - 1) / hit.ratchet;
          for (let k = 0; k < hit.ratchet; k++) ctx.fillRect(x + 0.5 + k * sw, y + 1, Math.max(1, sw - 0.5), bh);
        } else if (hit.slot > 0) {
          ctx.fillRect(x + 0.5 + (hit.slot / 4) * colW, y + 1, Math.max(1, colW / 4 - 0.5), bh);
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

  // layer rows
  const ly = top + 3 * rowH + 7;
  const layerH = 7;
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('LAY', left - 4, ly + (4 * (layerH + 1)) / 2);
  for (let L = 0; L < 4; L++) {
    for (let s = 0; s < STEPS; s++) {
      const x = left + s * colW;
      const kinds = plan.steps[s].hits.filter((hh) => hh.layer === L).map((hh) => hh.kind);
      ctx.fillStyle = COLORS.cell;
      ctx.fillRect(x + 0.5, ly + L * (layerH + 1), colW - 1, layerH);
      if (kinds.length) {
        const seg = (colW - 1) / kinds.length;
        kinds.forEach((kind, k) => {
          ctx.fillStyle = COLORS.families[kind];
          ctx.globalAlpha = 1 - L * 0.16;
          ctx.fillRect(x + 0.5 + k * seg, ly + L * (layerH + 1), Math.max(1, seg - 0.3), layerH);
          ctx.globalAlpha = 1;
        });
      }
    }
  }

  // voice ids of the current step
  const vy = ly + 4 * (layerH + 1) + 10;
  ctx.textAlign = 'left';
  let vx = left;
  if (cur.hits.length) {
    for (const hit of cur.hits) {
      const text = hit.id;
      const tw = ctx.measureText(text).width + 8;
      ctx.fillStyle = COLORS.families[hit.kind];
      ctx.globalAlpha = 0.22;
      ctx.fillRect(vx, vy - 6, tw, 12);
      ctx.globalAlpha = 1;
      ctx.fillStyle = COLORS.families[hit.kind];
      ctx.fillText(text, vx + 4, vy + 0.5);
      vx += tw + 4;
    }
  } else {
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText('–', vx, vy + 0.5);
  }

  // beat lines
  for (let s = 0; s <= STEPS; s += 4) {
    const x = left + s * colW;
    ctx.strokeStyle = s % 16 === 0 ? COLORS.beat : COLORS.grid;
    ctx.beginPath();
    ctx.moveTo(Math.round(x) + 0.5, top);
    ctx.lineTo(Math.round(x) + 0.5, ly + 4 * (layerH + 1));
    ctx.stroke();
  }

  if (playing) {
    const x = left + frac * STEPS * colW;
    ctx.strokeStyle = COLORS.playhead;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, ly + 4 * (layerH + 1));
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

export const pokeIdmDrummerViz = vizLoop.poke;

export function createIdmDrummerViz(opts) {
  const el = document.createElement('div');
  el.className = 'idm-viz';
  const head = document.createElement('div');
  head.className = 'iv-head';
  const canvas = document.createElement('canvas');
  canvas.className = 'iv-canvas';
  const foot = document.createElement('div');
  foot.className = 'iv-foot';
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
    const { plan, stepNow, cur } = drawIdm(ctx, width, height, controls, now, playing);

    const headText = `IDM Drummer · dens ${num(controls.dens, 0).toFixed(2)}`
      + ` · chaos ${Math.round(num(controls.chaos, 0) * 100)} · seed ${Math.round(num(controls.seed, 0))}`;
    if (headText !== lastHead) {
      head.textContent = headText;
      lastHead = headText;
    }
    const voices = cur.hits.map((hh) => `${hh.id}·L${hh.layer}`).join(' ') || '–';
    const footText = `bar ${plan.bar} · step ${stepNow + 1}/${STEPS} · ${voices}`;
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
