import assert from 'node:assert/strict'
import test from 'node:test'
import { PHRASE, STEPS, planBar } from '../web/marbles.js'

const BASE = { rate: 0.5, bias: 0.5, gateLen: 0.25, xSpread: 7, xBias: 0.5, xSteps: 0.7, yRel: 0.5, dejaVu: 0.3, mode: 1, root: 9, oct: 0, seed: 7, vol: 0.7 }

test('planBar is deterministic for the same settings', () => {
  assert.deepEqual(planBar(BASE, 3).steps, planBar(BASE, 3).steps)
})

test('one bar is 16 steps with X and Y in -1..1', () => {
  const plan = planBar(BASE, 0)
  assert.equal(plan.steps.length, STEPS)
  for (const s of plan.steps) {
    assert.ok(s.x >= -1 && s.x <= 1)
    assert.ok(s.y >= -1 && s.y <= 1)
    assert.ok(s.u >= 0 && s.u <= 1)
  }
})

test('deja vu repeats history only when enabled', () => {
  const off = planBar({ ...BASE, dejaVu: 0 }, 0)
  assert.deepEqual(off.steps.map((s) => s.repeat), new Array(STEPS).fill(0))
  const on = planBar({ ...BASE, dejaVu: 1 }, 2)
  assert.ok(on.steps.some((s) => s.repeat > 0))
})

test('bias opens the gate probability', () => {
  const gates = (bias) => planBar({ ...BASE, bias }, 0).steps.filter((s) => s.gate).length
  assert.ok(gates(1) >= gates(0.1))
})

test('rate sets the clock division', () => {
  const slow = planBar({ ...BASE, rate: 0 }, 0)
  const fast = planBar({ ...BASE, rate: 1 }, 0)
  assert.equal(slow.divisor, 4)
  assert.equal(fast.divisor, 1)
  for (const s of slow.steps) assert.ok(s.gate ? s.abs % 4 === 0 || s.step === 0 : true)
})

test('yRel = 1 makes Y follow X exactly, yRel = 0 frees it', () => {
  const tied = planBar({ ...BASE, yRel: 1 }, 1)
  for (const s of tied.steps) assert.equal(s.y, s.x)
  const free = planBar({ ...BASE, yRel: 0 }, 1)
  assert.ok(free.steps.some((s) => Math.abs(s.y - s.x) > 1e-9))
})

test('xSteps quantizes the X range', () => {
  const coarse = new Set(planBar({ ...BASE, xSteps: 0 }, 0).steps.map((s) => s.degree))
  const fine = new Set(planBar({ ...BASE, xSteps: 1 }, 0).steps.map((s) => s.degree))
  assert.ok(coarse.size <= 2)
  assert.ok(fine.size > coarse.size)
})

test('vol = 0 silences every voice', () => {
  for (const s of planBar({ ...BASE, vol: 0 }, 0).steps) {
    for (const e of s.events) assert.equal(e.gain, 0)
  }
})

test('pitches follow the selected scale', () => {
  const plan = planBar({ ...BASE, mode: 7, root: 0 }, 2) // C ionian
  for (const s of plan.steps) {
    for (const note of [s.midi, s.yMidi]) {
      const pc = ((note % 12) + 12) % 12
      assert.ok([0, 2, 4, 5, 7, 9, 11].includes(pc), `unexpected pc ${pc}`)
    }
  }
})

test('the phrase restarts every 8 bars', () => {
  const a = planBar(BASE, 1).steps.map((s) => s.x)
  const b = planBar(BASE, PHRASE + 1).steps.map((s) => s.x)
  assert.notDeepEqual(a, b) // the phrase number is folded into the seed
})
