# Progress

## 2026-11-14
- Added `tracks/techno/14-acid-jazz.js` (90 BPM, D-minor-ish acid jazz, TIA arp, additive partials pads).
- Added `tracks/techno/15-house-rave.js` (120 BPM, F major jazz house, clav/acid/hoover riffs, rave switch).
- Added `tracks/dnb/01-atmospheric-jungle.js` (174 BPM, D natural minor, Amen/Think, Bukem pads, Aphrodite jump-up mode).
- Added `tracks/dnb/02-dark-techstep.js` (172 BPM, D phrygian/diminished, Apache + breaks165, FM grinder, dist/glitch layers).
- Researched external production guides for liquid/atmospheric dnb, Amen chopping, techstep/dark dnb, Reese bass and IDM.
- Audited all tracks: verify, tension, modes, latch, gains, doubles, cpu, live — green.
- README index updated; dnb/02 must not be modified.

## 2026-11-14 — dnb/02 v2 + sample downloader
- Copied `dnb/02-dark-techstep.js` → `dnb/02-dark-techstep-v2.js`; v1 untouched.
- Grinder redesigned: long notes, long attack, `grind` 0 LONG / 1 DRIFT / 2 STUTTER, per-mode phrases.
- Added real `chop`/granular layer: `grain` 4/8/16 + UI sliders cut/hpf/crush/speed/rev/jitter/drop/room.
- Added `DOWNLOAD SAMPLES` button to the panel header; downloads only used keys from track maps + uzu, via `wa.loadBuffer`, with progress/status.
- Browser e2e: techno/15 → 27 loaded; dnb/02-v2 → 98 loaded; both `SAMPLES ✓`.
- Audits green: verify, tension, modes, latch, gains, doubles, cpu, live.

## 2026-11-14 — techno/16 minimal dub
- Added `tracks/techno/16-minimal-dub.js`: 120 BPM, Am9 (4 bars) → Bbmaj9 (4 bars), no functional cadence.
- One offbeat chord stab into delay 0.375 / feedback 0.55 / filtered repeats; pad WARM/AIR; hiss/air/wind.
- Enforced `docs/rules.md`: both bass cut max 80, kick lpf 260, no melody, no 303, no snare on 2/4, no sidechain/risers/drops.
- Modes DUB/STRIP/PRESSURE/CLICK; 13 tracks, 47 sliders.
- Audits green; sample button e2e: 45 files loaded.

## 2026-11-15 — techno/17 halfstep dub
- Added `tracks/techno/17-halfstep-dub.js`: 104 BPM, Burial-leaning halfstep/two-step, Dm9 (4 bars) → Bbmaj9 (4 bars).
- Rhythm: kick on 1 + pickup, snare on 3, shuffled 16th hats via `swingBy`; modes HALF/DRAG/STEP/STRIP.
- Bass: sub ≤80 + separate mid `growl` (slow LFO cutoff, light shape) — deliberate exception for the requested dubstep grit.
- Pad: `vowel("<a o>")` formant pad; GHOST pad on open fifths/ninths; sparse stab every 2 bars; sparse Moog, default 0.
- Audits: verify (16 tracks, 65 sliders), tension clean, modes 4/4, latch bar 8, gains silent, doubles no collisions, cpu 6/bar (3/s), live eval ok.

## 2026-11-15 — techno/15 arp pace
- Reverted the per-instrument duck experiment; `duck` stays global in 15 as before.
- Replaced the fixed ARP figure with `ARP_CHORDS` + `arp(run(melody.arp.pace))`: pace 8/16/32 sets arp notes per bar while following the current chord.
- Audits: verify 27 tracks / 101 hits / 90 sliders, tension clean, gains silent, live eval ok (slider sync ok).

