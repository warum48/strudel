# Checks

All checkers run the real Strudel engine in Node (except `live`, which uses a
headless browser). They do not judge how the track sounds; they catch broken
patterns, bad levels, worklet budgets and real-Strudel regressions.

```bash
npm install                       # once

npm run verify                    # all tracks
npm run verify   -- tracks/techno/18-khmer-dub-v2.js
npm run doubles  -- tracks/techno/18-khmer-dub-v2.js
npm run tension  -- tracks/techno/18-khmer-dub-v2.js
npm run gains                     # all tracks
npm run modes    -- tracks/techno/06-deep-dub-v2.js
npm run cpu      -- tracks/techno/18-khmer-dub-v2.js
npm run latch    -- tracks/techno/07-dark.js
npm run levels   -- tracks/techno/18-khmer-dub-v2.js 52
npm run live     -- tracks/techno/18-khmer-dub-v2.js
```

## `verify`

Prints what actually lands on the 1/16 grid: step, sample name or notes.
Catches mini-notation typos, missing functions/controls, empty tracks, and
some static mistakes:

- mini-notation strings in variables without `m()`;
- `slider()` with a non-numeric first argument;
- sliders declared but never read.

It also reports `⚠ one sample in the same position from different layers` —
a duplicate-hit map. Warnings about a layer being silent in bar 1 but entering
later are normal for arranged tracks.

**Blind spot:** `verify` calls `miniAllStrings()`, so single-quoted mini
strings still pass here. Always run `npm run live` and check stock strudel.cc
for the `m()` quote rule.

## `live`

Opens real `https://strudel.cc` in headless Chromium, pastes the file, presses
eval and prints:

- whether the pattern plays;
- how many sliders exist in the config and how many are rendered;
- whether a slider drag desyncs after scrolling.

Needs a local Chromium or `CHROME=/path/to/chrome npm run live`.

`← РАССИНХРОН` is the known strudel.cc widget bug, not a track bug. See
`slider-bug.en.md`.

## `tension`

Reads the phrase constants and checks intervals:

- a note against the bar **root** — tritone (6 semitones) in any octave;
- a note against that bar's **pad notes** — tritone and minor second
  (1 semitone) in the same octave only. A second across an octave is color, not
  mud.

Marker requirements:

- `// @roots c ab f bb eb g f ab` — one root per bar of the cycle;
- `PAD_A` / `PAD_B`, or a single `PAD`. With one pad, modes A and B are the
  same.
- Phrase suffix decides the comparison: `MEL_A` / `STAB_A` against `PAD_A`,
  `MEL_B` / `STAB_B` against `PAD_B`, everything else against both.

The script runs enough bars for every phrase to drift through the full
harmony. A minor ninth is not flagged: in Cm9 both b3 and 9 live there.

**The 9th is style, not dirt.** If a 9th clashes with the pad, fix the pad
voicing or the note position, do not delete the 9th.

### Intentional dissonance — `// @dark`

`// @dark` allows tritones only in **anchored** phrases whose length is a
multiple of the root count. If the phrase always lands on a known bar, the
tritone is an author decision. A drifting phrase (7, 5, 12 bars against 8)
brings the tritone in a new place every cycle — that is still an error.

Minor seconds are always an error.

## `gains`

Sets every volume slider to zero and reports anything that still makes sound.
Usual causes: `gain()` / `stut()` / `echo()` after the volume gain, or a hard
coded gain that does not use the mixer slider.

`gains` is strict. At the time of writing the known pre-existing failures are
`19-hypnotic-trance.js`, `20-deep-dark-trance.js` and `21-dark-trance.js`
(gain after `stut`/`echo`). Check the output; a known failure is not a reason to
skip the tool for a new track.

## `doubles`

Lists two layers hitting the same sample at the same position — the “double
hit” you hear as one louder, phasey event.

## `modes`

Runs the `mode` switch through all values and prints the number of events per
mode. Useful to confirm that a drum mode actually changes the pattern, and to
spot a mode that is silently empty.

## `cpu`

Counts AudioWorklets per bar and per second (`shape`, `crush`, `coarse`,
`distort`, `ftype('ladder')`). Budget: **up to ~150 worklets/s** is comfortable;
300+ starts to break on weak machines.

