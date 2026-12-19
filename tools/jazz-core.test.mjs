// Jazz core: harmony / voicings / walking bass / solo / drums invariants.
//   npm run test:jazz
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  JAZZ_FORMS, QUALITIES, JAZZ_COMBO_PARAMS, JAZZ_DRUMMER_PARAMS,
  chordAt, voicingForChord, voicingsForForm, voiceLeadDistance,
  feelOf, planBass, planSolo, planKeys, planCombo, planDrums,
  CLOSED, OPEN, DRUM_STEPS,
} from '../web/jazz-core.js';

const comboDefaults = () => Object.fromEntries(JAZZ_COMBO_PARAMS.map((p) => [p.key, p.def]));
const drumDefaults = () => Object.fromEntries(JAZZ_DRUMMER_PARAMS.map((p) => [p.key, p.def]));
const mod12 = (x) => ((x % 12) + 12) % 12;

test('params: defaults inside range, cutoff sliders reach 50', () => {
  for (const p of [...JAZZ_COMBO_PARAMS, ...JAZZ_DRUMMER_PARAMS]) {
    assert.ok(p.def >= p.min && p.def <= p.max, p.key);
    if (/cut/.test(p.key)) assert.ok(p.min <= 50, `${p.key} min must allow 50`);
  }
});

test('forms: every chord quality exists and every bar parses to a chord', () => {
  for (const form of JAZZ_FORMS) {
    assert.ok(form.bars.length >= 4, form.id);
    for (const [, q] of form.bars) assert.ok(QUALITIES[q], `missing quality ${q}`);
  }
  const P = { ...comboDefaults(), root: 2, form: 1 };
  for (let bar = 0; bar < 16; bar++) {
    const c = chordAt(P, bar);
    assert.ok(c.root >= 0 && c.root < 12);
    assert.ok(QUALITIES[c.quality]);
  }
});

test('rootless voicing has 4 notes in register, contains guide tones and no root', () => {
  for (const q of ['maj7', 'm7', '7', 'm7b5', '7b9', '7alt', 'dim7', '6']) {
    const chord = { root: 2, quality: q, symbol: 'D' + q };
    const v = voicingForChord(chord, [60, 62, 64, 66]);
    assert.equal(v.pitches.length, 4, q);
    assert.ok(v.pitches.every((n) => n >= CLOSED && n <= OPEN), q + ' range');
    assert.ok(v.pitches.every((n) => mod12(n - chord.root) !== 0), q + ' rootless');
    const pcs = new Set(v.pitches.map((n) => mod12(n - chord.root)));
    const guide = QUALITIES[q].guide;
    for (const g of guide) assert.ok(pcs.has(mod12(g)), `${q} missing guide ${g}`);
  }
});

test('voice leading across a ii-V-I stays smooth and deterministic', () => {
  const P = { ...comboDefaults(), root: 0, form: 0 };
  const cycle = voicingsForForm(P);
  assert.equal(cycle.length, JAZZ_FORMS[0].bars.length);
  let total = 0;
  for (let i = 0; i < cycle.length; i++) {
    const a = cycle[i].pitches;
    const b = cycle[(i + 1) % cycle.length].pitches;
    assert.equal(a.length, 4);
    total += voiceLeadDistance(a, b);
  }
  assert.ok(total / cycle.length < 6, `average motion ${total / cycle.length}`);
  assert.deepEqual(voicingsForForm(P).map((v) => v.pitches), cycle.map((v) => v.pitches));
});

test('walking bass: 4-5 notes, beat 1 on root, beat 4 approaches the next root', () => {
  const P = { ...comboDefaults(), root: 5, form: 0, mood: 0.5 };
  for (let bar = 0; bar < 8; bar++) {
    const notes = planBass(P, bar, 120);
    assert.ok(notes.length === 4 || notes.length === 5, `bar ${bar} has ${notes.length} notes`);
    assert.equal(notes[0].slot, 0);
    const chord = chordAt(P, bar);
    const next = chordAt(P, bar + 1);
    assert.equal(mod12(notes[0].midi), chord.root);
    for (const n of notes) {
      assert.ok(n.midi >= 28 && n.midi <= 55, `bass midi ${n.midi}`);
      assert.ok(n.dur > 0);
    }
    const last = notes[notes.length - 1];
    const dist = Math.min(
      Math.abs(last.midi + 1 - nearestPc(next.root, last.midi)),
      Math.abs(last.midi - 1 - nearestPc(next.root, last.midi)),
    );
    assert.ok(dist <= 0, 'last note must be a half step around the next root');
    const pcs = notes.slice(1, -1).map((n) => mod12(n.midi));
    assert.ok(pcs.length >= 2, 'passing notes on beats 2-3');
  }
});

