import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {
  analyzeTrackSource,
  canonicalMode,
  detectKey,
  parseKeyFromComments,
  parseKeyText,
  pcOf,
} from '../web/key-detect.js';

test('pcOf reads note names and accidentals', () => {
  assert.equal(pcOf('c'), 0);
  assert.equal(pcOf('C#'), 1);
  assert.equal(pcOf('Db'), 1);
  assert.equal(pcOf('a'), 9);
  assert.equal(pcOf('B'), 11);
  assert.equal(pcOf('H'), null);
});

test('parseKeyText handles extended modes and aliases', () => {
  assert.deepEqual(parseKeyText('A minor pentatonic'), { root: 9, mode: 'pentatonic' });
  assert.deepEqual(parseKeyText('F# dorian'), { root: 6, mode: 'dorian' });
  assert.deepEqual(parseKeyText('KEY: Bb major'), { root: 10, mode: 'ionian' });
  assert.deepEqual(parseKeyText('A harmonic minor'), { root: 9, mode: 'harmonic' });
  assert.equal(canonicalMode('minor'), 'aeolian');
  assert.equal(canonicalMode('major pentatonic'), 'major-pentatonic');
});

test('parseKeyFromComments reads the first key mention in comments only', () => {
  const src = "// AMBIENT — wide pad (A minor pentatonic)\nconst pat = note(m('c4 d4 e4'));\n";
  assert.deepEqual(parseKeyFromComments(src), { root: 9, mode: 'pentatonic' });
  // note names in code strings are not comments
  const noComment = "const pat = note(m('A minor'));\n";
  assert.equal(parseKeyFromComments(noComment), null);
  assert.deepEqual(parseKeyFromComments("// KEY: A minor\n"), { root: 9, mode: 'aeolian' });
});

test('analyzeTrackSource estimates a key from note strings', () => {
  const src = "const pat = note(m('c4 e4 g4 c5 d4 f4 a4 b4 c5'));\n";
  const key = analyzeTrackSource(src);
  assert.equal(key.root, 0);
  assert.ok(['ionian', 'lydian', 'mixolydian'].includes(key.mode));
  assert.equal(analyzeTrackSource("const x = m('c4 e4');"), null);
});

test('detectKey prefers comments and detects pad-wall-03 as A minor pentatonic', () => {
  const src = fs.readFileSync(new URL('../tracks/ambient/pad-wall-03.js', import.meta.url), 'utf8');
  assert.deepEqual(detectKey(src), { root: 9, mode: 'pentatonic' });
  assert.equal(detectKey(''), null);
});
