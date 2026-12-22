import test from 'node:test';
import assert from 'node:assert/strict';
import * as miniPkg from '@strudel/mini';
import {
  noteMidi,
  midiLabel,
  unwrapBar,
  composeBar,
  barTokens,
  serializeTokens,
  barEvents,
  serializeLayers,
  layersFromEvents,
  scanPhrases,
  resample,
  barStepsFor,
  resampleForGrid,
} from '../web/phrase-parse.js';

const mp = (s) => miniPkg.mini(s);

test('note names map to MIDI and back', () => {
  assert.equal(noteMidi('c4'), 60);
  assert.equal(noteMidi('a2'), 45);
  assert.equal(noteMidi('eb3'), 51);
  assert.equal(noteMidi('~'), null);
  assert.equal(midiLabel(60), 'c4');
  assert.equal(midiLabel(61), 'db4');
});

test('one outer bracket pair is unwrapped and preserved', () => {
  assert.deepEqual(unwrapBar('[a2 ~ c3]'), { inner: 'a2 ~ c3', wrapped: true });
  assert.deepEqual(unwrapBar('a2 ~ c3'), { inner: 'a2 ~ c3', wrapped: false });
  assert.equal(composeBar('[a2 ~ c3]', 'd3 ~ ~'), '[d3 ~ ~]');
  assert.equal(composeBar('a2 ~ c3', 'd3 ~ ~'), 'd3 ~ ~');
});

test('inner brackets and mini-notation accents stay unsupported', () => {
  assert.deepEqual(barTokens('[a2 ~ c3]'), ['a2', '~', 'c3']);
  assert.equal(barTokens('[a2 [c3 d3]]'), null);
  assert.equal(barTokens('[a2 ~ c3*2]'), null);
  assert.equal(barTokens('a2 bd c3'), null);
  assert.deepEqual(barTokens(''), []);
});

test('sharp notes parse too', () => {
  assert.equal(noteMidi('c#3'), 49);
  assert.equal(noteMidi('fs4'), 66);
});

test('rich bars parse nested groups, subdivisions and chords', () => {
  const a = barEvents('[a2 [c3 d3]]', mp);
  assert.deepEqual(a.map((e) => e.value), ['a2', 'c3', 'd3']);
  assert.deepEqual(a.map((e) => e.begin), [0, 8, 12]);
  assert.deepEqual(a.map((e) => e.end), [8, 12, 16]);
  const b = barEvents('[c3,e3 g3]', mp);
  assert.equal(b.length, 3);
  assert.equal(new Set(b.map((e) => e.layer)).size, 2);
});

test('rich bars serialize back canonically', () => {
  assert.equal(serializeLayers(barEvents('[c3,e3]', mp), 16), '[c3@16, e3@16]');
  assert.equal(serializeLayers(barEvents('c3 e3', mp), 16), 'c3@8 e3@8');
  assert.equal(serializeLayers(barEvents('c3*2', mp), 16), 'c3@8 c3@8');
});

test('rich events split into per-layer token lines', () => {
  // [c3,e3 g3] is a stack: layer 1 is c3 for the whole cycle, layer 0 is e3 g3.
  const layers = layersFromEvents(barEvents('[c3,e3 g3]', mp), 16);
  assert.equal(layers.length, 2);
  assert.equal(layers[0][0], 'e3');
  assert.equal(layers[0][8], 'g3');
  assert.equal(layers[1][0], 'c3');
  assert.equal(layers[1][8], '-');
  assert.equal(layersFromEvents([{ begin: 0.5, end: 1, value: 'c3', layer: 0 }], 16), null);
});

test('scanner keeps rich events next to the simple tokens', () => {
  const src = `
    const A = phrase(['[a2 [c3 d3]]', '[c3,e3 g3]'])
  `;
  const [A] = scanPhrases(src, mp);
  assert.equal(A.unsupported, true, 'the monophonic roll still cannot edit it');
  assert.equal(A.playable, true, 'but the events are there');
  assert.equal(A.events[0].length, 3);
  assert.equal(A.events[1].length, 3);
  const [B] = scanPhrases(src);
  assert.equal(B.playable, false, 'without the parser only simple bars are known');
});

test('scanner ignores commented-out and quoted declarations', () => {
  const src = `
    // const GHOST = phrase(['c3 ~ ~ ~'])
    /* const BLOCK = phrase(['d3 ~ ~ ~']) */
    const REAL = phrase(['e3 ~ ~ ~'])
    const S = 'const FAKE = phrase([f3])'
  `;
  assert.deepEqual(scanPhrases(src).map((p) => p.name), ['REAL']);
});

