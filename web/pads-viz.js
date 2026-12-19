// Ribbon visualizer for the AETHER PADS complex instrument.
//
// Reads the live TONE controls and queries the same simulation the helper
// plays (planPad / padsTimeline in complex-pads.js), so the picture is the
// harmony itself:
//   - time x pitch ribbon: one lane per voice, notes as bars, drift per voice,
//   - scale pool as faint rows (tonic brighter), octave lines at every C,
//   - tension strip: gated-set tension against the `tens` cap (red above 85%),
//   - playhead, chord-change markers, chord labels (square modes).
// All instances share one rAF loop; hidden groups are skipped.

import { planPad, padsTimeline, tensionAt, noteName, eventStart, eventEnd, PRESET_NAMES } from '/web/complex-pads.js';
import { clamp, clamp01 } from '/web/dom.js';

const instances = new Set();
const canObserve = typeof IntersectionObserver === 'function';
let raf = 0;
let lastTick = 0;

const num = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const COLORS = {
  bg: '#0b0f12',
  row: '#10171c',
  rowTonic: '#17242b',
  octave: '#2a3a44',
  bar: '#1c2830',
  beat: '#14202a',
  playhead: '#d6f1ff',
  text: '#7d97a6',
  textDim: '#506672',
  ok: '#4fb8a5',
  warn: '#e0a14a',
  hot: '#e2605a',
  cap: '#d6f1ff',
};
// cold-to-warm voice lanes, bass to top
const VOICE_HUES = [198, 212, 230, 255, 280, 310];

const WINDOW_BARS = 12; // visible time span
const BEHIND = 2.5; // bars shown before the playhead

function drawPads(ctx, w, h, controls, now, playing) {
  const plan = planPad(controls, Math.floor(now + 1e-9));
  const t0 = now - BEHIND;
  const t1 = t0 + WINDOW_BARS;
  const tl = padsTimeline(controls, Math.max(0, t0), t1);
  const { H, ranges, scaleSteps } = tl;

  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, w, h);

  const left = 26;
  const top = 5;
  const tensH = 22;
  const plotW = Math.max(40, w - left - 5);
  const plotH = h - top - tensH - 14;
  const tensY = top + plotH + 8;

  let lo = Infinity;
  let hi = -Infinity;
  for (const [a, b] of ranges) { lo = Math.min(lo, a); hi = Math.max(hi, b); }
  lo = Math.floor(lo) - 1;
  hi = Math.ceil(hi) + 1;
  const span = hi - lo + 1;
  const rowH = plotH / span;
  const xOf = (t) => left + ((t - t0) / WINDOW_BARS) * plotW;
  const yOf = (m) => top + (hi - m) * rowH; // top edge of the row

  ctx.fillStyle = '#080b0d';
  ctx.fillRect(left, top, plotW, plotH);

  // scale pool rows + octave lines + labels at every C
  for (let m = lo; m <= hi; m++) {
    const rel = (((m - H.root) % 12) + 12) % 12;
    if (!scaleSteps.includes(rel)) continue;
    ctx.fillStyle = rel === 0 ? COLORS.rowTonic : COLORS.row;
    ctx.fillRect(left, yOf(m), plotW, Math.max(1, rowH));
  }
  ctx.font = '7px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let m = lo; m <= hi; m++) {
    if (m % 12 !== 0) continue;
    const y = Math.round(yOf(m) + rowH) + 0.5;
    ctx.strokeStyle = COLORS.octave;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(left + plotW, y);
    ctx.stroke();
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText(noteName(m), left - 3, y);
  }

  // bar lines (every bar), chord-change markers on onsets
  for (let b = Math.ceil(t0); b <= t1; b++) {
    const x = Math.round(xOf(b)) + 0.5;
    ctx.strokeStyle = b % H.hold === 0 && H.mode !== 2 && H.mode !== 3 ? COLORS.bar : COLORS.beat;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, top + plotH);
    ctx.stroke();
  }

  // notes: one bar per event, hue by voice, brighter at the attack
  for (const ev of tl.events) {
    const s = eventStart(ev);
    const e = eventEnd(ev);
    const x0 = clamp(xOf(s), left, left + plotW);
    const x1 = clamp(xOf(e), left, left + plotW);
    if (x1 - x0 < 0.5) continue;
    const y = yOf(ev.midi) + rowH * 0.12;
    const bh = Math.max(2, rowH * 0.76);
    const hue = VOICE_HUES[ev.v % VOICE_HUES.length];
    const active = s <= now && e > now;
    ctx.fillStyle = `hsla(${hue}, 55%, ${active ? 58 : 44}%, ${active ? 0.95 : 0.72})`;
    ctx.fillRect(x0, y, x1 - x0, bh);
    const a = Math.min(x1, x0 + Math.max(2, plotW / WINDOW_BARS * 0.35)); // attack swell
    ctx.fillStyle = `hsla(${hue}, 70%, 75%, 0.55)`;
    ctx.fillRect(x0, y, a - x0, bh);
  }

  // chord labels (square modes) along the top edge
  if (plan.square) {
    ctx.font = '7px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = COLORS.text;
    for (const l of tl.labels) {
      const x = xOf(l.bar);
      if (x < left || x > left + plotW - 20) continue;
      ctx.fillText(l.text, x + 2, top + 1);
    }
  }

  // playhead
  if (playing) {
    const x = xOf(now);
    ctx.strokeStyle = COLORS.playhead;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, top + plotH + 4 + tensH + 4);
    ctx.stroke();
  }

  // tension strip: ratio of the gated set to the cap; the cap is the top line
  ctx.fillStyle = '#080b0d';
  ctx.fillRect(left, tensY, plotW, tensH);
  const cols = Math.max(24, Math.floor(plotW / 3));
  const cw = plotW / cols;
  for (let i = 0; i < cols; i++) {
    const t = t0 + ((i + 0.5) / cols) * WINDOW_BARS;
    const r = tensionAt(controls, tl.events, t);
    if (r.notes.length < 2) continue;
    const ratio = clamp01(r.total / Math.max(0.01, r.cap));
    const pairRatio = clamp01(r.max / Math.max(0.01, r.capPair));
    const q = Math.max(ratio, pairRatio);
    ctx.fillStyle = q > 0.85 ? COLORS.hot : q > 0.6 ? COLORS.warn : COLORS.ok;
    const bh = Math.max(1, q * (tensH - 2));
    ctx.fillRect(left + i * cw, tensY + tensH - 1 - bh, Math.max(1, cw - 0.5), bh);
  }
  ctx.strokeStyle = COLORS.cap;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 2]);
  ctx.beginPath();
  ctx.moveTo(left, tensY + 1.5);
  ctx.lineTo(left + plotW, tensY + 1.5);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  ctx.font = '7px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText('tens', left - 3, tensY + tensH / 2);

  return plan;
}

