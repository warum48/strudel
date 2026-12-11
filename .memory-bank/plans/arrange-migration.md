# Arrange migration — plan

Status: active · branch `arrange-migration` · created 2026-12-11
Source branch merged: `feature/tension-arc` → `main` (e7adc8b).

## Goal

Make native `arrange` the arrangement for new/migrated tracks, without
breaking existing `TIMELINE` tracks. A migrated track must sound the same
(notes, timbres, static mix) and keep usable knobs/automation.

Mechanical recipe: `docs/ARRANGE-MIGRATION.en.md` (covers legacy `at/len` and
current `bars` timelines).

## Decisions (2026-12-11)

1. **`arrange` is the structure.** No full `TIMELINE` in migrated tracks.
   Keep only a small section metadata map if the panel needs names/bars for
   `AUTOMATION` anchors; no `values` table and no `tlCurve`/`tlOr` gating.
2. **Section levels become automation or baked gains.** Static section levels
   are baked into the scene values. Acid volume is baked again (`v.acid`); the
   former acid lane duplicated it and is gone. Cut/siren lanes stay automation.
   A single `FORM` owns bars/names/values; `SECTION_START` and `TL_TOTAL` are
   derived from it, so moving a section moves its automation too.
3. **Lane on/off.** An `AUTOMATION` entry may carry `off: true`; `autoCurve` /
   `autoAt` return a neutral multiplier `1` for it. The panel lane header gets
   an on/off toggle that writes `off` into the `AUTOMATION` literal and
   re-evaluates, exactly like point edits. Off is persistent and
   backend-agnostic.
4. **Live section knobs are dropped** for migrated tracks (user confirmed they
   never changed them live). Empty/absent section values are not a regression.
5. **HOLD/seek/imported section editor** for `arrange` is deferred until the
   panel supports parsing boundaries + seek; existing `TIMELINE` tracks keep it.

## Progress

- ✅ AUTOMATION lane metadata: `off`, `step`; panel writes them, draws a dashed
  step lane, live value uses step-hold; toggles don't move points so section
  bands stay aligned.
- ✅ Track helpers in `bigbeat/04-acid-breaks-v5.js` and
  `dubstep/dubstep_140-v2.js` honor off → 1 and step → hold-until-next-point.
- ✅ Pilot files created (next versions); originals untouched.
- ✅ `bigbeat/04-acid-breaks-v5.js` structurally migrated: one `FORM` source
  (`name`, `bars`, `values`), `SECTION_START`/`TL_TOTAL` derived, one
  `$: arrange(...FORM.map(...))`; no TIMELINE/tlCurve/tlOr/gateOf. Automation
  points are section-relative and resolve from FORM; `scene` shifts the curve
  with `.early(start)`. Acid volume is baked (`v.acid`), so no duplicate lane.
  `verify`/`arc` 0; panel FORM parser shows 15 sections, 7 automation lanes.
  Scenes use `SCENE_DEFAULTS`, so only sounding instruments are listed.
  579 lines vs 614 in v4. Simulated GROOVE 8→16: BREAK cutoff still starts at
  0.55 and opens to 1.2 at the new start.
- ⬜ A/B listen of bigbeat v5 vs v4 (phase/effect tails).
- ⬜ Structural rewrite of `dubstep_140-v2.js` (harder: nested `sec` content).
6. **Migration is incremental.** Existing tracks stay on `TIMELINE` until
   deliberately migrated; no mass rewrite.
7. **Soft deprecation.** `TIMELINE` stays fully supported for existing tracks
   (playback, section editor, HOLD, Tensions), but gets no new features and is
   marked legacy in docs. Hard removal only after all production tracks are
   migrated and a compatibility window has passed.

## Automation semantics

- Existing model is a multiplier: `param.mul(autoAt(path))`.
- `off: true` → `autoAt` = 1, so the knob remains the base and the lane does
  not shape the sound. Turning a lane off must not mute the parameter.
- For discrete section levels (acid 0.2→0.9), add a step interpolation mode
  (e.g. `step: true`) or emit points at section boundaries. Linear ramps are
  acceptable only if the track wants a sweep, not a step.
- `AUTOMATION` lanes are per control (`keys.acid.vol`, `keys.acid.cut`, …);
  one lane per path, as today.

## Pilots

1. `tracks/bigbeat/04-acid-breaks-v4.js`
   - Replace `TIMELINE` values with `arrange` sections; bake static levels.
   - `keys.acid.vol` becomes an automation lane (section steps), keep
     `keys.acid.cut`.
   - Remove `tlCurve`/`tlOr`/`gateOf`/`sectionValue` plumbing.
2. `tracks/dubstep/dubstep_140.js`
   - Same conversion; keep the wobble/growl/riddim patterns intact.
   - Bass orbit/ducking, switches and scenes stay.

## Acceptance

- `verify` and `arc` exit 0; `cpu`/`gains`/`levels` checked.
- A/B against the current track: same notes, timbres and static mix; document
  any intentional differences (phase at section boundaries, effect tails).
- Lane off: toggling `keys.acid.vol` off leaves the knob value in control.
- No `TIMELINE`/`tlCurve`/`tlOr` left in migrated tracks (except a tiny
  metadata map if needed for automation anchors).

## Risks

- Phrase phase: `TIMELINE` runs phrases globally; `arrange` re-instantiates
  them per section. Sections whose length is not a multiple of a phrase can
  shift phase. Check and rebake.
- Effect tails/sidechain across section boundaries may differ.
- `AUTOMATION` relative anchors need a section map or absolute bars.
- Panel features (HOLD/seek/section inspector) do not carry over until built.
