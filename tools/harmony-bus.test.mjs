// Harmony Bus: Aether -> Jazz Pad -> Bass/Solo, per-instance keys, generic followers.
//   npm run test:harmony
import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '@strudel/core';
import * as mini from '@strudel/mini';
import { clearBuses, readBus, getBus, getBusMeta } from '../web/cv-bus.js';
import { readHarmonyLeader, readHarmonyState } from '../web/harmony-bus.js';
import { makeAetherPads, harmonyAt } from '../web/complex-pads.js';
import { makeJazzPad } from '../web/jazz-pad.js';
import { makeJazzBass } from '../web/jazz-bass.js';
import { makeJazzSolo } from '../web/jazz-solo.js';
import { makeTechnoRiff } from '../web/techno-riff.js';
import { makeGabber } from '../web/gabber.js';

mini.miniAllStrings();

const pads = makeAetherPads({ core, mini });
const jazzPad = makeJazzPad({ core, mini });
const bass = makeJazzBass({ core, mini });
const solo = makeJazzSolo({ core, mini });
const riff = makeTechnoRiff({ core, mini });
const gabber = makeGabber({ core, mini });

const withHost = (src, fn) => {
  const prev = globalThis.strudelMirror;
  globalThis.strudelMirror = { getCode: () => src };
  try { return fn(); } finally {
    if (prev === undefined) delete globalThis.strudelMirror;
    else globalThis.strudelMirror = prev;
  }
};

test('Aether publishes bar-level Harmony state (key, scale, chord)', () => {
  clearBuses();
  const pat = pads({ label: 'aether.pads', mode: 0, root: 5, scale: 0, hold: 4, seed: 7, harmonyRole: 1 });
  assert.ok(pat.queryArc(0, 1).length > 0);
  const st = readHarmonyLeader('Harmony', 0);
  assert.ok(st);
  assert.equal(st.source, 'aether');
  assert.equal(st.key.root, 5);
  assert.equal(st.key.mode, 'aeolian');
  assert.equal(st.chord.root, 5);
  assert.ok(Array.isArray(st.chord.pcs) && st.chord.pcs.includes(5));
  assert.equal(readBus('Harmony.root', 0), 5);
  assert.equal(getBusMeta('Harmony.state').source, 'aether');
  // harmonyAt matches the published state without touching the sound.
  const h = harmonyAt({ mode: 0, root: 5, scale: 0, hold: 4, seed: 7 }, 0);
  assert.equal(h.key.root, 5);
  assert.equal(h.chord.quality, st.chord.quality);
  clearBuses();
});

test('two Aether instances keep their own explicit host keys', () => {
  clearBuses();
  withHost('// C major\n$: note(m("c4 e4 g4"))', () => {
    const a = pads({ label: 'aether.a', mode: 0, follow: 1, key: 'C major', harmonyRole: 3 });
    const b = pads({ label: 'aether.b', mode: 0, follow: 1, key: 'F# dorian', harmonyRole: 3 });
    const pcs = (pat) => {
      const hs = pat.queryArc(0, 1).filter((h) => h.hasOnset());
      return new Set(hs.map((h) => ((Math.round(Number(h.value.note)) % 12) + 12) % 12));
    };
    const ca = pcs(a);
    const fb = pcs(b);
    assert.ok(ca.has(0) || ca.has(4) || ca.has(7), 'Aether A is in C major');
    assert.ok(fb.has(6) || fb.has(9) || fb.has(1), 'Aether B is in F# dorian');
  });
  clearBuses();
});

