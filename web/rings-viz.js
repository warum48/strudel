// Rings visualizer for the RINGS complex instrument.
//
// Mirrors web/riff-viz.js: reads the live TONE controls, calls the same pure
// planBar() the helper plays, and draws
//   - the 16-step pluck strip (accents in orange),
//   - the partial spectrum of every pluck over the bar (octave grid),
//   - the standing wave of the last pluck, still decaying at the current step,
//   - header/footer with model, key, seed and the current pluck.
//
// All instances share one rAF loop; hidden groups are skipped.

import { STEPS, planBar } from '/web/rings.js';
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
  accent: '#ff8a3d',
  models: ['#a9c72a', '#7fb0ff', '#e8d24a', '#ff8a3d'],
};

function drawRings(ctx, w, h, controls, now, playing) {
  const bar = Math.floor(now + 1e-9);
  const frac = clamp01(now - bar);
  const stepNow = Math.min(STEPS - 1, Math.floor(frac * STEPS));
  const plan = planBar(controls, bar);
  const color = COLORS.models[plan.model] || COLORS.models[0];

  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, w, h);

  const left = 24;
  const top = 5;
  const plotW = Math.max(60, w - left - 6);
  const colW = plotW / STEPS;

  // playhead column
  if (playing) {
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = COLORS.playhead;
    ctx.fillRect(left + stepNow * colW, top, colW, h - top - 4);
    ctx.globalAlpha = 1;
  }

  // pluck strip
  ctx.font = '7px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('PLK', left - 4, top + 4);
  for (let s = 0; s < STEPS; s++) {
    const st = plan.steps[s];
    ctx.fillStyle = st.on ? (st.accent ? COLORS.accent : color) : COLORS.cell;
    ctx.globalAlpha = st.on ? 0.9 : 1;
    ctx.fillRect(left + s * colW + 0.5, top, colW - 1, 7);
    ctx.globalAlpha = 1;
    if (playing && s === stepNow) {
      ctx.strokeStyle = COLORS.playhead;
      ctx.strokeRect(left + s * colW + 1.5, top + 1.5, colW - 3, 4);
    }
  }

  // partial spectrum over the bar
  const matrixTop = top + 7 + 6;
  const matrixH = 68;
  let maxAmp = 0;
  for (const st of plan.steps) for (const pt of st.partials) maxAmp = Math.max(maxAmp, pt.amp);
  maxAmp = maxAmp || 1;

  ctx.fillStyle = '#0a0d08';
  ctx.fillRect(left, matrixTop, plotW, matrixH);
  for (let o = 0; o <= 4; o++) {
    const y = matrixTop + matrixH - (o / 4) * matrixH;
    ctx.strokeStyle = o === 0 ? COLORS.beat : COLORS.grid;
    ctx.beginPath();
    ctx.moveTo(left, Math.round(y) + 0.5);
    ctx.lineTo(left + plotW, Math.round(y) + 0.5);
    ctx.stroke();
    if (o > 0 && o < 4) {
      ctx.fillStyle = COLORS.textDim;
      ctx.fillText(`${2 ** o}x`, left - 4, y);
    }
  }
  for (let s = 0; s < STEPS; s += 4) {
    const x = left + s * colW;
    ctx.strokeStyle = COLORS.grid;
    ctx.beginPath();
    ctx.moveTo(Math.round(x) + 0.5, matrixTop);
    ctx.lineTo(Math.round(x) + 0.5, matrixTop + matrixH);
    ctx.stroke();
  }
  for (let s = 0; s < STEPS; s++) {
    const st = plan.steps[s];
    const x = left + (s + 0.5) * colW;
    for (const pt of st.partials) {
      const oct = Math.max(0, Math.min(4, Math.log2(pt.ratio)));
      const y = matrixTop + matrixH - (oct / 4) * matrixH;
      const a = pt.amp / maxAmp;
      ctx.globalAlpha = 0.25 + 0.75 * a;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, 1 + 2.6 * a, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // standing wave of the last pluck
  const waveTop = matrixTop + matrixH + 8;
  const waveH = Math.max(18, h - waveTop - 4);
  const midY = waveTop + waveH / 2;
  let last = null;
  for (let s = stepNow; s >= 0; s--) {
    if (plan.steps[s].on) { last = plan.steps[s]; break; }
  }
  ctx.strokeStyle = COLORS.grid;
  ctx.beginPath();
  ctx.moveTo(left, Math.round(midY) + 0.5);
  ctx.lineTo(left + plotW, Math.round(midY) + 0.5);
  ctx.stroke();
  if (last) {
    const elapsed = stepNow - last.step + frac;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let px = 0; px <= plotW; px++) {
      const u = px / plotW;
      let v = 0;
      last.partials.forEach((pt, k) => {
        const env = Math.exp(-elapsed / (pt.decay * 6 + 1));
        v += (pt.amp / maxAmp) * Math.sin(Math.PI * (k + 1) * u) * env;
      });
      const y = midY - v * (waveH / 2) * 0.9;
      if (px === 0) ctx.moveTo(left + px, y);
      else ctx.lineTo(left + px, y);
    }
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  // playhead line
  if (playing) {
    const x = left + frac * STEPS * colW;
    ctx.strokeStyle = COLORS.playhead;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, waveTop + waveH);
    ctx.stroke();
  }

  const cur = plan.steps[stepNow];
  return { plan, stepNow, cur, last };
}

const vizLoop = createVizLoop((visible) => {
  const first = visible[0];
  const now = num(first.now(), 0);
  for (const inst of visible) inst.update(now);
});
const { instances, ensureLoop } = vizLoop;

export const pokeRingsViz = vizLoop.poke;

export function createRingsViz(opts) {
  const el = document.createElement('div');
  el.className = 'rings-viz';
  const head = document.createElement('div');
  head.className = 'rg-head';
  const canvas = document.createElement('canvas');
  canvas.className = 'rg-canvas';
  const foot = document.createElement('div');
  foot.className = 'rg-foot';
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
    const { plan, stepNow, cur, last } = drawRings(ctx, width, height, controls, now, playing);

    const headText = `Rings · ${plan.modelName} · ${plan.rootName.toUpperCase()} ${plan.modeShort}`
      + ` · seed ${plan.seed}`;
    if (headText !== lastHead) {
      head.textContent = headText;
      lastHead = headText;
    }
    const n = last ? last.partials.length : 0;
    const cv = controls.cvMode != null || controls.cvPitch != null
      ? ` · cv ${num(controls.cvMode, 0) >= 0.5 ? 'replace' : 'layer'}`
      : '';
    const footText = `bar ${plan.bar} · step ${stepNow + 1}/${STEPS}`
      + ` · ${cur.on ? (cur.accent ? 'accent' : 'pluck') : 'rest'}`
      + ` · ${n} partials · bright ${plan.bright.toFixed(2)}`
      + ` · damp ${plan.damp.toFixed(2)} · struct ${plan.struct.toFixed(2)}${cv}`;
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
