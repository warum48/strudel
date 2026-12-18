import assert from 'node:assert/strict'
import test from 'node:test'
import { MODELS, STEPS, planBar } from '../web/rings.js'

const BASE = { dens: 0.5, model: 0, struct: 0.35, bright: 0.6, damp: 0.4, pos: 0.3, span: 7, mode: 1, root: 9, oct: 0, seed: 7, vol: 0.7, cut: 4000, res: 2 }

test('planBar is deterministic for the same settings', () => {
  assert.deepEqual(planBar(BASE, 3).steps, planBar(BASE, 3).steps)
})

test('one bar is 16 steps with a model and a key', () => {
  const plan = planBar(BASE, 0)
  assert.equal(plan.steps.length, STEPS)
  assert.equal(plan.modelName, 'Modal')
  assert.equal(plan.rootName, 'a')
  assert.ok(plan.modeShort)
})

test('dens = 0 is silent; dens = 1 plucks on every step', () => {
  const off = planBar({ ...BASE, dens: 0 }, 0)
  assert.equal(off.steps.filter((s) => s.on).length, 0)
  const on = planBar({ ...BASE, dens: 1 }, 0)
  assert.equal(on.steps.filter((s) => s.on).length, STEPS)
})

test('a pluck stacks the model partials, ordered and decaying', () => {
  const plan = planBar({ ...BASE, dens: 1 }, 1)
  const st = plan.steps.find((s) => s.on)
  assert.equal(st.partials.length, MODELS[0].ratios.length)
  for (let k = 0; k < st.partials.length; k++) {
    const pt = st.partials[k]
    assert.ok(pt.amp > 0)
    assert.ok(pt.decay > 0)
    assert.equal(pt.note, st.midi + pt.semis)
    if (k) {
      assert.ok(pt.ratio > st.partials[k - 1].ratio)
      assert.ok(pt.decay < st.partials[k - 1].decay)
    }
  }
})

test('structure stretches the partial ratios', () => {
  const plain = planBar({ ...BASE, dens: 1, struct: 0 }, 0).steps.find((s) => s.on)
  const bent = planBar({ ...BASE, dens: 1, struct: 1 }, 0).steps.find((s) => s.on)
  assert.ok(bent.partials[2].ratio > plain.partials[2].ratio)
})

test('brightness favors high partials', () => {
  const dark = planBar({ ...BASE, dens: 1, bright: 0.2 }, 0).steps.find((s) => s.on)
  const light = planBar({ ...BASE, dens: 1, bright: 0.9 }, 0).steps.find((s) => s.on)
  assert.ok(light.partials[3].amp / light.partials[0].amp > dark.partials[3].amp / dark.partials[0].amp)
})

test('vol = 0 silences plucks and the exciter', () => {
  for (const s of planBar({ ...BASE, vol: 0 }, 0).steps) {
    assert.equal(s.noise, 0)
    for (const pt of s.partials) assert.equal(pt.amp, 0)
  }
})

test('the fundamental follows the selected scale', () => {
  const plan = planBar({ ...BASE, dens: 1, mode: 7, root: 0 }, 2) // C ionian
  for (const s of plan.steps) {
    const pc = ((s.midi % 12) + 12) % 12
    assert.ok([0, 2, 4, 5, 7, 9, 11].includes(pc), `unexpected pc ${pc}`)
  }
})
