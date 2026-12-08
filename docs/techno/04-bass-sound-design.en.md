# Techno bass sound design — how a bass gets fat

Part 3 of the techno low-end set: `README.en.md` §3–4 is the Berlin rumble and
the 1–3 note pulse, `03-bass-patterns.en.md` is **what the bass plays**, this file
is **what the bass is made of**.

Evidence tags, same as the other two:

- `[D]` documented in a source linked in §18 (number = which one);
- `[S]` read from the Strudel engine source in this repo;
- `[R]` my reconstruction — I cannot audition audio, so a recipe, not a
  measurement.

Every snippet was extracted from this file and run through `npm run verify` on
the real engine. Root of all examples: **A1** (55 Hz) / **A2** (110 Hz).

## 1. What "fat" actually is

"No single knob makes a bass fat. The weight comes from stacking the right
oscillator content, locking the low end to a clean sub, adding movement with
filters and envelopes, then widening and saturating the upper harmonics without
breaking mono compatibility" `[D][7]`.

Five independent components — you can fail any one of them and the bass is thin:

| component | what you hear | how you get it | what kills it |
|---|---|---|---|
| **fundamental** | weight, chest | clean sine at the root, mono | detune, stereo, HP too high |
| **harmonics** | "the note", audibility | saw/square content, FM, saturation | LPF too low, FM pushing energy up `[D][5]` |
| **transient** | "starts here", punch | click layer, fast filter env | long attack, reverb on the sub |
| **movement** | it is alive | filter env, LFO on position/index | static patch `[D][6]` |
| **phase** | solid vs hollow | mono sub, consistent phase | random-phase unison, low detune `[D][4][7]` |

A bass that reads on a phone and on a club system is the **same five things at
two different frequency ranges**: the phone hears the harmonics, the club hears
the fundamental. If only one of the two exists, the bass "disappears" somewhere.

## 2. The menu: every way to make a bass tone

| family | what it gives | Strudel | notes |
|---|---|---|---|
| subtractive | the baseline: saw/square/pulse + filter | `s('sawtooth').lpf().lpq().lpenv()` | §3 |
| PWM | movement without a filter | `s('pulse').pw().pwrate()` | §3 |
| **FM / PM** | hollow, metallic, growl, bite | `s('sine').fm().fmh()` + 8 ops | §4 |
| **additive / partials** | you draw the spectrum | `s('user').partials([...]).phases([...])` | §5 |
| **wavetable** | motion is the parameter | `s('x').bank('wt_digital').wt()` | §6 |
| unison / detune | width, Reese grind | `s('supersaw').unison().detune()` | §7 |
| **waveshaping** | distortion *as* an oscillator | `distort().distorttype()` | §8 |
| bitcrush / SR | digital grit, aliasing | `crush().coarse()` | §8 |
| formant / vowel | talking bass | `vowel()` | §9 |
| ring mod / AM | inharmonic metal | `tremolo()` at audio rate | §10 |
| pitch envelope | 808 / kick-as-bass | `penv().pdecay()` | §11 |
| noise + resonance | air, click, body | `s('white').lpf().lpq()` | §12 |
| resampling | consistency, "producer" sound | freeze/flatten in a DAW | §13 |
| comb / physical modelling | plucked, tube, metallic | not in Strudel | §13 |

Most "expensive" modern techno basses are **two or three of these stacked**, not
one clever patch: e.g. FM growl + clean sine sub, or wavetable talk + saw body.

## 3. Subtractive is a base, not a sound

A saw through a low-pass is the correct starting point and the least interesting
result. Four knobs turn it into a design decision:

1. **Filter slope.** `ftype(0)` = 12 dB, `ftype(1)` = ladder ("more aggressive"),
   `ftype(2)` = 24 dB `[S]`. The ladder is the one that sounds like a synth and
   not like a plugin.
2. **Filter envelope polarity.** `fanchor(0)` = the env only opens, `.5` =
   bipolar, `1` = only closes `[S]`. Bipolar + high resonance is the "acid
   inhale"; unipolar is the pluck.
