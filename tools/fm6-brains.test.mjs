import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BRAIN_DEFAULTS,
  BRAIN_IDS,
  BRAIN_OPTIONS,
  BRAIN_PARAMS,
  DEFAULT_BRAIN,
  planArpBar,
  planBrain,
  planJazzPadBar,
  planJazzSoloBar,
  planRiffBar,
} from '../web/fm6-brains.js';
import { planBar as riffPlanBar, SCALES as RIFF_SCALES } from '../web/techno-riff.js';
import { planKeys, planSolo } from '../web/jazz-core.js';

const P = (extra = {}) => ({ ...BRAIN_DEFAULTS, ...extra });

test('brain registry: arp default, off/arp/riff/jazzPad/jazzSolo/listen', () => {
  assert.deepEqual(BRAIN_IDS, ['off', 'arp', 'riff', 'jazzPad', 'jazzSolo', 'listen']);
  assert.deepEqual(BRAIN_OPTIONS, ['Off', 'Arp', 'Riff', 'Jazz Pad', 'Jazz Solo', 'Listen']);
  assert.equal(DEFAULT_BRAIN, 'arp');
  assert.equal(BRAIN_PARAMS[0].key, 'brain');
  assert.equal(BRAIN_PARAMS[0].def, 1);
  assert.deepEqual(BRAIN_PARAMS[0].options, BRAIN_OPTIONS);
});

test('off and listen emit no planned events; unknown brains stay silent', () => {
  assert.deepEqual(planBrain('off', P(), 0), []);
  assert.deepEqual(planBrain('listen', P(), 0), []);
  assert.deepEqual(planBrain('nope', P(), 0), []);
});

test('arp is deterministic, 16th-step normalized and gated by density', () => {
  const a = planArpBar(P(), 3);
  const b = planArpBar(P(), 3);
  assert.deepEqual(a, b);
  assert.ok(a.length > 0);
  assert.ok(a.every((e) => e.slot >= 0 && e.slot < 16 && e.dur > 0 && e.vel > 0 && Number.isFinite(e.midi)));
  assert.deepEqual(planArpBar(P({ arp_dens: 0 }), 3), []);
  assert.notDeepEqual(planArpBar(P(), 0), planArpBar(P(), 1));
});

test('riff adapter mirrors techno-riff planBar', () => {
  const p = P({ riff_dens: 0.7, riff_seed: 11 });
  const out = planRiffBar(p, 5);
  const direct = riffPlanBar({
    root: 0, mode: 1, oct: 0, dens: 0.7, len: 16, seed: 11, span: 9,
    euclid: 0.7, leap: 0.35, anchor: 0.6, vary: 0.35, turn: 0.6, acc: 0.28, follow: 0,
  }, 5);
  const on = direct.notes.filter((n) => n.on);
  assert.equal(out.length, on.length);
  for (let i = 0; i < out.length; i++) {
    assert.equal(out[i].slot, on[i].step);
    assert.equal(out[i].midi, on[i].midi);
    assert.equal(out[i].vel, on[i].acc ? 1 : 0.78);
  }
  assert.ok(RIFF_SCALES.length > 1);
});

test('jazz pad and solo adapters mirror planKeys / planSolo', () => {
  const p = P({ jazz_root: 3, jazz_seed: 34 });
  const pad = planJazzPadBar(p, 2);
  const keys = planKeys({
    root: 3, form: 1, mood: 0.55, dens: 0.75, spice: 0.25, swing: 0.535,
    half: 0, seed: 34, voicing: 4, solo: 0.79, follow: 0,
  }, 2, 120);
  const oct = -1 * 12;
  const expectedPad = keys.hits.flatMap((hit) => hit.pitches.map((midi) => ({
    slot: hit.slot, midi: midi + oct, dur: Math.max(0.05, hit.dur / 4), vel: hit.vel,
  })));
  assert.deepEqual(pad, expectedPad);
  assert.ok(pad.length > 0);

  const solo = planJazzSoloBar(p, 2);
  const soloPlan = planSolo({
    root: 3, form: 1, mood: 0.55, dens: 0.75, spice: 0.25, swing: 0.535,
    half: 0, seed: 34, voicing: 4, solo: 0.79, follow: 0,
  }, 2, 120);
  assert.equal(solo.length, soloPlan.notes.length);
  assert.ok(solo.every((e) => e.slot >= 0 && e.slot < 16 && e.dur > 0));
});

test('brain params are prefixed, grouped under Brain and valid', () => {
  const keys = BRAIN_PARAMS.map((p) => p.key);
  assert.equal(new Set(keys).size, keys.length);
  for (const p of BRAIN_PARAMS) {
    assert.ok(p.min <= p.def && p.def <= p.max, p.key);
    if (p.key === 'brain' || p.key === 'jazz_follow') {
      assert.equal(p.group, 'Brain');
      continue;
    }
    assert.match(p.key, /^(arp|riff|jazz|listen)_/);
    assert.equal(p.parent, 'Brain');
    assert.ok(p.group && p.group !== 'Brain');
    // Every brain-owned param names the brain(s) it belongs to, so the panel
    // can hide it when another brain is active.
    assert.ok(p.brain || (Array.isArray(p.brains) && p.brains.length), p.key);
  }
});
