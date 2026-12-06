# SCHRANZ — technique library (EN)

> Working reference built from public sources. Source tags `[S1]`–`[S4]` are
> listed in `04-sources.en.md`. This is a style notebook, not a recipe: every
> rule here can be broken deliberately when the track asks for it.

---

## 1. What Schranz is (working definition)

- Hard, repetitive, fast techno — a German variant of **tool/loop techno** `[S1]`.
- Classic tempo **140–160 BPM**; modern club practice **150–160**, harder
  schranz-influenced styles push **160+** `[S1]` `[S3]` `[S4]`.
- The genre lives in the **drum wall**: kick plus repeated drive loops.
  Melody is optional and usually a single processed stab, arp or vocal phrase `[S3]`.
- Arrangement is repetitive: the same central loop, with movement created by
  **adding and removing roles**, not by replacing the groove every 8 bars `[S3]`.
- The name began as a description of tracks that sounded "crass, overdriven and
  dirty". Chris Liebing coined it in 1994 with DJ Toe in a Frankfurt record shop,
  printed it on Omen flyers ("Birthday Schranz"), used it for the 1999 record
  *The Real Schranz*, and from 1999 ran weekly Schranz nights at U60311 `[S1]` `[S2]`.
- Schranz is a **DJ tool** as much as a track: long, mixable, DJ-friendly drum
  sections at both ends `[S1]` `[S3]`.

---

## 2. Character

| Trait | How it sounds | What not to do |
|---|---|---|
| Kick | punchy attack, weighted body, noisy rumble; often carries the bass role | do not make it a clean 909 plick with no tail |
| Drives | midrange percussive loops between kick hits, gritty and forward | do not stack several full-range copies into a flat wall |
| Percussion | sparse, deliberate: offbeat perc, loops, 909 ride as an energy switch | do not fill every 16th |
| Repetition | hypnotic, small changes; role in/out | do not write EDM rise–fall drops |
| Distortion | part of the sound, staged and controlled | do not distort everything until the groove turns to mud |
| Melody | one riff, stab, hoover-ish lead or chopped vocal at most | do not build a song around a melody |
| Space | short rooms, delay, one-bar gaps that hit harder than a fill | do not drown the drums in reverb |

---

## 3. Track map (roles, not instruments)

```
kick     — attack + body + rumble, tuned to the key
drives   — 2–3 percussive midrange loops with different jobs
perc     — offbeat percussion, texture loop, occasional toms
ride     — 909 ride, in/out for energy changes
sub      — optional; the kick tail may already be the bass
stab     — one processed chord/riff, short and repetitive
vocal    — optional single phrase, chopped, call-and-response
fx       — risers, impacts, short delay throws for transitions
```

Core rule: **the kick is the foundation, the drives are the engine, the rest is
control** `[S3]`.

---

## 4. How it is played

Schranz works as a control surface:

- `drive` / `drives` switches — which drive layer is exposed;
- `kick` variant — round club kick vs tighter stomp;
- `break` switch — remove ride or drives for a short gap;
- pads — momentary fill, filter drop, one-bar silence.

One change per phrase. If a knob only changes volume, it is a mixer, not a
performance.

---

## 5. Gates (for a new track)

A new Schranz track is done when these pass:

`verify`, `tension`, `modes`, `gains`, `doubles`, `cpu`, `live`.

Practical targets:

- `verify` — no silent layers, no broken mini-notation;
- `cpu` — worklets from `shape`/`crush`/`dist` kept on sparse layers; the drive
  loops should be samples or plain filters, not a worklet per 16th;
- `gains` — silent at all zeros;
- `doubles` — kick and rumble must not collide in the same position with the
  same sample;
- `live` — eval ok, pattern plays, sliders stay in sync.

---

## 6. Documents

- `01-techniques.en.md` — kick layering, drives, distortion, ride, loops.
- `02-arrangement.en.md` — tempo, DJ form, energy and mix.
- `03-strudel.en.md` — mapping the roles to Strudel and this panel.
- `04-sources.en.md` — links and what was taken from each.