3. **Resonance.** `lpq` 5–12 for body, 14–20 for a vocal peak. Above ~20 it
   self-oscillates and eats the fundamental.
4. **Drive inside the filter.** A little `shape(0.2)`/`distort(1.5)` before the
   filter changes which harmonics survive the cutoff.

```js
// the base, with a ladder filter and a bipolar envelope
$: note(m('a1*8')).s('sawtooth').lpf(220).lpq(14).lpenv(6).lpdecay(0.18).ftype(1).fanchor(0.5).clip(0.4).gain(0.3)
```

**PWM** is the free movement: a pulse whose width is modulated gets a slow
"phasey" chorus without any chorus.

```js
$: note(m('a1*8')).s('pulse').pw(m('0.15 0.5 0.85 0.5')).pwrate(0.4).lpf(400).clip(0.5).gain(0.25)
```

## 4. FM — the cheapest way to sound expensive

Two numbers decide everything: the **ratio** (character) and the **index**
(brightness). The index is just the modulator's level `[D][6]`.

| carrier : modulator | components | character |
|---|---|---|
| 1:1 | every harmonic | close to a sawtooth — brass, strings `[D][6]` |
| 1:2 | odd harmonics only | close to a square — hollow, clarinet `[D][6]` |
| 1:3, 1:4 | harmonics with gaps | nasal, organ, vocal `[D][6]` |
| 1:1.41, 1:3.5 | inharmonic sidebands | bells, metal, percussion `[D][6]` |

In Strudel `fmh` is that ratio and `fm` is the index:

```js
// 1:2 — hollow, square-ish; a short index decay keeps it plucky
$: note(m('a1*8')).s('sine').fm(6).fmh(2).fmattack(0.002).fmdecay(0.15).fmsustain(0.3).clip(0.5).gain(0.3)
```

```js
// 1:1.41 — metallic. Note it is NOT a whole number: that is the point
$: note(m('a1*8')).s('sine').fm(8).fmh(1.41).fmdecay(0.12).fmsustain(0.2).clip(0.4).gain(0.25)
```

Three things that separate an FM bass from an FM preset:

1. **The modulator envelope.** "A fixed FM amount sounds lifeless. Almost every
   convincing FM patch moves the depth over time" `[D][5]`. Fast attack + short
   decay = pluck; high sustain = gritty sustained bass `[D][6]`.
2. **Stacked modulators.** Modulating a modulator adds brightness *and* dynamic
   harmonic movement — "you get more harmonic variation and brightness as you
   start stacking modulators" `[D][2]`.
3. **Feedback as waveform shaping.** On a self-modulating operator, saw-type
   feedback adds all integer overtones, square-type adds only the odd ones `[D][2]`.

```js
// 3 operators: fm1 at 1:1, a second modulator at 3.01, a third at 7
$: note(m('a1*8')).s('sine').fm(4).fmh(1).fm2(3).fmh2(3.01).fm3(2).fmh3(7).clip(0.5).gain(0.25)
```

The index can be a **signal**, which is the trick nobody uses:

```js
// the index breathes over 8 bars: the same note is never the same twice
$: note(m('a1*8')).s('sine').fm(sine.range(1, 9).slow(8)).fmh(1).fmdecay(0.2).clip(0.6).gain(0.3)
```

⚠️ **FM bass loses low end.** Heavy FM pushes energy into the upper harmonics and
the fundamental gets masked; the fix is to keep the carrier low, use a harmonic
ratio (1:1 or 1:2), moderate depth — and **layer a clean sine sub underneath**
`[D][5]`. That is the single most useful sentence in this file.

## 5. Additive / partials — you draw the spectrum

A sawtooth *is* a list of harmonic amplitudes (1/n). Once you can write that list
by hand, you can write timbres that no filter gives you.

```js
// sawtooth by hand: 1, 1/2, 1/3, 1/4 … — compare with s('sawtooth')
$: note(m('a1*8')).s('user').partials([1, 0.5, 0.33, 0.25, 0.2, 0.17, 0.14, 0.125]).clip(0.6).gain(0.3)
```

