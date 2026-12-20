import test from 'node:test'
import assert from 'node:assert/strict'
import * as core from '@strudel/core'
import * as mini from '@strudel/mini'
import { planBar, applyMuteMode, DEFAULTS, DUBSTEP_PARAMS, STYLES, BASS_TYPES, CELLS, RATES, SCALES, makeDubstep } from '../web/dubstep.js'

mini.miniAllStrings()

const hitsOf = (plan, kind) => plan.steps.flatMap((s) => s.hits.filter((h) => h.kind === kind))
const allHits = (plan) => plan.steps.flatMap((s) => s.hits)
const allEvents = (plan) => allHits(plan).flatMap((h) => h.events.flat())
const stepsOf = (plan, kind) => plan.steps.filter((s) => s.hits.some((h) => h.kind === kind)).map((s) => s.step)
const countKind = (P, kind, bars = 16) => {
  let n = 0
  for (let b = 0; b < bars; b++) n += hitsOf(planBar(P, b), kind).length
  return n
}

test('deterministic for the same seed and bar, differs between seeds', () => {
  const P = { dens: 0.8, cplx: 0.8, chaos: 0.6, seed: 3 }
  assert.deepEqual(planBar(P, 5), planBar(P, 5))
  const a = JSON.stringify([...Array(16).keys()].map((b) => planBar(P, b)))
  const b = JSON.stringify([...Array(16).keys()].map((x) => planBar({ ...P, seed: 4 }, x)))
  assert.notEqual(a, b)
})

test('one bar is 16 sixteenth-note steps', () => {
  const plan = planBar({}, 0)
  assert.equal(plan.steps.length, 16)
  plan.steps.forEach((s, i) => assert.equal(s.step, i))
})

test('params: defaults inside range, options match range, cutoff sliders >= 50', () => {
  for (const p of DUBSTEP_PARAMS) {
    assert.ok(p.def >= p.min && p.def <= p.max, p.key)
    assert.ok(p.min >= 0, 'no negative slider literal: ' + p.key)
    if (p.options) assert.equal(p.options.length, p.max - p.min + 1, 'options ' + p.key)
    if (/(^|_)(cut|lpf|hpf)$/.test(p.key)) assert.ok(p.min >= 50, p.key)
  }
  assert.equal(DUBSTEP_PARAMS.find((p) => p.key === 'style').max, STYLES.length - 1)
  assert.equal(DUBSTEP_PARAMS.find((p) => p.key === 'bass').max, BASS_TYPES.length - 1)
  assert.equal(DUBSTEP_PARAMS.find((p) => p.key === 'scale').max, SCALES.length - 1)
  assert.equal(new Set(DUBSTEP_PARAMS.map((p) => p.key)).size, DUBSTEP_PARAMS.length)
})

test('cells fit in one bar and use valid rate codes', () => {
  for (const c of CELLS) {
    for (const [s, l, deg, rc] of c.n) {
      assert.ok(s >= 0 && l > 0 && s + l <= 16, c.id)
      assert.ok(rc >= 0 && rc < RATES.length, c.id)
      assert.ok(Number.isInteger(deg), c.id)
    }
  }
})

test('every style x every bass voice yields finite event values', () => {
  for (let style = 0; style < STYLES.length; style++) {
    for (let bass = 0; bass < BASS_TYPES.length; bass++) {
      for (let bar = 0; bar < 16; bar++) {
        const plan = planBar({ style, bass, bass_b: (bass + 3) % BASS_TYPES.length, mix_b: 0.8, dens: 0.9, cplx: 1, chaos: 0.7, fill: 1 }, bar)
        for (const o of allEvents(plan)) {
          for (const [k, val] of Object.entries(o)) {
            if (typeof val === 'number') assert.ok(Number.isFinite(val), `${STYLES[style].id}/${BASS_TYPES[bass].id} ${k}=${val}`)
            assert.notEqual(val, undefined, k)
          }
          assert.ok(o.gain >= 0)
        }
      }
    }
  }
})

