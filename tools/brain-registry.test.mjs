import assert from 'node:assert/strict';
import test from 'node:test';
import { makeContext, execute, wrapLabels } from './harness.mjs';
import { clearBuses, listBuses, readBus } from '../web/cv-bus.js';
import {
  BRAIN_IDS,
  BRAIN_OPTIONS,
  BRAIN_PARAMS,
  brainEvents,
  brainIdOf,
  brainParamsFor,
  paramVisibleForBrain,
} from '../web/brain-registry.js';
import { planArpBar, planRiffBar } from '../web/brain-registry.js';
import { TECHNO_RIFF_PARAMS, RIFF_BRAIN_RENAME, planBar } from '../web/techno-riff.js';
import { BRAIN_DEFAULTS } from '../web/fm6-brains.js';

function runTrack(code) {
  const pats = [];
  const ctx = makeContext(pats);
  execute(ctx, wrapLabels(code), 'probe');
  return pats;
}

const eventsOf = (pat, cycle = 0) => pat
  .queryArc(cycle, cycle + 1)
  .filter((h) => h.hasOnset());

const notesOf = (pat, cycle = 0) => eventsOf(pat, cycle).map((h) => h.value.note);

test('registry order and slider mapping stay stable', () => {
  assert.deepEqual(BRAIN_IDS, ['off', 'arp', 'riff', 'jazzPad', 'jazzSolo', 'listen']);
  assert.deepEqual(BRAIN_OPTIONS, ['Off', 'Arp', 'Riff', 'Jazz Pad', 'Jazz Solo', 'Listen']);
  assert.equal(brainIdOf(0), 'off');
  assert.equal(brainIdOf(1), 'arp');
  assert.equal(brainIdOf(2), 'riff');
  assert.equal(brainIdOf(5), 'listen');
  assert.equal(brainIdOf(undefined, 'riff'), 'riff');
  assert.equal(brainIdOf(99), 'listen');
});

test('brainParamsFor renames canonical keys and keeps brain ownership', () => {
  const params = brainParamsFor({ rename: RIFF_BRAIN_RENAME, defaultBrain: 'riff' });
  const byKey = Object.fromEntries(params.map((p) => [p.key, p]));
  assert.equal(params[0].key, 'brain');
  assert.equal(params[0].def, 2); // Riff index
  assert.deepEqual(params[0].options, BRAIN_OPTIONS);
  assert.equal(byKey.root.canonical, 'riff_root');
  assert.equal(byKey.root.brain, 'riff');
  assert.equal(byKey.arp_root.brain, 'arp');
  assert.equal(byKey.listen_owner.brain, 'listen');
  assert.equal(byKey.jazz_root.brains.length, 2);
  assert.equal(paramVisibleForBrain(byKey.arp_root, 'arp'), true);
  assert.equal(paramVisibleForBrain(byKey.arp_root, 'riff'), false);
  assert.equal(paramVisibleForBrain(byKey.jazz_root, 'jazzPad'), true);
  assert.equal(paramVisibleForBrain(byKey.jazz_root, 'jazzSolo'), true);
  assert.equal(paramVisibleForBrain(byKey.jazz_root, 'arp'), false);
  assert.equal(paramVisibleForBrain(byKey.brain, 'off'), true);
  // every non-selector canonical param names its owner
  for (const p of BRAIN_PARAMS) {
    if (p.key === 'brain') continue;
    assert.ok(p.brain || (Array.isArray(p.brains) && p.brains.length), p.key);
  }
});

test('brainEvents dispatches by id with canonical params', () => {
  const arp = brainEvents('arp', BRAIN_DEFAULTS, 0, {});
  assert.deepEqual(arp, planArpBar(BRAIN_DEFAULTS, 0));
  const riff = brainEvents('riff', { ...BRAIN_DEFAULTS, riff_seed: 11, riff_dens: 0.7 }, 5, {});
  assert.deepEqual(riff, planRiffBar({ ...BRAIN_DEFAULTS, riff_seed: 11, riff_dens: 0.7 }, 5));
  assert.deepEqual(brainEvents('off', BRAIN_DEFAULTS, 0, {}), []);
  assert.deepEqual(brainEvents('listen', BRAIN_DEFAULTS, 0, {}), []);
});

test('technoRiff shell: brain selector, legacy default and arp brain', () => {
  const brainParam = TECHNO_RIFF_PARAMS.find((p) => p.key === 'brain');
  assert.ok(brainParam, 'technoRiff manifest has a brain param');
  assert.equal(brainParam.def, 2); // Riff
  assert.deepEqual(brainParam.options, BRAIN_OPTIONS);
  // legacy track without a brain slider still plays the Riff brain
  const legacy = runTrack(`setcpm(130/4)\n$: technoRiff({ label: 'riff.riff', voice: 'stock', seed: 7 })`);
  const expected = planBar({ seed: 7 }, 0).notes.filter((n) => n.on).map((n) => n.midi);
  assert.deepEqual(notesOf(legacy[0]), expected);
  // brain 1 = Arp
  const arp = runTrack(`setcpm(130/4)\n$: technoRiff({ label: 'riff.riff', brain: 1, arp_root: 2, arp_dens: 0.5 })`);
  const arpExp = planArpBar({ ...BRAIN_DEFAULTS, arp_root: 2, arp_dens: 0.5 }, 0).map((e) => e.midi);
  assert.deepEqual(notesOf(arp[0]), arpExp);
  // brain 0 = Off
  const off = runTrack(`setcpm(130/4)\n$: technoRiff({ label: 'riff.riff', brain: 0 })`);
  assert.equal(eventsOf(off[0]).length, 0);
});

test('technoRiff publishes Brain bus and Listen re-voices it', () => {
  clearBuses();
  const two = runTrack(`setcpm(130/4)
$: technoRiff({ label: 'riff.lead', brain: 1, arp_root: 2 })
$: technoRiff({ label: 'riff.listen', brain: 5, listen_owner: 3, listen_oct: 1 })`);
  assert.ok(listBuses().includes('Brain.riff.lead'));
  const lead = notesOf(two[0]);
  assert.ok(lead.length > 0);
  assert.deepEqual(notesOf(two[1]), lead.map((n) => n + 12));
  assert.equal(readBus('Brain.riff.lead', 0).brain, 'arp');
});

test('technoRiff shell can drive the FM6 voice kit', () => {
  const pats = runTrack(`setcpm(130/4)\n$: technoRiff({ label: 'riff.fm6', voice: 'fm6', seed: 3 })`);
  const haps = eventsOf(pats[0]);
  assert.ok(haps.length > 0);
  assert.ok(haps.every((h) => h.value.s === 'fm6wasm'));
  assert.ok(haps.every((h) => Array.isArray(h.value.fmFlat) && h.value.fmFlat.length === 154));
  assert.ok(haps.every((h) => h.value.gain > 0 && h.value.fmGate > 0));
});

test('jazz pad brain plays chords through the technoRiff voice', () => {
  const pats = runTrack(`setcpm(130/4)\n$: technoRiff({ label: 'riff.jazz', brain: 3 })`);
  const haps = eventsOf(pats[0]);
  assert.ok(haps.length > 4);
  // at least one slot carries more than one note (a chord)
  const byCycle = new Map();
  for (const h of haps) {
    const k = h.whole.begin.valueOf();
    byCycle.set(k, (byCycle.get(k) || 0) + 1);
  }
  assert.ok([...byCycle.values()].some((n) => n > 1));
});