```js
// square by hand: odd partials only → hollow, "clarinet"
$: note(m('a1*8')).s('user').partials([1, 0, 0.33, 0, 0.2, 0, 0.14, 0]).clip(0.6).gain(0.3)
```

```js
// growl: a formant bump around partials 5–7 (this is a "vowel" built by hand)
$: note(m('a1*8')).s('user').partials([1, 0.4, 0.2, 0.5, 0.9, 0.7, 0.2, 0.1]).clip(0.6).gain(0.25)
```

`partials` takes `[0, 1]` magnitudes, 0th entry = fundamental `[S]`. `phases`
sets the phase of each partial `[S]` — and phase is not cosmetic:

```js
// same spectrum, scattered phases: softer, more "vocal", less transient
$: note(m('a1*8')).s('user').partials([1, 0.5, 0.33, 0.25, 0.2]).phases([0, 0.5, 0.25, 0.75, 0.4]).clip(0.5).gain(0.3)
```

`[R]` Aligned phases keep the sharp edge (all partials hit together at the
attack); scattered phases smear it and the note reads as softer. This is also why
two "identical" wavetables can sound different — the frames differ in phase, not
in spectrum.

## 6. Wavetable — motion is the point

The oscillator is not the interesting part; the **position** is. The rule that
makes wavetable patches work:

> Pads get an envelope on position. Basses get an LFO on position. Leads get the
> keyboard on position. If a patch needs two of those, it is probably two sounds.
> `[D][8]`

**Talking bass** `[D][8]`: a table whose frames pass through vowels, position
parked in the middle, a **tempo-synced LFO** (a bar or a half note) on position,
short amp attack, full sustain — and "leave the filter out of the vowel. If the
filter is also wobbling, you will not know which one is speaking" `[D][8]`. Put a
plain sine sub underneath, because vowel tables get thin down low `[D][8]`.

```js
// talking bass: LFO on wavetable position, 4-bar cycle
$: note(m('a1*4')).s('squelch').bank('wt_digital').wt(sine.range(0.2, 0.85).slow(4)).clip(0.9).gain(0.3)
```

For a big bass the recipe is: two wavetable collections on the two main
oscillators, sub oscillator with its Tone up, then "connect one of the LFOs to the
filter frequency or the Wave Position" `[D][3]`. Unison "Shimmer" and a little
Noise give presence in the arrangement `[D][3]`.

Strudel extras `[S]`: `warp()` (0–1, alters the waveform), `wtenv()`/`wtattack()`/
`wtrate()`/`wtdepth()` (an envelope or LFO on position without writing a signal
by hand).

## 7. Unison / detune / Reese

A Reese is two detuned saws beating against each other `[D][7]`. The numbers that
matter:

- **4–8 voices**, detune around **0.10–0.20** `[D][7]`;
- spread the width **only above ~150 Hz** — "unison and detune in the low
  frequencies cause the same phase problems as a stereo sub" `[D][7]`;
- the sub stays **100 % mono, no unison, no detune** `[D][7]`;
- a slow LFO on detune or wavetable position gives the grinding movement `[D][7]`.

```js
// Reese-ish: 4 voices, detune 0.15, filter holding the top back
$: note(m('a1*8')).s('supersaw').unison(4).detune(0.15).lpf(500).clip(0.8).gain(0.2)
```

Why it matters in mono: "when a wide, detuned signal is summed to mono,
out-of-phase content cancels out" `[D][7]`. If your bass thins out on a phone,
this is the first place to look — not the EQ.

## 8. Waveshaping — distortion is an oscillator

A waveshaper generates harmonics that were not in the source. In Strudel
`distorttype` selects the curve `[S]`:

| type | what it does | use |
|---|---|---|
| `soft` | gentle odd-harmonic rounding | body, "analog" |
| `hard` | clipping, all harmonics | hard techno, aggression |
| `cubic` | soft polynomial | subtle warmth |
| `diode` / `triode` | asymmetric, tube-like | growl with even harmonics |
| `asym` | asymmetric | adds even harmonics, "dirty" |
| `fold` / `sinefold` | wavefolding, screaming | extreme leads, hard techno |
| `chebyshev` | harmonic multiplication | adds *specific* partials — the surgical one |