function tick(t) {
  const visible = [...instances].filter((inst) => inst.visible());
  if (!instances.size || (!visible.length && canObserve)) {
    raf = 0;
    return;
  }
  raf = requestAnimationFrame(tick);
  if (!visible.length) return;
  const live = visible.some((inst) => inst.playing());
  if (t - lastTick < (live ? 33 : 120)) return;
  lastTick = t;
  const first = visible[0];
  const now = num(first.now(), 0);
  for (const inst of visible) inst.update(now);
}

function ensureLoop() {
  if (!raf) raf = requestAnimationFrame(tick);
}

export function pokePadsViz() {
  for (const inst of instances) inst.poke();
  ensureLoop();
}

if (typeof window !== 'undefined') {
  window.addEventListener('strudex:flyout-moved', pokePadsViz);
}

export function createPadsViz(opts) {
  const el = document.createElement('div');
  el.className = 'pads-viz';
  const head = document.createElement('div');
  head.className = 'pv-head';
  const canvas = document.createElement('canvas');
  canvas.className = 'pv-canvas';
  const foot = document.createElement('div');
  foot.className = 'pv-foot';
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
    const height = 150;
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
    const plan = drawPads(ctx, width, height, controls, now, playing);

    const preset = PRESET_NAMES[clamp(Math.round(num(controls.preset)), 0, PRESET_NAMES.length - 1)];
    const headText = `Aether Pads · ${plan.rootName.toUpperCase()} ${plan.scaleName.toLowerCase()}`
      + `${plan.following ? ' (host key)' : ''} · ${plan.modeName} · ${plan.nv} voices · ${preset}`;
    if (headText !== lastHead) {
      head.textContent = headText;
      lastHead = headText;
    }
    const footText = `bar ${plan.bar} · ${plan.chord || '-'}`
      + ` · tension ${plan.tension.toFixed(1)}/${plan.cap.total.toFixed(1)}`
      + ` (pair ${plan.tensionMax.toFixed(1)}/${plan.cap.pair.toFixed(1)})`
      + ` · ${plan.square ? `hold ${plan.hold}` : `hold ${plan.hold}, drift`} · seed ${plan.seed}`
      + (plan.fallbacks ? ` · fallbacks ${plan.fallbacks}` : '');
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
