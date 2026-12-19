import test from 'node:test'
import assert from 'node:assert/strict'
import { planBar, applyMuteMode, DEFAULTS, JUNGLE_DRUMMER_PARAMS, JUNGLE_DRUMMER_PRESETS, presetValues, BREAKS, EDITS } from '../web/jungle-drummer.js'

const hitsOf = (plan, kind) => plan.steps.flatMap((s) => s.hits.filter((h) => h.kind === kind))
const allHits = (plan) => plan.steps.flatMap((s) => s.hits)
const count = (P, kind, bars = 16) => { let n = 0; for (let b = 0; b < bars; b++) n += hitsOf(planBar(P, b), kind).length; return n }
// 16-char grid string for a kind in one bar ('x' where a hit sits exactly on a 16th)
const grid = (P, bar, kind) => {
  const p = planBar(P, bar)
  return Array.from({ length: 16 }, (_, st) => (p.steps[st * 2].hits.some((h) => h.kind === kind) ? 'x' : '.')).join('')
}
const STRICT = { fill: 0, var: 0, human: 0, crash_vol: 0, hat_roll: 0 }
const preset = (n, o = {}) => ({ ...presetValues(n), ...STRICT, ...o })

test('deterministic; with var=0 and human=0 the seed changes nothing', () => {
  const P = { ...DEFAULTS, dens: 0.8 }
  assert.deepEqual(planBar(P, 5), planBar(P, 5))
  const Q = { ...P, ...STRICT }
  assert.deepEqual(planBar({ ...Q, seed: 1 }, 9), planBar({ ...Q, seed: 33 }, 9))
})

test('always 32 steps', () => {
  const p = planBar({}, 3)
  assert.equal(p.steps.length, 32)
  p.steps.forEach((s, i) => assert.equal(s.step, i))
})

test('params: ranges sane, cutoffs >= 50, pattern sliders match the libraries', () => {
  for (const p of JUNGLE_DRUMMER_PARAMS) {
    assert.ok(p.def >= p.min && p.def <= p.max, p.key)
    if (/lpf|hpf|cut$|_cut|_hp$/.test(p.key)) assert.ok(p.min >= 50, p.key)
  }
  assert.equal(JUNGLE_DRUMMER_PARAMS.find((p) => p.key === 'brk').max, BREAKS.length - 1)
  assert.equal(JUNGLE_DRUMMER_PARAMS.find((p) => p.key === 'brk_edit').max, EDITS.length - 1)
})

test('presets only use known keys and valid ranges', () => {
  for (const [name, pr] of Object.entries(JUNGLE_DRUMMER_PRESETS)) for (const [k, val] of Object.entries(pr)) {
    const def = JUNGLE_DRUMMER_PARAMS.find((p) => p.key === k)
    assert.ok(def, name + ': unknown ' + k)
    assert.ok(val >= def.min && val <= def.max, `${name}.${k}=${val}`)
  }
})

test('neurofunk preset plays the neurofunk kick / snare phrase', () => {
  const P = preset('neurofunk_drop')
  const K = ['x.........x.....', 'x.....x...x.....', 'x.........x.....', 'x......x..x.....']
  const S = ['....x.......x...', '....x.......x...', '....x.......x...', '....x.......x..x']
  for (let b = 0; b < 4; b++) {
    assert.equal(grid(P, b, 'kick'), K[b], 'kick bar ' + b)
    assert.equal(grid(P, b, 'snare'), S[b], 'snare bar ' + b)
  }
  assert.ok(count(P, 'ghost', 8) > 0 && count(P, 'hat', 8) > 0 && count(P, 'break', 8) > 0)
})

test('good looking drop preset plays the rolling two-step phrase', () => {
  const P = preset('goodlooking_drop')
  const K = ['x.....x...x.....', 'x.........x...x.', 'x.....x...x.....', 'x........xx.....']
  const S = ['....x.......x...', '....x.......x..x', '....x.......x...', '....x.......x.x.']
  for (let b = 0; b < 4; b++) {
    assert.equal(grid(P, b, 'kick'), K[b])
    assert.equal(grid(P, b, 'snare'), S[b])
  }
})

