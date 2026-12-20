---
title: STRUDEX · Korean Drummer
---

::: lead
A generative Korean percussion ensemble in the **samulnori / pungmul**
tradition: kkwaenggwari, janggu, buk and jing, playing jangdan cycles in 12/8.
All voices are synthesized, and one cycle is one jangdan.
:::

## The samulnori frame

Samulnori ("four things play") is the stage form of Korean farmers' percussion
music, built on four instruments that are said to sound like the weather:

| Instrument | Element | Role |
|---|---|---|
| Kkwaenggwari | lightning | Small hand gong; the leader (`sangsoe`) signals changes. |
| Janggu | rain | Hourglass drum; carries the jangdan pattern and ornaments. |
| Buk | clouds | Barrel drum; grounds the big beats. |
| Jing | wind | Large gong; marks the cycle. |

Terms that come back:

- **jangdan** (장단) — a rhythmic cycle, with its own pattern, tempo and feel.
- **sub-beat** (소박) — most jangdan are four beats of three sub-beats (12/8);
  hwimori is counted in two.
- **seoljanggu** (설장구) — janggu solo/variation.
- **jeongganbo** (정간보) — the traditional box notation for jangdan.
- **gideok / roll** (`기덕 / 더러러러`) — the grace stroke and the stick roll.
- **phloev** — the drummer's own variation on the basic pattern.
- **sogo** — a small hand drum from pungmul.

## How it works

One cycle is one jangdan. Twelve sub-beats do not fit a 32-step grid evenly, so
the helper places each sub-beat at its exact fractional position
(`k × 32 / 12` steps) inside the step: the 12/8 sway survives instead of being
squared off.

- **Kkwaenggwari** leads: a strong open `gaeng` on each beat, a light `gae` on
  the last sub-beat of the beat, damped `kkaet` for accent.
- **Janggu** plays the jangdan skeleton with `deong` (both heads), `kung`
  (bass head), `deok` (stick) and the grace/roll ornaments.
- **Buk** anchors the big beats; **jing** rings the cycle.
- **Janggu 2** adds seoljanggu fills at phrase ends, **sogo** the pungmul colour.
- **Humanization** gives every stroke its own level, pitch, decay, timbre and
  late-only timing variation. Accents stay accents.
- **Cadence**: at phrase ends the ensemble may accent together and stop for the
  rest of the cycle.

## In a track (panel helper)

**ADD COMPLEX INSTRUMENT → Korean Drummer** inserts a ready
`$: koreanDrummer({...})` lane. Controls live under **TONE → Korean Drummer**
(Jangdan Brain, Gongs, Janggu, Buk, Sogo); the `vol` row is in the MIXER.

One cycle is one jangdan. For the 12/8 cycles use `setcpm(BPM / 6)` (one cycle
= six quarter notes), for hwimori `setcpm(BPM / 4)`.

| Jangdan | BPM (quarter) | Character |
|---|---:|---|
| Samchae | 90–120 | processional, three jing strokes |
| Jajinmori | 120–160 | fast, driving |
| Gutgeori | 90–130 | swaying, dance-like |
| Hwimori | 160–200 | fastest, climax |

These are starting points: jangdan tempo is a range, not a number.

## Voices

Kkwaenggwari and jing (gongs), janggu and second janggu, buk, sogo. Each voice
has its own **vol**, **tune** and **dec**.

## Controls

Jangdan Brain:

- `dens` — master density: which ornamental strokes survive.
- `energy` — light to forceful.
- `jangdan` — Samchae, Jajinmori, Gutgeori or Hwimori.
- `cadence` — how often the phrase-ending accent and stop happen.
- `chaos` — extra variation and drop-outs.
- `human` / `drift` / `lilt` — stroke variation and late-only timing (0–2).
- `width` — stereo spread; `seed` — the drummer's character; `rev_size` —
  room size.

Per family: `gong`, `janggu`, `buk`, `sogo`.

## What it does not do

- No tempo drift: the ensemble follows the host clock.
- No wind instruments (nabal, swaenap) and no dancers.
- The patterns are stylized versions of the documented jangdan shapes, not a
  transcription of a specific performance.

## Things to try

- Switch `jangdan` between Gutgeori and Jajinmori at the phrase boundary: the
  same ensemble changes character completely.
- Push `human` and `drift` to 2 for a village pungmul band, to 0 for a studio
  recording.
- Mute the gongs and listen to the janggu/buk conversation alone.
- Raise `cadence` and feel the ensemble land together at the end of a phrase.
