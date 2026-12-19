---
title: STRUDEX · Jazz Drummer
---

::: lead
A rule-based swing drummer: ride pattern with skip notes, hi-hat pedal on 2
and 4, feathered bass drum, and stochastic snare comping with ghost notes and
phrase tendencies. Separate from **Jazz Combo** so it can play over any
track; by default it follows the combo's mood through the **Jazz** control
bus.
:::

## How it works

**1. Ride and timekeeping.** The ride plays quarter notes with the classic
skip note on the "and" of 2 and 4; beats 2 and 4 are accented more. The
hi-hat pedal closes on 2 and 4, and the bass drum feathers all four beats
with an occasional soft accent. `mood` raises or lowers the velocities.

**2. Snare comping.** Eight off-beat comping slots are tested against
probability tables: each bar rolls a seeded hash per slot. Hits are soft
ghost notes in the low-velocity zone, with occasional brighter accents.
`mood` and `dens` raise the comping density — relaxed means fewer hits,
driving means more activity.

**3. Phrase tendency.** Every four-bar block picks two favoured comping slots
and doubles their probability. The groove therefore persists long enough to
lock in before shifting, instead of rolling dice every bar.

**4. Fill.** On the last bar of each eight-bar phrase a short snare/tom fill
can close the phrase; `fill` sets how often it happens.

**5. Swing.** Like the combo, the swing ratio depends on the host tempo (slow
= heavy swing, fast = straighter) and is baked into the timing of each 16th
subdivision. `swing` scales the amount: 0 is straight, 1 is full.

## Voices

Stock `gretsch` jazz kit from the Tidal sample set (`s('gretsch')`):

- ride cymbal, hi-hat pedal, kick, soft/hard snare, ghost snare, high/low toms.

## Controls (TONE → Jazz Drummer)

**Jazz Drummer Brain** — `mood` (fallback feel when not linked or no combo),
`dens` (comping density), `swing`, `link` (follow the Jazz bus), `fill`,
`seed`.

**MIXER** — `vol` row mutes or solos the drummer.

## Link with Jazz Combo

With `link: 1` (default) the drummer samples `Jazz.mood`, `Jazz.dens` and
`Jazz.swing` at every bar from the **Jazz Combo** helper in the same track.
Its own `mood` / `dens` / `swing` sliders are the fallback used when the bus
is missing (for example a drummer-only track) or when `link: 0`. Pass
`bus: ''` to the combo to stop publishing, or `bus: 'Other'` to rename the
bus.

Because the drummer reads the bus at playback time, lane order does not
matter — both helpers only need to be in the same track.

## In a track (panel helper)

Press **ADD COMPLEX INSTRUMENT** in the TONE column and choose **Jazz
Drummer**:

```js
$: jazzDrummer({
  label: 'jazzdr.drums',
  vol: slider(0.8, 0, 1.5, 0.01),
  mood: slider(0.55, 0, 1, 0.005),
  dens: slider(0.5, 0, 1, 0.005),
  swing: slider(1, 0, 1, 0.005),
  link: slider(1, 0, 1, 1),
  fill: slider(0.25, 0, 1, 0.005),
  seed: slider(7, 0, 64, 1),
})
```

## Things to try

- Play it over a breakbeat or DnB lane with `link: 0` and its own `mood`:
  the swing ride sits on top as a separate jazz layer.
- With **Jazz Combo** present, automate `jazz.brain.mood` from `0.15` to
  `0.9`: the ride gets louder, ghost notes multiply and fills appear.
- Raise `fill` to 0.8 for a fill at almost every eight-bar phrase end; set it
  to 0 for an even ride.
- Change `seed` to reroll the comping figures and favoured slots without
  touching the ride pattern.
- Set `swing` to 0 for straight eighths (bossa/fusion feel).
