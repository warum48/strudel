---
title: STRUDEX · Jazz Pad
---

::: lead
The harmony and comping pad of the acid-jazz section: Corea-style chromatic
mediant and modal vamps without dominant cadences, wide spread / quartal /
open / rootless voicings. Separate from **Jazz Bass** and **Jazz Solo** so each
lane has its own TONE row and its own SFX. The Pad is the harmony leader: it
publishes the **Jazz** control bus, and Bass / Solo / Drummer follow it.
:::

## Sound

Two pad voices (`keys_voice` select):

- **Rhodes** — `gm_epiano1`, clean with soft filter and room.
- **Crate Pad** (default) — the reference `crate-changes v2` pad:
  `gm_epiano1:1`, `.phaser(4)`, room × 0.5, roomsize 4.

Add the Crate drum sample map to the track for the Jazz Drummer:

```js
if (typeof samples === 'function') samples('github:eddyflux/crate')
```

## Harmony and voicings

- `form` — Corea mediant (default), Modal vamp, ii-V-I, blues, minor ii-V-i,
  turnaround. Corea/modal forms contain no dominant sevenths.
- `voicing` — Auto / Rootless / Quartal / Open / **Wide** (default). Wide is a
  spread voicing family: root + fifth low, then thirds/sevenths up an octave
  (D–A–F style open chord), giving the pad air and width.
- `spice` — deterministic tritone / backdoor substitutions on dominant chords
  (does nothing on the Corea/modal forms).
- `follow` (select: Manual / Track key) reads the host track key; a minor key
  maps ii-V-I / turnaround to minor ii-V-i. `root` is the manual key.
- `keys_oct` drops/raises the pad by octaves, `half` stretches each bar over
  two cycles, `swing` scales the swing ratio.

## Controls (TONE → Jazz Pad)

**Pad Brain** — `mood`, `dens`, `form`, `voicing`, `spice`, `follow`, `root`,
`swing`, `keys_oct`, `half`, `keys_voice`, `seed`.

**Pad Tone** (own SFX button) — `cut` (low-pass filter, reaches 50 Hz), `verb`.

**MIXER** — `vol` row for the pad only.

## Bus and SFX routing

The Pad publishes `Jazz.mood`, `Jazz.dens`, `Jazz.swing`, `Jazz.half`,
`Jazz.form`, `Jazz.root`, `Jazz.voicing`, `Jazz.spice`, `Jazz.seed`.
**Jazz Bass**, **Jazz Solo** and **Jazz Drummer** subscribe when their `link`
is Follow Pad; otherwise they use their own sliders. Each instrument has its
own group, so adding an SFX to **Pad Tone** affects only the pad.

## In a track (panel helper)

```js
$: jazzPad({
  label: 'jazzpad.pad',
  vol: slider(0.8, 0, 1.5, 0.01),
  mood: slider(0.55, 0, 1, 0.005),
  dens: slider(0.75, 0, 1, 0.005),
  form: slider(1, 0, 5, 1),
  voicing: slider(4, 0, 4, 1),
  spice: slider(0.25, 0, 1, 0.005),
  follow: slider(1, 0, 1, 1),
  root: slider(3, 0, 11, 1),
  swing: slider(0.535, 0, 1, 0.005),
  keys_oct: slider(-1, -2, 2, 1),
  half: slider(0, 0, 1, 1),
  keys_voice: slider(1, 0, 1, 1),
  cut: slider(3650, 50, 8000, 50),
  verb: slider(0.75, 0, 1, 0.01),
  seed: slider(34, 0, 64, 1),
})
```

Named choices are selects in TONE; the code keeps numeric `slider(...)`
literals for stock strudel.cc compatibility.

## Harmony role and Harmony Bus

The **harmony role** select in **Pad Brain** defaults to **Auto**. If
`Harmony.state` exists (for example Aether Pads is in the track), Jazz Pad
follows that key/chord, voices the incoming chord, and forwards the effective
harmony and jazz feel on the **Jazz** bus for Bass/Solo/Drummer. Without a
Harmony leader, Jazz Pad leads itself as before. **Lead** always ignores an
incoming leader; **Follow** reads the active bus; **Free** keeps the old
standalone composer. The optional `harmonyBus` option changes the input bus
(default `Harmony`). See the **Harmony Bus** guide.