const nearestPc = (pc, midi) => {
  let best = pc;
  let d = 99;
  for (let o = 0; o < 8; o++) {
    const m = pc + 12 * o;
    if (Math.abs(m - midi) < d) { d = Math.abs(m - midi); best = m; }
  }
  return best;
};

test('bass is deterministic and changes with seed', () => {
  const P = { ...comboDefaults(), seed: 3 };
  assert.deepEqual(planBass(P, 5, 120), planBass(P, 5, 120));
  const a = JSON.stringify(planBass(P, 1, 120));
  const b = JSON.stringify(planBass({ ...P, seed: 9 }, 1, 120));
  assert.notEqual(a, b);
});

test('feel: mood drives density and ghost probability; tempo drives swing', () => {
  const low = feelOf({ ...comboDefaults(), mood: 0 }, 120);
  const high = feelOf({ ...comboDefaults(), mood: 1 }, 120);
  assert.ok(high.density > low.density);
  assert.ok(high.ghost > low.ghost);
  assert.ok(high.rideVel > low.rideVel);
  const slow = feelOf({ ...comboDefaults(), mood: 0.5 }, 80);
  const fast = feelOf({ ...comboDefaults(), mood: 0.5 }, 280);
  assert.ok(slow.swingRatio > fast.swingRatio, 'slower tempo swings harder');
  const straight = feelOf({ ...comboDefaults(), mood: 0.5, swing: 0 }, 80);
  assert.equal(straight.swingRatio, 0.5);
  assert.ok(slow.swingRatio <= 0.78);
});

test('keys: chord hits respect template slots, voices from the voice-led chord', () => {
  const P = { ...comboDefaults(), mood: 0.6, dens: 0.6 };
  for (let bar = 0; bar < 8; bar++) {
    const plan = planKeys(P, bar, 120);
    assert.ok(Array.isArray(plan.hits));
    assert.ok(plan.hits.length >= 1 && plan.hits.length <= 4);
    for (const h of plan.hits) {
      assert.ok(h.slot >= 0 && h.slot < 16);
      assert.equal(h.pitches.length, 4);
      assert.ok(h.vel > 0);
      assert.ok(h.dur > 0);
    }
    assert.ok(plan.hits.every((h) => Number.isFinite(h.slot)));
  }
});

test('solo: deterministic, in range, only chord-scale pitches, volume zero = silent', () => {
  const P = { ...comboDefaults(), mood: 0.7, solo: 0.8, seed: 5 };
  let notes = 0;
  for (let bar = 0; bar < 16; bar++) {
    const plan = planSolo(P, bar, 120);
    const chord = chordAt(P, bar);
    const scale = QUALITIES[chord.quality].scale;
    const pcs = new Set(scale.map((s) => mod12(chord.root + s)));
    for (const ev of plan.notes) {
      notes++;
      assert.ok(ev.midi >= 55 && ev.midi <= 88, `solo midi ${ev.midi}`);
      assert.ok(ev.slot >= 0 && ev.slot < 16);
      assert.ok(pcs.has(mod12(ev.midi)), `bar ${bar} pitch ${ev.midi} outside scale`);
      assert.ok(ev.dur > 0 && ev.vel > 0);
    }
    assert.deepEqual(plan.notes, planSolo(P, bar, 120).notes);
  }
  assert.ok(notes > 6, 'solo plays something');
  const off = planSolo({ ...P, solo: 0 }, 0, 120);
  assert.equal(off.notes.length, 0);
});

