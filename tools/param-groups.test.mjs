import assert from 'node:assert/strict';
import test from 'node:test';
import { buildParamLayout, normalizeParamMeta } from '../web/param-groups.js';

const entry = (key, meta, index = 0) => ({ key, meta, item: { name: key }, index });

test('normalizeParamMeta keeps group/parent/order and drops self-parent', () => {
  assert.deepEqual(normalizeParamMeta({ group: ' FX ', parent: ' Voice ', order: 3 }), {
    group: 'FX', parent: 'Voice', order: 3,
  });
  assert.deepEqual(normalizeParamMeta({ group: 'FX', parent: 'FX' }), {
    group: 'FX', parent: null, order: null,
  });
  assert.deepEqual(normalizeParamMeta(null), { group: null, parent: null, order: null });
});

test('ungrouped params keep their original order and render flat', () => {
  const layout = buildParamLayout([entry('a', null, 0), entry('b', null, 1)]);
  assert.deepEqual(layout.map((n) => n.kind), ['row', 'row']);
  assert.deepEqual(layout.map((n) => n.item.name), ['a', 'b']);
});

test('group metadata nests up to two collapsible levels', () => {
  const layout = buildParamLayout([
    entry('vol', null, 0),
    entry('op1_ol', normalizeParamMeta({ group: 'Operator 1', parent: 'Fine Tune', order: 20 }), 1),
    entry('alg', normalizeParamMeta({ group: 'Global', order: 10 }), 2),
    entry('op1_r1', normalizeParamMeta({ group: 'Operator 1', parent: 'Fine Tune', order: 21 }), 3),
    entry('lfo_spd', normalizeParamMeta({ group: 'Global', parent: 'Fine Tune', order: 18 }), 4),
  ]);
  assert.equal(layout[0].kind, 'row');
  assert.equal(layout[0].item.name, 'vol');
  assert.equal(layout[1].kind, 'group');
  assert.equal(layout[1].name, 'Global');
  assert.equal(layout[2].kind, 'group');
  assert.equal(layout[2].name, 'Fine Tune');
  const fine = layout[2].children;
  assert.deepEqual(fine.map((n) => n.kind), ['group', 'group']);
  assert.equal(fine[0].name, 'Global');
  assert.deepEqual(fine[0].children.map((n) => n.item.name), ['lfo_spd']);
  assert.equal(fine[1].name, 'Operator 1');
  assert.deepEqual(fine[1].children.map((n) => n.item.name), ['op1_ol', 'op1_r1']);
});

test('max depth is two group levels even with a parent chain', () => {
  const layout = buildParamLayout([
    entry('x', normalizeParamMeta({ group: 'Child', parent: 'Wrapper' }), 0),
  ]);
  assert.equal(layout[0].kind, 'group');
  assert.equal(layout[0].name, 'Wrapper');
  assert.equal(layout[0].children[0].kind, 'group');
  assert.equal(layout[0].children[0].name, 'Child');
  assert.equal(layout[0].children[0].children[0].kind, 'row');
});

test('explicit order moves rows and groups without touching track order', () => {
  const layout = buildParamLayout([
    entry('late', normalizeParamMeta({ group: 'B', order: 50 }), 0),
    entry('early', normalizeParamMeta({ group: 'A', order: 5 }), 1),
    entry('middle', normalizeParamMeta({ group: 'A', order: 10 }), 2),
  ]);
  assert.deepEqual(layout.map((n) => n.name), ['A', 'B']);
  assert.deepEqual(layout[0].children.map((n) => n.item.name), ['early', 'middle']);
});