test('same engine, other sliders: half-time and gabber', () => {
  const H = preset('neurofunk_halftime')
  assert.equal(grid(H, 0, 'snare'), '........x.......')
  const G = preset('gabber')
  assert.equal(grid(G, 0, 'kick').replace(/\./g, ''), 'xxxx'.slice(0, grid(G, 0, 'kick').replace(/\./g, '').length))
  for (const st of [0, 4, 8, 12]) assert.equal(grid(G, 1, 'kick')[st], 'x')
})

test('full amen: all 16 steps per bar, 64 consecutive slices over 4 bars, tempo-fit loop', () => {
  const P = preset('jungle_amen_solo', { brk_var: 0 })
  const idx = []
  for (let b = 0; b < 8; b++) {
    const hs = hitsOf(planBar(P, b), 'break')
    assert.equal(hs.length, 16, 'bar ' + b)
    hs.forEach((h, st) => {
      const o = h.events[0][0]
      const g = (b % 4) * 16 + st
      idx.push(g)
      assert.equal(o.s, 'amen'); assert.equal(o.unit, 'c')
      assert.ok(Math.abs(o.begin - g / 64) < 1e-9 && Math.abs(o.end - (g + 1) / 64) < 1e-9)
      const cps = 174 / 240
      assert.ok(Math.abs(o.speed - cps / 4) < 1e-9)
    })
  }
  assert.deepEqual([...new Set(idx)].sort((a, b) => a - b), Array.from({ length: 64 }, (_, i) => i))
  for (const k of ['kick', 'snare', 'ghost', 'hat', 'perc']) assert.equal(count(P, k, 8), 0, k)
})

test('every break loop covers its measured length (bars) without gaps', () => {
  BREAKS.filter((b) => !b.cut).forEach((br, k) => {
    const P = preset('jungle_amen_solo', { brk: BREAKS.indexOf(br), brk_var: 0 })
    const seen = new Set()
    for (let b = 0; b < br.bars; b++) hitsOf(planBar(P, b), 'break').forEach((h) => seen.add(Math.round(h.events[0][0].begin * 16 * br.bars)))
    assert.equal(seen.size, 16 * br.bars, br.id)
  })
})

test('break thinning is monotonic and keeps the backbone first', () => {
  let prev = 0
  for (const d of [0.1, 0.25, 0.5, 0.75, 1]) {
    const n = count(preset('jungle_amen_solo', { break_d: d, brk_var: 0 }), 'break', 4)
    assert.ok(n >= prev); prev = n
  }
  const P = preset('jungle_amen_solo', { break_d: 0.25, brk_var: 0 })
  const sts = hitsOf(planBar(P, 0), 'break').length
  assert.equal(sts, 4)
  assert.equal(grid(P, 0, 'break'), 'x...x...x...x...') // the four beats survive first
})

test('edits apply only on variation bars; var=0 keeps the original', () => {
  const P = preset('jungle_amen_solo', { brk_edit: 7 })
  const src = (b) => hitsOf(planBar({ ...P, brk_var: b.v }, b.bar), 'break').map((h) => Math.round(h.events[0][0].begin * 64) % 16)
  assert.deepEqual(src({ v: 0, bar: 3 }), [...Array(16).keys()])
  assert.deepEqual(src({ v: 0.3, bar: 3 }).slice(12, 14), [4, 5])
})

test('lane density: more dens = more of the pattern, never fewer', () => {
  for (const k of ['ghost', 'hat']) {
    let prev = -1
    for (const d of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
      const n = count({ ...DEFAULTS, ...STRICT, dens: d }, k, 4)
      assert.ok(n >= prev, k + ' d=' + d); prev = n
    }
  }
  assert.equal(count({ ...DEFAULTS, dens: 0 }, 'kick', 4), 0)
})

