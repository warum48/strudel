# IDM Drummer 01 - documentation

File: `idm-drummer-140.js` (140 BPM, 96 bars, native arrange). The same text is in the header
comments of the file, so the file is self-explanatory.

A generative electronic drummer. Nothing is written note by note: every bar is generated from
the sliders. All sounds are synthesized in code (no samples): **6 kicks, 8 snares / rim knocks,
12 clicks = 26 voices**.

The same sliders + `seed` + section always give the same drums (deterministic hash, no
`Math.random`), so a bar sounds identical on every replay.

## 1. The grid

One bar = 16 steps (16th notes), numbered 0..15. Each step has a second slot (the 32nd after
it), so the bar has 32 grid slots: `i = 0..31`, `step = i >> 1`, `half = i & 1`.

```
step:   0   1   2   3 | 4   5   6   7 | 8   9  10  11 | 12  13  14  15
beat:  [1]  .   &   . |[2]  .   &   . |[3]  .   &   . | [4]  .   &   .
                      snare           (kick DnB at 10)  snare
```

## 2. Priority layers

A higher layer is **more certain** and is **re-rolled less often**. `block` = number of bars
for which a layer keeps its random answer.

| | L0 | L1 | L2 | L3 |
|---|---|---|---|---|
| **Kick** | step 0 (beat 1) | step 10 (drum & bass), block 4 | steps 7, 8, 14 (garage), block 2 | steps 1 2 3 4 5 6 9 11 12 13 15, every bar |
| **Snare** | steps 4, 12 (beats 2, 4) | steps 7, 9, 14, 15, block 4 | steps 2, 3, 5, 6, 11, 13, block 2 | steps 0 1 8 10 + 32nd drags before beats 2 / 4, every bar |
| **Click** | steps 6, 14 (off-beat 8ths), block 8 | steps 2, 10, 8, block 4 | odd 16ths, block 2 | every 32nd half slot, every bar |

The weight (0..1) of each step is in the `KICK`, `SNARE`, `CLICK` tables in the file.

### Beat-1 kick and the anchors

- **Kick L0** always plays on bar 1 of every 4-bar phrase. On bars 2-4 it plays with
  probability `anchor` (default 1 = every bar). It is never dropped by chaos, never moved by
  swing / micro timing and never ratcheted.
- **Snare L0** is always on, except a rare drop-out of `0.12 * chaos^2` (at most 12 % at chaos 1).
- **Click L0** is a normal layer (presence x weight), so a silent click slider stays silent.

## 3. How one slot is decided

1. `e = clamp(dens x instrument density x scene gate)`, 0..1.
2. For layers L2 and L3, `e` is multiplied by `0.6 + 0.8 x ghost`.
3. Fills: in the last bar of a 4-bar phrase and of an 8-bar phrase, `fill` adds `0.35 x fill`
   to `e` for layers L1..L3 (both stack on bar 8); steps 8..15 get the full boost, steps 0..7 half.
4. `presence = smoothstep(t, t + 0.3, e)`: 0 below the layer threshold `t`, 1 at `t + 0.3`.

| threshold t | L0 | L1 | L2 | L3 |
|---|---|---|---|---|
| kick | - | 0.18 + 0.30 x feel | 0.40 - 0.25 x feel | 0.65 |
| snare | - | 0.28 | 0.52 | 0.78 |
| click | 0.05 | 0.20 | 0.40 | 0.60 |

   `feel` = 0: the drum & bass spot appears first; `feel` = 1: the garage spots come first.
5. A layer fires when `hash(seed, salt, layer, block, slot) < presence x weight`. Because the
   hash uses the **block**, a layer keeps the same answer for its whole period (L1 4 bars,
   L2 2 bars, L3 1 bar). The important hits are stable and predictable, the lower ones wander.
6. The first layer that fires wins. Kick, snare and click are decided independently, so they
   can sound in the same slot.

## 4. Chaos

- `chaos = 0`: fully static groove (only the block re-rolls remain).
- **Drop-outs**, fresh every bar: a fired L1 hit is removed with probability `0.15 x chaos`,
  a fired L2 hit with `0.30 x chaos`. L3 is not dropped.
- **Fresh extras**, every bar: where L2 / L3 did not fire, an extra hit appears with probability
  `0.3 x chaos^2 x weight x presence`.
- **Velocity jitter**: `+-0.2 x (0.3 + chaos)` on every hit.
- Layer velocities: L0 1.0, L1 0.85, L2 0.70, L3 0.55.

## 5. Ratchets, swing, micro timing

- **Ratchet** (a hit repeated 2..4 times inside one step, whole steps only):
  probability = `ratchet x kind factor x scene factor x (0.3 + 0.7 x chaos [+ 0.5 x fill on bar 4])`.
  Kind factor: click 1.0, snare ghosts 0.7, snare L0 0.25, kick L1..L3 0.15, kick L0 0.
  Clicks decrescendo (-18 % per repeat), the others crescendo.
