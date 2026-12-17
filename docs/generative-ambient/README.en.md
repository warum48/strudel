# Generative ambient — research notes and playbook

What this is: the working notes behind `tracks/ambient/05-endless-field.js`, plus
the rules that came out of them. Read it before writing another generative
ambient track; the last two sections are the checklist and the cost model.

Sources are listed at the bottom. Everything marked *quote* is verbatim from a
source; everything else is my reading of it.

---

## 1. Two words, two different axes

**Ambient** is a claim about *listening*, not about tempo or instrumentation.
Eno's 1978 liner notes are still the tightest definition:

> Ambient Music must be able to accommodate many levels of listening attention
> without enforcing one in particular; it must be as ignorable as it is
> interesting.

and

> Ambient Music is intended to induce calm and a space to think.

The line that actually constrains composition is the one about *doubt*:

> Whereas conventional background music is produced by stripping away all sense
> of doubt and uncertainty (and thus all genuine interest) from the music,
> Ambient Music retains these qualities.

So ambient is not "slow music with reverb". It is music that survives being
ignored **and** rewards attention, which means it must keep producing small
surprises. Remove the surprises and you have Muzak with a long tail.

**Generative** is a claim about *authorship*:

> Generative music is music that emerges randomly through conditions or systems
> created by the composer. — Eno's definition, as summarised on Wikipedia

The composer writes the machine, not the notes. Eno's own analogy (2001):

> Ordinary music is like engineering, where everything's built according to a
> plan, and it's the same every time you play it. Generative music is more like
> gardening; you plant a seed, and it grows different every time you plant it.

and the wind chime:

> The creator of the chimes determines their number, pitches and material, but
> how and when they strike is determined randomly by the wind.

**Generative ambient = a system whose output is ambient.** That combination is
the hard part: most generative systems produce *notes*, and notes plus reverb is
not ambient, it is a noodle. The system has to produce *texture with events*.

---

## 2. How the historic systems actually work

### Discreet Music (1975)
Two tape machines and a long delay. A short melodic figure is fed into the
delay network and the network feeds itself. The composer sets the delay time
and the feedback; the machine composes the rest. Eno suggested listening to it
"at comparatively low levels, even to the extent that it frequently falls below
the threshold of audibility" — the piece is designed to be half-missed.

### Music for Airports (1978)
The album is built by "layering tape loops of keyboard instruments and voices at
differing lengths", and it is "based on irregular repetition rather than a
perceptible pulse". `1/1` came from two pianists improvising in a way that
neither could clearly hear the other — separate but complementary figures.

The mechanism matters more than the story: **loops of different lengths, none of
which divides the others.** The composite state of N loops with periods
`p1 … pn` repeats only after `lcm(p1 … pn)`. Choose lengths that are mutually
awkward and the piece does not repeat inside its own duration — not because
anything is random, but because the arithmetic never closes.

### Reich — It's Gonna Rain, Come Out
Two identical loops on two machines, drifting out of phase. Eno names these as
the generative music that inspired him. The composition is the *process*: the
material is one bar, everything else is arithmetic.

### Koan, Bloom, 77 Million Paintings
Rule-based software. Eno used SSEYO's Koan for *Generative Music 1*. Same idea
again: a rule set plus a seed, and the piece is never twice the same.

### The through-line
1. A small amount of material.
2. A rule that combines it with itself in ways that do not line up.
3. No global clock that resets everything.

Everything below is that idea, implemented in Strudel.

---

## 3. The one mathematical idea worth stealing

Non-repetition by **incommensurable periods**.

If your form is `F` bars and your modulators have periods `p1 … pn`, the whole
system repeats with period `lcm(F, p1 … pn)`. To make that longer than anyone
will listen:

- pick `p` values that are mutually coprime, and
- make each of them a different order of magnitude from `F`.

In `05-endless-field`: `F = 144` bars, LFO periods `5, 7, 11, 13, 17, 19, 23`.
The lcm is ~10⁹ bars. The score loops; the surface never does.

The second half of the trick is **randomness seeded by position**. Strudel's
`rand` / `irand` are deterministic functions of time, not a global RNG: the same
position always gives the same value. That is a feature — the track is
reproducible — but it means pure `rand()` repeats every cycle. Break it by
feeding the *threshold* a moving signal:

```js
.sometimesBy(perlin.slow(11).range(0.05, 0.3), (x) => x.add(note(12)))
```

The randomness is fixed per position, the probability of it is not. Add `iter()`
to rotate the grid and the same drops land on different notes each bar.

---

## 4. Why most "generative ambient" fails

Six named failure modes. Every one of them is a thing I have done.

