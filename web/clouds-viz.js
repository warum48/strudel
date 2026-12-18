// Clouds visualizer for the SFX panel (also used for Monsoon).
//
// Parameter-driven display of the granular engine:
//   - a circular buffer ring with the write head, the read window
//     (position + size) and the live grains as arcs,
//   - a grain cloud strip (vertical position = pan, width = grain length,
//     colour = pitch, alpha = texture),
//   - a buffer position bar,
//   - header/footer with mode, density, pitch and spread.
//
// The Clouds DSP runs inside WASM, so this is a view of the parameters with a
// deterministic display RNG - not the exact grain scheduler.

import { clamp, clamp01, hash4, num } from './pure.js';
import { canObserve, createVizLoop } from './viz-loop.js';

const STEPS = 16;
const DISPLAY_SEED = 11;

export const CLOUDS_MODES = ['granular', 'pitch / stretch', 'looping delay', 'spectral'];
export const MONSOON_MODES = ['granular', 'stretch', 'looping delay', 'spectral', 'oliverb', 'resonestor'];

// Display plan: the grains of one bar plus the read window.
export function planClouds(P, bar = 0) {
  const position = clamp01(num(P.position, 0.4));
  const size = clamp01(num(P.size, 0.5));
  const pitch = num(P.pitch, 0);
  const density = clamp01(num(P.density, 0.75));
  const texture = clamp01(num(P.texture, 0.5));
  const spread = clamp01(num(P.spread, 0.5));
  const freeze = num(P.freeze, 0) >= 0.5;
  const barN = Math.floor(Number(bar) || 0);
  const grains = [];
  for (let s = 0; s < STEPS; s++) {
    let count;
    if (density < 0.5) count = hash4(DISPLAY_SEED, 31, barN * STEPS + s, 0) < density * 2 ? 1 : 0;
    else if (density > 0.5) {
      count = 1;
      if (hash4(DISPLAY_SEED, 32, barN * STEPS + s, 0) < (density - 0.5) * 2) count++;
    } else count = 0;
    for (let g = 0; g < count; g++) {
      const h = (salt) => hash4(DISPLAY_SEED, salt, barN * STEPS + s, g);
      const len = 0.5 + size * 3.5; // steps
      grains.push({
        step: s,
        pos: clamp01(position + (h(41) - 0.5) * texture * 0.3),
        len,
        pitch: pitch + (h(42) - 0.5) * texture * 12,
        pan: (h(43) - 0.5) * spread * 2,
        alpha: 0.45 + 0.55 * texture,
        reverse: h(44) < texture * 0.3,
      });
    }
  }
  return {
    position, size, pitch, density, texture, spread, freeze,
    grains,
    write: ((barN + 0.5) / 8) % 1,
  };
}

const pitchColor = (pitch) => {
  const t = clamp((pitch + 24) / 48, 0, 1);
  const r = Math.round(70 + t * 120);
  const g = Math.round(170 + (1 - Math.abs(t - 0.5) * 2) * 50);
  const b = Math.round(255 - t * 190);
  return `rgb(${r},${g},${b})`;
};

