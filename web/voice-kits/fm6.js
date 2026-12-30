// FM6 voice kit: the FM6 FM-synth engine as a playable oscillator for the riff
// shell (`technoRiff({ voice: 'fm6' })`). It picks a stock FM6 patch and
// exposes the macro controls; the full 154-parameter editor lives in the
// fm6Synth lane. The `fm6wasm` sound is registered by web/fm6.js (the panel
// initialises the FM6 lane at startup).

import {
  FM6_PRESET_NAMES,
  FM6_PRESETS,
  MACRO_DEFAULTS,
  buildEnginePatch,
  patchReleaseSeconds,
} from '../fm6-patch.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

export const fm6 = {
  id: 'fm6',
  title: 'FM6 Synth',
  kind: 'wasm',
  params: [
    { key: 'preset', label: 'Preset', def: 0, min: 0, max: FM6_PRESET_NAMES.length - 1, step: 1, options: FM6_PRESET_NAMES.slice(), desc: 'Stock FM6 patch.' },
    { key: 'atk', label: 'Atk x', def: 1, min: 0.25, max: 4, step: 0.05, desc: 'Attack time multiplier over the patch envelope.' },
    { key: 'dec', label: 'Dec x', def: 1, min: 0.25, max: 4, step: 0.05, desc: 'Decay time multiplier over the patch envelope.' },
    { key: 'rel', label: 'Rel x', def: 1, min: 0.25, max: 4, step: 0.05, desc: 'Release time multiplier over the patch envelope.' },
    { key: 'bright', label: 'Bright', def: 0, min: -63, max: 63, step: 1, desc: 'Brightness: raises or lowers modulator levels.' },
    { key: 'spread', label: 'Spread', def: 0, min: 0, max: 30, step: 1, desc: 'Detune spread between operator pairs.' },
    { key: 'cut', label: 'Cutoff', def: 12000, min: 50, max: 16000, step: 50, desc: 'Post low-pass filter cutoff.' },
    { key: 'room', label: 'Room', def: 0, min: 0, max: 1, step: 0.01, desc: 'Reverb send.' },
    { key: 'dly', label: 'Delay', def: 0, min: 0, max: 1, step: 0.01, desc: 'Delay send.' },
  ],
  play(note, v, ctx = {}) {
    const idx = clamp(Math.round(num(v.preset, 0)), 0, FM6_PRESET_NAMES.length - 1);
    const name = FM6_PRESET_NAMES[idx];
    const patch = FM6_PRESETS[name] || FM6_PRESETS[FM6_PRESET_NAMES[0]];
    const macros = {
      ...MACRO_DEFAULTS,
      atk: clamp(num(v.atk, 1), 0.25, 4),
      dec: clamp(num(v.dec, 1), 0.25, 4),
      rel: clamp(num(v.rel, 1), 0.25, 4),
      bright: clamp(num(v.bright, 0), -63, 63),
      spread: clamp(num(v.spread, 0), 0, 30),
    };
    const flat = buildEnginePatch(patch, macros);
    const release = patchReleaseSeconds(patch, macros);
    const vel = clamp(num(note.vel, 0.85), 0.01, 1);
    const vol = Math.max(0, num(v.vol, 0));
    const poly = Math.max(1, num(ctx.poly, 1));
    const acc = note.acc ? 1.12 : 1;
    const durBars = Math.max(num(note.dur, 1 / 16), 1 / 16);
    return {
      s: 'fm6wasm',
      note: clamp(num(note.midi, 48), 0, 127),
      gain: vol * 0.9 * vel * acc / Math.sqrt(poly),
      cutoff: clamp(num(v.cut, 12000), 50, 16000),
      room: clamp(num(v.room, 0), 0, 1),
      delay: clamp(num(v.dly, 0), 0, 1),
      fmVel: vel,
      fmFlat: flat,
      fmRelease: release,
      fmGate: clamp(durBars * 16, 0.05, 64),
      fmBrain: 'voice-kit',
    };
  },
};
