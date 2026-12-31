// Pure BPM-driven random drum groove generator (no DOM, no Strudel).
// Extracted from drum-model.js; covered by tools/drum-model.test.mjs.
// Imports nothing from web/phrase/.

import { hash5 } from '../pure.js';
import { DRUM_MAX_STEPS, drumTokenWithVelocity, DEFAULT_KIT_ORDER } from '../drum-model.js';

// ── BPM-driven random groove generator ─────────────────────────────
// Guesses a style from the track tempo and writes a 16-step groove that
// carries per-hit velocities (Korg Gadget style blocks). Styles are sparse:
// only the lanes characteristic for the style get hits, the rest stay rests.

export const DRUM_STYLES = [
  { id: 'ambient', label: 'ambient', min: 0, max: 69 },
  { id: 'downtempo', label: 'downtempo', min: 70, max: 94 },
  { id: 'hiphop', label: 'hip-hop', min: 95, max: 112 },
  { id: 'house', label: 'house', min: 113, max: 124 },
  { id: 'techno', label: 'techno', min: 125, max: 134 },
  { id: 'trance', label: 'trance', min: 135, max: 142 },
  { id: 'dubstep', label: 'dubstep / half-time', min: 143, max: 152 },
  { id: 'breakbeat', label: 'breakbeat', min: 153, max: 159 },
  { id: 'dnb', label: 'drum & bass / jungle', min: 160, max: 182 },
  { id: 'gabber', label: 'gabber / hardcore', min: 183, max: 9999 },
  // Denser styles without a BPM band of their own: pick them explicitly
  // with generateDrumsForBpm(bpm, { style: 'jazz' | 'idm' }).
  { id: 'jazz', label: 'jazz / fusion', manual: true },
  { id: 'idm', label: 'IDM / glitch', manual: true },
];

export function drumStyleForBpm(bpm) {
  const n = Number(bpm);
  const v = Number.isFinite(n) && n > 0 ? n : 120;
  return DRUM_STYLES.find((s) => !s.manual && v >= s.min && v <= s.max) || DRUM_STYLES[3];
}

const empty16 = () => new Array(16).fill('~');
const putHit = (arr, idx, vel) => {
  if (idx < 0 || idx >= arr.length || !(vel > 0)) return;
  arr[idx] = drumTokenWithVelocity('x', vel);
};
const rnd = (seed, salt, bar, i) => hash5(seed, salt, bar, i, 16);
const vary = (base, seed, salt, bar, i, amt = 0.12) => base + (rnd(seed, salt, bar, i) - 0.5) * 2 * amt;

function styleAmbient(seed, bar) {
  const kick = empty16(); const hat = empty16(); const ride = empty16();
  const shaker = empty16(); const conga = empty16(); const crash = empty16();
  putHit(kick, 0, 0.85);
  if (rnd(seed, 1, bar, 8) > 0.35) putHit(kick, 8, 0.65);
  if (rnd(seed, 1, bar, 11) > 0.6) putHit(kick, 11, 0.5);
  putHit(ride, 4, 0.3);
  putHit(ride, 12, 0.26);
  if (rnd(seed, 2, bar, 10) > 0.55) putHit(ride, 10, 0.2);
  putHit(hat, 2, 0.3);
  putHit(hat, 6, vary(0.26, seed, 2, bar, 6, 0.06));
  putHit(hat, 14, 0.26);
  if (rnd(seed, 3, bar, 13) > 0.5) putHit(shaker, 13, 0.16);
  putHit(conga, 4, 0.3);
  putHit(conga, 12, 0.24);
  if (rnd(seed, 4, bar, 7) > 0.5) putHit(conga, 7, 0.22);
  if (bar === 0) putHit(crash, 0, 0.35);
  return { kick, hat, ride, shaker, conga, crash };
}

