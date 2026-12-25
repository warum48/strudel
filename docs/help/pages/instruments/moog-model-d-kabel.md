---
title: STRUDEX · Moog Model D · Kabel
---

::: lead
The classic three-oscillator Model D monosynth, with the controls of the
original front panel: Controllers (Glide), Oscillator bank (wave / range / tune
per VCO), Mixer (3 oscillators + Noise), Filter (Cutoff / Emphasis / Amount of
Contour + filter contour ADSR) and Loudness contour (amp ADSR). Three separate
Kabel oscillators run inside one `generic-processor` worklet, then share one
real 24 dB transistor ladder filter (`ftype('ladder')`). This is also the
`moogd` preset in FORM `+ OSCILLATOR`.
:::

## How it works

`model-d-100.js` (the pure-Strudel edition) sums the three waveforms into one
`s('user')` PeriodicWave. That is cheap and gives one shared ladder, but because
all three oscillators share a single frozen spectrum, they cannot drift against
each other — **independent Tune beating is not reproduced**, and there is no
glide.

This edition moves the oscillator bank into one Kabel `.worklet()` program
(`MODELD_SRC`). Three separate oscillator nodes — `saw`, `pulse` (square) and
`tri`, selectable per oscillator — each get their own frequency:

```
osc frequency = sFreq * 2^(octave) * 2^(tuneCents / 1200)
```

Each VCO has its own **Tune** knob in cents (`t1 / t2 / t3`, -50..+50), exactly
like the three Tune knobs on the original. The default `-6 / 0 / +7` cents is a
slight spread so the oscillators beat slowly against each other, the way a real
analogue Model D does when it is tuned by hand. Set all three to `0` for a
dead-on unison.

All three oscillators are summed into **one** worklet output, so superdough's
`ladder-processor` still sees one signal and builds **one** shared 24 dB ladder
(`cutoff / resonance / lpenv / lpattack..lprelease`). The whole voice costs 2
worklets per note — 1 `generic-processor` + 1 `ladder-processor` — the same
order as the pure-Strudel edition, not three separate ladders.

### Glide / portamento

A pure pattern helper `glideSemis` looks up the previous note's pitch for every
onset (looking back up to 2 cycles, so bar boundaries glide too) and emits
`prevNote - curNote` in semitones. The worklet converts that to a frequency
ratio `2^(semis/12)` and ramps all three oscillators exponentially from the
previous pitch to the new one over `glide` seconds, using a gate-driven ADSR
envelope:

```
let ge = sGate.adsr(0.001, glide, 0, 0.001);   // 1 → 0 over glide seconds
let f  = pow(glideRatio, ge).mul(sFreq);        // prev pitch → target pitch
```

The interval is exact for any jump (no fixed ±N semitones), and it is the same
technique as Switch Angel's `glide` (`docs/switchangel-recipes.md` §1). A
per-note worklet cannot hold a persistent `slide` state between notes, so this
pitch-envelope approach is what reproduces the audible slide faithfully on a
monophonic line. Set `glide = 0` for no portamento.

## Controls (original front panel)

| Original section | Knobs |
|---|---|
| Controllers | `glide` (Glide time) |
| Oscillator bank (3 VCOs) | `o1/o2/o3 wave` (`saw / square / tri`), `o1/o2/o3 oct` (`16' / 8' / 4'`), `t1 / t2 / t3` (Tune, cents) |
| Mixer | `o1/o2/o3 lev`, `noise` (Noise fader) |
| Filter | `cut` (Cutoff, log pot), `res` (Emphasis), `env` (Amount of Contour), `fatt / fdec / fsus / frel` (Filter contour ADSR) |
| Loudness contour | `atk / dec / sus / rel` (amp ADSR inside the worklet) |
| Output | `vol` (master level) |

Six top-level switches (`o1/o2/o3 wave` and `o1/o2/o3 oct`) and four scenes
(`classic bass`, `fat lead`, `scream`, `mellow`) are wired to `moog.modeld`.

### Cutoff is a logarithmic pot

The original Model D cutoff pot is audio-taper (logarithmic): equal turns of
the knob open equal **octaves**, not equal Hz. Ours now matches that:

```
cutoffHz = 30 * 2^(cut * 9)     // cut in 0..1 → 30 Hz .. 15.3 kHz over 9 octaves
```

The knob shows the resulting frequency in Hz. `cut = 0.545` is ~900 Hz (the
classic bass default), `0.68` is ~2600 Hz, `0.48` is ~600 Hz. The whole knob
travel is now musically useful — there is no dead upper half where the filter
is already wide open. (Previously `cut` was a linear 50–12000 Hz slider: the
first half of the knob covered ~7 octaves and the second half barely 1 octave,
so almost all the audible change happened in the first third of the turn.)

