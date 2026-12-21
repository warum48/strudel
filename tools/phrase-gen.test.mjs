// Unit tests for the phrase generators (web/phrase-gen.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import { generateBar, euclidMask, GEN_KINDS } from '../web/phrase-gen.js'
import { noteMidi } from '../web/phrase-parse.js'

const valid = (bar) => bar.every((t) => t === '~' || noteMidi(t) !== null)

test('euclidean mask is the classic tresillo and keeps the hit count', () => {
  assert.deepEqual(euclidMask(8, 3), [true, false, false, true, false, false, true, false])
  for (const [n, k] of [[16, 5], [12, 7], [7, 7], [32, 9]]) {
    assert.equal(euclidMask(n, k).filter(Boolean).length, k, `${k}/${n}`)
  }
})

test('rotation shifts the euclidean pattern', () => {
  const a = euclidMask(8, 3, 0)
  const b = euclidMask(8, 3, 1)
  assert.deepEqual(b, [...a.slice(-1), ...a.slice(0, -1)])
})

test('every generator returns a valid bar of the requested length', () => {
  for (const kind of GEN_KINDS) {
    const bar = generateBar(kind, { steps: 16, hits: 5, seed: 3 })
    assert.equal(bar.length, 16, kind)
    assert.ok(valid(bar), `${kind} tokens are notes or rests`)
    assert.ok(bar.some((t) => t !== '~'), `${kind} has notes`)
  }
})

test('generators are deterministic and seed-sensitive', () => {
  assert.deepEqual(generateBar('walk', { steps: 16, hits: 5, seed: 3 }), generateBar('walk', { steps: 16, hits: 5, seed: 3 }))
  assert.notDeepEqual(generateBar('walk', { steps: 16, hits: 5, seed: 3 }), generateBar('walk', { steps: 16, hits: 5, seed: 4 }))
})

test('zero hits is silence and steps=1 still works', () => {
  for (const kind of GEN_KINDS) {
    assert.deepEqual(generateBar(kind, { steps: 8, hits: 0, seed: 1 }), new Array(8).fill('~'), kind)
    assert.equal(generateBar(kind, { steps: 1, hits: 1, seed: 1 }).length, 1, kind)
  }
})
