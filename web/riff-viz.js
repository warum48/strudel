// Riff visualizer for the TECHNO RIFF complex instrument.
//
// Reads the live TONE controls and calls the same pure planBar() the helper
// plays, so the picture is the riff itself, not a re-implementation:
//   - 16-step pitch grid (scale-degree rows, note names, accents in orange),
//   - playhead + current loop slot, loop-boundary markers,
//   - the 4-bar phrase strip with each bar's rule (A / rot+N / tr+N / inv / ret / fill),
//   - header/footer with key, loop length, phrase, drift and Euclidean mask.
//
// All instances share one rAF loop; hidden groups are skipped.

import { planBar, noteName, degreeToMidi, detectKey, readTrackSource, STEPS, PHRASE } from '/web/techno-riff.js';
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
  bg: '#0d100b',
  grid: '#1c2318',
  beat: '#2f3c25',
  row: '#141910',
  note: '#a9c72a',
  noteDim: '#6f8a2a',
  accent: '#ff8a3d',
  playhead: '#e3f07a',
  text: '#8b9a7a',
  textDim: '#5c6850',
  loop: '#4b5a3b',
};

function drawRiff(ctx, w, h, controls, now, playing, key) {
  const plan = planBar(controls, Math.floor(now + 1e-9), key);
  const phrase = plan.epoch;
  const barInPhrase = ((plan.bar % PHRASE) + PHRASE) % PHRASE;
  const frac = clamp01(now - plan.bar);
  const stepNow = Math.min(STEPS - 1, Math.floor(frac * STEPS));

  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, w, h);

  const left = 27;
  const top = 6;
  const stripH = 19;
  const gridH = h - top - stripH - 12;
  const plotW = Math.max(40, w - left - 6);
  const colW = plotW / STEPS;
  const rows = Math.max(1, plan.span);
  const rowH = gridH / rows;
  const stripY = top + gridH + 7;

  // grid background
  ctx.fillStyle = '#0a0d08';
  ctx.fillRect(left, top, plotW, gridH);
  for (let r = 0; r < rows; r++) {
    const y = top + r * rowH;
    if (r % 2 === 0) {
      ctx.fillStyle = COLORS.row;
      ctx.fillRect(left, y, plotW, rowH);
    }
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, Math.round(y) + 0.5);
    ctx.lineTo(left + plotW, Math.round(y) + 0.5);
    ctx.stroke();
  }
  for (let s = 0; s <= STEPS; s++) {
    const x = left + s * colW;
    ctx.strokeStyle = s % 4 === 0 ? COLORS.beat : COLORS.grid;
    ctx.beginPath();
    ctx.moveTo(Math.round(x) + 0.5, top);
    ctx.lineTo(Math.round(x) + 0.5, top + gridH);
    ctx.stroke();
  }

  // row labels (note name of each scale degree)
  if (rowH >= 7) {
    ctx.font = '7px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let d = 0; d < rows; d++) {
      const midi = degreeToMidi(d, plan.root, plan.oct, plan.mode);
      const y = top + (rows - 1 - d) * rowH + rowH / 2;
      const isChord = plan.chord.includes(d);
      ctx.fillStyle = d === 0 ? COLORS.note : isChord ? COLORS.text : COLORS.textDim;
      ctx.fillText(noteName(midi), left - 3, y + 0.5);
    }
  }

  // loop boundary markers (when loop is shorter than the bar or crosses bars)
  for (let s = 1; s < STEPS; s++) {
    const slot = (((plan.bar * STEPS + s) % plan.len) + plan.len) % plan.len;
    if (slot === 0 && plan.len < STEPS) {
      const x = left + s * colW;
      ctx.strokeStyle = COLORS.loop;
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, top + gridH);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // current-step highlight
  if (playing) {
    ctx.globalAlpha = 0.09;
    ctx.fillStyle = COLORS.playhead;
    ctx.fillRect(left + stepNow * colW, top, colW, gridH);
    ctx.globalAlpha = 1;
  }

  // notes
  const labelSize = colW >= 13 && rowH >= 8;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const n of plan.notes) {
    if (!n.on) continue;
    const x = left + n.step * colW + 1;
    const y = top + (rows - 1 - n.degree) * rowH + 1;
    const bw = Math.max(2, colW - 2);
    const bh = Math.max(2, rowH - 2);
    const current = playing && n.step === stepNow;
    ctx.fillStyle = n.acc ? COLORS.accent : current ? COLORS.playhead : COLORS.note;
    ctx.globalAlpha = n.acc ? 0.96 : 0.8;
    ctx.fillRect(x, y, bw, bh);
    ctx.globalAlpha = 1;
    if (current) {
      ctx.strokeStyle = COLORS.playhead;
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 0.5, y - 0.5, bw + 1, bh + 1);
    }
    if (labelSize) {
      ctx.fillStyle = '#0b0e08';
      ctx.font = '7px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(noteName(n.midi), x + bw / 2, y + bh / 2 + 0.5);
    }
  }

  // playhead line
  if (playing) {
    const x = left + (frac * STEPS) * colW;
    ctx.strokeStyle = COLORS.playhead;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, top + gridH);
    ctx.stroke();
  }

  // 4-bar phrase strip: each bar + its rule
  const phraseStart = phrase * PHRASE;
  const cellW = plotW / PHRASE;
  ctx.font = '7px ui-monospace, SFMono-Regular, Menlo, monospace';
  for (let b = 0; b < PHRASE; b++) {
    const x = left + b * cellW;
    const bp = b === barInPhrase ? plan : planBar(controls, phraseStart + b, key);
    const isNow = b === barInPhrase;
    ctx.fillStyle = isNow ? '#1f2a16' : '#11150e';
    ctx.fillRect(x + 1, stripY, cellW - 2, stripH);
    ctx.strokeStyle = isNow ? COLORS.playhead : COLORS.loop;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 1.5, stripY + 0.5, cellW - 3, stripH - 1);
    if (isNow && playing) {
      ctx.fillStyle = COLORS.playhead;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(x + 2, stripY + 1, (cellW - 4) * frac, stripH - 2);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = isNow ? COLORS.playhead : COLORS.text;
    ctx.textAlign = 'center';
    ctx.fillText(bp.rule, x + cellW / 2, stripY + stripH / 2 + 0.5);
  }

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

