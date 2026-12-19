---
title: STRUDEX · Jazz Combo
---

::: lead
A rule-based jazz rhythm section in one lane: rootless Rhodes comping,
walking bass and a seeded solo, generated from harmony rules instead of
samples of existing music. No AI, no corpus: voice leading, chord tones,
approach notes and a chord-scale solo. It publishes the **Jazz** control bus
so the separate **Jazz Drummer** follows its mood.
:::

## How it works

**1. Harmony.** A built-in form loops over the key (`root`): classic ii-V-I,
12-bar jazz blues, minor ii-V-i or a I-vi-ii-V turnaround. Each bar has a
chord symbol and its chord scale.

**2. Rhodes comping.** Each chord is voiced rootless with Bill Evans A/B
forms (3-5-7-9 and 7-9-3-5 families). Across the form the voices take the
shortest path (smallest semitone movement, with a register pull to the middle
of the keyboard), so ii-V-I changes glide instead of jumping. Comping rhythms
are a table of swing patterns (Charleston, anticipation, sparse, syncopated,
push, ballad, two-three, offbeat); `mood` and `dens` choose how busy they are.

**3. Walking bass.** Each bar is planned backward: beat 1 is the chord root,
beat 4 is an approach note to the next root (mostly chromatic, sometimes
diatonic or double-chromatic), beats 2 and 3 are the nearest chord tone and
scale passing tone between them. Some bars split beat 4 into an eighth-note
enclosure; the contour alternates up and down every two bars.

**4. Solo.** Seeded cells (3-up/1-back, arpeggio, turn, climb, fall, arc) run
on the chord's scale and start on a guide tone (3rd, 7th or 9th). Rests are
part of the phrase; `solo` is both the solo's gate level and its chance to
play in a bar.

**5. Swing.** The off-beat eighth sits later at slow tempos and straightens
as the tempo rises (short note near 100 ms, ratio 0.50-0.78). The ratio is
baked into the timing of every 16th subdivision, so comping, solo and the
drummer all breathe together.

## Voices

- **Rhodes** — General MIDI electric piano 1 (`gm_epiano1`), soft filter
  (`cut`), room amount (`verb`).
- **Bass** — General MIDI acoustic bass (`gm_acoustic_bass`).
- **Solo** — the same Rhodes voice, slightly brighter.

## Controls (TONE → Jazz Combo)

**Jazz Brain** — `mood` (relaxed ↔ driving), `dens` (comping density),
`form` (harmony form), `root` (key), `swing` (straight ↔ full swing),
`solo` (solo level / activity), `keysv` / `bassv` (Rhodes / bass balance),
`seed` (new solo and comping choices).

**Rhodes Tone** — `cut` (low-pass filter, reaches 50 Hz), `verb` (room).

**MIXER** — `vol` row mutes or solos the whole combo.

## Link with Jazz Drummer

While a Jazz Combo is in the track, it publishes `Jazz.mood`, `Jazz.dens` and
`Jazz.swing`. The separate **Jazz Drummer** helper reads these automatically
(`link: 1`): turning `mood` down on the combo relaxes the drummer too, and
automating `jazz.brain.mood` moves the whole band. Set `link: 0` on the
drummer (or `bus: ''` on the combo) to break the link.

## In a track (panel helper)

Press **ADD COMPLEX INSTRUMENT** in the TONE column and choose **Jazz Combo**:

```js
$: jazzCombo({
  label: 'jazz.combo',
  vol: slider(0.8, 0, 1.5, 0.01),
  mood: slider(0.55, 0, 1, 0.005),
  dens: slider(0.5, 0, 1, 0.005),
  form: slider(0, 0, 3, 1),
  root: slider(0, 0, 11, 1),
  swing: slider(1, 0, 1, 0.005),
  solo: slider(0.55, 0, 1, 0.005),
  keysv: slider(1, 0, 1.5, 0.01),
  bassv: slider(1, 0, 1.5, 0.01),
  cut: slider(2400, 50, 8000, 50),
  verb: slider(0.25, 0, 1, 0.01),
  seed: slider(7, 0, 64, 1),
})
```

## Things to try

- Add **Jazz Drummer** after the combo and move the combo's `mood`: from
  `0.15` (soft, sparse comping, quiet ride) to `0.9` (busy comping, louder
  ghost notes, fills).
- Switch `form` to `1` for the 12-bar blues, `2` for a minor ii-V-i, `3` for
  a turnaround; move `root` to transpose the whole section.
- Stack **Jazz Drummer** over a DnB or breakbeat lane with `link: 0` and its
  own `mood` slider: the swing ride sits on top of the break without needing
  the combo.
- Drop `swing` to 0 for straight eighths or a modern fusion feel; raise
  `solo` to 1 and change `seed` for a new line.
- Lower `dens` and `solo` to 0 for a piano-trio bed under a lead instrument;
  lower `keysv` to 0 to keep only walking bass and drums.
