---
title: STRUDEX · Bali Drummer
---

::: lead
A generative Balinese gamelan drummer: the paired **kendang**, the colotomic
**gong** cycle, interlocking **gangsa** kotekan, reyong, jegogan and ceng-ceng.
All voices are synthesized, no samples, and one cycle is one **gongan** in the
pelog selisir scale.
:::

## How it works

One gongan is eight beats on a sixteenth-note grid. Every layer is derived from
the same cycle, so the ensemble stays together:

- **Colotomy (gongs).** The large gong turns the cycle; kempur and kemong mark
  the inner phrase points; kempli and kajar keep the beat; ceng-ceng adds the
  cymbal accents. Each style (`Gilak`, `Bapang`, `Pengawak`, `Kebyar`) has its
  own cycle.
- **Kendang.** A pair of drums in the Balinese stroke language: lanang plays
  pak / dug / tep, wadon answers with ka / dag. The two parts interlock, and the
  strokes thin out or fill in with density and energy.
- **Pokok and kotekan.** A core melody (`pokok`) is chosen per phrase and
  played an octave down by the jegogan. The gangsa elaborate it as interlocking
  kotekan: nyog cag (alternating), ubit telu (three shared tones) or ubit empat
  (four tones, outer tones struck together). Reyong doubles the elaboration an
  octave up.
- **Ombak.** Paired instruments are deliberately detuned a few cents apart, so
  polos and sangsih shimmer against each other, as in a real gamelan.
- **Angsel.** At phrase ends the ensemble can accent together and stop abruptly,
  then pick the cycle up again.

## In a track (panel helper)

Press **ADD COMPLEX INSTRUMENT** in the TONE column and choose **Bali Drummer**
to insert a ready `$: baliDrummer({...})` lane with every option wrapped in
`slider(...)`. The controls appear under **TONE → Bali Drummer** (Gamelan Brain,
Kendang, Gongs, Gangsa), and the `vol` row joins the MIXER with mute/solo and a
level meter.

The helper follows the panel tempo. In an eight-beat gongan (as in the demo
track) the track runs at half the quarter-note rate, `setcpm(BPM / 8)`; in an
ordinary 4/4 track the same pattern becomes a faster, half-length gongan.

## Voices

- **Gongs** — gong agung, kempur, kemong, kempli, kajar, ceng-ceng.
- **Kendang** — lanang (higher, male drum) and wadon (lower, female drum),
  each with several strokes.
- **Gangsa** — the paired metallophones (pemade and kantilan) plus the reyong
  pot gongs and the low jegogan.

Every voice has its own **vol**, **tune** (0 = original) and **dec** (decay
multiplier).

## Controls

Gamelan Brain:

- `dens` — master density: how many secondary strokes and kotekan notes.
- `energy` — alus to keras: quieter and sparser versus loud and full.
- `style` — Gilak, Bapang, Pengawak (slow, half-speed melody) or Kebyar.
- `kotekan` — Nyog cag, Ubit telu or Ubit empat.
- `angsel` — how often the phrase-ending accent and stop happen.
- `chaos` — melodic variations, unexpected strokes and kebyar gaps.
- `ombak` — the detuning between paired instruments.
- `lilt` — how far the off-beat drum strokes sit behind the grid.
- `human` — stroke-to-stroke variation in level, pitch, decay and timbre (the
  same drum sounds different depending on where it is struck). It is centred on
  the nominal value, so accents stay accents. 0–2: past 1 the ensemble gets
  deliberately out of tune, like a village gamelan.
- `drift` — late-only micro-timing: accented strokes stay near the grid, weak
  strokes breathe more. 0–2: past 1 the drums lag noticeably behind the gongs.
- `width` — stereo spread.
- `seed` — the drummer's character; change it for another gongan.

Per family: `kendang`, `gangsa`, `reyong`, `gongs`, `ceng`. `rev_size` is the
shared room size.

## Things to try

- `style` on Pengawak with low `energy` for a slow, ceremonial mood; then jump
  to Gilak for the fast ensemble.
- Switch `kotekan` from Nyog cag to Ubit empat while the same pokok plays: the
  gangsa get busier without the melody changing.
- Raise `ombak` to hear the paired tuning beat harder; drop it to 0 for a dry,
  Western-clean ring.
- Lower `dens` and keep `energy` high to hear the gong cycle and the kendang
  skeleton alone.
- Set `angsel` high and listen for the unison accent and the sudden stop every
  eight gongans.
