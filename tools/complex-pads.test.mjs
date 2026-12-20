// Aether Pads: harmony invariants, determinism and sound-plan sanity.
//   npm run test:pads
import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '@strudel/core';
import * as mini from '@strudel/mini';
import './viz-stub.mjs';
import {
  makeAetherPads, planPad, padsTimeline, tensionAt, chordOk, chordTension, pairCost,
  padLayers, resetPadsCache, GRID, AETHER_PADS_PARAMS, eventStart, eventEnd,
  microOffset, microtone,
} from '../web/complex-pads.js';

mini.miniAllStrings();

test('pair filter: minor 2nd and unison never pass, tritone/M7 only with tension', () => {
  assert.ok(pairCost(1) > 3.7, 'minor 2nd is above every cap');
  assert.ok(pairCost(0) >= 3);
  assert.equal(chordOk([48, 55, 64], 0), true); // C G E
  assert.equal(chordOk([48, 54, 60], 0), false); // tritone
  assert.equal(chordOk([48, 59, 67], 0), false); // major 7th
  assert.equal(chordOk([48, 59, 67], 0.6), true);
  assert.equal(chordOk([48, 49, 67], 1), false);
  assert.ok(chordTension([60, 62, 64]).cluster > 0, 'three notes inside a major third are a cluster');
});

test('every gated set respects the filter (all modes, scales, caps)', () => {
  for (const mode of [0, 1, 2, 3, 4]) {
    for (const scale of [0, 1, 2, 3, 4, 5, 6, 7]) {
      for (const seed of [3, 19]) {
        for (const tens of [0, 0.3, 0.8]) {
          for (const nv of [3, 5, 6]) {
            const P = { mode, scale, seed, tens, voices: nv, hold: 3, root: 5, stagger: 0.8 };
            const tl = padsTimeline(P, 0, 70);
            assert.equal(planPad(P, 0).fallbacks, 0, `fallback ${JSON.stringify(P)}`);
            for (let t = 0; t < 70; t += 0.125) {
              const r = tensionAt(P, tl.events, t);
              if (r.notes.length < 2) continue;
              assert.ok(chordOk(r.notes, tens, nv), `${JSON.stringify(P)} t=${t}`);
            }
          }
        }
      }
    }
  }
});

test('plan is deterministic, cache-independent and voices never overlap', () => {
  const P = { mode: 2, seed: 11, hold: 5, voices: 6, drift: 0.8 };
  const a = JSON.stringify(planPad(P, 40));
  resetPadsCache();
  planPad({ ...P, seed: 12 }, 3);
  assert.equal(JSON.stringify(planPad(P, 40)), a);
  for (const mode of [0, 1, 2, 3, 4]) {
    const tl = padsTimeline({ ...P, mode }, 0, 120);
    const byVoice = new Map();
    for (const e of tl.events) (byVoice.get(e.v) || byVoice.set(e.v, []).get(e.v)).push(e);
    for (const evs of byVoice.values()) {
      evs.sort((x, y) => x.bar + x.slot / GRID - (y.bar + y.slot / GRID));
      for (let i = 1; i < evs.length; i++) {
        assert.ok(evs[i - 1].bar + evs[i - 1].slot / GRID + evs[i - 1].dur <= evs[i].bar + evs[i].slot / GRID + 1e-9);
      }
    }
  }
});

test('square modes change on bar lines every hold; smooth modes do not move together', () => {
  const sq = padsTimeline({ mode: 0, hold: 4, voices: 5, stagger: 0 }, 0, 40);
  for (const e of sq.events) assert.equal(e.bar % 4, 0);
  const dr = padsTimeline({ mode: 2, hold: 4, voices: 5 }, 0, 60);
  const bars = new Set(dr.events.filter((e) => e.bar > 0).map((e) => e.bar));
  assert.ok(bars.size > 15, 'voices change on many different bars');
});

test('tied common tones in Blocks Led are not retriggered', () => {
  const P = { mode: 1, seed: 5, hold: 2, voices: 5, stagger: 0 };
  const led = padsTimeline(P, 0, 80).events.length;
  const blk = padsTimeline({ ...P, mode: 0 }, 0, 80).events.length;
  assert.ok(led < blk);
});

