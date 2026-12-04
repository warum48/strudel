# Status metrics archive — 2026-12-04

Archived from a bloated `status.md` during a token-optimization pass. Detailed
per-track verification numbers and the full done list. Read only when auditing a
specific track; `status.md` now keeps the summary.

## Per-track key metrics (as of 2026-12-04)

- `npm run verify` — 35 tracks load and run, 0 errors.
- breakcore/01 (both variants): verify ok, tension clean, gains silent, cpu ≤20/bar, modes 5/5, live ok.
- breakcore/02: verify ok (20 tracks, 78 sliders), tension clean, gains silent, doubles no collisions, cpu ≤19/bar (16/s), modes 5/5, live eval ok.
- techno/17-halfstep-dub: verify ok (16 tracks, 65 sliders), tension clean, gains silent, modes 4/4, latch bar 8, cpu 6/bar (3/s), doubles no collisions, live ok.
- techno/17-halfstep-dub-v2: verify ok (17 tracks, 90 sliders), separate low `Moog note`, arp pace 4–16, pad.fb regulator, `@scenes` intro/theme, tension clean, gains silent, modes 4/4, latch bar 8, cpu 10/bar (4/s), live ok. v1 untouched.
- idm/01-splinter: verify ok (33 tracks, 193 sliders, 130 hits/bar), tension clean (140 deliberate tritones under `@dark`), modes 8/8, mutate/fill, latch bar 8, gains silent, doubles no collisions, cpu 25–28 worklets/bar for modes 0–3 (14–16/s), live ok.
- khmer/01-sathukar: verify ok (27 tracks, 83 sliders, 49 hits/bar), tension clean (96 tritones), modes 4/4, latch bar 8, gains silent, doubles no collisions, cpu 4/bar (1/s), live ok.
- khmer/02-skors: verify ok (16 tracks, 86 sliders, 106 hits/bar), tension clean (132 tritones), modes 4/4, latch bar 8, gains silent, doubles no collisions, cpu 0/bar (samples only), live ok.
- khmer/03-skors-ritual: verify ok (11 tracks, 58 sliders, 40 hits/bar), tension clean (35 tritones), modes 4/4, latch bar 8, gains silent, doubles no collisions, cpu 0/bar, live ok.
- khmer/04-confluence: verify ok (16 tracks, 79 sliders, 137 hits/bar), tension clean (13 tritones), modes 4/4, latch bar 8, gains silent, doubles no collisions, cpu 0/bar (16/bar, 7/s with acid), live ok.
- psytrance/03-forest-spore: verify ok (18 tracks, 86 sliders), gains silent, cpu 16 worklets/bar (10/s), doubles no collisions, levels lead above pad at DROP, modes/latch N/A.
- techno/18-khmer-dub: verify ok (19 tracks, 149 sliders, 111 hits on INTRO), tension clean, modes 4/4, latch bar 8, gains silent, doubles no collisions, cpu 0 on INTRO / 15 per bar (8/s) in DUB, live ok; panel timeline e2e: 5 sections, native gains at bar 8 = 0.36, add-section writes TIMELINE, 35 MIXER rows with M/S; 18 G group-mute buttons; ruler seek works.
- Panel scenes e2e (headless Chromium): title `STRUDEL EXTENSION`, v2 90 knobs; Intro applies 19/19 values, Theme 22/22, Export reports 90, Import applies 2.
- `npm run tension` — dnb/01 clean; dnb/02 clean with 62 intentional tritones; dnb/02-v2 clean with 112; techno/16, 17 and 17-v2 clean.
- `npm run live` — dnb/01, dnb/02, dnb/02-v2, techno/16, techno/17 and techno/17-v2 evaluate and play in strudel.cc.
- Sample button (browser e2e): techno/15 = 27 files, dnb/02-v2 = 98, techno/16 = 45; all `SAMPLES ✓`.

## Full done list (pre-optimization)