function styleDowntempo(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const openhat = empty16(); const shaker = empty16(); const conga = empty16();
  putHit(kick, 0, vary(1.05, seed, 1, bar, 0, 0.08));
  putHit(kick, rnd(seed, 1, bar, 6) > 0.5 ? 6 : 7, 0.95);
  putHit(kick, 10, vary(0.9, seed, 1, bar, 10, 0.08));
  if (rnd(seed, 1, bar, 3) > 0.55) putHit(kick, 3, 0.75);
  putHit(snare, 4, 1.1);
  putHit(snare, 12, 1.15);
  putHit(snare, rnd(seed, 2, bar, 7) > 0.5 ? 7 : 15, 0.4);
  if (rnd(seed, 2, bar, 9) > 0.65) putHit(snare, 9, 0.3);
  for (let s = 0; s < 16; s += 2) putHit(hat, s, vary(s % 4 === 0 ? 0.62 : 0.45, seed, 3, bar, s, 0.08));
  if (rnd(seed, 4, bar, 6) > 0.55) putHit(openhat, 6, 0.32);
  if (rnd(seed, 4, bar, 14) > 0.55) putHit(openhat, 14, 0.3);
  putHit(shaker, 3, 0.3);
  if (rnd(seed, 5, bar, 11) > 0.4) putHit(shaker, 11, 0.28);
  putHit(conga, 4, 0.42);
  if (rnd(seed, 6, bar, 11) > 0.45) putHit(conga, 11, 0.38);
  return { kick, snare, hat, openhat, shaker, conga };
}

function styleHiphop(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const clap = empty16(); const shaker = empty16();
  putHit(kick, 0, 1.05);
  putHit(kick, 3, 0.85);
  putHit(kick, rnd(seed, 1, bar, 9) > 0.5 ? 9 : 10, 0.9);
  if (rnd(seed, 1, bar, 8) > 0.5) putHit(kick, 8, 0.8);
  if (rnd(seed, 1, bar, 6) > 0.6) putHit(kick, 6, 0.65);
  putHit(snare, 4, 1.15);
  putHit(snare, 12, 1.2);
  putHit(snare, rnd(seed, 2, bar, 15) > 0.4 ? 15 : 7, 0.42);
  if (rnd(seed, 2, bar, 9) > 0.65) putHit(snare, 9, 0.3);
  for (let s = 0; s < 16; s += 2) putHit(hat, s, vary(s % 4 === 0 ? 0.6 : 0.42, seed, 3, bar, s, 0.08));
  for (const s of [3, 7, 11, 15]) if (rnd(seed, 4, bar, s) > 0.6) putHit(hat, s, 0.3);
  putHit(clap, 12, 0.5);
  putHit(shaker, 2, 0.32);
  if (rnd(seed, 5, bar, 7) > 0.5) putHit(shaker, 7, 0.36);
  if (rnd(seed, 5, bar, 15) > 0.6) putHit(shaker, 15, 0.3);
  return { kick, snare, hat, clap, shaker };
}

function styleHouse(seed, bar) {
  const kick = empty16(); const clap = empty16(); const hat = empty16();
  const openhat = empty16(); const shaker = empty16(); const conga = empty16();
  for (let s = 0; s < 16; s += 4) putHit(kick, s, s % 8 === 0 ? 1.15 : 1.05);
  putHit(clap, 4, 1.05);
  putHit(clap, 12, 1.1);
  for (let s = 0; s < 16; s++) {
    if (s % 4 === 2) putHit(hat, s, vary(0.6, seed, 3, bar, s, 0.06));
    else if (s % 4 === 0) putHit(hat, s, vary(0.28, seed, 3, bar, s, 0.06));
    else putHit(hat, s, vary(0.2, seed, 4, bar, s, 0.08));
  }
  for (const s of [2, 6, 10, 14]) putHit(openhat, s, vary(0.5, seed, 5, bar, s, 0.06));
  for (const s of [1, 5, 9, 13]) if (rnd(seed, 6, bar, s) > 0.4) putHit(shaker, s, 0.28);
  for (const s of [3, 11]) if (rnd(seed, 7, bar, s) > 0.45) putHit(conga, s, 0.4);
  return { kick, clap, hat, openhat, shaker, conga };
}

