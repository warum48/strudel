// Track harmony analyzer: pure chord inference / segmentation + end-to-end
// scan on a tiny synthetic track.   npm run test:harmony
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  inferChord,
  buildSegments,
  analyzeHarmonyFromBars,
  analyzeFile,
} from './harmony-scan.mjs';
import { stepsForMode, mod12 } from '../web/harmony-bus.js';

const barOf = (pcs, weights = null) => {
  const hist = new Array(12).fill(0);
  const bass = new Array(12).fill(0);
  let total = 0;
  let lowTotal = 0;
  pcs.forEach((pc, i) => {
    const w = weights ? weights[i] : 1;
    hist[pc] += w;
    total += w;
  });
  if (pcs.length) {
    bass[pcs[0]] = total;
    lowTotal = total;
  }
  return { hist, bass, total, lowTotal };
};

const scalePcsFor = (key) => stepsForMode(key.mode).map((iv) => mod12(key.root + iv));

test('inferChord recognises major, minor, seventh and ninth chords', () => {
  const cMajor = { root: 0, mode: 'ionian' };
  const cmaj = inferChord(...Object.values(barOf([0, 4, 7])), cMajor);
  assert.equal(cmaj.root, 0);
  assert.equal(cmaj.quality, 'maj');
  const dm9 = { root: 2, mode: 'aeolian' };
  const d9 = inferChord(...Object.values(barOf([2, 5, 9, 0, 4])), dm9);
  assert.equal(d9.root, 2);
  assert.equal(d9.quality, 'm9');
  assert.deepEqual(d9.pcs, [0, 2, 4, 5, 9]);
  const bb = { root: 2, mode: 'aeolian' };
  const bbmaj9 = inferChord(...Object.values(barOf([10, 2, 5, 9, 0])), bb);
  assert.equal(bbmaj9.root, 10);
  assert.equal(bbmaj9.quality, 'maj9');
});

test('analyzeHarmonyFromBars merges adjacent chords into segments', () => {
  const key = { root: 0, mode: 'ionian' };
  const bars = [
    barOf([0, 4, 7]), barOf([0, 4, 7]),
    barOf([5, 9, 0]), barOf([5, 9, 0]),
    barOf([7, 11, 2]), barOf([7, 11, 2]),
  ];
  const harmony = analyzeHarmonyFromBars(bars, key, bars.length);
  assert.equal(harmony.bars, 6);
  assert.deepEqual(harmony.segments.map((s) => [s.bar, s.bars, s.root, s.quality]), [
    [0, 2, 0, 'maj'],
    [2, 2, 5, 'maj'],
    [4, 2, 7, 'maj'],
  ]);
  assert.deepEqual(harmony.segments[0].scalePcs, scalePcsFor(key));
  assert.ok(harmony.segments[0].conf > 0);
});

test('buildSegments keeps one-bar changes and fills leading empty bars', () => {
  const key = { root: 0, mode: 'ionian' };
  const bars = [
    barOf([]),
    barOf([0, 4, 7]),
    barOf([5, 9, 0]),
  ];
  const harmony = analyzeHarmonyFromBars(bars, key, 3);
  assert.equal(harmony.segments[0].bar, 0);
  assert.equal(harmony.segments[0].bars, 2);
  assert.equal(harmony.segments[1].root, 5);
  assert.ok(harmony.segments.length >= 2);
});

test('analyzeFile scans a synthetic track through the real engine', () => {
  const file = path.join(os.tmpdir(), `harmony-scan-${process.pid}.js`);
  fs.writeFileSync(file, `// synthetic harmony test
const TIMELINE = [{ bars: 2, name: 'A' }, { bars: 2, name: 'B' }]
$: note(m('<[c4,e4,g4] [c4,e4,g4] [f4,a4,c5] [f4,a4,c5]>'))
`);
  try {
    const res = analyzeFile(file);
    assert.ok(res);
    assert.equal(res.bars, 4);
    assert.equal(res.harmony.bars, 4);
    assert.equal(res.harmony.key.root, 0);
    assert.deepEqual(res.harmony.segments.map((s) => [s.bar, s.bars, s.root, s.quality]), [
      [0, 2, 0, 'maj'],
      [2, 2, 5, 'maj'],
    ]);
    assert.match(res.harmony.hash, /^[0-9a-f]{8}$/);
  } finally {
    fs.rmSync(file, { force: true });
  }
});
