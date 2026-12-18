import assert from 'node:assert/strict';
import test from 'node:test';
import { PHRASE, STEPS, degreeToMidi, planBar } from '../web/techno-riff.js';

const BASE = { seed: 7, root: 0, mode: 1, oct: 0, len: 16, span: 9, dens: 0.62, euclid: 0.7, vary: 0.35, turn: 0.6, acc: 0.28 }

const pcsOf = (plan) => plan.notes
  .filter((n) => n.on)
  .map((n) => ((n.midi % 12) + 12) % 12)

test('planBar is deterministic for the same settings', () => {
  const a = planBar(BASE, 3)
  const b = planBar(BASE, 3)
  assert.deepEqual(a.notes, b.notes)
  assert.equal(a.rule, b.rule)
  assert.equal(a.drift, b.drift)
});

test('planBar has 16 steps per bar and defaults to the slider key', () => {
  const plan = planBar(BASE, 0)
  assert.equal(plan.notes.length, STEPS)
  assert.equal(plan.root, 0)
  assert.equal(plan.mode, 1)
  assert.equal(plan.keyAuto, false)
});

test('a key override wins and keeps every note in that scale', () => {
  const plan = planBar(BASE, 0, { root: 9, mode: 3 })
  assert.equal(plan.root, 9)
  assert.equal(plan.modeShort, 'min-pent')
  assert.equal(plan.keyAuto, true)
  const pool = new Set([9, 0, 2, 4, 7]) // A C D E G
  for (const pc of pcsOf(plan)) assert.ok(pool.has(pc), `unexpected pc ${pc}`)
  // detectKey() returns a mode name; planBar should accept it directly
  const named = planBar(BASE, 0, { root: 9, mode: 'pentatonic' })
  assert.deepEqual(named.notes, plan.notes)
  assert.equal(named.keyAuto, true)
});

test('degreeToMidi maps scale degrees into the chosen mode', () => {
  assert.equal(degreeToMidi(0, 9, 0, 3), 45) // A2
  assert.equal(degreeToMidi(1, 9, 0, 3), 48) // C3
  assert.equal(degreeToMidi(5, 9, 0, 3), 57) // A3 (octave of pentatonic)
});

test('bar 1 of every phrase is the theme and later bars can transform', () => {
  const rules = new Set()
  for (let bar = 0; bar < 16; bar++) {
    const plan = planBar(BASE, bar)
    if (bar % PHRASE === 0) assert.equal(plan.rule, 'A')
    rules.add(plan.rule)
  }
  assert.ok(rules.size > 1, 'expected some variation over 16 bars')
});

test('vary = 0 freezes the motif across phrases; vary > 0 drifts', () => {
  const shape = (plan) => plan.notes.map(({ step, slot, on, degree, midi }) => ({ step, slot, on, degree, midi }))
  const frozen = { ...BASE, vary: 0 }
  assert.deepEqual(shape(planBar(frozen, 0)), shape(planBar(frozen, PHRASE)))

  const drifting = { ...BASE, vary: 1 }
  const c = planBar(drifting, 0)
  const d = planBar(drifting, PHRASE)
  assert.ok(d.drift > 0)
  assert.notDeepEqual(shape(c), shape(d))
});

test('dens = 0 produces a silent bar', () => {
  const silent = planBar({ ...BASE, dens: 0 }, 0)
  assert.equal(silent.notes.filter((n) => n.on).length, 0)
});
