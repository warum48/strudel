// Birds Machine: pure planner checks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { planBar, BIRDS_PARAMS } from '../web/birds.js';

const P = { ...Object.fromEntries(BIRDS_PARAMS.map((q) => [q.key, q.def])), stepS: 3 / 32 };

test('planBar is deterministic: same sliders plan the same bar', () => {
  const dump = (p, bar) => JSON.stringify(planBar(p, bar).slots);
  assert.equal(dump(P, 3), dump(P, 3));
  assert.equal(dump(P, 5), dump(P, 5));
  assert.notEqual(dump(P, 3), dump(P, 5));
  assert.equal(dump({ ...P, seed: 9 }, 3), dump({ ...P, seed: 9 }, 3));
  assert.notEqual(dump(P, 3), dump({ ...P, seed: 9 }, 3));
});

test('events stay finite, inside the bar and bounded', () => {
  for (const mood of [0, 0.5, 1]) {
    for (const scene of [0, 6, 9, 10]) {
      const { slots, scene: got } = planBar({ ...P, mood, scene, menace: 1, rasp: 1, flock: 1, wind: 1, dens: 1 }, 2);
      assert.ok(got >= 1 && got <= 10);
      for (const slot of slots) for (const { e } of slot) {
        for (const k of ['gain', 'cutoff', 'room', 'pan', 'clip']) assert.ok(Number.isFinite(e[k]), `${k} finite`);
        assert.ok(e.gain >= 0 && e.gain <= 1.6 * 2.5, `gain bounded ${e.gain}`);
        assert.ok(e.pan >= 0 && e.pan <= 1, `pan bounded ${e.pan}`);
        assert.ok(e.cutoff > 100 && e.cutoff <= 14000, `cutoff bounded ${e.cutoff}`);
      }
    }
  }
});

test('mood turns the garden hostile: dread tone and closer predators', () => {
  const calm = planBar({ ...P, mood: 0, scene: 9, menace: 1, dens: 1 }, 4);
  const wild = planBar({ ...P, mood: 1, scene: 9, menace: 1, dens: 1 }, 4);
  const has = (p, note) => p.slots.some((s) => s.some(({ e }) => e.s === 'sine' && Math.round(e.note) === note));
  assert.ok(has(wild, 31), 'dread tone at mood 1');
  assert.ok(!has(calm, 31), 'no dread tone at mood 0');
});

test('scenes follow the mood pools in Auto', () => {
  const calm = planBar({ ...P, mood: 0, scene: 0 }, 0).scene;
  const hell = planBar({ ...P, mood: 1, scene: 0 }, 0).scene;
  assert.ok([1, 2, 3].includes(calm), `calm pool scene ${calm}`);
  assert.ok([8, 9, 10].includes(hell), `terrifying pool scene ${hell}`);
});
