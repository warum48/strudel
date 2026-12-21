# Track catalog

Every track is one self-contained `.js` file under `tracks/`. This catalog is
the human-readable index: BPM, form length, layer/slider counts, transport and
what the track is doing. It is intentionally compact; the source file is the
source of truth for exact parameter values.

**Legend**

- **Layers** — number of `$:` blocks.
- **Sliders** — number of `slider(...)` calls in the file.
- **Bars** — sum of `bars` in `TIMELINE` (the old `at + len` form is
  deprecated); `—` means no fixed form (loop).
- **Transport:**
  - `loop` — no timeline, just a loop / hands-on track;
  - `timeline` — native `TIMELINE` with playhead, no LOOP/SONG/HOLD switch;
  - `song` — old two-state `song` (LOOP / SONG);
  - `play` — current three-state `play` (LOOP / SONG / HOLD) + `holdBar`.

## Production set (`tracks/_selected/`)

`_selected` is the public set: non-local hosts serve only these tracks.
Production titles/headers are curated for users, comments must be official,
and the **code** must stay in sync with its source file. Current mapping:

| Production | Source |
|---|---|
| `tracks/_selected/00-jazzy-breaks.js` | `tracks/bigbeat/04-acid-breaks-v4.js` |
| `tracks/_selected/01-mekong-sunrise.js` | `tracks/techno/18-khmer-dub-v5.js` |
| `tracks/_selected/02-bodhi.js` | `tracks/techno/17-halfstep-dub-v3.js` |
| `tracks/_selected/03-cold-rooms.js` | `tracks/coldwave/03-cold-rooms-v3.js` |
| `tracks/_selected/04-ein-fest.js` | `tracks/darkwave/01-static-confession.js` |
| `tracks/_selected/05-bright-road.js` | `tracks/psytrance/02-acid-euphoria.js` |

`new-track.js` is the starter, not a copy of another track.

## Drum & bass — root series

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `01-dnb-live.js` | 174 | — | 9 | 23 | loop | Original liquid DnB sketch: drums, sub, pads, sparse melodics. |
| `02-dnb-live-v2.js` | 174 | — | 11 | 30 | loop | Adds a rhythm switch, a melody and a heavier sub. |
| `03-dnb-live-v3.js` | 174 | — | 12 | 39 | loop | Adds a per-bar drone with a moving filter. |
| `04-dnb-live-v4.js` | 174 | — | 12 | 46 | loop | Adds a Bb→C→F bassline with a pressure-sensitive filter. |

## Ambient — `tracks/ambient/`

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `01-slow-water.js` | 70 | — | 9 | 34 | loop | Slow harmonic water: drone, pad, sparse grains. |
| `02-slow-water-cpu.js` | 70 | — | 9 | 34 | loop | Same music, leaner graph for weak machines. |
| `03-phasing-glass.js` | 96 | — | 10 | 30 | loop | Reich/Glass skeleton: four lines on 16/15/12/7 notes per bar. |
| `04-phasing-glass-v2.js` | 96 | — | 10 | 30 | loop | Softer voicings (sus2/add9), triangle/sine lines, filtered reverb. |
| `05-endless-field.js` | 56 | 144 | 9 | 33 | loop | Generative ambient, **one continuous form**: a 12×12 SHAPE matrix drives per-layer density, coprime perlin LFOs (5/7/11/13/17/19/23) keep it from repeating, additive + FM palette (partials, inharmonic `fmh`), pentatonic pitch pools. No drums, no sections, 0 worklets/s. |

## Dark hip-hop — `tracks/hip-hop/`

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `01-black-ice.js` | 88 | 32 | 10 | 21 | play | Dark boom-bap: D Phrygian + C♯ accent, sliding 808 under a punchy kick, ghost-note snares, swung hats, D+A / D+E♭+A drone (no B♭). |
| `02-black-ice-v2.js` | 88 | 48 | 18 | 24 | play | Verse/hook form: boom-bap verses, half-time hooks (clap, triplet hats, lead answer), noise-riser break, short Dm7/Bb/Gm/A7 stabs, no drone; sliding 808 under a punchy kick. |
| `03-black-ice-v3.js` | 88 | 40 | 15 | 23 | play | V2 break (riff + riser + roll + MLK-speech scratch) → intro 8 → verse 8 → intro copy 8 → verse 8 → outro 4 (drone + MLK applause). |
| `04-black-ice-v4.js` | 88 | 38 | 16 | 25 | play | Prelude 2 (riff + riser + roll) → intro 8 with the MLK-speech scratch (mono sample, ±10% slice spread, 2 bars on / 2 off) → verse 8 (siren chord `a1 c2 e3` gliding up a bar, bar on / bar off; cutoff automated up to ~7 kHz mid-verse and back) → intro copy 8 → verse 8 → outro 4 (drone + MLK applause). |

