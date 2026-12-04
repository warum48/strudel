# Video extraction batch: 2026-12-04

Four videos from Vadim's list. Method: `docs/VIDEO-RECOVERY-PLAYBOOK.md` plus
`tools/video-probes/fetch_section_frames.sh` for bounded segments. Every result
is a **playable Strudel track** with a relative `TIMELINE`; section changes are
hard gates, small knob moves are section-anchored `AUTOMATION`.

No commits/pushes were made in this batch.

| Source | Video | Segment used | Result |
|---|---|---|---|
| `B3uipUg5zj4` | matt estela, "strudel liquid DnB" | 0:00-1:19 (whole video) | `tracks/refs/03-roller-reese.js` |
| `jpi5ANCD2VI` | Iganu music, "How to make STRUDEL jams actually sound good" | 8:19-8:32 | `tracks/refs/02-fm-sine-819.js` |
| `Z2_oFD9DMd0` | Switch Angel, "Coding Drum and Bass music like It's the year 3000" | chapter "Building the drum and bass", 2:50-7:00 | `tracks/refs/04-seventy-severe.js` |
| `W24pteoigXk` | DJ_Dave, "My process making my track Hard Refresh" | 0:00-1:24; chapter "Vocal samples" 0:42-0:53 was decisive | `tracks/refs/05-heartbeat-chops.js` |

## 1. `B3uipUg5zj4` — liquid DnB

- Video code was also published at <https://tinyurl.com/jungleroller>, which
  removed the OCR guesswork. The video adds a Rhodes arp to that source code.
- BPM 160, `setcpm(160/4)`, E minor / sus13.
- Source arrangement is `arrange([7, break3], [1, break1], [3, break3], [1, break2])`.
  It is kept as the spine of a 32-bar track and repeated once with an intro and
  an outro: `INTRO → ROLL A → AMEN CUT → ROLL B → SESAME CUT → ROLL C →
  AMEN CUT 2 → ROLL D → SESAME CUT 2 → OUTRO`.
- Break selection is a section change (different sample/scrub), so it is a
  timeline gate. Riffin cutoff, bass cutoff/drive, pad cutoff/phaser are
  automation, anchored to section names.
- Original samples are still loaded: `github:yaxu/clean-breaks`, the Freesound
  reese preview and the Freesound rhodes preview. Both URLs returned HTTP 200.
- `chord(...).voicing().arp(...)` from the video was replaced by explicit
  `ARP_A` notes so the node tools can check the pitches. The original call is
  kept as a comment in the track.

## 2. `jpi5ANCD2VI` — "best sound" at 8:19

- The timestamp refers to 8:19, not 8-19 minutes. At that point the tutorial is
  building a sound from a single sine voice, not a supersaw.
- Recovered at frame f520 (8:29):
  `n("<0 - -9 7 <8 9>>*8").s("sin").scale("c:minor").transpose(0)` with
  `attack slider(0,0,1)`, `decay slider(0.854,0,1)`, `sustain slider(0.611,0,1)`,
  `lpf(600)`, `lpenv(sine.range(-5,5).slow(32))`,
  `room(sine.range(0,1.5).slow(17)).rsize(5)`, `delay(1)`,
  `fm(slider(2.075,0,5)).fmwave("square").fmattack(0.3)`.
- The release value is hidden by the fixed panel at the right edge; set to 0.5
  and marked as a guess in the track header.
- Scale degrees are written as explicit C-minor notes (`c4, ab2, c5, d5, eb5`)
  because `.scale()` is not registered in the local node verifier.
- 32-bar form: `SEED → ADSR → FILTER → SPACE → FM → OUTRO`. The note pattern
  never changes; new material (sub, hats, pad) is a section gate, while cutoff,
  envelope, FM depth and delay are section-relative automation.
- The user's "trance voice chops" note belongs to the fourth video, not this
  one. No vocal chops are used here: this is an electronic FM/sine patch.

## 3. `Z2_oFD9DMd0` — "170 Severe" by Switch Angel

- 170 BPM, `setCpm(170/4)`, G phrygian. The chapter runs 2:50-7:00; the code
  changes inside it are slow (bass first, kick later, then ducking/acid moves).
