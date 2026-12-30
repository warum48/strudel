import assert from 'node:assert/strict';
import test from 'node:test';
import { core } from './harness.mjs';
import { clearBuses, publishBus } from '../web/cv-bus.js';
import {
  BRAIN_BUS,
  listBrainOwners,
  normalizeBrainEvents,
  publishBrainState,
  readBrainEvents,
  readBrainState,
} from '../web/brain-bus.js';

const barPattern = (state) => core.pure(state);

test('brain bus publishes per-owner state and reads events at a cycle', () => {
  clearBuses();
  const events = [
    { bar: 0, slot: 2, midi: 60, dur: 0.25, vel: 0.9 },
    { bar: 0, slot: 6, midi: 64, dur: 0.25, vel: 0.7 },
  ];
  publishBrainState(BRAIN_BUS, 'aether', barPattern({ bar: 0, owner: 'aether', source: 'aether', brain: 'aether', leader: true, events }), {
    owner: 'aether', source: 'aether', brain: 'aether', leader: true,
  });
  const st = readBrainState(BRAIN_BUS, 0, 'auto');
  assert.equal(st.owner, 'aether');
  assert.deepEqual(readBrainEvents(BRAIN_BUS, 0, 'auto'), events);
  assert.equal(listBrainOwners(BRAIN_BUS).length, 1);
  assert.deepEqual(readBrainEvents(BRAIN_BUS, 0, 'aether'), events);
  assert.deepEqual(readBrainEvents(BRAIN_BUS, 0, 'fm6'), []);
});

test('excludeOwner prevents a lane from listening to itself and priority picks aether', () => {
  clearBuses();
  const a = [{ bar: 0, slot: 0, midi: 60, dur: 0.25, vel: 1 }];
  const b = [{ bar: 0, slot: 4, midi: 67, dur: 0.25, vel: 1 }];
  publishBrainState(BRAIN_BUS, 'fm6', barPattern({ bar: 0, owner: 'fm6', source: 'fm6', brain: 'arp', leader: true, events: a }), {
    owner: 'fm6', source: 'fm6', brain: 'arp', leader: true,
  });
  publishBrainState(BRAIN_BUS, 'aether', barPattern({ bar: 0, owner: 'aether', source: 'aether', brain: 'aether', leader: true, events: b }), {
    owner: 'aether', source: 'aether', brain: 'aether', leader: true,
  });
  assert.deepEqual(readBrainEvents(BRAIN_BUS, 0, 'auto'), b);
  assert.deepEqual(readBrainEvents(BRAIN_BUS, 0, 'auto', { excludeOwner: 'aether' }), a);
  assert.deepEqual(readBrainEvents(BRAIN_BUS, 0, 'fm6'), a);
});

test('normalizeBrainEvents drops malformed events and clamps fields', () => {
  assert.deepEqual(normalizeBrainEvents(null), []);
  const out = normalizeBrainEvents([
    { slot: -5, midi: 60, dur: 0, vel: 9 },
    { slot: 20, midi: 'x' },
    null,
  ]);
  assert.equal(out.length, 1);
  assert.deepEqual(out[0], { bar: 0, slot: 0, midi: 60, dur: 0.01, vel: 2 });
});

test('generic Brain.state is only written by the first owner', () => {
  clearBuses();
  const a = [{ bar: 0, slot: 0, midi: 60, dur: 0.25, vel: 1 }];
  publishBrainState(BRAIN_BUS, 'aether', barPattern({ bar: 0, owner: 'aether', leader: true, events: a }), { owner: 'aether', leader: true });
  publishBrainState(BRAIN_BUS, 'fm6', barPattern({ bar: 0, owner: 'fm6', leader: true, events: [] }), { owner: 'fm6', leader: true });
  publishBus(`${BRAIN_BUS}.custom`, barPattern({ bar: 0, owner: 'custom', leader: false }), { kind: 'brain', owner: 'custom', leader: false });
  assert.deepEqual(readBrainEvents(BRAIN_BUS, 0, 'auto'), a);
});