## 2026-11-15 — techno/17 v2
- Copied `17-halfstep-dub.js` → `17-halfstep-dub-v2.js`; v1 untouched.
- Moog note is now a proper `moog.note` instrument (flat `moog` was skipped by the panel's 3-level tree): low d3/a2/bb2 velvet register, `vol` 0.2, octave −2…2, cut 1100, full controls (attack/decay/sustain/release, shape, LFO, echo, room, slide); arp has the same set + pace 2–16.
- Added `chords.pad.fb` macro scaling pad resonance/chorus/LFO depth: 1 = v1, 0 = dry pad.
- Audits: verify 28 tracks (17 tracks, 90 sliders), tension clean, gains silent, modes 4/4, latch bar 8, cpu 10/bar (4/s), doubles no collisions, live eval ok.
- Panel: static tab title `STRUDEL EXTENSION`; new Scenes/JSON bar. `// @scenes` drives Intro/Theme; Export downloads `{track,values,scenes}`, Import applies values and can replace scenes. v2 e2e: 90 knobs, Intro 19/19, Theme 22/22, Export 90, Import 2.

## 2026-11-15 — dub techno docs
- Extracted the dub-techno research and recipes from `docs/thoughts/dub_session.md` into `docs/dub-techno/`.
- Added `README.md` (playbook), `sources.md` (guides + listening canon), `strudel-recipes.md` (code: chords, sub ≤80, dub stab, pad, hats, modes, audits).
- Linked the folder from `docs/references.md` and the README tree.

## 2026-11-15 — techno/16 sub sustain
- Added `bass.sub.sustain` (0.85) and `release` (0.6), raised decay to 1.0, +25 % sub gain.
- Reason: 8th-note event length + short release made the sub feel dotted/disappearing between hits.
- Audits: verify 49 sliders, gains silent, live eval ok.

## 2026-11-15 — idm/01-splinter + docs/idm
- Added `tracks/idm/01-splinter.js`: 136 BPM glitch/granular IDM in the 17-v2 tree/panel style.
  C–Gb–Db–Bb axis; PAD A = tritone dyads, PAD B = fifths+9; `@dark` allows anchored tritones, no minor seconds.
  33 tracks, 193 sliders, 8 switches (`scene`/`mode`/`grainMode`/`grainSrc`/`bitMode`/`acidMode`/`voxMode`/`harmony`),
  6 momentary pads (`padRoll`/`padCut`/`padFreeze`/`padBurst`/`padAcid`/`padDrop`), `@scenes` intro/theme.
- Modes: 8 grids (`glitch`/`grain`/`acid`/`strip`/`skitter`/`shuffle`/`poly`/`fracture`); 4–7 use every drum layer.
- Mutation: `mutate` keeps random ghost snare/hat/glitch hits, `fill` adds a 32nd snare fill on the last beat.
- Granular: cloud (`chop` 32 + begin/end + density), scan (sine position), freeze (pad), edit (`slice` micro-montage).
  Source bank `padlong/space/wind/noise2`: `grainSrc=auto` changes it every 4 bars; pitch −24…+12 on all four layers.
- 8-bit: pulse lead + square `arp(run(8/16/32))` + noise blips, `crush` by `bitMode`.
- Acid: default `acidMode=2` (line + octave run), cut 1400/res 12/env 3.2/drive 1.1 so it cuts through;
  sparse and scream still available.
- Vox: `numbers` spoken digits 0–8, one word per bar, `voxMode` off/dry/chop/pitch.
- Bass: sub ≤80 + growl (two saws, LFO, shape) + FM rubber (triangle + FM).
- Docs: `docs/idm/` (README, techniques, arrangement, Strudel, sources; RU + EN) + README index/prose.
- Audits: verify 29 tracks / idm 33 tracks / 130 hits / 193 sliders, tension clean (140 deliberate tritones),
  modes 8/8 (4–7 all layers), latch bar 8, gains silent, doubles no collisions, cpu 28/bar (16/s), live eval ok.

## 2026-11-15 — revert 16 sub tweak; 17-v2 sub comments
- Reverted the 16-minimal-dub sub sustain/release/boost changes; back to 47 sliders, original 0.6/0.3 envelope.
- 17-halfstep-dub-v2: added comments that an inaudible sub should be raised (`bass.sub.vol`), because the growl starts on the same beat/note every second bar and masks it.
- Audits: 16 verify 47 sliders + gains silent; 17-v2 verify 90 sliders.

## 2026-11-16 — khmer/01-sathukar + docs/khmer
- Researched Khmer music: pinpeat line-ups and roles, roneat ek/thung/dek,
  kong vong/thom, sralai (quadruple reed, ensemble tunes to it), sampho
  (ting/tip/theung/tup, leads), skor thom (tight/loose pair), chhing
  (timekeeper, closed accent + open "ching"), krap; 7-tone near-equidistant
  scale (~171.4 cents; Ellis 1885, disputed by Garzoli 2015), 5- and 7-note
  scales, no absolute pitch; colotomy and heterophony; Sathukar as an opening
  piece; boxing music (sralai + sampho + chhing, rubato → fast metred).
- Added `tracks/khmer/01-sathukar.js`: 88 BPM, 27 tracks, 83 sliders,
  3 switches (`scene`/`mode`/`harmony`), 6 pads, 4 modes
  (sathukar/pinpeat/boxing/percussion), 2 `@scenes` (Intro/Theme).
  Scale: `c db eb f gb ab bb` (7 tones) + `c eb f g bb` (5-tone skeleton).
  Instruments: roneat ek (triangle + partials + penv), thung (sine, octave
  down), kong vong/thom (sine + FM), sralai (saw + unison + 24db + shape),
  skor thom low/high, sampho low/high/ghost, chhing closed/open, krap, fills.
  No samples; drone C–G / C–Gb latched every 8 bars; sub ≤80 only build/main.
- Fixed a Strudel 1.2.6 gotcha: `.add(slider)` on a note pattern warns
  "Can't do arithmetic on control pattern"; use `.add(note(slider))`.
- Docs: `docs/khmer/` (README, instruments, tuning/rhythm, Strudel, sources;
  RU + EN) + README index/prose + `docs/references.md` links.
- Audits: verify 27 tracks / 83 sliders / 49 hits/bar, tension clean
  (96 deliberate tritones), modes 4/4, latch bar 8, gains silent,
  doubles no collisions, cpu 4/bar (1/s), live eval ok (slider sync ok).

## 2026-11-16 — khmer/02-skors + samples + mutes
- Added `tracks/khmer/02-skors.js`: 96 BPM percussion/xylophones, 16 tracks,
  86 sliders, no sralai, no pads. Real samples: Dirt-Samples (`east` taiko,
  `hand`, `tabla`, `metal`) + VSCO 2 CE (CC0: xylo, marimba, gong, claves).
- New control rule: `scene` 0–4 changes rhythm only; all instruments are present
  in every scene. Added `// @mutes` row under scenes (ordinary 0/1 buttons for
  skor/sampho/chhing/krap/gong/xylo/thung), not momentary. No pad-only parts;
  `mode` = fill/ghost/swing, `harmony` = fifth/axis latched 8 bars.
- Web panel: `#mutes` container + `scanMuteNames`/`renderMutes`; CSS for mute
  buttons; `// @mutes` documented in README.
- Docs: `docs/khmer/05-samples.md` (RU+EN) — what real samples exist, what 02
  uses, why no Khmer bank, how to swap local recordings. Updated khmer README,
  03-strudel, references, project README.
- Audits: verify 31 tracks total / 02 16 tracks / 86 sliders / 106 hits/bar,
  tension clean (132 deliberate tritones), modes 4/4, latch bar 8, gains silent,
  doubles no collisions, cpu 0/bar, live eval ok.
- Panel e2e (headless Chromium, khmer/02): 7 mute buttons, 60 TONE rows
  (Drums 40 / Gongs 8 / Xylophones 12), 15 MIXER rows, 0 pads.

## 2026-11-16 — khmer/03-skors-ritual
- Added `tracks/khmer/03-skors-ritual.js`: 76 BPM percussion + low xylophone, 11 tracks,
  58 sliders, no high melodic lines/sralai. Skor high .33,
  sampho low .34 / high .28 / ghost .23, chhing .23 / open .21, krap .19,
  fills .18, kong thom .22; lower tuning (skor/sam −2), longer tails.
- Scenes 0–3 (procession/invocation/trance/lament) change rhythm only; all
  instruments present. `// @mutes` row (skor/sampho/chhing/krap/gong), no pads.
  `mode` = fill/ghost/swing; `harmony` = fifth/axis gong latched 8 bars.
- Docs: khmer README (RU+EN), project README, references, memory bank.
- Audits: verify 11 tracks / 58 sliders / 40 hits/bar, tension clean
  (35 deliberate tritones), modes 4/4 (fills 8/20/52/44), latch bar 8,
  gains silent, doubles no collisions, cpu 0/bar, live eval ok.

## 2026-11-16 — 03 low xylophone
- Added `xylo.low` to `khmer/03-skors-ritual.js`: real VSCO marimba samples,
  `octave` 0/1/2 = 0/−1/−2, volume 0.24, `muteLow`. New LOW 8-bar phrase;
  no high xylophone lines. Track now 11 tracks / 58 sliders / 40 hits/bar.
- Audits: tension clean (35 deliberate tritones), modes 4/4, latch bar 8,
  gains silent, doubles no collisions, cpu 0/bar, live eval ok.

## 2026-11-16 — khmer/04-confluence
- Added `tracks/khmer/04-confluence.js`: 108 BPM mix of 01–03, 16 tracks,
  79 sliders, 12 rhythm scenes. Percussion/gongs from 01–03, no melodic
  xylophones. `verb` up to 1.2, `verbSize` up to 16.
- 12 rhythms via 12-cell SKOR/SAM/CHHING arrays; high/open shifted, ghost/roll
  `ply`/`degrade`. Khmer layers are ostinato/rhythm only.
- Acid section: `acid` 0/1, acid bass (`fast(pace/16)`) and acid arp
  (`arp(run(pace))`), both `pace` 4…32. Tested with acid on: 16 worklets/bar (7/s).
- Audits: verify 16 tracks / 79 sliders / 137 hits/bar, tension clean
  (13 deliberate tritones), modes 4/4, latch bar 8, gains silent, doubles no
  collisions, cpu 0/bar without acid, live eval ok.

## 2026-11-15 — idm/01 theme preset from dump
- Replaced `@scenes.theme` in `tracks/idm/01-splinter.js` with the exported
  `dumps/idm-01-splinter-2026-11-15-20-13-18.json` `values` (193 keys).
- Theme now restores: `scene 2`, `mode 1` (grain), `grainSrc 2` (space),
  `bitMode 2` (coarse), `acidMode 1` (sparse), `voxMode 2` (chop), plus all
  instrument/mix/mutation values.
- Audits: verify 33 tracks / 193 sliders / 130 hits, live eval ok.

## 2026-11-16 — techno/18-khmer-dub
- Added `tracks/techno/18-khmer-dub.js`: 122 BPM dub techno + Khmer percussion.
  Fm9 → Gbmaj9 (bII), full dub set (kick/hat/rim/click/shaker, sub/dub,
  pad/stab/organ/skank/horns, hiss/air/field, delay/reverb) + 30 Khmer
  percussion channels (skor/sampho/chhing/krap/kong/wood) as one bus through
  a shared delay/reverb. 17 tracks, 158 sliders, 177 hits/bar.
- Tension fixes: moved Gb maj7 color, changed BASS db2→ab1, removed pad f
  from Gb to avoid m2 with skank; tension clean.
- Audits: verify 17 tracks / 158 sliders / 177 hits/bar, tension clean,
  modes 4/4, latch bar 8, gains silent, doubles no collisions,
  cpu 6/bar (3/s), live eval ok.
- 18 revision: shortened pad envelope (attack 1.2/2, release 3.5/5, lower
  volume/send), moved harmony to Fm9→Abmaj9→Dbmaj9→Gbmaj9 (4 chords, 9ths),
  darker stab, added Moog lead + arp in the spirit of 17 with new notes.
  Fixed minor seconds/tritones in the new voicings. Now 19 tracks / 187 sliders
  / 186 hits, cpu 15/bar (8/s), live ok.
- 18 cleanup + timeline: removed skorLow A/B, krap, all gongs, woodblock/shime;
  now 18 Khmer channels, 149 sliders, 142 hits. Added `percLevel` global and
  `@timeline` (5 sections / 64 bars) with panel editor: horizontal collapsible
  track, section blocks, inspector for name/at/length/targets, playhead, and
  playback via scheduler.now() applying values at section boundaries. Verified
  e2e: DUB section applies at bar 8 (kick 0.36); full verify 34 files.
- Fixed timeline section-boundary dropout: removed effect-bus and switch
  targets (verb/verbSize/percEcho/percVerb/mode/harmony) from @timeline; added
  light `applyTimelineValues` that updates only 11 instrument levels and never
  re-renders the whole 149-slider sidebar. Section changes no longer restart the
  UI or reset reverb/delay tails.
- Switched 18 to a native Strudel timeline: `const TIMELINE = JSON.parse('…')`
  + `tlCurve`/`arrange`; values are multipliers over hot sliders. Works in
  ordinary Strudel; panel edits the table and applies on Ctrl+Enter. Discovered
  strudel.cc transpiler rejects double-quoted JS strings in code; use JSON.parse
  with a single-quoted string. Panel parses/writes that literal; section gains
  verified (kick 0 at bar 0, 0.36 at bar 8).
- Panel: added APPLY/LOOP/STOP to the timeline header. LOOP wraps playhead
  modulo TL_TOTAL; LOOP off stops at the end. APPLY re-evaluates the track.
- Mixer: per-instrument M/S buttons on all 35 channels. Mute/solo send
  effective `cm-slider` values to the engine and do not rewrite track code.
- Native timeline remains source of truth; Ctrl+Enter/APPLY applies table edits.
- Timeline sections now reflow: length edit shifts `at` of all following;
  up/down reorder; `at` is read-only. Ruler click seeks (native scheduler
  cursor hack; visual + audio while playing, pending when stopped).
- Panel e2e: DUB length 16→20 shifted BREAK 24→28, DUB2 32→36, OUT 48→52;
  seek to bar 7 moved scheduler and playhead.
- Mixer G buttons: explicit `mute:` field on Khmer instruments maps each channel
  to muteSkor/muteSampho/muteChhing. G sits next to M/S, colored per group;
  toggling writes the group mute slider (native/hot). Top @mutes row hides when
  all group mutes are linked. E2E: 18 G buttons, 3 colors, skor G toggles all 4.
- Timeline is now a readable multiline `const TIMELINE = [{ at, len, name, values }]`
  object array (single-quoted strings). Panel parses it with a balanced-bracket
  extractor + Function, writes it back pretty-printed. Verified live eval and
  panel reflow; no more one-line JSON string.

## 2026-11-16 — experimental/01-complex-bass
- Added `tracks/experimental/01-complex-bass.js`: 92 BPM Buchla-style complex
  bass. 5 pairs = 10 oscillators: wt_dbass+sine, wt_distorted+saw,
  wt_ebass+square, wt_raw+triangle, wt_bitreduced+sine. 5 control LFOs +
  drone + dirt; 14 tracks, 148 sliders.
- FM/AM inside each pair (2-op), WT `wt`/`warp` scanned by LFO, FM voice
  ducks WT via `duckorbit`; `.shape` waveshaping; modes clean/grit/fold/scream.
- Dark wavetables only (no flute/birds/vgame); D1…G2 bass, @dark.
- Docs: `docs/experimental/` (README, Buchla, track, Strudel, sources; RU+EN);
  README/references/memory bank.
- Audits: verify 14 tracks / 148 sliders / 34 hits, tension clean (37 deliberate
  tritones), modes air 4/12/24/28, latch bar 8, gains silent, doubles no
  collisions, cpu 24/bar (9/s), live ok.
- Riff pass: replaced per-pair melodic phrases with 12 selectable 16-step
  acid riffs (acid/roll/dnb/prod/off/oct/stair/two/pedal/stab/skip/crawl).
  All 10 bass layers play the same `RIFF`; `riff` 0…11 switches the pattern,
  not timbre. Added shared ACCENT pattern, WT slide, BPM 160. Counts now
  154 sliders / 96 hits / 90 worklets per bar (60/s).
- Added hardcore `bd*4` kick on every beat + `sub` body layer; counts now
  16 tracks / 165 sliders / 104 hits, cpu 102/bar (68/s), live ok.
- Fixed mute/solo slider IDs: use `w.originalFrom` (the engine's slider id)
  instead of mapped `w.from`; applyMixerState is forced only on M/S changes,
  so play no longer sends all volumes / jumps to midpoint. E2E: 13 M buttons,
  13 unique ids, all values 0, no mid values after PLAY.
- Added hardcore hats (hh 16ths, oh offbeats) and `sidechain` saw ducking
  of all WT/FM basses from the 4-on-floor kick. Counts now 18 tracks /
  191 sliders / 116 hits, cpu 112/bar (75/s). Panel gates make mute remove
  events; default panel state is all volumes 0 + M on.
- Added per-bass octave switch `oct` 0…4 (0=as is, 1…4=+1…+4 octaves)
  to all 10 WT/FM basses; sliders now 201. Defaults 0; live/doubles/cpu pass.
- Modes now change kick and hats too: 0 quarter hats + 4-on-floor, 1 8th hats,
  2 broken 16ths, 3 hardcore 16ths + kick only on beat 4 of every 2nd bar.
  Default mode 0; verify 108 hits. Panel default zero/mute unchanged.
- Replaced the LFO-saw sidechain with a true one: `duckorbit(7)` on the kick,
  all 10 WT/FM basses moved to orbit 7, depth = `sidechain`, attack 0.02.
  Removed per-bass `duck` sliders (201 → 196).
- Added `pace` 4…32 to each of the 10 basses (`note(RIFF).fast(pace / 16)`;
  16 = 1×, 4 = 4× slower, 32 = 2× faster; independent per bass). Sliders now
  206. verify: 18 tracks / 106 hits / 206 sliders; cpu 112/bar (75/s), ~150/s
  at max pace; doubles/gains/tension/modes/latch/live unchanged.

## psytrance/03-forest-spore — dark forest psytrance from scratch
- Built `tracks/psytrance/03-forest-spore.js`: 150 BPM, A phrygian dominant,
  one root, 192 bars, 12 sections × 16, 18 lanes, 86 sliders, 4 groove modes.
- No samples/voices reused from other tracks; forest textures synthesized:
  `chirp` (FM sine blips + bandpass), `drop` (resonant sine pings + echo),
  `canopy` (pink noise slow band). Shared samples labelled `.label('group.inst')`.
- Gates: verify exit 0 (18 lanes/86 sliders), gains silent, cpu 16 worklets/bar
  (10/s), doubles no collisions, levels lead above pad at DROP.
- modes/latch N/A by design — same as 01/02 (one-root `play` transport, timeline
  drives `mode`, no `harmony`). docs/TRACKS.md + psytrance README case study 03 added.

## trip-hop/05-rhodes-changes — acid jazz on the crate-changes sound
- Built `tracks/trip-hop/05-rhodes-changes.js`: 90 BPM half-time, C minor,
  96 bars / 10 sections, 10 lanes, 22 sliders. Same sound as `04-crate-changes`
  (eddyflux crate drums + GM Rhodes + GM acoustic bass) with new harmony/line.
- Harmony: Cm9 | Amaj9 | Fm11 | Ebmaj9, two bars each. The Cm → Amaj move is a
  chromatic mediant, not a cadence — no dominant chords anywhere. Melody uses
  each chord's own mode (C minor hexatonic / A major pentatonic / F natural
  minor / Eb major) and lands on 3rds/7ths/9ths; motifs and rests, no scale runs.
- Head + two solo phrases on a Rhodes voice (triangle body + octave tines,
  tremolo). Native `AUTOMATION` on chords/soloB/hat cutoffs (autoCurve +
  autoAt = curve*song + loop + snapshot*hold).
- Gates: verify 0 (10 lanes/10 hits per bar), tension 0 (7 phrases clean vs
  `@roots c c a a f f eb eb`), gains silent, doubles none, cpu 0 worklets,
  live ok (22 sliders). modes/latch N/A (no mode/harmony switches).
- Levels: head 67% of the pad at HEAD A (not in the shadow), soloA/soloB 100%
  at their sections; BREAK keeps rim + hat + bass and drops kick/snare/ride.
- docs/TRACKS.md trip-hop table updated (also backfilled 04-crate-changes and
  04-crate-changes-v2, which were missing from the catalog).
- 2026-12-11: phrase editor v2 plan recorded in `plans/phrase-editor.md`.
  P0.1 shipped: one outer `[...]` per bar is accepted and preserved on Apply;
  pure parse helpers extracted to `web/phrase-parse.js` + `npm run test:phrase`
  (5 tests). Supported phrases 94 → 266, editable tracks 13 → 51, all three
  16-bar ACID phrases now editable. Next: P0.2 per-bar step preservation.
- 2026-12-11: P0.2 shipped. Grid mode is `auto` by default (each bar keeps its
  own length); steps 4/8/12/16 are an explicit re-grid and only Apply writes it.
  SOLO_A opens as 16/16/16/16/16/16/16/15; editing bar 8 keeps 15 steps. Tests
  extended to 6/6 (`barStepsFor`, `resampleForGrid`). P3 now explicitly records
  note lengths, short notes (<1 step) and micro-grid offsets as deferred after
  P0–P2.
- 2026-12-11: P1.1 + P1.2 shipped. One delegated `#phBody` click listener;
  toggling updates only the bar+step column and never rebuilds the table
  (500 clicks = 47 ms). Grid renders 4 bars per page with `‹ / ›` and a
  `1–4 / 16` label; 16-bar ACID opens in ~47 ms / 2 304 cells (was 133 ms /
  9 216), page edits use global bar numbers, Apply resets to page 1. Docs
  updated. Next: P2 (playhead, drag paint, undo, drafts).
- 2026-12-11: P2.1 shipped. Drag-paint (draw from empty, erase from filled),
  click-to-select bar, clear/copy/paste/dup bar, in-memory undo/redo (buttons
  + Ctrl/Cmd+Z, Shift for redo). Verified in the browser: drag across 3 cells,
  undo/redo, clear+undo, keyboard undo. Next: dirty markers + localStorage
  drafts, then note preview/playhead.
- 2026-12-11: P2.2 shipped. Dirty dots per bar + `N changed` counter; drafts in
  `strudex:phraseDrafts` keyed by track+phrase, invalidated by phrase source;
  restore shows `draft restored`; closing with changes confirms and keeps the
  draft; Apply removes it. Verified toggle → draft → reload restore (ab4) →
  Apply clears draft/markers. Next: note preview/playhead.
- 2026-12-11: P2.3a shipped. `preview` checkbox (persisted) plays a short
  triangle reference tone on placement/drag via the studio AudioContext (or a
  lazy local one, throttled). Next: playhead/auto-follow.
- 2026-12-11: P2.4a shipped. `scanPhrases` records the first unsupported
  reason (`bar N: mini-notation accents` / `bar N: non-note token "x"`);
  the select option title and the popup message show it. Tests 6/6.
- 2026-12-11: P2.4b shipped. Phrase select has a `filter` input, options show
  `name · Nb`, tooltips show bar/step lengths + unsupported reason; current
  phrase is kept when it still matches. Grouping remains prefix-based.
- 2026-12-11: P3a shipped. Whole-step durations: `note@n` / `~@n` expand to
  per-step tokens (`-` sustain), holds render as continuous blocks, `len`
  (1–8) applies on placement, clicking a hold clears the whole note, Apply
  serializes back to `@n` and preserves `[ ]`. Parser tests 8/8; browser
  verified `a3@4` round-trip. P3b (sub-step/micro-grid) deferred.
- 2026-12-11: P3b moved to backlog I-004 (short notes + micro-grid). Phrase
  editor paused with P0–P2 except playhead/zoom and P3a done. Arrange migration (I-005) is the next candidate; migration caveats for sound/phase/mix recorded
  in `notes/2026-12-11_arrange-vs-timeline.md`.
- 2026-12-11: merged `feature/tension-arc` → `main` (e7adc8b), created
  `arrange-migration`, tracked `tracks/dubstep/dubstep_140.js`. Recorded
  `plans/arrange-migration.md` (I-005): pure arrange, per-control AUTOMATION
  lanes, lane `off` → 1, section levels baked/automated, live section knobs
  dropped, HOLD deferred. Pilots: bigbeat/04 + dubstep/140.
- 2026-12-11: AUTOMATION `off` + `step` implemented (panel scanner/writer,
  on/off and lin/step buttons, dashed step lane, step-aware live value; toggles
  don't move points, so section bands stay aligned). Pilot next versions
  `bigbeat/04-acid-breaks-v5.js` and `dubstep_140-v2.js` created; helpers honor
  off→1 and step→hold. Dubstep v2 bare mini strings wrapped in `m()` so
  `verify` passes. Structural arrange rewrite next.
- 2026-12-11: bigbeat v5 migrated to native arrange. 15 explicit
  `scene(values)` consts + one `$: arrange(...)`; removed TIMELINE/tlCurve/
  tlOr/gateOf; AUTOMATION is absolute; `keys.acid.vol` is a step lane and uses
  `v.acid > 0` as the section gate. verify/arc 0; panel parses 15 sections and
  8 automation lanes; 582 lines vs 614 in v4. Scenes now merge
  `SCENE_DEFAULTS` (gains 0, mode 1, soloPart 0), so only non-zero instruments
  are listed per section. Fixed automation phase inside nested `arrange`:
  `scene` shadows `autoAt` as `autoCurve(path).early(start)`, so section-local
  cycle 0 reads the global curve (BREAK break.cut starts at 0.55 and opens to
  1.2 across the section; GROOVE 0.1→1). Next: A/B listen, then dubstep v2.
- 2026-12-11: bigbeat v5 moved to a single `FORM` source: `{ name, bars,
  values }` drives `SECTION_START`, `TL_TOTAL`, scenes and `arrange`. AUTOMATION
  points are section-relative again and resolve from FORM; acid volume is baked
  (`v.acid`), so the duplicate acid lane is gone. Panel got a FORM parser
  (`parseArrangeTrack` reads FORM for `arrange(...FORM.map)`), so the timeline
  still shows 15 sections; 7 automation lanes. Simulated GROOVE 8→16 keeps the
  BREAK cutoff starting at 0.55 and opening to 1.2 at its new position.
- 2026-12-11: wrote `docs/ARRANGE-MIGRATION.en.md` — step-by-step recipe for
  both source shapes (`{at,len}` v1 and `{bars}` v2): FORM, derived starts,
  scene conversion, section-relative automation, `.early(start)`, baked vs
  lane, validation and known tradeoffs.



- 2026-12-18: Grids complex instrument shipped. `web/grids-data.js` ports the
  25-node drum map + 5 x 5 table from the GPL-3.0 MI Grids firmware;
  `web/grids.js` implements U8Mix bilinear interpolation, per-32-step chaos
  perturbation and density thresholds, and plays stock `bd`/`sd`/`hh`;
  `web/grids-viz.js` draws the 32-step x 3-part grid, map crosshair and
  level/threshold meters. Panel: `grids.brain` TONE group, `grids.drums` MIXER
  row, ADD COMPLEX INSTRUMENT entry, auto-open. Registered in
  `tools/panel-helpers.mjs`; 10 unit tests; help page + nav. Gates: verify/arc/
  gains/cpu on a check track, render peak -2.8 dBFS (worst case -2.2), headless
  CDP probe green (knobs, MIXER, viz, labelled haps, ADD + duplicate guard,
  knob drag, no console errors).
- 2026-12-18: Benjolin complex instrument shipped. `web/benjolin.js` is a
  pattern-rate rungler port: two square oscillators simulated with 8
  sub-samples per 16th, XOR shift register clocked by A, 8-bit DAC fed back
  into both rates, 8-bar phrases rebuilt deterministically from `seed` +
  phrase. Register bits drive saw lead, square pulse, sine sub and white-noise
  bursts, quantized to a scale. `web/benjolin-viz.js` draws oscillator A/B
  states, the 8-bit register, DAC curve and voice events. Panel: `benjolin.brain`
  / `benjolin.voice` TONE groups, `benjolin.machine` MIXER row, ADD COMPLEX
  INSTRUMENT entry, auto-open. Registered in `tools/panel-helpers.mjs`; 9 unit
  tests (31 helper tests total); help page + nav. Gates: verify/arc/gains/cpu
  on a check track, render peak -8.6 dBFS defaults / -2.0 dBFS max, headless
  CDP probe green.
- 2026-12-18: Rings complex instrument shipped. `web/rings.js` is a
  pattern-level resonator port: seeded scale walk with beat chord snapping,
  density gates and accent hashes, and a stack of sine partials whose ratios
  follow four models (Modal / Sympathetic / String / FM); structure stretches
  the partials, brightness tilts them, damping shortens decays, position sets
  the excitation spectrum, and a filtered white-noise click is the exciter.
  `web/rings-viz.js` draws the pluck strip, the partial spectrum over the bar
  with octave grid, and the decaying standing wave of the last pluck. Panel:
  `rings.brain` / `rings.exciter` TONE groups, `rings.pluck` MIXER row, ADD
  COMPLEX INSTRUMENT entry, auto-open. Registered in `tools/panel-helpers.mjs`;
  8 unit tests (39 helper tests total); help page + nav. Gates: verify/arc/
  gains/cpu on a check track, render peak -7.6 dBFS defaults / -2.2 dBFS max,
  headless CDP probe green.
- 2026-12-18: Marbles complex instrument shipped. `web/marbles.js` ports the
  random-sampler idea to the 16th grid: T gates (rate = clock division, bias =
  probability), X CV with power-skew bias and quantization, Y as a blend of X
  and a fresh random (`yRel`), and a deterministic deja vu that repeats values
  from a 32-entry history. State is rebuilt from `seed` + phrase every 8 bars.
  Voices: stock hh, resonant saw lead (filter opens with X) and sine bass.
  `web/marbles-viz.js` draws the T strip, X/Y curves with deja vu rings, the
  quantized degree row and repeat distances. Panel: `marbles.t` / `marbles.x` /
  `marbles.brain` TONE groups, `marbles.machine` MIXER row, ADD COMPLEX
  INSTRUMENT entry, auto-open. Registered in `tools/panel-helpers.mjs`; 10
  unit tests; help page + nav. Gates: verify/arc/gains/cpu on a check track,
  render peak -13.8 dBFS defaults / -4.5 dBFS max, headless CDP probe green.
- 2026-12-18: Warps + Beads shipped as WASM SFX in the shared Strudex engine.
  `src/warps.c` follows the MIT Warps cross-modulation algorithms (crossfade,
  wavefold, diode ring, digital ring, XOR, comparator, Hilbert frequency
  shifter) with an internal carrier oscillator and mid/side modulator source;
  `src/beads.c` is a 2 s granular delay (position, size, pitch, density,
  window, spread, feedback, freeze, even/scatter/reverse taps, in/out gain).
  Manifest entries warps (9 params) and beads (12), rebuilt wasm + generated
  worklet/loader/manifest, both added to `EFFECTS` in `web/wasm-sfx.js`. New
  wasmtime suites test_warps.py / test_beads.py added to run_all.sh; full suite
  ALL PASS. README and WASM-PLUGINS updated. Headless probe: UI.sfx chain shows
  "Warps + Beads", 16 controls, menu offers both, no console errors. Build
  deps installed user-level (ziglang, wasmtime).
- 2026-12-18: CV bus routing shipped. `web/cv-bus.js` is a named registry;
  `marblesCv` is a silent CV/gate source that publishes `<bus>.x/.y/.t`, and
  `rings` can subscribe with `cvBus` (or an explicit `cv` pattern) plus
  `cvPitch` / `cvMod` / `cvGate` router amounts layered over its own sequencer.
  The MOD automation popover got a **Bus** tab, so any TONE knob can follow a
  published bus live (rAF rate; bake disabled for bus). Buses are cleared in
  `beforeEval`, so no leakage between tracks. Registered `marblesCv` in the
  panel and Node helpers; docs updated. Gates: CV check track verify/arc 0/
  gains/cpu, render peak -6.3 dBFS; headless probe green including the MOD Bus
  subscription (A.t/A.x/A.y listed, knob value follows the live bus).
- 2026-12-18: CV bus follow-up. The full `marbles({ bus })` now publishes
  CV while keeping its default voices (the silent `marblesCv` stays for CV-only
  lanes), and Rings got `cvMode` (0 layer / 1 replace) so a CV source can fully
  take over its gates instead of just adding to them. Check track
  marbles-bus-check: verify/arc 0/gains/cpu, render peak -8.2 dBFS. Help pages
  and COMPLEX-INSTRUMENTS updated; probe re-run green.
- 2026-12-19: CV bus became UI-first. Marbles publishes the bus named
  `Marbles` by default (rename with `bus`, disable with `bus: ''`), and Rings
  exposes `cvIn` / `cvPitch` / `cvMod` / `cvGate` / `cvMode` as sliders in the
  `rings.router` TONE group, so a Marbles -> Rings patch needs no hand-written
  code: add both, turn `cvIn` on. Check track marbles-bus-check: verify/arc 0/
  gains/cpu, render peak -8.1 dBFS; probe green.
- 2026-12-19: CV visibility stopgap. When a Marbles bus and a Rings lane exist,
  buildKnobs auto-subscribes `rings.router.cvPitch` -> Marbles.x,
  `cvMod` -> Marbles.y and `cvGate` -> Marbles.t through the MOD popover
  (`modLive`), with bipolar X/Y remapped to 0..1. The A buttons light, the Bus
  tab shows the assignment, and turning one Off sticks until the track changes.
  Headless probe: 19 Rings knobs + 13 Marbles knobs, three A buttons lit
  automatically, popover on Marbles.x, knob follows the live bus, no console
  errors.
- 2026-12-19: IDM Drummer got a TONE visualization without touching its sound.
  `web/idm-drummer.js` was refactored to expose a pure `planBar()` (voice tables
  and `mk`/`pe` moved to module level; `slotPattern` now only wraps the plan in
  patterns). Exact parity was proven by dumping haps for 3 parameter variants x
  4 bars before/after: byte-identical JSON (114/275/42 events). New
  `web/idm-drummer-viz.js` draws the 32-step family rows (layer colour,
  velocity height, ratchets, micro slots), four layer rows and the current
  voice-id pills. Panel wiring + CSS + `idm` auto-open; 8 unit tests added
  (59 total); help page updated; headless probe green (100 knobs, MIXER row,
  canvas, labelled haps, ADD + duplicate guard, knob drag, no console errors).
- 2026-12-19: Glitch Master SFX got a TONE-style display. `web/glitch-viz.js`
  mirrors the 1/32-tick scheduling of the AssemblyScript DSP (burst lengths,
  probability factors, KW/SW kick/snare accent tables) with a deterministic
  display RNG, drawing six glitch lanes, kick/snare marks, a tempo playhead and
  header/footer. Mounted above the SFX controls via a WeakMap-owned instance in
  `web/wasm-sfx.js`; detached hosts are dropped by the viz loop. No audio-path
  change. 7 unit tests; help page updated; headless SFX probe shows the canvas
  and header with no console errors.
- 2026-12-19: UI swap + fluid widths. Switch/scene panel moved from the MIXER
  column to the bottom of TONE, and the SFX panel moved from TONE to the bottom
  of the MIXER (the master SFX button was already in the mixer globals).
  Hard pixel tracks were relaxed: `.sw` label column is a percentage, switch
  buttons use `flex: 1 1 72px; min-width: 0`, SFX rows use fractional columns,
  and the SFX/viz containers get `min-width: 0; max-width: 100%` so a canvas
  can never push its panel wider. The Glitch viz no longer writes inline pixel
  widths on the canvas. Headless layout probe on the BIA track (switches) and an
  SFX track (Warps + Beads + Glitch): correct parents, no horizontal overflow,
  no control outside its panel, at default and 980 px viewport widths.
- 2026-12-19: SFX panel is now height-resizable from its top edge. A sticky
  grip in `#sfxPanel` drags the panel height with pointer events; because the
  mixer column is a flex column and `#mixlist` is `flex: 1`, the list shrinks
  and grows in step. Height is clamped (64 px min, max leaves 80 px for the
  list, computed from the column minus the other children), persisted in
  `localStorage` (`strudex:sfxHeight`), re-clamped on window resize, and the
  panel content scrolls. Headless layout probe at 1440x900 and 980 px: grip
  exists, drag down shrinks the panel and grows the list, min/max clamps hold,
  height persists, no overflow and no console errors.
- 2026-12-19: Warps and Clouds SFX visualizers. `web/warps-viz.js` mirrors the
  Warps cross-modulation formulas (MIT DSP) in an animated scope, a transfer
  curve with the operating point and a phase wheel for the frequency shifter;
  `web/clouds-viz.js` draws the buffer ring (write head, read window, grain
  arcs), a grain-cloud strip (pan/length/pitch colour/texture) and a buffer
  position bar, and serves Monsoon too with its six mode names. Both mount
  through the shared SFX viz map and are parameter-driven (WASM internals are
  not exposed). 14 new tests (80 total); SFX probe confirms both canvases and
  headers; the layout probe at 1440x900 and 980 px still shows no overflow and
  no console errors.
- 2026-12-19: DnB Drummer got its missing help page and TONE visualizer.
  Re-ran the gates locally: test:dnb 13/13, test:helpers 93/93, verify/arc 0/
  gains/cpu on a check track, render peak -3.2 dBFS at defaults. The extreme
  case (vol 1.5 + fat 1 + gabber) reaches the 0 dBFS ceiling; the sound was left
  untouched and the trim is documented. New `web/dnb-drummer-viz.js` draws the
  five family rows over the 32nd grid (layer colour, velocity, ratchets, micro
  slots, break slice notch / reverse), four layer rows and the current voices,
  from the exported `planBar()`. Panel wiring + CSS + `dnb` auto-open; help page
  written and added to the public nav; headless probe green (54 knobs, MIXER
  row, canvas, labelled haps, ADD + duplicate guard, knob drag, no console
  errors).
- 2026-12-19: DnB Drummer v2 (groove-first rewrite, in place; v1 in git
  history). The main beat is now an explicit 16-step backbone per style
  (two-step / roller / amen / half-time / jungle) plus a separate gabber
  backbone - no per-step hash decides the groove. Density is a layer ladder
  (backbone -> 8th hats -> ghosts -> 16th hats/rolls -> perc/ride -> extra
  kicks -> break), voices were cut to 17 characterful ones and params from 54
  to 39. The sliced break layer, mutes with bar-boundary `muteMode`, fills and
  the `fat` macro stay. The 16-step viz and the help page were updated.
  Gates: test:dnb 14/14, test:helpers 114/114, verify/arc 0/gains/cpu, render
  -5.4 dBFS defaults, -3.0 gabber, -2.3 fat, -0.5 vol max (the full extreme
  still reaches the ceiling and is documented); headless probe green.
- 2026-12-20: Jungle Drummer integrated (incoming/jungle_drummer ->
  web/jungle-drummer.js). All DNB identifiers renamed to JUNGLE so it can live
  next to our DnB Drummer: JUNGLE_DRUMMER_PARAMS/PRESETS, makeJungleDrummer,
  jungleDrummer, label jungle.drums, preset jungle_two_step. It is a 64-slider
  4-bar pattern-library machine (kick/snare/ghost/hat/oh/ride/perc libraries,
  priority thinning, measured break engine, 8 presets, gabber kit). Panel:
  jungle.drums MIXER row, Groove Brain / Break Picker / Jungle Kit TONE groups,
  ADD COMPLEX INSTRUMENT entry, auto-open; Node helper registered. New
  32-step `web/jungle-drummer-viz.js` (KCK/SNR/HAT/BRK/PRC/CYM + phrase strip +
  voice ids) and a full help page + nav. 18 unit tests; test:helpers 135/135;
  verify/arc 0/gains/cpu; render -2.2 dBFS at defaults (headless wrapper for
  Chrome); headless probe green.
- 2026-12-20: Jungle Drummer defaults set to the tuned slider set (64 defs:
  dens 0.285, thinned lanes, movement break, snare_pat 6, etc.). The presets were
  designed over the old defaults, so `PRESET_BASE` (the original default set) and
  `presetValues(name)` were added: presets merge over that base and stay
  reproducible; the jungle tests use it (18/18). Check track re-rendered with the
  new defaults: verify/arc 0/gains, render peak -5.0 dBFS. Help updated.
- 2026-12-20: Header UI cleanup + timeline pause. The theme selector and the
  CODE export/import tools moved from the main header into the code panel bar;
  every visible header control is now one compact 22 px height; `#title` is
  always capped at 30 chars + ellipsis (CSS ellipsis still covers narrow
  widths); the timeline got a PAUSE button that freezes the Strudel scheduler
  clock (`scheduler.pause()`), with PLAY resuming it (`scheduler.start()`)
  instead of re-evaluating. `docs/PANEL.md` updated. Headless probe: both
  elements in the code bar, single 22 px header height, long title truncated,
  pause/resume verified, no console errors.
- 2026-12-20: LIVE / STATIC layout switch. A header sliding switch (persisted)
  toggles between the classic studio and a performance layout: LIVE turns
  #right into a fixed code overlay (CODE button, 66vw, left-edge resize
  persisted, close only via ×, theme + CODE tools inside), shows three equal
  TONE stacks (mix 398 + 3 x minmax(344, 1fr)), and hides Tensions /
  Automation behind two timeline checkboxes. Each stack has its own ADD
  COMPLEX INSTRUMENT button; stackOfGroup routes a helper's TONE group to the
  stack it was added from. STATIC is unchanged. `docs/PANEL.md` updated.
  Headless probe at 1440x900: mode flip, equal 344-width stacks, overlay
  open/drag/close, automation checkbox, instrument added from stack 2 lands in
  #tonelist2, return to static, no console errors.
- 2026-12-20: TONE instrument groups are now drag & drop. Dragging a group by
  its summary can move it between the three LIVE stacks or reorder it inside a
  stack (long-lived drop listeners per tonelist, insertion line, `stackOrder`
  per stack, `stackOfGroup` updated). Leaving LIVE keeps the live order and
  appends stacks 2/3 after stack 1; returning to LIVE restores the saved
  layout. Headless probe: a Windchimes group added to stack 2 was dragged into
  stack 1 with synthetic DragEvents and disappeared from stack 2; all LIVE /
  STATIC layout checks still pass, no console errors.
- 2026-12-20: Bali Drummer complex instrument. New `web/bali-drummer.js`
  (50 params, 11 synthesized voices, pure `planGongan`): colotomic gong cycle
  (gilak/bapang/pengawak/kebyar), paired kendang skeletons in the Balinese
  stroke language, kotekan nyog cag / ubit telu / ubit empat, reyong, jegogan,
  ceng-ceng, ombak detune and angsel. Panel wiring (TONE groups
  bali.brain/kendang/gongs/gangsa, MIXER row bali.drums, ADD COMPLEX
  INSTRUMENT entry), TONE visualizer `web/bali-drummer-viz.js`, help page,
  demo track `tracks/gamelan/01-gilak.js`. Gates: verify, arc, gains,
  doubles, levels, cpu, render (peak -5.7 dBFS, 0 clips), unit tests 10/10,
  headless probe (50 knobs, mixer row, bali.drums label, menu insert +
  duplicate guard, no console errors). `live` is N/A: the helper only exists
  in the local panel, not on stock strudel.cc.
- 2026-12-20: Bali Drummer humanization. New `human` and `drift` params
  (52 total). Kendang velocity now follows an explicit accent hierarchy
  (open dug/dag > beat pak/ka > muted tep/soft/tek) with metric weight and a
  lift towards the gong; every stroke gets deterministic per-hit variation in
  level, tuning, decay and timbre (FM index, partial balance, noise band), so
  repeats are no longer identical but accents keep their order. Timing uses
  late-only micro-drift placed in 8 sub-slots inside the step: `.late()`
  crossed step windows and double-scheduled haps, sub-slots do not (325 haps
  at every drift). Tests 12/12; verify, gains, panel probe (52 knobs) green.
- 2026-12-20: Bali Drummer humanization range widened to 0-2 for `human` and
  `drift` (user asked for the looser, "village ensemble" end): at 2 the
  metallophones are audibly out of tune and the drums lag the gongs. The
  sub-slot grid went from 8 to 16 per step (~8 ms at an 8-beat gongan) so the
  larger drift stays smooth instead of stepping. Accent order is unchanged at
  the maximum (test now runs at human 2 / drift 2). Tests 12/12, verify and
  gains green; final render re-run after the change.
- 2026-12-20: Khmer Drummer complex instrument. New `web/khmer-drummer.js`
  (51 params, 11 synthesized voices, pure `planGongan`): pinpeat ensemble with
  sampho muoy/pi/bey choan, skor thom hao/chhlary pair, chhing clock, kong vong
  circles, roneat ek/thung/dek heterophony, seven nearly equal Khmer tones as
  fractional semitones, accent hierarchy and the same humanization as Bali
  (`human`/`drift` 0-2, late-only sub-slot placement). Panel wiring (Pinpeat
  Brain / Chhing / Kong Vong / Roneat groups, MIXER `pinpeat.drums`, ADD
  COMPLEX INSTRUMENT), TONE viz `web/khmer-drummer-viz.js`, help page, demo
  track `tracks/khmer/05-pinpeat-drums.js`. Gates: verify, arc, gains, doubles,
  levels, cpu, render (peak -4.6 dBFS, 0 clips), tests 10/10, headless probe
  (51 knobs, mixer row, pinpeat.drums label, menu insert + duplicate guard, no
  console errors).
- 2026-12-20: `pace` (Half / Normal / Double) in Bali and Khmer Drummer. Double
  plays the drum pattern twice per gongan with the second stroke on the
  half-step (real double-time, not skipped notes); Half stretches it over two
  gongans. The clock scales too (chhing; kempli/kajar in Bali). Normal leaves
  the audio unchanged. Recommended BPM per mode documented in both help pages
  and both demo-track headers. Tests 24/24, verify/gains green, Khmer panel
  probe 52 knobs.
- 2026-12-20: Korean Drummer complex instrument (samulnori / pungmul). New
  `web/korean-drummer.js` (34 params, 6 voices, pure `planGongan`): one cycle
  = one jangdan, exact 12/8 sub-beats on the 32-step grid via fractional
  offsets, four jangdan (Samchae, Jajinmori, Gutgeori, Hwimori), kkwaenggwari
  leader, janggu skeleton + seoljanggu fills, buk, jing, sogo, accent
  hierarchy and humanization. Panel wiring (Jangdan Brain / Gongs / Janggu /
  Buk / Sogo, MIXER `korean.drums`, ADD COMPLEX INSTRUMENT), TONE viz
  `web/korean-drummer-viz.js`, help page, demo track
  `tracks/korean/01-jangdan.js`. Gates: verify, arc, gains, doubles, levels,
  cpu, render (peak -5.5 dBFS, 0 clips), tests 9/9, headless probe (34 knobs,
  mixer row, korean.drums label, menu insert + duplicate guard, no console
  errors). Existing electronic versions checked: Soniccouture Samulnori
  (Kontakt samples), QLAUDIO Josun Series, SNU GUGAK free library, Max4Live
  Jangdan sequencer, Hanabira browser synth - none is an open-source
  no-samples engine.
- 2026-12-20: Ewe Drummer complex instrument (Ghana). New `web/ewe-drummer.js`
  (33 params, 6 voices, pure `planGongan`): one cycle = one bell phrase,
  standard 12-pulse timeline (2+2+1+2+2+2+1) plus 16-pulse Gahu/Kpanlogo,
  gankogui fixed timeline, axatse down/up, kagan off-beat, kidi backbeat, sogo
  answer, atsimevu master call every fourth gongan, exact fractional placement
  on the 32-step grid, accent hierarchy and humanization. Panel wiring
  (Polyrhythm Brain / Gankogui / Axatse / drums, MIXER `ewe.drums`, ADD COMPLEX
  INSTRUMENT), TONE viz `web/ewe-drummer-viz.js`, help page, demo track
  `tracks/ewe/01-agbekor.js`. Gates: verify, arc, gains, doubles, levels, cpu,
  render (peak -7.4 dBFS, 0 clips), tests 9/9, headless probe (33 knobs, mixer
  row, ewe.drums label, menu insert + duplicate guard, no console errors).
- 2026-12-20: Thai Drummer complex instrument (piphat). New
  `web/thai-drummer.js` (40 params, 8 voices, pure `planGongan`): documented
  nathap prop kai taphon patterns for sam chan / song chan / chan diao,
  ching-chap, klong thad, khong wong yai/lek, ranat ek (octave keb) / thum
  heterophony, Thai seven near-equal tones as fractional semitones, accent
  hierarchy and humanization. Panel wiring (Natthap Brain / Ching / Khong Wong /
  Ranat, MIXER `thai.drums`, ADD COMPLEX INSTRUMENT), TONE viz
  `web/thai-drummer-viz.js`, help page, demo track `tracks/thai/01-piphat.js`.
  Gates: verify, arc, gains, doubles, levels, cpu, render (peak -8.9 dBFS,
  0 clips), tests 9/9, headless probe (40 knobs, mixer row, thai.drums label,
  menu insert + duplicate guard, no console errors; first probe hung on the
  play() promise and was re-run with per-step timeouts).
- Earlier same day: committed the Bali/Khmer/Korean/Ewe work as 8f7c72c
  (Korean + Ewe drummers, pace and tempo notes).
- 2026-12-21: Phrase parser extension (storage decision: keep `const NAME =
  phrase([...])`, `phrases` stays an editor-side Map). `web/phrase-parse.js`
  gained a rich bar model: `barEvents(text, mini)` parses nested groups,
  subdivisions, weights and chords through the real @strudel/mini parser
  (dependency injection keeps the module pure), `assignLayers` splits
  polyphony, `serializeLayers` writes a canonical bar back. `scanPhrases(src,
  parser)` now carries `events` + `playable` next to the simple `tokens`;
  `web/phrase.js` receives the panel's mini parser and passes it to every scan.
  The monophonic piano roll still edits only simple bars - rich bars are shown
  read-only until it learns layers. Tests 12/12 in `test:phrase`, static checks
  green. Browser probe of the panel was inconclusive (headless Chrome network
  service crash), not a code failure.
- 2026-12-21: Phrase generator panel. New pure `web/phrase-gen.js`
  (Euclidean / Walk / Acid / Chaos, deterministic from seed) and a generator
  row inside the phrase editor: kind, steps, hits, seed, all-bars, Generate,
  A/B. Generated bars go through the normal draft pipeline (undo, working
  bars, draft store, grid render, Apply to code), so nothing is auto-evaluated.
  Tests: `tools/phrase-gen.test.mjs` 5/5, phrase parser 12/12, static checks
  green. The layered piano roll is still the next step; the roll edits
  monophonic bars only and shows rich bars read-only.
- 2026-12-21: Layered phrase display. `layersFromEvents` in
  `web/phrase-parse.js` turns rich events into per-layer token lines;
  `serializeLayers` reuses it. The phrase editor now renders layered phrases
  (nested groups, chords) instead of hiding them: the base layer stays
  editable, extra layers are drawn as ghosts, Apply is disabled and drafts are
  skipped for them, so nothing is written back silently. Bar tools and the
  generator are disabled on a layered bar. Tests 18/18 in `test:phrase`,
  static checks green. Browser probe still blocked by the flaky headless Chrome
  on this machine (network service crash, not a port conflict).
- 2026-12-21: Browser probe recovered (the monolithic awaitPromise evaluation
  was the flaky part; a step-by-step CDP probe works). Phrase generator verified
  end-to-end in headless Chrome: four generator options, Generate writes the
  draft, dirty count updates, Apply enables, A/B switches variants, no console
  errors. The probe also exposed a UX bug: a 16-step pattern was resampled into
  1-step bars and collapsed. Fixed: the generator now generates at each target
  bar's own length. Re-probed on BASS (8 steps/bar): 10 lit cells, A/B, Apply,
  no console errors.
- 2026-12-21: Intro can be skipped for testing/agents: `?intro=0` (or
  `?nointro`) in the URL, or `localStorage['strudex:intro'] = '0'`. Deep links
  already skipped it. Verified in headless Chrome: overlay absent with the
  param, present without it. Herb slider theme fill changed to #4f762d.
- 2026-12-21: Hakken Machine TONE visualizer. New `web/gabber-viz.js`
  (KICK / DRM / SYN / FX rows from the shared `planBar`, gain height, planned
  micro-offset, eight-bar phrase strip, scene header/footer), wired in
  `web/panel.js` for the `gab` group with `.gabber-viz` CSS. The help page
  already existed and was built; added a "The visualization" section and
  rebuilt it. Headless probe on `tracks/gabber/hakken-machine-01.js`: 38 knobs,
  MIXER row, `gab.machine` label, menu insert + duplicate guard, evalError
  null; the only console output is superdough "cannot schedule sounds in the
  past" timing warnings from the engine, not the visualizer.
- 2026-12-21: Hakken visualizer colour themes. `web/gabber-viz.js` now has
  `THEMES.warm` (the original palette, kept for later) and `THEMES.cold`,
  which is the default (no switch UI yet). Cold copies Aether Pads literally:
  flat #0b0f12 background, #10171c row lanes, #14202a grid, #506672 text,
  #d6f1ff playhead, and the VOICE_HUES ladder ordered top-down as pink (310),
  purple (280), blue (245), cyan (198); blocks get the same light attack edge.
  Re-probed the gabber demo in headless Chrome: eval 0, 38 knobs, gab.machine
  label; only the engine's scheduling warnings.
- 2026-12-21: Phrase layer editing completed. Layers are first-class in the
  roll: L buttons promote a layer, +/− add/remove, the active layer is edited,
  the rest stay ghosts. Dirty detection compares canonical layer signatures
  (sorted), so promoting a layer never rewrites a bar; Apply now writes layered
  bars (`[l0, l1]`) and is enabled whenever every bar round-trips. Drafts, undo
  snapshots, clipboard and duplicating carry all layers; regrid resamples them.
  The mini parser is resolved from the eval scope's global `m` (the panel's
  `mini.m` member turned out not to be the parser). Browser probe: layered bar
  shows L1/L2, switching, generating into the promoted layer and Apply all work,
  no console errors. `test:phrase` 18/18.

