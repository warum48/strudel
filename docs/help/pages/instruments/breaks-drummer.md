---
title: STRUDEX · Breaks Drummer
---

::: lead
A drummer made only of classic break samples - no 909, no synth drums. The
chosen break is cut into 16 slices per bar and those slices are re-ordered by a
pattern brain: straight, broken, roll, stutter, micro, half, skip, reverse and
push. Every break is tempo-fitted, so a 4-bar Amen and a 1-bar Think both sit on
the track tempo.
:::

## How it works

The lane runs on a 32nd-note grid. The selected break is read one source bar at
a time and cut into **16 slices** (one per 16th). A mode is a 16-entry order map
that says which slice plays on each 16th:

- **straight** - `0 1 2 3 … 15`, the break as recorded.
- **broken** - the classic shuffled order `0 2 3 1 5 7 6 4 …`.
- **roll** - the last two slices repeat, a rolling turnaround.
- **stutter** - every pair repeats (`0 0 2 2 3 3 …`).
- **micro** - each 16th is split and its second half plays too (32nd chops).
- **half** - the first half of the bar plays twice.
- **skip** - holes on 1, 5 and 9 plus a push in the second half.
- **reverse** - the slices run backwards.
- **push** - the third beat is repeated, a small push before the turnaround.

`dens` thins the break by priority: the main slices stay first and the inner
ones disappear as the value drops - it never scrambles the groove by dice.
`var` swaps the order on phrase bars, `chaos` adds ratchets, skips and reversed
slices, `fill` runs a rising slice rush in the last bar of every 8, `swing`
delays the off-16ths and `micro` sprinkles the half-step slices.

Slices are played with `begin` / `end` and `unit:'c'` plus a `speed` that fits
one loop into `bars` bars - the same math as `loopAt()` - so pitch follows tempo
and every break lines up with the track.

## The breaks

Nine breaks, the same list as the `breakSel` switch of the big-beat acid-breaks
track:

| # | Break | Length | # | Break | Length |
|---|---|---|---|---|---|
| 0 | apache | 2 bars | 5 | eeloil | 2 bars |
| 1 | amen | 4 bars | 6 | neworleans | 2 bars |
| 2 | think | 1 bar | 7 | squib | 2 bars |
| 3 | movement | 2 bars | 8 | breaks125:0 | 1 bar |
| 4 | breaks125:1 | 1 bar | | | |

The samples come from **clean-breaks** and **Dirt-Samples**. The block inserted
by the panel includes `samples('github:yaxu/clean-breaks/main')`; Dirt-Samples
is already loaded by the panel.

## Tone

- **lpf / hpf** - the filter around the slices (`lpf` minimum is 50).
- **drive** - distortion per slice, with gain compensation.
- **crush** - bit-crush; `16` is off, lower is dirtier.
- **rev** - how often a slice plays backwards.
- **gate** - slice length (short = tight chops, long = overlapping tails).
- **room / rev_size** - reverb send and size.
- **width** - how far slices spread across the stereo field.
- **rate / pitch** - playback rate and transposition of the whole break.
- **seed** - the variation seed.

## In a track (panel helper)

Press **ADD COMPLEX INSTRUMENT** in the TONE column and choose **Breaks
Drummer**:

```js
if (typeof samples === 'function') samples('github:yaxu/clean-breaks/main')
$: breaksDrummer({
  label: 'breaks.drums',
  vol: slider(0.9, 0, 1.5, 0.01),
  brk: slider(1, 0, 8, 1),
  mode: slider(1, 0, 8, 1),
  dens: slider(1, 0, 1, 0.005),
  chaos: slider(0.15, 0, 1, 0.005),
  // ...the rest of the controls as slider(...)
})
```

Controls appear under **TONE → Breaks Drummer** as **Slice Brain** and
**Break Tone**; the `vol` row joins the MIXER.

The **preset** select at the top of Slice Brain loads a full slider set:

- **mid** - the balanced default (all slices, light chaos, full spectrum).
- **start** - the sparse micro-driven starting point (micro mode, swung,
  filtered down, no chaos).

The **×** on the Breaks Drummer group header removes the whole helper call from
the track code (and with it the TONE group and MIXER row). The group can be
dragged between the three TONE stacks in LIVE mode; that stack assignment is
saved in the track as an `// @tone` comment, so it survives reloads.

## Things to try

- Walk `mode` while a break runs: the same slices come back in a new order.
- `dens` down to 0.3: the skeleton of the break stays, the fills disappear.
- `chaos` to 0.8 with `micro` up for a breakcore stutter.
- `crush` to 6 and `drive` to 0.5 for a dirty, overdriven break.
- `rev` to 0.5: half the slices play backwards.
- Pick apache for a shorter loop, amen for the long one - both stay in tempo.
