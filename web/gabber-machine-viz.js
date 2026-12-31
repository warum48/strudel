// Gabber Machine visualizer for the gabbermachine complex instrument.
// Reuses the TONE viz shell (.grids-viz / .gd-head / .gd-canvas / .gd-foot)
// and reads the same SCENES, AUTO_FORM and planBar() web/gabber-machine.js plays.
// Draws the 11-section auto form strip and the current bar's 16-step event grid.

import { SCENES, AUTO_FORM, planBar } from '/web/gabber-machine.js';
import { num } from '/web/pure.js';
import { canObserve, createVizLoop } from '/web/viz-loop.js';

const COLORS = {
  bg: '#0d100b',
  grid: '#1c2318',
  beat: '#2f3c25',
  text: '#8b9a7a',
  playhead: '#e3f07a',
  kick: '#b3d80d',
  snare: '#ff8a3d',
  hat: '#7fb0ff',
  grit: '#e8d24a',
  bass: '#9d7fe8',
  other: '#5c6850',
};
const TCOLOR = (t) => (t === 0 || t === 1 ? COLORS.kick
  : t === 2 ? COLORS.snare
  : t === 3 || t === 4 || t === 9 ? COLORS.hat
  : t === 5 || t === 6 || t === 7 ? COLORS.bass
  : t === 8 ? COLORS.grit : COLORS.other);

const loop = createVizLoop((list) => {
  for (const inst of list) inst.update(inst.now());
});

export function createGabberMachineViz(opts) {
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
    const height = 152;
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
    const cps = opts.getCps?.() ?? (180 / 240);
    const playing = !!opts.isPlaying?.();
    const bar = playing ? Math.floor(Math.max(0, now || 0) * cps) : 0;
    const sceneCtrl = Math.round(num(c.scene, 9));
    const total = AUTO_FORM.reduce((a, f) => a + f[1], 0);
    const b = bar % total;
    let formIdx = 0, acc = 0;
    for (let i = 0; i < AUTO_FORM.length; i++) { acc += AUTO_FORM[i][1]; if (b < acc) { formIdx = i; break; } }
    const activeScene = sceneCtrl !== 9 ? sceneCtrl : AUTO_FORM[formIdx][0];
    const plan = planBar(c, bar);

    // Auto form strip, top: 11 sections, width proportional to section length.
    const top = 8, stripH = 10;
    let x = 4;
    for (let i = 0; i < AUTO_FORM.length; i++) {
      const [sid, len] = AUTO_FORM[i];
      const w = (width - 8) * len / total;
      const active = i === formIdx;
      ctx.fillStyle = active ? COLORS.kick : COLORS.grid;
      ctx.globalAlpha = active ? 0.9 : 0.6;
      ctx.fillRect(x + 1, top, w - 2, stripH);
      ctx.globalAlpha = 1;
      ctx.fillStyle = active ? '#0d100b' : COLORS.text;
      ctx.font = '8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(sid), x + w / 2, top + 8);
      x += w;
    }

    // 16-step event grid: stack tiny hits per step, coloured by voice type.
    const gy = top + stripH + 12;
    const stepW = (width - 8) / 16;
    const step = playing ? Math.floor((Math.max(0, now || 0) * cps - bar) * 16) : -1;
    for (let i = 0; i < 16; i++) {
      const sx = 4 + i * stepW;
      ctx.fillStyle = COLORS.grid;
      ctx.fillRect(sx + 1, gy, stepW - 2, 96);
      if (i % 4 === 0) {
        ctx.fillStyle = COLORS.beat;
        ctx.fillRect(sx, gy, 1, 96);
      }
      const evs = plan.steps[i] || [];
      evs.slice(0, 5).forEach((e, k) => {
        ctx.fillStyle = TCOLOR(e.t);
        ctx.globalAlpha = Math.min(1, 0.35 + e.g * 0.65);
        ctx.fillRect(sx + 2, gy + 4 + k * 17, stepW - 4, 13);
      });
      ctx.globalAlpha = 1;
      if (i === step) {
        ctx.strokeStyle = COLORS.playhead;
        ctx.strokeRect(sx + 0.5, gy - 0.5, stepW - 1, 97);
      }
    }

    const headText = `Gabber Machine · ${SCENES[sceneCtrl] || 'Auto'} · scene ${activeScene} · ${Math.round(cps * 240)} BPM`;
    if (headText !== lastHead) { head.textContent = headText; lastHead = headText; }
    const footText = `bar ${bar + 1} · form ${formIdx + 1}/${AUTO_FORM.length} · kit ${Math.round(num(c.kit, 1))} · riff ${Math.round(num(c.riff, 3))}`;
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
