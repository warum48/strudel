---
title: STRUDEX · Moog Model D · Strudel
---

::: lead
A classic three-oscillator Monimoog-style monosynth built from stock Strudel /
superdough controls: three waveforms summed into one PeriodicWave, then one
shared 24 dB transistor ladder filter with emphasis, contour and amp ADSR. No
custom worklet or WASM required. The control set follows the original Model D
front panel.
:::

## How it works

The Model D's defining signal flow is `OSC1 + OSC2 + OSC3 (+ noise) → MIXER →
24 dB ladder VCF → VCA → out`. That shared filter is what makes a Model D sound
like a Model D, so this recipe does **not** stack three separate `$:` lanes
(each lane would get its own per-hap ladder instance).

Instead, `oscWave(P)` adds the three oscillators as harmonic series into one
`s('user')` PeriodicWave:

| Wave | Harmonic amplitude |
|---|---|
| **saw** | `1/n` |
| **square** | `1/n` on odd harmonics |
| **triangle** | `1/n²` on odd harmonics |

Each oscillator has its own waveform, octave (`16' / 8' / 4'`) and mixer level.
The PeriodicWave's base note is set one octave below the played note so the
16' oscillator's fundamental is representable; 8' doubles harmonic indices and
4' quadruples them. The summed spectrum is normalised by the oscillator level
sum so the mix level does not jump when levels change.

That single oscillator node then feeds superdough's real `ladder-processor`
(`ftype('ladder')`, the 4-pole transistor ladder with `frequency`, `q`,
`drive` and resonance feedback) plus `lpenv` and `lpattack..lprelease` for the
filter contour and `attack..release` for the loudness contour.

The noise mixer is a separate masked `s('pink')` lane through the same ladder
settings. It is deliberately not superdough's `noise` control: that control's
`Wne` teardown double-disconnects the pink BufferSource and throws
`InvalidAccessError` on note end.

## Controls (original front panel)

| Original section | Knobs |
|---|---|
| Oscillator bank | `o1/o2/o3 wave` (`saw / square / tri`), `o1/o2/o3 oct` (`16' / 8' / 4'`) |
| Mixer | `o1/o2/o3 lev`, `noise` |
| Filter | `cut` (Cutoff, log pot), `res` (Emphasis, ≥ 8 self-oscillates), `env` (Amount of Contour), `fatt / fdec / fsus / frel` (Filter contour ADSR) |
| Loudness contour | `atk / dec / sus / rel` |
| Output | `vol` (master level) |

All controls are plain sliders, so TONE knobs, AUTOMATION, LIVE overrides and
scenes work through the panel's normal machinery. Four scenes are included:
`classic bass`, `fat lead`, `scream`, `mellow`.

### Cutoff is a logarithmic pot

The original Model D cutoff pot is audio-taper (logarithmic): equal turns open
equal **octaves**, not equal Hz:

```
cutoffHz = 30 * 2^(cut * 9)     // cut in 0..1 → 30 Hz .. 15.3 kHz over 9 octaves
```

The knob shows the resulting frequency in Hz. `cut = 0.545` is ~900 Hz (the
classic bass default), `0.68` is ~2600 Hz, `0.48` is ~600 Hz. The whole knob
travel is musically useful — there is no dead upper half where the filter is
already wide open. (Previously `cut` was a linear 50–9000 Hz slider: the first
half of the knob covered ~6.5 octaves and the second half barely 1 octave.)

## Differences from the original Model D

The signal flow and front-panel controls are faithful, but this is a software
emulation. Remaining differences:

| Original Model D | Ours | Why |
|---|---|---|
| **Variable pulse width** (pulse wave with width control) | Fixed 50% square | `waveAmp` uses 50% duty square |
| **Individual VCO Tune knobs** | Omitted in pure mode | Three oscillators share one frozen PeriodicWave, so they cannot detune against each other |
| **Glide / portamento** | Omitted in pure mode | Not a native superdough control (`Kabel .slide()` only) |
| **Oscillator on/off switches** | Set the oscillator's Mixer level to `0` | Equivalent sound, different UI |
| **Modifiers / Osc Mod / Mod Mix**, **External input** | Not implemented | The original's modulation bus and audio-in routing are not reproduced |
| **Discrete transistor ladder** | superdough `ladder-processor` (`ftype('ladder')`), fixed `drive = 0.69` (2×) | Close in character, not a component-level model |

For true three-VCO Tune beating and glide, use the Kabel edition
(`model-d-02-kabel.js` / FORM `moogd` preset).

### Controls removed to match the original

Earlier revisions added superdough-specific knobs that are **not** on a Model D
and gave no authentic Model D behaviour, so they are gone:

| Removed knob | What it did |
|---|---|
| `fanchor` (Filter anchor) | Set the filter envelope's reference point relative to the cutoff knob: `0` = unipolar up from cutoff (the original **Amount of Contour**), `0.5` = bipolar around cutoff, `1` = unipolar down. The old `0.5` default made cutoff the *centre* of a bipolar sweep rather than the *floor*, which felt like a different cutoff scale. Now fixed at `0` (unipolar positive). |
| `drive` | Extra ladder gain (`exp(drive)`, `0.69` = 2×); now fixed at the ladder's nominal 2× drive |
| `rev` / `dly` | Room reverb and delay on the voice; added separately in the FX rack when needed |
| `penv` / `pdec` | Pitch-envelope snap on note attack |
| `vib` / `vibmod` | Drift/vibrato LFO (a Model D has no LFO) |

## Things to try

- **Classic bass**: o1/o2 saw at 8', o3 saw at 4', Cut ~900 Hz (`0.545`),
  Emphasis ~3, Contour ~3, short Decay, low Sustain — the punchy Minimoog low end.
- **Fat lead**: two saws + square, open Cut ~2600 Hz (`0.68`), longer Decay,
  Sustain ~0.6.
- **Scream**: raise Emphasis past 8 for ladder self-oscillation, Contour ~5,
  and sweep Cut with the `moog.modeld.cut` automation lane.
- **Mellow**: triangle-heavy mix, Cut ~600 Hz (`0.48`), Emphasis 1, slow Decay.

## Limits (pure Strudel)

Because the three oscillators share a single PeriodicWave, **independent
per-oscillator detune beating is not reproduced**, and glide is not available.
The voice would need to be a Kabel `.worklet()` (or WASM plugin) for those —
see `Moog Model D · Kabel`.
