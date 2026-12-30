import assert from 'node:assert/strict';
import test from 'node:test';
import { core } from './harness.mjs';
import { execute, makeContext, wrapLabels } from './harness.mjs';
import { clearBuses, readBus, listBuses } from '../web/cv-bus.js';
import { BRAIN_BUS, publishBrainState } from '../web/brain-bus.js';
import { FM6_DEFAULTS } from '../web/fm6-params.js';
import { planArpBar, planBrain } from '../web/fm6-brains.js';

function runTrack(code) {
  const pats = [];
  const ctx = makeContext(pats);
  execute(ctx, wrapLabels(code), 'probe');
  return pats;
}

const notesOf = (pat, cycle = 0) => pat
  .queryArc(cycle, cycle + 1)
  .filter((h) => h.hasOnset())
  .map((h) => h.value.note);

const eventsOf = (pat, cycle = 0) => pat
  .queryArc(cycle, cycle + 1)
  .filter((h) => h.hasOnset());

test('fm6Synth plans the expected note count for every brain', () => {
  const expected = { 1: 9, 2: 11, 3: 12, 4: 4 };
  for (const [brain, count] of Object.entries(expected)) {
    const pats = runTrack(`setcpm(130/4)\n$: fm6Synth({ label: 'fm6.main', brain: ${brain} })`);
    const haps = eventsOf(pats[0]);
    assert.equal(haps.length, count, `brain ${brain}`);
    assert.ok(haps.every((h) => h.value.s === 'fm6wasm'));
    assert.ok(haps.every((h) => h.value.fmFlat.length === 154));
    assert.ok(haps.every((h) => h.value.gain > 0));
  }
  for (const brain of [0, 5]) {
    const pats = runTrack(`setcpm(130/4)\n$: fm6Synth({ label: 'fm6.main', brain: ${brain} })`);
    assert.equal(eventsOf(pats[0]).length, 0, `brain ${brain} without a bus`);
  }
});

test('slider-wrapped FM6 publishes Brain, Harmony and Jazz buses', () => {
  const pats = runTrack(`setcpm(130/4)
$: fm6Synth({
  label: 'fm6.jazz',
  brain: slider(3, 0, 5, 1),
  jazz_root: slider(3, 0, 11, 1),
  jazz_follow: slider(0, 0, 1, 1),
})`);
  const buses = listBuses();
  assert.ok(buses.includes('Brain.fm6.jazz'));
  assert.ok(buses.includes('Brain.state'));
  assert.ok(buses.includes('Harmony.state'));
  assert.ok(buses.includes('Jazz.state'));
  assert.ok(buses.includes('Jazz.mood'));
  const jazz = readBus('Jazz.state', 0);
  assert.equal(jazz.root, 3);
  assert.ok(Array.isArray(jazz.chord.pcs) && jazz.chord.pcs.length >= 4);
  assert.ok(jazz.chord.pcs.includes(3));
  assert.equal(readBus('Harmony.state', 0).key.root, 3);
  assert.equal(readBus('Brain.fm6.jazz', 0).events.length, eventsOf(pats[0]).length);
});

test('chord and overlapping notes are gain-normalised by local voice load', () => {
  const pats = runTrack(`setcpm(130/4)\n$: fm6Synth({ label: 'fm6.main', brain: 3 })`);
  const haps = eventsOf(pats[0]);
  // Four chord tones at slot 0 -> each gets 1/sqrt(4) of the single-voice gain.
  assert.ok(Math.abs(haps[0].value.gain - 0.75 * 0.9 * 0.5) < 1e-9, `gain ${haps[0].value.gain}`);
  // A lone arp note keeps the full lane gain.
  const arp = runTrack(`setcpm(130/4)\n$: fm6Synth({ label: 'fm6.main', brain: 1 })`);
  assert.ok(Math.abs(eventsOf(arp[0])[0].value.gain - 0.75 * 0.9) < 1e-9);
});

test('FM6 FX sliders land on the superdough controls', () => {
  const pats = runTrack(`setcpm(130/4)
$: fm6Synth({
  label: 'fm6.main', vol: 0.5, brain: 1,
  cut: 1234, room: 0.4, dly: 0.2, dlytime: 0.3, dlyfb: 0.5,
})`);
  const v = eventsOf(pats[0])[0].value;
  assert.equal(v.cutoff, 1234);
  assert.equal(v.room, 0.4);
  assert.equal(v.delay, 0.2);
  assert.equal(v.delaytime, 0.3);
  assert.equal(v.delayfeedback, 0.5);
  assert.equal(v.label, 'fm6.main');
});

test('Listen maps owner choices and re-voices exact notes', () => {
  clearBuses();
  const pats = [];
  const ctx = makeContext(pats);
  publishBrainState(BRAIN_BUS, 'aether', core.pure({
    bar: 0, owner: 'aether', source: 'aether', brain: 'aether', leader: true,
    events: [
      { bar: 0, slot: 0, midi: 60, dur: 0.25, vel: 1 },
      { bar: 0, slot: 4, midi: 64, dur: 0.25, vel: 1 },
    ],
  }), { owner: 'aether', source: 'aether', brain: 'aether', leader: true });
  execute(ctx, wrapLabels(`setcpm(130/4)
$: fm6Synth({ label: 'fm6.listen', brain: 5, listen_owner: 1, listen_oct: 1 })`), 'probe');
  assert.deepEqual(notesOf(pats[0]), [72, 76]);

  const twoLanes = runTrack(`setcpm(130/4)
$: fm6Synth({ label: 'fm6.lead', brain: 1, arp_root: 2 })
$: fm6Synth({ label: 'fm6.listen', brain: 5, listen_owner: 2, listen_oct: 1 })`);
  assert.equal(notesOf(twoLanes[1]).length, notesOf(twoLanes[0]).length);
  assert.deepEqual(notesOf(twoLanes[1]), notesOf(twoLanes[0]).map((n) => n + 12));
  assert.ok(listBuses().includes('Brain.fm6.lead'));

  const riff = runTrack(`setcpm(130/4)
$: fm6Synth({ label: 'fm6.lead', brain: 2, riff_root: 2 })
$: fm6Synth({ label: 'fm6.byRiff', brain: 5, listen_owner: 4 })
$: fm6Synth({ label: 'fm6.byArp', brain: 5, listen_owner: 3 })`);
  assert.equal(notesOf(riff[1]).length, notesOf(riff[0]).length);
  assert.equal(notesOf(riff[2]).length, 0);
});

test('jazz_follow follows the leader root and scale', () => {
  const pats = runTrack(`setcpm(130/4)
$: fm6Synth({ label: 'fm6.lead', brain: 2, riff_root: 2, riff_mode: 2 })
$: fm6Synth({ label: 'fm6.follow', brain: 1, arp_root: 0, arp_scale: 0, jazz_follow: 1 })`);
  const harmony = readBus('Harmony.state', 0);
  assert.equal(harmony.owner, 'fm6.lead');
  assert.equal(harmony.key.root, 2);
  assert.equal(harmony.key.mode, 'dorian');
  const followed = planArpBar({ ...FM6_DEFAULTS, arp_root: 2, arp_scale: 1 }, 0);
  assert.deepEqual(notesOf(pats[1]), followed.map((e) => e.midi));
  assert.notDeepEqual(notesOf(pats[1]), planBrain('arp', FM6_DEFAULTS, 0).map((e) => e.midi));
});
