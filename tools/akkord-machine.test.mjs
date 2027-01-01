import test from 'node:test'
import assert from 'node:assert/strict'
import { AKKORD_ROWS, AKKORD_PARAMS, generate, motion } from '../web/akkord-machine.js'

test('pattern rows are 32 steps with valid tokens', () => {
  for (const row of AKKORD_ROWS) {
    assert.equal(row.length, 32, row)
    for (const ch of row) assert.match(ch, /[.1-7a-l]/, row)
  }
})

test('every param has a label, a tip and the follow knob defaults to Track', () => {
  for (const p of AKKORD_PARAMS) {
    assert.ok(p.label, `${p.key} has no label`)
    assert.ok(p.desc, `${p.key} has no tip`)
  }
  const follow = AKKORD_PARAMS.find((p) => p.key === 'follow')
  assert.equal(follow.def, 1)
  assert.deepEqual(follow.options, ['Local', 'Track'])
})

test('generate is deterministic and bounded by density/variety', () => {
  const o = { steps: 32, seed: 7, evolve: 16, sync: 0.6, density: 0.45, variety: 3, color: 0.3, mutate: 0.25, breaks: 0.15 }
  for (let step = 0; step < 128; step++) {
    const a = generate(o, step)
    assert.deepEqual(a, generate(o, step), `step ${step}`)
    if (a) {
      assert.ok(a.deg >= 0 && a.deg <= 6, `deg ${a.deg}`)
      if (a.color != null) assert.ok([2, 3, 5].includes(a.color))
    }
  }
})

test('motion keeps cutoff near the knob and ladder inside its range', () => {
  const o = { seed: 3, drift: 0.4, lfo_on: 1, lfo: 0.3, lfo_bars: 8, cutoff: 500, ladder: 0.5 }
  for (let step = 0; step < 512; step++) {
    const m = motion(o, step)
    assert.ok(m.cutoff > 60 && m.cutoff < 6000, `cutoff ${m.cutoff}`)
    assert.ok(m.ladder >= 0 && m.ladder <= 0.95, `ladder ${m.ladder}`)
  }
})
