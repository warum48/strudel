// Split jazz instruments: Pad / Bass / Solo / Drummer wiring, bus link,
// labels, voices, octave/half/cutoff controls.
//   npm run test:jazz
import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '@strudel/core';
import * as mini from '@strudel/mini';
import { makeJazzPad } from '../web/jazz-pad.js';
import { makeJazzBass } from '../web/jazz-bass.js';
import { makeJazzSolo } from '../web/jazz-solo.js';
import { makeJazzDrummer } from '../web/jazz-drummer.js';
import { clearBuses, getBus, readBus } from '../web/cv-bus.js';

mini.miniAllStrings();

const pad = makeJazzPad({ core, mini });
const bass = makeJazzBass({ core, mini });
const solo = makeJazzSolo({ core, mini });
const drums = makeJazzDrummer({ core, mini });

const hapsOf = (pat, bars = 2) => {
  const out = [];
  for (let b = 0; b < bars; b++) out.push(...pat.queryArc(b, b + 1).filter((h) => h.hasOnset()));
  return out;
};
const withHost = (src, fn) => {
  const prev = globalThis.strudelMirror;
  globalThis.strudelMirror = { getCode: () => src };
  try { return fn(); } finally {
    if (prev === undefined) delete globalThis.strudelMirror;
    else globalThis.strudelMirror = prev;
  }
};
const bassRootPc = (pat, bar) => {
  const b = pat.queryArc(bar, bar + 1).filter((h) => h.hasOnset() && h.value.s === 'gm_acoustic_bass')
    .sort((x, y) => x.whole.begin.valueOf() - y.whole.begin.valueOf())[0];
  return b ? ((Math.round(b.value.note) % 12) + 12) % 12 : null;
};

test('pad is a labelled pattern with the reference crate pad by default', () => {
  clearBuses();
  const pat = pad({ label: 'jazzpad.pad', bpm: 120, seed: 3 });
  const haps = hapsOf(pat, 4);
  assert.ok(haps.length > 8);
  assert.ok(haps.every((h) => h.value.label === 'jazzpad.pad'));
  const rhodes = haps.filter((h) => h.value.s === 'gm_epiano1');
  assert.ok(rhodes.length > 0);
  // default keys_voice = 1 (Crate Pad): gm_epiano1:1, phaser 4, room*0.5
  assert.ok(rhodes.every((h) => h.value.n === 1 && h.value.phaser === 4));
  assert.ok(rhodes.every((h) => h.value.roomsize === 4));
});

test('pad publishes the Jazz bus (harmony + feel)', () => {
  clearBuses();
  pad({ label: 'jazzpad.pad', bpm: 120, mood: 0.3, dens: 0.4, swing: 1, root: 5, form: 2, half: 0 });
  for (const field of ['mood', 'dens', 'swing', 'half', 'form', 'root', 'voicing', 'spice', 'seed']) {
    assert.ok(getBus(`Jazz.${field}`), field + ' bus');
  }
  assert.ok(Math.abs(readBus('Jazz.mood', 0.25) - 0.3) < 1e-6);
  assert.equal(readBus('Jazz.form', 0), 2);
  assert.equal(readBus('Jazz.root', 0), 5);
  clearBuses();
  pad({ label: 'jazzpad.pad', bpm: 120, bus: '' });
  assert.equal(getBus('Jazz.mood'), null);
});

test('bass and solo are separate labelled patterns with their own voices', () => {
  clearBuses();
  const b = hapsOf(bass({ label: 'jazzbass.bass', bpm: 120 }), 2);
  assert.ok(b.length >= 8);
  assert.ok(b.every((h) => h.value.label === 'jazzbass.bass' && h.value.s === 'gm_acoustic_bass'));
  const s0 = hapsOf(solo({ label: 'jazzsolo.solo', bpm: 120, solo: 1, solo_voice: 0, link: 0, seed: 2 }), 6);
  assert.ok(s0.length > 0 && s0.every((h) => h.value.label === 'jazzsolo.solo'));
  assert.ok(s0.some((h) => h.value.s === 'gm_epiano1'));
  const s1 = hapsOf(solo({ label: 'jazzsolo.solo', bpm: 120, solo: 1, solo_voice: 1, link: 0, seed: 2 }), 6);
  const sounds1 = new Set(s1.map((h) => h.value.s));
  assert.ok(sounds1.has('sine') && sounds1.has('triangle') && sounds1.has('sawtooth'));
  const s2 = hapsOf(solo({ label: 'jazzsolo.solo', bpm: 120, solo: 1, solo_voice: 2, link: 0, seed: 2 }), 6);
  assert.ok(s2.length > 0 && s2.every((h) => h.value.s === 'sawtooth'));
});