test('scanner finds phrase and solos constants', () => {
  const src = `
    const A = phrase(['[a2 ~ c3]', '[d3 ~ ~]'])
    const B = solos(['c4 ~ ~ c4', 'd4 ~ ~ ~'])
    const C = phrase(['[a2 [c3 d3]]'])
    const D = phrase(['[a2 bd c3]'])
  `;
  const list = scanPhrases(src);
  assert.deepEqual(list.map((p) => p.name), ['A', 'B', 'C', 'D']);
  assert.deepEqual(list.map((p) => p.kind), ['phrase', 'solos', 'phrase', 'phrase']);
  assert.deepEqual(list.map((p) => p.bars.length), [2, 2, 1, 1]);
  assert.equal(list[0].unsupported, false);
  assert.deepEqual(list[0].tokens, [['a2', '~', 'c3'], ['d3', '~', '~']]);
  assert.equal(list[1].unsupported, false);
  assert.equal(list[2].unsupported, true);
  assert.match(list[2].reason, /^bar 1: mini-notation accents$/);
  assert.equal(list[3].unsupported, true);
  assert.match(list[3].reason, /^bar 1: non-note token "bd"$/);
});

test('resample keeps a full-length grid and moves hits between resolutions', () => {
  assert.deepEqual(resample(['c3', '~', '~', 'e3'], 4), ['c3', '~', '~', 'e3']);
  assert.equal(resample(['c3', '~', '~', '~'], 8).length, 8);
  assert.equal(resample(['c3', 'd3', 'e3'], 16).length, 16);
  const down = resample(['c3', '~', 'd3', '~', 'e3', '~'], 3);
  assert.equal(down.length, 3);
  assert.equal(down[0], 'c3');
});

test('auto grid preserves each bar length; a number re-grids explicitly', () => {
  const bars = [
    ['c3', '~', 'd3', '~', 'e3', '~', 'f3', '~', 'g3', '~', 'a3', '~', 'b3', '~'],
    ['c3', '~', 'd3', '~', 'e3', '~', 'f3', '~', 'g3', '~', 'a3', '~', 'b3', '~', 'c4'],
  ];
  assert.equal(barStepsFor(bars[0], 'auto'), 14);
  assert.equal(barStepsFor(bars[1], 'auto'), 15);
  assert.equal(barStepsFor(bars[0], 16), 16);
  assert.deepEqual(resampleForGrid(bars[0], 'auto'), bars[0]);
  assert.equal(resampleForGrid(bars[0], 16).length, 16);
  assert.equal(resampleForGrid(bars[1], 8).length, 8);
  assert.equal(barStepsFor(null, 'auto'), 1);
  assert.deepEqual(resampleForGrid(null, 'auto'), ['~']);
});

test('duration weights expand to sustains and serialize back', () => {
  assert.deepEqual(barTokens('[c3@2 ~@1 d3@1]'), ['c3', '-', '~', 'd3']);
  assert.deepEqual(barTokens('[c3@3 ~@2]'), ['c3', '-', '-', '~', '~']);
  assert.equal(barTokens('[c3@0.5]'), null);
  assert.equal(serializeTokens(['c3', '-', '~', 'd3']), 'c3@2 ~ d3');
  assert.equal(serializeTokens(['~', '~', 'c3', '-', '-', '~']), '~@2 c3@3 ~');
  assert.equal(serializeTokens(['c3', '-', '-', '-']), 'c3@4');
});

test('resampling does not turn sustains into notes', () => {
  const down = resample(['c3', '-', '~', 'd3', '-', '~'], 3);
  assert.deepEqual(down, ['c3', 'd3', '~']);
  const up = resample(['c3', '-', '~', 'd3'], 8);
  assert.equal(up.filter((t) => t === '-').length, 0);
  assert.equal(up.length, 8);
});




test('scanner finds overlay phrase constants (rigOverlayPhrase)', () => {
  const src = `const RP1 = rigOverlayPhrase(['c3 ~ c3 ~ eb3 ~ c3 ~', 'g3 ~ ~ ~'])`;
  const list = scanPhrases(src);
  assert.equal(list.length, 1);
  assert.equal(list[0].name, 'RP1');
  assert.equal(list[0].kind, 'phrase');
  assert.equal(list[0].bars.length, 2);
  assert.equal(list[0].unsupported, false);
});
