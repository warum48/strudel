# panel:fx native FX rack

Status: prototype (2026-12-24).

## Goal
A UI-driven, code-first FX rack: adding a native Strudel effect from TONE writes
real code into a generated `panel:fx` region, so it survives re-eval, sharing
and stock strudel.cc, and the chain order is editable.

## What exists
- Region markers `// panel:fx:start` / `:end` with
  `const panelFx = { 'group.inst': [{ effect, ...params }] }` and
  `const panelFxApply = (id) => (pat) => ...`.
- `NATIVE_FX` catalog: phaser, delay, reverb, tremolo, pan, formant (vowel
  0..14; the region emits `PANEL_FX_VOWELS` + `panelFxVowel()` inline, since
  stock strudel.cc has no helper and `.vowel()` only takes a string name).
- `parsePanelFx` / `panelFxRegion` / `writePanelFx` / `commitPanelFx` in
  `web/panel.js`; parsed in `buildKnobs`.
- TONE instrument card gets an `FX` block: `+ Phaser`, per-param ranges,
  remove with the shared confirm modal. Adding the first FX also appends
  `.apply(panelFxApply('group.inst'))` to the lane; removing the last removes it.
- `compileRig(model, { source })` carries generated `panel:mod` / `panel:fx` /
  `panel:anim` regions over verbatim and re-emits `.apply(panelFxApply(...))`
  for FX ids, so FORM edits (add oscillator, patterns, sections) no longer wipe
  the FX rack. `rig-ui.js` passes the current document as `source`.
- Generated region verified with `npm run verify` and `npm run arc` on a check
  track (`instruments: phaser` chain evaluates and plays).

## Open
- Browser probe: buttons, knob -> region rewrite, re-eval, removal.
- More native one-liners (chorus, tremolo, delay, room) - just catalog entries.
- Per-target ordering UI for FX entries (the region array order is the chain).
- KFX backend is blocked as an *effect*: `.worklet()` is a voice source
  (`sFreq`/`sGate`/`pat[i]` inputs, one node per event), it does not receive the
  lane's audio. Porting Envelope Filter / Filter Bank / Phase 12 to Kabel would
  make them voice engines, not inserts - or needs an extended worklet ABI with
  an audio input.
