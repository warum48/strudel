---
title: STRUDEX · Braids · Strudel
---

::: lead
Braids is a macro oscillator: pick a synthesis **model**, then shape it almost
entirely with two knobs — **Timbre** and **Color**. This version runs as one
Kabel voice, so every model is computed sample by sample and all controls live
inside the instrument card in TONE.
:::

## How it works

A single oscillator algorithm is chosen by the **Model** switch. Timbre and
Color are macros: their meaning changes with the model, which is the point of
the design — one pair of hands can explore very different timbres without
learning a new panel each time. Transpose, envelope, filter and lo-fi stages sit
after the oscillator.

## Models

| Model | Character | Timbre | Color |
|---|---|---|---|
| morph | Pulse wave with moving width | Pulse width | PWM depth + rate |
| tri saw | Three detuned saws | Detune | Stereo spread |
| swarm | Seven saws | Detune | Stereo spread |
| fm | Two-operator FM | FM index | Carrier/modulator ratio |
| fb fm | Saw-modulated feedback FM | Mod depth | Second modulator |
| bell | Inharmonic FM with a falling index | Brightness | FM ratio |
| additive | 16 sine partials | Brightness / slope | Odd/even balance |
| vowel | Saw through three formants | Vowel position (a–e–i–o–u) | Breath noise |
| noise | Band-passed noise at the note pitch | Resonance | Filter offset |
| dust | Sparse crackle gated by pitch | Density | Resonance |
| kick | Sine with a pitch drop | Decay length | Punch |
| pluck | Saw with a filter envelope | Brightness | Decay |
| lofi | Crushed square | Bit depth | Sample-rate reduction |

## Controls

- **Model** — 13 algorithms (in the instrument card in TONE).
- **Timbre / Color** — the two macros above.
- **Trans / Fine** — coarse (±2 octaves around the centre slider value) and ±50 cents.
- **FM** — built-in vibrato depth in semitones.
- **Atk / Dec / Sus / Rel** — amp envelope. Kick and pluck override decay/sustain to stay percussive.
- **Tenv** — envelope-to-filter depth; in FM models 3–4 it also drives the FM index, so the tone evolves inside a held note.
- **Cut / Res** — resonant low-pass. `Cut` at its maximum bypasses the filter.
- **Bits / Rate** — output bit depth and sample-rate reduction (`Bits = 16`, `Rate = 1` are clean).
- **Rev / Dly / Dly time / Dly feedback** — reverb and tempo-relative delay send.

## Scenes and things to try

- **sawpad** — triple saw, slow attack, wide detune: a warm synth pad.
- **fmbass** — two-op FM an octave down, short decay; push Tenv for a growling bass.
- **bell** — inharmonic FM with no sustain; long release and extra reverb for bells.
- **vowel** — saw formants, set Color low for clean vowels or high for whispered breath.
- **pluck** — short filter-envelope pluck; lower Bits/Rate for a lo-fi rim.
- **lofi** — square + bit/sample-rate reduction; Works well as a chiptune lead or gritty rhythm.

The filter envelope (`Tenv`) is the easiest way to make a static model move:
try `vowel` or `additive` with a slow Dec and high Tenv. For noise and dust,
Timbre is the main tone control — their character depends less on pitch than
the tonal models do.