Style notes: `docs/hip-hop/README.en.md`.

## Breakcore — `tracks/breakcore/`

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `01-rinse.js` | 174 | — | 15 | 47 | loop | Rinse-style breakcore: Amen slicing, brutal kick/snare edits. |
| `01-rinse-slices.js` | 174 | 56 | 15 | 55 | play | Slice-focused rinse: 5-section TIMELINE layers Amen/Think/Apache/Amen cutup per section (mix) or solos one break, broken/stutter slice patterns, pads. |
| `02-stems-hardcore.js` | 200 | — | 20 | 81 | loop | 200 BPM hardcore built from stem-style layered hits. |

Style notes: `docs/breakcore/README.en.md`.

## Big beat — `tracks/bigbeat/`

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `01-acid-breaks.js` | 125 | 72 | 16 | 28 | play | Acid breaks / two-drummer big beat in C minor: sliced Amen + 909-style kit, one 303 line, fuzz bass, chord stabs, spy-jazz colour, siren bed, eight sections with a one-bar STOP before the drop. Kept as the pre-listening version (Amen crush was 0.2 bits). |
| `02-acid-breaks-v2.js` | 125 | 72 | 17 | 28 | play | Listening fix: Amen crush 12 bits, intro filter opens earlier, stab/acid/spy raised, one filtered chord cue on the last 16th of STOP; DROP enters audibly. |
| `05-dissonant-hang.js` | 128 | 128 | 19 | 50 | play | Chemical-Brothers-style acid big beat in C minor: 909 kit + Apache/Amen/chops, 303 bass and lead, pulse echo, stabs, drone, siren/riser. Riffs alternate hang (db/gb) and return to c. |
| `06-dissonant-hang-v2.js` | 128 | 128 | 19 | 51 | play | V2: different breaks behind a TEMPORARY `breakSel` audition switch (think / movement / eeloil / neworleans / squib / breaks125 / apache / amen). New minimal top riff — fewer notes, rhythmic repeats, b2/tritone/maj7 accents; the original dense riff returns only for the mid ACID BREAK. |
| `07-dissonant-hang-v3.js` | 128 | 128 | 19 | 51 | play | V3: same temporary break switch, default break `movement`. Three riff stages — minimal intro, continuous driving 16th line for the body, original dense riff only on the mid ACID BREAK. |
| `08-dissonant-hang-v4.js` | 128 | 128 | 22 | 53 | play | V4 from the v3 dump (HOLD, breakSel=4, sparser ACID_MAIN). Independent selectors: `bassStage` / `acidStage` / `soloStage` drive BASS_*, ACID_* and SOLO_* separately. Semantic phrase names (ACID_HANG/BREAK/MAIN/DARK, SOLO_HANG…SCREAM); ACID_DARK is selected in BIG BEAT GROOVE. MLK spoken voice on STOP / ACID BREAK / FINAL DROP / OUTRO, `voiceCut` A/B/C: 16 short slices (9/10/13/14), 8 long slices (5/6/7/6, shifted a beat, two bars), or the full un-sliced phrase once per two bars — never the applause. |

Style notes: `docs/bigbeat/README.en.md` → `06-practice.en.md` → `07-variants.en.md`.

## Coldwave — `tracks/coldwave/`

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `01-cold-rooms.js` | 108 | 64 | 13 | 58 | song | Sparse coldwave: 606/808/Linn, Juno pad, guitar, mono lead. |
| `02-cold-rooms-v2.js` | 108 | 72 | 17 | 82 | song | Longer form, voice and arp wall, more sections. |
| `03-cold-rooms-v3.js` | 108 | 88 | 19 | 105 | play | Current reference: noise insert, granular detail, UI manifest. |

Style notes: `docs/coldwave/README.en.md`.