```js
// chebyshev: harmonic content by maths, not by luck
$: note(m('a1*8')).s('sine').distort(3).distorttype('chebyshev').clip(0.5).gain(0.25)
```

```js
// wavefolding: the harder you push, the more it screams
$: note(m('a1*8')).s('sine').distort(4).distorttype('fold').clip(0.5).gain(0.2)
```

```js
// digital grit: bit depth + sample rate
$: note(m('a1*8')).s('sawtooth').crush(6).coarse(8).clip(0.5).gain(0.2)
```

Rules from the sources:

- **Distort in stages, not once.** Hard techno uses "gentle saturation, then a
  harder clipper or overdrive, EQing between stages to keep the low end tight"
  `[D][9]`. Two or three light stages sound bigger than one heavy one.
- **The sub stays clean.** "Your sub bass should generally stay clean and
  undistorted. Apply saturation and distortion mainly to the mid and
  high-frequency content" `[D][10]`.
- **Automate it.** More drive in the drop, less in the breakdown `[D][10]`.

## 9. Formant / vowel — the talking bass

A formant filter puts fixed resonant peaks on the signal, so the bass sounds like
a mouth. In Strudel: `vowel('a e i o u')` `[S]`.

```js
$: note(m('a1*8')).s('sawtooth').vowel(m('a e i o')).lpf(900).clip(0.5).gain(0.25)
```

Two ways to get the same illusion: move the **filter** through vowel positions
(cheap, Strudel), or move the **wavetable position** through vowel frames
(§6). Do one, not both `[D][8]`.

## 10. Ring mod, AM and tremolo

Amplitude modulation at a **slow** rate is tremolo (movement); at an **audio**
rate it becomes AM, which adds sidebands and makes the tone metallic and
inharmonic. Same knob, two different sounds.

```js
// tremolo: 8 Hz, deep — the classic "wobble" without touching the filter
$: note(m('a1*8')).s('sawtooth').tremolo(8).tremolodepth(0.7).clip(0.8).gain(0.25)
```

