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
  collectVoiceEvents,
  busiestSection,
  findVoiceCodeLine,
  voiceKnobs,
} from '../web/perc-model.js';
import { parseVoicesManifest, validateVoicesManifest } from '../web/voice-manifest.js';

const V3 = fs.readFileSync('tracks/trip-hop/tobin-ironwood-87-v3.js', 'utf8');
const perc = makePercPatterns({ core, mini });

function runHelper(code) {
  const pats = [];
  const ctx = makeContext(pats, { ...perc });
  execute(ctx, wrapLabeled(code).code, 'perc-probe');
  return pats;
}

test('Ironwood v3 VOICES manifest exposes all 16 voices, defaults and validation', () => {
  const m = parseVoicesManifest(V3, { labels: { 'drums.kick': 'Kick', 'keys.ghosts': 'Far Voice' } });
  assert.ok(m);
  assert.deepEqual(m.groups.map((g) => g.id), ['drums', 'breaks', 'foley', 'low', 'keys']);
  assert.deepEqual(m.groups.map((g) => g.name), ['Kit', 'Breaks', 'Foley', 'Low', 'Harmony']);
  assert.deepEqual(m.voices.map((v) => v.id), [
    'kick', 'snare', 'ghost', 'hat', 'brk', 'shred', 'metal', 'tabla', 'bed',
    'sub', 'reese', 'beast', 'padA', 'padB', 'shard', 'voice',
  ]);
  assert.equal(m.byId.get('kick').name, 'Kick');
  assert.equal(m.byId.get('voice').name, 'Far Voice');
  assert.equal(m.byId.get('ghost').engine, 'ghostWood');
  assert.equal(m.byId.get('hat').engine, 'glassHat');
  assert.equal(m.byId.get('bed').engine, 'foleyBed');
  assert.equal(m.byId.get('kick').engine, null);
  assert.equal(m.byId.get('kick').gate, 'kick');
  assert.equal(m.byId.get('kick').label, 'drums.kick');
  assert.equal(m.byId.get('hat').label, 'drums.hat');
  assert.equal(m.byId.get('voice').inst, 'keys.ghosts');
  assert.equal(m.byId.get('voice').label, 'keys.ghosts');
  assert.equal(m.byId.get('voice').gate, 'voice');
  assert.equal(m.byId.get('sub').sound, 'sub_sine');
  assert.equal(m.byId.get('sub').pattern, 'P_SUB_A');
  assert.equal(m.byId.get('sub').group, 'low');
  assert.ok(findVoiceCodeLine(V3, m.byId.get('ghost')) > 1);
  assert.equal(parseVoicesManifest('const X = { voices: {} }'), null);
  assert.equal(parseVoicesManifest(''), null);
  const issues = validateVoicesManifest(m, {
    instruments: ['drums.kick', 'drums.snare', 'drums.ghost', 'drums.hat', 'breaks.brk', 'breaks.shred', 'foley.metal', 'foley.tabla', 'foley.bed', 'low.sub', 'low.reese', 'low.beast', 'keys.padA', 'keys.padB', 'keys.shard', 'keys.ghosts'],
    sounds: ['sub_sine', 'reese_supersaw', 'beast_fm', 'pad_dark', 'pad_glass', 'shard_glass', 'voice_far', 'acid303_native', 'supersaw_pad', 'fm_bell'],
    gates: ['kick', 'snare', 'ghost', 'hat', 'brk', 'shred', 'metal', 'tabla', 'bed', 'sub', 'reese', 'beast', 'padA', 'padB', 'shard', 'voice'],
    patterns: ['P_SUB_A', 'P_SUB_B', 'P_REESE', 'P_BEAST', 'P_PAD_A', 'P_PAD_B', 'P_SHARD_A', 'P_SHARD_B', 'P_VOICE_A', 'P_VOICE_B'],
  });
  assert.deepEqual(issues, []);
  assert.ok(!/const PARTS\s*=/.test(V3), 'PARTS merged into VOICES');
  assert.ok(!/const PERC\s*=/.test(V3), 'PERC replaced by VOICES');
  assert.ok(!/SOUND_PARAMS/.test(V3), 'SOUND_PARAMS merged into SOUNDS');
  assert.match(V3, /const SOUNDS = \{/);
  assert.match(V3, /render: \(pat, p, cut\)/);
  assert.match(V3, /params: \{ vol: \[/);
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
  const m = parseVoicesManifest(V3);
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
