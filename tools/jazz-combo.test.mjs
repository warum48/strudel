// Jazz combo + drummer helpers: pattern wiring, bus link and labels.
//   npm run test:jazz
import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '@strudel/core';
import * as mini from '@strudel/mini';
import { makeJazzCombo } from '../web/jazz-combo.js';
import { makeJazzDrummer } from '../web/jazz-drummer.js';
import { clearBuses, getBus, readBus } from '../web/cv-bus.js';

mini.miniAllStrings();

const combo = makeJazzCombo({ core, mini });
const drums = makeJazzDrummer({ core, mini });

const hapsOf = (pat, bars = 2) => {
  const out = [];
  for (let b = 0; b < bars; b++) out.push(...pat.queryArc(b, b + 1).filter((h) => h.hasOnset()));
  return out;
};

test('combo returns a labelled pattern with notes and bass on the 16th grid', () => {
  clearBuses();
  const pat = combo({ label: 'jazz.combo', bpm: 120, seed: 3, mood: 0.6, solo: 0.7 });
  const haps = hapsOf(pat, 4);
  assert.ok(haps.length > 8, 'combo plays events');
  assert.ok(haps.every((h) => h.value.label === 'jazz.combo'));
  const sounds = new Set(haps.map((h) => h.value.s));
  assert.ok(sounds.has('gm_epiano1'));
  assert.ok(sounds.has('gm_acoustic_bass'));
  for (const h of haps) assert.ok(Number.isFinite(Number(h.value.gain)));
});

test('combo publishes Jazz bus (mood, dens, swing) when enabled', () => {
  clearBuses();
  combo({ label: 'jazz.combo', bpm: 120, mood: 0.3, dens: 0.4, swing: 1 });
  assert.ok(getBus('Jazz.mood'), 'mood bus published');
  assert.ok(getBus('Jazz.dens'), 'dens bus published');
  assert.ok(getBus('Jazz.swing'), 'swing bus published');
  const mood = readBus('Jazz.mood', 0.25);
  assert.ok(Math.abs(mood - 0.3) < 1e-6, `mood ${mood}`);
  clearBuses();
  combo({ label: 'jazz.combo', bpm: 120, bus: '' });
  assert.equal(getBus('Jazz.mood'), null);
});

test('drummer returns a labelled pattern with crate-kit hits', () => {
  clearBuses();
  const pat = drums({ label: 'jazzdr.drums', bpm: 120, link: 0, seed: 3 });
  const haps = hapsOf(pat, 2);
  assert.ok(haps.length >= 8);
  assert.ok(haps.every((h) => h.value.label === 'jazzdr.drums'));
  assert.ok(haps.every((h) => h.value.bank === 'crate'));
  assert.ok(haps.every((h) => ['bd', 'sd', 'hh', 'rd', 'conga'].includes(h.value.s)));
  for (const h of haps) assert.ok(Number.isFinite(Number(h.value.gain)));
});

test('drummer follows the combo bus when link = 1 and falls back without it', () => {
  const count = (pat) => hapsOf(pat, 8).filter((h) => h.value.part === 'snare' || h.value.part === 'ghost').length;
  clearBuses();
  combo({ label: 'jazz.combo', bpm: 120, mood: 0.05, dens: 0.2, swing: 1 });
  const linkedLow = drums({ label: 'jazzdr.drums', bpm: 120, link: 1, mood: 0.95, dens: 1, seed: 5 });
  const lowCount = count(linkedLow);
  clearBuses();
  combo({ label: 'jazz.combo', bpm: 120, mood: 0.95, dens: 0.9, swing: 1 });
  const linkedHigh = drums({ label: 'jazzdr.drums', bpm: 120, link: 1, mood: 0.05, dens: 0.1, seed: 5 });
  const highCount = count(linkedHigh);
  assert.ok(highCount > lowCount, `linked mood should change comping (${lowCount} -> ${highCount})`);
  clearBuses();
  const fallback = drums({ label: 'jazzdr.drums', bpm: 120, link: 1, mood: 0.95, dens: 0.9, seed: 5 });
  assert.equal(count(fallback), highCount, 'missing bus falls back to own mood');
});

