---
title: STRUDEX · IDM Drummer
---

::: lead
A generative electronic drummer: **6 kicks, 8 snares and 12 clicks** — 26
synthesized voices, no samples. Every bar is built from the sliders, `seed`
and the current section, so the same settings always replay the same groove.
:::

## How it works

One bar is 16 steps with a second 32nd-note slot after each step (32 grid slots
total). Every slot is tested through priority layers: the higher the layer, the
more reliable the hit and the less often it is re-rolled.

| | L0 | L1 | L2 | L3 |
|---|---|---|---|---|
| **Kick** | beat 1, every bar | DnB point (step 10), stable 4 bars | garage (7, 8, 14), stable 2 bars | scattered, re-rolled every bar |
| **Snare** | beats 2 and 4 | near ghosts (7, 9, 14, 15), 4 bars | further ghosts (2, 6, 11, 13…), 2 bars | anywhere + 32nd drags |
| **Click** | off-beat 8ths (6, 14) | 2, 10, 8 | odd 16ths | 32nd micro-clicks |

A layer switches on once density passes its threshold. Each layer's random
decision is hashed from `(seed, section, layer, block, step)`, so a groove stays
put inside its block (4 or 2 bars) and changes between blocks. `chaos` adds
unexpected hits and drop-outs in the lower layers. Beat-1 kick never drops, and
leading hits (L0) are never shifted by swing or micro-timing.

## In a track (panel helper)

Press **ADD COMPLEX INSTRUMENT** in the TONE column and choose **IDM Drummer**
to insert a ready `$: idmDrummer({...})` lane with every option wrapped in
`slider(...)`. The controls appear under **TONE → IDM Drummer** (Brain, Kicks,
Snares, Clicks), and the `vol` row joins the MIXER with mute/solo and a level
meter. The helper follows the panel tempo and plays on top of the track's own
lanes. The standalone track `idm-drummer-140.js` additionally runs the 96-bar
form and scenes described above; the helper is one continuous lane.

## The visualization

Opening the IDM Drummer group shows a live 32nd-note display:

- **Family rows (KICK / SNR / CLK)** — one cell per step. A hit is drawn in the
  family colour with height by velocity; ratchets split the cell into their
  sub-hits, and micro-timing hits sit in their quarter of the cell.
- **LAY** — the same priority layers L0–L3 as in *How it works*: four rows, one
  per layer, showing which layer fired at each step (a cell can hold several
  families).
- **Voice ids** — the voices chosen for the current step (`k2`, `s4`, `c7` ...).
- **Header** — density, chaos and seed.
- **Footer** — bar, step and the voices of the current step.

The picture is computed from the same planner the audio uses, so it follows
every knob move.

## Voices

**Kicks** — Deep, Punch, Sub blip, FM thump, Knock, Hollow. Muffled by default,
with low-pass shaping.

**Snares** — Body, Rim knock, Thump, Snap, Clank, Hiss, Tom knock, Ping.
Electronic rather than 909-style.

**Clicks** — Impulse, Hi blip, Square blip, Pop, FM glitch, Zap, Dust, Dull
tick, Tonal blip, Metal tick, Brown tick, PWM blip. They sit on one axis from
dry noise ticks to tonal/FM blips: `click_set` moves along it, `click_var` sets
how varied the family is.

Every voice has its own **vol**, **tune** (12 = original) and **dec** (decay
multiplier).

## Controls

Group **brain.pattern**:

- `dens` — master density; `kick`, `snare`, `click` — per-instrument density
  (0 turns that voice off).
- `chaos` — extra drop-outs and unexpected hits; 0 is a static groove.
- `feel` — priority: 0 = DnB (step 10 first), 1 = garage (7, 8, 14 first).
- `anchor` — chance of the beat-1 kick on bars 2–4 of a phrase (bar 1 always).
- `ghost` — how readily the quiet ghost layers appear.
- `fill` — fills at the end of 4- and 8-bar phrases.
- `ratchet`, `swing`, `micro` — 2–4× repeats, swing on late layers, and small
  late micro-shifts.
- `seed` — the drummer's random character; change it for a new groove.
- `kick_var`, `snare_var` — how many different kicks / snares are used.
- `click_set`, `click_var` — click tone axis and click variety.
- `width` — stereo spread (kick stays centered).
- `rev_snare`, `rev_click` — reverb sends; kicks stay dry.
- `master` — output level; `fx.reverb.size` — shared room size.

## Scenes

- **dnb** — DnB priority with straight timing and light ratchets.
- **garage** — garage priority with heavy swing on the late layers.
- **broken** — denser, more chaos and ratchets, half-way `feel`.
- **sparse** — low density, few ghosts, no ratchets.
- **clickstorm** — clicks dominate: kick and snare pulled back, busy micro-clicks and ratchets.

## Form

96 bars in eight sections: **INTRO**, **BUILD**, **DNB**, **GARAGE**,
**BROKEN**, **STORM**, **PEAK**, **OUTRO**. Each section re-rolls the groove;
density and chaos are automated along the form. DNB and GARAGE lock `feel`,
STORM pulls the kick back and pushes clicks, PEAK is the densest stretch, and
OUTRO thins out.

## Things to try

- Lower `dens` and `snare`/`click` for a minimal intro; raise `ghost` and `fill`
  for a busy IDM breakdown.
- Sweep `click_set` from dry ticks to FM blips to change the top end without
  touching the kick.
- Use `chaos` around 0.2–0.4 for human variation; go past 0.6 for broken,
  unpredictable hits.
- `anchor` below 1 lets the beat-1 kick skip on bars 2–4 while keeping bar 1
  anchored.
- Combine `ratchet` with `swing` and `micro` for rolls and dragging late hits.