- 2026-12-22: Hakken Machine CPU fix. `web/gabber.js` sampled every slider
  with `queryArc(t, t + 1e-6)` inside each 16th slot (39 params × 16 steps =
  624 tiny-span queries per bar), hitting Strudel's pathological cycle-splitter
  slow path (~1 ms each, 0.6–1.1 s per bar). Params and `planBar` are now cached
  once per bar and sampled with a `1e-4` span (~80× faster): 1 bar query dropped
  from ~640 ms to ~2 ms in node with signal sliders. Same `1e-6` span fixed in
  `dnb-drummer`, `jungle-drummer`, `dubstep` and `rings` (`sampleAt`/CV). Added a
  deterministic regression test in `tools/gabber.test.mjs` (slider sampled once
  per bar, span ≥ 1e-4). `test:gabber` 7/7, `test:helpers` 246/246, demo track
  verify/gains/arc green, render unchanged (peak −3.4 dBFS, 24 bars).
- 2026-12-22: Hakken synth louder. `lead_vol` default 1.5 (max 2), `mix_b`
  default 1.2 (max 2); demo track sliders updated. Master `vol` default/demo
  trimmed 0.7/0.6 → 0.5 for headroom: full-form render peak −1.4 dBFS (L −1.64,
  R −1.10), 0 clips, RMS −10.2 dBFS. `test:gabber` 7/7, verify/gains green.
