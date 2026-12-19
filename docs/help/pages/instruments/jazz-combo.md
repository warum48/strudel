---
title: STRUDEX · Jazz Combo
---

::: lead
A rule-based acid-jazz / Corea-flavored rhythm section in one lane: comping
pad, walking bass and a seeded solo, generated from harmony rules instead of
samples of existing music. No AI, no corpus: chromatic-mediant and modal
vamps without dominant cadences, quartal/open voicings, voice leading, chord
tones and a chord-scale solo. It publishes the **Jazz** control bus so the
separate **Jazz Drummer** follows its mood and half-time switch.
:::

## How it works

**1. Forms (acid jazz / Corea first).** The built-in forms are relative to the
key (`root`, or the detected track key when `follow` is on):

- **Corea mediant** — `Cm9 | Amaj9 | Fm11 | Ebmaj9` (two bars each):
  chromatic-mediant colors with no dominant cadences;
- **Modal vamp** — `Cm9 | Fm11 | Abmaj7#11 | Ebmaj9`: modal interchange,
  quartal/open colors, no dominants;
- **ii-V-I**, **Jazz blues (12)**, **Minor ii-V-i**, **I-vi-ii-V** — the
  functional standards stay available for traditional playing.

`spice` adds deterministic reharmonisation on dominant chords only (tritone
substitution, backdoor bVII7); the Corea/modal forms have no dominants so they
stay clean.

**2. Comping voicings.** `voicing` selects the vocabulary:

- **Auto** — quartal stacks on `m9`/`m11`/`13sus4`, open So-What spreads on
  `maj9`/`maj7#11`, rootless Evans forms on standard chords;
- **Rootless** — Bill Evans A/B (3-5-7-9 / 7-9-3-5);
- **Quartal** — stacked fourths inside the chord scale (Corea / McCoy Tyner);
- **Open** — four-voice open spreads.

Across the form the voices take the shortest path (smallest semitone movement,
with a register pull to the middle of the keyboard), so changes glide. Comping
rhythms come from a table of swing patterns (Charleston, anticipation, sparse,
syncopated, push, ballad, two-three, offbeat); `mood` and `dens` choose how
busy they are.

**3. Walking bass.** Beat 1 is the chord root, beat 4 an approach note to the
next root (mostly chromatic, sometimes diatonic or double-chromatic); beats 2
and 3 are the nearest chord tone and scale passing tone. Some bars split beat
4 into an eighth-note enclosure; the contour alternates up and down every two
bars. Played on GM acoustic bass (`gm_acoustic_bass`), the same voice as the
Bonobo/crate acid-jazz tracks.

**4. Solo.** Seeded cells (3-up/1-back, arpeggio, turn, climb, fall, arc) run
on the chord's scale and start on a guide tone (3rd, 7th or 9th). Rests are
part of the phrase; `solo` is both the gate level and the chance to play in a
bar. `solo_voice` chooses **Rhodes**, **Theremin** (sine + triangle + detuned
saw, Bonobo-style) or **Moog** (two detuned saws with filter envelope).

**5. Pad voice.** `keys_voice` chooses **Rhodes** (`gm_epiano1`, clean) or
**Crate Pad** (`gm_epiano1:1`, soft attack, long release, phaser — the pad
from the Bonobo v3 track).

**6. Swing and half-time.** The off-beat eighth sits later at slow tempos and
straightens as tempo rises (ratio 0.50–0.78); the ratio is baked into every
16th subdivision. `half` stretches each bar over two cycles for a half-time
feel under fast DnB/breakbeat beds.

## Voices

- **Bass** — GM acoustic bass (`gm_acoustic_bass`).
- **Pad** — GM Rhodes (`gm_epiano1`) or Crate Pad (`gm_epiano1:1`).
- **Solo** — Rhodes, Theremin or Moog-style saw lead.
- **Drummer** — Crate kit (`github:eddyflux/crate`) in the separate **Jazz
  Drummer** helper.

Add the Crate sample map at the top of the track (the panel does not preload
it):

```js
if (typeof samples === 'function') samples('github:eddyflux/crate')
```

## Controls (TONE → Jazz Combo)

**Jazz Brain** — `mood` (relaxed ↔ driving), `dens` (comping density),
`form` (select: Corea mediant / Modal vamp / ii-V-I / blues / minor ii-V-i /
turnaround), `voicing` (select: Auto / Rootless / Quartal / Open), `spice`
(reharmonisation amount on dominants), `follow` (select: Manual / Track key —
a minor key maps ii-V-I and turnaround to minor ii-V-i), `root` (manual key),
`swing`, `solo`, `keys_oct`, `solo_oct`, `half` (select: Normal / Half-time),
`keys_voice` (select: Rhodes / Crate Pad), `solo_voice` (select: Rhodes /
Theremin / Moog), `keysv` / `bassv`, `seed`.

**Rhodes Tone** — `cut` (low-pass filter, reaches 50 Hz), `verb` (room).

**MIXER** — `vol` row mutes or solos the whole combo.

## Link with Jazz Drummer

While a Jazz Combo is in the track, it publishes `Jazz.mood`, `Jazz.dens`,
`Jazz.swing` and `Jazz.half`. The separate **Jazz Drummer** helper reads these
automatically (`link: Follow Combo`): turning `mood` down on the combo relaxes
the drummer too, and `half` stretches both together. Set `link: Free` on the
drummer (or `bus: ''` on the combo) to break the link.

## In a track (panel helper)

Press **ADD COMPLEX INSTRUMENT** in the TONE column and choose **Jazz Combo**:

```js
$: jazzCombo({
  label: 'jazz.combo',
  vol: slider(0.8, 0, 1.5, 0.01),
  mood: slider(0.55, 0, 1, 0.005),
  dens: slider(0.5, 0, 1, 0.005),
  form: slider(0, 0, 5, 1),
  voicing: slider(0, 0, 3, 1),
  spice: slider(0.25, 0, 1, 0.005),
  follow: slider(1, 0, 1, 1),
  root: slider(0, 0, 11, 1),
  swing: slider(1, 0, 1, 0.005),
  solo: slider(0.55, 0, 1, 0.005),
  keys_oct: slider(0, -2, 2, 1),
  solo_oct: slider(0, -2, 2, 1),
  half: slider(0, 0, 1, 1),
  keys_voice: slider(0, 0, 1, 1),
  solo_voice: slider(0, 0, 2, 1),
  keysv: slider(1, 0, 1.5, 0.01),
  bassv: slider(1, 0, 1.5, 0.01),
  cut: slider(2400, 50, 8000, 50),
  verb: slider(0.25, 0, 1, 0.01),
  seed: slider(7, 0, 64, 1),
})
```

Mode parameters with named choices are rendered as **selects** in TONE; the
track code keeps numeric `slider(...)` literals so the same track still runs
in stock strudel.cc (`0` = first option, `1` = second, …).

## Things to try

- Compare `voicing` Auto / Rootless / Quartal / Open on **Corea mediant**: the
  harmony stays the same, the color changes from Evans to Tyner/Corea.
- Switch `keys_voice` between **Rhodes** and **Crate Pad** and `solo_voice`
  between **Rhodes**, **Theremin** and **Moog**.
- Use **Modal vamp** for a no-dominant bed; `keys_oct` `-1` drops the pad an
  octave, `half` `Half-time` slows the whole band for fast material.
- On ii-V-I or blues, move `spice` from 0 to 1: tritone and backdoor
  substitutions appear on the dominants.
- With **Jazz Drummer** added, automate `jazz.brain.mood` from `0.15` to `0.9`
  and toggle `half` for a relaxed-to-driving arc.