`[S]` In Strudel `tremolo()` is the **rate in Hz**, `tremolodepth` the amount,
`tremoloskew` bends the shape (skewed = more "sawtooth pump", less "sine
breathe"). Ring mod proper is not exposed as a control here; if you need it,
build it with a fast tremolo plus heavy distortion, or do it in a DAW.

⚠️ Any AM/ring at audio rate eats the fundamental. Always keep a clean sub under
it.

## 11. Pitch envelope / 808 — the kick is the bass

An 808-style bass is a sine with a fast pitch drop: "a simple sine wave that is
pitched from high to low (the kickdrum) and then it keeps playing the low for the
whole 1/4" `[D][11]`. In hard techno this *is* the bassline `[D][9]`.

```js
$: note(m('a1*4')).s('sine').penv(24).pdecay(0.03).decay(0.5).clip(0.9).gain(0.4)
```

`penv` = depth in semitones, `pdecay` = how fast the drop is `[S]`. 20–30 st over
20–40 ms is the classic thump. Tune the tail to the key of the track `[D][9]`.

## 12. Noise and the transient

Two cheap layers that make an expensive difference:

```js
// click: 12 ms of filtered noise on every note = "starts here"
$: s('white').struct(m('x*8')).hpf(2500).decay(0.012).gain(0.05)
```

```js
// body from noise: a resonant low-pass turns noise into a pitched thump
$: s('white').struct(m('x*8')).lpf(180).lpq(18).clip(0.3).gain(0.15)
```

The click is also the layer that survives on a phone speaker, which is why the
"audible on a phone" test is really a test of the 2–6 kHz layer.

## 13. Resampling — the actual "producer" move

A multi-voice detuned patch starts every note at a different phase, so each note
of the same pitch sounds slightly different. Sometimes that is life; in a bassline
it reads as "the low end is random" `[D][4]`.

The fix is not a plugin: **freeze/flatten the bass to audio, pick the notes that
repeat consistently, and rebuild the pattern from those** `[D][4]`. You keep the
MIDI, render a copy, and choose by ear and by waveform.

Same trick, different purpose: chop a kick and use it as a bass source
(`speed()` in Strudel, `simpler`/`sampler` in a DAW).

```js
// kick chopped into a bass: pitch it down and filter it
$: s('bd').struct(m('x*8')).speed(m('1 0.5 0.25 0.5')).lpf(200).clip(0.3).gain(0.3)
```

Comb filters and Karplus-Strong are the two families Strudel does not expose;
both are one drag away in a DAW and both give a plucked/metallic bass that no
subtractive patch reaches.

## 14. Modulation: what to move, how fast, how deep

The difference between "a preset" and "a sound" is almost always here.

| target | rate | what it does |
|---|---|---|
| filter cutoff | per note (env 30–150 ms) | pluck, bite |
| filter cutoff | LFO 0.05–0.5 Hz | slow opening over 8–32 bars |
| filter cutoff | LFO 2–8 Hz | wobble, growl |
| wavetable position | LFO 0.2–5 Hz (or 1 bar) | talking, evolving |
| FM index | env 20–300 ms | attack brightness, "snap" `[D][2]` |
| FM index | LFO 0.05–0.2 Hz | the same note never repeats |
| detune | LFO 0.1–1 Hz | Reese grind `[D][7]` |
| pulse width | LFO 0.2–2 Hz | chorus without chorus |
| drive | per section | drop vs breakdown `[D][10]` |
| amp | tremolo 4–10 Hz | pump, wobble |

Rule of thumb: **one slow, one fast.** A patch with two fast modulations sounds
broken; a patch with one fast (per-note env) and one slow (8-bar LFO) sounds
produced.

## 15. The "жиробас" recipe, end to end

Five steps, in this order — each one is a decision, not a knob:

1. **Register.** Root in octave 2 (A1–A2). "An F1 on a synth bass sounds at
   21.8 Hz, below what a club system can reproduce" `[D][12]`.
2. **Body.** Saw or wavetable, filter with a per-note envelope, ladder slope,
   resonance 5–12. This is the note you actually hear.
3. **Sub.** A separate clean sine, one octave below the body, **mono**, blended
   40–60 % `[D][7]`. No detune, no unison, no reverb.
4. **Harmonics.** Saturation or waveshaping on the **mid/high only** — two light
   stages with EQ between them `[D][9][10]`. This is what makes it audible on a
   phone.
5. **Phase check.** Sum to mono; if it thins, cut the low detune and tighten the
   sub `[D][7]`. Then check the transient: if you only hear the click, the mid
   layer is too quiet, not the sub too loud.

In Strudel that is four lanes, each with its own slider:

```js
$: note(m('a1*8')).s('sine').lpf(90).gain(0.32)
$: note(m('a1*8')).s('sawtooth').lpf(320).lpq(8).lpenv(3).lpdecay(0.15).clip(0.5).gain(0.18)
$: note(m('a1*8')).s('square').hpf(200).lpf(1200).distort(2).distorttype('diode').clip(0.4).gain(0.07)
$: s('white').struct(m('x*8')).hpf(2500).decay(0.012).gain(0.05)
```

Note the gains: sub is the loudest, body is the reference, the growl is −8 dB and
the click −16 dB. If the growl is as loud as the body, the bass sounds "small and
loud" — all edge, no weight.

## 16. Diagnostics

| symptom | usual cause | fix |
|---|---|---|
| thin on a phone | no harmonics | saturation on the mid layer, click layer |
| thin in mono | detuned sub / wide unison | sub mono, spread only >150 Hz `[D][7]` |
| muddy, no punch | sub tail running into the next kick | shorter gate, HP the body at 60–80 `[D][1]` |
| "farty" | too much resonance + too much drive | `lpq` down, drive in stages `[D][9]` |
| no weight but loud | energy pushed up by FM/drive | lower carrier, add clean sine sub `[D][5]` |
| inconsistent note to note | random phase in a multi-voice patch | freeze/flatten, rebuild `[D][4]` |
| lost against the kick | same fundamental, no tuning | tune kick or bass, cut the kick at the bass root `[D][1]` |
| boring after 2 bars | static patch | one slow LFO on position/index `[D][6][8]` |

## 17. What I could not verify

I cannot audition audio, so every sound claim here is a recipe from a source or a
reconstruction (`[R]`), not a measurement. Specifically untested by ear:

- the phase-alignment effect in §5 (`phases`);
- the exact character of each `distorttype` in §8 — the names are from the engine
  source, the descriptions are from the distortion literature and my expectation;
- `warp` / `wtenv` in §6 beyond the documented parameter range.

What *was* verified: all 25 example lanes in this file evaluate on the real engine
(`npm run verify` — 25 lanes, no parse errors, no arithmetic warnings; the
"same position" collisions are expected because the examples come from different
sections), and every control name exists in `web/vendor/strudel.js`.

## 18. Sources

1. Attack Magazine — *Sculpting Warehouse-Style Rolling Techno Basslines* (2020):
   https://www.attackmagazine.com/technique/tutorials/warehouse-rolling-techno-bass/
2. YamahaSynth — *Manny's Modulation Manifesto: Bass Sounds* (feedback types,
   stacked modulators, per-operator ratios and levels):
   https://yamahasynth.com/learn/synth-programming/basics-of-fm-synthesis-lesson-5-new/
