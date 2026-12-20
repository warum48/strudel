// Unit tests for the Bali Drummer planner (web/bali-drummer.js).
// The planner is shared by the helper, the TONE visualizer and these tests, so
// the kotekan split rules and the colotomic cycle are checked once here.
import test from 'node:test'
import assert from 'node:assert/strict'
import { planGongan, BALI_DRUMMER_PARAMS } from '../web/bali-drummer.js'

const base = (over = {}) => ({
  ...Object.fromEntries(BALI_DRUMMER_PARAMS.map((p) => [p.key, p.def])),
  ...over,
})

const partsAt = (plan, stepNo, id = 'gangsa') => {
  const out = { polos: [], sangsih: [] }
  for (const h of plan.steps[stepNo].hits) {
    if (h.id !== id || !h.part) continue
    out[h.part].push(h.deg)
  }
  return out
}

test('one gongan is 32 steps and opens on the gong', () => {
  const plan = planGongan(base(), 0)
  assert.equal(plan.steps.length, 32)
  assert.ok(plan.steps[0].hits.some((h) => h.id === 'gong'))
  assert.ok(plan.steps[0].hits.some((h) => h.id === 'kempli'))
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
      assert.ok(Number.isFinite(h.offset), `${h.id} offset finite`)
      for (const e of h.events) {
        assert.ok(Number.isFinite(e.gain) && e.gain >= 0, `${h.id} gain finite`)
        assert.ok(Number.isFinite(e.decay) && e.decay > 0, `${h.id} decay positive`)
        assert.ok(e.pan >= 0 && e.pan <= 1, `${h.id} pan in range`)
      }
    }
  }
})

test('nyog cag alternates polos and sangsih, never both', () => {
  const plan = planGongan(base({ kotekan: 0 }), 1)
  for (const st of plan.steps) {
    const p = partsAt(plan, st.step)
    assert.ok(!(p.polos.length && p.sangsih.length), `step ${st.step} has one part only`)
  }
})

test('ubit telu shares the middle tone between the two parts', () => {
  const plan = planGongan(base({ kotekan: 1 }), 1)
  for (const st of plan.steps) {
    const p = partsAt(plan, st.step)
    if (!p.polos.length || !p.sangsih.length) continue
    const shared = p.polos.filter((d) => p.sangsih.includes(d))
    assert.ok(shared.length, `step ${st.step} shares the middle tone`)
  }
})

test('ubit empat strikes the outer tones together', () => {
  const plan = planGongan(base({ kotekan: 2 }), 0)
  const together = plan.steps.filter((st) => {
    const p = partsAt(plan, st.step)
    return p.polos.length && p.sangsih.length
  })
  assert.ok(together.length > 0)
  for (const st of together) {
    const p = partsAt(plan, st.step)
    assert.equal(Math.max(...p.sangsih) - Math.min(...p.polos), 3)
  }
})

test('ombak detunes polos up and sangsih down by the same amount', () => {
  const plan = planGongan(base({ kotekan: 1, ombak: 1, human: 0, drift: 0 }), 1)
  let checked = 0
  for (const st of plan.steps) {
    const hits = st.hits.filter((h) => h.id === 'gangsa' && h.part)
    const polos = hits.find((h) => h.part === 'polos')
    const sangsih = hits.find((h) => h.part === 'sangsih' && h.deg === polos?.deg)
    if (!polos || !sangsih) continue
    assert.ok(Math.abs(sangsih.note - polos.note - 0.16) < 1e-9 || Math.abs(polos.note - sangsih.note - 0.16) < 1e-9)
    checked++
  }
  assert.ok(checked > 0, 'found a shared tone to compare')
})

test('density zero keeps the gong and the primary kendang strokes', () => {
  const plan = planGongan(base({ dens: 0 }), 0)
  assert.ok(plan.steps[0].hits.some((h) => h.id === 'gong'))
  const kendang = plan.steps.flatMap((st) => st.hits.filter((h) => h.family === 'kendang'))
  assert.ok(kendang.length > 0)
  for (const h of kendang) assert.ok(/[PKUA]/.test(h.stroke), `primary stroke ${h.stroke}`)
})

test('angsel accents the last beat and stops the cycle', () => {
  const plan = planGongan(base({ angsel: 1 }), 7)
  assert.equal(plan.steps[31].hits.length, 0)
  assert.ok(plan.steps[30].hits.some((h) => h.id === 'gong'))
  assert.ok(plan.steps[30].hits.some((h) => h.id === 'gangsa'))
})

test('humanize drifts the strokes but keeps the accent order', () => {
  const plan = planGongan(base({ dens: 1, human: 2, drift: 2, lilt: 1 }), 2)
  const kendang = plan.steps.flatMap((st) => st.hits.filter((h) => h.family === 'kendang'))
  const cls = (ch) => (ch === 'U' || ch === 'A' ? 'open' : ch === 'P' || ch === 'K' ? 'primary' : 'soft')
  const groups = { open: [], primary: [], soft: [] }
  for (const h of kendang) groups[cls(h.stroke)].push(h.vel)
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length
  assert.ok(groups.open.length && groups.primary.length && groups.soft.length)
  assert.ok(mean(groups.open) > mean(groups.primary), 'open strokes stay strongest')
  assert.ok(mean(groups.primary) > mean(groups.soft), 'beat strokes stay above fillers')
  for (const h of kendang) {
    assert.ok(h.offset >= 0 && h.offset <= 0.8, `late-only offset bounded (${h.offset})`)
  }
})

test('humanize varies repeated strokes; zero humanize is exact', () => {
  const spread = (P) => {
    const byDeg = new Map()
    const plan = planGongan(P, 0)
    for (const st of plan.steps) {
      for (const h of st.hits) {
        if (h.id !== 'gangsa' || h.part !== 'polos') continue
        if (!byDeg.has(h.deg)) byDeg.set(h.deg, new Set())
        // Fold the octave: same degree, same part, same detune should match.
        byDeg.get(h.deg).add((((h.note % 12) + 12) % 12).toFixed(3))
      }
    }
    return [...byDeg.values()].filter((s) => s.size > 1).length
  }
  assert.equal(spread(base({ human: 0, drift: 0 })), 0)
  assert.ok(spread(base({ human: 1 })) > 0)
})

test('pace doubles and halves the kendang pattern', () => {
  const count = (pace) => planGongan(base({ dens: 1, pace }), 0).steps
    .flatMap((st) => st.hits.filter((h) => h.family === 'kendang')).length
  assert.ok(count(2) > count(1), 'Double adds strokes')
  assert.ok(count(0) < count(1), 'Half stretches the pattern')
})

test('all four styles plan a full cycle', () => {
  for (let style = 0; style < 4; style++) {
    const plan = planGongan(base({ style }), 0)
    assert.equal(plan.steps.length, 32)
    assert.ok(plan.steps.some((st) => st.hits.length > 0))
    assert.ok(plan.steps[0].hits.some((h) => h.id === 'gong'))
  }
})
