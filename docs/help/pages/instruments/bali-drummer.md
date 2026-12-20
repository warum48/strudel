---
title: STRUDEX · Bali Drummer
---

::: lead
A generative Balinese gamelan drummer: the paired **kendang**, the colotomic
**gong** cycle, interlocking **gangsa** kotekan, reyong, jegogan and ceng-ceng.
All voices are synthesized, no samples, and one cycle is one **gongan** in the
pelog selisir scale.
:::

## The Balinese frame

The instrument is not a drum kit with a gamelan flavour. It models the layers
of a gong kebyar ensemble, each with its own job:

| Layer | Instruments | What it does |
|---|---|---|
| Colotomy | gong, kempur, kemong, kempli, kajar | Marks the cycle and its inner phrase points. |
| Time keepers | kempli, kajar, ceng-ceng | Keep the pulse and add cymbal accents. |
| Core melody | jegogan (and the pokok itself) | Plays the `pokok`, the bare melody, an octave down. |
| Elaboration | gangsa (pemade + kantilan), reyong | Fills the pokok with fast interlocking figures. |
| Conductor | kendang lanang + wadon | Leads tempo, accents and transitions. |

A few words that come back everywhere:

- **gongan** — one cycle, here eight beats, from gong to gong.
- **pokok** — the core melody the whole ensemble elaborates.
- **kotekan** — interlocking elaboration in two parts, **polos** (on the beat)
  and **sangsih** (filling the gaps).
- **ombak** (“wave”) — paired instruments tuned a few cents apart, so their
  unisons beat and shimmer. The higher partner is `pengisep`, the lower
  `pengumbang`; polos and sangsih are tuned apart on purpose.
- **angsel** — the sudden unison accent and stop at a phrase end (below).
- **alus / keras** — soft, refined / loud, forceful. The `energy` control moves
  between them.
- **pelog selisir** — the five-tone mode of gong kebyar (`ding dong deng dung
  dang`), the scale this instrument plays.
- **kendang** strokes: lanang plays `pak` (slap), `dug` (open), `tep` (muted);
  wadon answers with `ka` (slap), `dag` (open), `tek`.

## How it works

One gongan is eight beats on a sixteenth-note grid. Every layer is derived from
the same cycle, so the ensemble always agrees where the gong is.

**Gong cycle.** The large gong turns the cycle; kempur and kemong mark the
inner phrase points; kempli and kajar keep the beat; ceng-ceng adds the cymbal
accents. Each `style` has its own cycle:

| Style | Kempur | Kemong | Kempli / kajar |
|---|---|---|---|
| Gilak | beats 5, 7 | beat 4 | every beat / every 8th |
| Bapang | beats 2, 6 | beat 4 | every beat / every beat |
| Pengawak | beat 4 | beats 2, 6 | every 2 beats |
| Kebyar | beat 4 | beat 6 | every beat / every 8th |

**Pokok.** A core melody is chosen per four-gongan phrase from a set of
traditional-shaped contours, always cadencing on the gong tone. `chaos` lets a
phrase mutate by one step. The jegogan plays it an octave down every two beats.

**Kotekan.** The gangsa elaborate the pokok in one of three interlocking
forms:

- **Nyog cag** — strict alternation: polos on the beat, sangsih off the beat.
- **Ubit telu** — a three-tone module; one part takes the lower two tones, the
  other the upper two, and the middle tone is struck by both.
- **Ubit empat** — a four-tone module split in two; the outer tones are struck
  together (a kempyung-like interval).

The composite line walks from one pokok tone to the next, so the kotekan
follows the melody instead of repeating a fixed loop. Reyong doubles the
elaboration an octave up. Density drops whole beats, never single notes: a hole
in one part would break the interlock.

**Kendang.** The two drums play in the Balinese stroke language and interlock:
lanang on the beat with `pak` and open `dug`, wadon answering with `ka` and
`dag`, muted `tep` / soft strokes as fillers. Each style has its own skeleton.

**Humanization.** A real drummer never plays the same stroke twice the same
way. Every hit gets its own deterministic variation in level, pitch, decay and
timbre, and a small late-only timing offset (see `human` / `drift`). The
variation is centred on the nominal value, so accents stay accents: open
strokes remain louder than beat strokes, and beat strokes louder than fillers.

**Angsel.** At the end of every eighth gongan the ensemble may play the
phrase-ending accent: an accented unison on the last beat, then the final step
is silent, and the cycle resumes. `angsel` sets how often this happens (0 never,
1 every eighth gongan).

## In a track (panel helper)

Press **ADD COMPLEX INSTRUMENT** in the TONE column and choose **Bali Drummer**
to insert a ready `$: baliDrummer({...})` lane with every option wrapped in
`slider(...)`. The controls appear under **TONE → Bali Drummer** (Gamelan
Brain, Kendang, Gongs, Gangsa), and the `vol` row joins the MIXER with mute/solo
and a level meter.

The helper follows the panel tempo. In an eight-beat gongan the track runs at
half the quarter-note rate, `setcpm(BPM / 8)`; in an ordinary 4/4 track the same
pattern becomes a faster, half-length gongan. The demo track is
`tracks/gamelan/01-gilak.js`.

Suggested starting tempos (quarter-note BPM, with `setcpm(BPM / 8)`):

| Style | BPM | Character |
|---|---:|---|
| Pengawak | 50–70 | slow, ceremonial |
| Bapang | 80–100 | stately, mid-weight |
| Gilak | 110–140 | fast, martial |
| Kebyar | 100–130 | explosive, free |

These are starting points, not rules: a real gamelan has no click and the
tempo breathes. Use `pace` for half/double-time inside one tempo.

## Voices

- **Gongs** — gong agung (low, long), kempur, kemong, kempli (damped), kajar
  (short), ceng-ceng (cymbal).
- **Kendang** — lanang (higher, male drum) and wadon (lower, female drum), each
  with several strokes.
- **Gangsa** — the paired metallophones (pemade and kantilan), the reyong pot
  gongs and the low jegogan.

Every voice has its own **vol**, **tune** (0 = original) and **dec** (decay
multiplier).

## Controls

Gamelan Brain:

- `dens` — master density: how many secondary strokes and kotekan beats.
- `energy` — alus to keras: quieter and sparser versus loud and full.
- `style` — Gilak, Bapang, Pengawak (slow, half-speed melody) or Kebyar.
- `kotekan` — Nyog cag, Ubit telu or Ubit empat.
- `pace` — Half / Normal / Double: the drum pattern and the kempli/kajar clock
  run at half or double rate inside the same gongan. Double places the second
  stroke on the half-step, so it is a real double-time, not skipped notes.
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
- `seed` — the drummer's character: the same seed and settings always replay
  the same performance, another seed gives another one.
- `rev_size` — shared room size.

Per family: `kendang`, `gangsa`, `reyong`, `gongs`, `ceng`.

## What it does not do

- It does not drift the **tempo**; the ensemble follows the host clock exactly.
  (Per-stroke timing drift is `drift`, not tempo drift.)
- It has no suling, rebab or dance cues, and no samples.
- It plays one tuning, pelog selisir; it is not a seven-tone or slendro gamelan.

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
- Push `human` and `drift` towards 2 for an old, loose village ensemble; bring
  both to 0 for a studio-tight, machine-like gamelan.