- techno/01–17, including 12-slowtrap-v3, 13-gabber-v3, 14-acid-jazz, 15-house-rave, 16-minimal-dub, 17-halfstep-dub and 17-halfstep-dub-v2.
- dnb/01-atmospheric-jungle; dnb/02-dark-techstep.
- breakcore/01-rinse + 01-rinse-slices (174 BPM); breakcore/02-stems-hardcore (200 BPM).
- idm/01-splinter (136 BPM).
- khmer/01-sathukar, 02-skors, 03-skors-ritual, 04-confluence.
- techno/18-khmer-dub (122 BPM).
- psytrance/03-forest-spore (150 BPM).
- Web panel: momentary pads, mute buttons, docs/breakcore + docs/idm + docs/khmer.
- docs/bigbeat playbook + references; README index and per-track notes.

## Per-track long descriptions (pre-optimization)

Copied verbatim from the old `status.md` for reference:

breakcore/01 exists in two variants (chop 4/8/16/32; 16th fragments with no pitch
shift). breakcore/02 is 200 BPM stems/gabber in F phrygian: parallel dry/wet kick
(909 + saturated band + noise click), metal ring from a tuned feedback delay,
synthesized noise textures with LFO filters (no wind/noise/pad samples), kick
clean/dist/hard, 5 modes, 4 pads.

idm/01-splinter is 136 BPM glitch/granular IDM: C–Gb–Db–Bb, 33 tracks, 193 sliders,
8 switches, 6 momentary pads, 8 drum modes (glitch/grain/acid/strip/skitter/
shuffle/poly/fracture; 4–7 use every drum layer), mutate/fill rhythm macros,
grain cloud/scan/freeze/edit with a moving padlong/space/wind/noise2 bank,
pitch −24…+12, 8-bit pulse/square + arp, 303 with selective glide, `numbers`
voice (dry/chop/pitch), sub ≤80 + growl + FM rubber, little reverb.

khmer/01-sathukar is 88 BPM pinpeat / percussion: 27 tracks, 83 sliders,
3 switches (scene/mode/harmony), 6 pads, 7-tone scale c–db–eb–f–gb–ab–bb
plus 5-tone skeleton, roneat ek/thung, kong vong/thom, sralai, skor thom,
sampho, chhing, krap, 4 modes (sathukar/pinpeat/boxing/percussion), no samples.

khmer/02-skors is 96 BPM percussion / xylophones: 16 tracks, 86 sliders,
real samples (Dirt-Samples + VSCO 2 CE CC0), xylo/marimba/gong/claves +
taiko/hand/tabla/metal, scenes change rhythm only (all instruments present),
`// @mutes` row under scenes, no pads, no sralai.

khmer/03-skors-ritual is 76 BPM percussion + low xylophone: 11 tracks, 58 sliders,
skor high .33, sampho low .34 / high .28 / ghost .23, chhing .23 / open .21,
krap .19, fills .18, kong thom .22, roneat low .24; low xylo only, no high
xylo/sralai, rhythm-only scenes, `// @mutes` row, fifth/axis gong latched 8 bars,
no pads.

khmer/04-confluence is 108 BPM mix of 01–03: 16 tracks, 79 sliders, 12 rhythm
scenes, percussion/gongs without melodic xylophones, acid bass + arp with
`pace` 4…32, `verb` up to 1.2, `verbSize` up to 16, mutes, no pads.

techno/18-khmer-dub is 122 BPM dub techno + Khmer percussion: 19 tracks (30
percussion channels in one bus), 149 sliders, Fm9→Abmaj9→Dbmaj9→Gbmaj9,
full dub set + Moog lead/arp, 18 Khmer drums through shared delay/reverb,
native `TIMELINE` 5 sections / 64 bars, APPLY/LOOP/STOP, contiguous sections,
click ruler to seek, no melodic Khmer lines.

experimental/01-complex-bass is 160 BPM Buchla-style complex bass: 5 WT+FM
pairs (10 oscillators), 5 LFOs, hardcore kick, drone/dirt, 12 riffs, per-bass
oct/pace, 18 tracks, 206 sliders, dark wavetables, FM/AM/waveshaping/ducking,
modes clean/grit/fold/scream.

Big beat: `tracks/bigbeat/01-acid-breaks.js` (v1) and `02-acid-breaks-v2.js`
(crush 12 bits, louder synth, STOP cue; 17 lanes, 28 sliders), 125 BPM, C minor,
72 bars, 8 sections + 1-bar STOP. H-013 confirmed, gates green.
