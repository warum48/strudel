---
title: STRUDEX · Techno Riff
---

::: lead
A generative techno riff machine: a seeded monophonic loop built by
mathematical rules — a scale random walk, a soft Euclidean gate mask, chord-tone
anchors on beats — then transformed bar by bar and mutated every 4-bar phrase.
No samples and no AI. Techno Riff is a **shell**: a swappable **brain** (Off /
Arp / Riff / Jazz Pad / Jazz Solo / Listen) drives a swappable **voice**
(**Stock Synth**, **Acid 303**, **BIA lite** or **FM6 Synth**) — the default
combination is the classic Riff brain + Stock Synth. Each voice keeps its own
knob values.
:::

## How the brain works

The brain is a pure note planner in `web/brain-registry.js`; the default Riff
brain lives in `web/riff-core.js` as `planBar(P, bar, key)`. The sound helper
and the visualizer both call the same planner, so the picture is the exact plan
that plays. No state is carried between bars: every bar is computed from the
sliders and `seed`, so seeking or reloading reproduces the same note grid
exactly.

The **Brain** selector at the top of the group switches the note source without
rebuilding the lane: **Off**, **Arp**, **Riff**, **Jazz Pad**, **Jazz Solo**,
**Listen**. Only the active brain's sliders are shown. The rest of this section
describes the Riff brain.

### 1. Key source

With `follow = 1` (the default) the riff follows the host track's key: first a
key named in its comments (`A minor pentatonic`, `KEY: F# dorian`), otherwise a
note-histogram analysis of the track's note strings. The Harmony Bus can
override this when a leader is present (see **Harmony Bus** below). With
`follow = 0`, or when nothing is detected, the `root` and `mode` sliders are
used. `root` is a pitch class (0 = C … 11 = B); `oct` shifts the whole riff in
octaves (−2…+2).

### 2. Grid and loop

The riff lives on a 16-step (16th-note) grid. The loop is the first `len`
slots (4–16) of that grid; a shorter loop wraps inside the bar and continues
across the next bar (`slot = (bar × 16 + step) mod len`). With `len = 7` or
`12` the loop drifts against the 4/4 bar (polymeter).

### 3. Seeded hash — how randomness works

There is no `Math.random()` at play time. Every random choice is a stateless
32-bit hash `hash4(seed, tag, phrase-or-bar, slot)` returning a number in
`[0, 1)`. A decision fires when that number is below a threshold (for example
`hash4(…) < vary × 0.22`). `seed` is the first input, so changing `seed`
re-rolls the whole riff, while the same sliders and seed always replay the
same riff. Each decision also has its own `tag`, which keeps the gate, pitch
walk, drift, bar rules and accents independent of one another.

### 4. Base rhythm (gate)

`dens` sets `pulses = round(dens × len)` and the Euclidean mask is:

```text
mask[k] = ((k × pulses) % len) < pulses
```

This spreads the pulses as evenly as possible around the loop (a Euclidean
rhythm, Bjorklund / Toussaint). Each slot's gate is then a hash threshold
against a mix of the Euclidean mask and free seeded probability:

```text
gateP[k] = euclid × mask[k] + (1 − euclid) × dens
gate[k]  = hash4(seed, 101, k, 0) < gateP[k]
```

`euclid = 1` plays exactly the Euclidean mask; `euclid = 0` plays a pure seeded
random gate at density `dens`; in between the Euclidean slots are favoured.
Slot 0 is forced on whenever `dens > 0` (the riff always has an anchor at the
loop start).

### 5. Base pitches (motif)

A seeded random walk in scale degrees, starting on degree 0 (the root) at
slot 0, inside the chosen `mode` and `span` (4–16 scale steps):

- each slot `k = 1…len−1` reads four hashes (`tags 201–204`);
- before the move, direction flips with probability 0.45;
- with probability `leap` the walk jumps 3, 4 or 5 degrees up/down; otherwise
  it moves 1 degree in the current direction, or 2 degrees with probability
  0.22;
