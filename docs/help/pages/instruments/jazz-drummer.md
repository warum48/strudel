---
title: STRUDEX · Jazz Drummer
---

::: lead
A rule-based acid-jazz / swing drummer on the **Crate** kit: ride pattern with
skip notes, hi-hat pedal on 2 and 4, feathered bass drum, and stochastic snare
comping with ghost notes and phrase tendencies. Separate from **Jazz Pad**
so it can play over any track; by default it follows the combo's mood and
half-time switch through the **Jazz** control bus.
:::

## How it works

**1. Ride and timekeeping.** The ride plays quarter notes with the skip note
on the "and" of 2 and 4; beats 2 and 4 are accented more. The hi-hat pedal
closes on 2 and 4, and the bass drum feathers all four beats with an
occasional soft accent. `mood` raises or lowers the velocities.

**2. Snare comping.** Eight off-beat comping slots are tested against
probability tables with a seeded hash per slot: soft ghost notes, with
occasional brighter accents. `mood` and `dens` raise the comping density.

**3. Phrase tendency.** Every four-bar block picks two favoured comping slots
and doubles their probability, so the groove persists long enough to lock in
before shifting.

**4. Fill.** On the last bar of each eight-bar phrase a short snare/conga fill
can close the phrase; `fill` sets how often it happens.

**5. Swing.** The swing ratio depends on the host tempo (slow = heavy swing,
fast = straighter) and is baked into each 16th subdivision. `swing` scales the
amount: 0 is straight, 1 is full. `half` plays each generated bar over two
cycles for a half-time feel.

## Voices

Crate kit from `github:eddyflux/crate` (the acid-jazz palette of the Bonobo /
Crate Changes tracks): `bd`, `sd` (normal and ghost), `hh`, `rd` (ride),
`conga` (fills). Load the map in the track:

```js
if (typeof samples === 'function') samples('github:eddyflux/crate')
```

## Controls (TONE → Jazz Drummer)

**Jazz Drummer Brain** — `mood` (fallback feel when Free or no combo), `dens`
(comping density), `swing`, `link` (select: Free / Follow Pad), `half`
(select: Normal / Half-time), `fill`, `seed`.

**MIXER** — `vol` row mutes or solos the drummer.

## Link with Jazz Pad

With `link: Follow Pad` (default) the drummer samples `Jazz.mood`,
`Jazz.dens`, `Jazz.swing` and `Jazz.half` at every bar from the **Jazz Pad**
helper in the same track. Its own sliders are the fallback when the bus is
missing or `link: Free`. Pass `bus: ''` to the combo to stop publishing, or
`bus: 'Other'` to rename the bus. Lane order does not matter — both helpers
only need to be in the same track.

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
  half: slider(0, 0, 1, 1),
  fill: slider(0.25, 0, 1, 0.005),
  seed: slider(7, 0, 64, 1),
})
```

## Things to try

- Play it over a breakbeat or DnB lane with `link: Free` and its own `mood`:
  the swing ride sits on top as a separate jazz layer.
- With **Jazz Pad** present, automate `jazz.brain.mood` from `0.15` to
  `0.9`: the ride gets louder, ghost notes multiply and fills appear.
- Use `half: Half-time` for a relaxed swing under 160 BPM DnB; linked to a
  combo it follows the combo's `half` switch automatically.
- Raise `fill` to 0.8 for a fill at almost every eight-bar phrase end; set it
  to 0 for an even ride.
- Add any WASM SFX to the **Jazz Drummer Brain** or **Rhodes Tone** row with
  its SFX button: a complex-instrument lane routes effects added to any of
  its TONE sub-instruments.

## Harmony Bus

With `link: Follow Pad` the drummer reads the feel fields (`mood`, `dens`,
`swing`, `half`) from **Jazz.state**. It does not need chord data, so it works
the same whether Jazz Pad leads or follows Aether Pads. See the **Harmony
Bus** guide.
