---
title: STRUDEX · Khmer Drummer
---

::: lead
A generative Cambodian pinpeat drummer: the **sampho** leads, the **skor thom**
pair answers, **chhing** keeps the cycle, the **kong vong** circles carry the
skeleton and the **roneat** xylophones elaborate it. Seven near-equal tones,
all voices synthesized, one cycle is one eight-beat gongan.
:::

## The pinpeat frame

The instrument models the pinpeat ensemble (ពិណពាទ្យ) of Cambodia, the court
and temple orchestra of dance, masked play and ceremony:

| Layer | Instruments | What it does |
|---|---|---|
| Leader | sampho | Sets tempo, plays the choan cycle, signals changes. |
| Floor | skor thom pair | Big drums, the loose one calls (`hao`), the tight one answers (`chhlary`). |
| Clock | chhing | Finger cymbals; everyone listens to them. |
| Gongs | kong vong thom / toch | Gong circles, melodic skeleton. |
| Xylophones | roneat ek, thung, dek | The same melody at different densities (heterophony). |

A few words that come back everywhere:

- **gongan** — one cycle, here eight beats, on a sixteenth grid.
- **choan** — the sampho cycle level: **muoy choan** (one), **pi choan** (two),
  **bey choan** (three). Longer choan patterns span two gongans.
- **heterophony** — one melody played differently by each instrument, not a
  theme with chords.
- **chhing** — the timekeeper; “if the chhing gets lost, everyone gets lost”.
- **kbach** — a dance gesture; the sampho follows the dancers in a real ensemble.
- **hao / chhlary** — the call of one skor thom and the answer of the other.
- **phloev** — the drummer's own variations on the basic pattern.
- **cadence** — an accented break at a dramatic or phrase-ending moment.

## How it works

One gongan is eight beats on a sixteenth grid. Everything is derived from the
same cycle.

**Tuning.** Pinpeat uses seven tones per octave, close to equal (≈171 cents
each, the classic Ellis theory, disputed but musically useful). The instrument
plays that grid as fractional semitones instead of rounding it into a Western
mode, so the intervals sound Khmer rather than Dorian or major.

**Sampho.** The chosen `choan` pattern is played by the lead drum with four
strokes: `ting` (open small head), `tip` (closed small), `theung` (open large),
`tup` (closed large). `dens`, `energy` and `chaos` decide which secondary
strokes survive and where the drummer adds phloev.

**Skor thom.** The pair plays hao / chhlary: the loose drum calls, the tight
one answers, with open and closed strokes. They thicken towards phrase ends.

**Chhing.** Closed on the beat, open between: the clock of the ensemble.

**Kong vong and roneat.** The pokok (skeleton melody) is played by the low gong
circle every two beats and doubled by the high circle. Roneat ek walks an
elaboration of it and doubles every note in octaves (both hands), roneat thung
plays the skeleton an octave down with a comic syncopation (`lak`), roneat dek
adds metallic accents.

**Humanization.** Every stroke gets its own deterministic variation in level,
pitch, decay and timbre, plus a late-only timing offset (`human` / `drift`).
The chhing stays tight, the sampho breathes more, the big drums more still. The
variation is centred on the nominal value, so accents stay accents.

**Cadence.** At phrase ends the ensemble may accent together and stop for the
last step, then resume, like a choreographic break. `cadence` sets how often.

## In a track (panel helper)

Press **ADD COMPLEX INSTRUMENT** in the TONE column and choose **Khmer Drummer**
to insert a ready `$: khmerDrummer({...})` lane with every option wrapped in
`slider(...)`. The controls appear under **TONE → Khmer Drummer** (Pinpeat
Brain, Chhing, Kong Vong, Roneat), and the `vol` row joins the MIXER with
mute/solo and a level meter.

The helper follows the panel tempo. For an eight-beat gongan run the track at
`setcpm(BPM / 8)` (as `tracks/khmer/05-pinpeat-drums.js` does); in an ordinary
4/4 track the same cycle is four beats and the music is twice as fast.

Suggested starting tempos (quarter-note BPM, with `setcpm(BPM / 8)`):

| Mode | BPM | Character |
|---|---:|---|
| Sathukar | 56–72 | slow opening piece |
| Pinpeat | 80–100 | the main ensemble |
| Boxing | 110–150 | fast, accelerating round |
| Percussion | 90–120 | drums and gongs only |

These are starting points: pinpeat accelerates as a piece develops, and boxing
accelerates within a round. Use `pace` Double for the fast stretches instead of
changing BPM.

## Voices

- **Sampho and skor thom** — the lead barrel drum and the big pair.
- **Chhing and chap** — finger cymbals and the large cymbal accent.
- **Kong vong thom / toch** — the low and high gong circles.
- **Roneat ek / thung / dek** — high xylophone, low xylophone, metallophone.
- **Krap** — wooden clappers.

Every voice has its own **vol**, **tune** (0 = original) and **dec** (decay
multiplier).

## Controls

Pinpeat Brain:

- `dens` — master density: secondary strokes, melodic elaboration.
- `energy` — light to forceful; louder and fuller open strokes.
- `mode` — Sathukar (ceremonial, five-tone), Pinpeat (full), Boxing (drums and
  chhing only, denser) or Percussion (drums and gongs, no xylophones).
- `choan` — Muoy, Pi or Bey choan; the Pi/Bey patterns span two gongans.
- `pace` — Half / Normal / Double: the sampho line and the chhing clock run at
  half or double rate inside the same gongan. Double places the second stroke
  on the half-step, so it is a real double-time, not skipped notes.
- `cadence` — how often the phrase-ending accent and stop happen.
- `chaos` — pokok mutations, phloev and drop-outs.
- `human` — stroke-to-stroke variation in level, pitch, decay and timbre. 0–2:
  past 1 the ensemble is deliberately loose and out of tune.
- `drift` — late-only micro-timing. 0–2: past 1 the drums lag the chhing.
- `lilt` — extra lag on the sampho off-beats.
- `width` — stereo spread.
- `seed` — the drummer's character: same seed and settings replay the same
  performance.
- `rev_size` — shared room size.

Per family: `sampho`, `skor`, `chhing`, `kong`, `roneat`.

## What it does not do

- It does not drift the tempo; the ensemble follows the host clock.
- There is no sralai (oboe) and no vocal line; it is a drummer, not the whole
  orchestra.
- It does not follow dancers: the kbach interaction of a real sampho is a live
  thing.

## Things to try

- `mode` on Sathukar with low `energy` for a slow temple mood; switch to Pinpeat
  for the full ensemble.
- `choan` Muoy to Pi while the pokok repeats: the sampho line stretches to two
  gongans.
- Push `human` and `drift` to 2 for a village ensemble, both to 0 for a studio
  pinpeat.
- `mode` Boxing with `dens` high: drums and chhing only, the fastest texture.
- Mute the `roneat` family and listen to the drum conversation alone.
