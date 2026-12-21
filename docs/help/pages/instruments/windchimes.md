---
title: STRUDEX · Windchimes
---

::: lead
A generative windchime and bell instrument: 5 lower bells, 6 mid bells and 8
high bells, all synthesized in code — no samples. It uses the IDM drummer's
priority-layer brain to place hits, but every note is chosen inside the
detected key so the chimes can sit alone over pads.
:::

## How it works

Three bell families share one 32-slot grid per bar:

- **Lower bells** (deep bowl, temple bowl, tubular, gong, wood bell) act as the
  anchor: beat 1 carries the tonic every bar, with DnB/garage/syncopated
  layers above it. The lower bell strikes the tonic and sometimes the fifth
  (`fifth` slider), so the key is always readable.
- **Mid bells** (glass bell, celesta, music box, metal bar, handbell,
  vibraphone) play thirds, fifths, sixths and the octave above the tonic.
- **High bells** (sparkle, chime, ping, tinkle, crystal, glass shard, air bell,
  starlight) play thirds, sixths, ninths, elevenths and thirteenths; `rich`
  opens up more 9/11/13 extensions.

Each family has priority layers: a layer appears when density crosses its
threshold, is re-rolled on its own block length (4 / 2 / 1 bars), and gets
fresh drop-outs/extras from `chaos`. L0 anchors are never dropped. Fills bloom
at phrase ends, ratchets add grace notes, swing and micro-timing move the late
layers.

## In a track (panel helper)

The panel exposes a `windchimes({...})` helper that plays on top of the track's
own lanes. Press **ADD COMPLEX INSTRUMENT** in the TONE column and choose
**Windchimes** to insert a ready block with every option wrapped in
`slider(...)`; the controls then appear under **TONE → Windchimes**, and the
`vol` row joins the MIXER with mute/solo and a level meter.

```js
$: windchimes({
  name: 'Windchimes',
  vol: slider(0.85, 0, 1.5, 0.01),
  dens: slider(0.55, 0, 1, 0.005),
  low: slider(0.8, 0, 1.5, 0.01),
  // ...any other brain/space option from Controls
})
```

Every option accepts a number or a `slider(...)` pattern. `key` can override
detection (`key: 'D aeolian'` or `{ root: 'd', mode: 'aeolian' }`), and `bpm`
defaults to the panel tempo. Options without `slider(...)` are fixed numbers and
do not get panel knobs.

## Key detection

The key is resolved in this order:

1. `KEY_OVERRIDE` at the top of the file (manual lock, e.g. `{ root: 'd', mode: 'aeolian' }`).
2. **Actual notes in the track source** — pads/chords are parsed and scored
   against Krumhansl-Schmuckler major/minor profiles plus modal scale fit.
   Chord roots and bass notes are weighted, so a D-minor pad progression reads
   as D aeolian rather than its relative F major.
3. A `KEY: <tonic> <mode>` comment in the source (used when the track has no
   note-name material, e.g. this standalone instrument).
4. `KEY_FALLBACK` (`D aeolian`).

The lower bell anchors the tonic and fifth; mid/high bells pick weighted scale
degrees, so the result stays diatonic in every mode.

## Controls

**Brain · Pattern**

- `dens` — master density; `low`, `mid`, `high` — per-family density.
- `chaos` — unpredictable extra hits/drop-outs on lower layers.
- `feel` — 0 = DnB priority (L1 at step 10), 1 = garage priority (7/8/14).
- `anchor` — beat-1 lower bell on bars 2–4 of a phrase; `ghost` — quiet layer presence;
  `fill` — phrase-end fill boost; `ratchet`, `swing`, `micro` — grace notes and timing.
- `seed` — random seed; `low_var`, `mid_var`, `high_var` — timbre variety.
- `fifth` — lower bell: chance of the fifth instead of the tonic.
- `rich` — higher bells: more 9/11/13 extensions.
- `bright` — FM index / partial brightness; `length` — decay multiplier;
  `soft` — softer attacks; `cut` — master low-pass; `width` — stereo spread.
- `rev_low`, `rev_mid`, `rev_high`, `echo`, `dlytime`, `dlyfb` — space.
- `low_oct`, `mid_oct`, `high_oct` — register offsets.

**Voices** — in the standalone demo every bell has its own `vol`, `tune` (±12 semitones) and `dec`; the panel helper exposes the shared brain controls above (its `vol` is the instrument gain).

## Scenes and things to try

- **chimes** — balanced default: mid/high shimmer over the low anchor.
- **temple** — lower octal register, long decay, dark cut, mostly low bells.
- **glass** — bright FM high bells, high register, open filter.
- **storm** — dense, chaotic, more ratchets and micro-timing.
- **sparse** — a few long, soft bells for intros/outros.

To use it over pads: paste the windchime brain/lane above your pad lane(s) in a
track; key detection will read the pad notes first, so you do not need to
touch the `KEY:` line. Lower `high`/`mid` densities for sparse bell accents, or
raise `rich` for more upper-partial sparkle.

## Harmony Bus

The **harmony role** select in **Windchimes** defaults to **Auto**: the bells
follow the active Harmony leader (or leading Jazz Pad) for key, otherwise the
track key detection / `key` option is used. **Lead** publishes its key on
`Harmony`; **Free** ignores the bus. See the **Harmony Bus** guide.