- 2026-12-22: Phrase editor fixes from a live report. `len` was ignored for
  real mouse input (pointer drag always drew length 1): the first pointer cell
  now honours `phNoteLen`, dragging continues at one step. The generator used
  to overwrite whole 1-step bars with a single note, so "all bars" wiped a
  phrase: generation now refuses bars shorter than 4 steps (with a status) and
  hits 0; "all bars" reports written/skipped counts, and A/B creates its pair
  on demand. Browser probe: ROOT (1-step bars) stayed unchanged with the
  refusal message, BASS (8 steps/bar) generated with 1 changed bar, no console
  errors.
- 2026-12-22: Phrase sequencer audit (user asked for a full re-check).
  Found and fixed: the source scanner picked `phrase(...)` out of comments and
  string literals (phantom phrases; Apply could write into a comment) - now
  gated by a `codeMask` with a regression test; re-gridding could desync the
  extra layers when a saved grid was restored; `dup` could overwrite a locked
  layered bar; the A/B pair leaked between phrases. Fuzzed serialize/resample
  over 3000 random token lines - no mismatches (identity resample keeps
  sustains by design). Browser probes: layer promotion moves the highlight
  (L1 L2* -> L1* L2, status "layer 2 active"), Apply leaves the phrase clean
  (dirtyAfter empty), generator refuses short bars and works on 8-step bars.
  `test:phrase` 19/19.