## Darkwave — `tracks/darkwave/`

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `01-static-confession.js` | 124 | 104 | 17 | 86 | play | Midtempo darkwave, pulse bass, FM bell, strings, 9 sections. |
| `02-neon-requiem.js` | 120 | 104 | 17 | 85 | play | Fresh darkwave in D minor + phrygian bII (Eb), with a jazz-leaning, bittersweet colour: descending-thirds harmony Dm9 → Bbmaj7#11 → Gm9 → Ebmaj7#11 (i–bVI–iv–bII), no dominant. D pedal bass with a b2 neighbour; hollow pulse pad, string machine in chorus, Rhodes guide-tone comp (3rds/7ths, not an acoustic piano), chord-derived arpeggio, two lead phrases (verse/chorus). Intro/interlude/outro breathe. |
| `02-neon-requiem-v2.js` | 120 | 128 | 18 | 91 | play | v2 of Neon Requiem: adds a separate filtered, delayed **chord stab** on a sparse 3-hit grid (`x ~ ~ x ~ ~ x ~ …`) as the chorus chordal hook, while the chorus lead is kept but heavily low-passed under it; the verse lead stays. Same jazz harmony and Rhodes comp as v1. Extends the form with a final **CHORUS 3** after OUTRO (chorus harmony/melodies, OUTRO-light drums, mode 3) and a **PREOUTRO 2** transition into the empty OUTRO 2 (kick only on beat 1, measured quarter hats, melodic layers low-passed; new `sedate` groove). Bars 104 → 128. |
| `02-neon-requiem-v3.js` | 120 | 152 | 21 | 93 | play | v3: adds a **PREVERSE** and two per-instrument **`thin`** knobs (`keys.arp.thin`, `keys.lead.thin`) with **absolute** AUTOMATION lanes — thinning lands in PREVERSE + early VERSE (in LOOP the knobs are the base, in SONG/HOLD the curve wins). PREVERSE/VERSE/PRE are 16 bars; VERSE is split into **VERSE (14) + VERSE B (2)** — a drum break where the kick breaks and accelerates (8ths→16ths) with a snare roll and noise swell into the fuller PRE, while the melody, bass, arp and pad keep playing straight through it. Chorus chord stab: 1 hit/bar in the first half, 3 in the second (`STAB_RHY`). CHORUS 2 stays on mode 1. |

Style notes: `docs/darkwave/README.en.md`.

## Drum & bass — `tracks/dnb/`

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `01-atmospheric-jungle.js` | 174 | — | 27 | 91 | loop | LTJ Bukem-style atmospheric jungle: Amen/Think, pads, melodic sub. |
| `02-dark-techstep.js` | 172 | — | 25 | 102 | loop | Dark techstep base: Reese, chopped breaks, industrial space. |
| `02-dark-techstep-v2.js` | 172 | — | 30 | 120 | loop | Denser techstep variant. |
| `02-dark-techstep-v3.js` | 172 | 144 | 31 | 125 | play | Arranged techstep, 8 sections, full automation. |
| `02-dark-techstep-v4.js` | 172 | 144 | 19 | 90 | play | Alternative 144-bar techstep arrangement. |
| `06-blue-horizon.js` | 172 | 160 | 9 | 28 | play | Atmospheric DnB in D Dorian, written from scratch from published Good Looking / liquid DnB recipes: held Dm9 pad, walking sine sub D-C-B-Bb, soft Amen edit with 2.5/4.5 ghosts, tremolo'd FM-Rhodes polymeter and two wide pads; `mode` = break density, `harmony` = Dorian/Aeolian answer. |

## Dubstep — `tracks/dubstep/`

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `dubstep-machine-01.js` | 140 | — | 1 | 58 | loop | Dubstep Machine helper demo: drums, sub and mid bass from one seeded plan in F# phrygian (half-time); six drum styles, nine bass voices, kick-driven sidechain. |

Style notes: `docs/dubstep/README.en.md` and `docs/dubstep/01-generation.en.md`.

## Experimental — `tracks/experimental/`

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `01-complex-bass.js` | 160 | — | 18 | 206 | loop | Buchla/west-coast complex bass: waveshaping, FM/AM, five WT+FM pairs. |
| `02-morph-table.js` | 96 | — | 1 | 16 | loop | Morph Table helper demo: morphing wavetable voice (8x8 harmonic spectra per bank, bilinear X/Y), D minor pentatonic arpeggio, long release. |

