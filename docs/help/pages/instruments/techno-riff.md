---
title: STRUDEX · Techno Riff
---

::: lead
A generative techno riff machine: a seeded monophonic loop built by
mathematical rules — a scale random walk, a soft Euclidean gate mask, chord-tone
anchors on beats — then transformed bar by bar and mutated every 4-bar phrase.
No samples and no AI. The voice can be switched inside the same riff —
**Stock Synth**, **Acid 303** or **BIA lite** — without rebuilding the pattern;
each voice keeps its own knob values.
:::

## How it works

**0. Track key.** With `follow = 1` (the default) the riff follows the host
track's key: first the key named in its comments (`A minor pentatonic`,
`KEY: F# dorian`), otherwise a note-histogram analysis of the track's note
strings. If nothing is found (or `follow = 0`), the `root` and `mode` sliders
are used. The header shows `· auto` when the track key is active.

**1. The loop.** The riff works on a 16-step (16th-note) grid and a loop of
`len` steps (4–16). Shorter loops cross the bar line, so the pattern can
polymeter against the 4/4 bar.

**2. The gate (rhythm).** Notes are placed by mixing two rules:

- a Euclidean mask (Bjorklund) with `round(dens × len)` pulses, and
- a seeded random gate at density `dens`.

`euclid` sets the mix: `1` plays the exact Euclidean pattern, `0` plays pure
seeded randomness, values in between bias the random gate toward the Euclidean
mask. The first loop slot is always anchored (when `dens > 0`). Rhythm
generation for drums comes later; this gate only decides where riff notes land.

**3. The pitches (motif).** A seeded random walk in scale degrees inside the
chosen mode and `span` (scale steps, 0 is the root). `leap` sets how often it
jumps 3–5 scale steps instead of moving stepwise. On every 4th loop slot (the
beats) the walk is pulled toward a chord tone (root / fifth / octave) with
probability `anchor`; slot 0 is always the root. The result is folded back into
the span, so the riff stays in register.

**4. Phrase drift (Turing Machine idea).** Every 4-bar phrase (`epoch`) a few
loop slots are re-rolled relative to the base motif: `vary` sets how many gates
flip and how many degrees shift by 1–2 scale steps. `vary = 0` freezes the riff
forever; around `0.3` it evolves slowly; `1` is a wilder mutation.

**5. Bar rules.** Bar 1 of every 4-bar phrase is always the theme (`A`). Each
later bar may be transformed, with probability `turn`:

- `rot+N` — rotate the loop by N steps,
- `tr+N` — transpose by N scale steps (folded at the edges),
- `inv` — invert the contour around the span,
- `ret` — retrograde (reverse the loop),
- `fill` — add notes in the gaps at neighbouring pitches.

`turn = 0` gives `A A A A`; `turn = 1` transforms every bar 2–4.

**6. Accents.** `acc` is the chance a note is accented: an accent raises level
and filter envelope amount, the classic acid lilt. Everything is deterministic
from the sliders and `seed` — the same settings always replay the same riff.

## In a track (panel helper)

Press **ADD COMPLEX INSTRUMENT** in the TONE column and choose **Techno Riff** to
insert a ready lane:

```js
$: technoRiff({
  voice: 'stock',          // 'stock' | 'acid303' | 'bia'
  label: 'riff.riff',
  vol: slider(0.7, 0, 1.5, 0.01),
  dens: slider(0.62, 0, 1, 0.005),
  // ...the rest of the brain controls as slider(...)
})
```

Controls appear under **TONE → Techno Riff**: **Riff Brain** (pattern rules +
the **Voice** selector) and the active voice's controls (**Stock Synth**,
**Acid 303** or **BIA lite**). Switching **Voice** keeps the same riff and
brings up that voice's knobs; each voice remembers its own settings in the
lane's `voiceParams` object. The `vol` row joins the MIXER with mute/solo and a
level meter. The helper follows the panel tempo and plays on top of the track's
own lanes.

## The visualization

Opening the Techno Riff group shows a live riff display:

- **Header** — key and mode (with `· auto` when detected from the track), loop
  length, seed.
- **Step grid** — 16 columns (steps), one row per scale degree with note names.
  Green blocks are notes, orange blocks are accents, the bright outline is the
  step being played. Dashed vertical lines mark loop boundaries when `len` is
  shorter than 16.
