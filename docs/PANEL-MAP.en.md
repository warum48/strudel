# Panel entity map — what exists, what attaches to what

Working map of every sound entity in the panel, drawn as layers. This doc is the
source for a future help page ("How the panel is organised"). Everything here is
read from the registries, not guessed.

## The four layers

Every sound in a track passes through at most four layers. Each layer has
exactly one owner per lane/group.

```
1 SEQUENCER  who decides the notes   → FORM lane · Brain · Machine · Phrase editor
2 VOICE      what a note sounds like → native osc · Kabel worklet · WASM voice · samples
3 FX         color on top            → native lane FX · WASM SFX
4 MASTER     sum + master FX
```

The Harmony bus is NOT audio. It is a data side-channel between sequencers:
a leader publishes key/scale/chord, followers read it at a depth
(`chord > root > key > feel`). See `docs/HARMONY.en.md` and the COMPOSER diagram.

## Layer 1 — sequencers

| Sequencer | Who uses it | You control it by |
|---|---|---|
| FORM lane | 29 RIG presets (`web/rig-model.js` `RIG_PRESETS`) | drawing notes in the lane |
| Brain | shells only (Techno Riff, FM6 Synth) — `web/brain-registry.js`: `off, arp, riff, jazzPad, jazzSolo, listen` | brain knobs (root, density, seed…) |
| Machine sequencer | every complex instrument (ADD COMPLEX) | its own knobs; nothing else can drive its notes |
| Phrase editor | edits lane patterns (notes + drums) | the editor |

Rule: **only lanes and shells accept notes from you.** Machines are closed boxes
with knobs. A machine never accepts lane notes; it either follows harmony or
ignores the track completely.

## Layer 2 — voices

| Voice kind | Registry | Examples |
|---|---|---|
| Native superdough osc | `RIG_PRESETS` group `native` | acid, saw, sine, pad, supersaw, 15 `plaits_*` variants |
| Kabel worklet | `RIG_PRESETS` group `worklet` | acid303, bia, moogd |
| WASM voice (pooled, per note) | `web/strudex-voices.js` `VOICES` | braids, buchla259, akkord, morph (+ plaits preset in FORM) |
| WASM persistent voice | `web/acid-voice.js` `registerSound` | acid303w (slide/accent carry, one module per orbit) |
| Voice kits (for shells) | `web/voice-kits/` | stock, acid303, bia, fm6, acid303w |
| Samples | per machine / kit | drums, piano, vcsl, field recordings |

Rule: **a voice is mute without a sequencer.** The only way to play a voice
without code today is a FORM preset. `s('name')` in a track is the coded path.

## Layer 3 — FX

| FX kind | Registry | Attaches to |
|---|---|---|
| Native lane FX | `web/panel.js` `NATIVE_FX` (phaser, delay, reverb, tremolo, pan) | superdough lanes only (native osc / some kits); NOT WASM voices |
| WASM SFX (18) | `web/wasm-sfx.js` `EFFECTS` + manifest `kind: 'effect'` | any lane/group OR master, chainable per target |

**Every SFX is a processor — none generates sound without input.** The granular
family (Clouds, Monsoon, Beads, Glitch Master, Noise Shredder, Data Scar) mangles
input so deeply it can *feel* like a generator, but feed it silence and it stays
silent. That is by design; a true "generator effect" would be a voice, not an
effect (see Akkord kit: a synth was added as a voice, its echo as an effect).

## Harmony bus roles

From `web/composer-model.js` (`COMPOSER_HINTS`, `SOUND_ONLY`) and
`web/harmony-bus.js` (`HELPER_NAMES`, `FOLLOW_DEPTH`):

- **Publish (can Lead):** aetherPads, drone, darkDrone, sakamoto, minimalist,
  jazzPad, fm6Synth, technoRiff, windchimes, dubstep, hakken, marbles, morphTable.
- **Follow (Auto):** amon, dub, dubstep, hakken, windchimes, marbles, morphTable,
  fm6Synth, technoRiff, sakamoto, minimalist, drone, aetherPads (chord/root/key
  per its `FOLLOW_DEPTH`); jazzBass + jazzSolo (Jazz bus, chord); jazzDrummer
  (Jazz bus, feel only).
