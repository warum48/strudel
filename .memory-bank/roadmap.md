# Roadmap

## Active plan
- FM6 full controls, collapsible groups, brains & preset library —
  `plans/fm6-full-controls-and-brains.md` (agreed 2026-12-29, not started):
  full 154-param FM6 patch, collapsible Fine Tune/Operator/Brain/FX groups,
  preset = starting point (resets ADSR macros to 1), localStorage/JSON patch
  library, swappable brains (Arp default, Riff/Jazz/Off + Aether Pads), Brain
  bus so FM6 can re-voice another instrument's notes without duplicating the
  generator.
- UI form workflow — `plans/form-workflow.md`: phases 1–4 shipped (RIG model +
  compiler, FORM panel, RIG starter, complex modules/settings matrix,
  automation + LIVE overrides, polyphony caps + chord UI, phrase editor pass);
  next multi-lane voices (optional), migration.
- Arrange migration — `plans/arrange-migration.md` (backlog I-005); pilots
  `bigbeat/04` and `dubstep/140`.
- Paused: phrase editor v2 — P0–P2 except playhead/zoom + P3a done; P3b I-004.

## Done
- Drummer mixer refactor: `maindrum.machine.vol` universal instrument row, drum grid flat
  knobs, fractional resize; `plans/done/drummer-mixer-refactor.md`.
- Data Scar v3 LFO: exposed `lfo_rate` / `lfo_shape` (incl. stepped) /
  `lfo_depth` / `lfo_steps`; `plans/done/data-scar-lfo.md`.
- Data Scar v2 sustained waves: `Wave` knob + 1 ms..1 s `Length`, plateau
  envelope + slow inharmonic drift; `plans/done/digital-absurd-waves.md`.
- Data Scar SFX: `src/scar.c` (stochastic clinical micro-events + fault bus,
  Alva Noto / Pan Sonic), 16-param manifest + wasm, DSP + worklet tests, help;
  `plans/done/digital-absurd-sfx.md`.
- Noise Shredder SFX: `src/shred.c` (Poisson crackle + read-head tears +
  decimation + short chaotic feedback), manifest + wasm, DSP + worklet tests,
  help; `plans/done/noise-shredder-sfx.md`.
- Envelope Filter + Filter Bank SFX: `src/envelope.c` (ladder auto-wah),
  `src/filterbank.c` (8-band rhythmic filter bank), manifest + wasm, tests,
  help; `plans/done/moog-style-filter-sfx.md`.
- SFX chain order: drag & drop + persistent per-target order, applied before
  routing; Warps input-driven defaults, tighter Beads defaults;
  `plans/done/sfx-chain-order-and-defaults.md`.
- Phase + Phase 12 + Chorus SFX: shared `phaser_core.h`, `phase.c` (4/6/8),
  `phase12.c` (6/12 + drive), `chorus.c` (BBD chorus/vibrato), manifest + wasm,
  DSP tests, help; `plans/done/phase-chorus-sfx.md`.
- Rainbow + Avalanche SFX: `src/rainbow.c` (two pitch voices, magic feedback)
  and `src/avalanche.c` (stereo delay + FDN reverb), manifest + wasm, DSP tests,
  help; `plans/done/rainbow-avalanche-sfx.md`.
- Granular Trio complex instrument: `web/granular.js` (three grain voices,
  switches -> selects, scenes -> presets), panel TONE/MIXER integration, demo
  `instruments/strudel/granular/granular-trio-helper.js`, help page;
  `plans/done/granular-complex-instrument.md`.
- Superverb character models: reverse / tremolo / echo / mod / poly / dyna /
  auto-inf added to `superverb.c` (15 modes), manifest + wasm rebuilt, DSP suite
  extended; `plans/done/superverb-ocean-models.md`.
- LIVE / STATIC layout switch: three equal TONE stacks, per-stack ADD, code
  overlay with drag/close, Tensions/Automation checkboxes; `plans/done/live-mode.md`.
- Header UI cleanup + timeline pause: theme / CODE tools moved to the editor
  bar, compact uniform header controls, 30-char title cap, real PAUSE;
  `plans/done/header-ui-pause.md`.
- Jungle Drummer: `web/jungle-drummer.js` + `web/jungle-drummer-viz.js`
  (64-param pattern-library drummer, measured break engine, presets), panel
  integration, help; `plans/done/jungle-drummer-integration.md`.
- DnB Drummer v2: groove-first rewrite of `web/dnb-drummer.js` (explicit style
  backbones, density ladder, 17 voices, 39 params, gabber), help + viz updated;
  `plans/done/dnb-drummer-v2.md`.
- DnB Drummer help + visualization: `web/dnb-drummer-viz.js`, help page, panel
  wiring, gates re-run; `plans/done/dnb-drummer-viz-and-help.md`.
- SFX visualizers: `web/glitch-viz.js`, `web/warps-viz.js`, `web/clouds-viz.js`
  mounted in the SFX panel; `plans/done/sfx-visualizers.md`.
- IDM Drummer visualization: `web/idm-drummer-viz.js` + pure `planBar` in
  `web/idm-drummer.js` (exact hap parity), panel wiring, help;
  `plans/done/idm-drummer-viz.md`.
- CV bus routing: `web/cv-bus.js` + `marblesCv` + `rings({ cvBus })` + MOD
  **Bus** tab; `plans/done/cv-bus-routing.md`.
- Warps + Beads WASM SFX: `src/warps.c` + `src/beads.c` in the shared Strudex
  engine, manifest, `EFFECTS`, DSP tests, README; `plans/done/warps-beads-wasm.md`.
- Marbles complex instrument: `web/marbles.js` + `web/marbles-viz.js` (random
  sampler port, stock voices), panel TONE/MIXER integration, help page;
  `plans/done/marbles-instrument.md`.
