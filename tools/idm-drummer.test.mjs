import assert from 'node:assert/strict'
import test from 'node:test'
import { IDM_DRUMMER_PARAMS, planBar } from '../web/idm-drummer.js'

const FULL = Object.fromEntries(IDM_DRUMMER_PARAMS.map((p) => [p.key, p.def]))
const BASE = {
  ...FULL,
  vol: 0.8, dens: 0.55, kick: 1, snare: 1, click: 1, chaos: 0.25, feel: 0, anchor: 1,
  ghost: 0.5, fill: 0.4, ratchet: 0.2, swing: 0, micro: 0.15, seed: 7,
  kick_var: 0.4, snare_var: 0.5, click_set: 0.4, click_var: 0.4, width: 0.5,
  rev_snare: 0.12, rev_click: 0.08, rev_size: 2,
}

test('planBar is deterministic for the same settings', () => {
  assert.deepEqual(planBar(BASE, 3).steps, planBar(BASE, 3).steps)
})

test('one bar is 32 steps of hit lists', () => {
  const plan = planBar(BASE, 0)
  assert.equal(plan.steps.length, 32)
  for (const s of plan.steps) assert.ok(Array.isArray(s.hits))
})

test('dens = 0 keeps only the anchor layer; dens = 1 is denser and uses all families', () => {
  const count = (plan) => plan.steps.reduce((n, s) => n + s.hits.length, 0)
  const quiet = planBar({ ...BASE, dens: 0 }, 0)
  assert.ok(quiet.steps.every((s) => s.hits.every((h) => h.layer === 0)))
  const full = planBar({ ...BASE, dens: 1 }, 0)
  assert.ok(count(full) > count(planBar(BASE, 0)))
  assert.deepEqual(new Set(full.steps.flatMap((s) => s.hits.map((h) => h.kind))), new Set([0, 1, 2]))
})

test('a family only fires when its density and gate are open', () => {
  const onlyKick = planBar({ ...BASE, snare: 0, click: 0 }, 0)
  assert.ok(onlyKick.steps.every((s) => s.hits.every((h) => h.kind === 0)))
  const noKick = planBar({ ...BASE, kick: 0 }, 0)
  assert.ok(noKick.steps.every((s) => s.hits.every((h) => h.kind !== 0)))
})

test('hits carry layer, voice id, ratchet and slot', () => {
  for (const s of planBar({ ...BASE, ratchet: 1, micro: 1, swing: 1 }, 0).steps) {
    for (const h of s.hits) {
      assert.ok(h.layer >= 0 && h.layer <= 3)
      assert.match(h.id, /^[ksc]\d+$/)
      assert.ok(h.ratchet >= 1)
      assert.ok(h.slot >= 0 && h.slot <= 3)
      assert.equal(h.events.length, h.ratchet)
    }
  }
})

test('every sub-hit has plain event objects with a source and a gain', () => {
  for (const s of planBar(BASE, 1).steps) {
    for (const h of s.hits) {
      for (const layers of h.events) {
        assert.ok(layers.length > 0)
        for (const o of layers) {
          assert.equal(typeof o.s, 'string')
          assert.ok(Number.isFinite(o.gain))
        }
      }
    }
  }
})

test('vol = 0 silences every voice', () => {
  for (const s of planBar({ ...BASE, vol: 0 }, 0).steps) {
    for (const h of s.hits) for (const layers of h.events) for (const o of layers) assert.equal(o.gain, 0)
  }
})

test('the seed changes the pattern', () => {
  const shape = (p) => p.steps.map((s) => s.hits.map((h) => `${h.kind}:${h.layer}:${h.id}`).join(','))
  assert.notDeepEqual(shape(planBar(BASE, 0)), shape(planBar({ ...BASE, seed: 8 }, 0)))
})