test('mutes remove only the muted lane', () => {
  const base = { ...DEFAULTS, ...JUNGLE_DRUMMER_PRESETS.neurofunk_drop, dens: 0.8 }
  for (const [lane, kinds] of [['kick', ['kick']], ['snare', ['snare']], ['ghost', ['ghost']], ['hat', ['hat', 'oh', 'ride']], ['break', ['break']], ['perc', ['perc', 'crash']]]) {
    const P = { ...base, ['mute_' + lane]: 1 }
    for (let b = 0; b < 8; b++) for (const k of kinds) assert.equal(hitsOf(planBar(P, b), k).length, 0, lane + '/' + k)
    assert.ok(kinds.some((k) => count(base, k, 8) > 0), lane + ' present')
  }
})

test('muteMode 1: values come from the bar boundary', () => {
  const live = { ...DEFAULTS, muteMode: 1, mute_kick: 1 }
  const boundary = (k, bar) => (k === 'mute_kick' && bar >= 4 ? 1 : 0)
  assert.equal(applyMuteMode(live, 3, boundary).mute_kick, 0)
  assert.equal(applyMuteMode(live, 4, boundary).mute_kick, 1)
  assert.ok(hitsOf(planBar(applyMuteMode(live, 3, boundary), 3), 'kick').length > 0)
  assert.equal(hitsOf(planBar(applyMuteMode(live, 4, boundary), 4), 'kick').length, 0)
  assert.equal(applyMuteMode({ ...live, muteMode: 0 }, 3, boundary).mute_kick, 1)
})

test('fills: none at fill=0, bigger levels add snare roll, kick ducks under it', () => {
  const base = { ...DEFAULTS, ...STRICT, dens: 0.5 }
  const sn = (f, bar) => hitsOf(planBar({ ...base, fill: f }, bar), 'snare').length
  assert.equal(sn(0, 7), sn(0, 3))
  assert.ok(sn(0.4, 7) > sn(0, 7)); assert.ok(sn(0.9, 7) > sn(0.4, 7))
  assert.ok(sn(0.9, 7) > sn(0.9, 3)); assert.equal(sn(0.9, 0), sn(0, 0))
  const k = (f) => planBar({ ...base, kick_pat: 2, fill: f }, 7).steps.slice(24).flatMap((s) => s.hits.filter((h) => h.kind === 'kick')).length
  assert.equal(k(0.9), 0)
})

test('fat: more gain and extra layers; no NaN/undefined anywhere', () => {
  const sum = (p) => allHits(p).reduce((a, h) => a + h.events.flat().reduce((x, o) => x + o.gain, 0), 0)
  const a = planBar({ ...DEFAULTS, fat: 0 }, 0), b = planBar({ ...DEFAULTS, fat: 1 }, 0)
  assert.ok(sum(b) > sum(a))
  for (const mode of [0, 1]) for (let bar = 0; bar < 16; bar++) {
    const p = planBar({ ...DEFAULTS, mode, dens: 1, fat: 1, fill: 1, hat_roll: 1, swing: 1 }, bar)
    for (const h of allHits(p)) for (const o of h.events.flat()) for (const [k, v] of Object.entries(o)) {
      assert.notEqual(v, undefined, k)
      if (typeof v === 'number') assert.ok(Number.isFinite(v), k)
      if (k === 'gain') assert.ok(v >= 0 && v < 2.5, 'gain ' + v)
    }
  }
})

test('zero volume and zero lane volume', () => {
  for (const mode of [0, 1]) assert.equal(allHits(planBar({ vol: 0, dens: 1, mode }, 0)).length, 0)
  assert.equal(count({ ...DEFAULTS, kick_vol: 0 }, 'kick', 4), 0)
})

test('swing delays odd 16ths of ghost/hat/break only, never the kick/snare backbone', () => {
  const p = planBar({ ...DEFAULTS, swing: 1, break_d: 1, dens: 0.8 }, 1)
  const slots = (kind) => p.steps.filter((s, i) => i % 4 === 2).flatMap((s) => s.hits.filter((h) => h.kind === kind)).map((h) => h.slot)
  assert.ok(slots('hat').every((x) => x === 3) && slots('hat').length > 0)
  for (const k of ['kick', 'snare']) assert.ok(allHits(p).filter((h) => h.kind === k).every((h) => h.slot === 0))
})