function styleTechno(seed, bar) {
  const kick = empty16(); const clap = empty16(); const hat = empty16();
  const openhat = empty16(); const conga = empty16(); const rim = empty16();
  for (let s = 0; s < 16; s += 4) putHit(kick, s, s % 8 === 0 ? 1.25 : 1.15);
  if (rnd(seed, 1, bar, 14) > 0.65) putHit(kick, 14, 0.75);
  putHit(clap, 4, 1.05);
  putHit(clap, 12, 1.1);
  for (let s = 0; s < 16; s++) {
    if (s % 4 === 2) putHit(hat, s, vary(0.55, seed, 3, bar, s, 0.06));
    else if (s % 4 === 0) putHit(hat, s, vary(0.3, seed, 3, bar, s, 0.05));
    else if (rnd(seed, 4, bar, s) > 0.35) putHit(hat, s, vary(0.26, seed, 4, bar, s, 0.1));
  }
  for (const s of [2, 6, 10, 14]) if (rnd(seed, 5, bar, s) > 0.35) putHit(openhat, s, vary(0.48, seed, 5, bar, s, 0.06));
  const percMode = rnd(seed, 6, bar, 0) > 0.5;
  for (const s of percMode ? [3, 7, 11, 15] : [2, 10]) {
    if (rnd(seed, 7, bar, s) > 0.3) putHit(conga, s, vary(0.38, seed, 7, bar, s, 0.08));
  }
  if (rnd(seed, 8, bar, 7) > 0.55) putHit(rim, 7, 0.4);
  if (rnd(seed, 8, bar, 13) > 0.6) putHit(rim, 13, 0.34);
  return { kick, clap, hat, openhat, conga, rim };
}

function styleTrance(seed, bar) {
  const kick = empty16(); const clap = empty16(); const openhat = empty16();
  const hat = empty16(); const shaker = empty16(); const crash = empty16();
  for (let s = 0; s < 16; s += 4) putHit(kick, s, 1.2);
  putHit(clap, 4, 1.05);
  putHit(clap, 12, 1.1);
  for (const s of [2, 6, 10, 14]) putHit(openhat, s, vary(0.55, seed, 2, bar, s, 0.05));
  for (let s = 0; s < 16; s++) {
    if (s % 4 === 2) putHit(hat, s, vary(0.42, seed, 3, bar, s, 0.05));
    else putHit(hat, s, vary(0.28, seed, 3, bar, s, 0.06));
  }
  for (let s = 0; s < 16; s++) putHit(shaker, s, vary(s % 2 === 0 ? 0.3 : 0.2, seed, 4, bar, s, 0.05));
  if (bar === 0) putHit(crash, 0, 0.6);
  return { kick, clap, openhat, hat, shaker, crash };
}

function styleDubstep(seed, bar) {
  const kick = empty16(); const snare = empty16(); const clap = empty16();
  const hat = empty16(); const rim = empty16();
  putHit(kick, 0, 1.3);
  if (rnd(seed, 1, bar, 10) > 0.45) putHit(kick, 10, 0.95);
  if (rnd(seed, 1, bar, 14) > 0.8) putHit(kick, 14, 0.75);
  putHit(snare, 8, 1.25);
  putHit(clap, 8, 0.65);
  putHit(snare, rnd(seed, 2, bar, 11) > 0.5 ? 11 : 15, 0.35);
  if (rnd(seed, 2, bar, 14) > 0.6) putHit(snare, 14, 0.3);
  for (let s = 0; s < 16; s++) {
    if (s % 4 === 2) putHit(hat, s, vary(0.5, seed, 3, bar, s, 0.06));
    else if (s % 2 === 0) putHit(hat, s, vary(0.35, seed, 3, bar, s, 0.06));
    else if (rnd(seed, 4, bar, s) > 0.6) putHit(hat, s, 0.26);
  }
  putHit(rim, 3, 0.45);
  if (rnd(seed, 5, bar, 11) > 0.4) putHit(rim, 11, 0.4);
  if (rnd(seed, 5, bar, 7) > 0.5) putHit(rim, 7, 0.35);
  return { kick, snare, clap, hat, rim };
}