test('kick on 1 and snare on 3 (step 8) in every style when no switch-up', () => {
  for (let i = 0; i < STYLES.length; i++) {
    const plan = planBar({ style: i, chaos: 0, dens: 0.3, fill: 0 }, 0)
    assert.ok(stepsOf(plan, 0).includes(0), STYLES[i].id + ' kick')
    assert.ok(stepsOf(plan, 1).includes(8), STYLES[i].id + ' snare')
  }
})

test('styles have different kick / bass placements', () => {
  const sig = (style) => JSON.stringify([stepsOf(planBar({ style, dens: 0.6, cplx: 0.8, chaos: 0 }, 1), 0), stepsOf(planBar({ style, dens: 0.6, cplx: 0.8, chaos: 0 }, 1), 5)])
  const set = new Set(STYLES.map((_, i) => sig(i)))
  assert.ok(set.size >= 4, 'styles should differ: ' + set.size)
})

test('density adds drum layers monotonically-ish (more hits at high dens)', () => {
  const n = (dens) => countKind({ dens }, 0) + countKind({ dens }, 2) + countKind({ dens }, 3)
  assert.ok(n(0.9) > n(0.2))
})

test('complexity adds bass notes', () => {
  const n = (cplx) => countKind({ cplx, chaos: 0, bass: 0, fill: 0 }, 5, 24)
  assert.ok(n(1) > n(0), `${n(1)} > ${n(0)}`)
  assert.equal(n(0) / 24 <= 3, true)
})

test('ducking: kick carries duck props to the bass orbit; bass and sub live on that orbit', () => {
  const orbits = { drums: 1, bass: 4 }
  const plan = planBar({ duck: 0.8, duck_rel: 0.25 }, 0, {}, 0, 0.1, orbits)
  const kick = hitsOf(plan, 0)[0].events[0][0]
  assert.equal(kick.duckorbit, 4)
  assert.equal(kick.duckattack, 0.25)
  assert.ok(kick.duckdepth > 0 && kick.duckdepth <= 1)
  assert.equal(kick.orbit, 1)
  for (const kind of [4, 5]) for (const h of hitsOf(plan, kind)) for (const o of h.events.flat()) assert.equal(o.orbit, 4)
  const none = planBar({ duck: 0 }, 0)
  assert.ok(!allEvents(none).some((o) => 'duckorbit' in o))
  const sn = hitsOf(planBar({ duck: 1, duck_snare: 0.5 }, 0), 1)[0].events[0][0]
  assert.equal(sn.duckdepth, 0.5)
})

test('vol 0 is silent; mutes remove their family', () => {
  assert.equal(allHits(planBar({ vol: 0 }, 0)).length, 0)
  const P = { dens: 0.9, cplx: 0.8 }
  assert.equal(countKind({ ...P, mute_kick: 1 }, 0), 0)
  assert.equal(countKind({ ...P, mute_snare: 1 }, 1), 0)
  assert.equal(countKind({ ...P, mute_hat: 1 }, 2), 0)
  assert.equal(countKind({ ...P, mute_perc: 1 }, 3), 0)
  assert.equal(countKind({ ...P, mute_bass: 1 }, 5), 0)
  assert.equal(countKind({ ...P, mute_sub: 1 }, 4), 0)
  assert.ok(countKind({ ...P, mute_bass: 1 }, 4) > 0, 'sub still plays when only the mid bass is muted')
})

test('muteMode reads mutes at the bar boundary', () => {
  const P = { ...DEFAULTS, muteMode: 1, mute_kick: 1 }
  const out = applyMuteMode(P, 3, (k, bar) => (k === 'mute_kick' ? 0 : P[k]))
  assert.equal(out.mute_kick, 0)
  assert.equal(applyMuteMode({ ...P, muteMode: 0 }, 3, () => 0).mute_kick, 1)
})

