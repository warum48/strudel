// Riff visualizer for the TECHNO RIFF shell.
//
// Reads the live TONE controls and calls the same brain dispatcher the helper
// plays (web/brain-registry.js), so the picture is the plan itself, not a
// re-implementation:
//   - Riff brain: 16-step degree grid (scale rows, note names, accents in
//     orange), loop-boundary markers and the 4-bar phrase strip with rules;
//   - any other brain (Arp, Jazz Pad, Jazz Solo, Listen): universal 16-step x
//     MIDI-pitch grid; chords show as stacked blocks, note width = duration.
//
// All instances share one rAF loop; hidden groups are skipped.

import { BRAIN_LABELS, brainIdOf, brainPlan } from '/web/brain-registry.js';
import { RIFF_BRAIN_RENAME, STEPS, PHRASE, noteName, degreeToMidi } from '/web/techno-riff.js';
import { detectKey, readTrackSource } from '/web/key-detect.js';
import { clamp01, num } from '/web/pure.js';
import { canObserve, createVizLoop } from '/web/viz-loop.js';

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

const MONO = '7px ui-monospace, SFMono-Regular, Menlo, monospace';

function drawFrame(ctx, w, h, { left, top, gridH, plotW, colW, rows, rowH, frac, stepNow, playing }) {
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
  // current-step highlight
  if (playing) {
    ctx.globalAlpha = 0.09;
    ctx.fillStyle = COLORS.playhead;
    ctx.fillRect(left + stepNow * colW, top, colW, gridH);
    ctx.globalAlpha = 1;
  }
  // playhead line
  if (playing) {
    const x = left + frac * STEPS * colW;
    ctx.strokeStyle = COLORS.playhead;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, top + gridH);
    ctx.stroke();
  }
}

// Riff brain: degree rows, phrase rules. `info` is the rich planBar result.
function drawRiffBrain(ctx, w, h, info, controls, now, playing, ctxBase) {
  const bar = info.bar;
  const phrase = info.epoch;
  const barInPhrase = ((bar % PHRASE) + PHRASE) % PHRASE;
  const frac = clamp01(now - bar);
  const stepNow = Math.min(STEPS - 1, Math.floor(frac * STEPS));

  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, w, h);

  const left = 27;
  const top = 6;
  const stripH = 19;
  const gridH = h - top - stripH - 12;
  const plotW = Math.max(40, w - left - 6);
  const colW = plotW / STEPS;
  const rows = Math.max(1, info.span);
  const rowH = gridH / rows;
  const stripY = top + gridH + 7;

  drawFrame(ctx, w, h, { left, top, gridH, plotW, colW, rows, rowH, frac, stepNow, playing });

  // row labels (note name of each scale degree)
  if (rowH >= 7) {
    ctx.font = MONO;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let d = 0; d < rows; d++) {
      const midi = degreeToMidi(d, info.root, info.oct, info.mode);
      const y = top + (rows - 1 - d) * rowH + rowH / 2;
      const isChord = info.chord.includes(d);
      ctx.fillStyle = d === 0 ? COLORS.note : isChord ? COLORS.text : COLORS.textDim;
      ctx.fillText(noteName(midi), left - 3, y + 0.5);
    }
  }

  // loop boundary markers (when loop is shorter than the bar)
  for (let s = 1; s < STEPS; s++) {
    const slot = (((bar * STEPS + s) % info.len) + info.len) % info.len;
    if (slot === 0 && info.len < STEPS) {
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

  // notes
  const labelSize = colW >= 13 && rowH >= 8;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const n of info.notes) {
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
      ctx.font = MONO;
      ctx.fillText(noteName(n.midi), x + bw / 2, y + bh / 2 + 0.5);
    }
  }

  // 4-bar phrase strip: each bar + its rule
  const phraseStart = phrase * PHRASE;
  const cellW = plotW / PHRASE;
  ctx.font = MONO;
  for (let b = 0; b < PHRASE; b++) {
    const x = left + b * cellW;
    const bp = b === barInPhrase ? info : (brainPlan('riff', controls, phraseStart + b, ctxBase).info || info);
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

  const head = `Techno Riff · ${info.rootName.toUpperCase()} ${info.modeShort || info.modeName.toLowerCase()}`
    + ` · ${info.len}-step loop · seed ${info.seed}${info.keyAuto ? ' · auto' : ''}`;
  const foot = `bar ${info.bar} · phrase ${info.epoch} · rule ${info.rule}`
    + ` · drift ${info.drift} · E(${info.pulses}/${info.len})`
    + ` · dens ${info.dens.toFixed(2)} · euclid ${info.euclid.toFixed(2)}`;
  return { head, foot };
}

