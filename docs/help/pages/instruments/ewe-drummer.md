---
title: STRUDEX · Ewe Drummer
---

::: lead
A generative Ewe percussion ensemble from Ghana: **gankogui** bell timeline,
**axatse** rattle, **kagan**, **kidi**, **sogo** and the **atsimevu** master
drum. All voices synthesized, and one cycle is one bell phrase.
:::

## The Ewe ensemble frame

Ewe drumming is a conversation around a fixed bell timeline:

| Instrument | Role |
|---|---|
| Gankogui | Double iron bell; the timeline everyone follows. |
| Axatse | Gourd rattle; reinforces the bell with extra strokes. |
| Kagan | Small high drum; marks the off-beats. |
| Kidi | Mid drum; eighth-note backbeat, converses with the lead. |
| Sogo | Larger drum; answers the lead (or is the master drum in Agbadza). |
| Atsimevu | The big master drum; calls, signals and improvises. |

Terms that come back:

- **bell phrase / timeline** — the repeated seven-stroke pattern that orients
  everyone. The standard Ewe bell is **2+2+1+2+2+2+1** over twelve pulses.
- **12-pulse cycle** — Agbekor, Agbadza, Gahu (in spirit), the classic Ewe feel.
- **master drum** — the lead drum (`atsimevu`, sometimes `sogo`).
- **call and response** — the lead drum calls, the ensemble or the dancers answer.
- **kagan off-beat** and **kidi backbeat** — the two supporting pillars.
- **axatse down/up** — the rattle sounds differently against the thigh and the
  palm, which is why it has two strokes.

## How it works

One cycle is one bell phrase. Twelve pulses do not fit the 32-step grid
evenly, so the helper places each pulse at its exact fractional position; Gahu
and Kpanlogo use sixteen pulses, which land exactly two steps apart.

- The **bell** is fixed and always plays the full timeline: it is the
  conductor.
- **Axatse** follows it with a down stroke on each bell pulse and up strokes
  between.
- **Kagan** answers on the off-beats, **kidi** keeps the backbeat, **sogo**
  plays its displaced answer.
- **Atsimevu** holds the low support and every fourth cycle plays a call in the
  last beat.
- **Humanization**: every stroke gets its own level, pitch, decay, timbre and
  late-only timing variation around an accent hierarchy.
- **Cadence**: at phrase ends the ensemble may accent together and stop.

## In a track (panel helper)

**ADD COMPLEX INSTRUMENT → Ewe Drummer** inserts a ready `$: eweDrummer({...})`
lane. Controls are under **TONE → Ewe Drummer** (Polyrhythm Brain, Gankogui,
Axatse); the `vol` row is in the MIXER.

For 12-pulse styles use `setcpm(BPM / 6)` (one cycle = six quarter notes); for
Kpanlogo `setcpm(BPM / 4)`.

| Style | BPM (quarter) | Character |
|---|---:|---|
| Agbekor | 90–120 | ceremonial, slow procession |
| Agbadza | 120–140 | funeral/recreational, driving |
| Gahu | 110–130 | relaxed dance |
| Kpanlogo | 100–130 | urban 4/4 groove |

These are starting points: Ewe tempos breathe and sections move between slow
and fast.

## Voices

Gankogui (double bell), axatse (rattle), kagan, kidi, sogo and atsimevu
(master drum). Each voice has its own **vol**, **tune** and **dec**.

## Controls

Polyrhythm Brain:

- `dens` — master density of the supporting strokes.
- `energy` — light to forceful.
- `style` — Agbekor, Agbadza, Gahu or Kpanlogo (each has its own bell).
- `cadence` — how often the phrase-ending accent and stop happen.
- `chaos` — extra variation and drop-outs.
- `human` / `drift` / `lilt` — stroke variation and late-only timing (0–2).
- `width` — stereo spread; `seed` — the drummer's character; `rev_size` —
  room size.

Per family: `bell`, `rattle`, `drum`.

## What it does not do

- No tempo drift; the ensemble follows the host clock.
- No singing, dancing or handclaps (the axatse often doubles claps in a real
  performance).
- The patterns are stylized versions of the documented ensemble roles, not a
  transcription of a specific recording.

## Things to try

- Switch `style` from Agbekor to Agbadza and listen to the same bell with a
  different drum conversation.
- Push `human` and `drift` to 2 for a village ensemble; bring them to 0 for a
  tight studio take.
- Mute the `drum` family and keep only the bell and rattle: the timeline alone
  already grooves.
- Try Kpanlogo (`style 3`) and feel how the 16-pulse bell changes the whole
  orientation.
