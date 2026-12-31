# Psy Machine

A dark psytrance complex instrument: four-on-the-floor kick, three-layer bass,
FM growl, Acid 303 line, percussion and flying atmospheric FX — all in one
seeded call. Same knobs give the same music every time.

## Styles and album

`style` picks one of six voices with their own bass and riff pools, scales,
growl FM ratios and FX types:

- **0 Forest** (default) — the classic rolling psy groove.
- **1 Darkpsy** — heavier, more aggressive bass and growl.
- **2 Night** — slower, more open, nocturnal.
- **3 Hitech** — bright, fast, glassy percussion.
- **4 Swamp** — broken kick on some bars; try about **140 BPM**.
- **5 Ritual** — tribal accents, longer form.

`track` (1–16) is the album track number: it re-seeds the notes, accents and
form so every track is a new piece. `key` (0–11) chooses the tonal centre.
For darkpsy and hitech try **155–165 BPM** via `setcpm` in the track, e.g.
`setcpm(150 / 4)`.

`section` loops one of the 16 eight-bar sections (-1 = full form). It is handy
for dialling in a sound without the arrangement moving under you.

**Structural knobs** (`style`, `track`, `section`, `key`, `dens`, `wave`) take
effect on the **next bar line**, never mid-bar, so live tweaks stay musical.

## Controls

- **Machine**: `vol` — master level (MIXER row).
- **Brain**: `style`, `track`, `section`, `key`, `dens` (density).
- **Mix**: `kick`, `bass`, `sub`, `growl`, `perc`, `fx` — level of each layer.
- **Tone**: `dark` (bass tone), `open` (filter opening), `rough` (drive / grit).
- **Acid 303**: every engine knob is here — `avol` (acid level, about 3 dB
  quieter by default so it sits under the kick), `wave` (-1 Auto / 0 Saw /
  1 Pulse), `root`, `cut`, `sweep` (automatic filter movement), `res`, `env`,
  `decay`, `accent`, `drive`, `aAtt`, `rel`, `asub`, `abass`, `muffler`,
  `accDecay`, `slop`, `cutJitter`, `beef`, `room`, `delay`.

### CPU note

The Acid 303 still creates a worklet **per note**, so in the denser styles
(`hitech`, `swamp`, full `bdrgf` sections) watch the CPU before moving the acid
engine to WASM. Its DSP source is the single `ACID_SRC` block at the top of
`web/psy.js`, ready to lift into a WASM voice.

## In a track (panel helper)

ADD COMPLEX INSTRUMENT, then **Psy Machine**. Or write it directly:

```js
setcpm(150 / 4)
$: psy({
  label: 'psy.machine',
  vol: slider(0.8, 0, 1.5, 0.01),
  style: slider(0, 0, 5, 1),
  track: slider(7, 1, 16, 1),
  // ...full slider list in tracks/psytrance/psy-machine-01.js
})
```

## Things to try

- `style` = Swamp, `setcpm(140 / 4)`, `section` = 2 to loop a broken-kick part.
- `style` = Darkpsy, `track` = 11, `dark` 0.8, `rough` 0.6 for a heavier low end.
- `style` = Hitech, `setcpm(160 / 4)`, `fx` 1.1, `perc` 1.2 for bright glassy air.
- `section` = 6 with `cut` 900 and `sweep` 1.5 to ride the acid filter alone.
