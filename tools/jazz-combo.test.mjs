// Jazz combo + drummer helpers: pattern wiring, bus link and labels.
//   npm run test:jazz
import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '@strudel/core';
import * as mini from '@strudel/mini';
import { makeJazzCombo } from '../web/jazz-combo.js';
import { makeJazzDrummer } from '../web/jazz-drummer.js';
import { clearBuses, getBus, readBus } from '../web/cv-bus.js';

mini.miniAllStrings();

const combo = makeJazzCombo({ core, mini });
const drums = makeJazzDrummer({ core, mini });

const hapsOf = (pat, bars = 2) => {
  const out = [];
  for (let b = 0; b < bars; b++) out.push(...pat.queryArc(b, b + 1).filter((h) => h.hasOnset()));
  return out;
};

test('combo returns a labelled pattern with notes and bass on the 16th grid', () => {
  clearBuses();
  const pat = combo({ label: 'jazz.combo', bpm: 120, seed: 3, mood: 0.6, solo: 0.7 });
  const haps = hapsOf(pat, 4);
  assert.ok(haps.length > 8, 'combo plays events');
  assert.ok(haps.every((h) => h.value.label === 'jazz.combo'));
  const sounds = new Set(haps.map((h) => h.value.s));
  assert.ok(sounds.has('gm_epiano1'));
  assert.ok(sounds.has('gm_acoustic_bass'));
  for (const h of haps) assert.ok(Number.isFinite(Number(h.value.gain)));
});

test('combo publishes Jazz bus (mood, dens, swing) when enabled', () => {
  clearBuses();
  combo({ label: 'jazz.combo', bpm: 120, mood: 0.3, dens: 0.4, swing: 1 });
  assert.ok(getBus('Jazz.mood'), 'mood bus published');
  assert.ok(getBus('Jazz.dens'), 'dens bus published');
  assert.ok(getBus('Jazz.swing'), 'swing bus published');
  const mood = readBus('Jazz.mood', 0.25);
  assert.ok(Math.abs(mood - 0.3) < 1e-6, `mood ${mood}`);
  clearBuses();
  combo({ label: 'jazz.combo', bpm: 120, bus: '' });
  assert.equal(getBus('Jazz.mood'), null);
});

test('drummer returns a labelled pattern with gretsch hits', () => {
  clearBuses();
  const pat = drums({ label: 'jazzdr.drums', bpm: 120, link: 0, seed: 3 });
  const haps = hapsOf(pat, 2);
  assert.ok(haps.length >= 8);
  assert.ok(haps.every((h) => h.value.label === 'jazzdr.drums'));
  assert.ok(haps.every((h) => h.value.s === 'gretsch'));
  for (const h of haps) assert.ok(Number.isFinite(Number(h.value.gain)));
});

test('drummer follows the combo bus when link = 1 and falls back without it', () => {
  const count = (pat) => hapsOf(pat, 8).filter((h) => h.value.part === 'snare' || h.value.part === 'ghost').length;
  clearBuses();
  combo({ label: 'jazz.combo', bpm: 120, mood: 0.05, dens: 0.2, swing: 1 });
  const linkedLow = drums({ label: 'jazzdr.drums', bpm: 120, link: 1, mood: 0.95, dens: 1, seed: 5 });
  const lowCount = count(linkedLow);
  clearBuses();
  combo({ label: 'jazz.combo', bpm: 120, mood: 0.95, dens: 0.9, swing: 1 });
  const linkedHigh = drums({ label: 'jazzdr.drums', bpm: 120, link: 1, mood: 0.05, dens: 0.1, seed: 5 });
  const highCount = count(linkedHigh);
  assert.ok(highCount > lowCount, `linked mood should change comping (${lowCount} -> ${highCount})`);
  clearBuses();
  const fallback = drums({ label: 'jazzdr.drums', bpm: 120, link: 1, mood: 0.95, dens: 0.9, seed: 5 });
  assert.equal(count(fallback), highCount, 'missing bus falls back to own mood');
});

test('zero volume silences combo and drummer', () => {
  clearBuses();
  for (const pat of [
    combo({ label: 'jazz.combo', bpm: 120, vol: 0, solo: 1, solov: 1 }),
    drums({ label: 'jazzdr.drums', bpm: 120, vol: 0, link: 0 }),
  ]) {
    const haps = hapsOf(pat, 2);
    for (const h of haps) assert.equal(Number(h.value.gain), 0);
  }
});