Style notes: `docs/experimental/README.en.md`.

## Ewe — `tracks/ewe/`

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `01-agbekor.js` | 108 | — | 1 | 33 | loop | Ewe Drummer helper: gankogui timeline, axatse, kagan/kidi/sogo, atsimevu calls; 12 pulses placed exactly on the 32-step grid. |

## Gabber — `tracks/gabber/`

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `hakken-machine-01.js` | 180 | — | 1 | 38 | loop | Hakken Machine helper demo: kick, clap, hats, breaks, FX, riff synth, off-beat bass and pad from one seeded plan; nine scenes including the full Auto form. |

## Gamelan — `tracks/gamelan/`

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `01-gilak.js` | 120 | — | 1 | 50 | loop | Bali Drummer demo: gong cycle, kendang pair, gangsa kotekan, reyong, jegogan, ceng-ceng; one cycle = one 8-beat gongan. |

## Video-derived study material — `tracks/refs/`

Files here were copied or reconstructed from other people's live-coding
videos. They are **reference material, not our music**, and are not part of
the curated set. The four newest ones use the current relative `TIMELINE`
convention; the older Switch Angel files are verbatim/near-verbatim
transcripts with her helpers inlined where needed.

| File | Source video | What it is |
|---|---|---|
| `02-fm-sine-819.js` | `jpi5ANCD2VI` at 8:19 | FM sine patch, C minor; ADSR/filter/space/FM stages. |
| `03-roller-reese.js` | `B3uipUg5zj4` | Liquid DnB, Riffin/Amen/Sesame over a reese and Rhodes arp. |
| `04-seventy-severe.js` | `Z2_oFD9DMd0` at 2:50-7:00 | Switch Angel "170 Severe", G phrygian, inlined `acidenv`. |
| `05-heartbeat-chops.js` | `W24pteoigXk` at 0:42-0:53 | DJ_Dave sliced vocal chops over a `breaks165` breakbeat. |
| `switch-angel-acidd.js` | `HkgV_-nJOuE` | "LETS MAKE ACIDDDDD" with her prebake. |
| `switch-angel-destroy-your-reality-prebake.js` | `B6wjd8aqmyI` | "I will DESTROY your REALITY", full prebake inlined. |
| `switch-angel-destroy-your-reality-recovered.js` | `B6wjd8aqmyI` | Playable reconstruction of the visible editor lines. |
| `switch-angel-drum-bass.js` | `aPsq5nqvhxg` | DnB sketch; only `rlpf` from her prebake is needed. |
| `switch-angel-lead-dry.js` | `B6wjd8aqmyI` | Dry audibility test of the lead voice. |
| `switch-angel-lead-only.js` | `B6wjd8aqmyI` | Lead voice only (lines 34-44). |
| `switch-angel-sata-experiments.js` | `B6wjd8aqmyI` | "SATA Experiments" with her prebake. |
| `switch-angel-tech-sketch.js` | `55Hs-qSA5XU` at 2:17 | Tech sketch state chosen from the stream. |
| `00-jazzy-breaks (6).js` | `B6wjd8aqmyI` | Stray duplicate of the SATA Experiments transcript. |

Extraction decisions are in `docs/VIDEO-EXTRACTION-2026-12-04.md` and the
per-video Switch Angel docs; method in `docs/VIDEO-RECOVERY-PLAYBOOK.md`.

## IDM — `tracks/idm/`

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `01-splinter.js` | 136 | — | 33 | 193 | loop | Glitch/granular IDM: micro-events, 8-bit color, rough bass. |
| `02-splinter-v2.js` | 136 | 96 | 20 | 103 | play | Composed Splinter, 9 sections. |
| `03-splinter-v3.js` | 136 | 144 | 26 | 136 | play | Larger IDM form, 13 sections, more automation. |
| `04-modulo-core.js` | 140 | 112 | 16 | 69 | play | Aggressive sibling of MODULO: same computed degrees / LCG / Thue-Morse / chord permutation, but Amen-slice breakcore drumming, three distinct low layers (glide sub, ladder-wobble growl, metallic FM shredder) and echoed rootless dub stabs instead of a continuous pad. |
| `05-odd-comfort.js` | 126 | 72 | 10 | 39 | play | Warm melodic IDM: Eb maj9 pads, a 7-note bell motif drifting over 4/4, 5-against-4 ticks, broken swung drums, melodic FM bass and dub delay. |

