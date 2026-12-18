import assert from 'node:assert/strict'
import test from 'node:test'
import { planGlitch } from '../web/glitch-viz.js'

const BASE = { amount: 0.6, chaos: 0.5, bpm: 120, repeat: 0.5, reverse: 0.4, grain: 0.45, stutter: 0.35, tape: 0.3, crush: 0.3, kick: 0.2, snare: 0.2 }

test('planGlitch is deterministic for the same settings', () => {
  assert.deepEqual(planGlitch(BASE, 3), planGlitch(BASE, 3))
})

test('one bar is 32 ticks per lane', () => {
  const plan = planGlitch(BASE, 0)
  assert.equal(plan.rows.length, 6)
  for (const row of plan.rows) assert.equal(row.length, 32)
  assert.equal(plan.kicks.length, 32)
  assert.equal(plan.snares.length, 32)
})

test('amount = 0 leaves the glitch lanes idle', () => {
  const plan = planGlitch({ ...BASE, amount: 0 }, 0)
  assert.ok(plan.rows.every((row) => row.every((x) => x === 0)))
})

test('raising amount adds glitch activity', () => {
  const count = (p) => p.rows.reduce((n, row) => n + row.reduce((a, b) => a + b, 0), 0)
  assert.ok(count(planGlitch({ ...BASE, amount: 1 }, 0)) > count(planGlitch({ ...BASE, amount: 0.1 }, 0)))
})

test('each lane follows its own parameter', () => {
  const onlyRepeat = planGlitch({ ...BASE, amount: 1, repeat: 1, reverse: 0, grain: 0, stutter: 0, tape: 0, crush: 0 }, 1)
  assert.ok(onlyRepeat.rows[0].some((x) => x === 1))
  assert.ok(onlyRepeat.rows.slice(1).every((row) => row.every((x) => x === 0)))
})

test('kick and snare marks follow their densities', () => {
  const none = planGlitch({ ...BASE, kick: 0, snare: 0 }, 0)
  assert.equal(none.kicks.reduce((a, b) => a + b, 0), 0)
  assert.equal(none.snares.reduce((a, b) => a + b, 0), 0)
  const some = planGlitch({ ...BASE, kick: 1, snare: 1 }, 0)
  assert.ok(some.kicks.some((x) => x === 1))
  assert.ok(some.snares.some((x) => x === 1))
})

test('a different bar gives a different display', () => {
  const shape = (p) => p.rows.map((r) => r.join('')).join('|')
  assert.notEqual(shape(planGlitch(BASE, 0)), shape(planGlitch(BASE, 1)))
})
