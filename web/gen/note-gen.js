// Pure melodic bar generators for the phrase editor (no DOM, no Strudel).
// Deterministic from (kind, steps, hits, seed) so A/B and tests replay exactly.
// Covered by tools/phrase-gen.test.mjs.

import { midiLabel } from '../phrase-parse.js';
import { hash5 } from '../pure.js';

export const GEN_KINDS = ['walk', 'acid', 'chaos'];
export const GEN_LABELS = { walk: 'Walk', acid: 'Acid', chaos: 'Chaos' };

const PENTA = [0, 3, 5, 7, 10];

const rnd = (seed, i, salt = 0) => hash5(seed, salt, i, 17, 3);

const noteAt = (deg, root, scale) => {
  const n = scale.length;
  return root + 12 * Math.floor(deg / n) + scale[((deg % n) + n) % n];
};

// Metric-weighted rhythm: downbeat > beats > eighths > sixteenths, plus
// deterministic noise from the seed. The `hits` highest-scoring steps fire,
// so the hit count is exact (clamped to steps) and the groove leans on the grid.
export function rhythmMask(steps, hits, seed = 0) {
  const n = Math.max(1, Math.round(steps));
  const k = Math.max(0, Math.min(n, Math.round(hits)));
  const scored = Array.from({ length: n }, (_, i) => {
    let w = 1; // sixteenth
    if (i % 2 === 0) w = 2; // eighth
    if (i % 4 === 0) w = 4; // beat
    if (i === 0) w = 6; // bar start
    return { i, score: w + rnd(seed, i, 9) * 1.5 };
  });
  scored.sort((a, b) => b.score - a.score || a.i - b.i);
  const mask = new Array(n).fill(false);
  for (let j = 0; j < k; j++) mask[scored[j].i] = true;
  return mask;
}

const maskToBar = (mask, opts, degreeAt) => {
  const root = Number(opts.root ?? 48);
  const scale = Array.isArray(opts.scale) && opts.scale.length ? opts.scale : PENTA;
  return mask.map((on, i) => (on ? midiLabel(noteAt(degreeAt(i), root, scale)) : '~'));
};

export function walkBar(opts = {}) {
  const steps = Math.max(1, Math.round(opts.steps ?? 16));
  const hits = Math.max(0, Math.round(opts.hits ?? 6));
  const seed = Number(opts.seed ?? 7);
  const mask = rhythmMask(steps, hits, seed);
  const degs = [];
  let deg = 0;
  for (let i = 0; i < steps; i++) {
    if (mask[i]) {
      const r = rnd(seed, i, 1);
      deg += r < 0.45 ? -1 : r < 0.8 ? 1 : 0;
      deg = Math.max(-2, Math.min(6, deg));
    }
    degs.push(deg);
  }
  return maskToBar(mask, opts, (i) => degs[i]);
}

export function acidBar(opts = {}) {
  const steps = Math.max(1, Math.round(opts.steps ?? 16));
  const hits = Math.max(0, Math.round(opts.hits ?? 6));
  const seed = Number(opts.seed ?? 7);
  const root = Number(opts.root ?? 36);
  const scale = [0, 3, 5, 6, 7, 10, 12];
  const mask = rhythmMask(steps, hits, seed);
  const off = [0, 0, 0, 2, 0, 3, 0, 4, 0, 0, 1, 0, 2, 0, 0, 0];
  return maskToBar(mask, { ...opts, root, scale }, (i) => off[Math.floor(rnd(seed, i, 2) * off.length)] % scale.length);
}

export function chaosBar(opts = {}) {
  const steps = Math.max(1, Math.round(opts.steps ?? 16));
  const hits = Math.max(0, Math.round(opts.hits ?? 6));
  const seed = Number(opts.seed ?? 7);
  const amt = Math.max(0, Math.min(1, Number(opts.chaos ?? 0.4)));
  const base = rhythmMask(steps, hits, seed);
  const mask = base.map((on, i) => {
    const r = rnd(seed, i, 3);
    if (on) return !(r < amt * 0.35);
    return r < amt * 0.3;
  });
  let deg = 0;
  return maskToBar(mask, opts, (i) => {
    if (mask[i]) deg += rnd(seed, i, 4) < 0.5 ? -1 : 1;
    return Math.max(-2, Math.min(6, deg));
  });
}

export function generateBar(kind, opts = {}) {
  if (kind === 'acid') return acidBar(opts);
  if (kind === 'chaos') return chaosBar(opts);
  return walkBar(opts);
}
