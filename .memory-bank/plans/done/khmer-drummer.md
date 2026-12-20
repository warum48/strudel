# Plan: Khmer Drummer complex instrument

**Goal.** A new panel-native drummer in the Cambodian pinpeat idiom, built on
the same functional base as the other drummers, with real humanization
(level / pitch / decay / timbre variation + late-only timing drift) and a
livelier sound than the existing hand-built Khmer tracks.

**Research.** Pinpeat roles (sampho leader, skor thom hao/chhlary, chhing
clock, kong vong skeleton, roneat heterophony), sampho strokes (ting / tip /
theung / tup), the muoy / pi / bey choan patterns, phloev, cadences, and the
seven nearly equal Khmer tones (~171 cents, Ellis).

**Stages (all done).**
- ✅ `web/khmer-drummer.js` — 51 params, 11 synthesized voices, pure
  `planGongan`: 32-step gongan, sampho choan patterns (pi/bey span two
  gongans), skor thom pair, chhing clock, kong vong circles, roneat ek / thung
  / dek heterophony, seven-tone fractional scale, accent hierarchy and
  humanization (`human` / `drift` 0–2, sub-slot late placement).
- ✅ `web/khmer-drummer-viz.js` + `.khmer-viz` CSS.
- ✅ Panel wiring (Pinpeat Brain / Chhing / Kong Vong / Roneat TONE groups,
  MIXER row `pinpeat.drums`, ADD COMPLEX INSTRUMENT entry).
- ✅ `tools/panel-helpers.mjs`; `tools/khmer-drummer.test.mjs` (10 tests).
- ✅ Help page + PUBLIC_NAV + `npm run build:help`.
- ✅ Demo track `tracks/khmer/05-pinpeat-drums.js`.

**Gates.** `verify` ✓, `arc` ✓, `gains` ✓, `doubles` ✓, `levels` ✓, `cpu` ✓,
`render` peak −4.6 dBFS / 0 clips, tests 10/10, headless probe: evalError null,
51 TONE knobs, MIXER row, `pinpeat.drums` label, menu insert + duplicate guard,
no console errors.

**Reuse from the old Khmer tracks.** Kept: the split skor thom pair, the
sampho high/low/ghost idea (now stroke-based), mode-driven density, chhing
closed/open, krap as a rare accent. Dropped: static `x ~ ~ ~` struct grids and
12-TET rounding. Ported later: the boxing fill roll on the last beat of every
fourth gongan and krap gated to Boxing/Percussion.

**Follow-up: pace + tempo notes (done).** `pace` Half / Normal / Double for the
sampho line and the chhing clock (Double = second stroke on the half-step).
Recommended BPM per mode lives in the help page and the demo header.

**Result.** Khmer Drummer appears in ADD COMPLEX INSTRUMENT → Khmer Drummer and
plays a full synthesized pinpeat gongan with humanized, non-repeating strokes.
