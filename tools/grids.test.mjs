import assert from 'node:assert/strict'
import test from 'node:test'
import { GRIDS_MAP, GRIDS_NODES } from '../web/grids-data.js'
import { STEPS, perturbation, planLoop, planStep, readDrumMap } from '../web/grids.js'

const BASE = { x: 64, y: 128, chaos: 0.2, bd: 0.7, sd: 0.55, hh: 0.65, seed: 7 }

test('the ported drum map is intact', () => {
  assert.equal(GRIDS_NODES.length, 25)
  for (const node of GRIDS_NODES) assert.equal(node.length, 96)
  assert.equal(GRIDS_MAP.length, 5)
  for (const row of GRIDS_MAP) {
    assert.equal(row.length, 5)
    for (const index of row) assert.ok(index >= 0 && index < 25)
  }
})

test('readDrumMap sits on the node value at a node (U8Mix quantization aside)', () => {
  for (const [x, y] of [[0, 0], [64, 0], [128, 192], [192, 128]]) {
    const i = x >> 6
    const j = y >> 6
    for (let inst = 0; inst < 3; inst++) {
      for (const step of [0, 5, 31]) {
        const expected = GRIDS_NODES[GRIDS_MAP[i][j]][inst * STEPS + step]
        // U8Mix scales by 255/256 twice, so exact nodes can lose up to 2.
        assert.ok(Math.abs(readDrumMap(step, inst, x, y) - expected) <= 2)
      }
    }
  }
})

test('readDrumMap interpolates between nodes', () => {
  const a = readDrumMap(0, 0, 0, 0)
  const b = readDrumMap(0, 0, 64, 0)
  const mid = readDrumMap(0, 0, 32, 0)
  assert.ok(mid >= Math.min(a, b) && mid <= Math.max(a, b))
})

test('planStep is deterministic for the same settings', () => {
  const a = planStep(BASE, 3, 7)
  const b = planStep(BASE, 3, 7)
  assert.deepEqual(a, b)
  assert.equal(a.loop, 3)
  assert.equal(a.step, 7)
})

test('a step wraps inside the 32-step pattern', () => {
  assert.equal(planStep(BASE, 0, 33).step, 1)
  assert.equal(planStep(BASE, 0, -1).step, 31)
})

test('density 0 is silent and density 1 never loses a hit', () => {
  const loop = planLoop({ ...BASE, bd: 0, sd: 0, hh: 0 }, 0)
  assert.deepEqual(loop.hits, [0, 0, 0])

  for (let part = 0; part < 3; part++) {
    let previous = -1
    for (const d of [0, 0.25, 0.5, 0.75, 1]) {
      const key = ['bd', 'sd', 'hh'][part]
      const hits = planLoop({ ...BASE, [key]: d }, 0).hits[part]
      assert.ok(hits >= previous, `${key} lost hits when density rose`)
      previous = hits
    }
  }
})

test('accents are only on triggered steps and above the accent level', () => {
  for (let step = 0; step < STEPS; step++) {
    for (const part of planStep(BASE, 0, step).parts) {
      if (part.accent) {
        assert.ok(part.on)
        assert.ok(part.level > 192)
      }
    }
  }
})

test('chaos lifts levels once per loop and 0 disables it', () => {
  assert.deepEqual(perturbation({ ...BASE, chaos: 0 }, 5), [0, 0, 0])
  assert.deepEqual(perturbation(BASE, 5), perturbation(BASE, 5))
  const sums = new Set()
  for (let loop = 0; loop < 8; loop++) sums.add(perturbation({ ...BASE, chaos: 1 }, loop).join(','))
  assert.ok(sums.size > 1)
})

test('planLoop covers the whole pattern and counts its hits', () => {
  const plan = planLoop(BASE, 2)
  assert.equal(plan.steps.length, STEPS)
  for (let part = 0; part < 3; part++) {
    assert.equal(plan.hits[part], plan.steps.filter((s) => s.parts[part].on).length)
  }
  assert.equal(plan.accents, plan.steps.reduce((n, s) => n + s.parts.filter((p) => p.accent).length, 0))
})

test('X / Y select different patterns', () => {
  const a = planLoop({ ...BASE, x: 0, y: 0 }, 0)
  const b = planLoop({ ...BASE, x: 160, y: 96 }, 0)
  const shape = (p) => p.steps.map((s) => s.parts.map((x) => x.on))
  assert.notDeepEqual(shape(a), shape(b))
})
