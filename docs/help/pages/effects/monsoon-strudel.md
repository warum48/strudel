---
title: STRUDEX · Monsoon · Strudel
---

::: lead
Monsoon is the 12 hp Clouds variation with four separate "blend" controls —
Dry/Wet, Spread, Feedback and Reverb — plus Parasites-style modes. This
Strudel version keeps those four as independent sliders/automation lanes and
adds beat-synced slice stutter. The source is again the built-in CS-80 voice.
:::

## How it works

The signal path is the same idea as Clouds: CS-80 source → delay-line history →
grain/loop/resonator stage → independent blend stages. What is different is
that the four blend functions are **separate controls**, so you can, for
example, keep the stereo spread fixed while automating dry/wet and feedback on
different curves. The added `beat` mode is a tempo-synced stutter that slices
the history on the beat grid.

## Modes

| Mode | What it does |
|---|---|
| **grain** | Random grain cloud, density/texture-shaped. |
| **stretch** | Regularly spaced grains: pitched time-stretch. |
| **loop** | Repeating window from the history. |
| **oliverb** | Dense, pitched, shimmer-like cloud: octave/interval-shifted grain haze. |
| **resonestor** | Chord-table resonator bank: modal/string-like pitches ringing from the input. |
| **beat** | Tempo-synced slice stutter — repeats short slices on the beat grid. |

`Quality` sets buffer length and bit depth (16-bit stereo 1 s → 8-bit mono 8 s).
`Freeze` loops a window at `Freeze at` for frozen textures.

## Controls

- **Switches**: Preset (brass/pad/strings), Mode (six modes), Quality, Freeze.
- **Monsoon**: Pos, Size, Pitch, Dens, Tex, **Dry/Wet**, **Spread**,
  **Feedback**, **Reverb**, Freeze at, Fb time, Cut, Cut live.
- **CS-80 source**: the same voice controls as on the CS-80 page (detune, PW,
  sub, filter envelope, ring, PWM, vibrato, scoop, chorus).

## Scenes and things to try

- **cloud** — grain mode, moderate density/texture: classic granular cloud.
- **chamber** — stretch mode, strings preset: choir-like stretched pad.
- **wash** — loop mode, large size, high texture: slowly moving loop wash.
- **shimmer** — oliverb mode, pitch 31 (up ~7 semitones?), feedback 0.55: a
  pitched shimmer cloud; use it on a held pad and automate Spread.
- **resonator** — resonestor mode, blend high: plucked/ringing modal response
  from the CS-80 input.
- **beat** — beat mode, short size 0.35, dens 0.33: rhythmic stutter/glitch.
- **frozen** — freeze on, 8-bit stereo: frozen grain pad.

Use the independent blend lanes as performance controls: rolling off Spread
makes the image mono; pushing Feedback above ~0.6 with high blend can build a
cloud, so automate Feedback up and down rather than leaving it high. Oliverb
and Resonestor respond well to slow Position changes; Beat mode works best with
short notes or a percussive source.
