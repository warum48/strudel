# Dubstep Machine — how it generates

A line-by-line walkthrough of `web/dubstep.js`. Everything below is the
current code: the plan is deterministic, and the sound pattern is built from
the plan only.

## 1. Grid, tempo, orbits

- One bar = 16 sixteenth-note steps (`GRID = 16`), one bar per Strudel cycle.
- Tempo comes from the host track
  (`globalThis.strudelMirror?.repl?.scheduler?.cps * 240`), `opts.bpm`, or
  140 BPM. `stepS = 240 / bpm / 16` seconds.
- Drums play on `opts.orbit_drums` (default 1); sub and mid bass on `opts.orbit`
  (default 2). The kick ducks the bass orbit.

## 2. Seeded randomness

No `Math.random()`. Every choice is a hash:

```js
rnd(P, salt, tag, bar, i) = hash5(P.seed + tag * 13, salt, tag, bar, i)
```

The same sliders replay the same track; changing `seed` (or `salt` in the
helper call) gives a different one. Tags are fixed integers per decision
(cell pick, hat gate, kick extra, ...), so decisions do not interfere.

## 3. Drum plan

`drumSteps(P, st, bar, salt)` with the style table `STYLES`.

**Core.** `kick` steps and `snare` steps always play (velocity 1; a non-first
kick gets 0.85).

**Extras.** Every `kx` / `sx` entry is `[step, priority]`:

```js
thr = (priority - 0.2) / 0.8
plays if dens >= thr * 0.9 + 0.1  and  rnd(...) < 0.35 + dens * 0.65
```

Lower priority = appears earlier. Extra kicks get velocity 0.8; ghost snares
0.4.

**Switch-up.** From bar 4 of an 8-bar phrase, with chance `chaos * 0.5`, the
snare moves from step 8 to steps 4 and 12 (double-time feel).

**Fills** (last bar of the phrase, chance `min(fill * 1.4, 1)`):

| Fill | What happens |
|---|---|
| `tom` | tom run on steps 12–15 |
| `burst` | kick burst on 12, 14, 15 |
| `double` | snare on 12 and 14 |
| `stop` | kick, snare, ghost and bass removed from step 12 on |

**Hats.** The style's `hat` family (`eighth`, `sparse`, `sixteenth`, `shuffle`,
`trap`) sets velocities. No hats when `dens < 0.12`; odd 16ths only from
`dens >= 0.45`; a random gate keeps about half. On step 14 an open hat replaces
the closed one 50% of the time once `dens > 0.5`. Trap rolls: from step 12 at
`dens > 0.4` with chance `0.5 + chaos * 0.4`, ratcheted ×3.

**Percussion.** Style `perc` steps gate on `dens` and a random draw; the voice
is picked from three small percussion samples by weight.

## 4. Bass rhythm: cells and phrase

The bassline is not generated note by note. It is assembled from one-bar
rhythm cells:

```js
CELLS = [{ id, tier, n: [[startStep, lenSteps, scaleDegree, rateCode], ...] }]
```

`cplx` opens tiers: `maxTier = round(cplx * 3)`.

| Tier | Cells |
|---|---|
| 0 | whole, two, fifth, pump |
| 1 | dotted, gap, rise, walk |
| 2 | gallop, triplet, stabs, syncop |
| 3 | stutter, octave, tear, break |

Weights: `2.2×` when the style lists the cell in `pref`, `1.3×` for the highest
open tier, `1×` otherwise.

The phrase form is 8 bars: **A A B A | A A C F**. A, B and C are three seeded
picks per phrase; F is a fill cell (`rise`, `break`, `stutter`, `tear`,
`gallop` at a high enough tier) when `fill > 0.05`, else A. With chance
`chaos * 0.6` any non-fill bar is replaced by another weighted pick.

## 5. Harmony and register

Every two bars (`half = floor(bar / 2)`), with chance `chaos * 0.55` the bass
root moves to one of scale degrees `[5, 3, 6, 4]`; otherwise it stays on the
tonic (`rdeg = 0`).

```js
rootMidi = 24 + key + (oct - 1) * 12
note     = rootMidi + degToSemi(scale, cellDegree + rdeg)
```

`scale` is one of minor, phrygian, harmonic minor, dorian, minor pentatonic.
`degToSemi` continues the scale into other octaves, so negative degrees work.

