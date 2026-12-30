# FM6 built-in refactor — remaining work handoff (closed 2026-12-30)

Status: **done** (P0–P5). The full agreed spec is in
`.memory-bank/plans/fm6-full-controls-and-brains.md`.

The work is uncommitted on branch `refactor/unified-voices` (last commit
`705ed24`), awaiting ear check / commit. No push or deploy was done.

## What is in place

- **P0 grouped params**: `web/param-groups.js` + `tools/param-groups.test.mjs`;
  `web/panel.js` renders collapsible groups (`appendParamRows` / `buildKnobs` /
  `renderTone`); `web/index.html` CSS.
- **P1 patch layer**: `web/fm6-patch.js` — full 154 engine params, macros
  (`atk/dec/rel/sus` at 1 = neutral), `enginePatchKey`, `patchReleaseSeconds`,
  10 stock presets (`FM6_PRESET_NAMES`). `Strings` preset volume 2.2 → 1.7
  (a 4-note Jazz Pad chord at 2.2 clipped at default `vol 0.75`; 1.7 renders
  -1.2 dBFS peak, 0 clipped samples).
- **P1 params**: `web/fm6-params.js` — flat 208-key manifest with `group`,
  `parent`, `order` (Global / Fine Tune → Global + Operator 1..6 / Macros /
  Brain → Arp, Riff, Jazz, Listen / FX); `cut` min is 50.
- **P2 brains**: `web/fm6-brains.js` — pure planners `arp` (default), `riff`
  adapter over `techno-riff.js`, `jazzPad` / `jazzSolo` adapters over
  `jazz-core.js`, `listen`, `off`.
- **P2 preset library**: `web/fm6-presets.js` (localStorage
  `strudex.fm6.presets.v1`, JSON serialize/parse/merge, snapshot from values);
  `tools/fm6-presets.test.mjs`.
- **P3 Brain bus**: `web/brain-bus.js` over `web/cv-bus.js`; Aether Pads
  (`web/complex-pads.js`) publishes pad events; FM6 `listen` re-voices them
  with `listen_owner` / `listen_oct`; `tools/brain-bus.test.mjs`.
- **Built-in FM6 voice/helper**: `web/fm6.js` + tracked `web/fm6.wasm`.
  Pool of up to 24 pooled per-note AudioWorklet nodes (64 offline),
  `s('fm6wasm')`, brain dispatch, Harmony/Jazz publishing, FX chain,
  `fm6Synth.params/defaults`. Registered in `web/panel.js`
  (`HELPER_INSTRUMENTS.fm6Synth`, `COMPLEX_INSTRUMENTS.fm6synth`,
  `fm6Block(preset)`, `evalScope`), `web/harmony-bus.js` (`HELPER_NAMES`,
  `FOLLOW_DEPTH`), and `tools/panel-helpers.mjs`.
- **P4 panel UI**: preset select comes from `HELPER_INSTRUMENTS.fm6Synth.presets`
  (stock + library); `fm6PresetCard` in `web/panel.js` offers Save / Delete /
  Export JSON / Copy JSON / Import file / Import clipboard; ADD COMPLEX
  INSTRUMENT shows FM6 preset dropdown and prefills the flat block via
  `fm6Block(presetName)`.
- **P5 docs**: `docs/help/pages/instruments/fm6-synth.md` →
  `web/help/fm6-synth.html` (registered in `tools/build-help.mjs`,
  `web/help-nav.js`), `docs/COMPLEX-INSTRUMENTS.en.md`,
  `docs/EXTERNAL-INSTRUMENTS.en.md`, `docs/help/pages/guides/external-instruments.md`,
  `docs/PANEL.md`, `llms.txt`, `llms-full.txt`. Help page has a "Levels and
  CPU" section.

## Resolved issues

### 1. Offline render produced sound only at the end — fixed