## Differences from the original Model D

The signal flow and the front-panel controls are faithful, but this is a
software emulation, not a circuit model. The remaining differences:

| Original Model D | Ours | Why |
|---|---|---|
| **Variable pulse width** (pulse wave with width control on the oscillator bank) | Fixed 50% square (`pulse(fr, 0.5)`) | Kabel `pulse` is wired at 0.5 duty; no PWM knob |
| **Oscillator on/off switches** | Set the oscillator's Mixer level to `0` | Equivalent sound, different UI |
| **Modifiers / Osc Mod / Mod Mix** (contour-to-oscillator and noise modulation) | Not implemented | The original's modulation bus is not reproduced |
| **External input** mixer fader | Not implemented | No audio-in routing |
| **Discrete transistor ladder** with its exact non-linearity / temperature drift | superdough `ladder-processor` (`ftype('ladder')`), 4-pole transistor ladder with fixed `drive = 0.69` (2×) | Close in character and self-oscillation, not a component-level SPICE model |
| **Individual VCO waveform** tri / saw / square / pulse | `saw / square / tri` (no pulse-width) | See first row |

### Controls we removed to match the original

Earlier revisions added several superdough-specific knobs that are **not** on a
Model D. They gave no authentic Model D behaviour — they were engine extras —
so they are gone from the panel and the chain:

| Removed knob | What it actually did | Why it is not a Model D control |
|---|---|---|
| `fanchor` (Filter anchor) | **This is the one that felt like "a different cutoff scaling" — and it nearly is.** In superdough it sets the *reference point* of the filter envelope relative to the cutoff knob: `0` = envelope opens upward from the cutoff (unipolar positive), `0.5` = envelope swings symmetrically below and above the cutoff (bipolar), `1` = envelope opens downward onto the cutoff (unipolar negative). The sweep width (`env` octaves) does not change, only where the cutoff knob sits inside that sweep. Our old default `0.5` made the cutoff knob the *centre* of a bipolar sweep instead of the *floor*, so turning the cutoff also moved how far the envelope dipped — easy to mistake for a different cutoff scale. It is now fixed at the default `0` (unipolar positive), which is exactly how the original **Amount of Contour** works: cutoff sets the base, contour adds on top. | No such parameter on a Model D; "Amount of Contour" is unipolar positive |
| `drive` | Extra gain into the ladder (`exp(drive)`, `0.69` = 2×) for harsher saturation | The original has no drive knob; the ladder's nominal 2× drive is now fixed |
| `rev` / `dly` | Room reverb and delay on the voice | Not on a Model D; delay/reverb are added separately in the FX rack when needed |
| `penv` / `pdec` | Short pitch-envelope snap on note attack (semitones) | Not on a Model D; a modern synth trick |
| `vib` / `vibmod` | Drift/vibrato LFO (rate in Hz, depth in cents) | A Model D has no built-in LFO; analogue drift comes from the slightly spread Tune knobs |
| `detune` + `d1/d2/d3` | A master detune spread plus three fine tunes (4 knobs for 3 oscillators) | Replaced by the three native **Tune** knobs `t1 / t2 / t3` |

Net result: fewer knobs, each one corresponding to a real Model D control, and
no extra colouring. If you want drive, delay or reverb, add them in the FX
rack — that is what the FX rack is for.

## Tips

- For classic Minimoog bass, leave `t1/t2/t3` around `-6 / 0 / +7` cents and
  `glide` at `0.03–0.06 s` — enough to hear the oscillators beat and the notes
  connect without smearing the line.
- Push the Tune spread to ±20–30 cents and `glide` to `0.1 s` for a fat,
  drifting lead.
- `res` ≥ 8 drives the ladder into self-oscillation; combine with `env` for the
  screaming 'scream' scene.
- Sweep `cut` over the full knob — 30 Hz to ~15 kHz is evenly spaced in octaves.

## CPU / Kabel vs WASM

Both Kabel `.worklet()` and WASM voices create `new AudioWorkletNode` per note
in this engine — `tools/cpu.mjs` counts them identically. Kabel compiles JS
ugens with no `.wasm` load/instantiation per note; WASM compiled C is faster per
sample for heavy DSP. For a 3-oscillator + ladder Model D, Kabel is as light or
lighter than full WASM voices like Braids/Buchla while giving up nothing
tonally. Measure any instrument with `npm run cpu -- <file>`.

## See also

- `Moog Model D · Strudel` (`model-d-100.js`) — pure superdough edition, no
  worklet, no Tune beating or glide.