function styleBreakbeat(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const openhat = empty16(); const tambourine = empty16(); const conga = empty16(); const crash = empty16();
  putHit(kick, 0, 1.1);
  putHit(kick, 2, 0.85);
  putHit(kick, 8, 1.0);
  putHit(kick, 10, 0.9);
  if (rnd(seed, 1, bar, 6) > 0.5) putHit(kick, 6, 0.7);
  putHit(snare, 4, 1.15);
  putHit(snare, 12, 1.2);
  putHit(snare, 7, 0.45);
  putHit(snare, 15, 0.4);
  if (rnd(seed, 2, bar, 9) > 0.5) putHit(snare, 9, 0.3);
  for (let s = 0; s < 16; s++) {
    if (s % 4 === 0) putHit(hat, s, vary(0.5, seed, 3, bar, s, 0.06));
    else if (s % 2 === 0) putHit(hat, s, vary(0.42, seed, 3, bar, s, 0.06));
    else putHit(hat, s, vary(0.28, seed, 4, bar, s, 0.08));
  }
  if (rnd(seed, 4, bar, 6) > 0.5) putHit(openhat, 6, 0.5);
  if (rnd(seed, 4, bar, 14) > 0.5) putHit(openhat, 14, 0.48);
  for (const s of [2, 6, 10, 14]) if (rnd(seed, 5, bar, s) > 0.35) putHit(tambourine, s, 0.3);
  putHit(conga, 3, 0.4);
  putHit(conga, 11, 0.45);
  if (bar === 0) putHit(crash, 0, 0.55);
  return { kick, snare, hat, openhat, tambourine, conga, crash };
}

function styleDnb(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const ride = empty16(); const rim = empty16(); const crash = empty16();
  putHit(kick, 0, 1.2);
  putHit(kick, 10, 1.05);
  if (rnd(seed, 1, bar, 6) > 0.5) putHit(kick, 6, 0.75);
  if (rnd(seed, 1, bar, 11) > 0.7) putHit(kick, 11, 0.7);
  if (rnd(seed, 1, bar, 2) > 0.8) putHit(kick, 2, 0.6);
  putHit(snare, 4, 1.25);
  putHit(snare, 12, 1.3);
  putHit(snare, 7, 0.42);
  putHit(snare, 15, 0.45);
  if (rnd(seed, 2, bar, 9) > 0.5) putHit(snare, 9, 0.3);
  if (rnd(seed, 2, bar, 13) > 0.7) putHit(snare, 13, 0.3);
  for (let s = 0; s < 16; s++) {
    if (s % 4 === 2) putHit(hat, s, vary(0.55, seed, 3, bar, s, 0.06));
    else if (s % 4 === 0) putHit(hat, s, vary(0.5, seed, 3, bar, s, 0.06));
    else if (s % 2 === 0) putHit(hat, s, vary(0.42, seed, 3, bar, s, 0.06));
    else putHit(hat, s, vary(0.25, seed, 4, bar, s, 0.1));
  }
  if (rnd(seed, 5, bar, 2) > 0.45) putHit(ride, 2, 0.32);
  if (rnd(seed, 5, bar, 10) > 0.45) putHit(ride, 10, 0.32);
  putHit(rim, 3, 0.4);
  putHit(rim, 6, 0.35);
  if (rnd(seed, 7, bar, 11) > 0.5) putHit(rim, 11, 0.4);
  if (bar === 0) putHit(crash, 0, 0.5);
  return { kick, snare, hat, ride, rim, crash };
}

function styleGabber(seed, bar) {
  const kick = empty16(); const snare = empty16(); const clap = empty16();
  const hat = empty16(); const crash = empty16();
  for (let s = 0; s < 16; s += 4) putHit(kick, s, 1.4);
  putHit(snare, 4, 1.15);
  putHit(snare, 12, 1.2);
  putHit(clap, 12, 0.7);
  for (let s = 0; s < 16; s++) {
    if (s % 4 === 2) putHit(hat, s, vary(0.55, seed, 3, bar, s, 0.05));
    else if (s % 2 === 0) putHit(hat, s, vary(0.35, seed, 3, bar, s, 0.05));
    else if (rnd(seed, 4, bar, s) > 0.5) putHit(hat, s, vary(0.28, seed, 4, bar, s, 0.08));
  }
  if (bar === 0) putHit(crash, 0, 0.6);
  return { kick, snare, clap, hat, crash };
}