- 2026-12-22: Phrase editor playhead. A rAF loop while the popup is open maps
  the scheduler position to the playing bar (phrase alternates one bar per
  cycle) and step, outlining that column in lime; it stops when the track is
  not playing or the popup closes. Panel passes `isPlaying`. Browser probe:
  the column was marked in 10/10 samples and moved across steps. Also verified
  layer promotion moves the highlight (L1 L2* -> L1* L2, "layer 2 active").
- 2026-12-22: UI form workflow design agreed (discussion only, no code). Model:
  oscillator voice cards with a pattern slot (starter pattern plays at once);
  shared named patterns edited in the phrase sequencer opened from the slot/
  section cell; form = sections × oscillators matrix (cell = pattern or rest;
  split/duplicate copies assignments; same pattern across adjacent sections
  continues phase, rest/change restarts). Complex instruments keep their own
  module row: ON/off per section + sparse per-section settings matrix with
  carry-forward; one live helper instance fed by section curves (helpers
  already accept patterns via asPat); structural options stay global.
  Precedence: base knob → section override → AUTOMATION (on top, multiplier;
  off=1) → live; checkbox to show/edit effective vs raw scene layer. UI-owned
  manifest compiles to native Strudel (phrase/arrange/signals); no forced
  TIMELINE migration. Plan: `plans/form-workflow.md`.