Style notes: `docs/idm/README.en.md`.

## Khmer — `tracks/khmer/`

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `01-sathukar.js` | 88 | — | 27 | 83 | loop | Pinpeat ensemble: skor, sampho, chhing, krap, gongs, scenes. |
| `02-skors.js` | 96 | — | 16 | 86 | loop | Real Dirt/VSCO samples, rhythm scenes and group mutes. |
| `03-skors-ritual.js` | 76 | — | 11 | 58 | loop | Percussion only + low xylophone; no high melodic lines. |
| `04-confluence.js` | 108 | — | 16 | 79 | loop | Mix of 01–03 plus acid bass and arp. |
| `05-pinpeat-drums.js` | 96 | — | 1 | 51 | loop | Khmer Drummer helper: sampho choan, skor thom pair, chhing, kong vong, roneat heterophony in seven near-equal tones. |

Style notes: `docs/khmer/README.en.md`.

## Korean — `tracks/korean/`

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `01-jangdan.js` | 150 | — | 1 | 34 | loop | Korean Drummer helper: samulnori quartet, 12/8 jangdan on the 32-step grid, humanized strokes. |

## Minimal techno — `tracks/minimal-techno/`

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `01-hollow-form.js` | 128 | 128 | 14 | 61 | play | Modal minimal techno: 4/4, uzu/Dirt, kick+perc, drone instead of pad. |

Style notes: `docs/minimal-techno/README.en.md`.

## Psytrance — `tracks/psytrance/`

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `01-serpent-engine.js` | 145 | 192 | 19 | 90 | play | Full-on psytrance, one root, rolling 12-note bass, offbeat hats, 303, psy lead. |
| `02-acid-euphoria.js` | 140 | 168 | 18 | 83 | play | Reference-driven psytrance: INTRO3 open hat, GROOVE acid 80→mid, pulse acid in BREAK, gallop in LIFT/drops, 4-chunk break melody, sparse LIFT melody, fat 3×A1 then A0 every 4 bars from intro, rare FX, dynamic cutoff. OUTRO = BREAK 2 + cutoff fade (0–0.2). |
| `03-forest-spore.js` | 150 | 192 | 18 | 86 | play | Dark forest psytrance built from scratch (no samples/voices reused from other tracks): A phrygian dominant, one root, rolling bass, offbeat hats, dark 303, phrygian question–answer lead, synthesized forest textures (FM insect chirps, sine water drops, pink-noise canopy). |
| `10-psycore-machinery.js` | 200 | 313 | 12 | 61 | play | Psycore: hybrid 909 + speedcore kick with body, pierced bass over an audible G1 sub, acid, supersaw rave stabs, dark drone, FM siren, rave shouts; intro/break without kick, half/double rate blocks. |
| `11-math-trance-lattice.js` | 150 | 280 | 20 | 73 | play | Dark math trance, A minor: rolling 16th saw bass, 16th trance arp lead on two detuned saw layers (no supersaw nodes), 8th fat acid line (filter/env only), SBD+909 kick, sidechained Am power-stab, two-saw pad, dark noise bed. Peaks: 909 offbeat ride + two auto-panned air phrases with moving filter. Break/drift: filtered square arp riff + public-domain Schiller poem excerpt every 16 bars. |
| `11-math-trance-lattice-v2.js` | 150 | 280 | 21 | 76 | play | v2 of the math trance: single A pedal, no functional IV–V — the Am chord only recolours (Am9 → Am11 → Am(b2) phrygian) while the bass holds A1; lead rewritten to unfold stepwise inside A minor instead of arpeggiating pop chords; new slow low drone carries the intro, drift and outro. Same rolling bass, 303, SBD+909 kit and break arp as v1. |
| `11-math-trance-lattice-v3.js` | 138 | 144 | 16 | 65 | play | Leaner techno/IDM cut: soft round 909 kick (no hard SBD layer), straight 4/4 with one broken bar every 8, offbeat 8th bass instead of the gallop, no ride or open hat, light hats and 2/4 clap. Pads are clean consonant Am7 and never sidechained (kick ducks only the bass orbit); one low drone carries intro/break/outro. Short sections (16/32/24/12/36/24) keep it under ~4:10. |

