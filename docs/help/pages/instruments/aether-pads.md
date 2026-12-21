---
title: STRUDEX · Aether Pads
---

::: lead
A harmony-first pad instrument for ambient, atmospheric drum & bass and
anything that needs a bed under it. A seeded engine plays 3-6 pad voices inside
a scale pool, and every note that enters is checked against the notes already
sounding: an explicit interval filter plus a tension cap keeps the pad soft,
with no tritones, minor seconds, hard dominants or drama. Seven synth presets
are built from native oscillators, with no samples and no worklets.
:::

## How it works

**1. The pool.** `root` and `scale` define the notes the pad may use: Aeolian,
Dorian, Lydian, Ionian, Mixolydian, minor pentatonic, major pentatonic,
Phrygian. `follow = 1` takes the key from the host track instead (the same
detection Windchimes uses: `key`, notes in the track, or a `KEY:` comment);
without a detectable key the sliders are used.

**2. The filter.** Every pair of simultaneous notes has a cost by distance in
semitones: octaves, fifths and thirds are free, major seconds and minor sevenths
are cheap, major sevenths, minor ninths and tritones are expensive, unisons and
minor seconds are never allowed. Three notes packed inside a major third add a
cluster penalty. `tens` (0..1) sets the cap on the worst pair and on the
total. At the default `0.25` a pad can hold sus, add9, m7, 6/9 and quartal
colours but not a major seventh or a tritone; raise it for more bite. A note
that would break the cap is simply not chosen, so the rule holds at every
moment of the track (the footer of the TONE display shows the live numbers).

**3. Two ways to move.** `mode` picks the family:

- `0 Blocks` - square: one chord per `hold` bars, every voice retriggers on the
  bar line. Chords come from sus2/sus4/triad/add9/7th/6-9/quartal/fifths
  templates on a stepwise root walk (no V to I).
- `1 Blocks Led` - square, but voice-led: common tones are tied instead of
  retriggered and the voicing moves as little as possible.
- `2 Drift` - smooth: every voice changes on its own period (8, 7, 5, 4, 3, 6
  bars at `hold = 4`), so the chord dissolves and re-forms. The bass voice
  prefers the root or fifth of a slowly moving centre. `drift` is how readily a
  due voice moves rather than keeps its note.
- `3 Pedal Drift` - as Drift, with a long root pedal in the bass.
- `4 Riff Chords` - square and voice-led, with the chord roots walked by the
  Techno Riff engine (seeded, evolving every phrase, motion clamped to 3 steps).

**4. Colour.** `color` biases the engine toward extensions (6ths, 9ths, 7ths,
quartal and fifth stacks) instead of plain triads; `spread` opens the voicing;
`stagger` strums or staggers the entries; `leap` allows bigger root moves in the
square modes; `voices` sets 3-6 voices; `oct` shifts the register. `micro`
tunes the voices toward just intonation above each chord's root: 0 keeps
12-TET, 1 locks pure thirds and fifths and a 7/4 minor seventh, so long chords
stop beating. It only changes the sound, never the chosen notes.

## Presets

`preset` selects the voice (0..6):

| preset | voice |
| --- | --- |
| 0 | Juno Warm: two detuned saws and a square, slow low-pass swell, analog drift |
| 1 | Ice FM: sine carrier, inharmonic FM overtones that melt away, cold octave glass |
| 2 | Rhodes: FM tine with a soft body, chorus pair, rings and settles |
| 3 | Glass Organ: additive partials, two detuned layers |
| 4 | String Machine: three saws with their own slow vibrato, wide |
| 5 | Tape Haze: dark triangles with heavy wow and a soft sub |
| 6 | Air: band-passed noise tuned to each note, a pitched breath |

Macros on every preset: `bright`, `motion` (slow modulation), `att`, `rel`,
`cut` (a ceiling for the filters), `hp` (keeps the pad above the bass), `width`,
`dyn` (velocity variation), `room` and `size` (reverb send and room size).
Levels are conservative (a default pad peaks well below full scale); the `vol`
row is the lane level.

## In a track (panel helper)

Press **ADD COMPLEX INSTRUMENT** in the TONE column and choose **Aether Pads**
to insert a ready lane:

```js
$: aetherPads({
  label: 'aether.pads',
  vol: slider(0.7, 0, 1.5, 0.01),
  mode: slider(2, 0, 4, 1),
  preset: slider(0, 0, 6, 1),
  // ...
})
```

Controls appear under **TONE → Aether Pads** in two groups: **Pad Harmony** and
**Pad Voice**. Opening the group shows a live ribbon: time on the x axis, pitch
on the y axis, one lane colour per voice, the scale pool as faint rows, the
playhead, chord labels in the square modes and a tension strip with the cap as
its top line. The ribbon calls the same plan function the sound uses.

`mode` and `preset` are plain numeric sliders. In a track you can drive them
from a `switch` instead.

## Things to know

- Notes are long. If you seek into the middle of a song, a voice that started
  earlier stays silent until its next change; start at a chord boundary or at
  bar 1 for the full chord.
- The plan is deterministic: the same sliders and `seed` replay the same harmony.
  Changing a harmony slider re-simulates from bar 1, so earlier bars follow the
  current settings too.
- `follow` reads the key when the track is evaluated; re-evaluate after you
  change the notes of the track.

## Harmony role

The **harmony role** select in **Pad Harmony** defaults to **Auto**: if a
leader exists (track `HARMONY` or another `Lead`) Aether follows its key/scale
and chord; otherwise Aether leads and publishes its bar-level key, scale and
chord on the **Harmony** bus for other composers to follow. Set **Lead** to
override the track harmony explicitly; **Free** keeps its harmony independent;
**Follow** reads the active leader (or falls back to its own composer if there
is none). The optional `harmonyBus` helper option changes the bus name
(default `Harmony`). See the **Harmony Bus** guide.
