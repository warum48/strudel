// Composer registry + election + session key.
//   node --test tools/composer-election.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '@strudel/core';
import * as mini from '@strudel/mini';
import { clearBuses, readBus, getBus } from '../web/cv-bus.js';
import { COMPOSER_HINTS } from '../web/composer-model.js';
import { FOLLOW_DEPTH, followDepth } from '../web/harmony-bus.js';
import { scanComposerCalls, electLeader, shouldLead, resolveMachineKey, resolveLeaderKey } from '../web/composer-election.js';
import {
  setExplicitKey, clearExplicitKey, readStickyKey, rememberLeaderKey,
  clearStickyKey, resetSessionKey, leaderOverrideKey, keyLabel,
} from '../web/session-key.js';
import { resolveTrackKey } from '../web/key-detect.js';

mini.miniAllStrings();

const withHost = (src, fn) => {
  const prev = globalThis.strudelMirror;
  globalThis.strudelMirror = { getCode: () => src };
  try { return fn(); } finally {
    if (prev === undefined) delete globalThis.strudelMirror;
    else globalThis.strudelMirror = prev;
  }
};

const track = (body) => `// test track\nsetcpm(120/4)\n${body}\n`;

test('registry: follow depth and helper list come from COMPOSER_HINTS', () => {
  assert.equal(FOLLOW_DEPTH.aetherPads, 'chord');
  assert.equal(FOLLOW_DEPTH.technoRiff, 'root');
  assert.equal(FOLLOW_DEPTH.akkordMachine, 'root');
  assert.equal(FOLLOW_DEPTH.gabber, 'root');
  assert.equal(FOLLOW_DEPTH.psy, 'root');
  assert.equal(FOLLOW_DEPTH.technoPhrase, 'root');
  assert.equal(FOLLOW_DEPTH.jazzDrummer, 'feel');
  assert.equal(followDepth('nope'), 'key');
  // every canFollow entry has a depth
  for (const [call, h] of Object.entries(COMPOSER_HINTS)) {
    if (h.canFollow) assert.ok(h.depth, `${call} has a follow depth`);
  }
});

test('registry: election metadata is complete and ordered', () => {
  assert.equal(COMPOSER_HINTS.akkordMachine.canLead, true);
  assert.equal(COMPOSER_HINTS.akkordMachine.tier, 1);
  assert.ok(COMPOSER_HINTS.akkordMachine.priority < COMPOSER_HINTS.aetherPads.priority);
  assert.equal(COMPOSER_HINTS.technoRiff.tier, 2);
  assert.equal(COMPOSER_HINTS.gabber.tier, 3);
  assert.equal(COMPOSER_HINTS.idmDrummer.tier, 0);
  for (const [call, h] of Object.entries(COMPOSER_HINTS)) {
    assert.ok(Number.isFinite(h.tier), `${call} has a tier`);
    assert.ok(Number.isFinite(h.priority), `${call} has a priority`);
  }
});

test('scanComposerCalls reads helper calls and their harmonyRole sliders', () => {
  const src = track(`
$: akkordMachine({
  label: 'akkord.machine',
  vol: slider(0.68, 0, 1.5, 0.01),
})
$: aetherPads({
  label: 'aether.pads',
  harmonyRole: slider(0, 0, 3, 1),
})
$: idmDrummer({ label: 'idm.drums' })
`);
  const calls = scanComposerCalls(src);
  assert.deepEqual(calls.map((c) => [c.call, c.role]), [
    ['akkordMachine', 'auto'],
    ['aetherPads', 'auto'],
    ['idmDrummer', 'follow'],
  ]);
});

