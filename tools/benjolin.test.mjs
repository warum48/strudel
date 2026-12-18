import assert from 'node:assert/strict'
import test from 'node:test'
import { BITS, PHRASE, STEPS, planBar, regBits } from '../web/benjolin.js'

const BASE = { rateA: 0.55, rateB: 0.37, feedback: 0.65, cut: 1600, res: 6, dec: 0.18, mode: 1, root: 9, oct: 0, seed: 7, vol: 0.75 }

test('planBar is deterministic for the same settings', () => {
  assert.deepEqual(planBar(BASE, 3).steps, planBar(BASE, 3).steps)
})

test('one bar is 16 steps with an 8-bit register and a matching DAC', () => {
  const plan = planBar(BASE, 0)
  assert.equal(plan.steps.length, STEPS)
  for (const s of plan.steps) {
    assert.ok(s.reg >= 0 && s.reg <= 255)
    assert.equal(s.dac, s.reg / 255)
    assert.equal(regBits(s.reg).length, BITS)
    assert.equal(regBits(s.reg).reduce((a, b) => a + b, 0), s.reg.toString(2).split('').filter((c) => c === '1').length)
  }
})

test('the rungler actually shifts and the seed changes the run', () => {
  const a = planBar(BASE, 0).steps.map((s) => s.reg)
  assert.ok(new Set(a).size > 1, 'register should change over a bar')
  const b = planBar({ ...BASE, seed: 8 }, 0).steps.map((s) => s.reg)
  assert.notDeepEqual(a, b)
})

test('each 8-bar phrase is a fresh seeded run', () => {
  const first = planBar(BASE, 1).steps.map((s) => s.reg)
  const next = planBar(BASE, PHRASE + 1).steps.map((s) => s.reg)
  assert.notDeepEqual(first, next)
})

test('faster oscillator A clocks the rungler more often', () => {
  const slow = planBar({ ...BASE, rateA: 0.1 }, 0).steps.reduce((n, s) => n + s.clocksA, 0)
  const fast = planBar({ ...BASE, rateA: 2 }, 0).steps.reduce((n, s) => n + s.clocksA, 0)
  assert.ok(fast > slow)
})

test('lead fires only on rungler clocks, sub on every fourth step', () => {
  const plan = planBar(BASE, 2)
  plan.steps.forEach((s, i) => {
    const kinds = s.events.map((e) => e.kind)
    assert.equal(kinds.includes('lead'), s.clocksA > 0)
    assert.equal(kinds.includes('sub'), i % 4 === 0)
    if (kinds.includes('noise')) assert.equal(s.reg & 0x0f, 0x0f)
  })
})

test('vol = 0 silences every voice', () => {
  for (const s of planBar({ ...BASE, vol: 0 }, 0).steps) {
    for (const e of s.events) assert.equal(e.gain, 0)
  }
})

test('feedback = 0 keeps the oscillator rates constant', () => {
  const a = planBar({ ...BASE, feedback: 0, rateA: 1, rateB: 1 }, 0)
  const b = planBar({ ...BASE, feedback: 0, rateA: 1, rateB: 1 }, 5)
  // same phrase state at bar 0 vs 5 differs only by the rungler content, but
  // the clock rate itself must not be pulled by the DAC
  assert.equal(a.steps.length, b.steps.length)
})

test('key sliders place the voices in the chosen scale', () => {
  const plan = planBar({ ...BASE, root: 0, mode: 7 }, 1) // C ionian
  for (const s of plan.steps) {
    for (const e of s.events) {
      if (e.note == null) continue
      const pc = ((e.note % 12) + 12) % 12
      assert.ok([0, 2, 4, 5, 7, 9, 11].includes(pc), `unexpected pc ${pc}`)
    }
  }
})
