import test from 'node:test'
import assert from 'node:assert/strict'
import {
  planBar, DEFAULTS, BREAKS_DRUMMER_PARAMS, BREAKS_DRUMMER_PRESETS, BREAKS, MODES, BREAK_ALIASES, MODE_ALIASES,
} from '../web/breaks-drummer.js'

const allHits = (plan) => plan.steps.flatMap((s) => s.hits)
const count = (P, bars = 8) => { let n = 0; for (let b = 0; b < bars; b++) n += allHits(planBar(P, b)).length; return n }
const STRICT = { chaos: 0, var: 0, fill: 0, micro: 0, rev: 0 }

test('deterministic: same seed/bar, different on another seed', () => {
  const P = { ...DEFAULTS, ...STRICT }
  assert.deepEqual(planBar(P, 5), planBar(P, 5))
  assert.notDeepEqual(planBar({ ...P, seed: 1 }, 9), planBar({ ...P, seed: 33 }, 9))
})

test('one bar is 32 thirty-second steps', () => {
  const plan = planBar({}, 3)
  assert.equal(plan.steps.length, 32)
  plan.steps.forEach((s, i) => assert.equal(s.step, i))
})

test('params: ranges sane, cutoff sliders start at 50 or lower', () => {
  for (const p of BREAKS_DRUMMER_PARAMS) {
    assert.ok(p.def >= p.min && p.def <= p.max, p.key)
    if (/lpf|hpf|cutoff/.test(p.key)) assert.ok(p.min >= 50, p.key)
  }
  assert.equal(BREAKS_DRUMMER_PARAMS.find((p) => p.key === 'brk').max, BREAKS.length - 1)
  assert.equal(BREAKS_DRUMMER_PARAMS.find((p) => p.key === 'mode').max, MODES.length - 1)
})

test('the 9 breaks are the breakSel list of acid-breaks-v3', () => {
  assert.deepEqual(BREAKS.map((b) => b.id), [
    'apache', 'amen', 'think', 'movement', 'breaks125_1', 'eeloil', 'neworleans', 'squib', 'breaks125_0',
  ])
  assert.equal(BREAKS[BREAK_ALIASES.apache].id, 'apache')
  assert.equal(BREAKS[BREAK_ALIASES['b125:1']].id, 'breaks125_1')
  assert.equal(BREAKS[BREAK_ALIASES['n.orl']].id, 'neworleans')
})

test('presets: known keys, valid ranges, start is the requested set', () => {
  for (const [name, pr] of Object.entries(BREAKS_DRUMMER_PRESETS)) for (const [k, val] of Object.entries(pr)) {
    const def = BREAKS_DRUMMER_PARAMS.find((p) => p.key === k)
    assert.ok(def, name + ': unknown ' + k)
    assert.ok(val >= def.min && val <= def.max, `${name}.${k}=${val}`)
  }
  assert.equal(BREAKS_DRUMMER_PRESETS.start.mode, 4)
  assert.equal(BREAKS_DRUMMER_PRESETS.start.swing, 0.245)
  assert.deepEqual(BREAKS_DRUMMER_PRESETS.mid, DEFAULTS)
})

test('string aliases map to the same breaks/modes as numbers', () => {
  assert.equal(BREAK_ALIASES['b125:1'], 4)
  assert.equal(BREAK_ALIASES['n.orl'], 6)
  assert.equal(MODE_ALIASES.roll, 2)
  assert.equal(MODE_ALIASES.broken, 1)
})

test('every mode plays only slices of the selected break', () => {
  for (let mode = 0; mode < MODES.length; mode++) {
    for (let brk = 0; brk < BREAKS.length; brk++) {
      const br = BREAKS[brk]
      const p = planBar({ ...DEFAULTS, ...STRICT, mode, brk, dens: 1 }, 2)
      assert.ok(allHits(p).length > 0, MODES[mode].id + '/' + br.id)
      for (const h of allHits(p)) {
        assert.equal(h.brk, brk)
        assert.equal(h.id, br.id)
        for (const o of h.events.flat()) {
          assert.equal(o.s, br.s, 'only the chosen break sample')
          assert.ok(o.begin >= 0 && o.end <= 1 && o.begin < o.end, 'slice inside the sample')
          assert.equal(o.unit, 'c')
          if (br.n !== undefined) assert.equal(o.n, br.n)
        }
      }
    }
  }
})

test('straight mode walks the source bar in order', () => {
  const p = planBar({ ...DEFAULTS, ...STRICT, mode: 0, brk: 1, dens: 1 }, 0)
  const slices = p.steps.filter((s, i) => i % 2 === 0).map((s) => s.hits[0]?.slice)
  assert.deepEqual(slices, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15])
})

test('broken and roll re-order / repeat the same slices', () => {
  const order = (mode) => planBar({ ...DEFAULTS, ...STRICT, mode, brk: 1, dens: 1 }, 0)
    .steps.filter((s, i) => i % 2 === 0).map((s) => s.hits[0]?.slice)
  assert.deepEqual(order(1), [0, 2, 3, 1, 5, 7, 6, 4, 8, 10, 11, 9, 12, 14, 15, 13])
  assert.deepEqual(order(2), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 12, 13])
})

test('tempo fit: speed is one loop per `bars` bars, at the host tempo', () => {
  const stepS = 240 / 172 / 32
  const cps = 1 / (stepS * 32)
  for (let brk = 0; brk < BREAKS.length; brk++) {
    const br = BREAKS[brk]
    const p = planBar({ ...DEFAULTS, ...STRICT, brk, dens: 1 }, 0, {}, 0, stepS)
    const o = allHits(p)[0].events[0][0]
    assert.ok(Math.abs(Math.abs(o.speed) - (1 / br.bars) * cps) < 1e-9, br.id)
  }
})