Style notes: `docs/psytrance/README.en.md`,
`docs/psytrance/strudel-recipes.en.md` and `docs/psytrance/pitfalls.en.md`.
Psycore notes: `docs/psycore/README.en.md`.

## Techno — `tracks/techno/`

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `01-berlin.js` | 130 | — | 8 | 44 | loop | Berlin techno without chords: kick, sub, hats, noise. |
| `02-dub.js` | 124 | — | 10 | 63 | loop | Techno-dub: pad, reverb, bubbles, glitches. |
| `03-dub-v2.js` | 124 | — | 12 | 64 | loop | Drum modes, mixer on top, atonal⇄jazz. |
| `04-dub-v3.js` | 124 | — | 12 | 64 | loop | 180px sliders, same sound as 03. |
| `05-deep-dub.js` | 112 | — | 26 | 64 | loop | Deeper dub, one key for two modes. |
| `06-deep-dub-v2.js` | 112 | — | 28 | 66 | loop | Fourth break mode, snare/fill, kick 2/4 in the break. |
| `07-dark.js` | 126 | — | 30 | 76 | loop | Dark techno: phrygian b2, clusters, intentional tritone. |
| `08-dark-acid.js` | 180 | — | 23 | 79 | loop | Dark acid/gabber: 303 slides, five modes, hoover. |
| `09-dark-acid-v2.js` | 180 | — | 23 | 78 | loop | Version 08 with `glide` instead of manual `penv`. |
| `10-slowtrap.js` | 136 | — | 27 | 87 | loop | Slow trap/IDM: 808 slide, Berlin acid, four modes. |
| `11-slowtrap-v2.js` | 136 | — | 31 | 105 | loop | Version 10: muted kick with body, riser, 8-bit, less 90s. |
| `12-slowtrap-v3.js` | 136 | — | 31 | 106 | loop | Structural refactor: `instruments` tree, kick 0.5, two-column panel. |
| `13-gabber-v3.js` | 180 | — | 24 | 85 | loop | Version 08/09 in the scheme of 12: tree, muted kick, `audible`. |
| `14-acid-jazz.js` | 90 | — | 27 | 86 | loop | Acid jazz: TIA arp, partials pads, upright slide, swing, Rhodes. |
| `14-acid-jazz-v2.js` | 90 | 128 | 29 | 104 | play | Composition: 11 sections, two TIA arps, cut automation, `gateOf`. |
| `15-house-rave.js` | 120 | — | 26 | 90 | loop | Jazz house/rave: four-on-floor, Fmaj9–Dm9–C6/9, clav/acid/hoover. |
| `16-minimal-dub.js` | 120 | — | 13 | 47 | loop | Minimal dub techno: Am9→Bbmaj9, muted 4/4, offbeat stab, sub ≤80. |
| `17-halfstep-dub.js` | 104 | — | 16 | 65 | loop | Burial-leaning halfstep: shuffled hats, Dm9→Bbmaj9, vowel pad. |
| `17-halfstep-dub-v2.js` | 104 | — | 17 | 90 | loop | Version 17 with audible Moog note/arp and `pad.fb`. |
| `17-halfstep-dub-v3.js` | 104 | 112 | 17 | 92 | play | Composition: 8 sections, timeline, cut automation, constant levels. |
| `18-khmer-dub.js` | 122 | 64 | 19 | 149 | timeline | Dub techno + 18 Khmer channels, one shared delay/reverb bus. |
| `18-khmer-dub-v2.js` | 122 | 192 | 19 | 151 | play | 16 sections, group gates (skor/sampho/chhing), 19 automation lanes. |
| `18-khmer-dub-v3.js` | 122 | 144 | 19 | 151 | play | Compressed v2: first 64 bars kept, two climaxes, shorter tail. |
| `18-khmer-dub-v4.js` | 122 | 144 | 20 | 166 | play | v3 with DEEP: chhing off, Moog arp2, deep bass, higher cutoffs. |
| `18-khmer-dub-v5.js` | 122 | 144 | 20 | 166 | play | v4 dump applied; DEEP 2A + DEEP 2 + DEEP 3 (no kick/hats/rim/Khmer perc; arps/shaker/bass fade), stab carries into OUTRO. |
| `19-hypnotic-trance.js` | 138 | — | 11 | 6 | loop | Compact fat trance: one note row, rolling bass, distort, supersaw stab. |
| `20-deep-dark-trance.js` | 140 | — | 10 | 6 | loop | Deep dark trance built from the reference recipes. |
| `21-dark-trance.js` | 140 | — | 12 | 6 | loop | Dark trance with intentional dissonance. |
| `22-dark-trance-160.js` | 160 | 72 | 13 | 66 | song | E-phrygian dark trance: gabber accent, psy bass, acid, supersaw, Kafka granular. |
| `22-dark-trance-160-v2.js` | 160 | 96 | 18 | 92 | play | Melodies from the trance examples: rolling bass, arp, pluck, strings, lead. |
| `23-black-room.js` | 132 | 192 | 15 | 71 | play | Berlin techno: uzu bd + click attack, rumble in sidechained reverb, 7 sections. |
| `24-saw-partials-ramp.js` | 120 | 208 | 16 | 83 | play | Hard-techno ramp: saw partials, ducked kick bus, 12 sections, relative/absolute automation. |
| `25-schranz-beton.js` | 150 | 178 | 11 | 50 | play | Schranz: kick + rumble, three drives, 909 ride switch, saw-stab hook, DJ form with gaps. |
| `25-schranz-beton-v2.js` | 150 | 178 | 12 | 62 | play | v2 synth-as-percussion: static detuned rave stab in the drive grid, short saw bass pulse, no melody; kick ducks bass+rumble. |
| `25-schranz-beton-v3.js` | 150 | 178 | 18 | 88 | play | v3 canon kit: 909 kick/ride/tom/clap/rim, wet rumble ducked with a 120 ms release, industrial hits, dark noise bed, sparse spoken-digit voice. |

