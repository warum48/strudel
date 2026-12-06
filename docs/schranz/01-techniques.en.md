# 01 · Schranz techniques (EN)

Everything below is described by role, because Schranz is built from jobs, not
from a fixed instrument list `[S3]`.

---

## 1. Kick: attack, body, rumble

The kick is the foundation and often the bassline as well `[S4]`. Break it into
three jobs `[S3]`:

| Job | What it carries | What happens when it is missing |
|---|---|---|
| attack | click / transient | the kick sounds soft and buried |
| body | low and low-mid weight | the kick loses its thump |
| rumble | noisy tail, club weight and groove in the back half | the track has no weight |

Practical notes:

- A kick does not need exactly three files; one source can do two jobs. The
  question is whether the **complete kick** works with the drive and percussion `[S3]`.
- Tune the tail to the key of the track; the tail reads as a note. Longer tail =
  rolling groove, gated tail = stomping kick `[S4]`.
- Distort in stages: gentle saturation, then a harder clipper or overdrive, with
  EQ between stages to keep the low end tight `[S4]`.
- Clip the tail rather than compressing the whole kick channel; this keeps the
  transient `[S4]`.
- Carve 200–500 Hz mud out of distorted layers and leave the sub range to the
  kick `[S4]`.
- A kick that sounds enormous alone may leave no room for the track; judge it in
  the groove `[S3]`.

---

## 2. Drives: the engine

"Drive" is not simply "more distortion". It is the repeated midrange and
percussive pressure around the kick that keeps the groove moving `[S3]`.

A useful three-role setup `[S3]`:

1. **percussive layer** — behaves like a hat pattern, defines the drive rhythm;
2. **bright noisy layer** — wider, fills texture behind the first;
3. **short bit-crushed layer** — adds a rhythmic edge in a lower range.

Rules:

- Each layer must add a **different function**. Several full-range layers doing
  the same thing become a flat wall that hides the kick `[S3]`.
- Most of Schranz's identity lives in this midrange interaction, not in the kick
  volume `[S3]`.
- Keep the low end out of the drives: high-pass them so the kick owns the sub.

In Strudel this maps naturally to short sample loops or hats with distinct
filters, not to three copies of the same pattern.

---

## 3. Percussion and ride

- Supporting percussion gives the drive something to move against: offbeat hits,
  loops, hats, rides `[S3]`.
- The **909 ride is an energy switch**: bringing it in makes the drum wall
  brighter and more urgent; removing it frees space for the next section `[S3]`.
- Sparse and deliberate: a little offbeat perc plus one texture loop is often
  enough. Do not fill every 16th `[S3]` `[S4]`.
- Toms, zaps and short fills launch transitions `[S4]`.

---

## 4. Distortion and mix

- Aggression can come from the sources, saturation, clipping, drive processing
  and group processing. More processing is not automatically more Schranz `[S3]`.
- When several distorted layers play together, their level and frequency content
  add up. Control mud, harshness and lost punch at the **interaction** level `[S3]`.
- A common hard-techno master chain is gentle saturation → clipper → limiter,
  with loudness compared against references while the kick still pumps `[S4]`.
- Contrast beats loudness: automate a dB of difference between sections so drops
  feel physical `[S4]`.
- One shared room, short; delay and one-bar gaps do more for a drop than a long
  reverb `[S4]`.

---

## 5. Repetition and variation

Repetition is the engine; variation controls attention `[S3]`. Useful moves are
small:

- remove the ride for several bars;
- expose a different drive layer;
- shorten a fill before a section change;
- put a one-bar gap before the kick returns;
- move a vocal or stab into the foreground;
- change the drum pattern only in a later drop.

Do not replace the groove every eight bars; change the listener's view of the
same central idea `[S3]`.

---

## 6. Stabs and vocals (optional)

- A single processed stab, arp or hoover-ish lead can carry the melodic identity;
  it usually appears in drops and is mutated across the track `[S4]`.
- A vocal is a sample: one phrase, chopped for call-and-response, not a song
  structure `[S3]`.
- In classic Schranz these are optional; drums and drives are enough `[S1]` `[S3]`.

---

## 7. Strudel and CPU notes

- `shape`, `crush`, `coarse`, `distort` and `ftype('ladder')` are worklets per
  event — keep them on sparse layers, not on 16th-note drives `[P]`.
- Use samples or plain filters for the drive loops; a worklet per drive hit will
  choke the engine at 150+ BPM `[P]`.
- Duck the low layers from the kick (`duckorbit`) rather than automating volume:
  the kick must stay dominant without pumping the whole mix `[P]`.
- The kick/rumble layer must be muted at pattern level when its section is off
  (`gateOf` / `mask`), not with `gain(0)` `[P]`.
- Every cutoff slider's lower bound stays 50 `[R]`.

`[P]` = `docs/pitfalls.en.md`, `[R]` = `docs/rules.en.md`.