## 6. From plan to notes

For every cell note `[s, len, deg, rateCode]`:

- **Stop fill.** If the bar has a `stop` fill, notes starting at step 12+ are
  dropped and lengths are clipped at step 12.
- **Gap.** If the note ends exactly on a kick or snare,
  `len = max(0.6, len - gap * min(1.6, len * 0.4))` — the bass leaves the hit
  clear.
- **Rate.** `rate > 0` forces one LFO rate; otherwise the cell's `rateCode`
  wins, and in a fill bar the last two notes go one rate faster.
- **Velocity.** 1 on step 0, 0.9 otherwise, ×0.85 for notes shorter than 1.5
  steps.
- **Length.** Notes are 94% legato; `clip = max(0.2, lenSteps * 0.94 / (1 - off))`
  where `off` is the fractional start inside the 16th. Short clips let stutters
  retrigger without smearing.

## 7. Voices

Under every note: a sine **sub** (`sub_cut`, `sub_vol`). The mid layer is
`bass` (A) and optionally `bass_b` (B) when `mix_b > 0.01`; `alt` swaps B in on
some two-bar pairs.

Mid gain `mg = vol * HEAD_BASS * vel`; the sub gets `mg * sub_vol`, the mid
layers `mg * bass_vol * layerLevel`.

`BASS_TYPES` splits voices by `kind`:

- **`lfo`** (wobble, reese, riddim, tearout): one event per note. The movement
  is a tempo-synced filter LFO `lpsync = max(0.25, cyclesPerBar)` (×0.125 for
  Reese), `lpdepth = depth`, `lpshape = shape`.
- **`per`** (FM wobble, growl, yoi, screech): one event per wobble period
  (`periodSteps = 16 / cyclesPerBar`). Each period gets its own FM / pitch /
  filter envelope, vowel and random draw.
- **`none`** (Sub only): nothing on top.

| Voice | Layers |
|---|---|
| Wobble | supersaw ×3, detune `0.08 + width*0.5`, +12, resonant lowpass LFO |
| FM Wobble | sine +12, `fmh 1`, FM attack/decay from the period, cutoff `cut*3` |
| Growl | saw +12, FM ×0.7 `fmh 2`, vowel filter or `cut*2.5` |
| Yoi / Talk | saw +12, pitch dive `4 + dive*14`, closing lowpass, optional vowel |
| Reese | supersaw ×5, detune `0.12 + width*0.9`, slow LFO (`cyc*0.125`) |
| Riddim | pulse PWM, square LFO, cutoff `cut*0.8` |
| Screech | saw +24, bright FM, pitch drop, high-pass above `bass_hpf` |
| Tearout | saw +12 and square +24, fast LFO, square shape on the top layer |
| Sub only | just the sine |

Drive goes through `foldDrive`: a `fold` distortion with a compensating
`distortvol` (`0.62 / (1 + d * 0.9)`), so raising `drive` changes the timbre,
not the level.

## 8. Ducking and levels

The first kick layer carries:

```js
duckorbit: bassOrbit, duckattack: duck_rel, duckdepth: duck * amount,
duckonset: duck_on
```

`amount` is 1 for the kick and `duck_snare` for the snare. Anything else on the
bass orbit is ducked too.

Two headroom constants: `HEAD = 0.55` for drums, `HEAD_BASS = 0.8` for the
bass. Drum shaping is compensated in `mkDrum`:
`postgain = 1 / (1 + shape * 0.8)`. The final peak is checked with
`npm run render`, not by ear alone.

## 9. Pattern assembly

`makeDubstep` wraps the plan:

1. every option goes through `asPat` (a number or a live slider ref);
2. a `signal({})` accumulates the options into `P`;
3. `m('1*16')` is turned into `{ bar, i }` per step;
4. `slotPattern` queries the plan for that bar, keeps the hits of that step and
   stacks them (`fastcat` for ratchets, `compress` for off-grid starts);
5. `.squeezeJoin().label('dub.machine')`;
6. `muteMode = 1` reads the mute sliders at the bar boundary and applies them
   to the whole bar (`applyMuteMode`).

## 10. Determinism

Given the same options, bar and salt, `planBar` returns a deep-equal object and
the helper returns the same haps. There is no hidden state, no clock read
inside the planner, and no randomness outside `rnd`. Tests assert both
determinism and that different seeds diverge.