- **Swing**: odd 16th steps of layers L1..L3 are delayed by `round(swing x 3)` quarter-slots.
- **Micro timing**: with probability `micro` a hit of layers L1..L3 is delayed by 1..3
  quarter-slots (not when ratcheted).
- A quarter-slot is 1/128 bar = **13.4 ms at 140 BPM**, so the maximum shift is about 40 ms,
  **always late** (a synth note cannot be placed earlier inside its slot). Layer-0 anchors
  are never shifted.

## 6. Which voice plays

- **Kick** weights: k1 1, k2 0.7v, k3 0.5v, k4 0.6v, k5 0.5v, k6 0.4v (`v` = `kick_var`).
  L0 keeps one kick for 4 bars, L1 for 2 bars, L2 / L3 are chosen per hit.
- **Snare**: L0 chooses from the main pool `s1 s3 s5 s7` (s1 weight 1, the others
  0.8 x `snare_var`), one per 4 bars per beat. Ghosts (L1..L3) choose from `s2 s4 s8 s6 s3`
  (s2 weight 1, others 0.8 x `snare_var`); L1 changes every 2 bars, L2 / L3 per hit.
- **Click**: 12 clicks sit on one axis, dry noise ticks (0) to tonal / FM blips (1):
  `c1 0.0, c4 0.1, c7 0.15, c8 0.2, c11 0.3, c3 0.4, c12 0.5, c2 0.6, c6 0.7, c5 0.8, c10 0.9, c9 1.0`.
  `click_set` picks the position; weight = `exp(-((pos - set) / width)^2)` with
  `width = 0.12 + 0.6 x click_var` (variety 0 = a narrow family, 1 = nearly all twelve).

## 7. The 26 voices

Pitches are MIDI notes. Every voice is 1..3 layered oscillators / noises. A pitch envelope drops
a tone onto its note (this is what makes a kick a kick).

**Kicks** (muffled by default, low pass):

| id | name | recipe |
|---|---|---|
| k1 | Deep | sine 55 Hz, 14 st drop in 50 ms, 0.42 s, low pass 520 Hz - the main kick |
| k2 | Punch | sine 65 Hz, 22 st drop in 30 ms, 0.22 s + 6 ms noise click (highpass 3.2 kHz) |
| k3 | Sub blip | sine 49 Hz, 4 st drop, 0.16 s, low pass 400 Hz |
| k4 | FM thump | sine 58 Hz with FM (ratio 1.5, index 2.5 decaying in 60 ms), 0.2 s |
| k5 | Knock | triangle 123 Hz, 26 st drop in 25 ms, 0.09 s + 10 ms band noise - a kick-like rim knock |
| k6 | Hollow | sine 82 Hz, 12 st drop in 60 ms, 0.3 s, low pass 280 Hz |

**Snares** (electronic, not 909):

| id | name | recipe |
|---|---|---|
| s1 | Body | sine 185 Hz + band noise 2.8 kHz (0.13 / 0.17 s) - the plain electronic snare |
| s2 | Rim knock | two triangles 1150 and 1730 Hz (inharmonic) + 4 ms noise click - electronic rim tap |
| s3 | Thump | sine 156 Hz, 20 st drop in 30 ms + a little band noise - a snare that is almost a kick |
| s4 | Snap | band-passed noise 3.2 kHz, Q 5, 0.07 s |
| s5 | Clank | FM sine 233 Hz (ratio 2.76, index 4.2) + hi-passed noise - metallic |
| s6 | Hiss | noise band 1.2..9 kHz, 0.14 s - gated white-noise burst |
| s7 | Tom knock | triangle 220 Hz, 12 st drop in 60 ms + tiny click |
| s8 | Ping | FM sine 2.4 kHz (ratio 2) + 3 ms noise tick |

**Clicks** (4..50 ms; "random" = varies per hit):

| id | name | recipe |
|---|---|---|
| c1 | Impulse | noise, highpass 9 kHz, 4 ms |
| c2 | Hi blip | sine 6.5..9.5 kHz (random), 6 ms |
| c3 | Square blip | square 0.9..1.8 kHz (random), low pass 4.5 kHz, 12 ms |
| c4 | Pop | band noise 1.5..3.5 kHz (random), Q 9, 12 ms |
| c5 | FM glitch | FM (ratio 3.7, index 8), notes 84..95 (random), 20 ms |
| c6 | Zap | sine falling 40 st in 15 ms, 30 ms |
| c7 | Dust | crackle noise, highpass 3 kHz, 12 ms |
| c8 | Dull tick | pink noise, low pass 1.4 kHz, 10 ms |
| c9 | Tonal blip | triangle on a pentatonic scale (0 2 4 7 9) from note 76, sometimes +12, 50 ms |
| c10 | Metal tick | FM (ratio 5.43, index 5), notes 88..93, 25 ms |
| c11 | Brown tick | brown noise, highpass 250 Hz, 20 ms |
| c12 | PWM blip | pulse width 0.1, notes 80..86, low pass 6 kHz, 20 ms |