// Denser styles: swing comping on the full kit / glitchy spread over 11 lanes.
function styleJazz(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const ride = empty16(); const rim = empty16(); const lowtom = empty16();
  const midtom = empty16(); const hightom = empty16(); const crash = empty16(); const conga = empty16();
  putHit(kick, 0, 0.55);
  putHit(kick, 8, 0.45);
  if (rnd(seed, 1, bar, 10) > 0.6) putHit(kick, 10, 0.4);
  putHit(hat, 4, 0.5);
  putHit(hat, 12, 0.55);
  for (const s of [0, 4, 8, 12]) putHit(ride, s, vary(0.6, seed, 2, bar, s, 0.06));
  for (const s of [6, 14]) putHit(ride, s, vary(0.42, seed, 2, bar, s, 0.08));
  if (rnd(seed, 3, bar, 2) > 0.5) putHit(ride, 2, 0.3);
  for (let s = 0; s < 16; s++) {
    if (rnd(seed, 4, bar, s) > 0.78) putHit(snare, s, vary(0.28, seed, 4, bar, s, 0.08));
  }
  putHit(snare, 4, vary(0.7, seed, 5, bar, 4, 0.15));
  if (rnd(seed, 5, bar, 12) > 0.45) putHit(snare, 12, vary(0.85, seed, 5, bar, 12, 0.15));
  if (rnd(seed, 6, bar, 3) > 0.4) putHit(rim, 3, 0.4);
  if (rnd(seed, 6, bar, 11) > 0.4) putHit(rim, 11, 0.42);
  if (rnd(seed, 7, bar, 13) > 0.5) putHit(lowtom, 13, 0.5);
  if (rnd(seed, 7, bar, 14) > 0.45) putHit(midtom, 14, 0.52);
  if (rnd(seed, 7, bar, 15) > 0.4) putHit(hightom, 15, 0.5);
  if (rnd(seed, 8, bar, 6) > 0.6) putHit(conga, 6, 0.3);
  if (bar === 0) putHit(crash, 0, 0.45);
  return { kick, snare, hat, ride, rim, lowtom, midtom, hightom, crash, conga };
}

function styleIdm(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const openhat = empty16(); const rim = empty16(); const clap = empty16();
  const lowtom = empty16(); const midtom = empty16(); const hightom = empty16();
  const shaker = empty16(); const crash = empty16();
  putHit(kick, 0, 1.05);
  putHit(snare, 4, 0.95);
  putHit(snare, 12, 1.05);
  for (let s = 0; s < 16; s++) {
    if (rnd(seed, 1, bar, s) > 0.72) putHit(kick, s, vary(0.85, seed, 1, bar, s, 0.2));
    if (rnd(seed, 2, bar, s) > 0.8) putHit(snare, s, vary(0.7, seed, 2, bar, s, 0.25));
    if (rnd(seed, 3, bar, s) > 0.55) putHit(hat, s, vary(0.34, seed, 3, bar, s, 0.1));
    if (rnd(seed, 4, bar, s) > 0.84) putHit(openhat, s, vary(0.4, seed, 4, bar, s, 0.08));
    if (rnd(seed, 5, bar, s) > 0.82) putHit(rim, s, vary(0.42, seed, 5, bar, s, 0.1));
    if (rnd(seed, 6, bar, s) > 0.88) putHit(clap, s, vary(0.55, seed, 6, bar, s, 0.1));
    if (rnd(seed, 7, bar, s) > 0.9) putHit(shaker, s, 0.26);
    if (rnd(seed, 8, bar, s) > 0.85) putHit(lowtom, s, vary(0.5, seed, 8, bar, s, 0.1));
    if (rnd(seed, 9, bar, s) > 0.87) putHit(midtom, s, vary(0.48, seed, 9, bar, s, 0.1));
    if (rnd(seed, 10, bar, s) > 0.89) putHit(hightom, s, vary(0.45, seed, 10, bar, s, 0.1));
  }
  if (bar === 0) putHit(crash, 0, 0.45);
  return { kick, snare, hat, openhat, rim, clap, lowtom, midtom, hightom, shaker, crash };
}

const STYLE_GEN = {
  ambient: styleAmbient,
  downtempo: styleDowntempo,
  hiphop: styleHiphop,
  house: styleHouse,
  techno: styleTechno,
  trance: styleTrance,
  dubstep: styleDubstep,
  breakbeat: styleBreakbeat,
  dnb: styleDnb,
  gabber: styleGabber,
  jazz: styleJazz,
  idm: styleIdm,
};

