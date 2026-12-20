# Dubstep Machine — a working map

The panel-native complex instrument `dubstep(...)` (`web/dubstep.js`): one lane
that plays the drummer **and** the bass of a dubstep drop from a single seeded
plan. Demo track: `tracks/dubstep/dubstep-machine-01.js`. Musician help:
`docs/help/pages/instruments/dubstep-machine.md` (built to
`web/help/dubstep-machine.html`).

The deep walkthrough of the generator is in
[`01-generation.en.md`](01-generation.en.md). This file is the map: files,
signal path, parameters, tests and recipes.

## Why drums and bass share one plan

In dubstep they are one rhythmic organism, not two instruments:

- the bass sits in the holes of the kick and snare;
- it stops short before a hit (`gap`);
- the kick pumps the bass through a sidechain on the bass orbit;
- a `stop` fill removes kick, snare and bass together for the last beat.

So `planBar(P, bar)` produces both families for the same bar, and the sound
pattern reads only that plan. A TONE visualizer can draw exactly what is
played.

## Files

| File | Role |
|---|---|
| `web/dubstep.js` | the generator: tables, `planBar`, voice builders, `makeDubstep` |
| `tools/dubstep.test.mjs` | 19 planner/helper tests (`npm run test:dubstep`) |
| `tracks/dubstep/dubstep-machine-01.js` | demo track, 140 BPM half-time, F# phrygian, UI scenes |
| `docs/help/pages/instruments/dubstep-machine.md` | musician help (source) |
| `web/help/dubstep-machine.html` | generated help page |
| `web/panel.js` | registration: import, `evalScope`, `HELPER_INSTRUMENTS`, block, ADD menu |
| `tools/panel-helpers.mjs` | exposes `dubstep` to the Node checkers |

## Signal path

```
sliders ──► planBar(P, bar)            one 16th-note grid per bar
              ├─ drum plan             kick / snare / ghost / hat / perc / fill
              └─ bass plan             cell notes + root + rate + voice choice
                    │
                    ▼
            slotPattern(info, P)       per 16th: stack of plain event objects
              ├─ mkDrum(...)           sample or synth drum layers
              ├─ subEvent(...)         sine sub, one per bass note
              └─ VOICES[type](...)     mid bass: LFO voice or per-period voice
                    │
                    ▼
        grid.fmap(...).appLeft(acc).squeezeJoin().label('dub.machine')
```

Orbits: drums on `orbit_drums` (default 1), sub + mid bass on `orbit`
(default 2). The kick's duck message targets the bass orbit.

## Parameter groups

`DUBSTEP_PARAMS` in `web/dubstep.js` is the single list; `web/panel.js`
routes each key with `instFor`:

| TONE group | Keys |
|---|---|
| **Rhythm Brain** (`dub.brain`) | style, dens, cplx, chaos, fill, swing, gap, key, scale, oct, seed |
| **Bass** (`dub.bass`) | bass, bass_b, alt, mix_b, rate, shape, bass_vol, sub_vol, sub_cut, cut, res, depth, fm, drive, width, vowel, dive, bass_hpf |
| **Sidechain** (`dub.duck`) | duck, duck_rel, duck_on, duck_snare |
| **Drum Kit** (`dub.kit`) | per-family density and level, kick / snare kits, tune, decay, reverb, drive, tail |
| **Mutes** | mute_kick / snare / hat / perc / bass / sub, `muteMode` (now / next bar) |

`vol` is the MIXER row (`dub.machine`).

## Tests and gates

`npm run test:dubstep` covers: determinism per seed and bar, 16 steps per bar,
parameter ranges (options length, no negative slider literal, cutoff `min >= 50`),
cells fitting one bar, finite event values for every style × bass voice,
kick-on-1 / snare-on-3, style difference, density and complexity monotonicity,
duck routing, mutes and muteMode, the bass gap and stop fill, LFO vs per-period
voices, rate/shape mapping, sub register, `alt`, and the helper (labels, finite
gains, orbits, live sliders, mute patterns).

Track gates used for the demo: `verify`, `arc`, `gains`, `levels`, `cpu`,
`render`. The last render: 16 bars, peak −8.2 dBFS, no clipping.

## Extension recipes

**A new drum style** — append to `STYLES`:

```js
{ id: 'name', name: 'Name', kick: [0], kx: [[10, 0.5]], snare: [8], sx: [],
  hat: 'eighth' | 'sparse' | 'sixteenth' | 'shuffle' | 'trap',
  perc: [[6, 0.5]], pref: ['two', 'gallop'] }
```

`kx` / `sx` / `perc` entries are `[step, priority]`: higher priority appears
earlier as `dens` rises. `pref` is a list of cell ids the style favours.

**A new bass rhythm** — append to `CELLS`:

```js
{ id: 'name', tier: 2, n: [[0, 4, 0, 3], [4, 4, 0, 5], [8, 8, 0, 3]] }
```

`n` entries are `[startStep, lengthInSteps, scaleDegree, rateCode]`. The tier is
opened by `cplx`; keep the notes inside one bar.

**A new bass voice** — add a `BASS_TYPES` entry (`kind: 'lfo' | 'per' |
'none'`) and a function in `VOICES` with the same id. LFO voices get one event
per note; per-period voices are called once per wobble period with `dur`,
`seg`, `r` and `cyc`.

**A new drum kit** — add a builder to `KICKS` / `SNARES`; raise the option
`max` in `kick_kit` / `snare_kit` and the `options` list.

After any change: `npm run test:dubstep`, then the track gates.

## Known limits

- Drum samples come from the 909 / 808 banks and load lazily in the browser.
- The demo is a loop (no `TIMELINE`); scenes are `UI.scenes` presets.
- `AUTO_OPEN_GROUPS` in `web/panel.js` does not list `dub` (same as the newer
  Bali / Khmer / Thai drummers), so the TONE stack starts collapsed.
