// Unit tests for the Korean Drummer planner (web/korean-drummer.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import { planGongan, KOREAN_DRUMMER_PARAMS } from '../web/korean-drummer.js'

const base = (over = {}) => ({
  ...Object.fromEntries(KOREAN_DRUMMER_PARAMS.map((p) => [p.key, p.def])),
  ...over,
})

const hitsOf = (plan, id) => plan.steps.flatMap((st) => st.hits.filter((h) => h.id === id))

test('one jangdan is 32 steps and opens on the jing', () => {
  for (let j = 0; j < 4; j++) {
    const plan = planGongan(base({ jangdan: j }), 0)
    assert.equal(plan.steps.length, 32)
    assert.ok(plan.steps[0].hits.some((h) => h.id === 'jing'), `jangdan ${j} opens on the jing`)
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

test('12/8 jangdan use fractional step positions', () => {
  const plan = planGongan(base({ jangdan: 1, drift: 0, lilt: 0 }), 0)
  const offGrid = plan.steps.flatMap((st) => st.hits).filter((h) => h.offset > 1e-9)
  assert.ok(offGrid.length > 0, 'sub-beats at 8/3 steps need a late offset')
  for (const h of offGrid) assert.ok(h.offset < 1, 'offset stays inside the step')
})

test('kkwaenggwari accents keep strong strokes above light ones', () => {
  const plan = planGongan(base({ human: 2, drift: 2 }), 0)
  const k = hitsOf(plan, 'kkw')
  const strong = k.filter((h) => h.stroke === 'K').map((h) => h.vel)
  const light = k.filter((h) => h.stroke === 'g').map((h) => h.vel)
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length
  assert.ok(strong.length && light.length)
  assert.ok(mean(strong) > mean(light))
})

test('humanize varies repeated strokes; zero humanize is exact', () => {
  const spread = (P) => {
    const set = new Set()
    for (const h of hitsOf(planGongan(P, 0), 'janggu')) set.add(h.note.toFixed(3))
    return set.size
  }
  assert.equal(spread(base({ human: 0, drift: 0 })), 1)
  assert.ok(spread(base({ human: 2 })) > 1)
})

test('deong sounds both janggu heads', () => {
  const plan = planGongan(base({ jangdan: 1 }), 0)
  const deong = hitsOf(plan, 'janggu').filter((h) => h.stroke === 'D')
  assert.ok(deong.length > 0)
  for (const h of deong) assert.ok(h.events.length >= 2, 'deong stacks bass + stick')
})

test('cadence accents the last sub-beat and stops the cycle', () => {
  const plan = planGongan(base({ cadence: 1 }), 7)
  assert.equal(plan.steps[31].hits.length, 0)
  assert.ok(hitsOf(plan, 'jing').some((h) => h.vel > 1.1))
})

test('all jangdan plan a full cycle with every voice family present', () => {
  for (let j = 0; j < 4; j++) {
    const plan = planGongan(base({ jangdan: j }), 0)
    assert.ok(plan.steps.some((st) => st.hits.length > 0))
    for (const id of ['kkw', 'janggu', 'buk']) {
      assert.ok(hitsOf(plan, id).length > 0, `jangdan ${j} has ${id}`)
    }
  }
})