### 4.1 The pad-and-reverb default
One chord, long attack, `room(0.9)`, done. This is a test tone with a tail. It
is "ignorable" but not "interesting", so it fails half of Eno's sentence.
**Fix:** at least one layer that produces *discrete events* at irregular
intervals. In 05 that is the FM bell: ~1–4 hits per bar, never on a grid you can
tap. The pad is allowed to be boring *because* something else is not.

### 4.2 Random pitch without a constraint
`choose('d4','e4','f4', …)` over a scale is fine until the releases are 4 s
long — then `e4` and `f4` overlap and you get a minor second. Random selection
plus long tails is a mud generator.
**Fix:** restrict the pool. A pentatonic set has **no semitone and no tritone
between any two of its members**, so any random pair is consonant even when it
overlaps. Dorian flavour: `d e g a b`. Aeolian flavour: `d f g a c`. Quartal:
`d g a c d`. Three pools, one switch, zero mud.

### 4.3 Uniform slow movement
Every lane on `sine.slow(8)` and the whole mix breathes together. That reads as
a wobble, not as life — the ear hears one hand on one knob.
**Fix:** coprime periods per lane, and different *shapes*: `perlin` for smooth
drift, `berlin` for a sawtooth creep, `rand` for jitter. Nothing should share a
period with anything else, including the form.

### 4.4 Density without subtraction
Layers get added as the track goes and never removed, so "dense" is just
"everything at once" and the arc has no shape.
**Fix:** the form has to *remove*, and the removal has to be audible — a layer
disappearing for 12 bars is a bigger event than a new layer arriving. In 05 the
second half removes canon → organ → click → arp, in that order, and the ending
is sparser than the opening.

### 4.5 Genre clichés (the "cosmic zap" problem)
Rising sine sweeps, sirens, white-noise whooshes, reverse cymbals, trance
arpeggios with a 16th grid, `s('siren')` anything. These read as *space movie*,
not as space.
**Fix:** move the movement into the **spectrum and the filter**, not into
sweeps. A narrow band-pass crawling across pink noise sounds like breath; a
linear frequency ramp sounds like a 1994 sample pack. Concretely: `bpf` with
`q` 2–5 and a `perlin`-driven centre, not `hpf` opening over 8 bars.

### 4.6 Randomness that is too uniform
Every parameter randomised per event = noise with a reverb. The ear needs a
stable *character* to notice the changing *detail*.
**Fix:** randomise the choice, hold the character. In 05 the bell's FM ratio is
picked **once per bar** (`chooseCycles`) while its index drifts continuously —
so each bar is one instrument, played by a different hand.

---

## 5. A palette that does not sound cheap

### Additive (`partials`)
`partials([1, 0.55, 0.3, …])` rebuilds the oscillator from N harmonics with
explicit magnitudes. This is the ambient equivalent of a chord change: you can
change the *colour of a held note* without changing its pitch.

- Morphing partial sets is the cheapest way to make a static drone evolve:
  `.partials(chooseCycles(ORG_A, ORG_B, ORG_C))` on a 2-bar pad = the same chord
  in a new light every 8 seconds.
- Sets that start with a strong fundamental and roll off fast sound like an
  organ; sets with a missing fundamental and a strong 3rd/5th harmonic sound
  hollow. Both are useful; neither sounds like a saw.
- Cost: `partials` becomes a `PeriodicWave`, built once per event. Cheap.

### FM (`fm`, `fmh`, `fm2`, `fmh2`, `fm3`, `fmh3`)
Two operators: `fm` is the modulation index (brightness), `fmh` is the ratio
between modulator and carrier.

| ratio | character |
|---|---|
| `1`, `2`, `3` | harmonic — organ, brass, "musical" |
| `1.41` (√2), `2.76`, `3.5`, `5.4` | inharmonic — glass, metal, bell |
| `< 1` | subharmonic — low rumble, unstable |

- Keep the index in **1–5** for ambient. Past ~8 you are in DX7 electric-piano
  territory; past ~15 it is a ring modulator.
- Modulating the index with `perlin` is what makes one hit sound like a
  different instrument from the next.

### Noise
- `brown` / `pink` for body and breath; `white` for dust; `crackle` for tape.
- Always through a filter. Raw noise is a hiss, filtered noise is a texture.
- `brown` is not a tone. If you want a tonal drone, use a resonant filter at the
  note frequency or just use a sine.

### Clicks
A 3–8 ms burst through a band-pass reads as *surface*, not as percussion. Keep
it above ~1.2 kHz and give it a random pan; below that it turns into a hi-hat
and the track gets a beat whether you wanted one or not.

### Space
- **One** `roomsize` for the whole track. Changing it per lane rebuilds the
  impulse response and drops audio.