3. MusicRadar — *Quick Tips: How to create massive bass sounds using Live's
   Wavetable*: https://www.musicradar.com/news/quick-tips-wavetable-bass
4. Raveyard Sounds — *How to Make a Rolling Techno Bassline Work With Your Kick*
   (random phase, freeze/flatten):
   https://raveyardsounds.com/blogs/hardtechnoproduction/how-to-make-a-rolling-techno-bassline-work-with-your-kick
5. Violet Recording — *FM Synthesis Sound Design: Bells, Basses & Bite* (ratios,
   "why does my FM bass lose its low end"):
   https://violetrecording.com/how-to-use-fm-synthesis-for-sound-design/
6. Synth News — *FM synthesis explained: operators, ratios and modulation index*
   (ratio table, index, modulator envelope, phase modulation vs FM):
   https://www.synth-news.com/en/techniques/fm-additive-synthesis/fm-synthesis-operators-ratios-index/
7. VST Shop — *How to Design a Fat Bass Patch in Serum from Scratch* (sub 40–60 %,
   unison 4–8 / detune 0.10–0.20, mono above 150 Hz):
   https://vstshop.com/knowledge/serum-bass-design/
8. Synth Basics — *Wavetable Sound Design: Pad, Talking Bass and Lead*:
   https://synthbasics.com/learn/wavetable-sound-design
9. Seedj — *Hard Techno Production Guide 2026* (distortion in stages, kick as
   bassline): https://www.seedj.com/learn/hard-techno-production-guide
10. Preset Drive — *Saturation and Distortion for Bass* (clean sub, automate
    drive): https://www.presetdrive.com/saturation-and-distortion-for-bass-plugin-guide-2026/
11. KVR Audio forum — *Sub bass / low end problem (melodic techno)* (extended 808
    kick as bass): https://www.kvraudio.com/forum/viewtopic.php?t=508827
12. Veena — *Techno Bassline* (register: F1 = 21.8 Hz is too low):
    https://veena.studio/make/techno-bassline

Engine `[S]`: `web/vendor/strudel.js` — `partials`/`phases` (magnitudes, 0th =
fundamental), `fm`/`fmh`/`fm1..8`/`fmh1..8`/`fmattack`/`fmdecay`/`fmsustain`/
`fmenv` (ramp type), `ftype` (0 = 12 dB, 1 = ladder, 2 = 24 dB), `fanchor`,
`distort` + `distorttype` (soft/hard/cubic/diode/asym/fold/sinefold/chebyshev),
`tremolo` (rate in Hz), `vowel`, `wt`/`warp`/`wtenv`, `penv`/`pdecay`.
Strudel docs: https://strudel.cc/workshop/