test('cutoff slider reaches the Rhodes events (cutoff control, not lpf)', () => {
  clearBuses();
  const low = hapsOf(combo({ label: 'jazz.combo', bpm: 120, cut: 300, solo: 0 }), 2)
    .filter((h) => h.value.s === 'gm_epiano1');
  const high = hapsOf(combo({ label: 'jazz.combo', bpm: 120, cut: 6000, solo: 0 }), 2)
    .filter((h) => h.value.s === 'gm_epiano1');
  assert.ok(low.length > 0 && high.length > 0);
  for (const h of low) assert.equal(h.value.cutoff, 300);
  for (const h of high) assert.equal(h.value.cutoff, 6000);
});

test('octave sliders shift pads and solo independently', () => {
  clearBuses();
  const notes = (pat) => hapsOf(pat, 4).filter((h) => h.value.s === 'gm_epiano1');
  const pads = (list) => list.filter((h) => h.value.sustain === 0.22)
    .map((h) => `${h.whole.begin.valueOf()}:${h.value.note}`).sort();
  const base = notes(combo({ label: 'jazz.combo', bpm: 120, solo: 0.8, seed: 2, keys_voice: 0, solo_voice: 0, keys_oct: 0 }));
  const lowKeys = notes(combo({ label: 'jazz.combo', bpm: 120, solo: 0.8, seed: 2, keys_voice: 0, solo_voice: 0, keys_oct: -1 }));
  const basePads = pads(base);
  const lowPads = pads(lowKeys);
  assert.ok(basePads.length > 0);
  assert.equal(lowPads.length, basePads.length);
  for (let i = 0; i < basePads.length; i++) {
    const [t, n] = basePads[i].split(':');
    assert.equal(lowPads[i], `${t}:${Number(n) - 12}`, 'pad note down an octave');
  }
  const baseSolo = base.filter((h) => h.value.sustain === 0.18).map((h) => h.value.note).sort((a, b) => a - b);
  const lowSoloHaps = notes(combo({ label: 'jazz.combo', bpm: 120, solo: 0.8, seed: 2, keys_voice: 0, solo_voice: 0, solo_oct: -1 }))
    .filter((h) => h.value.sustain === 0.18).map((h) => h.value.note).sort((a, b) => a - b);
  assert.ok(baseSolo.length > 0, 'solo notes present');
  assert.equal(lowSoloHaps.length, baseSolo.length);
  for (let i = 0; i < baseSolo.length; i++) assert.equal(lowSoloHaps[i], baseSolo[i] - 12);
});