- the walk is folded back into `0…span−1` by reflection at the edges;
- on every 4th loop slot (`k = 4, 8, 12`), with probability `anchor`, the walk
  is snapped to the nearest chord tone — root, fifth or octave (degrees `0`,
  the fifth degree and the scale length), whichever are inside `span`;
- if all slots end up on the same degree, slot 4 (or the last slot on a short
  loop) is lifted to the fifth, so the riff is not one repeated pitch.

### 6. Phrase drift — the Turing Machine idea

Every 4 bars form a phrase (`epoch = floor(bar / 4)`). Phrase 0 has no drift
(though bar rules may still transform its bars 2–4). In later phrases, when
`vary > 0`, each loop slot `k = 1…len−1` is independently re-rolled relative
to the base motif (slot 0 stays the root):

- **gate flip** — probability `vary × 0.22` (`hash4(seed, 301, epoch, k)`);
- **degree move** — probability `vary × 0.5` (`hash4(seed, 302, epoch, k)`):
  direction ±1 (tag 303), jump size 1 or 2 (tag 304; 2 with probability 0.3),
  reflected into `span`.

Both effects count into `drift` (the number in the visualizer footer; bar
rules are not counted). `vary = 0` freezes the riff forever; the default `0.35`
re-rolls roughly one gate and two–three degrees per phrase at `len = 16`;
`vary = 1` can
mutate every slot.

This is **inspired by** the Music Thing Modular Turing Machine sequencer,
not a literal copy. The module is a 16-bit shift register that moves bits one
step on every clock and flips the fed-back bit with a probability set by its
LOOP knob (clockwise locks the loop, noon turns it random). Our brain is
stateless: it does not shift a register or carry mutations between phrases —
each phrase is derived from the same base motif by hashes keyed to the phrase
number. The audible idea is the same: a repeating loop that "slips" and evolves
gradually as you raise a probability control.

### 7. Bar rules

Bar 1 of every 4-bar phrase is always the theme (`rule = A`). Each later bar
(`barInPhrase = 1, 2, 3`) is transformed with probability `turn`
(`hash4(seed, 401, bar, 0)`); when it triggers, one of five rules is picked
uniformly (`tag 402`):

| rule | what changes |
|---|---|
| `rot+N` | rotate gates and degrees together by N slots (N = 1–3) |
| `tr+N` | raise every degree by N (2 degrees or the fifth, 50/50) and fold at the span edges |
| `inv` | invert the contour: `degree = span−1−degree` |
| `ret` | retrograde: reverse the loop's gate and degree arrays |
| `fill` | each resting slot turns on with probability 0.35 and takes the previous slot's degree +1 or +2 |

`turn = 0` gives `A A A A`; `turn = 1` transforms every bar 2–4. The chosen
rule is shown per bar in the phrase strip of the visualizer.

### 8. Accents and pitches

`acc` is the chance that an active note gets an accent
(`hash4(seed, 501, bar, step) < acc`). The accent flag is passed to the active
voice kit: Stock Synth raises its level, decay and filter envelope; Acid 303
boosts its filter envelope and level and extends decay; BIA lite boosts the
level.

Scale degree `d` maps to MIDI `36 + root + 12 × oct + 12 × floor(d / S) +
scale.steps[d % S]`, where `S` is the number of notes in the mode; degree 0 is
C2 (MIDI 36) before `root` and `oct`. The visualizer labels every degree row
with the resulting note name.

## In a track (panel helper)

Press **ADD COMPLEX INSTRUMENT** in the TONE column and choose **Techno Riff** to
insert a ready lane:

```js
$: technoRiff({
  voice: 'stock',          // 'stock' | 'acid303' | 'bia' | 'fm6'
  label: 'riff.riff',
  vol: slider(0.7, 0, 1.5, 0.01),
  brain: slider(2, 0, 5, 1), // 0 Off, 1 Arp, 2 Riff, 3 Jazz Pad, 4 Jazz Solo, 5 Listen
  dens: slider(0.62, 0, 1, 0.005),
  // ...the rest of the brain controls as slider(...)
})
```

