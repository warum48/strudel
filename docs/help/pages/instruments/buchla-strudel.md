---
title: STRUDEX · Buchla 259 · Strudel
---

::: lead
A Buchla 259-inspired complex oscillator built from Kabel voices: a sine
principal oscillator is frequency- or amplitude-modulated by a second
oscillator, then sent through a wavefolder and an optional low-pass gate. It is
an inspired recipe, not a circuit copy.
:::

## How it works

- **Principal oscillator** — a sine wave tuned by Trans/Fine.
- **Modulation oscillator** — either tracks the principal by a ratio (audio-rate
  FM/AM) or runs at a fixed Hz rate as an LFO (vibrato/tremolo). Its wave can be
  sine or square.
- **FM index / AM** — modulation depth and amplitude modulation. In LFO range AM
  is tremolo; in track range it becomes buzzy/ring-like.
- **Mod mix** — lets the modulation oscillator be heard on its own.
- **Timbre / Shaper / Symmetry** — a wavefolder after the oscillator:
  Timbre sets fold amount; Shaper chooses sine fold, hard fold or Chebyshev;
  Symmetry feeds an asymmetric wave in and adds even harmonics after folding.
- **Order** — a pitch-tracking harmonic ceiling after the folder (brightness /
  how many harmonics survive).
- **LPG** — low-pass gate depth: filter and level fall together on each note
  (the 292-style pluck).
- **Envelope** — Atk/Dec/Sus/Rel and reverb/delay as usual.

## Controls

| Group | Knobs |
|---|---|
| Switches | Mod range (`track` / `lfo`), Mod wave (`sine` / `square`), Shaper (`sine fold` / `hard fold` / `chebyshev`) |
| Principal | Level, Trans, Fine |
| Modulation | MRatio (track range), MRate (LFO range, Hz), FM index, AM, Mod mix |
| Folder | Timbre, Order, Symmetry |
| Amp | LPG depth, Atk, Dec, Sus, Rel |

## Scenes and things to try

- **fmbell** — track range, ratio 3.5, short attack, zero sustain: an FM bell
  with a long tail.
- **foldlead** — small FM index + strong Timbre and Order: a folded brass/lead
  that gets brighter as Timbre rises.
- **wobble** — LFO range at 5 Hz, AM 0.4: tremolo/vibrato movement on a held
  fold tone.
- **metal** — square modulator, inharmonic ratio 1.41, high FM index: metallic,
  ringing, best with short decay.
- **lpgpluck** — high LPG, short decay, no sustain: woody low-pass-gate plucks.
- **drone** — LFO range at 0.2 Hz, Symmetry 0.5, slow attack/drone envelope:
  evolving background texture.

The modulation oscillator is the heart of the patch: start in `lfo` range with a
low MRate for vibrato/tremolo, then switch to `track` with ratio 1–4 and raise
FM index for classic complex-oscillator tones. Order is the easiest control to
fight harshness: lower it to keep folded highs in check.