Cause: offline `acquire()` / `releaseNow()` detached shared worklet nodes from
already-scheduled per-note gains; `OfflineAudioContext` pre-schedules the whole
range, so a disconnect retroactively erased notes not yet rendered.
Fix: in offline mode nothing is detached (`idle.gain?.disconnect()`,
`idle.node.disconnect()`, `node.disconnect(gain)`, `gain.disconnect()` are all
skipped) and the pool is widened to `OFFLINE_MAX_VOICES = 64`.
Verified: `npm run render -- /tmp/fm6-probe.js 0 4 /tmp/fm6.wav` gives a full
7.38 s WAV, peak -7.1 dBFS, rms -18.0 dBFS, 0 clipped samples, audio active
throughout.

### 2. Levels / loudness — resolved

- Chordal/overlapping notes are normalised by local voice load:
  `gain = vol * 0.9 * v / sqrt(polyOf(e))`; single notes unchanged.
- All 10 presets with the Arp brain render clip=0.
- All 10 presets with the Jazz Pad brain render clip=0, peak ≤ -1 dBFS after
  trimming `Strings` volume to 1.7 (measured: E.Piano -3.7, Brass -4.7,
  Strings -1.2, Tubular Bell -4.5, Marimba -9.2, Organ -10.3, Clav -5.1,
  Glass Pad -3.3, Metal Hit -8.4, Solid Bass -9.7 dBFS peak; 4 cycles).
- `Glass Pad` / `Strings` with the default 16th-note Arp stay quiet (peak
  about -20…-35 dBFS) because their attack (0.8 s / 0.3 s) is longer than the
  note gate. This is the prototype's behaviour too; with Jazz Pad they reach
  -3.0 / -1.2 dBFS. Documented in the help page instead of boosting
  `PRESET_VOL`.
- Brain probe renders (4 cycles, default preset): arp peak -6.1 / rms -17.2,
  riff -5.0 / -15.5, jazzpad -4.1 / -16.8, jazzsolo -7.9 / -20.0, listen
  -7.7 / -22.6; all clip=0.

### 3. Click metric — resolved as a metric caveat

Raw max sample-to-sample jump / count of jumps > 0.05 is not a valid click
detector for bright FM patches: the E.Piano probe has dense, periodic
>0.05 jumps starting ~8.5 ms after note onset (after the 6 ms gain fade-in),
produced by the aliased high partials of the FM waveform itself, not by
discontinuities. Quiet/sustained patches (Glass Pad, Riff, Jazz Pad, Listen)
show 0 jumps > 0.05. Note boundaries are click-free thanks to the 6 ms fade.

### 4. CPU budget — documented

`tools/cpu.mjs` now counts `s('fm6wasm')` as one worklet per note:
`npm run cpu -- /tmp/fm6-probe.js` → 9 worklet/bar = 5/s. Typical brain loads
at 130 BPM: Arp 9, Riff 11, Jazz Pad 12, Jazz Solo 4 notes/bar; live pool 24
voices per lane, 64 offline. Documented in the help page.

### 5. Panel / UI verification — done

Headless probe `/tmp/ui-fm6-probe2.mjs`: 18/18 checks passed — 208 controls,
collapsible groups, preset select/card, Save / Delete / Export / Copy / Import
(localStorage roundtrip + invalid JSON error path), ADD COMPLEX menu and
prefill.

### 6. Harmony / Jazz / Brain bus — fixed and verified

- Per-lane Brain bus owner: `owner = String(o.owner || label)`, Listen reads
  with `excludeOwner: selfOwner || BRAIN_BUS_OWNER` — FM6-to-FM6 Listen works
  (lead 8 events, listen 8 events transposed +12).
- `scaleIndexFor` maps Harmony bus scale modes to Arp/Riff scale indices for
  `jazz_follow`.
- Slider-wrapped `brain` / `jazz_follow` no longer disable bus publishing:
  `initialBrain` / `leads` use `initialNum` instead of `clampInt`.