// Last-bar fill: only touches lanes the style already uses (toms if present,
// snare if present), so sparse styles stay sparse.
function addFill(rows, seed, bar) {
  if (!rows) return;
  const toms = ['lowtom', 'midtom', 'hightom'].filter((k) => rows[k]);
  toms.forEach((k, i) => {
    const step = 12 + Math.min(3, i);
    putHit(rows[k], step, 0.55 + rnd(seed, 90 + i, bar, step) * 0.25);
  });
  if (rows.snare) {
    putHit(rows.snare, 13, 0.55);
    putHit(rows.snare, 15, 0.8);
  }
}

function resampleDrumTokens(tokens, steps) {
  const len = tokens.length;
  if (steps === len) return tokens.slice();
  const out = [];
  if (steps < len) {
    for (let i = 0; i < steps; i++) {
      const a = Math.floor((i * len) / steps);
      const b = Math.max(a + 1, Math.floor(((i + 1) * len) / steps));
      let pick = '~';
      for (let j = a; j < b; j++) if (tokens[j] && tokens[j] !== '~') { pick = tokens[j]; break; }
      out.push(pick);
    }
  } else {
    const f = steps / len;
    for (let i = 0; i < steps; i++) {
      const aligned = Number.isInteger(f) ? i % f === 0 : Math.abs(i - Math.round(i / f) * f) < 0.5;
      out.push(aligned ? tokens[Math.min(len - 1, Math.floor(i / f))] : '~');
    }
  }
  return out;
}

// Older kits used `tom` / `perc` lane ids; map them onto the new lanes so
// "random" still fills something for tracks created before the 16-lane kit.
const LEGACY_LANE = { tom: 'lowtom', perc: 'conga' };

export function generateDrumsForBpm(bpm, opts = {}) {
  const bpmNum = Number(bpm);
  const style = (opts.style && DRUM_STYLES.find((s) => s.id === opts.style)) || drumStyleForBpm(bpmNum);
  const steps = Math.max(4, Math.min(DRUM_MAX_STEPS, Math.round(Number(opts.steps) || 16)));
  const barCount = Math.max(1, Math.min(8, Math.round(Number(opts.bars) || 1)));
  const seed = Math.max(1, Math.round(Number(opts.seed) || 1));
  const kitIds = Array.isArray(opts.kitIds) && opts.kitIds.length ? opts.kitIds : DEFAULT_KIT_ORDER;
  const gen = STYLE_GEN[style.id] || styleDowntempo;
  const rows = {};
  for (const id of kitIds) rows[id] = [];
  for (let b = 0; b < barCount; b++) {
    const src = gen(seed, b, barCount);
    if (barCount > 1 && b === barCount - 1) addFill(src, seed, b);
    for (const id of kitIds) {
      const lane = src[id] ? id : LEGACY_LANE[id];
      const arr = (lane && src[lane]) || empty16();
      rows[id].push(resampleDrumTokens(arr, steps));
    }
  }
  const active = kitIds.filter((id) => rows[id].some((bar) => bar.some((t) => t !== '~')));
  return {
    bpm: Number.isFinite(bpmNum) && bpmNum > 0 ? bpmNum : null,
    style: { id: style.id, label: style.label },
    seed,
    steps,
    active,
    bars: rows,
  };
}

export function phBpmFromSource(src) {
  const lines = String(src || '').split('\n').filter((l) => !/^\s*\/\//.test(l));
  for (const line of lines) {
    const m = /(?:const|let|var)\s+BPM\s*=\s*(\d+(?:\.\d+)?)/.exec(line);
    if (m) return Number(m[1]);
  }
  const numExpr = (expr) => {
    const s = String(expr || '').trim();
    if (!/^[\d\s+\-*/().]+$/.test(s)) return 0;
    try { return Number(Function(`"use strict"; return (${s});`)()); } catch { return 0; }
  };
  for (const line of lines) {
    const cps = /\bsetcps\(\s*([^)]+)\)/.exec(line);
    if (cps) {
      const v = numExpr(cps[1]);
      if (v > 0) return v * 240;
    }
    const cpm = /\bsetcpm\(\s*([^)]+)\)/.exec(line);
    if (cpm) {
      const v = numExpr(cpm[1]);
      if (v > 0) return v * 4;
    }
  }
  return 0;
}