test('bass leaves a gap before the snare and after a fill stop', () => {
  const find = (gap) => {
    const plan = planBar({ gap, cplx: 0, chaos: 0, bass: 0, fill: 0 }, 0)
    const sub = hitsOf(plan, 4)
    return sub.map((h) => h.lenSteps)
  }
  const a = find(0), b = find(1)
  assert.ok(b[0] < a[0], `${b[0]} < ${a[0]}`)
  let stops = 0
  for (let bar = 7; bar < 8 * 40; bar += 8) {
    const plan = planBar({ fill: 1, cplx: 0.6, seed: bar }, bar)
    if (plan.fill === 'stop') {
      stops++
      for (const h of [...hitsOf(plan, 4), ...hitsOf(plan, 5)]) assert.ok(plan.steps.findIndex((s) => s.hits.includes(h)) + h.off < 12)
    }
  }
  assert.ok(stops > 0, 'a stop fill should appear')
})

test('LFO voices: one event per note with a tempo-synced rate; per-period voices: one per period', () => {
  const lfo = hitsOf(planBar({ bass: 0, cplx: 0, chaos: 0, rate: 4 }, 0), 5)
  assert.ok(lfo.length >= 1)
  for (const h of lfo) assert.equal(h.events[0][0].lpsync, RATES[3].cyc)
  const per = hitsOf(planBar({ bass: 1, cplx: 0, chaos: 0, rate: 6 }, 0), 5)
  const whole = hitsOf(planBar({ bass: 0, cplx: 0, chaos: 0, rate: 6 }, 0), 5)
  assert.ok(per.length > whole.length * 3, `${per.length} vs ${whole.length}`)
})

test('wobble rate override changes the LFO sync, shape maps to lpshape', () => {
  const sync = (rate) => hitsOf(planBar({ bass: 0, cplx: 0, chaos: 0, rate }, 0), 5)[0].events[0][0].lpsync
  assert.notEqual(sync(1), sync(7))
  const ev = hitsOf(planBar({ bass: 0, shape: 4 }, 0), 5)[0].events[0][0]
  assert.equal(ev.lpshape, 4)
})

test('sub notes stay in a playable register for every key and octave', () => {
  for (let key = 0; key < 12; key++) {
    for (let oct = 0; oct < 3; oct++) {
      for (let bar = 0; bar < 8; bar++) {
        for (const h of hitsOf(planBar({ key, oct, cplx: 1, chaos: 1 }, bar), 4)) {
          assert.ok(h.note >= 12 && h.note <= 64, `note ${h.note}`)
        }
      }
    }
  }
})

test('alt switches to bass_b on some phrases only when alt > 0', () => {
  const types = (alt) => new Set([...Array(16).keys()].map((b) => planBar({ bass: 0, bass_b: 2, alt }, b).bassType))
  assert.equal(types(0).size, 1)
  assert.equal(types(1).size, 1)
  assert.equal(types(0.5).size, 2)
})

test('helper: evaluates to a labelled pattern with finite haps for several bars', () => {
  const dub = makeDubstep({ core, mini })
  assert.equal(dub.params, DUBSTEP_PARAMS)
  const pat = dub({ label: 'dub.machine', bpm: 140, bass: 1, dens: 0.8, cplx: 0.8, mix_b: 0.5 })
  const haps = pat.queryArc(0, 8)
  assert.ok(haps.length > 100, 'haps: ' + haps.length)
  for (const h of haps) {
    const v = h.value
    assert.equal(v.label, 'dub.machine')
    assert.ok(Number.isFinite(v.gain) && v.gain >= 0)
    assert.ok(h.whole.begin.valueOf() >= 0 && h.whole.end.valueOf() <= 8 + 1e-9)
  }
  const orbits = new Set(haps.map((h) => h.value.orbit))
  assert.deepEqual([...orbits].sort(), [1, 2])
  assert.ok(haps.some((h) => h.value.duckorbit === 2))
})

test('helper: slider values apply per step (live knob) and mute from patterns', () => {
  const dub = makeDubstep({ core, mini })
  const live = core.signal((t) => (t < 4 ? 0 : 1))
  const pat = dub({ bpm: 140, mute_kick: live })
  const kicksIn = (a, b) => pat.queryArc(a, b).filter((h) => h.value.duckdepth > 0.5).length
  assert.ok(kicksIn(0, 4) > 0, 'kicks play while the mute signal is 0')
  assert.equal(kicksIn(4, 8), 0, 'kicks stop when the mute signal flips to 1')
})