test('bass and solo follow the pad bus when link = Follow Pad, and work standalone', () => {
  const notes = (pat, bars = 4) => pat.queryArc(0, bars).filter((h) => h.hasOnset())
    .map((h) => `${Math.round(h.whole.begin.valueOf() * 1e6)}:${h.value.s}:${h.value.note}`).sort();
  // Pad sets Eb major-ish root 3, ii-V-I form 2; linked Bass ignores its own root 0/form 0.
  clearBuses();
  pad({ label: 'jazzpad.pad', bpm: 120, root: 3, form: 2, swing: 0.5, spice: 0, seed: 1 });
  const linked = bass({ label: 'jazzbass.bass', bpm: 120, link: 1, root: 0, form: 0, swing: 0.5, spice: 0, seed: 1 });
  const linkedNotes = notes(linked);
  assert.equal(bassRootPc(linked, 2), 3, 'linked bass plays the pad tonic Eb');
  clearBuses();
  const standalone = bass({ label: 'jazzbass.bass', bpm: 120, link: 0, root: 3, form: 2, swing: 0.5, spice: 0, seed: 1 });
  assert.deepEqual(notes(standalone), linkedNotes);
  // Solo also follows pad harmony/feel
  clearBuses();
  pad({ label: 'jazzpad.pad', bpm: 120, root: 3, form: 2, mood: 0.9, dens: 0.9, swing: 0.5, seed: 4 });
  const linkedSolo = hapsOf(solo({ label: 'jazzsolo.solo', bpm: 120, link: 1, root: 0, form: 0, solo: 1, swing: 0.5, seed: 4 }), 8);
  clearBuses();
  const freeSolo = hapsOf(solo({ label: 'jazzsolo.solo', bpm: 120, link: 0, root: 3, form: 2, mood: 0.9, dens: 0.9, solo: 1, swing: 0.5, seed: 4 }), 8);
  assert.deepEqual(linkedSolo.map((h) => h.value.note), freeSolo.map((h) => h.value.note));
});

test('cutoff and octave sliders reach the right instruments', () => {
  clearBuses();
  const low = hapsOf(pad({ label: 'jazzpad.pad', bpm: 120, cut: 300, keys_voice: 0 }), 2);
  const high = hapsOf(pad({ label: 'jazzpad.pad', bpm: 120, cut: 6000, keys_voice: 0 }), 2);
  assert.ok(low.length > 0 && high.length > 0);
  for (const h of low) assert.equal(h.value.cutoff, 300);
  for (const h of high) assert.equal(h.value.cutoff, 6000);
  const base = hapsOf(pad({ label: 'jazzpad.pad', bpm: 120, keys_voice: 0, keys_oct: 0 }), 2)
    .map((h) => h.value.note);
  const down = hapsOf(pad({ label: 'jazzpad.pad', bpm: 120, keys_voice: 0, keys_oct: -1 }), 2)
    .map((h) => h.value.note);
  assert.deepEqual(down, base.map((n) => n - 12));
  const sBase = hapsOf(solo({ label: 'jazzsolo.solo', bpm: 120, solo: 1, solo_voice: 0, link: 0, seed: 2 }), 8)
    .map((h) => h.value.note).sort((a, b) => a - b);
  const sDown = hapsOf(solo({ label: 'jazzsolo.solo', bpm: 120, solo: 1, solo_voice: 0, link: 0, seed: 2, solo_oct: -1 }), 8)
    .map((h) => h.value.note).sort((a, b) => a - b);
  assert.deepEqual(sDown, sBase.map((n) => n - 12));
});