// Any other brain: universal 16-step grid by MIDI pitch. Chord tones stack
// into blocks, note width follows `dur` (in bars).
function drawPitchGrid(ctx, w, h, events, brain, controls, now, playing, ctxBase) {
  const bar = Math.floor(now + 1e-9);
  const frac = clamp01(now - bar);
  const stepNow = Math.min(STEPS - 1, Math.floor(frac * STEPS));

  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, w, h);

  const left = 27;
  const top = 6;
  const stripH = 19;
  const gridH = h - top - stripH - 12;
  const plotW = Math.max(40, w - left - 6);
  const colW = plotW / STEPS;
  const stripY = top + gridH + 7;

  const midis = events.map((e) => Math.round(Number(e.midi) || 0));
  let lo = midis.length ? Math.min(...midis) : 48;
  let hi = midis.length ? Math.max(...midis) : 72;
  if (hi - lo < 11) {
    const mid = Math.round((lo + hi) / 2);
    lo = mid - 6;
    hi = mid + 5;
  }
  const rows = Math.max(1, hi - lo + 1);
  const rowH = gridH / rows;

  drawFrame(ctx, w, h, { left, top, gridH, plotW, colW, rows, rowH, frac, stepNow, playing });

  // pitch labels (every semitone when there is room; octave C is highlighted)
  if (rowH >= 7) {
    ctx.font = MONO;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let m = lo; m <= hi; m++) {
      const y = top + (hi - m) * rowH + rowH / 2;
      ctx.fillStyle = m % 12 === 0 ? COLORS.note : COLORS.textDim;
      ctx.fillText(noteName(m), left - 3, y + 0.5);
    }
  }

  const labelSize = colW >= 13 && rowH >= 8;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const e of events) {
    const m = Math.round(Number(e.midi) || 0);
    if (m < lo || m > hi) continue;
    const slot = Math.max(0, Math.min(STEPS - 1, Math.round(Number(e.slot) || 0)));
    const steps = Math.max(1, Math.round((Number(e.dur) || 1 / 16) * STEPS));
    const x = left + slot * colW + 1;
    const bw = Math.max(2, Math.min(plotW - slot * colW - 2, steps * colW - 2));
    const y = top + (hi - m) * rowH + 1;
    const bh = Math.max(2, rowH - 2);
    const current = playing && slot === stepNow;
    const accent = Number(e.vel) >= 0.99;
    ctx.fillStyle = accent ? COLORS.accent : current ? COLORS.playhead : COLORS.note;
    ctx.globalAlpha = accent ? 0.96 : 0.8;
    ctx.fillRect(x, y, bw, bh);
    ctx.globalAlpha = 1;
    if (current) {
      ctx.strokeStyle = COLORS.playhead;
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 0.5, y - 0.5, bw + 1, bh + 1);
    }
    if (labelSize) {
      ctx.fillStyle = '#0b0e08';
      ctx.font = MONO;
      ctx.fillText(noteName(m), x + bw / 2, y + bh / 2 + 0.5);
    }
  }

  // 4-bar phrase strip: bar number + note count of each bar
  const barInPhrase = ((bar % PHRASE) + PHRASE) % PHRASE;
  const phraseStart = bar - barInPhrase;
  const cellW = plotW / PHRASE;
  ctx.font = MONO;
  for (let b = 0; b < PHRASE; b++) {
    const barIdx = phraseStart + b;
    const isNow = b === barInPhrase;
    const count = isNow ? events.length : brainPlan(brain, controls, barIdx, ctxBase).events.length;
    const x = left + b * cellW;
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
    ctx.fillText(`bar ${barIdx} · ${count}`, x + cellW / 2, stripY + stripH / 2 + 0.5);
  }

  const label = BRAIN_LABELS[brain] || brain;
  const head = `Techno Riff · ${label} · ${events.length} notes / bar`;
  const foot = `bar ${bar} · phrase ${Math.floor(bar / PHRASE)} · brain ${brain}`;
  return { head, foot };
}

const vizLoop = createVizLoop((visible) => {
  const first = visible[0];
  const now = num(first.now(), 0);
  for (const inst of visible) inst.update(now);
});
const { instances, ensureLoop } = vizLoop;

export const pokeRiffViz = vizLoop.poke;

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
    const follow = controls.follow == null ? 1 : Number(controls.follow);
    const key = follow >= 0.5 ? detectKey(readTrackSource()) : null;
    const brain = brainIdOf(controls.brain, 'riff');
    const cps = typeof opts.getCps === 'function' ? Number(opts.getCps()) : 0;
    const bpm = cps > 0 ? cps * 240 : 130;
    const ctxBase = { bpm, key, rename: RIFF_BRAIN_RENAME };
    const bar = Math.floor(now + 1e-9);
    const plan = brainPlan(brain, controls, bar, ctxBase);

    let text;
    if (brain === 'riff' && plan.info) {
      text = drawRiffBrain(ctx, width, height, plan.info, controls, now, playing, ctxBase);
    } else {
      text = drawPitchGrid(ctx, width, height, plan.events, brain, controls, now, playing, ctxBase);
    }
    if (text.head !== lastHead) {
      head.textContent = text.head;
      lastHead = text.head;
    }
    if (text.foot !== lastFoot) {
      foot.textContent = text.foot;
      lastFoot = text.foot;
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