- Recovered bass at 2:50:
  `n("<0 1 7 0 1 15 0 1 7 1>*8").sub(14).sc().s("supersaw").unison(4)`
  `.detune(rand).wt(.5).dist("2.5:.6").acidenv(slider(.415)).lpq(6).lpd(.6).room(0).o(3)`.
  `crush(4)` and `fm(1).fmh(2.02)` stayed commented in the stream.
- Kick appears around 3:50 as `s("dbd").beat("0,10",16)`; by 4:20 it has
  `.duck(3)` and the bass has `.rib(0,1/4)` with `acidenv ~0.3`.
- Local substitutions: `dbd` → muffled 909 `bd`; `unison(4)` → `unison(2)` for
  CPU; `sc()` and `rib(0,1/4)` documented but not invented. Switch Angel's
  `acidenv` helper is inlined verbatim from her `prebake.strudel`.
- 48-bar form: `BASS ONLY → KICK IN → ACID MOVE → DUCK → ROLL → OUTRO`.
  Kick/hats are section gates; acid depth, bass cutoff/drive and duck depth are
  section-anchored automation.
- Playable result: `tracks/refs/04-seventy-severe.js`. `verify`, `gains`,
  `tension` and `cpu` (11 worklets/bar = 8/s) pass. The track was written while
  another editor was active in the repo; it was checked here, not overwritten.

## 4. `W24pteoigXk` — "Heartbeat" voice chops

- Video duration is 84 s. `yt-dlp --dump-single-json` exposed four chapters:
  `Code setup and patterns` 0-21, `Drum and bass instruments` 21-42,
  `Vocal samples` 42-53, `Live performance workflow` 53-84. The third chapter
  is the one with the "trance voice chops" the note referred to.
- The first pass sampled the whole video at 4 s intervals, which only showed
  the top of the file (`setCps(150/60/4)`, `Structures`, `PG`, `beat` 0→2).
  Re-extracting 21-42 and 42-53 with a vertical crop (`crop=480:494:0:360`)
  recovered the rest of the patch.
- Recovered material:
  - `tech:5` drums with `pick(Structures, beat)` (three 16-step structures);
  - two RolandTR808 hat voices, `breaks165` chopped to 16 via `loopAt(1)`,
    and a `psr:[2|12|24|25]` glitch lane;
  - F#/C#/D/A bassline `f#3@8 c#3@3 d3@5 a3@8 ...`, square+sawtooth,
    `lpf(mouseX.segment(4).range(350,2000))`;
  - `VOXCHOP1`: `heartbeat:0` pitched `g#1`, `slice(8, '<5 6>'.fast(2))`,
    `chop(32).cut(1).loopAt(4)`, gain `<0.6 1.6>`, `lpf(slider(600,600,4000))`;
  - `VOXCHOP2`: `heartbeat:<1 0>`, `striate('<2 4>')`, `ply('[4|8]'.fast(8))`,
    `note('a1')`, `phaser(8).room(2)`, `cut(1).clip(1)`,
    `lpf(slider(5000,600,5000)).postgain(1.75)`.
- `heartbeat` is not present in `github:algorave-dave/samples` (`strudel.json`
  has `cocaina`, `overgame`, `ecotone`, `technologic`, `forget`, `whatuneed`,
  `failsafe`) nor in Dirt Samples. It was replaced by DJ_Dave's own
  `failsafe/CHOPS.wav` and `BG_VOX.wav`, keeping the whole slice/chop/striate
  treatment. `pick()` is also unavailable locally: the three structures became
  three mode-gated lanes, and `mouseX` became a cutoff slider.
- 32-bar form: `INTRO 4 → DRUMS 8 → VOX A 8 → VOX B 8 → PEAK 2 → OUTRO 2`.
  Drum/hat/PSR/vox entries are section gates; break cutoff, bass cutoff,
  both vocal cutoffs and chop B's phaser are section-anchored automation.
  The source's live `beat` 0/1/2 switch is kept as the `mode` slider.
- `verify` (39 hits/bar, 25 sliders), `gains`, `tension`, `cpu` (0 worklets/s)
  and `modes` pass. Mix snapshots: VOX A sits under the break at bar 14,
  VOX B and PSR enter at bar 24, VOX B leads at PEAK, and OUTRO keeps only
  bass + chop B + pad.
