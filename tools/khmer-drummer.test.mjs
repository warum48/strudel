// Unit tests for the Khmer Drummer planner (web/khmer-drummer.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import { planGongan, KHMER_DRUMMER_PARAMS } from '../web/khmer-drummer.js'

const base = (over = {}) => ({
  ...Object.fromEntries(KHMER_DRUMMER_PARAMS.map((p) => [p.key, p.def])),
  ...over,
})

const hitsOf = (plan, id) => plan.steps.flatMap((st) => st.hits.filter((h) => h.id === id))

test('one gongan is 32 steps and opens on the cycle marker', () => {
  const plan = planGongan(base(), 0)
  assert.equal(plan.steps.length, 32)
  assert.ok(plan.steps[0].hits.some((h) => h.id === 'kong_thom'))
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

test('sampho accents keep open strokes above closed ones under humanize', () => {
  const plan = planGongan(base({ dens: 1, human: 2, drift: 2 }), 1)
  const s = hitsOf(plan, 'sampho')
  const open = s.filter((h) => h.part === 'open').map((h) => h.vel)
  const closed = s.filter((h) => h.part === 'closed').map((h) => h.vel)
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length
  assert.ok(open.length && closed.length)
  assert.ok(mean(open) > mean(closed), 'open sampho strokes stay strongest')
})

test('humanize varies repeated strokes; zero humanize is exact', () => {
  const spread = (P) => {
    const byDeg = new Map()
    for (const h of hitsOf(planGongan(P, 0), 'roneat_ek')) {
      if (!byDeg.has(h.deg)) byDeg.set(h.deg, new Set())
      byDeg.get(h.deg).add((((h.note % 12) + 12) % 12).toFixed(3))
    }
    return [...byDeg.values()].filter((s) => s.size > 1).length
  }
  assert.equal(spread(base({ human: 0, drift: 0 })), 0)
  assert.ok(spread(base({ human: 2 })) > 0)
})

test('chhing stays on the even grid (it is the clock)', () => {
  const plan = planGongan(base(), 5)
  for (const st of plan.steps) {
    for (const h of st.hits.filter((x) => x.id === 'chhing')) {
      assert.equal(st.step % 2, 0, `chhing on step ${st.step}`)
    }
  }
})

test('roneat ek doubles its line in octaves', () => {
  const plan = planGongan(base({ dens: 1, human: 0, drift: 0 }), 0)
  const byStep = new Map()
  for (const st of plan.steps) {
    for (const h of st.hits.filter((x) => x.id === 'roneat_ek')) {
      if (!byStep.has(st.step)) byStep.set(st.step, [])
      byStep.get(st.step).push(h)
    }
  }
  let pairs = 0
  for (const hits of byStep.values()) {
    const notes = hits.map((h) => h.note).sort((a, b) => a - b)
    for (let i = 0; i + 1 < notes.length; i += 2) {
      assert.ok(Math.abs(notes[i + 1] - notes[i] - 12) < 1e-9, 'octave pair')
      pairs++
    }
  }
  assert.ok(pairs > 0)
})

test('boxing and percussion modes drop the xylophones', () => {
  for (const mode of [2, 3]) {
    const plan = planGongan(base({ mode }), 0)
    assert.equal(hitsOf(plan, 'roneat_ek').length, 0)
    assert.equal(hitsOf(plan, 'roneat_thung').length, 0)
  }
  const full = planGongan(base({ mode: 1 }), 0)
  assert.ok(hitsOf(full, 'roneat_ek').length > 0)
  assert.ok(hitsOf(full, 'roneat_thung').length > 0)
})

test('cadence accents the last beat and stops the cycle', () => {
  const plan = planGongan(base({ cadence: 1 }), 7)
  assert.equal(plan.steps[31].hits.length, 0)
  assert.ok(plan.steps[30].hits.some((h) => h.id === 'chap'))
  assert.ok(plan.steps[30].hits.some((h) => h.id === 'skor_lo'))
})

test('pace doubles and halves the sampho line and the chhing clock', () => {
  const count = (pace, id) => hitsOf(planGongan(base({ dens: 1, pace }), 0), id).length
  assert.ok(count(2, 'sampho') > count(1, 'sampho'), 'Double adds sampho strokes')
  assert.ok(count(0, 'sampho') < count(1, 'sampho'), 'Half stretches the choan')
  assert.ok(count(2, 'chhing') > count(1, 'chhing'), 'Double speeds the chhing up')
  assert.ok(count(0, 'chhing') < count(1, 'chhing'), 'Half slows the chhing down')
})

test('all modes and choan patterns plan a full cycle', () => {
  for (let mode = 0; mode < 4; mode++) {
    for (let choan = 0; choan < 3; choan++) {
      const plan = planGongan(base({ mode, choan }), 0)
      assert.equal(plan.steps.length, 32)
      assert.ok(plan.steps.some((st) => st.hits.length > 0))
    }
  }
})