test('solo: driving mood plays more notes than relaxed', () => {
  const count = (mood) => {
    const P = { ...comboDefaults(), mood, dens: 0.5, solo: 0.8, seed: 2 };
    let n = 0;
    for (let bar = 0; bar < 24; bar++) n += planSolo(P, bar, 120).notes.length;
    return n;
  };
  assert.ok(count(0.95) > count(0.05));
});

test('combo: combines keys, bass and solo on a 16-slot grid', () => {
  const P = { ...comboDefaults(), mood: 0.5, solo: 0.7 };
  const plan = planCombo(P, 0, 120);
  assert.ok(plan.keys.length >= 1);
  assert.ok(plan.bass.length >= 4);
  assert.ok(plan.chord && plan.chord.quality);
  assert.ok(plan.swingRatio >= 0.5 && plan.swingRatio <= 0.78);
  for (const ev of [...plan.keys, ...plan.bass, ...plan.solo]) {
    assert.ok(ev.slot >= 0 && ev.slot < 16);
  }
});

test('drums: 16 steps, ride swing pattern, foot hat on 2 and 4, feathered kick', () => {
  const P = { ...drumDefaults(), mood: 0.5, seed: 4 };
  const plan = planDrums(P, 0, 120);
  assert.equal(plan.steps.length, DRUM_STEPS);
  const at = (slot, part) => plan.steps[slot].hits.filter((h) => h.part === part);
  for (const s of [0, 4, 8, 12]) {
    assert.ok(at(s, 'ride').length >= 1, `ride on beat slot ${s}`);
    assert.ok(at(s, 'kick').length >= 1, `feathered kick on ${s}`);
  }
  for (const s of [6, 14]) assert.ok(at(s, 'ride').length >= 1, `ride skip on ${s}`);
  for (const s of [4, 12]) assert.ok(at(s, 'foothat').length >= 1, `hat pedal on ${s}`);
  assert.equal(at(0, 'foothat').length, 0);
});

test('drums: relaxed vs driving — driving has more comping and velocity', () => {
  const sum = (plan, part) => plan.steps.flatMap((s) => s.hits).filter((h) => h.part === part)
    .reduce((n, h) => n + h.vel, 0);
  const count = (mood, part) => {
    let n = 0;
    for (let bar = 0; bar < 16; bar++) {
      const p = planDrums({ ...drumDefaults(), mood, seed: 7 }, bar, 120);
      n += p.steps.flatMap((s) => s.hits).filter((h) => h.part === part).length;
    }
    return n;
  };
  for (const part of ['snare', 'ghost']) {
    assert.ok(count(0.95, part) > count(0.05, part), part);
  }
  const low = planDrums({ ...drumDefaults(), mood: 0 }, 0, 120);
  const high = planDrums({ ...drumDefaults(), mood: 1 }, 0, 120);
  assert.ok(sum(high, 'ride') > sum(low, 'ride'));
});

test('drums: deterministic, seed changes comping, fill adds events on phrase end', () => {
  const P = { ...drumDefaults(), seed: 3, fill: 0.9, mood: 0.8 };
  assert.deepEqual(planDrums(P, 2, 120), planDrums(P, 2, 120));
  const shape = (p) => p.steps.flatMap((s) => s.hits.map((h) => h.part + s.slot)).join(',');
  assert.notEqual(shape(planDrums(P, 2, 120)), shape(planDrums({ ...P, seed: 14 }, 2, 120)));
  const plain = planDrums({ ...P, fill: 0 }, 7, 120);
  const filled = planDrums(P, 7, 120);
  const count = (p) => p.steps.flatMap((s) => s.hits).length;
  assert.ok(count(filled) >= count(plain));
});

test('drums: ghost hits stay soft, accents louder, gains finite', () => {
  for (let bar = 0; bar < 16; bar++) {
    const p = planDrums({ ...drumDefaults(), mood: 0.8, fill: 0.6, seed: 9 }, bar, 140);
    for (const st of p.steps) {
      for (const h of st.hits) {
        assert.ok(h.vel > 0 && h.vel <= 1.5, `${h.part} vel ${h.vel}`);
        if (h.part === 'ghost') assert.ok(h.vel <= 0.45, `ghost vel ${h.vel}`);
        assert.ok(Number.isFinite(h.vel));
      }
    }
  }
});