- Named jazz chords now publish `chord.pcs` (derived from `qualityOf` tones
  when `chord.pcs` is null).
- Verified with Node probes (`/tmp/probe-fm6-listen.mjs`,
  `/tmp/probe-fm6-harmony.mjs`, `/tmp/probe-fm6-jazzbus.mjs`,
  `/tmp/probe-fm6-fx.mjs`) and offline renders; `tools/fm6-helper.test.mjs`
  covers note counts, buses, chord normalisation, FX controls, Listen owner
  mapping and `jazz_follow`.

## Known caveats / not done

- **Batch render harness limit**: rendering more than ~5 tracks in one browser
  page hits Chrome's ~124 live `WebAssembly.Memory` cap; the failing tracks
  log `[fm6Synth] could not start FM6 worklet: fm6: processor error` and render
  silent. Render 1–2 tracks per page (the panel itself is one live context).
- Live-panel playback A/B (as opposed to Node/offline probes) of
  `jazz_follow`, `Jazz.*` and Listen modes was not repeated after the fixes.
- No commit, push or deploy.

## Verification commands (final)

```bash
npm run verify -- /tmp/fm6-slider-probe.js   # 9 hits/bar, 208 sliders
npm run arc    -- /tmp/fm6-slider-probe.js   # exit 0
npm run cpu    -- /tmp/fm6-probe.js          # 9 worklet/bar = 5/s
npm run render -- /tmp/fm6-probe.js 0 4 /tmp/fm6.wav
npm run test:helpers                         # 300/300 pass
node --test tools/fm6-*.test.mjs tools/brain-bus.test.mjs \
  tools/param-groups.test.mjs tools/external-instruments.test.mjs
```

## Files changed / added in working tree

New:
- `web/fm6.js`, `web/fm6-patch.js`, `web/fm6-params.js`, `web/fm6-brains.js`,
  `web/fm6-presets.js`, `web/fm6.wasm`, `web/brain-bus.js`,
  `web/param-groups.js`
- `docs/help/pages/instruments/fm6-synth.md`, generated
  `web/help/fm6-synth.html`
- `tools/fm6-patch.test.mjs`, `tools/fm6-brains.test.mjs`,
  `tools/fm6-presets.test.mjs`, `tools/fm6-helper.test.mjs`,
  `tools/brain-bus.test.mjs`, `tools/param-groups.test.mjs`
- `.memory-bank/plans/fm6-remaining-work.md` (this file)

Modified:
- `web/panel.js`, `web/index.html`, `web/harmony-bus.js`, `web/complex-pads.js`
- `tools/panel-helpers.mjs`, `tools/build-help.mjs`, `tools/cpu.mjs`,
  `tools/external-instruments.test.mjs`, `llms-full.txt`, `llms.txt`,
  `web/help-nav.js`, `web/help/external-instruments.html`, `package.json`
- `docs/COMPLEX-INSTRUMENTS.en.md`, `docs/EXTERNAL-INSTRUMENTS.en.md`,
  `docs/PANEL.md`, `docs/help/pages/guides/external-instruments.md`
- `AGENTS.md` (optimization docs pointer, from workspace config),
  `docs/OPTIMIZATION.en.md` (tracked/untracked from user's side — do not delete).

## Quick smoke track

```js
// fm6 smoke
setcpm(130 / 4)
$: fm6Synth({
  label: 'fm6.main',
  vol: slider(0.75, 0, 1.5, 0.01),
  brain: slider(1, 0, 5, 1),
  alg: slider(0, 0, 31, 1),
  cut: slider(9000, 50, 16000, 50),
  room: slider(0.25, 0, 1, 0.01),
  dly: slider(0.12, 0, 1, 0.01),
  dlytime: slider(0.375, 0.05, 1, 0.005),
  dlyfb: slider(0.35, 0, 0.9, 0.01),
})
```