test('Aether -> Jazz Pad (auto) -> Bass/Solo follow the chord', () => {
  clearBuses();
  const a = pads({ label: 'aether.pads', mode: 0, root: 2, scale: 1, hold: 4, seed: 7, harmonyRole: 1 });
  assert.ok(a.queryArc(0, 1).length > 0);
  const jp = jazzPad({ label: 'jazzpad.pad', bpm: 120, harmonyRole: 0, harmonyBus: 'Harmony', root: 0, form: 2, seed: 3 });
  assert.ok(jp.queryArc(0, 1).length > 0);
  const js = readHarmonyState('Jazz', 0);
  assert.ok(js);
  assert.equal(js.leader, false);
  assert.equal(js.follows, 'aether.pads');
  assert.equal(js.key.root, 2);
  assert.equal(js.chord.root, 2);
  const b = bass({ label: 'jazzbass.bass', bpm: 120, link: 1, seed: 3 });
  const first = b.queryArc(0, 1).filter((h) => h.hasOnset() && h.value.s === 'gm_acoustic_bass')[0];
  assert.ok(first);
  assert.equal(((Math.round(first.value.note) % 12) + 12) % 12, 2);
  const s = solo({ label: 'jazzsolo.solo', bpm: 120, link: 1, solo: 1, seed: 4 });
  assert.ok(s.queryArc(0, 4).filter((h) => h.hasOnset()).length > 0);
  clearBuses();
});

test('pure jazz: Jazz Pad leads, Bass/Solo still follow', () => {
  clearBuses();
  const jp = jazzPad({ label: 'jazzpad.pad', bpm: 120, harmonyRole: 0, root: 3, form: 2, seed: 1 });
  assert.ok(jp.queryArc(0, 1).length > 0);
  const js = readHarmonyState('Jazz', 0);
  assert.equal(js.leader, true);
  assert.equal(js.key.root, 3);
  const b = bass({ label: 'jazzbass.bass', bpm: 120, link: 1, seed: 1, root: 0, form: 0 });
  const first = b.queryArc(3, 4).filter((h) => h.hasOnset() && h.value.s === 'gm_acoustic_bass')[0];
  assert.equal(((Math.round(first.value.note) % 12) + 12) % 12, 3);
  clearBuses();
});

test('generic composer auto follows active harmony and falls back when none', () => {
  clearBuses();
  const free = riff({ label: 'riff.riff', follow: 0, root: 0, mode: 1, dens: 0.6, harmonyRole: 3 });
  assert.ok(free.queryArc(0, 1).length > 0);
  // No leader -> auto uses its own root/mode (same as Free here).
  const autoFree = riff({ label: 'riff.riff', follow: 0, root: 0, mode: 1, dens: 0.6, harmonyRole: 0 });
  assert.ok(autoFree.queryArc(0, 1).length > 0);
  assert.equal(getBus('Harmony.state'), null);
  // Aether leader root 5 aeolian -> auto riff follows root 5 / aeolian index 0.
  pads({ label: 'aether.pads', mode: 0, root: 5, scale: 0, hold: 4, seed: 7, harmonyRole: 1 });
  const followed = riff({ label: 'riff.riff', follow: 0, root: 0, mode: 1, dens: 0.6, harmonyRole: 0 });
  const expected = riff({ label: 'riff.riff', follow: 0, root: 5, mode: 0, dens: 0.6, harmonyRole: 3 });
  const notes = (pat) => pat.queryArc(0, 2).filter((h) => h.hasOnset()).map((h) => h.value.note).sort();
  assert.deepEqual(notes(followed), notes(expected));
  clearBuses();
});

test('explicit generic lead publishes Harmony key/scale', () => {
  clearBuses();
  const lead = riff({ label: 'riff.riff', follow: 0, root: 7, mode: 2, harmonyRole: 1 });
  assert.ok(lead.queryArc(0, 1).length > 0);
  const st = readHarmonyLeader('Harmony', 0);
  assert.ok(st);
  assert.equal(st.source, 'technoRiff');
  assert.equal(st.key.root, 7);
  assert.equal(st.key.mode, 'dorian');
  clearBuses();
  // Gabber can also be a leader and publish key/scale.
  gabber({ label: 'gab.machine', key: 5, scale: 0, harmonyRole: 1 });
  const gs = readHarmonyLeader('Harmony', 0);
  assert.ok(gs);
  assert.equal(gs.source, 'gabber');
  assert.equal(gs.key.root, 5);
  clearBuses();
});