Controls appear under **TONE → Techno Riff**: the **Brain** selector (Off /
Arp / Riff / Jazz Pad / Jazz Solo / Listen), the active brain's pattern rules,
the **Voice** selector and the active voice's controls (**Stock Synth**,
**Acid 303**, **BIA lite** or **FM6 Synth**). Switching **Brain** keeps the
same voice and swaps only the notes; switching **Voice** keeps the same brain
and brings up that voice's knobs. Each voice remembers its own settings in the
lane's `voiceParams` object. The `vol` row joins the MIXER with mute/solo and a
level meter. The helper follows the panel tempo and plays on top of the track's
own lanes.

The lane also publishes its planned notes on the **Brain bus**, so another lane
with the **Listen** brain can re-voice them (and `excludeOwner` keeps a lane
from listening to itself).

## The visualization

Opening the Techno Riff group shows a live riff display:

- **Header** — key and mode (with `· auto` when detected from the track), loop
  length, seed.
- **Step grid** — 16 columns (steps), one row per scale degree with note names.
  Green blocks are notes, orange blocks are accents, the bright outline is the
  step being played. Dashed vertical lines mark loop boundaries when `len` is
  shorter than 16.
- **Phrase strip** — the four bars of the current phrase with each bar's rule
  (`A`, `rot+2`, `tr+4`, `inv`, `ret`, `fill`); the current bar fills as it
  plays.
- **Footer** — bar, phrase (epoch), rule, drift count (gate flips + degree
  changes from phrase drift), Euclidean pulses `E(pulses/len)` and the current
  `dens` / `euclid`.

The picture is computed from the same brain planner the audio uses, so it
matches every knob move immediately. With the **Riff** brain it shows the
degree grid and phrase strip described above; with any other brain it switches
to a 16-step × MIDI-pitch grid (chords stack as blocks, note length sets the
block width) with a 4-bar note-count strip.

## Controls

**Brain selector**

- `brain` — **Off**, **Arp**, **Riff**, **Jazz Pad**, **Jazz Solo** or
  **Listen**. The voice stays the same; only the note planner changes. Only the
  active brain's controls are shown.

**Riff Brain**

- `dens` — note density / number of Euclidean pulses.
- `euclid` — mix between Euclidean mask (1) and seeded random gate (0).
- `len` — loop length in steps (4–16); shorter loops cross the bar.
- `follow` — 1 = follow the host track's key (comments or note analysis);
  0 = use the `root` / `mode` sliders below.
- `mode` — manual key/mode when `follow = 0` (or as fallback): 0 Aeolian,
  1 Phrygian, 2 Dorian, 3 minor pentatonic, 4 blues, 5 harmonic minor,
  6 Locrian, 7 Ionian (major), 8 Lydian, 9 Mixolydian, 10 major pentatonic.
