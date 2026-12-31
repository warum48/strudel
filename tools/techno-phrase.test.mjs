import test from 'node:test'
import assert from 'node:assert/strict'
import { RIFFS, STYLES, parseRiff, planBar } from '../web/techno-phrase.js'

test('every riff is exactly 16 steps with valid tokens', () => {
  for (const s of STYLES) {
    for (const pair of RIFFS[s]) {
      for (const text of pair) {
        const steps = parseRiff(text)
        assert.equal(steps.length, 16, `${s}: ${text}`)
        for (const n of steps) if (n.on) assert.ok(Number.isFinite(n.semi), text)
      }
    }
  }
})

test('plan is deterministic, ties match slides, notes stay in range', () => {
  for (let style = 0; style < 5; style++) {
    for (let bar = 0; bar < 32; bar++) {
      const p = { style, seed: 9, dens: 0.7, variation: 0.8, harm: 1, slides: 0.6 }
      const a = planBar(p, bar)
      assert.deepEqual(a, planBar(p, bar))
      assert.equal(a.notes.length, 16)
      for (const n of a.notes.filter((x) => x.on)) {
        assert.ok(n.midi >= 20 && n.midi <= 72, `midi ${n.midi}`)
        const after = a.notes[n.step + n.hold]
        assert.equal(n.tie, !!(after?.on && after.slide))
      }
    }
  }
})

test('math engine loops at the requested length and seeds give different themes', () => {
  const notes = (p, bar) => JSON.stringify(planBar(p, bar).notes.map((n) => (n.on ? n.midi : null)))
  for (const bars of [1, 2, 4, 7, 16]) {
    const p = { engine: 1, bars, seed: 5, style: 2 }
    for (let b = 0; b < bars; b++) assert.equal(notes(p, b), notes(p, b + bars * 3))
  }
  const seen = new Set()
  for (let style = 0; style < 5; style++) {
    for (let seed = 0; seed < 100; seed++) seen.add(notes({ engine: 1, style, seed }, 0))
  }
  console.log(`distinct first bars: ${seen.size} of 500`)
  assert.ok(seen.size > 420)
})

test('math engine stays in an audible bass register', () => {
  for (let seed = 0; seed < 100; seed++) {
    for (let bar = 0; bar < 8; bar++) {
      const plan = planBar({ engine: 1, bars: 8, seed, style: seed % 5, harm: 1, root: 4, follow: 0 }, bar)
      for (const n of plan.notes) if (n.on) assert.ok(n.midi >= 24 && n.midi <= 60, `midi ${n.midi}`)
    }
  }
})
