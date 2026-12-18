import assert from 'node:assert/strict'
import test from 'node:test'
import { warpsSample, warpsWave } from '../web/warps-viz.js'

test('warfpsWave shapes', () => {
  assert.ok(Math.abs(warpsWave(0, 0.25) - 1) < 1e-9)
  assert.equal(warpsWave(1, 0), -1)
  assert.equal(warpsWave(1, 0.5), 1)
  assert.equal(warpsWave(2, 0), -1)
  assert.equal(warpsWave(2, 0.5), 0)
  assert.equal(warpsWave(3, 0.25), 1)
  assert.equal(warpsWave(3, 0.75), -1)
})

test('crossfade runs from carrier to modulator', () => {
  assert.equal(warpsSample(0, 0, 0.3, -0.6), 0.3)
  assert.ok(Math.abs(warpsSample(0, 1, 0.3, -0.6) - -0.6) < 1e-9)
})

test('every algorithm stays bounded and finite', () => {
  for (let algo = 0; algo <= 5; algo++) {
    for (let t = 0; t <= 1; t += 0.25) {
      for (let c = -1; c <= 1; c += 0.5) {
        for (let md = -1; md <= 1; md += 0.5) {
          const y = warpsSample(algo, t, c, md)
          assert.ok(Number.isFinite(y), `algo ${algo} not finite`)
          assert.ok(Math.abs(y) <= 1.0001, `algo ${algo} out of range: ${y}`)
        }
      }
    }
  }
})

test('the wavefolder is bounded and timbre changes it', () => {
  const a = warpsSample(1, 0.1, 0.7, 0.3)
  const b = warpsSample(1, 0.9, 0.7, 0.3)
  assert.notEqual(a, b)
  assert.ok(Math.abs(a) <= 1 && Math.abs(b) <= 1)
})

test('xor at timbre 0 is the blended sum', () => {
  const c = 0.4
  const m = -0.25
  assert.ok(Math.abs(warpsSample(4, 0, c, m) - (c + m) * 0.7) < 1e-6)
})

test('the same input replays the same output', () => {
  for (let algo = 0; algo <= 5; algo++) {
    assert.equal(warpsSample(algo, 0.37, 0.21, -0.42), warpsSample(algo, 0.37, 0.21, -0.42))
  }
})