test('all presets give finite layers and sine-class presets stay under -1 dBFS (coherent worst case)', () => {
  for (let preset = 0; preset <= 6; preset++) {
    let worst = 0;
    for (const mode of [0, 2]) {
      for (const nv of [3, 5, 6]) {
        const P = { preset, mode, voices: nv, vol: 0.7, seed: 7 };
        const tl = padsTimeline(P, 0, 80);
        const gains = new Map();
        for (const ev of tl.events) {
          const layers = padLayers(P, ev);
          assert.ok(layers.length >= 2 && layers.length <= 3);
          let sum = 0;
          for (const l of layers) {
            for (const [k, v] of Object.entries(l)) if (typeof v === 'number') assert.ok(Number.isFinite(v), `${preset}.${k}`);
            assert.ok(l.cutoff >= 50 && l.cutoff <= 7000 + 1e-9);
            assert.ok(l.clip >= 1);
            sum += l.gain;
          }
          gains.set(ev, sum);
        }
        for (let t = 0; t < 80; t += 0.25) {
          let s = 0;
          for (const ev of tl.events) if (eventStart(ev) <= t && eventEnd(ev) > t) s += gains.get(ev);
          worst = Math.max(worst, s);
        }
      }
    }
    // the noise preset (6) is calibrated by rms, not by summed amplitude
    if (preset !== 6) assert.ok(worst < 0.89, `preset ${preset} worst gain sum ${worst}`);
  }
});

test('helper builds a pattern whose haps carry label, notes and long clips', () => {
  const pads = makeAetherPads({ core, mini });
  assert.equal(pads.params.length, AETHER_PADS_PARAMS.length);
  const sl = (v) => core.signal(() => v);
  const o = { label: 'aether.pads' };
  for (const p of AETHER_PADS_PARAMS) o[p.key] = sl(p.def);
  const pat = pads(o);
  const haps = pat.queryArc(0, 8).filter((h) => h.hasOnset());
  assert.ok(haps.length >= 10, `onsets ${haps.length}`);
  for (const h of haps) {
    assert.ok(h.value.gain > 0 && Number.isFinite(h.value.note ?? 0));
    assert.ok(h.value.clip >= 1);
  }
  // vol 0 -> silent gains
  const mute = pads({ ...o, vol: sl(0) }).queryArc(0, 8);
  assert.ok(mute.every((h) => h.value.gain === 0));
});

test('micro: 12-TET at 0, just intervals above the chord root at 1', () => {
  const close = (a, b) => Math.abs(a - b) < 1e-9;
  assert.equal(microTone0(64), 64);
  // E over C = 5/4 (-13.7 cents), Bb over C = 7/4 (-31.2 cents), F over C = 4/3 (-2 cents)
  assert.ok(close(microtone(64, 0, 1), 64 - 0.137));
  assert.ok(close(microtone(70, 0, 1), 70 - 0.312));
  assert.ok(close(microtone(65, 0, 1), 65 - 0.02));
  // half blend is half the offset, and the octave is untouched
  assert.ok(close(microtone(64, 0, 0.5), 64 - 0.0685));
  assert.ok(close(microtone(72, 0, 1), 72)); // the root and its octave stay put
  assert.equal(microOffset(52, 0, 0), 0);
});
function microTone0(m) {
  return microtone(m, 0, 0);
}

test('micro is a sound-only layer: it tunes the pad but never the plan', () => {
  const P = { voices: 5, hold: 4, seed: 5, preset: 0 };
  assert.equal(JSON.stringify(planPad({ ...P, micro: 1 }, 4)), JSON.stringify(planPad(P, 4)));
  const ev = { v: 1, bar: 0, midi: 64, dur: 4, ref: 60 }; // E over C
  const a = padLayers({ preset: 0 }, ev);
  const b = padLayers({ preset: 0, micro: 1 }, ev);
  assert.equal(a[2].note, 64); // the square layer sits exactly on the note
  assert.ok(Math.abs(b[2].note - (64 - 0.137)) < 1e-9);
  for (const l of b) assert.ok(Number.isFinite(l.note), 'every layer stays finite');
});
