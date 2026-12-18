import assert from 'node:assert/strict'
import test from 'node:test'
import { planClouds } from '../web/clouds-viz.js'

const BASE = { position: 0.4, size: 0.5, pitch: 0, density: 0.75, texture: 0.5, spread: 0.5, freeze: 0 }

test('planClouds is deterministic', () => {
  assert.deepEqual(planClouds(BASE, 3), planClouds(BASE, 3))
})

test('density 0.5 produces no grains', () => {
  assert.equal(planClouds({ ...BASE, density: 0.5 }, 0).grains.length, 0)
})

test('higher density produces more grains', () => {
  const a = planClouds({ ...BASE, density: 0.6 }, 0).grains.length
  const b = planClouds({ ...BASE, density: 0.9 }, 0).grains.length
  assert.ok(b > a)
})

test('texture 0 keeps pitch and pan exact', () => {
  const plan = planClouds({ ...BASE, texture: 0, pitch: 7, spread: 0 }, 1)
  for (const g of plan.grains) {
    assert.ok(g.pitch === 7)
    assert.ok(g.pan === 0)
  }
})

test('spread widens the stereo placement', () => {
  const narrow = planClouds({ ...BASE, spread: 0 }, 1).grains
  const wide = planClouds({ ...BASE, spread: 1 }, 1).grains
  assert.ok(narrow.every((g) => g.pan === 0))
  assert.ok(wide.some((g) => Math.abs(g.pan) > 0.1))
})

test('position and size move and stretch the grains', () => {
  const a = planClouds({ ...BASE, position: 0.1, size: 0.1, texture: 0 }, 0)
  const b = planClouds({ ...BASE, position: 0.9, size: 0.9, texture: 0 }, 0)
  assert.ok(b.grains[0].pos > a.grains[0].pos)
  assert.ok(b.grains[0].len > a.grains[0].len)
})

test('freeze and bar are reported', () => {
  const plan = planClouds({ ...BASE, freeze: 1 }, 5)
  assert.equal(plan.freeze, true)
  assert.ok(plan.write >= 0 && plan.write < 1)
})

test('every grain sits inside the bar', () => {
  for (const g of planClouds(BASE, 2).grains) {
    assert.ok(g.step >= 0 && g.step < 16)
    assert.ok(g.pos >= 0 && g.pos <= 1)
    assert.ok(g.alpha >= 0 && g.alpha <= 1)
  }
})
