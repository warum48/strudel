import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, KIND_ORDER, kindIndex, paramKind } from '../web/param-kinds.js';

test('kind table is ordered and each kind has a unique colour', () => {
  assert.deepEqual(KIND_ORDER, KINDS.map((k) => k.id));
  assert.equal(new Set(KINDS.map((k) => k.color)).size, KINDS.length);
  assert.equal(kindIndex('level'), 0);
  assert.ok(kindIndex('source') > kindIndex('switch'));
  assert.equal(kindIndex('nope'), kindIndex('pattern'));
});

test('ambiguous keys resolve per instrument', () => {
  assert.equal(paramKind('benjolin', 'mode'), 'pitch');
  assert.equal(paramKind('marbles', 'mode'), 'pitch');
  assert.equal(paramKind('rings', 'mode'), 'pitch');
  assert.equal(paramKind('riff', 'mode'), 'pitch');
  assert.equal(paramKind('aether', 'mode'), 'pitch');
  assert.equal(paramKind('breaks', 'mode'), 'pattern');
  assert.equal(paramKind('dnb', 'mode'), 'pattern');
});

test('roles read from the key', () => {
  assert.equal(paramKind('jungle', 'kick_vol'), 'level');
  assert.equal(paramKind('jungle', 'kick_d'), 'level');
  assert.equal(paramKind('jungle', 'kick_tune'), 'pitch');
  assert.equal(paramKind('jungle', 'kick_dec'), 'envelope');
  assert.equal(paramKind('jungle', 'kick_cut'), 'timbre');
  assert.equal(paramKind('jungle', 'snare_room'), 'space');
  assert.equal(paramKind('dub', 'rate'), 'motion');
  assert.equal(paramKind('dub', 'style'), 'pattern');
  assert.equal(paramKind('dub', 'kick_kit'), 'source');
  assert.equal(paramKind('dub', 'mute_kick'), 'switch');
  assert.equal(paramKind('marbles', 'cvMode'), 'route');
  assert.equal(paramKind('bali', 'kendang'), 'level');
  assert.equal(paramKind('bali', 'gong_tune'), 'pitch');
});

test('an explicit kind on the param definition wins', () => {
  assert.equal(paramKind('whatever', 'weird', { kind: 'space' }), 'space');
});


test('every complex-instrument param resolves to a known kind', async () => {
  const files = ['benjolin', 'breaks-drummer', 'bali-drummer', 'complex-pads', 'ewe-drummer',
    'dnb-drummer', 'idm-drummer', 'dubstep', 'grids', 'jazz-core', 'jazz-bass', 'jazz-pad',
    'jazz-solo', 'marbles', 'korean-drummer', 'khmer-drummer', 'techno-riff', 'jungle-drummer',
    'rings', 'windchimes', 'thai-drummer'];
  const groups = {
    'benjolin': 'benjolin', 'breaks-drummer': 'breaks', 'bali-drummer': 'bali',
    'complex-pads': 'aether', 'ewe-drummer': 'ewe', 'dnb-drummer': 'dnb', 'idm-drummer': 'idm',
    'dubstep': 'dub', 'grids': 'grids', 'jazz-core': 'jazzcore', 'jazz-bass': 'jazzbass',
    'jazz-pad': 'jazzpad', 'jazz-solo': 'jazzsolo', 'marbles': 'marbles',
    'korean-drummer': 'korean', 'khmer-drummer': 'pinpeat', 'techno-riff': 'riff',
    'jungle-drummer': 'jungle', 'rings': 'rings', 'windchimes': 'windchimes', 'thai-drummer': 'thai',
  };
  for (const file of files) {
    const mod = await import(`../web/${file}.js`);
    for (const [name, params] of Object.entries(mod)) {
      if (!/PARAMS$/.test(name) || !Array.isArray(params)) continue;
      for (const p of params) {
        assert.ok(KIND_ORDER.includes(paramKind(groups[file], p.key, p)), `${file}.${p.key}`);
      }
    }
  }
});