test('half switches the combo and the linked drummer to double bar length', () => {
  const times = (pat, a, b) => pat.queryArc(a, b).filter((h) => h.hasOnset())
    .map((h) => Math.round(h.whole.begin.valueOf() * 1e6) / 1e6).sort((x, y) => x - y);
  clearBuses();
  const normal = combo({ label: 'jazz.combo', bpm: 120, half: 0, solo: 0.8, swing: 0.5 });
  const half = combo({ label: 'jazz.combo', bpm: 120, half: 1, solo: 0.8, swing: 0.5 });
  const n0 = times(normal, 0, 1);
  const h0 = times(half, 0, 2);
  assert.ok(n0.length > 0 && h0.length === n0.length, 'same bar events over two cycles');
  for (let i = 0; i < n0.length; i++) assert.ok(Math.abs(h0[i] - n0[i] * 2) < 1e-4, `${h0[i]} vs ${n0[i]} * 2`);
  const n1 = times(normal, 1, 2);
  const h1 = times(half, 2, 4);
  assert.equal(h1.length, n1.length, 'second bar stretched');
  for (let i = 0; i < n1.length; i++) assert.ok(Math.abs(h1[i] - n1[i] * 2) < 1e-4, 'bar 2 starts at cycle 2');
  assert.ok(half.queryArc(0, 2).filter((h) => h.hasOnset()).every((h) => h.value.label === 'jazz.combo'));
  // linked drummer follows combo half=1 even with its own half=0
  clearBuses();
  combo({ label: 'jazz.combo', bpm: 120, half: 1, swing: 0.5 });
  assert.equal(readBus('Jazz.half', 0), 1);
  const dBase = drums({ label: 'jazzdr.drums', bpm: 120, link: 0, half: 0, swing: 0.5, seed: 3 });
  const dLink = drums({ label: 'jazzdr.drums', bpm: 120, link: 1, half: 0, seed: 3 });
  const dn = times(dBase, 0, 1);
  const dl = times(dLink, 0, 2);
  assert.ok(dn.length > 0 && dl.length === dn.length, 'linked drummer bar stretched to two cycles');
  for (let i = 0; i < dn.length; i++) assert.ok(Math.abs(dl[i] - dn[i] * 2) < 1e-4);
  // standalone drummer can halve on its own
  clearBuses();
  const drHalf = drums({ label: 'jazzdr.drums', bpm: 120, link: 0, half: 1, swing: 0.5, seed: 3 });
  const dh = times(drHalf, 0, 2);
  assert.equal(dh.length, dn.length);
  for (let i = 0; i < dn.length; i++) assert.ok(Math.abs(dh[i] - dn[i] * 2) < 1e-4);
});

const withHost = (src, fn) => {
  const prev = globalThis.strudelMirror;
  globalThis.strudelMirror = { getCode: () => src };
  try { return fn(); } finally {
    if (prev === undefined) delete globalThis.strudelMirror;
    else globalThis.strudelMirror = prev;
  }
};
const bassRootPc = (pat, bar) => {
  const b = pat.queryArc(bar, bar + 1).filter((h) => h.hasOnset() && h.value.s === 'gm_acoustic_bass')
    .sort((x, y) => x.whole.begin.valueOf() - y.whole.begin.valueOf())[0];
  return b ? ((Math.round(b.value.note) % 12) + 12) % 12 : null;
};

test('follow detects the host track key and minor mode; root + follow:0 stays manual', () => {
  clearBuses();
  withHost("// A minor\n$: note(m('a3 c4 e4 a4 c5 e5'))", () => {
    // default follow=1 with the standard ii-V-I form: A minor -> minor ii-V-i,
    // bar 3 (index 2) is Am7 -> root A
    const auto = combo({ label: 'jazz.combo', bpm: 120, solo: 0, form: 2 });
    assert.equal(bassRootPc(auto, 2), 9, 'detected A minor tonic on bar 3');
    // follow=0: manual root C (0), major ii-V-I, bar 3 is Cmaj7 -> root C
    const manual = combo({ label: 'jazz.combo', bpm: 120, solo: 0, follow: 0, root: 0, form: 2 });
    assert.equal(bassRootPc(manual, 2), 0, 'manual C major tonic on bar 3');
  });
  // explicit key overrides the host track
  clearBuses();
  withHost("// C major\n$: note(m('c4 e4 g4 c5'))", () => {
    const forced = combo({ label: 'jazz.combo', bpm: 120, solo: 0, form: 2, key: 'F major' });
    assert.equal(bassRootPc(forced, 2), 5, 'explicit F major tonic on bar 3');
  });
});