- 2026-12-22: UI form workflow clarifications recorded in
  `plans/form-workflow.md`: single pattern slot per voice in v1 (extensible to
  parts/lanes; duplicate voice covers layering); compiler to native
  arrange/signals/phrase confirmed; LIVE manual knob override is latched and
  wins over section values + AUTOMATION per parameter until reset; untouched
  knobs keep following section + automation. Migration path: legacy TIMELINE
  tracks keep working now; later migrate needed tracks and retire legacy panel
  timeline paths (snapshot: 240 tracks, 152 TIMELINE [108 at/len, 43 bars],
  18 FORM, `_selected` 7/7 still TIMELINE).
- 2026-12-22: Polyphony/chords added to the UI form workflow design: a pattern
  may be polyphonic (simultaneous notes/layers) so chords stay inside one
  matrix cell/pattern; voice schema gets polyphony mono/poly; pattern schema
  must be polyphonic from the start; phrase editor chord UI and optional
  multi-lane voice are later. Updated `plans/form-workflow.md`.
- 2026-12-22: UI form workflow phase 1 shipped. Added pure `web/rig-model.js`
  (RIG model/presets/compiler: native Strudel `phrase` + `arrange` spans,
  merged adjacent same-pattern sections, rest reset, generated
  `instruments.rig` sliders/labels, single-quoted strings, parse back of TONE
  slider/setcpm edits) and `web/rig-ui.js` FORM panel (preset menu, oscillator
  cards, pattern strip, section editor, sections × oscillators matrix with
  inherit/rest/override, `+ new pattern`, phrase editor opening via new
  `openPhraseByName`). `feature('formEditor')` dev flag + panel afterEval
  refresh; RIG tracks skip legacy imported-arrange/timeline body. New
  `tracks/_selected/new-track.js` is compiled starter (Acid 303, P1, A/B 8
  bars). Tests: `tools/rig-model.test.mjs` (11/11, `npm run test:rig`);
  browser probe verified add osc, rest cell, play, split, phrase open/edit/
  Apply, add section, no errors; verify/arc/gains/levels green on starter.
  Docs `docs/PANEL.md` + internal help updated. Next: complex-instrument
  settings matrix, AUTOMATION/LIVE override layer, polyphony UI, migration.
