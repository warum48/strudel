# Plan: Ewe Drummer complex instrument

**Goal.** A new panel-native drummer in the Ewe (Ghana) idiom, same functional
base as Bali/Khmer/Korean, with humanization and a lively sound.

**Research.** Ewe ensemble roles (gankogui timeline, axatse rattle, kagan
off-beat, kidi backbeat, sogo answer, atsimevu master drum), the standard
12-pulse bell 2+2+1+2+2+2+1, the 16-pulse Gahu and Kpanlogo timelines, the
axatse down/up strokes and the master-drum call.

**Stages (all done).**
- ✅ `web/ewe-drummer.js` - 33 params, 6 voices, pure `planGongan`: one cycle =
  one bell phrase, exact 12/16-pulse placement on the 32-step grid, four styles
  (Agbekor, Agbadza, Gahu, Kpanlogo), atsimevu call every fourth gongan,
  cadence, accent hierarchy and humanization (`human`/`drift` 0-2).
- ✅ `web/ewe-drummer-viz.js` + `.ewe-viz` CSS with the pulse ruler.
- ✅ Panel wiring (Polyrhythm Brain / Gankogui / Axatse / drums groups, MIXER
  `ewe.drums`, ADD COMPLEX INSTRUMENT).
- ✅ `tools/panel-helpers.mjs`; `tools/ewe-drummer.test.mjs` (9 tests).
- ✅ Help page + PUBLIC_NAV + `npm run build:help`.
- ✅ Demo track `tracks/ewe/01-agbekor.js` (108 BPM, `setcpm(BPM / 6)`).

**Gates.** verify ✓, arc ✓, gains ✓, doubles ✓, levels ✓, cpu ✓, render peak
−7.4 dBFS / 0 clips, tests 9/9, headless probe: evalError null, 33 TONE knobs,
MIXER row, `ewe.drums` label, menu insert + duplicate guard, no console errors.

**Result.** Ewe Drummer appears in ADD COMPLEX INSTRUMENT → Ewe Drummer and
plays a full synthesized bell-phrase ensemble with humanized strokes.
