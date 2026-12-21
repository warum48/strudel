// Morph Table: spectrum maths, bank interpolation and helper sanity.
//   npm run test:morph
import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '@strudel/core';
import * as mini from '@strudel/mini';
import {
  makeMorphTable, spectrumAt, MORPH_PARAMS, BANK_NAMES,
} from '../web/morph-table.js';

mini.miniAllStrings();

const close = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
const enorm = (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0));

test('params: defaults inside range, options match the range, cutoff >= 50', () => {
  for (const p of MORPH_PARAMS) {
    assert.ok(p.def >= p.min && p.def <= p.max, p.key);
    assert.ok(p.min >= 0, 'no negative slider literal: ' + p.key);
    if (p.options) assert.equal(p.options.length, p.max - p.min + 1, 'options ' + p.key);
    if (/cut/.test(p.key)) assert.ok(p.min >= 50, p.key);
  }
  assert.equal(new Set(MORPH_PARAMS.map((p) => p.key)).size, MORPH_PARAMS.length);
  assert.equal(MORPH_PARAMS.find((p) => p.key === 'bank').options, BANK_NAMES);
});

test('spectrum: 16 finite partials, normalised, deterministic', () => {
  for (let b = 0; b < 3; b++) {
    for (const [x, y] of [[0, 0], [0.5, 0.5], [1, 1], [0.2, 0.8]]) {
      const a = spectrumAt(b, x, y);
      assert.equal(a.length, 16);
      assert.ok(a.every((v) => Number.isFinite(v) && v >= 0 && v <= 1));
      assert.ok(close(enorm(a), 1), `norm ${enorm(a)}`);
      assert.deepEqual(spectrumAt(b, x, y), a);
    }
  }
});

test('spectrum: corners are the raw grid waves, a midpoint is their mean', () => {
  const q = 0.5 / 7 // halfway between grid points 0 and 1
  const g = 1 / 7 // exactly grid point 1
  const at = (x, y) => spectrumAt(0, x, y, 0.5);
  const c00 = at(0, 0), c10 = at(g, 0), c01 = at(0, g), c11 = at(g, g);
  assert.deepEqual(at(0, 0), c00);
  const mid = at(q, q);
  const mean = c00.map((_, i) => (c00[i] + c10[i] + c01[i] + c11[i]) / 4);
  const e = enorm(mean);
  mean.forEach((v, i) => assert.ok(close(mid[i], v / e), `partial ${i}`));
});

test('spectrum: tilt brightens (more high-partial share) and bank clamps', () => {
  const hiShare = (a) => a.slice(8).reduce((s, v) => s + v * v, 0) / a.reduce((s, v) => s + v * v, 0);
  assert.ok(hiShare(spectrumAt(1, 0.5, 0.5, 1)) > hiShare(spectrumAt(1, 0.5, 0.5, 0)));
  assert.deepEqual(spectrumAt(-3, 0.3, 0.3), spectrumAt(0, 0.3, 0.3));
  assert.deepEqual(spectrumAt(99, 0.3, 0.3), spectrumAt(2, 0.3, 0.3));
});

test('helper: labelled haps, one per rate step, finite partials and long notes', () => {
  const mt = makeMorphTable({ core, mini });
  assert.equal(mt.params, MORPH_PARAMS);
  const pat = mt({ label: 'morph.table', rate: 4, hold: 8, vol: 0.7 });
  const haps = pat.queryArc(0, 4).filter((h) => h.hasOnset());
  assert.equal(haps.length, 16); // 4 onsets per bar
  for (const h of haps) {
    const v = h.value;
    assert.equal(v.label, 'morph.table');
    assert.ok(Number.isFinite(v.gain) && v.gain > 0);
    assert.ok(Number.isFinite(v.note));
    assert.ok(Array.isArray(v.partials) && v.partials.length === 16);
    assert.ok(v.partials.every((p) => Number.isFinite(p) && p >= 0));
    assert.ok(close(v.clip, 0.5), `clip ${v.clip}`);
    assert.ok(v.cutoff >= 50);
  }
});

test('helper: rate gates onsets, drift changes the spectrum note to note', () => {
  const mt = makeMorphTable({ core, mini });
  const slow = mt({ rate: 8 }).queryArc(0, 2).filter((h) => h.hasOnset());
  const fast = mt({ rate: 1 }).queryArc(0, 2).filter((h) => h.hasOnset());
  assert.equal(slow.length, 4);
  assert.equal(fast.length, 32);
  const sig = (drift) => mt({ drift }).queryArc(0, 4)
    .filter((h) => h.hasOnset()).slice(0, 5).map((h) => h.value.partials[5].toFixed(6)).join('|');
  assert.notEqual(sig(0), sig(1));
  // drift 0: the same x/y gives the same spectrum every note
  const parts = mt({ drift: 0 }).queryArc(0, 4).filter((h) => h.hasOnset()).slice(0, 5).map((h) => h.value.partials.join(','));
  assert.equal(new Set(parts).size, 1);
});

test('helper: live sliders and mute-free volume', () => {
  const mt = makeMorphTable({ core, mini });
  const live = core.signal((t) => (t < 2 ? 0 : 1));
  const quiet = mt({ bank: live }).queryArc(0, 4).filter((h) => h.hasOnset());
  const half = quiet.filter((h) => h.whole.begin.valueOf() < 2);
  const after = quiet.filter((h) => h.whole.begin.valueOf() >= 2);
  assert.ok(half.length > 0 && after.length > 0);
  assert.notEqual(half[0].value.partials.join(','), after[0].value.partials.join(','));
});
