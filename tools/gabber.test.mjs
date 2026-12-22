// Hakken Machine: parameter ranges, scene form, plan invariants and helper.
//   npm run test:gabber
import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '@strudel/core';
import * as mini from '@strudel/mini';
import {
  GABBER_PARAMS, DEFAULTS, SCENES, AUTO_FORM, sceneAt, planBar, makeGabber, KICKS, VOICES,
} from '../web/gabber.js';

mini.miniAllStrings();

const allEvents = (plan) => plan.steps.flat();

test('params: defaults inside range, options match the range, cutoff >= 50', () => {
  for (const p of GABBER_PARAMS) {
    assert.ok(p.def >= p.min && p.def <= p.max, p.key);
    if (p.options) assert.equal(p.options.length, p.max - p.min + 1, 'options ' + p.key);
    if (/(^|_)cut$/.test(p.key)) assert.ok(p.min >= 50, p.key);
  }
  assert.equal(new Set(GABBER_PARAMS.map((p) => p.key)).size, GABBER_PARAMS.length);
  assert.equal(GABBER_PARAMS.find((p) => p.key === 'kick_kit').options, KICKS);
  assert.equal(GABBER_PARAMS.find((p) => p.key === 'osc_a').options, VOICES);
  assert.equal(GABBER_PARAMS.find((p) => p.key === 'scene').options, SCENES);
  const lead = GABBER_PARAMS.find((p) => p.key === 'lead_vol');
  const mixB = GABBER_PARAMS.find((p) => p.key === 'mix_b');
  assert.deepEqual([lead.def, lead.max], [1.5, 2]);
  assert.deepEqual([mixB.def, mixB.max], [1.2, 2]);
});

test('params: every knob has a tooltip description and a tip', () => {
  for (const p of GABBER_PARAMS) {
    assert.ok(typeof p.desc === 'string' && p.desc.length > 10, 'desc ' + p.key);
    assert.ok(typeof p.tip === 'string' && p.tip.length > 5, 'tip ' + p.key);
  }
});

test('scene form: manual loops 8 bars, auto walks the whole form and repeats', () => {
  assert.deepEqual(sceneAt(0, 3), { id: 0, pos: 3, len: 8 });
  const total = AUTO_FORM.reduce((a, f) => a + f[1], 0);
  const seen = new Set();
  for (let b = 0; b < total; b++) {
    const s = sceneAt(9, b);
    assert.ok(s.id >= 1 && s.id <= 8, `bar ${b} scene ${s.id}`);
    assert.ok(s.pos < s.len);
    seen.add(s.id);
  }
  assert.deepEqual(sceneAt(9, total), sceneAt(9, 0));
  assert.equal(seen.size, 8, 'every section appears');
});

test('plan: deterministic, silent at vol 0, kick on the quarters', () => {
  const P = { scene: 0, energy: 0.7, seed: 3 };
  assert.deepEqual(planBar(P, 5), planBar(P, 5));
  assert.equal(allEvents(planBar({ ...P, vol: 0 }, 0)).length, 0);
  const plan = planBar(P, 0);
  const kicks = [0, 4, 8, 12].map((i) => plan.steps[i].some((e) => e.duckorbit === 2));
  assert.deepEqual(kicks, [true, true, true, true]);
  assert.deepEqual(planBar({ ...P, kick_pat: 3 }, 0).steps.map((s, i) => (s.some((e) => e.duckorbit === 2) ? i : -1)).filter((i) => i >= 0), [0, 8]);
});

test('stop scene cuts every non-FX layer from step 4', () => {
  const plan = planBar({ scene: 5 }, 0);
  for (let i = 4; i < 16; i++) {
    assert.ok(plan.steps[i].every((e) => e.orbit === 3), `step ${i} kept ${plan.steps[i].map((e) => e.orbit)}`);
  }
  assert.ok(plan.steps[0].length > 0);
});

test('every scene x bar yields finite values and non-negative gains', () => {
  for (let scene = 0; scene <= 9; scene++) {
    for (let bar = 0; bar < 24; bar++) {
      const plan = planBar({ scene, seed: bar % 7, chaos: 0.8, energy: 0.9 }, bar);
      for (const e of allEvents(plan)) {
        assert.ok(e.gain >= 0, `gain ${e.gain}`);
        for (const [k, v] of Object.entries(e)) {
          if (typeof v === 'number') assert.ok(Number.isFinite(v), `${k}=${v}`);
          assert.notEqual(v, undefined, k);
        }
      }
    }
  }
});

test('helper samples each slider once per bar with a span that avoids the tiny-span slow path', () => {
  const g = makeGabber({ core, mini });
  const calls = [];
  const inner = core.pure(0);
  const probe = {
    fmap() { return this; },
    queryArc(a, b) { calls.push([a, b]); return inner.queryArc(a, b); },
  };
  const pat = g({ label: 'gab.machine', scene: 0, seed: probe });
  pat.queryArc(0, 2);
  assert.equal(calls.length, 2, 'seed sampled once per bar');
  for (const [a, b] of calls) assert.ok(b - a >= 9e-5, `span ${b - a} must not hit 1e-6`);
});

test('helper: labelled haps with long clips, live scene slider', () => {
  const g = makeGabber({ core, mini });
  assert.equal(g.params, GABBER_PARAMS);
  const pat = g({ label: 'gab.machine', scene: 0, energy: 0.8 });
  const haps = pat.queryArc(0, 4);
  assert.ok(haps.length > 20, `haps ${haps.length}`);
  for (const h of haps) {
    assert.equal(h.value.label, 'gab.machine');
    assert.ok(Number.isFinite(h.value.gain) && h.value.gain >= 0);
    assert.ok(h.whole.begin.valueOf() >= 0 && h.whole.end.valueOf() <= 4 + 1e-9);
  }
  assert.ok(haps.some((h) => h.value.duckorbit === 2));
  const live = core.signal((t) => (t < 2 ? 0 : 5)); // manual -> stop
  const late = g({ scene: live }).queryArc(2, 4).filter((h) => h.hasOnset());
  assert.ok(late.length > 0);
  assert.ok(late.every((h) => h.whole.begin.valueOf() >= 2));
});