- Mix with `room(0..1)`, not with different sizes.
- `roomlp` is the difference between "dark" and "washy". 3.5–5 kHz on the bed,
  8 kHz on the bell.
- A long delay with feedback 0.4–0.5 is the Eno tape loop. It should be almost
  inaudible as an echo and audible as *length*.

---

## 6. Pitch and register strategy

1. **A fixed drone buys freedom.** Root + fifth, never moving, 12 bars per note.
   Everything above it can then be sparse and random without losing the key.
2. **Put the mode colour in exactly one high voice.** In 05 only the bell knows
   whether it is dorian or aeolian. The arp, the organ and the drone are
   mode-neutral (no third, no sixth), so switching the palette cannot create a
   clash with a line written for the other palette.
3. **Pentatonic pools for anything random.** See 4.2.
4. **Registers in 05** (Hz, not octave names):

| layer | notes | Hz |
|---|---|---|
| sub | `d1` | 37 |
| drone | `d2`, `a2` | 73–110 |
| organ | `d3 a3`, `f3 c4`, `g3 d4` | 146–294 |
| arp | `d4 … e5` | 293–659 |
| canon | `d5 … e6` (arp + 12) | 587–1319 |
| bell | `d5 … d6` | 587–1175 |
| click / breath | 1.4–9 kHz | — |

Nothing overlaps within an octave across a semitone boundary, which is why the
track needs no `@dark` marker and no tension audit: the harmony is one drone
plus quartal voicings plus pentatonic pools, so there is nothing to collide.

---

## 7. The Strudel toolkit, mapped to intent

| intent | function | gotcha |
|---|---|---|
| long form without sections | `arrange(...pairs)` of `pure(v)` | wraps: cycle `N` maps to `N mod total` |
| smooth drift | `perlin` (0..1, smootherstep between cycles) | one value **per cycle** — `.slow(n)` for slower |
| creeping ramp | `berlin` | sawtooth shape, not smooth |
| binary chance | `brand`, `brandBy(p)` | 0/1 per cycle |
| per-event choice | `choose(...)`, `irand(n)` | deterministic per position |
| per-cycle choice | `chooseCycles(...)`, `wchooseCycles(...)` | accepts raw numbers and arrays |
| breathing density | `degradeBy(p)` | **`degradeBy(0)` drops the first hit** — cap at 0.03 |
| conditional transform | `sometimesBy(p, f)` | `p` can be a pattern |
| canon / counterpoint | `off(t, f)`, `late(t)` | doubles the event count |
| rotate the grid | `iter(n)` | shifts by `1/n` per cycle |
| local doubling | `chunk(n, f)` | applies `f` to one chunk, rotating |
| width | `jux(f)`, `juxBy(by, f)` | **overrides `pan`** — pick one |
| microtiming | `nudge(rand.range(0, 0.012))` | this is what stops it sounding quantised |
| spectrum | `partials([...])`, `phases([...])` | list, or a pattern of lists |
| FM | `fm`, `fmh`, `fm2`, `fmh2`, `fm3`, `fmh3` | `fm` = index, `fmh` = ratio |
| gating | `.mask(gate)`, `.filter(audible)` | `gain(0)` still builds the graph |

Two Strudel-specific traps that cost real time here:

- **A coarse pattern times a signal works.** `arrange(...).mul(perlin)` is
  sampled per cycle, not frozen at the start of the coarse hap. So you *can*
  multiply a 12-bar form value by a continuous LFO.
- **`degradeBy(0)` is not "off".** `rand` at t=0 is exactly 0, so the first hit
  of the cycle is always dropped. Cap the drop at 0.03 for full density.

---

## 8. The SHAPE matrix (the system in 05)

The form is a table, not a section list:

```js
const SHAPE = {
  arp: [0.3, 0.35, 0.4, 0.45, 0.6, 0.72, 0.85, 1, 0.6, 0.45, 0.2, 0],
  …
}
```

- rows = layers, columns = 12 states of 12 bars each (`144` bars total);
- the value is **density**, not volume — it becomes `degradeBy(1 - 0.97·d)`;
- a second one-row table `OPEN` multiplies every cutoff, so the whole canvas
  gets brighter and darker independently of how many layers are playing.

Why a matrix and not sections:

- **Nothing restarts.** There is no bar where the piece "begins a new part",
  which is the whole point of "one section that keeps mutating".
- **It is editable as music.** Reading a column tells you what the piece sounds
  like at that moment; reading a row tells you the life of one instrument.
- **It separates score from performance.** The table is fixed; the LFOs, the
  random choices and `iter()` make every pass through it different.

The gain of a layer is `0.35 + 0.65·density` — a deliberate departure from the
"levels are constant across sections" rule, which assumes sections exist. Here
there are none, and the crossfade *is* the form.

