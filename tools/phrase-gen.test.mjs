// Unit tests for the phrase generators (web/gen/note-gen.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import { generateBar, rhythmMask, GEN_KINDS } from '../web/gen/note-gen.js'
import { noteMidi } from '../web/phrase-parse.js'

const valid = (bar) => bar.every((t) => t === '~' || noteMidi(t) !== null)

test('GEN_KINDS has no euclid and defaults to walk', () => {
  assert.deepEqual(GEN_KINDS, ['walk', 'acid', 'chaos'])
  assert.deepEqual(generateBar('anything', { steps: 8, hits: 3, seed: 1 }), generateBar('walk', { steps: 8, hits: 3, seed: 1 }))
})

test('rhythmMask keeps the exact hit count and favours downbeats', () => {
  for (const [n, k] of [[16, 5], [12, 7], [7, 7], [32, 9], [8, 0]]) {
    assert.equal(rhythmMask(n, k).filter(Boolean).length, k, `${k}/${n}`)
  }
  // With a single hit on a 4/4 bar, the downbeat wins regardless of seed.
  for (const seed of [0, 1, 7, 42, 999]) {
    assert.equal(rhythmMask(16, 1, seed)[0], true, `seed ${seed}`)
  }
  // Downbeats ( beats ) outrank sixteenths at the same seed.
  const mask = rhythmMask(16, 4, 7)
  assert.equal(mask[0], true)
})

test('rhythmMask is deterministic and seed-sensitive', () => {
  assert.deepEqual(rhythmMask(16, 5, 3), rhythmMask(16, 5, 3))
  assert.notDeepEqual(rhythmMask(16, 5, 3), rhythmMask(16, 5, 4))
})

test('every generator returns a valid bar of the requested length', () => {
  for (const kind of GEN_KINDS) {
    const bar = generateBar(kind, { steps: 16, hits: 5, seed: 3 })
    assert.equal(bar.length, 16, kind)
    assert.ok(valid(bar), `${kind} tokens are notes or rests`)
    assert.ok(bar.some((t) => t !== '~'), `${kind} has notes`)
  }
})

test('walk and acid hit count equals hits; generators are deterministic and seed-sensitive', () => {
  for (const kind of ['walk', 'acid']) {
    const bar = generateBar(kind, { steps: 16, hits: 6, seed: 3 })
    assert.equal(bar.filter((t) => t !== '~').length, 6, kind)
    assert.deepEqual(generateBar(kind, { steps: 16, hits: 5, seed: 3 }), generateBar(kind, { steps: 16, hits: 5, seed: 3 }))
    assert.notDeepEqual(generateBar(kind, { steps: 16, hits: 5, seed: 3 }), generateBar(kind, { steps: 16, hits: 5, seed: 4 }))
  }
})

test('zero hits is silence and steps=1 still works', () => {
  for (const kind of GEN_KINDS) {
    assert.deepEqual(generateBar(kind, { steps: 8, hits: 0, seed: 1 }), new Array(8).fill('~'), kind)
    assert.equal(generateBar(kind, { steps: 1, hits: 1, seed: 1 }).length, 1, kind)
  }
})