- 2026-12-22: UI form workflow phase 2 — complex modules with per-section
  settings matrix. `web/rig-model.js`: modules in RIG (`call, name, label,
  params, ranges`), sparse `form[].mods[modId][param]` overrides with
  carry-forward, presence booleans in cells; add/remove/presence/param/override
  helpers; compile one helper lane per module with base-span live slider refs
  (`((v) => arrange(...))(slider(...))`), all-constant `pure(v)` params and
  `.mask(arrange(...))`/`pure(0)` presence; parse syncs base sliders and
  round-trips mods/presence. `web/panel.js` builds catalog from simple
  COMPLEX_INSTRUMENTS blocks (19 helpers; Breaks Drummer/Techno Riff excluded);
  `web/rig-ui.js` adds `+ MODULE` menu, module rows with ON/— presence buttons,
  `params · N` button and filterable settings matrix (base + sections, sparse
  overrides, × clear, inherited/override styles); CSS `.rig-body > * {flex:none}`
  (fixes matrix collapsing when settings opens) and no global `button.on`
  collisions. Tests `test:rig` 14/14; browser probe verified add IDM Drummer
  (100 params, TONE groups/102 ranges), dens override in B -> curve + live TONE
  knob, presence off A -> mask, base vol edit, filter, remove module — no
  console errors; screenshots reviewed. Docs/plan updated. Next: AUTOMATION/LIVE
  override layer, polyphony UI, migration.
- 2026-12-22: UI form workflow phase 3 — RIG automation + LIVE overrides.
  `web/rig-model.js`: `automation[]` lanes (`oscId.param`/`modId.param`,
  points bar × multiplier, step/off) + helpers; compiler emits `RIG_AUTO`
  curves (linear/step/off, loops via arrange) and wraps every oscillator/
  module param in `rigLive('target', …)` with automation `.mul(RIG_AUTO[...])`;
  live wrapper reads `globalThis.__rigLive` (stock passthrough). Remove osc/
  module drops its lanes. `web/rig-ui.js`: Automation block in FORM panel
  (target select + lane, point editor, lin/step, on/off, remove). `web/panel.js`:
  maps TONE knobs to RIG targets; in LIVE layout, knob moves write
  `window.__rigLive` (no code edit), show LIVE badge/colour, double-click
  releases; STATIC/track change releases; knob rebuild restores live marker.
  Preset slider defaults aligned to min/step grid (cutoff step 10, attack min 0).
  Tests `test:rig` 16/16 incl. cutoff curve values 900→ramp→1800 and live
  wrapper override/reset. Browser probe: add/edit/step/off/remove automation
  on osc and module, LIVE cut + module dens overrides, code unchanged,
  double-click reset, STATIC release, no console errors; screenshots checked.
  Docs/PANEL + plan updated. Next: polyphony UI, multi-lane voice, migration.
- 2026-12-22: Polyphony + chord UI + phrase editor pass (RIG workflow phase 4).
  `web/rig-model.js`: oscillator `polyphony`/`voices` metadata (presets acid
  mono/1, pad poly/8, others poly/4; setters/parse/compile roundtrip);
  `limitChordLayers`/`barsForVoice`/`oscVoiceLimit` and voice-limited
  `rigPhrase` copies (`P1__osc1`) only when needed for mono/cap while source
  P1 stays intact; tests 19/19. `web/rig-ui.js`: oscillator card mono/poly +
  voices controls; phrase opens with voice context. `web/phrase.js`: fixed
  layer label sorting bug, per-bar layer switching, + layer creates active
  empty layer over ghosts, − removes active and returns, ghost colors by
  layer (2 blue/3 orange/4+ purple), voice badge + cap enforcement/dim
  over-cap ghosts, compact 16px grid row height (~20 rows visible), Escape
  close, clearer status. Browser probe verified mono/poly/voice stream/apply
  layered chord -> mono limited copy -> poly restores P1, layer switch, no
  errors; screenshots reviewed. Docs/PANEL + plan updated.
- 2026-12-22: Help sidebar extracted from generated pages. `docs/help/help.css`
  holds shared styles (`web/help.css`), `tools/build-help.mjs` emits
  `web/help-nav.js` (PUBLIC_NAV/INTERNAL_NAV as data) and pages render the
  sidebar client-side from `body[data-nav]`; adding/reordering a nav link now
  changes only the build script + `web/help-nav.js`, not 44 HTML pages.
  Rebuilt all help pages; browser DOM check confirmed 44 links + active state
  on public and internal pages. README updated.
- 2026-12-22: Phrase editor chord mode + Shift/Cmd-click chord toggling.
  Header `chord` checkbox (enabled only when voice cap >=2) and modifier
  clicks toggle a pitch at the active step: existing note/ghost removed (empty
  chord layer pruned, active replaced by extra if needed), otherwise placed
  into a free layer or a new layer up to the voice cap; mono/cap refusal
  statuses. `phPointerDown` finite-number guard restored (`![...].every`) so
  normal drag painting works again. Grid preserves scrollLeft; cell titles
  mention chord toggle; chord CSS cursor/label. Browser probe verified add e4
  -> L2 ghost, cap refusal, remove/prune clean, Shift-click g4 then Apply
  layered P1, mono disables checkbox and refuses chords; no errors; screenshot
  reviewed. Docs/PANEL + plan updated.

