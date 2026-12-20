// Unit tests for the Thai Drummer planner (web/thai-drummer.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import { planGongan, THAI_DRUMMER_PARAMS } from '../web/thai-drummer.js'

const base = (over = {}) => ({
  ...Object.fromEntries(THAI_DRUMMER_PARAMS.map((p) => [p.key, p.def])),
  ...over,
})

const hitsOf = (plan, id) => plan.steps.flatMap((st) => st.hits.filter((h) => h.id === id))

test('one nathap is 32 steps and opens on the big drum', () => {
  for (let chan = 0; chan < 3; chan++) {
    const plan = planGongan(base({ chan }), 0)
    assert.equal(plan.steps.length, 32)
    assert.ok(plan.steps[0].hits.some((h) => h.id === 'klong'))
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

test('the three chan forms use different taphon patterns', () => {
  const line = (chan) => hitsOf(planGongan(base({ chan, chaos: 0 }), 0), 'taphon').map((h) => h.stroke).join('')
  assert.notEqual(line(0), line(1))
  assert.notEqual(line(1), line(2))
})

test('ching keeps the beat and chap alternates with it', () => {
  const plan = planGongan(base(), 0)
  const ching = hitsOf(plan, 'ching')
  assert.ok(ching.length > 0)
  for (const st of plan.steps) {
    if (st.hits.some((h) => h.id === 'ching')) assert.equal(st.step % 2, 0, `ching on step ${st.step}`)
  }
  const strokes = new Set(ching.map((h) => h.stroke))
  assert.ok(strokes.has('c') && strokes.has('C'))
})

test('ranat ek doubles its line in octaves', () => {
  const plan = planGongan(base({ dens: 1, human: 0, drift: 0 }), 0)
  const byStep = new Map()
  for (const st of plan.steps) {
    const hits = st.hits.filter((h) => h.id === 'ranat_ek')
    if (hits.length) byStep.set(st.step, hits)
  }
  assert.ok(byStep.size > 0)
  for (const hits of byStep.values()) {
    const notes = hits.map((h) => h.note).sort((a, b) => a - b)
    assert.equal(notes.length, 2)
    assert.ok(Math.abs(notes[1] - notes[0] - 12) < 1e-9, 'octave pair')
  }
})

test('humanize varies repeated strokes; zero humanize is exact', () => {
  const spread = (P) => {
    const set = new Set()
    for (const h of hitsOf(planGongan(P, 0), 'taphon')) set.add(h.note.toFixed(3))
    return set.size
  }
  assert.equal(spread(base({ human: 0, drift: 0 })), 1)
  assert.ok(spread(base({ human: 2 })) > 1)
})

test('cadence accents the last beat and stops the cycle', () => {
  const plan = planGongan(base({ cadence: 1 }), 7)
  assert.equal(plan.steps[31].hits.length, 0)
  assert.ok(plan.steps[30].hits.some((h) => h.id === 'chap'))
})

test('all chan forms plan a full cycle with every family', () => {
  for (let chan = 0; chan < 3; chan++) {
    const plan = planGongan(base({ chan }), 0)
    for (const id of ['taphon', 'ching', 'khong_yai', 'ranat_ek']) {
      assert.ok(hitsOf(plan, id).length > 0, `chan ${chan} has ${id}`)
    }
  }
})
