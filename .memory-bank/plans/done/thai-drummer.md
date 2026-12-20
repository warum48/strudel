# Plan: Thai Drummer complex instrument

**Goal.** A new panel-native drummer/ensemble in the Thai piphat idiom, same
functional base as the other drummers, with humanization.

**Research.** Piphat ensemble roles (taphon nathap, ching/chap timekeeping,
klong thad, khong wong yai basic melody, khong wong lek doubling, ranat ek in
octaves, ranat thum low), the chan levels (sam / song / diao), documented
nathap prop kai taphon syllables (tha, ting, cho, cha, pa, phroeng) and the
seven near-equal Thai tones.

**Stages (all done).**
- ✅ `web/thai-drummer.js` - 40 params, 8 voices, pure `planGongan`: one cycle =
  one compressed nathap, documented taphon nathap per chan, ching-chap,
  klong thad, khong wong circles, ranat ek/thum heterophony in 7-TET,
  accent hierarchy and humanization (`human`/`drift` 0-2).
- ✅ `web/thai-drummer-viz.js` + `.thai-viz` CSS with the pokok strip.
- ✅ Panel wiring (Natthap Brain / Ching / Khong Wong / Ranat groups, MIXER
  `thai.drums`, ADD COMPLEX INSTRUMENT).
- ✅ `tools/panel-helpers.mjs`; `tools/thai-drummer.test.mjs` (9 tests).
- ✅ Help page + PUBLIC_NAV + `npm run build:help`.
- ✅ Demo track `tracks/thai/01-piphat.js` (100 BPM, `setcpm(BPM / 8)`).

**Gates.** verify ✓, arc ✓, gains ✓, doubles ✓, levels ✓, cpu ✓, render peak
−8.9 dBFS / 0 clips, tests 9/9, headless probe: evalError null, 40 TONE knobs,
MIXER row, `thai.drums` label, menu insert + duplicate guard, no console errors
(the first probe run hung on the panel's play() promise and was re-run with a
per-step timeout).

**Result.** Thai Drummer appears in ADD COMPLEX INSTRUMENT → Thai Drummer and
plays a full synthesized piphat nathap with humanized strokes.
