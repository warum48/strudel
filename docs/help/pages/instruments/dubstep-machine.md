---
title: STRUDEX · Dubstep Machine
---

::: lead
One lane that plays the drummer **and** the bass of a dubstep drop. Both come
from the same seeded plan, so the bass sits in the holes of the kick and snare,
stops before the snare, and the kick pumps it through a sidechain. Six drum
styles, nine bass voices, rhythms from one long note to stuttering 16th-note
patterns that change from bar to bar.
:::

## How it works

The machine runs on a 16th-note grid inside the panel tempo (140 BPM when the
track has none), one bar per cycle. Every bar the plan picks:

- **drums** from the selected style: kick on 1, snare on 3 (half-time), extra
  kicks / ghost snares / hats / percussion appear as `dens` rises;
- **a bass rhythm cell** (a one-bar riff shape). `cplx` unlocks harder cells:
  long notes, then dotted and gapped shapes, then gallops, triplets and stabs,
  then stutters and octave jumps;
- **a phrase shape**: every eight bars play A A B A, A A C and a fill bar. `chaos`
  replaces bars with other cells and moves the bass root every two bars.

Fills are never snare rolls: a tom run, a kick burst, a double snare, or a
**stop** (kick, snare and bass drop out for the last beat).

## How the bassline is generated

The bass is assembled from one-bar rhythm cells, not written note by note:

- **Cells.** Each cell is a shape like "one long note", "half on the root, half
  on the fifth", "gallop" or "stutter". `cplx` opens harder tiers: long notes
  first, then dotted and gapped shapes, then gallops, triplets and stabs, then
  stutters and octave jumps.
- **Style.** Every drum style favours certain cells: half-time leans on long
  notes, riddim on stabs and gallops, tearout on stutters.
- **Phrase.** Every eight bars plays **A A B A | A A C** and a fill bar. `chaos`
  replaces bars with other cells and lets the root move every two bars instead
  of staying home.
- **Root.** The cell notes are scale degrees; a root shift transposes the whole
  cell inside the chosen scale.
- **Space.** The bass is shortened when it would collide with a kick or snare
  (`gap`), and the `stop` fill removes it with the drums.

Every note carries a sine **sub**; the mid voice (or a second voice with
`mix_b`, swapped in by `alt`) sits on top. The kick sends a sidechain message to
the bass, so the bass breathes with the drums instead of fighting them.

## Drum styles

| Style | Feel |
|---|---|
| **Half-time** | the classic: kick 1, snare 3, 8th hats |
| **Brostep** | extra kicks around beat 3, ghost snare, gapped bass |
| **Riddim** | sparse drums, staccato gallops and stabs in the bass |
| **Tearout** | dense kicks, 16th hats, snare double on 2 and 4 |
| **UK dub** | kicks on 1 and the and-of-3, shuffled hats |
| **Trap-step** | hat rolls, triplet bass |

## Bass voices

Every note has a sine **sub** underneath (`sub_vol`, `sub_cut`). On top sits the
mid voice `bass`, optionally a second voice `bass_b` blended in with `mix_b`, or
swapped in on some phrases with `alt`.

| Voice | Character |
|---|---|
| **Wobble** | unison saw, resonant lowpass with a tempo-synced LFO |
| **FM Wobble** | sine carrier, every wobble period fires its own FM sweep |
| **Growl** | saw + FM, vowel filter stepping a / o / e / u per period (`vowel`) |
| **Yoi / Talk** | pitch dive and closing filter on every period (`dive`) |
| **Reese** | wide detuned supersaw, slow filter movement (`width`) |
| **Riddim** | pulse with PWM, square-gated filter |
| **Screech** | bright FM saw an octave or two up |
| **Tearout** | saw + square, fast filter LFO, hard fold |
| **Sub only** | just the sine |

Wobble speed comes from the riff (1/4 up to 1/32, triplets included). `rate`
forces one rate for everything, `shape` picks the LFO wave, `depth` how far the
filter swings around `cut`, `res` the resonance, `fm` the FM amount, `drive` the
fold distortion (its level is compensated automatically).

## Sidechain

The kick carries a duck message to the bass orbit (`orbit`, default 2; drums use
`orbit_drums`, default 1). `duck` is the depth, `duck_rel` how long the bass
takes to come back, `duck_on` the dive time (a few ms avoids clicks),
`duck_snare` how much the snare ducks as well. Anything else you put on the bass
orbit is ducked too.

## Controls

- **Rhythm Brain**: style, dens, cplx, chaos, fill, swing, gap (how much the bass
  stops short before a kick or snare), key, scale, oct, seed.
- **Bass**: voices, rate, shape, levels, cut, res, depth, fm, drive, width,
  vowel, dive, bass_hpf.
- **Sidechain**: duck, duck_rel, duck_on, duck_snare.
- **Drum Kit**: densities and levels per family, kick / snare kits, tune, decay,
  reverb, drive.
- **Mutes**: mute_kick / snare / hat / perc / bass / sub, `muteMode` = next bar.

## In a track (panel helper)

Use **ADD COMPLEX INSTRUMENT -> Dubstep Machine**, or:

```js
setcpm(140 / 4)
$: dubstep({
  label: 'dub.machine',
  vol: slider(0.7, 0, 1.5, 0.01),
  style: slider(0, 0, 5, 1),
  bass: slider(1, 0, 8, 1),
  cplx: slider(0.6, 0, 1, 0.005),
  duck: slider(0.7, 0, 1, 0.01),
})
```

Scene and automation paths are `dub.<group>.<key>`, for example
`dub.bass.cut` or `dub.brain.cplx`.

## Things to try

- Build: automate `cplx` from 0 to 1 and `rate` from 1/4 to 1/32.
- Drop 2: `alt` 0.5 with Wobble and Growl.
- Riddim: style Riddim, bass Riddim, `gap` 1, `duck` 0.9.
- Wide and dirty: Reese in `bass_b` with `mix_b` 0.6.

## Harmony Bus

The **harmony role** select in **Rhythm Brain** defaults to **Auto**: key and
scale follow the active Harmony leader (or leading Jazz Pad), otherwise the
`key`/`scale` sliders are used. **Lead** publishes key/scale on `Harmony`;
**Free** ignores the bus. See the **Harmony Bus** guide.
