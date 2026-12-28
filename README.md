# strudel tracks

A collection of ready-to-play [Strudel](https://strudel.cc) tracks plus a small
local panel and a headless checker that runs the real Strudel engine in Node.

Everything in `tracks/` is a single self-contained `.js` file. Copy it into
[strudel.cc](https://strudel.cc), press **Ctrl+Enter**, and play. Sliders are
Strudel widgets: drag them while the pattern is running.

## Quick start

### Play a track in strudel.cc

1. Open a file from `tracks/` (for example `tracks/techno/23-black-room.js`).
2. Paste its contents into the strudel.cc editor.
3. Press **Ctrl+Enter**.

If a track uses `samples('github:...')`, the first hit may wait for the sample
map to download. The local panel has a **PRELOAD SAMPLES** button.

### Run the local panel

```bash
npm install
npm run web
# open http://127.0.0.1:8080
```

The panel loads any file under `tracks/`, renders a mixer from the track's
`instruments` tree, shows `TIMELINE` / `AUTOMATION`, and lets you audition
tracks without copying them into strudel.cc. See `docs/PANEL.md`.

It also runs on the VPS as a Docker container behind port `8093` — deploy and
URL instructions in `docs/DEPLOY.md`.

## Repository layout

```text
tracks/                 compositions grouped by style
instruments/            reusable instruments and DSP plugins
  strudel/              stock-Strudel / Kabel instruments (plaits, braids, clouds, cs80, ...)
  wasm/                 WASM DSP system/effects/voices (strudex-wasm, strudex-reverbs, glitch-master, ...)
  01-dnb-live.js …      root drum & bass series
  ambient/              ambient: phasing studies and generative fields
  breakcore/            breakcore and hardcore
  coldwave/             coldwave
  darkwave/             darkwave
  dnb/                  atmospheric jungle and dark techstep
  experimental/         Buchla / west-coast experiments
  refs/                 video-derived study tracks (tracked, not curated)
  idm/                  IDM
  khmer/                Khmer pinpeat and percussion
  minimal-techno/       minimal techno
  psytrance/            psytrance
  techno/               techno, dub techno, trance, acid jazz
  trip-hop/             trip-hop / acid jazz
web/                    local panel (index.html, panel.js, help.html)
tools/                  verify/gains/tension/cpu/live/render and the dev server
docs/                   docs, style playbooks and the track catalog
```

Use `docs/TRACKS.md` for the catalog. It lists every track with BPM, form
length, layer/slider counts, transport and a short description.

The newest IDM entry is `tracks/idm/04-modulo-core.js`: an aggressive take on
mathematical IDM. Pitch, chord order and rhythm are still generated from scale
degrees, a chord permutation and number theory, but the sound is built from a
coarsely sliced Amen break, a three-layer low end (glide sub / ladder-wobble
growl / short-feedback FM shredder) and echoed rootless dub stabs. It replaces
the continuous pad and the bright bell layer, and it is the first track here
to use Switch Angel's `accent` recipe on a break bus.

Tracks copied or reconstructed from live-coding videos live in `tracks/refs/`.
They are study material, not part of the curated set. The four newest entries
are `tracks/refs/03-roller-reese.js` (liquid jungle),
`tracks/refs/02-fm-sine-819.js` (FM sine),
`tracks/refs/04-seventy-severe.js` (Switch Angel's 170 BPM sketch) and
`tracks/refs/05-heartbeat-chops.js` (DJ_Dave-style sliced vocal breakbeat).
They use the relative `TIMELINE` convention throughout: strong changes are
section gates, small live knob moves are section-anchored `AUTOMATION` points.
The extraction method and per-video decisions are in
`docs/VIDEO-EXTRACTION-2026-12-04.md`.

The newest original track is `tracks/dnb/06-blue-horizon.js`: atmospheric DnB
at 172 BPM in D Dorian, written from published production recipes rather than
from an existing file here. A held Dm9 sits over a walking D-C-B-Bb sine sub,
with a soft `amen` edit, ghost snares at 2.5/4.5, a tremolo'd FM-Rhodes
polymeter and two wide pad textures. The 160-bar relative `TIMELINE` moves the
break in and out of eight sections; cutoff, delay and reverb drift on
section-anchored automation. `mode` changes break density and `harmony` swaps
the Dorian B answer for an Aeolian Bb.

## Track format

A track is one JS file. Most tracks share this shape:

- `const BPM = …` + `setcpm(BPM / 4)` — one cycle equals one 4/4 bar.
- `const UI = { … }` — optional panel manifest: transport roles, hold bar,
  switch variants.
- `const instruments = { … }` — mixer tree (group → instrument → sliders).
- `const TIMELINE = [ … ]` — sections with `bars` / `values`; `at` is derived.
  The old `at` / `len` form is deprecated but still read.
- `const AUTOMATION = [ … ]` — cut/effect curves (mostly cutoff); points may be
  absolute `[bar, value]` or section-relative `['VERSE', offset, value]`.
- `$:` blocks — layers (drums, bass, chords, melody, FX).

Plain `arrange([bars, pattern], ...)` tracks are imported read-only by the panel
(`web/arrange-parse.js`); see `docs/ARRANGE-PARSER.md`. To author a full panel
track, use the declarative `TIMELINE` above.

Tracks with a full arrangement use:

- `play` slider: `0` = LOOP, `1` = SONG, `2` = HOLD;
- `holdBar`: bar to snapshot in HOLD;
- `tlOr()` / `gateOf()` to gate layers from the timeline;
- `autoSwitch()` for `mode` / `harmony`, `autoAt()` for cutoff automation;
- `.mask(gateOf(...))` and `.filter(audible)` on every layer.

## Hard rules

- **Mini-notation goes through `m(...)`** — `note(m('c4 e4'))`,
  `n(m('3 4 5'))`, `struct(m('x*4'))`, `s(m('bd*4'))`. In real strudel.cc only
  double-quoted strings are auto-wrapped; single quotes stay plain strings.
  The local panel hides this, so always check the track in strudel.cc too.
- **The track must sound in stock strudel.cc.** No panel-only helpers.
- **One timbre — its own sliders.** Do not reuse another instrument's `vol`.
- **One `roomsize`** (`fx.reverb.size`) for the whole track. Reverb is shared
  per orbit; changing size at runtime recomputes the impulse response.
- **No negative literals in `slider(...)`.** The widget reads the literal, so
  `-2` becomes `NaN`. Use `0…N` and apply the sign in code.
- **Worklet budget:** `shape` / `crush` / `coarse` / `distort` /
  `ftype('ladder')` create one AudioWorklet per event. Keep the worst section
  under ~150 worklets/s (`npm run cpu`).
- **No `supersaw` stacks** on dense 16th/`seg()` parts; each voice expands to
  seven oscillators.

## Checks

```bash
npm run verify   -- tracks/techno/18-khmer-dub-v2.js
npm run gains    -- tracks/techno/18-khmer-dub-v2.js
npm run tension  -- tracks/techno/18-khmer-dub-v2.js
npm run cpu      -- tracks/techno/18-khmer-dub-v2.js
npm run levels   -- tracks/techno/18-khmer-dub-v2.js 52
npm run live     -- tracks/techno/18-khmer-dub-v2.js
```

`verify` runs the real engine and prints the 1/16 grid. `live` opens
strudel.cc in headless Chrome, evaluates the track and checks a slider drag.
`docs/CHECKS.md` explains what each tool catches and its blind spots.

## Documentation

English is the default documentation language. The core indexes are English
(`README.md`, `docs/TRACKS.md`, `docs/PANEL.md`, `docs/CHECKS.md`). For the
translated references and style playbooks, English is `*.en.md` and the Russian
original stays as `*.md`; the old Russian README is `README.ru.md`. Internal
research dumps under `docs/thoughts/` and scraped forum threads under
`docs/breakcore/threads/` remain source material, not user docs.

| Document | What it covers |
|---|---|
| `docs/TRACKS.md` | Catalog of every track: form, layers, sliders, transport |
| `docs/PANEL.md` | Local panel: manifest, mixer, timeline, scenes, mutes |
| `docs/CHECKS.md` | `verify` / `gains` / `tension` / `cpu` / `live` and budgets |
| `docs/TIMELINE-MIGRATION.md` | Old `{ at, len }` → `{ bars }`, automation anchors |
| `docs/ARRANGE-PARSER.md` | Read-only import of plain `arrange(...)` tracks |
| `docs/GRANULAR.md` | Sliced-sample/granular lanes, clip duration, grain canvas |
| `docs/WASM-PLUGINS.en.md` | AI playbook for writing WASM DSP plugins: effects (SFX) and synth voices |
| `docs/EXTERNAL-INSTRUMENTS.en.md` | External complex-instrument module format for ☰ → Instruments (template, imports, `wa` audio) |
| `docs/oscillators/ACID.md` | Acid 303 voice: signal path, controls, clean-sound recipes |
| `docs/pitfalls.en.md` | Strudel gotchas: `m()`, `slow` vs `struct`, worklets |
| `docs/prompt-track.en.md` | Prompt template for generating a new track |
| `docs/rules.en.md` | Style/arrangement rules and anti-patterns |
| `docs/references.en.md` | External docs, examples, sources |
| `docs/theory.en.html` | Running theory notebook (mini-notation, filters, form) |
| `docs/switchangel-recipes.en.md` | Slide, 303, accent and fill recipes |
| `docs/slider-bug.en.md` | Slider widget desync and the in-track patch |
| `docs/tension-arc.en.md` | Activation/instability arc: CLI + panel strip; draw → generate design |

Style playbooks live under `docs/<style>/` (`breakcore`, `coldwave`,
`darkwave`, `dub-techno`, `experimental`, `idm`, `khmer`, `minimal-techno`,
`psytrance`, `shoegaze`, `techno`, `trip-hop`). Several of them have both
Russian (`.md`) and English (`.en.md`) versions.

## Adding a track

1. Read `docs/prompt-track.en.md` and `docs/rules.en.md`.
2. Read `docs/pitfalls.en.md` — especially Rule #1 about `m()`.
3. Pick a reference track from the same style in `docs/TRACKS.md`.
4. Write one file in `tracks/<style>/`.
5. Run `npm run verify`, `npm run gains`, `npm run tension`, `npm run cpu`.
6. Run `npm run live` and check the track in stock strudel.cc.
7. Add it to `docs/TRACKS.md`.

## Versioning

Never overwrite a previous version. Add a new file:

- small variants: `01-track.js` → `02-track-v2.js` or keep the number and add
  a version suffix (`17-halfstep-dub-v2.js`), depending on the series;
- a full rework gets the next free number in the folder.

The old file stays as a reference; the new file gets its own `docs/TRACKS.md`
entry.

## License and samples

The code in this repository is project material. Samples are loaded from
public Strudel/Tidal sample maps (`github:tidalcycles/...`) or direct URLs.
Check the sample source before redistributing.
