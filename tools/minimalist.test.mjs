import test from 'node:test'
import assert from 'node:assert/strict'
import { planStep, voicing, layers, MINIMALIST_PARAMS } from '../web/minimalist.js'

const P = Object.fromEntries(MINIMALIST_PARAMS.map((q) => [q.key, q.def]))

test('plan is deterministic and stays inside its step', () => {
  for (let n = 0; n < 2000; n++) {
    const a = planStep(P, n)
    assert.deepEqual(a, planStep(P, n))
    for (const e of a) assert.ok(e.t >= n && e.t < n + 1 && Number.isFinite(e.midi + e.vel + e.off))
  }
})

test('voicing gives six ascending tones from the root', () => {
  const v = voicing(2, [2, 5, 9])
  assert.equal(v.length, 6)
  assert.equal(v[0] % 12, 2)
  assert.deepEqual(v, [...v].sort((a, b) => a - b))
})

test('crossfader ends play a single layer', () => {
  const e = planStep(P, 0).find((x) => x.voice === 0)
  assert.equal(layers(e, { ...P, mix: 0 }, 0.14).length, 1)
  assert.equal(layers(e, { ...P, mix: 1 }, 0.14).length, 1)
  assert.equal(layers(e, { ...P, mix: 0.5 }, 0.14).length, 2)
})