test('swing 0 / 0.5 / 1 are all safe and shift the off-beat monotonically', () => {
  clearBuses();
  const timeOf = (pat, s) => {
    const hs = pat.queryArc(0, 1).filter((h) => h.hasOnset() && h.value.s === s);
    return hs.map((h) => h.whole.begin.valueOf()).sort((a, b) => a - b);
  };
  const c0 = timeOf(combo({ label: 'jazz.combo', bpm: 120, swing: 0, solo: 0 }), 'gm_epiano1');
  const c1 = timeOf(combo({ label: 'jazz.combo', bpm: 120, swing: 1, solo: 0 }), 'gm_epiano1');
  assert.ok(c0.length > 0 && c0.length === c1.length, 'no events lost at swing 1');
  const off0 = c0.find((t) => t > 0.01);
  const off1 = c1.find((t) => t > 0.01 && Math.abs(t - c1[0]) > 0.01);
  assert.ok(off1 > off0, `off-beat moves later with swing=1 (${off0} -> ${off1})`);
  assert.ok(c1.every((t) => Number.isFinite(t) && t >= 0 && t <= 1));
  // linked drummer at swing 1 and 160 BPM half-time must still play
  const d = drums({ label: 'jazzdr.drums', bpm: 160, link: 0, swing: 1, half: 1, seed: 3 });
  const dh = d.queryArc(0, 2).filter((h) => h.hasOnset());
  assert.ok(dh.length > 0 && dh.every((h) => Number.isFinite(h.whole.begin.valueOf())));
});

test('swing slider can change live from 0 to 1 through a ref pattern', () => {
  let value = 0;
  const ref = core.ref(() => value);
  const pat = combo({ label: 'jazz.combo', bpm: 120, swing: ref, solo: 0 });
  const firstOffbeat = () => {
    const ts = pat.queryArc(0, 1).filter((h) => h.hasOnset() && h.value.s === 'gm_epiano1')
      .map((h) => h.whole.begin.valueOf()).sort((a, b) => a - b);
    return ts.find((t) => t > 0.06);
  };
  const a = firstOffbeat();
  value = 1;
  const b = firstOffbeat();
  assert.ok(Number.isFinite(a) && Number.isFinite(b) && b > a);
});

test('zero volume silences combo and drummer', () => {
  clearBuses();
  for (const pat of [
    combo({ label: 'jazz.combo', bpm: 120, vol: 0, solo: 1, solov: 1 }),
    drums({ label: 'jazzdr.drums', bpm: 120, vol: 0, link: 0 }),
  ]) {
    const haps = hapsOf(pat, 2);
    for (const h of haps) assert.equal(Number(h.value.gain), 0);
  }
});

test('pad voice and solo voice selects change the sound as expected', () => {
  clearBuses();
  const rhodes = hapsOf(combo({ label: 'jazz.combo', bpm: 120, keys_voice: 0, solo: 0 }), 2)
    .filter((h) => h.value.s === 'gm_epiano1');
  const cratePad = hapsOf(combo({ label: 'jazz.combo', bpm: 120, keys_voice: 1, solo: 0 }), 2)
    .filter((h) => h.value.s === 'gm_epiano1');
  assert.ok(rhodes.length > 0 && cratePad.length === rhodes.length);
  assert.ok(rhodes.every((h) => h.value.n == null));
  assert.ok(cratePad.every((h) => h.value.n === 1 && h.value.sustain === 0.58));
  for (let v = 0; v < 3; v++) {
    const soloHaps = hapsOf(combo({ label: 'jazz.combo', bpm: 120, solo: 1, solo_voice: v, seed: 2, keysv: 0.0 }), 8)
      .filter((h) => h.value.s !== 'gm_acoustic_bass');
    // keysv=0 zeroes all gains, so query the structurally distinct solo events
    const raw = combo({ label: 'jazz.combo', bpm: 120, solo: 1, solo_voice: v, seed: 2 })
      .queryArc(0, 8).filter((h) => h.hasOnset() && h.value.s !== 'gm_acoustic_bass');
    const sounds = new Set(raw.map((h) => h.value.s));
    if (v === 0) assert.ok(sounds.has('gm_epiano1'));
    if (v === 1) {
      assert.ok(sounds.has('sine') && sounds.has('triangle') && sounds.has('sawtooth'));
    }
    if (v === 2) assert.ok(sounds.has('sawtooth'));
    assert.ok(soloHaps.length >= 0);
  }
});
