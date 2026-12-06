# PSYCORE — technique library (EN)

> Working reference built from public sources. Tags `[S1]`–`[S4]` are defined in
> `04-sources.en.md`. Psycore is a small, contested scene; the numbers below are
> working ranges, not laws.

---

## 1. What psycore is

- **The fastest end of psytrance**: Ektoplazm puts it at **180+ BPM** and calls it
  "almost certainly an extension of darkpsy", adding that much of it is not dark
  at all — "just fast and crazy" `[S1]`.
- **Borderline by design**: Infect Insect (a pioneer) puts psycore around
  **160–180**, and says above 200 it turns into speedcore or noisecore `[S3]`.
  Reddit's working split is darkpsy ≈145–165, hi-tech ≈165–195, psycore above
  that `[S4]`. Modern records regularly sit at 175–200, with some at 200–258 `[S1]`.
- **Not simply faster darkpsy**: hi-tech is cleaner and more detailed; psycore is
  dirtier, more broken, with noise and hardcore DNA `[S1]` `[S3]`.
- **Not speedcore either**: the rolling psy bass and the sound design stay central;
  speedcore is rhythm-first, psycore still tells a psychedelic story `[S3]`.
- **Structure is shattered**: blocks of different lengths, tempo changes, doubling
  or halving between sections, a kick at 200 over a bass at 100 `[S2]`.
- **Scene**: tiny and international, with roots in Dutch trancecore/Cenobite
  (1996), Russian hi-tech (Osom / Kindzadza / Psykovsky), and hardcore/breakcore
  crossovers in the 2000s `[S3]`.

Working motto from the scene: *"a perfect tune is one that sounds faster at a
lower BPM"* `[S3]`.

---

## 2. Character

| Trait | Psycore | What it is not |
|---|---|---|
| Tempo | 160–200 core, 200–250 extreme `[S1]` `[S2]` `[S3]` | a fixed BPM; the grid may double/halve |
| Kick | hybrid: short psy kick + saturated speedcore kick, 100 ms body `[S2]` | a clean 909 kick only |
| Bass | pierced, 30–40 ms, zero release, BP ~400 Hz, fused with the kick `[S2]` | a long rolling psy bass |
| Sub | clean sine below 60 Hz, separate `[S2]` | the distorted bass carrying sub |
| Drums | kick bursts, clipped-noise snare, glitched micro-sounds instead of hats `[S2]` | a polite 16th hat grid |
| Events | glitch bursts, FM sirens, chopped voices, noise `[S2]` | a melody-led arrangement |
| Structure | blocks 4/8/12/16 bars, 2-beat silences, tempo games `[S2]` | EDM intro–drop–breakdown |
| Mix | saturation reserved for kick/bass/noise, clean sub and top `[S2]` | everything distorted |
| Mood | speed and chaos first; dark is optional `[S1]` | "darkpsy but faster" |

---

## 3. Role map (jobs, not instruments)

```
kick      — hybrid: psy attack/body + saturated speedcore layer
bass      — pierced 30–40 ms tone, band-passed, fused with the kick
sub       — clean sine <60 Hz, never distorted
glitch    — micro-sounds, retriggers, chopped fragments
noise     — filtered noise as texture; random-LFO movement
siren     — FM lead with fast vibrato, used as an event
voice     — 20–40 ms chopped fragments, reordered
fill      — one-bar explosion: retrigger, rising pitch, tape stop
```

The kick and bass may share a bus and a distortion stage `[S2]`.

---

## 4. Performance

Psycore is event-driven, not section-driven. Useful controls:

- `mode` — rolling vs burst kick (8th/16th bursts);
- `tempo` — half-time, normal, double-time blocks (layer `slow(2)` / `fast(2)`);
- `glitch` — density of micro-events;
- `break` — 2-beat or 1-bar silence;
- pads — fill explosion, filter slam, tape-stop gesture.

One gesture per phrase. The track should feel about to collapse without actually
losing the grid.

---

## 5. Gates

`verify`, `tension`, `modes`, `gains`, `doubles`, `cpu`, `live`.

Practical targets:

- `verify` — no silent layers, valid mini-notation;
- `cpu` — at 200 BPM a 16th is 75 ms, so worklets (`shape`, `crush`, `distort`)
  multiply fast; keep them off the 16th bass and on the kick/burst layers;
- `gains` — silence at all zeros;
- `doubles` — kick and bass deliberately share the low end; make the collision
  musical, not accidental;
- `live` — eval ok, tempo-block switches behave, sliders stay in sync.

---

## 6. Documents

- `01-techniques.en.md` — hybrid kick, pierced bass, glitch/noise, mix.
- `02-arrangement.en.md` — tempo blocks, broken form, DJ usability.
- `03-strudel.en.md` — mapping the roles to Strudel and this panel.
- `04-sources.en.md` — links and what was taken from each.
