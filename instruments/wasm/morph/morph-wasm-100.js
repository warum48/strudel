// MORPH TABLE WASM - morphing wavetable oscillator (WASM voice, panel only)
// 96 BPM - one melodic lane: an 8x8 grid of harmonic spectra per bank with
// bilinear X/Y morphing, continuous while a note is held (the DSP rebuilds the
// spectrum every block from the live parameters), tilt, ADSR and a resonant
// low pass. Same instrument idea as MORPH TABLE 01, but the voice is the real
// WASM engine from instruments/wasm/strudex-wasm: s('morph'), registered by
// web/strudex-voices.js from the module manifest. One module instance per note.
//
//   MORPH   x, y address the grid; bank picks the family (Clean / Formant /
//           Metal); tilt shades the result after the morph.
//   PITCH   coarse / fine / glide; pitch CV depth.
//   ENVELOPE attack, decay, sustain, release.
//   OUTPUT  level, cutoff, resonance.
// Mini-notation only through m(...) (docs/pitfalls.en.md, Rule #1).
const BPM = 96
setcpm(BPM / 4) // one cycle = one 4/4 bar = 2500 ms

// WASM knobs are `w_<param>` controls so they never clash with core controls.
const WASM_PARAMS = [
  'x', 'y', 'bank', 'tilt', 'coarse', 'fine', 'glide', 'attack', 'decay',
  'sustain', 'release', 'level', 'cutoff', 'resonance', 'pitch_cv',
]
for (const p of WASM_PARAMS) registerControl('w_' + p)

// -- UI manifest ----------------------------------------------------
const UI = {
  switches: {
    bank: ['A · Clean', 'B · Formant', 'C · Metal'],
  },
  switchTargets: {
    bank: 'morph.wt',
  },
  scenes: {
    glass: { bank: 0, 'morph.wt.x': 0.15, 'morph.wt.y': 0.65, 'morph.wt.tilt': 0.75 },
    vowel: { bank: 1, 'morph.wt.x': 0.3, 'morph.wt.y': 0.5, 'morph.wt.tilt': 0.4 },
    metal: { bank: 2, 'morph.wt.x': 0.6, 'morph.wt.y': 0.3, 'morph.wt.tilt': 0.55 },
    dark: { bank: 0, 'morph.wt.x': 0.75, 'morph.wt.y': 0.25, 'morph.wt.tilt': 0.2, 'morph.wt.cutoff': 2400 },
  },
}

// -- switches (top-level, min 0, step 1) -------------------------------
const bank = slider(0, 0, 2, 1)

// -- mixer -----------------------------------------------------------
const instruments = {
  morph: {
    name: 'Morph Table',
    wt: {
      name: 'WASM',
      vol: slider(0.5, 0, 2, 0.01),
      level: slider(0.8, 0, 1.5, 0.01), // WASM output gain
      x: slider(0.25, 0, 1, 0.001), // morph X
      y: slider(0.5, 0, 1, 0.001), // morph Y
      tilt: slider(0.55, 0, 1, 0.001), // brightness tilt after the morph
      coarse: slider(0, -24, 24, 1), // semitones
      fine: slider(0, -50, 50, 0.1), // cents
      glide: slider(0.02, 0, 2, 0.001), // portamento, seconds
      attack: slider(0.15, 0.0005, 4, 0.0005),
      decay: slider(0.8, 0.001, 4, 0.001),
      sustain: slider(0.75, 0, 1, 0.001),
      release: slider(1.6, 0.001, 8, 0.001), // tail time for note-off
      cutoff: slider(7000, 50, 12000, 10),
      resonance: slider(0.15, 0, 1, 0.001),
      pitch_cv: slider(12, 0, 48, 0.1), // pitch CV depth (st per 1.0)
      rev: slider(0.35, 0, 1, 0.01),
      dly: slider(0, 0, 1, 0.01),
      dlytime: slider(0.375, 0.05, 1, 0.005),
      dlyfb: slider(0.35, 0, 0.9, 0.01),
    },
  },
  fx: {
    reverb: {
      name: 'Reverb',
      size: slider(4, 1, 8, 0.1),
    },
  },
}
const { morph, fx } = instruments
const wt = morph.wt

// -- line: D minor pentatonic over a four-bar root walk ----------------
const LINE = m('<0 2 4 6> 4 2 7 4 0 4 2 9')
const ROOT = m('<0 5 3 4>')

$: note(LINE.add(ROOT).add(50))
  .s('morph')
  .w_x(wt.x)
  .w_y(wt.y)
  .w_bank(bank)
  .w_tilt(wt.tilt)
  .w_coarse(wt.coarse)
  .w_fine(wt.fine)
  .w_glide(wt.glide)
  .w_attack(wt.attack)
  .w_decay(wt.decay)
  .w_sustain(wt.sustain)
  .w_release(wt.release)
  .w_level(wt.level)
  .w_cutoff(wt.cutoff)
  .w_resonance(wt.resonance)
  .w_pitch_cv(wt.pitch_cv)
  .release(wt.release)
  .gain(wt.vol)
  .room(wt.rev).roomsize(fx.reverb.size)
  .delay(wt.dly).delaytime(wt.dlytime).delayfeedback(wt.dlyfb)
  .label('morph.wt')
