import test from 'node:test';
import assert from 'node:assert/strict';
import { paramHint } from '../web/param-hints.js';

test('hints: explicit param text wins over shared text', () => {
  assert.deepEqual(
    paramHint({ desc: '  own text ', tip: ' own tip ' }, 'dnb', 'mode'),
    { desc: 'own text', tip: 'own tip' },
  );
  assert.deepEqual(paramHint({ tip: 'only a tip' }, 'dnb', 'mode'), { desc: '', tip: 'only a tip' });
});

test('hints: per-instrument override beats the shared key', () => {
  assert.match(paramHint({}, 'dnb', 'mode').desc, /gabber/i);
  assert.match(paramHint({}, 'benjolin', 'mode').desc, /scale/i);
  assert.match(paramHint({}, 'breaks', 'mode').desc, /break/i);
});

test('hints: shared keys and suffix families resolve', () => {
  assert.match(paramHint({}, 'idm', 'dens').desc, /density/i);
  assert.match(paramHint({}, 'jungle', 'janggu_vol').desc, /level/i);
  assert.match(paramHint({}, 'korean', 'janggu_dec').desc, /decay/i);
  assert.match(paramHint({}, 'jungle', 'ghost_cut').desc, /cutoff/i);
  assert.match(paramHint({}, 'dub', 'mute_kick').desc, /mute/i);
});

test('hints: select options and semantic kind are the fallback', () => {
  assert.match(paramHint({ options: ['A', 'B'] }, 'x', 'unlisted').desc, /A · B/);
  assert.ok(paramHint({}, 'breaks', 'totally_unknown').desc.length > 3);
});

test('every complex-instrument param has a tooltip description', async () => {
  const files = ['windchimes', 'idm-drummer', 'bali-drummer', 'khmer-drummer', 'korean-drummer',
    'ewe-drummer', 'thai-drummer', 'dnb-drummer', 'jungle-drummer', 'dubstep', 'morph-table',
    'techno-riff', 'grids', 'benjolin', 'rings', 'marbles', 'complex-pads', 'jazz-core',
    'jazz-bass', 'jazz-pad', 'jazz-solo', 'breaks-drummer', 'gabber'];
  const groups = {
    windchimes: 'windchimes', 'idm-drummer': 'idm', 'bali-drummer': 'bali',
    'khmer-drummer': 'pinpeat', 'korean-drummer': 'korean', 'ewe-drummer': 'ewe',
    'thai-drummer': 'thai', 'dnb-drummer': 'dnb', 'jungle-drummer': 'jungle',
    dubstep: 'dub', 'morph-table': 'morph', 'techno-riff': 'riff', grids: 'grids',
    benjolin: 'benjolin', rings: 'rings', marbles: 'marbles', 'complex-pads': 'aether',
    'jazz-core': 'jazzcore', 'jazz-bass': 'jazzbass', 'jazz-pad': 'jazzpad',
    'jazz-solo': 'jazzsolo', 'breaks-drummer': 'breaks', gabber: 'gab',
  };
  for (const file of files) {
    const mod = await import(`../web/${file}.js`);
    for (const [name, params] of Object.entries(mod)) {
      if (!/PARAMS$/.test(name) || !Array.isArray(params)) continue;
      for (const p of params) {
        const hint = paramHint(p, groups[file], p.key);
        assert.ok(hint?.desc, `${file}.${p.key} has no description`);
      }
    }
  }
});
