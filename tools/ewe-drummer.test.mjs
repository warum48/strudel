// Unit tests for the Ewe Drummer planner (web/ewe-drummer.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import { planGongan, EWE_DRUMMER_PARAMS } from '../web/ewe-drummer.js'

const base = (over = {}) => ({
  ...Object.fromEntries(EWE_DRUMMER_PARAMS.map((p) => [p.key, p.def])),
  ...over,
})

const hitsOf = (plan, id) => plan.steps.flatMap((st) => st.hits.filter((h) => h.id === id))

test('one bell phrase is 32 steps and opens on the low bell', () => {
  for (let style = 0; style < 4; style++) {
    const plan = planGongan(base({ style }), 0)
    assert.equal(plan.steps.length, 32)
    assert.ok(plan.steps[0].hits.some((h) => h.id === 'gankogui' && h.stroke === 'L'))
  }
})

test('the plan is deterministic for the same settings', () => {
  const P = base()
  assert.deepEqual(planGongan(P, 3), planGongan(P, 3))
  assert.notDeepEqual(planGongan(P, 3), planGongan(P, 4))
})

test('every event is a finite, audible plain object', () => {
  const plan = planGongan(base(), 2)
  for (const st of plan.steps) {
    for (const h of st.hits) {
      assert.ok(Array.isArray(h.events) && h.events.length, `step ${st.step} ${h.id} has events`)
      assert.ok(Number.isFinite(h.offset) && h.offset >= 0, `${h.id} late-only offset`)
      for (const e of h.events) {
        assert.ok(Number.isFinite(e.gain) && e.gain >= 0, `${h.id} gain finite`)
        assert.ok(Number.isFinite(e.decay) && e.decay > 0, `${h.id} decay positive`)
        assert.ok(e.pan >= 0 && e.pan <= 1, `${h.id} pan in range`)
      }
    }
  }
})

test('12-pulse styles need fractional placement, 16-pulse styles do not', () => {
  const odd = (style) => planGongan(base({ style, drift: 0, lilt: 0 }), 0).steps
    .flatMap((st) => st.hits).filter((h) => h.offset > 1e-9).length
  assert.ok(odd(0) > 0, '12 pulses on 32 steps do not line up')
  assert.equal(odd(2), 0, '16 pulses are exactly two steps each')
})

test('accent hierarchy keeps open strokes above muted ones', () => {
  const plan = planGongan(base({ human: 2, drift: 2 }), 0)
  const s = hitsOf(plan, 'sogo')
  const open = s.filter((h) => h.stroke === 'd').map((h) => h.vel)
  const muted = s.filter((h) => h.stroke === 'K').map((h) => h.vel)
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length
  assert.ok(open.length && muted.length)
  assert.ok(mean(open) > mean(muted))
})

test('humanize varies repeated strokes; zero humanize is exact', () => {
  const spread = (P) => {
    const set = new Set()
    for (const h of hitsOf(planGongan(P, 0), 'atsimevu')) set.add(h.note.toFixed(3))
    return set.size
  }
  assert.equal(spread(base({ human: 0, drift: 0 })), 1)
  assert.ok(spread(base({ human: 2 })) > 1)
})

test('the atsimevu calls in the last beat of every fourth gongan', () => {
  const plain = planGongan(base(), 2)
  const call = planGongan(base(), 3)
  const lastBeat = (plan) => plan.steps.slice(24).flatMap((st) => st.hits.filter((h) => h.id === 'atsimevu')).length
  assert.ok(lastBeat(call) > lastBeat(plain))
})

test('cadence accents the last pulse and stops the cycle', () => {
  const plan = planGongan(base({ cadence: 1 }), 7)
  assert.equal(plan.steps[31].hits.length, 0)
  assert.ok(plan.steps.flatMap((st) => st.hits).some((h) => h.id === 'atsimevu' && h.vel > 1.1))
})

test('all four styles plan a full cycle with bell and drums', () => {
  for (let style = 0; style < 4; style++) {
    const plan = planGongan(base({ style }), 0)
    assert.ok(hitsOf(plan, 'gankogui').length > 0, `style ${style} bell`)
    assert.ok(plan.steps.some((st) => st.hits.some((h) => h.family === 'drum')), `style ${style} drums`)
  }
})
