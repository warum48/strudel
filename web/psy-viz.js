// Psy Machine visualizer for the PSY complex instrument.
//
// Reuses the TONE viz shell (.grids-viz / .gd-head / .gd-canvas / .gd-foot)
// and reads the same FORM, BASS and RIFF tables web/psy.js plays.
// Draws the 16-section form strip (active layers b/g/r/d/f) and the current
// bar's 16-step bass + riff grids with a playhead.

import { STYLE_NAMES, FORM_MAP, BASS_PATTERNS, RIFF_PATTERNS } from '/web/psy.js';
import { clamp01, num } from '/web/pure.js';
import { canObserve, createVizLoop } from '/web/viz-loop.js';

const COLORS = {
  bg: '#0d100b',
  grid: '#1c2318',
  beat: '#2f3c25',
  text: '#8b9a7a',
  textDim: '#5c6850',
  playhead: '#e3f07a',
  accent: '#b3d80d',
  layers: { b: '#a9c72a', d: '#7fb0ff', g: '#e8d24a', r: '#ff8a3d', f: '#9d7fe8' },
};
const LAYER_ORDER = ['b', 'd', 'g', 'r', 'f'];

const loop = createVizLoop((list) => {
  for (const inst of list) inst.update(inst.now());
});

export function createPsyViz(opts) {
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
    const style = Math.max(0, Math.min(5, Math.round(num(c.style, 0))));
    const track = Math.round(num(c.track, 7));
    const sectionCtrl = Math.round(num(c.section, -1));
    const key = Math.round(num(c.key, 6));
    const cps = opts.getCps?.() ?? (150 / 240);
    const playing = !!opts.isPlaying?.();
    const bar = playing ? Math.floor(Math.max(0, now || 0) * cps) : 0;
    const sec = sectionCtrl >= 0 ? sectionCtrl % 16 : Math.floor(bar / 8) % 16;
    const barInSec = sectionCtrl >= 0 ? bar % 8 : bar % 8;
    const [kickMode, layers, bassI = 0, riffI = 0] = FORM_MAP[sec] || [0, 'f'];
    const bassPat = BASS_PATTERNS[Math.floor(num(c.style, 0)) % 6][(bassI + (barInSec % 4 === 3 ? 1 : 0)) % 6];
    const riffPat = RIFF_PATTERNS[Math.floor(num(c.style, 0)) % 8][(riffI + (barInSec >= 4 ? 2 : 0)) % 5];

    // 16-section form strip, top
    const top = 8, rowH = 6, gap = 2;
    const colW = (width - 8) / 16;
    for (let s = 0; s < 16; s++) {
      const [, l] = FORM_MAP[s] || [0, ''];
      const x = 4 + s * colW;
      for (let r = 0; r < LAYER_ORDER.length; r++) {
        const on = l.includes(LAYER_ORDER[r]);
        ctx.fillStyle = on ? COLORS.layers[LAYER_ORDER[r]] : '#1c2318';
        ctx.globalAlpha = on ? (s === sec ? 1 : 0.55) : 0.5;
        ctx.fillRect(x + 1, top + r * (rowH + gap), colW - 2, rowH);
      }
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = COLORS.playhead;
    ctx.lineWidth = 1;
    ctx.strokeRect(4 + sec * colW + 0.5, top - 2, colW - 1, LAYER_ORDER.length * (rowH + gap) + 2);

    // 16-step bass + riff grids, bottom
    const gy = top + LAYER_ORDER.length * (rowH + gap) + 10;
    const stepW = (width - 8) / 16;
    const step = playing ? Math.floor((Math.max(0, now || 0) * cps % 1) * 16) : -1;
    const drawRow = (y, label, pat, color) => {
      ctx.fillStyle = COLORS.textDim;
      ctx.font = '8px monospace';
      ctx.fillText(label, 4, y - 2);
      for (let i = 0; i < 16; i++) {
        const x = 4 + i * stepW;
        const on = pat[i] && pat[i] !== '.';
        ctx.fillStyle = on ? color : COLORS.grid;
        ctx.globalAlpha = on ? 0.9 : 0.6;
        ctx.fillRect(x + 1, y, stepW - 2, 22);
        ctx.globalAlpha = 1;
        if (i % 4 === 0) {
          ctx.fillStyle = COLORS.beat;
          ctx.fillRect(x, y + 22, 1, 4);
        }
      }
      if (step >= 0) {
        ctx.strokeStyle = COLORS.playhead;
        ctx.strokeRect(4 + step * stepW + 0.5, y - 0.5, stepW - 1, 23);
      }
    };
    drawRow(gy + 4, 'BASS', bassPat, COLORS.layers.b);
    drawRow(gy + 36, 'ACID', riffPat, COLORS.layers.r);

    const headText = `Psy · ${STYLE_NAMES[style]} · track ${track} · key ${key} · ${Math.round(cps * 240)} BPM`;
    if (headText !== lastHead) { head.textContent = headText; lastHead = headText; }
    const footText = `section ${sec + 1}/16 · bar ${barInSec + 1}/8 · layers ${layers || '–'}`
      + (kickMode ? '' : ' · no kick') + (sectionCtrl >= 0 ? ' · looped' : '');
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