Blind spot: `cpu` only looks at the first 8 bars by default. Layers that enter
later must be checked in LOOP or with their gate raised.

High worklet count is not the only load. Many voices, long releases and a large
reverb also cost; `levels` and the actual browser are the second opinion.

## `render`

The only check that looks at **audio** instead of at the pattern. Renders a bar
range offline through the panel's own exporter and prints the spectral balance.

```bash
npm run render -- tracks/ambient/05-endless-field.js 0 12
npm run render -- tracks/ambient/05-endless-field.js 0 12 /tmp/dense.wav
```

Output: duration, peak/rms/side in dBFS, then per band (`20-60 … 8-16k Hz`) the
95th percentile relative to the global peak and how often that band is within
20 dB of it. Read it as a balance sheet, not a grade:

- a band at `-40 dB` with `0%` presence means nothing lives there — usually a
  layer you thought was audible and is not;
- everything within `0…-10 dB` with a wide presence is a wall;
- a quiet bed (low bands `-3…-10 dB`) plus a mid band around `-5 dB` and a soft
  top at `-12…-20 dB` is a normal dark ambient mix.

It caught a real 15 dB imbalance in `05-endless-field`: the drone was so loud
that the bell, the clicks and the arp measured `0.0%` presence above 1 kHz.

**Blind spot:** the exporter only accepts `begin = 0`
(`getExportCheckpoints` drops every checkpoint pair that ends before `begin`, so
the list collapses to one point and `OfflineAudioContext` throws
“number of frames provided (0)”). To measure a late section, temporarily rotate
the form so that state is first, or render from 0 and accept the length.

## `latch`

Shows on which bar a harmony switch changes. Useful for “8-bar latch” behavior.

## `levels`

Prints per-layer energy at a given bar, plus event counts. Warnings:

- lead more than 2× quieter than the pad;
- events with zero gain.

Use it at a heavy section, not at bar 1 of an intro.

## `arc`

Form analyzer: per-bar **Activation** (density, energy, brightness, low weight,
layers, novelty) and **Instability** (novelty, harmonic roughness, opening
filter motion, riser/build lanes), plus section averages and a heuristic
`BUILD / DROP / RELAX` list.

```bash
npm run arc -- tracks/darkwave/02-neon-requiem-v3.js
npm run arc -- tracks/external/night-cartel-fsharp-minor-v4.js --beats
npm run arc -- tracks/... --from 32 --to 56 --every 2 --json
npm run arc -- tracks/... --svg /tmp/arc.svg
npm run arc -- tracks/... --bake          # print helpers + CONDUCT block
npm run arc -- tracks/... --bake --write  # insert/replace them in the file
```

- `--beats` — four quarter-note buckets per bar (density / energy / brightness);
- `--json` — machine-readable rows and phases;
- `--svg [path|-]` — dark SVG with section bands, A/I lines and phase markers
  (default `$TMPDIR/arc-<track>.svg`);
- `--bake [--write]` — portable `CONDUCT` + stable helpers (`arc`, `arcMul`);
  requires `TIMELINE`, strips the old block for the baseline, stable hash;
- `--raw-vols` — real slider volumes instead of `loudVolumes` (many tracks start
  silent, so the default flattens volumes to make the arrangement shape visible);
- `--from/--to/--every` — window and table thinning; `--smooth` — phase window.

The panel loads the same analysis automatically on track load and draws it
under the timeline (`/api/arc`, above AUTOMATION); the CLI is for experiments
and JSON.

It is a **shape** tool, not a mix or loudness grade: it sees controls, not
effects; random lanes need a seed/average. Design and caveats:
`docs/tension-arc.en.md`.

## What to run before shipping

1. `npm run verify` — no exit 1.
2. `npm run gains` — no new offenders.
3. `npm run tension` — no unintentional tension.
4. `npm run cpu` — worst mode under ~150/s.
5. `npm run levels` — at the densest bar.
6. `npm run render -- <file> 0 12` — the spectrum has content in the band you
   think the lead lives in.
7. `npm run arc -- <file>` — no eval error; the Tensions strip can compute.
8. `rg -n 'm\("' <file>` — must be empty; use `m('...')` (single quotes).
9. `npm run live` — eval ok, pattern plays, no quote/sample errors.
10. Check the track in stock strudel.cc once, by hand.