- **Sound only (no bus):** 9 drummers, grids, chopper, robots, aliens, inferno,
  testsignal, granular, psy, insects, birds.

Known gaps (fix candidates):
1. **Gabber Machine and Techno Phrase have no `COMPOSER_HINTS` entry** — they
   hover without copy in the COMPOSER diagram. Both are sound-only candidates
   (gabber) / key-publishing (technoPhrase has local key knobs).
2. **Name collision "Morph Table"**: WASM voice `morph` (FORM: "Morph Table
   (WASM)") vs complex instrument `morphTable` ("Morph Table"). Different things,
   same name — rename one.
3. **Three "acid 303" entities**: Kabel worklet `acid303` (FORM), WASM voice
   `acid303w` (persistent, used by Techno Phrase + voice kit), voice kit
   `acid303`. Works, but the help must spell out which is which.
4. **Two Plaits**: 15 native `plaits_*` FORM presets vs WASM `plaits` voice.
   Same engine name, different code paths.

## What attaches to what (matrix)

| Entity | Notes from you | Brain | Voice swap | Native lane FX | WASM SFX | Harmony bus |
|---|---|---|---|---|---|---|
| FORM lane | yes (draw) | no | preset fixed | superdough only | yes | no |
| Techno Riff shell | brain plans | 6 brains | 5 voice kits | per kit | yes | publishes root |
| FM6 Synth shell | brain plans | 6 brains | fm6 fixed | no | yes | publishes key/chord |
| Harmonic machine | own sequencer | built-in | no | no | yes | lead + follow |
| Sound-only machine | own sequencer | built-in | no | no | yes | no |
| Voice inside a shell | inherits shell | inherits | selector | inherits | yes | inherits |
| External instrument | own contract | own | own | no | if `wa` hook | no |

## Where each registry lives (single source of truth)

| To add a… | Edit | Plus |
|---|---|---|
| FORM oscillator preset | `web/rig-model.js` `RIG_PRESETS` (group native/worklet/wasm) | nothing — menu builds itself |
| WASM synth voice | manifest `synth` entry + `web/strudex-voices.js` `VOICES` | `RIG_PRESETS` entry to expose in FORM |
| WASM persistent voice | `web/acid-voice.js` pattern | voice kit for shell use |
| Voice kit for shells | `web/voice-kits/<name>.js` + `index.js` | nothing — selector builds itself |
| Brain | `web/brain-registry.js` | available to all shells automatically |
| Complex instrument | `web/<name>.js` + `web/panel.js` wiring + `COMPLEX_INSTRUMENTS` | `HELPER_INSTRUMENTS`, `tools/panel-helpers.mjs`, help, tests, `COMPOSER_HINTS` or `SOUND_ONLY` |
| WASM effect | manifest `effect` entry + `web/wasm-sfx.js` `EFFECTS` | optional viz in `SFX_VIZ` |

## Proposed conventions (to tidy the mess)

1. **Naming suffixes in UI labels**: voice presets end with "(WASM)" / "(worklet)"
   already — keep it; give complex instruments no suffix (they are Machines).
2. **One name = one entity.** Fix the Morph Table collision.
3. **Every complex instrument must appear in COMPOSER** — either
   `COMPOSER_HINTS` (harmonic) or `SOUND_ONLY`. Currently gabber + technophrase
   are missing.
4. **A new "sound generator" never goes into SFX.** Effects process; voices
   sound. If an incoming drop ships a generator, it becomes a voice (+ FORM
   preset if it should be playable without code).
5. **A voice without a FORM preset is invisible to non-coders.** Any new
   `s('x')` voice should get a `RIG_PRESETS` entry in the same change
   (Akkord was the counterexample).

## Blind spots and the fix plan

Blind spot = a place where the panel's real structure contradicts what a user
naturally expects. Ordered by how much they confuse.

### BS1 — Harmony metadata is scattered across four files
`COMPOSER_HINTS` + `SOUND_ONLY` (composer-model.js), `HELPER_NAMES` +
`FOLLOW_DEPTH` (harmony-bus.js), category regex (panel.js). Adding a machine
requires touching all four; miss one and the machine silently drops out of the
COMPOSER diagram (this already happened: gabber, technophrase have no hover
copy; gabber is even in HELPER_NAMES but not in the hints).
**Fix: merge.** One registry (`web/composer-model.js`) where each instrument
declares once: `{ harmonic, canLead, canFollow, bus, outBus, depth, copy }`.
harmony-bus derives `HELPER_NAMES`/`FOLLOW_DEPTH` from it; panel derives the
diagram copy. One declaration per instrument, four consumers.

### BS2 — ADD COMPLEX categories are title regexes
`module` = "not /drummer|machine/i" (panel.js `COMPLEX_CATEGORIES`). Rename a
machine's title and it silently jumps to another menu. **Fix: move** an
explicit `category` field into each `COMPLEX_INSTRUMENTS` entry; the regex
becomes a fallback only.

### BS3 — "Morph Table" is two different entities
WASM voice `morph` (FORM label "Morph Table (WASM)") vs complex instrument
`morphTable` (COMPOSER copy "Morph Table"). **Fix: split the name.** Voice →
"Morph Wave (WASM)" or instrument → "Morph CV" — pick one, one line change
(label only, not keys).

### BS4 — Same engine, several names
acid303 worklet (FORM) / acid303w persistent voice / acid303 voice kit;
15 native `plaits_*` presets vs WASM `plaits` voice. Nothing is broken, but the
help must disambiguate: **Acid 303 (Kabel)** / **Acid 303 W** / internal kit;
Plaits native vs Plaits WASM. **Fix: label prefixes in UI + one help table.**

### BS5 — SFX menu reads like a generator list
Flat menu of 18 processors; names like "Noise Shredder" and "Data Scar" imply
they make sound. They don't — no input, no output. **Fix: move + relabel.**
Group the SFX menu by role — Space (superverb, shimmer, afterneath, dubecho),
Texture (clouds, monsoon, beads, glitch, scar, shred), Mod (phase, phase12,
chorus, envelope, filterbank, warps), Color (rainbow, avalanche) — and keep the
"processor" framing in help. A true generator never enters EFFECTS.

### BS6 — FORM lanes are harmony-deaf
The sequencer a user touches most (FORM lanes) cannot follow the Harmony bus at
all: only machines and shells follow. So the chord bed drives machines while
your hand-drawn bass lane ignores it. **Fix: interconnect** — an optional lane
switch "Follow bus root/key": transpose lane notes to the leader's root (depth
root or key). Voice-agnostic, ~one transpose map at pattern query time. This is
the single highest-value connection to add.