- 2026-12-22: Multi-lane voices + voice groups + prod feature flags.
  `web/rig-model.js`: oscillator `lanes[]` (lane 1 main; cell keys `osc` /
  `osc:lN`; `addLane` copies base pattern, max 8, mono lane 1 only;
  `removeLane`, `setLaneDefaultPattern`, `setLaneCell`, `oscLanes`,
  `laneCellKey`; compiler emits one `$:` lane per lane; parse supports legacy
  oscillators without lanes and round-trips). Voice groups via same-preset
  `link`: `toneOwnerOf`, `setOscToneLink` (followers re-point, params copy,
  unlink keeps params), `removeOscillator` promotes followers, one instrument
  entry per owner, linked lanes use owner slider tokens/labels, automation &
  LIVE targets only owner. `web/rig-ui.js`: card tone select + lanes list
  (`+ lane` opens new pattern in phrase editor, `×` remove, default select/edit)
  + per-lane matrix cells. `web/features.js`: `PROD_FEATURES` adds
  `phraseEditor`, `formEditor`; prod-host check ok. Tests `test:rig` 21/21,
  `test:phrase` 19/19. Docs/PANEL, plan, checklist updated.
- 2026-12-22: Tobin trip-hop v2 migrations (originals untouched):
  `tracks/trip-hop/tobin-carousel-118-v2.js`, `tobin-ironwood-87-v2.js`,
  `tobin-nightshift-96-v2.js` converted from TIMELINE/tlCurve/tlOr/gateOf/hold
  to native FORM + SCENES + `arrange` with section-relative AUTOMATION and
  canonical autoDef/autoPoints/autoCurve. Carousel/ironwood wrap the scene with
  `.early(start)` to preserve original global phase of multi-bar patterns
  (5-bar perc, 8-bar chords/bass); nightshift materialized carry-forward section
  values (normalized lanes whose byTL map was silent) and uses `pick(section
  maps)`. Full-length event parity script vs originals: carousel 4945 events,
  ironwood 5642, nightshift 3826 — 0 mismatched bars, 0 structural or gain
  diffs. Fixed `web/arrange-parse.js` `findArrange` to prefer the FORM-driven
  top-level arrange over helper top-level `arrange(...)` constants (`FILL`,
  `DEBRIS`, arrow `arc`), so native FORM panels parse nightshift v2 and lowtide;
  added `arrange-parse` test (6/6). All three v2 tracks verify/arc/gains/levels/
  cpu pass; docs/ARRANGE-MIGRATION phase note + docs/PANEL updated.

- 2026-12-23: Hybrid native + parts + RIG overlay + complex presets.
  `web/hybrid-model.js`: parse/write `FORM` + optional `PARTS`/`SOUNDS` +
  `RIG_OVERLAY` region; section metadata/cells/mods, native part sound/cell/
  default setters, section add/split/move/rename/remove with native
  AUTOMATION anchor cleanup and overlay automation bar shifts; overlay compiler
  for RIG oscillator/worklet/WASM/module/automation lanes reusing RIG presets.
  `tracks/trip-hop/tobin-ironwood-87-v3.js` reference: seven melody voices
  (`sub,reese,beast,padA,padB,shard,voice`) as PARTS/SOUNDS/phrases/cells,
  untouched native drums/breaks/foley; full event/gain parity vs v2 (5642
  events, 0 diffs). RIG presets extended (grouped picker with badges): 14
  native Supersaw/Plaits-inspired voices, Kabel `.worklet()` Acid 303/BIA
  (embedded source constants, select params), panel-only WASM Plaits/Braids/
  Buchla 259/Morph (select engine/model, mono/poly defaults). Tests `test:rig`
  22/22, `test:hybrid` 6/6, `test:phrase` 20/20. UI: TONE Voices strip chips +
  `+` grouped picker; hybrid Form matrix native part rows + native/overlay
  pattern strip; TONE native sound-template select injection; select params
  as TONE selects; Timeline/Form shared selection; Timeline-click
  `#hybridSectionPop` edits section meta/order/split/+after/remove, cells,
  native values; column header sync. Headless probes for v3 + new-track/acid303/
  plaits passed without console errors. Docs/PANEL/internal/plan/checklist
  updated.

- 2026-12-23: Hybrid follow-up — auto locked code rows, sound-param manifests,
  clear inherit/override labels, overlay-only legacy tracks.
  `web/hybrid-model.js`: `codeOnlyRows(model)` derives gray `🔒 code` rows from
  `FORM.values` keys minus PARTS/overlay (no manual flags); `SOUND_PARAMS`
  manifests parsed and `setPartSound` rewrites the native `instruments` leaf
  via source range scanner (`writeHybrid` instrument edits), preserving `vol`
  and resetting timbre params; `parseHybrid` now supports tracks without FORM
  by deriving read-only sections from literal `TIMELINE` or `parseArrangeTrack`
  (overlay-only): cells/mods persisted in `RIG_OVERLAY` metadata, only region
  appended/replaced, native code untouched. `rig-ui`: locked rows, labels
  `inherit · P_X` / `override · P_X`, overlay-only info/guards. `v3` adds
  `SOUND_PARAMS` (10 templates) and parameterized acid/supersaw/fm templates;
  parity vs v2 still 5642 events/gain match. Tests `test:hybrid` 10/10.
  Headless: v3 code rows/labels/sound swap knobs; `bigbeat/01-acid-breaks.js`
  overlay-only add saw + rest cell, no Form added, no console errors.
  Docs/PANEL, help/internal, plan, checklist updated.

- 2026-12-23: Editable drum machine shipped in the Form/phrase workflow.
  Added pure `web/drum-model.js` (6-piece TR909 kit, token grid `~ x X o`,
  `drumPhrase({...})` scanner/formatter, shared model ops, native lane
  compiler with `arrange` spans and velocity/accent/ghost tokens). Hybrid/
  overlay tracks store `RIG_OVERLAY.drums` + `drumKit` sliders in the managed
  region (slider edits sync back), overlay-only legacy tracks stay untouched
  and restore exactly; pure RIG tracks compile drums into `RIG`/`instruments`.
  UI: `+ DRUMS` button, matrix drum row with sections cells + `+ new pattern…`,
  drum pattern chips, Timeline popup row, Voice strip chip, TONE sample/bank
  selects. Phrase editor gains `#phrasePop.drum-mode`: step grid, click/shift-
  click/drag, bars 1–8, bar tools/copy/paste/dup/undo, drafts, Apply rewriting
  the drumPhrase constant. Tests: `test:drums` 7/7, `test:hybrid` 20/20,
  `test:rig` 23/23, `test:phrase` 20/20. Headless probes on v3, bigbeat
  acid-breaks (overlay-only) and new-track (pure RIG) green, no console errors;
  docs/PANEL + help/internal + plan/checklist/status updated.

- 2026-12-23: Symphony/PERC feature (3 user-approved points). New modular
  files: `web/perc-patterns.js` (reusable pattern-instruments glassHat,
  ghostWood, foleyBed with params/defaults, pure `plan*` functions,
  makePercPatterns; helper registration in evalScope, panel-helpers and ADD
  COMPLEX INSTRUMENT), `web/perc-model.js` (PERC parser, `collectVoiceEvents`
  from real pattern haps per section, busiest-section chooser, knob/code line
  helpers), `web/perc-ui.js` (one-canvas static Symphony map + phase view and
  HTML inspector; click/selection repaint only; ResizeObserver one rAF; no
  rAF loop). Index markup/CSS adds `#percPanel` under Timeline. Ironwood v3:
  `const PERC` groups/voices (gates, labels, engines, cycles), ghost/hat/bed
  instrument macro sliders (`dens/fill/spread/room`), lane bodies replaced by
  helper calls inside `scene()`, percussion parity with old v3 exact over 24
  bars (counts & gains), verify/arc/gains/cpu pass. Tests: `test:perc` 4/4.
  Headless probes for v3 Symphony + new-track Ghost Wood insertion green,
  no console errors, paint count stable idle.

- 2026-12-23: VOICES/SOUNDS manifest unification (branch refactor/unified-voices).
  New `web/voice-manifest.js` (parse/format/validate `VOICES = { groups, voices }`
  with defaults). Ironwood v3 now has one VOICES manifest for all 16 voices,
  merged `SOUNDS = { params, render }`, removed PARTS/PERC/SOUND_PARAMS;
  hybrid-model derives `parts` for editable voices and writes VOICES;
  perc-ui shows all 16 voices + group filter and instrument labels; phase
  selector/Timeline sync kept. Tests `test:perc` 4/4, `test:hybrid` 13/13;
  v3 verify/arc/gains/cpu exit 0; headless probe green (16 voices, filters,
  Form 7 parts/9 code rows, sound swap). Docs/help/memory updated.

- 2026-12-23: Shared popup chrome and editor dock. New `web/ui-kit.js`
  (`closeButton` / `closeButtonHTML`, one `.pop-close` style) replaces the
  per-popup × buttons in the phrase editor, groove editor, section details,
  hybrid section editor, MOD popover and SFX popup. New `web/editor-dock.js`
  keeps the phrase and groove editors from stacking in the same overlay slot.
  The phrase editor header gained a `notes / drums` mode switch (filtered
  select, per-mode last phrase, remembered in localStorage), and both editors
  moved Close from the footer to the top-right corner. `test:phrase` 20/20,
  `test:drums` 7/7, `test:rig` 23/23; headless dock probe green, mode switch
  checked in a browser. Docs: `docs/PANEL.md`.

- 2026-12-23: Live keys / MIDI research recorded as backlog I-007. Findings:
  stock Strudel has `midikeys` (notes + velocity, fixed duration), `midin` (CC,
  pedal CC64) and `.midi()` out; velocity is a 0–1 control multiplying gain;
  piano is the polyphonic `gm_piano` soundfont. No true note-off in the pattern
  scheduler (events are scheduled ahead with fixed spans), but recorded
  on/off pairs can be converted to a duration pattern (`stack(...late/clip)` +
  `slow(total)`) or a live voice manager can release per note. Our panel has no
  MIDI wiring (only `// @pads`, keys 1–4) but the bundle exports `soundfonts`
  (`getFontBufferSource`) and core has `velocity`/`clip`/`release`/
  `sustainpedal`; `midin`/`midikeys` are not in the eval scope. Theory:
  `docs/theory.en.html` §16.
