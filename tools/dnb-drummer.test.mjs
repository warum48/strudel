import test from 'node:test'
import assert from 'node:assert/strict'
import { planBar, applyMuteMode, DEFAULTS, DNB_DRUMMER_PARAMS, BREAKS, STYLES } from '../web/dnb-drummer.js'

const hitsOf = (plan, kind) => plan.steps.flatMap((s) => s.hits.filter((h) => h.kind === kind))
const allHits = (plan) => plan.steps.flatMap((s) => s.hits)
const countKind = (P, kind, bars = 16) => {
  let n = 0
  for (let b = 0; b < bars; b++) n += hitsOf(planBar(P, b), kind).length
  return n
}
const gainSum = (plan) => allHits(plan).reduce((a, h) => a + h.events.flat().reduce((x, o) => x + o.gain, 0), 0)

test('deterministic for same seed/bar, differs between seeds', () => {
  const P = { dens: 0.8, seed: 3 }
  assert.deepEqual(planBar(P, 5), planBar(P, 5))
  assert.notDeepEqual(planBar(P, 5), planBar({ ...P, seed: 4 }, 5))
})

test('one bar is 16 sixteenth-note steps', () => {
  const plan = planBar({}, 0)
  assert.equal(plan.steps.length, 16)
  plan.steps.forEach((s, i) => assert.equal(s.step, i))
})

test('params: defaults inside range, cutoff sliders >= 50', () => {
  for (const p of DNB_DRUMMER_PARAMS) {
    assert.ok(p.def >= p.min && p.def <= p.max, p.key)
    if (/lpf|hpf|cutoff/.test(p.key)) assert.ok(p.min >= 50, p.key)
  }
  assert.equal(DNB_DRUMMER_PARAMS.find((p) => p.key === 'brk').max, BREAKS.length - 1)
  assert.equal(DNB_DRUMMER_PARAMS.find((p) => p.key === 'style').max, STYLES.length - 1)
})

test('styles have different kick placements', () => {
  const kicks = (style) => planBar({ style, dens: 0.5 }, 0).steps.filter((s) => s.hits.some((h) => h.kind === 0)).map((s) => s.step)
  assert.notDeepEqual(kicks(0), kicks(1))
  assert.notDeepEqual(kicks(0), kicks(4))
})

test('gabber: 4/4 kick and more kicks than dnb', () => {
  const g = planBar({ mode: 1, dens: 0.3 }, 1)
  const k = g.steps.filter((s) => s.hits.some((h) => h.kind === 0)).map((s) => s.step)
  for (const st of [0, 4, 8, 12]) assert.ok(k.includes(st), 'kick on ' + st)
  assert.ok(countKind({ mode: 1, dens: 0.8 }, 0) > countKind({ mode: 0, dens: 0.8 }, 0))
})

test('density adds layers instead of random micro hits', () => {
  const layers = (dens) => {
    const plan = planBar({ dens }, 2)
    return {
      hat: hitsOf(plan, 2).length,
      ghost: allHits(plan).filter((h) => h.layer === 2).length,
      perc: hitsOf(plan, 4).length,
      extra: allHits(plan).filter((h) => h.layer === 3).length,
    }
  }
  const low = layers(0.1)
  assert.equal(low.hat, 0)
  assert.equal(low.ghost, 0)
  assert.equal(low.perc, 0)
  assert.ok(layers(0.3).hat > 0)
  assert.ok(layers(0.4).ghost > 0)
  assert.ok(layers(0.7).perc > 0)
  assert.ok(layers(1).extra > layers(0.7).extra)
})

test('per-family density 0 removes the family', () => {
  const names = ['kick', 'snare', 'hat', 'break', 'perc']
  names.forEach((n, kind) => {
    assert.equal(countKind({ dens: 1, [n + '_d']: 0 }, kind, 4), 0, n)
    assert.ok(countKind({ dens: 1 }, kind, 4) > 0, n + ' present')
  })
})

test('mutes remove only the muted part', () => {
  const names = ['kick', 'snare', 'hat', 'break', 'perc']
  names.forEach((n, kind) => {
    const P = { dens: 1, ['mute_' + n]: 1 }
    for (let b = 0; b < 4; b++) assert.equal(hitsOf(planBar(P, b), kind).length, 0, n + ' muted')
    assert.ok(countKind({ dens: 1 }, kind, 4) > 0)
  })
})

test('muteMode 1: mute values come from the bar boundary', () => {
  const live = { ...DEFAULTS, muteMode: 1, mute_kick: 1 }
  const boundary = (k, bar) => (k === 'mute_kick' && bar >= 4 ? 1 : 0)
  assert.equal(applyMuteMode(live, 3, boundary).mute_kick, 0)
  assert.equal(applyMuteMode(live, 4, boundary).mute_kick, 1)
  assert.ok(hitsOf(planBar(applyMuteMode(live, 3, boundary), 3), 0).length > 0)
  assert.equal(hitsOf(planBar(applyMuteMode(live, 4, boundary), 4), 0).length, 0)
  const imm = { ...live, muteMode: 0 }
  assert.equal(applyMuteMode(imm, 3, boundary).mute_kick, 1)
})

test('fat: more gain and extra layers, no NaN', () => {
  const a = planBar({ dens: 0.8, fat: 0 }, 0)
  const b = planBar({ dens: 0.8, fat: 1 }, 0)
  assert.ok(gainSum(b) > gainSum(a))
  const layers = (p) => allHits(p).reduce((x, h) => x + h.events[0].length, 0)
  assert.ok(layers(b) > layers(a))
  for (const h of allHits(b)) for (const o of h.events.flat()) for (const [k, v] of Object.entries(o)) {
    if (typeof v === 'number') assert.ok(Number.isFinite(v), k)
  }
})

test('zero volume: nothing plays', () => {
  for (const mode of [0, 1]) {
    const p = planBar({ vol: 0, dens: 1, mode }, 0)
    assert.equal(p.steps.length, 16)
    assert.equal(allHits(p).length, 0)
  }
  assert.equal(countKind({ dens: 1, kick_vol: 0 }, 0, 4), 0)
})

test('no event is undefined and every gain is bounded', () => {
  for (const mode of [0, 1]) for (let b = 0; b < 16; b++) {
    const p = planBar({ mode, dens: 1, fat: 1, hat_roll: 1, fill: 1, hat_open: 1 }, b)
    for (const h of allHits(p)) for (const o of h.events.flat()) {
      assert.ok(o.s)
      for (const v of Object.values(o)) assert.notEqual(v, undefined)
      assert.ok(o.gain >= 0 && o.gain < 2.5, 'gain ' + o.gain)
    }
  }
})

test('break layer: valid slices, reverse uses negative speed', () => {
  let rev = 0
  for (let b = 0; b < 16; b++) {
    const p = planBar({ dens: 1, rev: 1 }, b)
    for (const h of hitsOf(p, 3)) for (const o of h.events.flat()) {
      if (o.speed < 0) rev++
      if (o.begin !== undefined) assert.ok(o.begin >= 0 && o.end <= 1 && o.begin < o.end)
      if (o.unit) assert.equal(o.unit, 'c')
    }
  }
  assert.ok(rev > 0)
})

test('fill adds snare hits at the end of the 8-bar phrase', () => {
  const quiet = planBar({ dens: 0.5, fill: 0 }, 7)
  const loud = planBar({ dens: 0.5, fill: 1 }, 7)
  const tail = (p) => p.steps.slice(12).flatMap((s) => s.hits.filter((h) => h.layer === 3)).length
  assert.ok(tail(loud) > tail(quiet))
})