Style notes: `docs/techno/README.en.md`.
Schranz notes: `docs/schranz/README.en.md`.

## Thai — `tracks/thai/`

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `01-piphat.js` | 100 | — | 1 | 40 | loop | Thai Drummer helper: taphon nathap prop kai (sam/song/diao), ching-chap, klong thad, khong wong circles, ranat ek/thum heterophony. |

## Trip-hop — `tracks/trip-hop/`

| File | BPM | Bars | Layers | Sliders | Transport | Description |
|---|---:|---:|---:|---:|---|---|
| `01-acid-jazz.js` | 84 | — | 17 | 73 | loop | Acid-jazz breaks: quarter/ninth pads, Rhodes, upright bass, swing. |
| `02-acid-jazz-v2.js` | 82 | 96 | 27 | 107 | song | Composition: 11 sections, two Moog lines, tablas, scenes/mutes. |
| `02-acid-jazz-v3.js` | 82 | 88 | 25 | 95 | play | 4:18 composition on current standard: TIMELINE, 0/1 gates, 8 sections. |
| `04-crate-changes.js` | 90 | 64 | 8 | 21 | play | Jazzy breaks in Bb minor on crate drums + GM Rhodes + acoustic bass; every event written to a bar. Bbm9 \| Fm9, two frozen 8-bar melodies on triangle/FM. |
| `04-crate-changes-v2.js` | 90 | 64 | 5 | 13 | play | Same notes and form as 04, the whole kit as one 4-bar step grid (one drum bus instead of per-drum faders). |
| `05-rhodes-changes.js` | 90 | 96 | 10 | 22 | play | Acid jazz on the crate-changes sound with Chick Corea harmony: Cm9 \| Amaj9 \| Fm11 \| Ebmaj9 (chromatic mediant, no dominants). Rhodes head + two Rhodes solo phrases, native AUTOMATION on chord/solo/hat cutoffs. |

Style notes: `docs/trip-hop/README.en.md`.

## Notes on the catalog

- Older tracks have no `TIMELINE`; they are hands-on loops. Their "form" is
  whatever you play with the switches.
- `song` is the previous transport (LOOP / SONG only). New tracks use `play`
  with LOOP / SONG / HOLD and `holdBar`.
- `timeline` means a native `TIMELINE` table without the LOOP/SONG/HOLD
  transport. It still supports section clicks and automation.
- Slider counts include global sliders, not only the `instruments` tree. A few
  files put several sliders on one line, so `verify` can print slightly fewer
  (`23-black-room.js`: 71 calls, `verify` 68).
- For check numbers and known failures, see `docs/CHECKS.md`.