- **Phrase strip** — the four bars of the current phrase with each bar's rule
  (`A`, `rot+2`, `tr+4`, `inv`, `ret`, `fill`); the current bar fills as it
  plays.
- **Footer** — bar, phrase (epoch), rule, drift count, Euclidean pulses
  `E(pulses/len)` and the current `dens` / `euclid`.

The picture is computed from the same `planBar()` the audio uses, so it matches
every knob move immediately.

## Controls

**Riff Brain**

- `dens` — note density / number of Euclidean pulses.
- `euclid` — mix between Euclidean mask (1) and seeded random gate (0).
- `len` — loop length in steps (4–16); shorter loops cross the bar.
- `follow` — 1 = follow the host track's key (comments or note analysis);
  0 = use the `root` / `mode` sliders below.
- `mode` — manual key/mode when `follow = 0` (or as fallback): 0 Aeolian,
  1 Phrygian, 2 Dorian, 3 minor pentatonic, 4 blues, 5 harmonic minor,
  6 Locrian, 7 Ionian (major), 8 Lydian, 9 Mixolydian, 10 major pentatonic.
- `root` — root pitch class (0 = C, 1 = C#, … 11 = B); `oct` — octave offset
  (−2…+2); `span` — pitch range in scale steps (4–16).
- `leap` — chance of a 3–5-step leap instead of a step.
- `anchor` — pull toward root/fifth/octave on every 4th loop slot.
- `vary` — phrase drift (mutation) amount; 0 = frozen.
- `turn` — chance that bars 2–4 get a transform.
- `acc` — accent probability.
- `seed` — the riff's random character; change it for a new riff.
- `vol` — output level (MIXER row).

**Voice selector**

- `voice` — **Stock Synth**, **Acid 303** or **BIA lite**. The brain stays
  the same; only the sound source changes. Extra voices can be registered as
  voice kits and appear in this selector automatically.

**Stock Synth**

- `wave` — 0 sawtooth, 1 square.
- `cut` — low-pass cutoff (50–8000 Hz); `res` — resonance; `env` — filter
  envelope amount; `fdec` — filter envelope decay.
- `dec` — amplitude decay per note.

**Acid 303**

Full voice notes and clean-sound recipes: [Acid 303](/web/help/acid-303.html).

- `wave` — saw/square; `cut` (50–4200 Hz), `res`, `env`, `dec` — the 303
  filter and decay; `accent` — accent depth; `drive`, `muffler`, `beef` —
  saturation; `sub`, `bass` — low-end restoration; `aAtt`, `rel` — attack and
  release; `accDecay`, `slop`, `cutJitter` — accent decay, analog detune and
  cutoff wobble; `room`, `delay`.

**BIA lite**

- `attack`, `decay`; `morph`, `fold`, `harm`, `spread`, `noise`, `penv` — the
  additive/folding engine; `mode` — 0 skin, 1 liquid, 2 metal; `range` — bass /
  alto / treble (±octave); `cut`, `res`, `room`, `delay`.

## Things to try

- `vary = 0` for a hypnotic looping riff; raise `turn` for A A' A'' BBB-like
  movement.
- `len = 7` or `len = 12` against the 4/4 bar for a shifting, polymetric riff.
- Start with `dens` low and `euclid = 1`: the gate is an even Euclidean pulse
  train; lower `euclid` to let the seeded gate scatter it.
- Raise `acc` to 0.4–0.6 with `res` above 10 and `env` around 2.5 for an acid
  squelch.
- Switch `mode` through Phrygian / harmonic minor / blues to move from dark
  techno to a rawer acid character.
- Change `seed` to roll a new riff; `root`/`oct` to place it in the track's key.
- Leave `follow = 1` for an in-key riff; set `follow = 0` to override the
  detected key and use `root`/`mode` manually.
- Keep the same `seed`/brain and switch `voice`: compare Stock, Acid 303 and
  BIA lite on the same riff; each voice remembers its own knob values.

## Harmony Bus

The **harmony role** select in **Riff Brain** defaults to **Auto**: the riff
follows the active Harmony leader (or a leading Jazz Pad) for key/scale, and
falls back to its own `follow` / `root` / `mode` when there is no leader.
**Lead** publishes the riff's key/scale on `Harmony`; **Free** ignores the
bus. The optional `harmonyBus` option changes the input bus. See the
**Harmony Bus** guide.
