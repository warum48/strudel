# Track Harmony — track-level harmony for the Harmony Bus

Goal: let any track carry its own computed harmony (`const HARMONY = {...}` at
the bottom of the file, a normal JS object) so complex instruments added on
top of the track follow its key and chords instead of fighting it.

## Contract

- `const HARMONY = { version, hash, key: { root, mode }, bars, segments: [{ bar, bars, root, quality, pcs, scalePcs, conf }] }`
  is appended to the track; stock strudel.cc ignores it.
- `hash` is FNV-1a over the source without comments and without the HARMONY
  block, so note edits mark the annotation stale while prose edits do not.
- `publishTrackHarmony` publishes `Harmony.state` before the track runs (panel
  `beforeEval`, Node `harness.execute`, `arc.mjs`).
- Precedence: track harmony is the default leader; `Auto` helpers follow it;
  explicit `Lead` overrides; `Free` ignores the bus.
- Aether Pads default role becomes `Auto` (follow a leader, otherwise lead).
- Follow depth table `FOLLOW_DEPTH` in `web/harmony-bus.js`:
  Aether/Jazz Pad/Bass/Solo `chord`, Jazz Drummer `feel`, Riff/Gabber/Dubstep
  `root`, Windchimes/Rings/Marbles/Benjolin/Morph Table `key`, drums free.
- Lone Jazz Bass/Solo with `link: Follow Pad` fall back to the active Harmony
  leader when there is no Jazz Pad.
- `tools/harmony-scan.mjs`: headless analyzer, `--write`, `--check`, `--json`;
  `npm run harmony`.
- TONE shows a `TRACK · key · bar · chord · bars` line with `led by` / `stale`.
- Scan only `_selected` now; `docs/HARMONY-SCAN.en.md` is the instruction for
  another AI to scan the remaining intro-listed active tracks.

## Steps

- [x] `web/harmony-bus.js`: track parser/writer, hash/stale, publisher, follow depth.
- [x] `web/key-detect.js`: export `analyzeHistogram` / `bestModeForRoot`.
- [x] `web/complex-pads.js`: Aether default Auto, chord-follow voicing.
- [x] Generic composers + `jazz-shared.js`: follow depth / lone Bass-Solo fallback.
- [x] Panel/harness/arc wiring + TONE track harmony status + Aether roleDefault.
- [x] `tools/harmony-scan.mjs` analyzer + `npm run harmony`; tests in
      `tools/harmony-bus.test.mjs` / `tools/harmony-scan.test.mjs`.
- [x] Scan and write `HARMONY` into the six `tracks/_selected/0*.js` tracks.
- [x] Docs: `docs/HARMONY.en.md`, `docs/HARMONY-SCAN.en.md`, help guide,
      Aether page, `docs/PANEL.md`; rebuild help.
