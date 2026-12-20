---
title: STRUDEX · Thai Drummer
---

::: lead
A generative Thai classical ensemble in the **piphat** tradition: **taphon**
drum, **ching** and **chap** cymbals, **klong thad** drums, **khong wong yai**
and **lek** gong circles, **ranat ek** and **thum** xylophones. All voices
synthesized, and one cycle is one compressed nathap.
:::

## The piphat frame

Piphat is the percussion-and-oboe orchestra of Thai court music, khon mask
dance and shadow theatre:

| Instrument | Role |
|---|---|
| Taphon | Two-headed drum; plays the nathap, the rhythmic pattern. |
| Ching / chap | Small cymbals; ching keeps time, chap marks the strong beat. |
| Klong thad | Big barrel drums; structural points. |
| Khong wong yai | Large gong circle; carries the basic melody (nuea phleng). |
| Khong wong lek | Small gong circle; doubles and ornaments it. |
| Ranat ek / thum | Treble / bass xylophones; elaborate the melody, ek in octaves. |

Terms that come back:

- **nathap** (หน้าทับ) — the drum pattern, literally "drum's duty".
- **chan** (ชั้น) — level: **sam chan** (slow), **song chan** (medium),
  **chan diao** (fast).
- **nuea phleng** (เนื้อเพลง) — the basic melody.
- **keb** (เก็บ) — the ranat ek octave technique.
- **phleng** — a piece; the cycle here is one compressed nathap.

## How it works

One cycle is one compressed nathap on a 32-step grid. The taphon plays a
documented **nathap prop kai** pattern; `chan` picks the level (sam, song or
diao) and with it the drum line. Ching and chap alternate on the beat, klong
thad marks the big points, khong wong yai plays the basic melody, khong wong
lek doubles it an octave up, and the ranat xylophones elaborate it
heterophonically: ranat ek in octaves like a real player, ranat thum as a low
skeleton.

The Thai seven-tone near-equal scale is played as fractional semitones, so the
intervals stay Thai instead of snapping to a Western mode.

**Humanization**: every stroke gets its own level, pitch, decay, timbre and
late-only timing variation. Accents stay accents.

**Cadence**: at phrase ends the ensemble may accent together and stop.

## In a track (panel helper)

**ADD COMPLEX INSTRUMENT → Thai Drummer** inserts a ready `$: thaiDrummer({...})`
lane. Controls are under **TONE → Thai Drummer** (Natthap Brain, Ching, Khong
Wong, Ranat); the `vol` row is in the MIXER.

One cycle is eight beats, so use `setcpm(BPM / 8)`.

| BPM | Where |
|---:|---|
| 80–90 | slow ceremonial pieces |
| 100 | main piphat, the demo track |
| 120–140 | fast nathap, chan diao |

These are starting points; Thai ensembles breathe and the chan level is the
real speed control.

## Voices

Taphon, klong thad, ching, chap, khong wong yai / lek, ranat ek / thum. Each
voice has its own **vol**, **tune** and **dec**.

## Controls

Natthap Brain:

- `dens` — master density of the secondary strokes and ornaments.
- `energy` — light to forceful.
- `chan` — Sam chan, Song chan or Chan diao (the taphon level).
- `cadence` — how often the phrase-ending accent and stop happen.
- `chaos` — melody mutation and drop-outs.
- `human` / `drift` / `lilt` — stroke variation and late-only timing (0–2).
- `width` — stereo spread; `seed` — the drummer's character; `rev_size` —
  room size.

Per family: `drums`, `cymbals`, `gongs`, `ranat`.

## What it does not do

- No tempo drift; the ensemble follows the host clock.
- No pi nai oboe: it is a drummer, and reeds do not synthesize honestly.
- The nathap is compressed into one cycle and stylized, not a transcription.

## Things to try

- Switch `chan` from Sam to Chan diao: the taphon line gets denser while the
  bell and melody stay put.
- Push `human` and `drift` to 2 for a village ensemble, 0 for a studio take.
- Mute the `ranat` family and keep the taphon and ching: the rhythmic skeleton
  alone.
- Lower `dens` for a sparse ceremonial texture and raise `energy` to compensate.