export function pokeRiffViz() {
  for (const inst of instances) inst.poke();
  ensureLoop();
}

if (typeof window !== 'undefined') {
  window.addEventListener('strudex:flyout-moved', pokeRiffViz);
}

export function createRiffViz(opts) {
  const el = document.createElement('div');
  el.className = 'riff-viz';
  const head = document.createElement('div');
  head.className = 'rv-head';
  const canvas = document.createElement('canvas');
  canvas.className = 'rv-canvas';
  const foot = document.createElement('div');
  foot.className = 'rv-foot';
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
    const height = 128;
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
    const follow = controls.follow == null ? 1 : Number(controls.follow)
    const key = follow >= 0.5 ? detectKey(readTrackSource()) : null
    const plan = drawRiff(ctx, width, height, controls, now, playing, key);

    const headText = `Techno Riff · ${plan.rootName.toUpperCase()} ${plan.modeShort || plan.modeName.toLowerCase()}`
      + ` · ${plan.len}-step loop · seed ${plan.seed}${plan.keyAuto ? ' · auto' : ''}`;
    if (headText !== lastHead) {
      head.textContent = headText;
      lastHead = headText;
    }
    const footText = `bar ${plan.bar} · phrase ${plan.epoch} · rule ${plan.rule}`
      + ` · drift ${plan.drift} · E(${plan.pulses}/${plan.len})`
      + ` · dens ${plan.dens.toFixed(2)} · euclid ${plan.euclid.toFixed(2)}`;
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
