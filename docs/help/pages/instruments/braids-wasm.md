---
title: STRUDEX · Braids · WASM
---

::: lead
The WASM voice is the same Braids idea computed by real DSP: 21 algorithms,
audio-rate modulation and a complete envelope section. Each note gets its own
instance, so overlapping release tails ring out naturally instead of cutting
each other. Requires the STRUDEX panel (`s('braids')`).
:::

## How it works

A mono oscillator voice with two macros (**Timbre**, **Color**) and a
model-dependent algorithm. Pitch, gate and the envelope are driven per note;
VCA mode decides whether the voice is gated or runs as a drone. Model loudness
is normalised inside the instrument, so switching models does not suddenly
clip or disappear.

## Models

**csaw · morph · saw+square · sine/tri fold · buzz · sync · triple saw · saw
swarm · fm · feedback fm · vowel · wavetable · additive · pluck · noise · kick ·
hat · snare · dust · bells · toy**

Timbre and Color keep their usual Braids role: tone brightness / symmetry /
ratio and a second axis (pulse width, FM ratio, vowel, fold amount, etc.).
Percussive models (kick, hat, snare, pluck) ignore the note's sustain and
produce their own short shape.

## Controls

- **Model** — 21 algorithms; switched in the instrument card.
- **Timbre / Color** — the two macro controls.
- **Coarse / Fine** — pitch in semitones (±24) and cents (±50).
- **FM** — pitch-CV depth in semitones per 1.0 input (vibrato uses the dedicated pair below).
- **Vib depth / Vib rate** — built-in vibrato, in semitones and Hz.
- **Glide** — portamento time between notes.
- **VCA mode** — `envelope` (notes have attack/decay/sustain/release) or `drone` (the oscillator ignores the gate; useful for pads and self-running layers).
- **Attack / Decay / Sustain / Release** — amp envelope.
- **Env > timbre / color / pitch** — route the envelope to the macros or to pitch: a very musical way to make one held note move.
- **Level** — voice output trim; **Bits / Rate / Drive** — bit depth, sample-rate reduction and output drive.
- **Cut / Res** — resonant low-pass after the voice (`Cut` max bypasses it).
- **Rev / Dly / Dly time / Dly feedback** — reverb and delay.

## Scenes and things to try

- **sawpad** — saw swarm or similar dense-saw model with a slow attack and long release.
- **fmbass** — FM model, coarse octave down, short decay; lower Cut for a round sub-bass.
- **bell** — bells model with zero sustain and a long release; add reverb.
- **vowel** — vowel model, slow envelope-to-timbre for a talking pad.
- **pluck** — pluck model with a short envelope and high Cut.
- **toy** — low-fi toy model; lower Bits to 4–8 and raise Rate for crunchy narrow bandwidth.

`VCA mode = drone` ignores Attack/Decay/Release and the gate, so notes become
sustained tones until the voice is released. Use it sparingly, or automate the
filter to keep the drone moving. For sweeps, map `Env > timbre` and raise Decay
instead of automating Timbre — the movement repeats on every note.
