# Arrange vs TIMELINE (2026-12-11)

Conclusion: we will very likely migrate structural work to native `arrange`.
`TIMELINE` is a value/gate layer, not an arrangement.

Main downside of the current TIMELINE model:
- It does not arrange: patterns keep running globally; sections only gate
  values/gains.
- Two sources of truth: `TIMELINE` bars/names/values vs the code's actual
  patterns and gates can drift.
- Phrase phase is global: HOLD/seek freeze section values, not the phrase's
  phase inside a section.
- All lanes are evaluated; disabled layers are filtered, not skipped.
- The panel can show a section that the sound does not actually match.

Native `arrange` wins on structure/phase/CPU, stock Strudel compatibility and
less glue. Its cost is panel integration: read-only import, no section
inspector/live values/HOLD, and `AUTOMATION` section anchors plus
Tensions/BAKE need a section map.

If we migrate, the target is `arrange` as the single structure plus a small
derived section metadata/values map (names, bars, values) for live panel
controls, and panel seek/HOLD support. Do not keep two full arrangements.

Phrase editor is backend-independent; only playhead/auto-follow depends on how
the phrase is instantiated. Finish durations/short notes/micro-grid and select
search now; defer playhead or use an isolated audition.

Migration sound caveats (2026-12-11):
- Note/timbre content and the static mix can stay identical if section values
  are baked into the arrange section patterns; live per-section knobs are lost
  unless a values layer remains.
- Phase: TIMELINE keeps phrases running globally; arrange re-instantiates them
  per section. If a section length differs from the phrase length, phase can
  shift. Check sections whose length is not a multiple of the phrase.
- `AUTOMATION`: absolute points survive; section-relative anchors need a
  name→start map. Effect tails and sidechains across section boundaries may
  differ if patterns restart.
- Existing tracks can stay on TIMELINE; migrate incrementally and A/B each one.