---

## 9. Cost model

Measured with `npm run cpu` (worklets/s, budget ~150):

- **Worklet effects** (`shape`, `crush`, `coarse`, `distort`, `ftype('ladder')`)
  construct an `AudioWorkletNode` **per event**, never pooled. On a 16th-note
  grid that is the whole budget. `05-endless-field` uses **none** of them and
  measures 0 worklets/s.
- **`partials`** → one `PeriodicWave` per event. Cheap.
- **`fm`** → a modulator oscillator inside the voice. Cheap.
- **Long haps** (`slow(12)` on the drone = one 51-second event) → one node for
  51 seconds. The cheapest possible sound per second.
- **`roomsize`** is a convolver: 8–10 s is the practical ceiling when many lanes
  share it. This is the real cost of the track, not the synths.
- Filters (`lpf`, `hpf`, `bpf`) are biquads from a pool. Cheap.
- A silent lane still costs **unless** you gate it: `.mask(gate)` at pattern
  level, plus `.filter(audible)` after the chain.

### Measure the mix, do not guess it

`npm run render -- <file> 0 12` (added for this track) renders offline through
the panel's exporter and prints the per-band balance. The first version of
`05-endless-field` measured like this:

| band | p95 vs peak | present |
|---|---:|---:|
| 60–150 Hz | −2.4 dB | 99% |
| 400–1000 Hz | −7.1 dB | 90% |
| 1000–3000 Hz | −10.9 dB | 71% |
| 3000–8000 Hz | −19.5 dB | **6%** |

i.e. the drone was so loud that the bell, the clicks and the arp were
effectively inaudible above 1 kHz — a 15 dB imbalance that no pattern-level
check can see. After moving the drone 0.32 → 0.26, the sub 0.24 → 0.18, and
raising the bell 0.15 → 0.22 with its cutoff 4.2 → 6.5 kHz:

| band | p95 vs peak | present |
|---|---:|---:|
| 60–150 Hz | −10.0 dB | 98% |
| 400–1000 Hz | −7.1 dB | 90% |
| 1000–3000 Hz | −8.4 dB | 77% |
| 3000–8000 Hz | −12.2 dB | **55%** |

A sustained 51-second drone and a 0.45-second pluck can have the same `vol` and
still be 20 dB apart in perceived level. `levels` counts events, so it cannot
see this; only the rendered audio can.

---

## 10. Checklist before shipping a generative ambient track

1. Is there at least one **event** layer, irregular, that you cannot tap along
   to? If not, it is a pad, not a piece.
2. Are all random pitch pools **pentatonic or quartal**? If not, check every
   pair that can overlap.
3. Does every LFO have a **different, coprime** period, none equal to the form?
4. Does the form **remove** layers, not only add them?
5. Is there any rising sweep, siren or noise whoosh? Delete it.
6. Is the mode colour in **one** voice only?
7. `npm run verify` / `gains` / `cpu` / `levels <bar>` green?
8. `npm run live` — does it eval and play in real strudel.cc?
9. Listen at low volume for 30 seconds. If you stop noticing it and then notice
   it again, it works.

---

## 11. Sources

- Brian Eno, liner notes to *Ambient 1: Music for Airports* (1978) — the
  definition of ambient, "as ignorable as it is interesting", "doubt and
  uncertainty", "induce calm and a space to think". Quoted via
  <https://en.wikipedia.org/wiki/Ambient_music>. The full liner-note text was
  not retrievable at the time of writing (hyperreal.org mirror is 404).
- <https://en.wikipedia.org/wiki/Ambient_1:_Music_for_Airports> — the album's
  loop construction, "irregular repetition rather than a perceptible pulse",
  the two-pianists story for `1/1`.
- <https://en.wikipedia.org/wiki/Generative_music> — Eno's definition, the wind
  chime, the gardening/engineering quote, Koan / Bloom / *Generative Music 1*,
  Reich's tape pieces as precursors, Wooller et al.'s four perspectives.
- <https://en.wikipedia.org/wiki/Drone_music> — sustained tone as content,
  small clusters, slight harmonic variation, "the base-level interaction
  between small clusters of pure tone becomes the music's content".
- <https://strudel.cc/learn/> — the pattern language itself; the signal
  functions were read from the local `@strudel/core` source
  (`signal.mjs`: `perlin`, `berlin`, `brand`, `rand`) rather than from docs.
- Local repo: `docs/rules.en.md`, `docs/pitfalls.en.md`, `docs/GRANULAR.md`,
  and the sibling tracks `tracks/ambient/04-phasing-glass-v2.js` (phasing) and
  `instruments/strudel/studies/01-fm-sine.js` / `02-saw-partials.js` (FM and additive
  basics).