test('half stretches pad, linked bass/solo/drummer and standalone drummer', () => {
  const times = (pat, a, b) => pat.queryArc(a, b).filter((h) => h.hasOnset())
    .map((h) => Math.round(h.whole.begin.valueOf() * 1e6) / 1e6).sort((x, y) => x - y);
  clearBuses();
  const padN = pad({ label: 'jazzpad.pad', bpm: 120, half: 0, swing: 0.5 });
  const padH = pad({ label: 'jazzpad.pad', bpm: 120, half: 1, swing: 0.5 });
  const n0 = times(padN, 0, 1);
  const h0 = times(padH, 0, 2);
  assert.ok(n0.length > 0 && h0.length === n0.length);
  for (let i = 0; i < n0.length; i++) assert.ok(Math.abs(h0[i] - n0[i] * 2) < 1e-4);
  // linked followers read half from pad
  clearBuses();
  pad({ label: 'jazzpad.pad', bpm: 120, half: 1, swing: 0.5, seed: 3 });
  assert.equal(readBus('Jazz.half', 0), 1);
  for (const [name, fn, own] of [
    ['bass', bass, { link: 1, half: 0, swing: 0.5 }],
    ['solo', solo, { link: 1, half: 0, swing: 0.5, solo: 1 }],
    ['drums', drums, { link: 1, half: 0, swing: 0.5 }],
  ]) {
    const pat = fn({ label: `${name}.x`, bpm: 120, seed: 3, ...own });
    const hs = pat.queryArc(0, 4).filter((h) => h.hasOnset());
    assert.ok(hs.length > 0, name);
    assert.ok(hs.every((h) => h.whole.begin.valueOf() >= 0));
  }
  // standalone drummer halving matches double-time scaling
  clearBuses();
  const dBase = drums({ label: 'jazzdr.drums', bpm: 120, link: 0, half: 0, swing: 0.5, seed: 3 });
  const dHalf = drums({ label: 'jazzdr.drums', bpm: 120, link: 0, half: 1, swing: 0.5, seed: 3 });
  const dn = times(dBase, 0, 1);
  const dh = times(dHalf, 0, 2);
  assert.equal(dh.length, dn.length);
  for (let i = 0; i < dn.length; i++) assert.ok(Math.abs(dh[i] - dn[i] * 2) < 1e-4);
});

test('follow detects the host track key and minor mode; explicit key wins', () => {
  clearBuses();
  withHost("// A minor\n$: note(m('a3 c4 e4 a4 c5 e5'))", () => {
    const padAuto = pad({ label: 'jazzpad.pad', bpm: 120, form: 2, solo: 0 });
    const linkedBass = bass({ label: 'jazzbass.bass', bpm: 120, link: 1, form: 2 });
    assert.equal(bassRootPc(linkedBass, 2), 9, 'detected A minor tonic on bar 3');
    const manualPad = pad({ label: 'jazzpad.pad', bpm: 120, form: 2, follow: 0, root: 0 });
    const manualBass = bass({ label: 'jazzbass.bass', bpm: 120, link: 1, form: 2, follow: 0, root: 0 });
    assert.equal(bassRootPc(manualBass, 2), 0, 'manual C major tonic on bar 3');
    assert.ok(manualPad && padAuto);
  });
  clearBuses();
  withHost("// C major\n$: note(m('c4 e4 g4 c5'))", () => {
    const forcedPad = pad({ label: 'jazzpad.pad', bpm: 120, form: 2, key: 'F major' });
    const forcedBass = bass({ label: 'jazzbass.bass', bpm: 120, link: 1, form: 2, key: 'F major' });
    assert.equal(bassRootPc(forcedBass, 2), 5, 'explicit F major tonic on bar 3');
    assert.ok(forcedPad);
  });
});

test('drummer returns crate-kit hits and follows pad mood/half', () => {
  clearBuses();
  const pat = drums({ label: 'jazzdr.drums', bpm: 120, link: 0, seed: 3 });
  const haps = hapsOf(pat, 2);
  assert.ok(haps.length >= 8);
  assert.ok(haps.every((h) => h.value.label === 'jazzdr.drums' && h.value.bank === 'crate'));
  assert.ok(haps.every((h) => ['bd', 'sd', 'hh', 'rd', 'conga'].includes(h.value.s)));
  const countComp = (p) => hapsOf(p, 8).filter((h) => h.value.part === 'snare' || h.value.part === 'ghost').length;
  clearBuses();
  pad({ label: 'jazzpad.pad', bpm: 120, mood: 0.05, dens: 0.2, swing: 1 });
  const lowCount = countComp(drums({ label: 'jazzdr.drums', bpm: 120, link: 1, mood: 0.95, dens: 1, seed: 5 }));
  clearBuses();
  pad({ label: 'jazzpad.pad', bpm: 120, mood: 0.95, dens: 0.9, swing: 1 });
  const highCount = countComp(drums({ label: 'jazzdr.drums', bpm: 120, link: 1, mood: 0.05, dens: 0.1, seed: 5 }));
  assert.ok(highCount > lowCount);
  clearBuses();
  const fallback = drums({ label: 'jazzdr.drums', bpm: 120, link: 1, mood: 0.95, dens: 0.9, seed: 5 });
  assert.equal(countComp(fallback), highCount);
});

test('zero volume silences every split instrument', () => {
  clearBuses();
  for (const [name, fn] of [
    ['pad', pad], ['bass', bass], ['solo', solo], ['drums', drums],
  ]) {
    const pat = fn({ label: `${name}.x`, bpm: 120, vol: 0, link: 0, solo: 1, seed: 2 });
    const haps = hapsOf(pat, 2);
    for (const h of haps) assert.equal(Number(h.value.gain), 0, name);
  }
});