Per-voice sliders: `vol` (gain), `tune` (semitones, 12 = original; moves only the tonal layers,
noise layers keep their filters), `dec` (decay multiplier, 1 = original).

## 8. Sliders (`brain.pattern.*`)

| slider | range (default) | meaning |
|---|---|---|
| master | 0..1.5 (0.8) | output gain of the whole drummer |
| dens | 0..1 (0.55) | master density, how busy the groove is |
| kick / snare / click | 0..1.5 (1) | per-instrument density multiplier, 0 = off. The product with `dens` is clamped to 1, so values above 1 only compensate a low `dens` |
| chaos | 0..1 (0.25) | unpredictability (section 4) |
| feel | 0..1 (0) | 0 = drum & bass priority, 1 = garage priority |
| anchor | 0..1 (1) | chance of the beat-1 kick on bars 2..4 of a phrase (bar 1 always) |
| ghost | 0..1 (0.5) | how readily the quiet layers L2 / L3 appear (x0.6 .. x1.4) |
| fill | 0..1 (0.4) | strength of the fills at the end of 4 and 8 bar phrases |
| ratchet | 0..1 (0.2) | amount of 2..4x repeats |
| swing | 0..1 (0) | delay of odd 16ths of layers L1..L3, up to ~40 ms |
| micro | 0..1 (0.15) | chance of a small late shift of L1..L3 hits |
| seed | 0..64 (7) | integer; changes every random draw = a different drummer |
| kick_var, snare_var | 0..1 (0.4 / 0.5) | how many different kicks / snares are used |
| click_set | 0..1 (0.4) | position on the click axis (dry ticks ... tonal / FM) |
| click_var | 0..1 (0.4) | how wide a family of clicks is mixed |
| width | 0..1 (0.5) | stereo spread of snares (+-0.25 x width) and clicks (+-0.8 x width); the kick stays center |
| rev_snare, rev_click | 0..1 (0.12 / 0.08) | reverb send; kicks are dry |
| fx.reverb.size | 1..8 (2) | shared room size |
| per voice: vol / tune / dec | 0..1.6 (1) / 0..24 (12) / 0.3..3 (1) | see section 7 |

Panel presets (`UI.scenes`): `dnb`, `garage`, `broken`, `sparse`, `clickstorm`.

## 9. Form, sections, automation

96 bars in 8 sections. Every section has its own `salt` number mixed into every hash, so each
section plays a different pattern, and a few multipliers: `d` density, `k` / `s` / `c`
instrument gates, `chaos`, `rat` ratchet, `feel_add` (added to `feel`, clamped 0..1).

| section | bars | multipliers |
|---|---|---|
| INTRO | 8 | d 0.45, snare 0.4, chaos 0.5 |
| BUILD | 16 | d 0.8, chaos 0.8 |
| DNB | 16 | feel forced to 0 |
| GARAGE | 16 | d 0.95, feel forced to 1 |
| BROKEN | 16 | d 1.1, chaos 1.3, ratchet 1.4 |
| STORM | 8 | d 1.2, kick 0.4, snare 0.6, click 1.5, chaos 1.4, ratchet 2 |
| PEAK | 16 | d 1.2, snare 1.1, click 1.2, chaos 1.1, ratchet 1.3 |
| OUTRO | 8 | d 0.5, snare 0.5, click 0.7, chaos 0.4 |

`AUTOMATION` multiplies the sliders along the form: `dens` BUILD x0.7 -> x1.15, eases to x1 at
PEAK, x1.1 at the end of PEAK, x0.8 in OUTRO; `chaos` BROKEN x0.7 -> x1.3, STORM x1.2,
PEAK x1 -> x1.4, OUTRO x0.5. Bar counting restarts at 0 inside every section (`arrange`); all
sections are multiples of 8 bars, so the 4 / 8 bar phrase logic stays aligned.

## 10. What it looks like

Real output of the generator (`K` row = kick, `S` = snare, `c` = click; 16 steps per bar in
groups of 4 = beats; 32nd half slots are not shown). `dens` is the effective density of each
instrument:

```
DNB-ish (dens .55, chaos .15, feel 0)
  bar 0  K K... .... ..K. ..K.   S .... S..S .S.. S.S.   c ..cc ..c. .ccc ..c. 
  bar 1  K K... .... ..K. ..K.   S .... S..S .S.. S.S.   c ..cc ..c. .ccc ..c. 
  bar 2  K K... .... ..K. ..K.   S .... S..S .S.S S.S.   c ..c. .cc. ..c. ..c. 
  bar 3  K K... ...K ..K. ..K.   S .... S..S .S.S S.S.   c ..c. .cc. ..cc ..c. 
  bar 4  K K... .... K.K. ....   S .... S..S .... S.S.   c ..c. ..c. .cc. ..c. 
  bar 5  K K... .... K.K. ....   S .... S..S .... S.S.   c ..c. ..c. .cc. ..c. 
  bar 6  K K... ...K ..K. ....   S .... S..S .... S.S.   c ..cc ..c. .cc. .cc. 
  bar 7  K K... ...K .KK. .KK.   S ..S. S..S ..S. SSS.   c ..cc .ccc .cc. .ccc 
GARAGE-ish (dens .55, chaos .2, feel 1)
  bar 0  K K... ...K K... ..K.   S .... S..S .S.. S.S.   c ..cc ..c. .ccc ..c. 
  bar 1  K K... ...K K... ..K.   S .... S..S .S.. S.S.   c ..cc ..c. .ccc ..c. 
  bar 2  K K... ...K .... ..K.   S .... S..S .S.S S.S.   c ..c. .cc. .... ..c. 
  bar 3  K K... ...K ..K. ..K.   S .... S..S .S.S S.S.   c ..c. .cc. ..cc ..c. 
  bar 4  K K... ...K K.K. ..K.   S .... S..S .... S.S.   c ..c. ..c. .cc. ..c. 
  bar 5  K K... ...K K.K. ..K.   S .... S..S .... S.S.   c ..c. ..c. .cc. ..c. 
  bar 6  K K... ...K ..K. ..K.   S .... S..S .... S.S.   c ..cc ..c. .cc. .cc. 
  bar 7  K K... ...K .KK. .KK.   S ..S. S..S ..S. SSS.   c ..cc .ccc .cc. .c.c 
BROKEN (dens .85, chaos .65, feel .5)
  bar 0  K K... KKKK K.KK .KKK   S ...S SS.S .S.S SSS.   c ..cc .... .ccc .cc. 
  bar 1  K K..K ..KK K.KK .KKK   S ...S SS.S .S.S SSS.   c ..cc ..cc ..cc ..c. 
  bar 2  K K.K. ..KK ..K. ...K   S ..SS S..S .S.S SSS.   c .... .cc. ...c ..c. 
  bar 3  K KKK. .KKK ..K. .KKK   S ..SS S..S .S.S S.S.   c .ccc .cc. .ccc ..c. 
  bar 4  K K... .K.. K.K. ..KK   S ..S. SSSS ...S S.S.   c ..c. ..c. .cc. .cc. 
  bar 5  K K.KK ...K K... KKK.   S ..SS SSSS ...S S...   c ..c. ..cc .ccc ..c. 
  bar 6  K K..K .KKK .KKK ..K.   S .... ...S .... SSS.   c ..cc .ccc .ccc .cc. 
  bar 7  K K.KK ..KK .KKK .KK.   S .SS. S.SS S.S. SSS.   c ..cc .ccc .cc. .c.c
```

Beat 1 always has a kick; steps 4 and 12 always have a snare; L1 stays for 4 bars, L2 for 2,
L3 changes every bar.

## 11. Engine notes and limits

- The pattern is built with `m('1*32')` (mini-notation only through `m(...)`); `squeezeJoin`
  places ratchets and delayed hits inside their slot; `stack` layers the oscillator and noise of a voice.
- Hits use the `clip` control so a decay is not cut by the short slot length.
- No worklet-heavy controls (`crush`, `coarse`, `distort`, `shape`, `phaser`, ...). Measured:
  up to about 35 events per second at the busiest bar, each 1..3 oscillators.
- **Not verified by ear and not level-measured** (no render / levels tool was available).
  Typical hit gain 0.2..0.7, loudest single event 0.78, but a kick + snare + click landing
  together can sum above 1: lower `master` or the voice `vol` if the output clips.
- Micro timing is late-only; the grid is 32 slots per bar; slider changes affect the next bars.
- Tuned by editing: the `KICK` / `SNARE` / `CLICK` tables (period, threshold, weights), `VEL`,
  the voice builders (`KICKS`, `SNARES`, `CLICKS`) and the `FORM` list at the bottom.

## 12. Verification done

Pattern logic was tested by running the file in Node on the Strudel core: beat-1 kick in all 96
bars; layer order by density (only beat 1 -> DnB spot -> garage spots -> scattered); `feel`
swaps the priority; block stability (L1 4 bars, L2 2 bars, L3 per bar); snare L0 drop-outs
<= 12 %; click layer order; all 26 voices build valid events and all are used in the form;
no worklet-heavy controls; 35 events/s peak. Check scripts: `idm-drummer-checks/`.