### BS7 — Voice kits and FORM presets duplicate engines
bia and acid303 exist as both a Kabel FORM preset and a voice kit — separate
code, same instrument. **Fix: interchangeable** — long-term, derive FORM
presets from voice-kit descriptors (one voice descriptor registry, two
consumers), the way brain-registry already serves every shell. Do NOT make
machine voices swappable: machines are designed as closed boxes (identity +
CPU); the swappable path is the shell.

### BS8 — No architecture page in help
Users meet FORM, ADD COMPLEX, SFX, COMPOSER as four unrelated panels.
**Fix: move** this doc into help (`docs/help/pages/panel-map.md` + build),
linked from each panel's help header.

### Order of execution

1. **Data-only quick wins** (no audio behaviour): COMPOSER_HINTS for gabber +
   technophrase; Morph Table rename; SFX menu grouping; acid/plaits label
   prefixes.
2. **Registry merge**: harmony metadata single source (BS1) + `category` field
   (BS2). Touches every future integration — do before the next drop.
3. **Interconnect**: lane follow-harmony switch (BS6) + PANEL-MAP help page (BS8).
4. **Interchangeable**: voice-descriptor unification (BS7) — biggest, last.

### Explicitly do NOT

- Do not make machines accept lane notes — their value is being closed boxes.
- Do not move granular effects into voices — they are processors by design.
- Do not merge native/Kabel/WASM voice engines into one — the layers differ in
  CPU and per-note behaviour; keep them as three groups in one registry.