test('density thins the break monotonically and never adds material', () => {
  let prev = -1
  for (const d of [0, 0.15, 0.3, 0.5, 0.75, 1]) {
    const n = count({ ...DEFAULTS, ...STRICT, dens: d }, 4)
    assert.ok(n >= prev, 'd=' + d)
    prev = n
  }
  assert.equal(count({ ...DEFAULTS, ...STRICT, dens: 0 }, 4), 0)
})

test('vol 0 is silent', () => {
  for (const mode of [0, 1, 2, 4, 6]) assert.equal(allHits(planBar({ vol: 0, dens: 1, mode }, 0)).length, 0)
})

test('reverse swaps begin/end and flips speed', () => {
  const p = planBar({ ...DEFAULTS, ...STRICT, rev: 1, dens: 1 }, 0)
  const h = allHits(p)[0]
  const o = h.events[0][0]
  assert.ok(o.speed < 0)
  assert.ok(o.begin < o.end, 'begin/end stay ordered for the engine')
})

test('filters use the engine controls cutoff / hcutoff', () => {
  const on = allHits(planBar({ ...DEFAULTS, ...STRICT, dens: 1, lpf: 500, hpf: 1000 }, 0))[0].events[0][0]
  assert.equal(on.cutoff, 500)
  assert.equal(on.hcutoff, 1000)
  assert.equal(on.lpf, undefined)
  assert.equal(on.hpf, undefined)
  const off = allHits(planBar({ ...DEFAULTS, ...STRICT, dens: 1, lpf: 20000, hpf: 50 }, 0))[0].events[0][0]
  assert.equal('cutoff' in off, false)
  assert.equal('hcutoff' in off, false)
})

test('drive adds shape + gain compensation, crush only below 16', () => {
  const dry = allHits(planBar({ ...DEFAULTS, ...STRICT, drive: 0, crush: 16 }, 0))[0].events[0][0]
  assert.equal(dry.shape, undefined)
  assert.equal(dry.crush, undefined)
  const wet = allHits(planBar({ ...DEFAULTS, ...STRICT, drive: 0.6, crush: 6 }, 0))[0].events[0][0]
  assert.ok(wet.shape > 0.5 && wet.shapevol > 0 && wet.shapevol < 1)
  assert.equal(wet.crush, 6)
  // the shaper's make-up gain is compensated: more drive never means more level
  const at = (d) => allHits(planBar({ ...DEFAULTS, ...STRICT, drive: d, dens: 1 }, 0))[0].events[0][0]
  assert.ok(at(0.15).shapevol > at(0.5).shapevol)
  assert.ok(at(0.5).shapevol > at(1).shapevol)
})

test('fill runs only in the last bar of 8', () => {
  const noFill = { ...DEFAULTS, ...STRICT, fill: 0, dens: 0.4 }
  const withFill = { ...noFill, fill: 0.9 }
  assert.equal(count(withFill, 7), count(noFill, 7))
  assert.ok(count(withFill, 8) > count(noFill, 8))
})

test('micro adds half-slices on the second 32nd', () => {
  const p = planBar({ ...DEFAULTS, ...STRICT, micro: 1, chaos: 1, dens: 1 }, 0)
  const half = 1 / 32 / BREAKS[1].bars
  const halves = p.steps.flatMap((s) => s.hits).filter((h) => {
    const o = h.events[0][0]
    return o.end - o.begin < 1 / 16 / BREAKS[1].bars
  })
  assert.ok(halves.length > 0)
  assert.ok(halves.every((h) => h.events[0][0].end - h.events[0][0].begin <= half + 1e-9))
})

test('chaos adds ratchets or fills gaps without breaking ranges', () => {
  const calm = count({ ...DEFAULTS, ...STRICT, chaos: 0 }, 8)
  const wild = count({ ...DEFAULTS, ...STRICT, chaos: 1 }, 8)
  assert.ok(wild !== calm)
  for (const h of allHits(planBar({ ...DEFAULTS, chaos: 1, dens: 1, fill: 1, micro: 1 }, 7))) {
    assert.ok(h.ratchet >= 1 && h.ratchet <= 4)
    assert.equal(h.events.length, h.ratchet)
  }
})

test('variation changes the order on phrase bars', () => {
  const base = { ...DEFAULTS, ...STRICT, mode: 0, var: 1, dens: 1 }
  const first = (bar) => planBar(base, bar).steps.filter((s, i) => i % 2 === 0).map((s) => s.hits[0]?.slice)
  assert.deepEqual(first(0), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15])
  assert.notDeepEqual(first(3), first(0))
})

test('no NaN / undefined control values anywhere', () => {
  for (let mode = 0; mode < MODES.length; mode++) for (let bar = 0; bar < 16; bar++) {
    const p = planBar({ ...DEFAULTS, mode, dens: 1, chaos: 1, fill: 1, micro: 1, swing: 1, drive: 1, crush: 1 }, bar)
    for (const h of allHits(p)) for (const o of h.events.flat()) for (const [k, val] of Object.entries(o)) {
      assert.notEqual(val, undefined, k)
      if (typeof val === 'number') assert.ok(Number.isFinite(val), k)
      if (k === 'gain') assert.ok(val >= 0 && val < 2)
    }
  }
})

test('swing delays odd 16ths only', () => {
  const p = planBar({ ...DEFAULTS, swing: 1, dens: 1 }, 1)
  for (const s of p.steps) for (const h of s.hits) {
    if (h.slot > 0) assert.ok(s.step % 4 === 2, 'slot on ' + s.step)
  }
  assert.ok(p.steps.some((s) => s.hits.some((h) => h.slot > 0)))
})
