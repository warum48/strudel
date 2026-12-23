import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { core, mini, makeContext, execute } from './harness.mjs';
import { wrapLabeled } from './strudel-env.mjs';
import {
  makePercPatterns,
  planGhostWood,
  planGlassHat,
  planFoleyBed,
  GHOST_WOOD_PARAMS,
  GLASS_HAT_PARAMS,
  FOLEY_BED_PARAMS,
} from '../web/perc-patterns.js';
import {
  parsePercManifest,
  collectVoiceEvents,
  busiestSection,
  findVoiceCodeLine,
  voiceKnobs,
} from '../web/perc-model.js';

const V3 = fs.readFileSync('tracks/trip-hop/tobin-ironwood-87-v3.js', 'utf8');
const perc = makePercPatterns({ core, mini });

function runHelper(code) {
  const pats = [];
  const ctx = makeContext(pats, { ...perc });
  execute(ctx, wrapLabeled(code).code, 'perc-probe');
  return pats;
}

test('Ironwood v3 PERC manifest exposes groups, gates, engines and code lines', () => {
  const m = parsePercManifest(V3);
  assert.ok(m);
  assert.deepEqual(m.groups.map((g) => g.id), ['kit', 'breaks', 'foley']);
  assert.deepEqual(m.voices.map((v) => v.id), ['kick', 'snare', 'ghost', 'hat', 'brk', 'shred', 'metal', 'tabla', 'bed']);
  assert.equal(m.byId.get('ghost').engine, 'ghostWood');
  assert.equal(m.byId.get('hat').engine, 'glassHat');
  assert.equal(m.byId.get('bed').engine, 'foleyBed');
  assert.equal(m.byId.get('kick').engine, null);
  assert.equal(m.byId.get('kick').gate, 'kick');
  assert.equal(m.byId.get('hat').label, 'drums.hat');
  assert.ok(findVoiceCodeLine(V3, m.byId.get('ghost')) > 1);
  assert.equal(parsePercManifest('const X = { voices: {} }'), null);
  assert.equal(parsePercManifest(''), null);
});

test('pure plans give deterministic, parameter-sensitive scores for all 3 voices', () => {
  assert.equal(planGhostWood({ dens: 0 }, 0).length, 0);
  const ghostAll = planGhostWood({ dens: 1, fill: 0 }, 0);
  assert.equal(ghostAll.length, 5);
  const ghostFill = planGhostWood({ dens: 1, fill: 1 }, 0);
  assert.ok(ghostFill.some((e) => e.ratchet === 3));
  assert.ok(planGhostWood({ dens: 1, fill: 0, spread: 1 }, 0).some((e) => e.pan === 0.5 || e.pan >= 0 && e.pan <= 1));

  assert.equal(planGlassHat({ dens: 0 }, 0).length, 0);
  assert.equal(planGlassHat({ dens: 1 }, 0).length, 11);
  assert.ok(planGlassHat({ dens: 1 }, 1).some((e) => e.pos === 12.5 / 16));
  assert.ok(planGlassHat({ dens: 1, fill: 1 }, 3).some((e) => e.ratchet > 1));

  assert.equal(planFoleyBed({ dens: 0 }, 0).length, 0);
  const bed = planFoleyBed({ dens: 1, fill: 1 }, 0);
  assert.ok(bed.some((e) => e.layer === 'gravel'));
  assert.ok(bed.some((e) => e.layer === 'gust'));
  assert.ok(bed.some((e) => e.layer === 'bug'));
  assert.ok(!planFoleyBed({ dens: 1, fill: 0 }, 0).some((e) => e.layer === 'gust'));
  for (const p of [...GHOST_WOOD_PARAMS, ...GLASS_HAT_PARAMS, ...FOLEY_BED_PARAMS]) {
    if (p.key === 'cut') assert.ok(p.min >= 50);
  }
});

test('pattern-instrument helpers emit native labelled patterns and respect vol/dens', async () => {
  const gPats = runHelper("$: ghostWood({ label: 'drums.ghost', vol: 0.3, dens: 0.8, fill: 0.2, spread: 0.5, room: 0 })");
  const gHaps = gPats[0].queryArc(0, 8).filter((h) => h.hasOnset());
  assert.ok(gHaps.length > 0);
  assert.equal(gHaps[0].value.label, 'drums.ghost');
  assert.equal(gHaps[0].value.s, 'wood');

  const gZero = runHelper("$: ghostWood({ label: 'drums.ghost', vol: 0.3, dens: 0 })");
  assert.equal(gZero[0].queryArc(0, 8).filter((h) => h.hasOnset()).length, 0);

  const hPats = runHelper("$: glassHat({ label: 'drums.hat', vol: 0.95, dens: 1 })");
  const hHaps = hPats[0].queryArc(0, 8).filter((h) => h.hasOnset());
  assert.ok(hHaps.length > 10);
  assert.equal(hHaps[0].value.label, 'drums.hat');
  assert.equal(hHaps[0].value.s, 'glass');

  const bPats = runHelper("$: foleyBed({ label: 'foley.bed', vol: 0.2, cut: 1800, dens: 1, fill: 1, spread: 1, room: 0.4 })");
  const bHaps = bPats[0].queryArc(0, 8).filter((h) => h.hasOnset());
  assert.ok(bHaps.length > 0);
  assert.ok(bHaps.every((h) => h.value.label === 'foley.bed'));
  assert.ok(new Set(bHaps.map((h) => h.value.s)).has('gravel'));
});

test('activity model buckets labelled haps by bar/voice and picks a phase section', () => {
  const m = parsePercManifest(V3);
  const timeline = [
    { at: 0, length: 4, name: 'A', values: { kick: 1, hat: 0 } },
    { at: 4, length: 4, name: 'B', values: { kick: 1, hat: 1 } },
  ];
  const fake = {
    queryArc(a, b) {
      const out = [];
      for (let bar = a; bar < b; bar++) {
        if (bar === 1) out.push({
          hasOnset: () => true,
          whole: { begin: { valueOf: () => bar + 0.25 } },
          value: { label: 'drums.kick', s: 'ktick', gain: 0.5, velocity: 0.8 },
        });
        if (bar >= 4) out.push({
          hasOnset: () => true,
          whole: { begin: { valueOf: () => bar + 0.5 } },
          value: { label: 'drums.hat', s: 'glass', gain: 0.5, velocity: 1 },
        });
        out.push({ hasOnset: () => false, whole: { begin: { valueOf: () => bar + 0.1 } }, value: { label: 'drums.kick' } });
      }
      return out;
    },
  };
  const model = collectVoiceEvents(m, timeline, (a, b) => fake.queryArc(a, b));
  assert.equal(model.totalBars, 8);
  assert.equal(model.voices.kick[1].count, 1);
  assert.equal(model.voices.kick[1].events[0].pos, 0.25);
  assert.equal(model.voices.hat[5].count, 1);
  assert.equal(model.totals.kick, 1);
  assert.equal(busiestSection(model, m), 1);
  const knobs = voiceKnobs([{ path: 'drums.hat.vol', value: 1 }, { path: 'drums.hat.dens', value: 1 }, { path: 'drums.kick.vol', value: 1 }], m.byId.get('hat'));
  assert.deepEqual(knobs.map((k) => k.key), ['vol', 'dens']);
});