- Rings complex instrument: `web/rings.js` + `web/rings-viz.js` (resonator
  pluck port, stock sine/noise voices), panel TONE/MIXER integration, help
  page; `plans/done/rings-instrument.md`.
- Benjolin complex instrument: `web/benjolin.js` + `web/benjolin-viz.js`
  (pattern-rate rungler, stock synth voices), panel TONE/MIXER integration,
  help page; `plans/done/benjolin-instrument.md`.
- Grids complex instrument: `web/grids.js` + `web/grids-viz.js` +
  `web/grids-data.js` (MI Grids port, stock bd/sd/hh), panel TONE/MIXER
  integration, help page; `plans/done/grids-instrument.md`.
- Track Harmony: `const HARMONY` object at the bottom of a track +
  `tools/harmony-scan.mjs` analyzer + `npm run harmony`, `publishTrackHarmony`
  in panel/harness, Aether default `Auto`, `FOLLOW_DEPTH` table,
  `docs/HARMONY-SCAN.en.md` hand-off; `plans/track-harmony.md`.
- Techno series 01–17, including 16-minimal-dub, 17-halfstep-dub and 17-halfstep-dub-v2.
- dnb/01-atmospheric-jungle — Bukem-style atmospheric jungle with an Aphrodite jump-up mode.
- dnb/02-dark-techstep — dark techstep / IDM with FM grinder bass, Apache and breaks165.
- idm/01-splinter — 136 BPM glitch/granular IDM, 8 switches, 6 pads,
  8 drum modes, mutate/fill macros, docs/idm.
- khmer/01-sathukar — 88 BPM pinpeat/percussion, 7-tone + 5-tone skeleton, 4 modes, 6 pads, docs/khmer.
- khmer/02-skors — 96 BPM percussion/xylophones, real Dirt+VSCO samples, rhythm-only scenes, `@mutes` row, no pads, docs/khmer.
- khmer/03-skors-ritual — 76 BPM percussion + low xylophone, no high xylo/sralai, rhythm-only scenes, `@mutes` row, fifth/axis gong, no pads, docs/khmer.
- khmer/04-confluence — 108 BPM mix of 01–03, 12 rhythms, acid bass/arp with pace, strong reverb, mutes, no pads, docs/khmer.
- techno/18-khmer-dub — 122 BPM dub techno + 18 Khmer percussion channels, Fm9→Abmaj9→Dbmaj9→Gbmaj9, full dub set + Moog lead/arp, native `TIMELINE`, shared delay/reverb, docs/dub-techno.
- experimental/01-complex-bass — 160 BPM Buchla-style complex bass, 5 WT+FM pairs, 10 oscillators, 12 riffs, hardcore kick, dark wavetables, docs/experimental.
- psytrance/03-forest-spore — 150 BPM dark forest psytrance built from scratch (no reused samples/voices): A phrygian dominant, one root, rolling bass, dark 303, phrygian lead, synthesized forest textures (FM insect chirps, sine water drops, pink-noise canopy).
- Web panel: `// @mutes` row under scenes.
- Big beat research: `docs/bigbeat/` (EN playbook + techniques + examples + arrangement + Strudel + 06 practice with step grids/scales/riffs + 07 variants with 10 characters/N+1 rule + sources), Big Beat section in `docs/references.en.md`.
- Cross-genre practice atlas: 15 playable Strudel style cards, ten hard rules, depth matrix; thin genre READMEs link to it.
- Five thin genres upgraded to full practice docs (grids/notes/sources); `docs/new-tricks.en.md` lists 11 unused Strudel features with verified syntax.
- First big beat track `tracks/bigbeat/01-acid-breaks.js` (H-013 confirmed): 125 BPM, C minor, 72 bars, 8 sections + STOP, 16 lanes, 28 sliders, audit gates green. Next big beat = next unused character from `07-variants.en.md` (new file, never a rewrite).
- Audit tooling and web panel.

## Next
- Keep dnb/02 untouched.
- If a new dnb track is requested: new file under `tracks/dnb/`, new samples and instruments, same audit gates.
- If a second IDM track is requested: new file under `tracks/idm/`, new character (not a rewrite of 01).
- If a third Khmer track is requested: new file under `tracks/khmer/`, new character (mahori / arak / boxing), not a rewrite of 01/02.
- Tune idm/01 by ear: grain cloud chop/window, growl cutoff, acid glide, pads.
- Tune khmer/01 by ear: roneat decay, sralai cut/q, sampho cuts, chhing decay, gong decay.
- Tune khmer/02 by ear: sample mix and mute combinations; consider local Khmer recordings.
- Tune khmer/03 by ear: skor/sam pitch and decay, chhing darkness, gong decay; keep it sparse and low.
- Tune khmer/04 by ear: 12 scene rhythms, acid cut/res/env/pace, verb/verbSize.
- Tune techno/18 by ear: 18 percussion channel gains/cuts/clips, percEcho/percVerb, stab/organ/skank/horns.
- Tune experimental/01 by ear: WT warp/pos, FM index/ratio, shape, duck, modes.

## Horizon
- Native DAW plugin (AUv2 / VST3 / CLAP via JUCE) — backlog I-009: generative
  composer as a first-class automatable instrument, fix long-run CPU degradation.
- Halftime / autonomic character as a separate track.
- A second IDM character (8-bit/micro-edit or dark ambient glitch).
- A second Khmer character (mahori / arak / boxing standalone).
- A documented sample-pack inventory for offline checks.
- Panel: floating windows (drag + resize for phrase/section popups) — backlog I-001.
- Arrange-first arrangement backend — backlog I-005 + `notes/2026-12-11_arrange-vs-timeline.md`; likely migration for new structural work.
