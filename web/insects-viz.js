// Insect Planet visualizer for the INSECTS complex instrument.
//
// Reuses the TONE viz shell (.grids-viz / .gd-head / .gd-canvas / .gd-foot)
// and calls the same pure planBar()/sceneAt() the helper plays.
// Draws the 32-slot density strip coloured by insect family, plus the scene
// and the current active families.

import { SCENES, FAMILIES, DEFAULTS, sceneAt, planBar } from '/web/insects.js';
import { clamp01, num } from '/web/pure.js';
import { canObserve, createVizLoop } from '/web/viz-loop.js';

const COLORS = {
  bg: '#0d100b',
  grid: '#1c2318',
  beat: '#2f3c25',
  text: '#8b9a7a',
  playhead: '#e3f07a',
  family: ['#a9c72a', '#c8e86a', '#e8d24a', '#7fb0ff', '#ff8a3d', '#e07ab0', '#9d7fe8', '#5ad0b0', '#b0895a', '#ff5f5f', '#8bd8ff'],
};
const N = 32;

const loop = createVizLoop((list) => {
  for (const inst of list) inst.update(inst.now());
});

export function createInsectsViz(opts) {
  const el = document.createElement('div');
  el.className = 'grids-viz';
  const head = document.createElement('div');
  head.className = 'gd-head';
  const canvas = document.createElement('canvas');
  canvas.className = 'gd-canvas';
  const foot = document.createElement('div');
  foot.className = 'gd-foot';
  el.append(head, canvas, foot);
  const ctx = canvas.getContext('2d');
  const readControls = () => (typeof opts.controls === 'function' ? opts.controls() : (opts.controls || {}));

  let destroyed = false;
  let onScreen = true;
  let lastHead = '';
  let lastFoot = '';
  const observer = canObserve
    ? new IntersectionObserver((entries) => { onScreen = entries.some((e) => e.isIntersecting); if (onScreen) ensureLoop(); })
    : null;
  observer?.observe(el);
  const visible = () => !destroyed && onScreen && !!el.getClientRects().length;

  const update = (now) => {
    if (destroyed) return;
    const width = Math.max(160, Math.floor((el.clientWidth || 280) - 12));
    const height = 168;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, width, height);

    const c = readControls();
    const P = { ...DEFAULTS };
    for (const k of Object.keys(DEFAULTS)) if (c[k] !== undefined) P[k] = num(c[k], DEFAULTS[k]);
    const cps = opts.getCps?.() ?? (90 / 240);
    const playing = !!opts.isPlaying?.();
    const bar = playing ? Math.floor(Math.max(0, now || 0) * cps) : 0;
    const scene = sceneAt(P, bar);
    const { slots } = planBar(P, bar);
    const step = playing ? Math.floor(((Math.max(0, now || 0) * cps) % 1) * N) : -1;

    const active = new Set();
    const top = 10;
    const colW = (width - 8) / N;
    for (let i = 0; i < N; i++) {
      const hits = slots[i] || [];
      const x = 4 + i * colW;
      // stack one band per hit, coloured by its family
      let y = top + 66;
      for (const h of hits) {
        const fi = FAMILIES.indexOf(h.e.fam);
        const color = COLORS.family[fi >= 0 ? fi : 0];
        active.add(h.e.fam);
        const hgt = Math.min(26, 6 + Math.round(clamp01(h.e.gain / 1.2) * 20));
        y -= hgt + 1;
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(x + 1, y, Math.max(2, colW - 2), hgt);
        ctx.globalAlpha = 1;
      }
      if (i % 4 === 0) {
        ctx.fillStyle = COLORS.beat;
        ctx.fillRect(x, top + 72, 1, 8);
      }
    }
    // scene progress strip: 8-bar blocks, Auto picks a new scene each block
    const blockW = (width - 8) / 8;
    for (let b = 0; b < 8; b++) {
      const sc = sceneAt(P, Math.floor(bar / 8) * 8 + b - (bar % 8));
      ctx.fillStyle = COLORS.family[(sc - 1 + COLORS.family.length) % COLORS.family.length];
      ctx.globalAlpha = b === bar % 8 ? 0.9 : 0.3;
      ctx.fillRect(4 + b * blockW + 1, top - 2, blockW - 2, 6);
      ctx.globalAlpha = 1;
    }
    if (step >= 0) {
      ctx.strokeStyle = COLORS.playhead;
      ctx.lineWidth = 1;
      ctx.strokeRect(4 + step * colW + 0.5, top + 6, colW - 1, 104);
    }

    const headText = `Insect Planet · ${SCENES[scene] || 'Auto'} · seed ${Math.round(P.seed)} · size ${P.size.toFixed(2)}`;
    if (headText !== lastHead) { head.textContent = headText; lastHead = headText; }
    const footText = `bar ${bar + 1} · step ${step + 1}/${N} · families ${[...active].join(' ') || '–'}`;
    if (footText !== lastFoot) { foot.textContent = footText; lastFoot = footText; }
  };

  const instance = {
    el,
    now: () => opts.getNow?.(),
    playing: () => !!opts.isPlaying?.(),
    visible,
    update,
    poke() { onScreen = true; ensureLoop(); },
    destroy() { destroyed = true; observer?.disconnect(); loop.instances.delete(instance); },
  };
  loop.instances.add(instance);
  loop.ensureLoop();
  return { el, destroy: () => instance.destroy() };
}

function ensureLoop() { loop.ensureLoop(); }