test('election: Akkord beats Aether, explicit Lead beats Auto, tier 2 leads alone', () => {
  const both = track(`
$: aetherPads({ label: 'aether.pads', harmonyRole: slider(0, 0, 3, 1) })
$: akkordMachine({ label: 'akkord.machine' })
`);
  assert.equal(electLeader({ selfCall: 'aetherPads', src: both }).call, 'akkordMachine');
  assert.equal(electLeader({ selfCall: 'akkordMachine', src: both }).call, 'akkordMachine');
  assert.equal(shouldLead({ selfCall: 'akkordMachine', role: 0, src: both }), true);
  assert.equal(shouldLead({ selfCall: 'aetherPads', role: 0, src: both }), false);

  // Order does not matter: Aether first, Akkord appended later still wins.
  const aetherFirst = track(`
$: aetherPads({ label: 'aether.pads', harmonyRole: slider(0, 0, 3, 1) })
$: akkordMachine({ label: 'akkord.machine' })
`);
  assert.equal(electLeader({ selfCall: 'aetherPads', src: aetherFirst }).call, 'akkordMachine');
  assert.equal(shouldLead({ selfCall: 'aetherPads', role: 0, src: aetherFirst }), false);
  assert.equal(shouldLead({ selfCall: 'akkordMachine', role: 0, src: aetherFirst }), true);

  // Aether set to explicit Lead wins over Auto Akkord.
  const aetherLead = track(`
$: aetherPads({ label: 'aether.pads', harmonyRole: slider(1, 0, 3, 1) })
$: akkordMachine({ label: 'akkord.machine' })
`);
  assert.equal(electLeader({ selfCall: 'aetherPads', src: aetherLead }).call, 'aetherPads');
  assert.equal(shouldLead({ selfCall: 'aetherPads', role: 1, src: aetherLead }), true);
  assert.equal(shouldLead({ selfCall: 'akkordMachine', role: 0, src: aetherLead }), false);

  // Simple composer alone leads; adding a tier-1 machine takes over.
  const riffAlone = track(`$: technoRiff({ label: 'riff.riff', harmonyRole: slider(0, 0, 3, 1) })`);
  assert.equal(shouldLead({ selfCall: 'technoRiff', role: 0, src: riffAlone }), true);
  const riffPlusPad = track(`
$: technoRiff({ label: 'riff.riff', harmonyRole: slider(0, 0, 3, 1) })
$: aetherPads({ label: 'aether.pads', harmonyRole: slider(0, 0, 3, 1) })
`);
  assert.equal(shouldLead({ selfCall: 'technoRiff', role: 0, src: riffPlusPad }), false);
  assert.equal(shouldLead({ selfCall: 'aetherPads', role: 0, src: riffPlusPad }), true);

  // Free / Follow never lead.
  assert.equal(shouldLead({ selfCall: 'aetherPads', role: 3, src: both }), false);
  assert.equal(shouldLead({ selfCall: 'aetherPads', role: 2, src: both }), false);
});

test('election: unknown source keeps the legacy single-machine rule', () => {
  // No source mentions the helper: tier 1 leads alone, tier 2 does not.
  assert.equal(shouldLead({ selfCall: 'aetherPads', role: 0, hasLeader: false, src: '' }), true);
  assert.equal(shouldLead({ selfCall: 'aetherPads', role: 0, hasLeader: true, src: '' }), false);
  assert.equal(shouldLead({ selfCall: 'technoRiff', role: 0, hasLeader: false, src: '' }), false);
});

test('session key: explicit UI key overrides every other source', () => {
  clearBuses(); clearStickyKey(); clearExplicitKey();
  withHost('// C major\n$: note(m(\'c4 e4 g4\'))', () => {
    assert.equal(resolveTrackKey().source, 'track');
    setExplicitKey({ root: 2, mode: 'minor' });
    assert.equal(keyLabel(resolveTrackKey()), 'D aeolian');
    const k = resolveTrackKey();
    assert.equal(k.root, 2);
    assert.equal(k.mode, 'aeolian');
    assert.equal(k.source, 'ui');
    assert.equal(resolveMachineKey({ time: 0 }).root, 2);
    assert.equal(resolveLeaderKey('aetherPads').root, 2);
    assert.equal(leaderOverrideKey('aetherPads').root, 2);
    clearExplicitKey();
    assert.equal(resolveTrackKey().root, 0);
  });
  clearBuses(); clearStickyKey(); clearExplicitKey();
});

test('session key: leadership handover preserves the tonality', () => {
  clearBuses(); clearStickyKey(); clearExplicitKey();
  withHost('// C major\n$: note(m(\'c4 e4 g4\'))', () => {
    // Aether leads in D; then Akkord takes over.
    rememberLeaderKey('aetherPads', { root: 2, mode: 'aeolian' });
    assert.equal(readStickyKey().owner, 'aetherPads');
    const adopted = resolveLeaderKey('akkordMachine');
    assert.equal(adopted.root, 2, 'new leader adopts the running key');
    rememberLeaderKey('akkordMachine', { root: 2, mode: 'aeolian' });
    const sticky = readStickyKey();
    assert.equal(sticky.owner, 'akkordMachine');
    assert.equal(sticky.adopted, true);
    // Next evaluation: Akkord still holds D even though the source detects C.
    assert.equal(resolveLeaderKey('akkordMachine').root, 2);
    assert.equal(resolveMachineKey({ time: 0 }).root, 2);
    // Aether no longer overrides its own sliders with the sticky key.
    assert.equal(leaderOverrideKey('aetherPads').root, 2);
    // The old leader (same call) keeps its own slider authority.
    resetSessionKey();
    assert.equal(readStickyKey(), null);
    rememberLeaderKey('aetherPads', { root: 7, mode: 'dorian' });
    assert.equal(leaderOverrideKey('aetherPads'), null, 'same owner is not adopted');
    assert.equal(resolveLeaderKey('aetherPads'), null, 'same owner keeps its own slider');
  });
  clearBuses(); clearStickyKey(); clearExplicitKey();
});

test('session key: nothing is remembered without a track source', () => {
  clearStickyKey();
  const prev = globalThis.strudelMirror;
  delete globalThis.strudelMirror;
  try {
    rememberLeaderKey('aetherPads', { root: 5, mode: 'aeolian' });
    assert.equal(readStickyKey(), null);
  } finally {
    if (prev !== undefined) globalThis.strudelMirror = prev;
  }
});