- `root` — root pitch class (0 = C, 1 = C#, … 11 = B); `oct` — octave offset
  (−2…+2); `span` — pitch range in scale steps (4–16).
- `leap` — chance of a 3–5-step leap instead of a step.
- `anchor` — pull toward root/fifth/octave on every 4th loop slot.
- `vary` — phrase drift amount: chance per slot per phrase of a gate flip
  (`vary × 0.22`) and a degree move (`vary × 0.5`); 0 = frozen.
- `turn` — chance that bars 2–4 get a transform (rotate / transpose / invert /
  retrograde / fill).
- `acc` — accent probability for active notes.
- `seed` — the riff's random character; change it for a new riff.
- `vol` — output level (MIXER row).

**Voice selector**

- `voice` — **Stock Synth**, **Acid 303**, **BIA lite** or **FM6 Synth**. The
  brain stays the same; only the sound source changes. Extra voices can be
  registered as voice kits and appear in this selector automatically.

**Stock Synth**

- `wave` — 0 sawtooth, 1 square.
- `cut` — low-pass cutoff (50–8000 Hz); `res` — resonance; `env` — filter
  envelope amount; `fdec` — filter envelope decay.
- `dec` — amplitude decay per note.

**Acid 303**

Full voice notes and clean-sound recipes: [Acid 303](/web/help/acid-303.html).

- `wave` — saw/square; `cut` (50–4200 Hz), `res`, `env`, `dec` — the 303
  filter and decay; `accent` — accent depth; `drive`, `muffler`, `beef` —
  saturation; `sub`, `bass` — low-end restoration; `aAtt`, `rel` — attack and
  release; `accDecay`, `slop`, `cutJitter` — accent decay, analog detune and
  cutoff wobble; `room`, `delay`.

**BIA lite**

- `attack`, `decay`; `morph`, `fold`, `harm`, `spread`, `noise`, `penv` — the
  additive/folding engine; `mode` — 0 skin, 1 liquid, 2 metal; `range` — bass /
  alto / treble (±octave); `cut`, `res`, `room`, `delay`.

**FM6 Synth**

- `preset` — FM6 stock patch; `cut`, `room`, `delay` — the shared FM6 FX;
  `rel` — release. The full FM6 engine lives in its own instrument; see
  [FM6 Synth](/web/help/fm6-synth.html). Every note is one pooled WASM worklet
  voice, so FM6 is the heaviest voice in this selector — fine for a lead lane,
  expensive for dense chords.

## Things to try

- `vary = 0` for a hypnotic looping riff; raise `turn` for A A' A'' BBB-like
  movement.
- `len = 7` or `len = 12` against the 4/4 bar for a shifting, polymetric riff.
- Start with `dens` low and `euclid = 1`: the gate is an even Euclidean pulse
  train; lower `euclid` to let the seeded gate scatter it.
- Raise `acc` to 0.4–0.6 with `res` above 10 and `env` around 2.5 for an acid
  squelch.
- Switch `mode` through Phrygian / harmonic minor / blues to move from dark
  techno to a rawer acid character.
- Change `seed` to roll a new riff; `root`/`oct` to place it in the track's key.
- Leave `follow = 1` for an in-key riff; set `follow = 0` to override the
  detected key and use `root`/`mode` manually.
- Keep the same `seed`/brain and switch `voice`: compare Stock, Acid 303, BIA
  lite and FM6 on the same riff; each voice remembers its own knob values.
- Keep the voice and switch `brain` to **Arp** or **Jazz Pad** to hear the same
  sound play a completely different pattern from the same lane.

## Influences and further reading

- **Music Thing Modular — Turing Machine** (Eurorack): a 16-bit shift-register
  random looping sequencer by Tom Whitwell; the LOOP knob sets how often the
  fed-back bit is flipped, so the loop slips between locked repetition and
  randomness. [Module page](https://www.musicthing.co.uk/Turing-Machine) ·
  [manual (PDF)](https://www.musicthing.co.uk/collateral/TuringRev1Docs.pdf) ·
  [source](https://github.com/TomWhitwell/TuringMachine). This is the
  inspiration for phrase drift; our brain is a stateless hash re-roll, not a
  shift register.
- **Turing machine** (the abstract model the module is named after):
  [Wikipedia](https://en.wikipedia.org/wiki/Turing_machine).
- **Euclidean rhythms** — Bjorklund's even-distribution algorithm as described
  by Godfried T. Toussaint, The Euclidean Algorithm Generates Traditional
  Musical Rhythms (2005):
  [Wikipedia](https://en.wikipedia.org/wiki/Euclidean_rhythm) ·
  [paper (PDF)](https://archive.bridgesmathart.org/2005/bridges2005-47.pdf).
- **Roland TB-303 / acid house** — the accent-and-filter-envelope target of
  the Acid 303 voice: [Wikipedia](https://en.wikipedia.org/wiki/Roland_TB-303) ·
  internal voice notes [Acid 303](/web/help/acid-303.html).

## Harmony Bus

The **harmony role** select in **Riff Brain** defaults to **Auto**: the riff
follows the active Harmony leader (or a leading Jazz Pad) for key/scale, and
falls back to its own `follow` / `root` / `mode` when there is no leader.
**Lead** publishes the riff's key/scale on `Harmony`; **Free** ignores the
bus. The optional `harmonyBus` option changes the input bus. See the
**Harmony Bus** guide.