function drawClouds(ctx, w, h, controls, now, playing, modeNames) {
  const plan = planClouds(controls, Math.floor(now + 1e-9));
  const mode = Math.min((modeNames || CLOUDS_MODES).length - 1, Math.max(0, Math.round(num(controls.mode, 0))));

  ctx.fillStyle = '#0d100b';
  ctx.fillRect(0, 0, w, h);
  ctx.font = '7px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'middle';

  // buffer ring
  const cx = 40;
  const cy = 44;
  const r = 28;
  ctx.strokeStyle = '#1c2318';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  const ang = (u) => -Math.PI / 2 + u * Math.PI * 2;
  // read window
  const a0 = ang(plan.position);
  const a1 = ang(clamp01(plan.position + 0.05 + plan.size * 0.35));
  ctx.strokeStyle = '#5c6850';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, a0, a1);
  ctx.stroke();
  ctx.lineWidth = 1;
  // grains as arcs
  for (const g of plan.grains) {
    ctx.strokeStyle = pitchColor(g.pitch);
    ctx.globalAlpha = g.alpha;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, ang(g.pos), ang(clamp01(g.pos + 0.03 + plan.size * 0.2)));
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.globalAlpha = 1;
  }
  // write head
  const wa = ang(plan.write);
  ctx.fillStyle = plan.freeze ? '#ff8a3d' : '#e3f07a';
  ctx.beginPath();
  ctx.arc(cx + Math.cos(wa) * r, cy + Math.sin(wa) * r, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // grain cloud strip
  const left = 80;
  const top = 6;
  const stripW = Math.max(40, w - left - 6);
  const stripH = 76;
  const colW = stripW / STEPS;
  ctx.fillStyle = '#0a0d08';
  ctx.fillRect(left, top, stripW, stripH);
  for (let s = 0; s <= STEPS; s += 4) {
    const x = left + s * colW;
    ctx.strokeStyle = '#1c2318';
    ctx.beginPath();
    ctx.moveTo(Math.round(x) + 0.5, top);
    ctx.lineTo(Math.round(x) + 0.5, top + stripH);
    ctx.stroke();
  }
  const mid = top + stripH / 2;
  ctx.strokeStyle = '#1c2318';
  ctx.beginPath();
  ctx.moveTo(left, mid + 0.5);
  ctx.lineTo(left + stripW, mid + 0.5);
  ctx.stroke();
  for (const g of plan.grains) {
    const x = left + g.step * colW;
    const y = mid - g.pan * (stripH / 2 - 4);
    const gw = Math.max(2, g.len * colW);
    ctx.fillStyle = pitchColor(g.pitch);
    ctx.globalAlpha = g.alpha;
    ctx.fillRect(x, y - 1.5, gw, 3);
    ctx.globalAlpha = 1;
  }

  // buffer position bar
  const barY = top + stripH + 10;
  const barH = 9;
  ctx.fillStyle = '#0a0d08';
  ctx.fillRect(left, barY, stripW, barH);
  const px = left + plan.position * stripW;
  const pw = Math.max(3, (0.05 + plan.size * 0.35) * stripW);
  ctx.fillStyle = '#3a4432';
  ctx.fillRect(px, barY, Math.min(pw, left + stripW - px), barH);
  ctx.fillStyle = '#e3f07a';
  ctx.fillRect(px - 0.5, barY, 1.5, barH);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#5c6850';
  ctx.fillText('buf', left, barY + barH + 8);
  ctx.fillStyle = '#8b9a7a';
  ctx.fillText(String(modeNames[mode] || ''), left + 18, barY + barH + 8);

  if (playing) {
    // a slow sweep across the ring makes the display read as "running"
    const sweep = ang((now * 0.1) % 1);
    ctx.strokeStyle = '#e3f07a';
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(sweep) * r, cy + Math.sin(sweep) * r);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  return { plan, mode, modeName: modeNames[mode] || '' };
}

const vizLoop = createVizLoop((visible) => {
  const first = visible[0];
  const now = num(first.now(), 0);
  for (const inst of visible) inst.update(now);
});
const { instances, ensureLoop } = vizLoop;

export function createCloudsViz(opts) {
  const el = document.createElement('div');
  el.className = 'clouds-viz';
  const head = document.createElement('div');
  head.className = 'cl-head';
  const canvas = document.createElement('canvas');
  canvas.className = 'cl-canvas';
  const foot = document.createElement('div');
  foot.className = 'cl-foot';
  el.append(head, canvas, foot);

  const ctx = canvas.getContext('2d');
  const readControls = () => (typeof opts.controls === 'function' ? opts.controls() : (opts.controls || {}));
  const modeNames = opts.modes || CLOUDS_MODES;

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
    const { plan, modeName } = drawClouds(ctx, width, height, controls, now, playing, modeNames);

    const headText = `Clouds · ${modeName} · density ${plan.density.toFixed(2)}`
      + ` · pitch ${plan.pitch.toFixed(1)} · spread ${plan.spread.toFixed(2)}`;
    if (headText !== lastHead) {
      head.textContent = headText;
      lastHead = headText;
    }
    const footText = `position ${plan.position.toFixed(2)} · size ${plan.size.toFixed(2)}`
      + ` · texture ${plan.texture.toFixed(2)}${plan.freeze ? ' · freeze' : ''}`;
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
