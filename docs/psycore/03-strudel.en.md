# 03 · Psycore in Strudel (EN)

Psycore is event-based; in Strudel that means layers with very short envelopes,
glitch transforms and gates, all driven by one grid. Mini-notation goes through
`m(...)`, cutoff sliders start at 50, disabled layers are muted with
`gateOf`/`mask`.

---

## 1. Hybrid kick

A sample psy kick plus a synthesized, saturated body:

```js
$: s(m('bd*4'))
  .bank('RolandTR909')
  .gain(kick.vol.mul(tlOr('kick')))
  .lpf(kick.cut).lpq(1)
  .shape(kick.grit)             // worklet, 4 hits/bar at 200 BPM
  .decay(0.12).sustain(0)
  .mask(gateOf('kick'))

// speedcore layer: saturated sine, short body
$: note(m('g1*4'))
  .s(m('sine'))
  .penv(kick.penv).pdecay(kick.pdecay)
  .decay(kick.body).sustain(0)
  .shape(sat.drive)
  .lpf(kick.subcut).lpq(2)
  .gain(sat.vol.mul(tlOr('kick')))
  .mask(gateOf('kick'))
```

Bursts are a pattern choice, not a tempo change:

```js
const kickPat = modeIdx.pick([
  m('x*4'),                 // 4-on-floor
  m('x*8'),                 // 8th bursts
  m('[x*4] [x*8] x*4 x*8'), // uneven
])
```

---

## 2. Pierced bass + clean sub

```js
$: note(m('g1*16'))
  .s(m('sawtooth'))
  .bpf(bass.bp).bpq(bass.q)     // hollow band-pass ~400 Hz
  .shape(bass.drive)
  .crush(bass.crush)            // worklet: 13 events/s at 200 BPM
  .decay(0.035).sustain(0).release(0)
  .gain(bass.vol.mul(tlOr('bass')))
  .orbit(2)
  .mask(gateOf('bass'))

// clean sub, never distorted, same "bass" gate
$: note(m('g0'))
  .s(m('sine'))
  .lpf(60).lpq(1)
  .decay(0.12).sustain(0)
  .gain(sub.vol.mul(tlOr('bass')))
  .orbit(2)
  .mask(gateOf('bass'))
```

At 220 BPM a 16th is ~68 ms, so the bass notes are effectively clicks; keep the
sub clean or the low end becomes noise `[S2]`.

---

## 3. Glitch, noise and chopped voices

```js
$: s(m('speech'))
  .chop(8)                       // 8 fragments
  .sometimesBy(0.5, (p) => p.ply(3))
  .sometimesBy(0.35, (p) => p.rev())
  .gain(voice.vol.mul(tlOr('glitch')))
  .mask(gateOf('glitch'))

$: s(m('white'))
  .struct(modeIdx.pick([m('x*16'), m('x*32')]))
  .bpf(noise.bp).bpq(noise.q)
  .decay(0.02).sustain(0)
  .gain(noise.vol.mul(tlOr('glitch')))
  .mask(gateOf('glitch'))
```

`ply`/`rev`/`fast` are cheap; `crush`, `coarse`, `shape`, `striate` are heavier
and belong on sparse layers.

---

## 4. FM siren

```js
$: note(m('g4'))
  .s(m('sine'))
  .fm(siren.fm).fmh(siren.ratio)
  .vib(siren.vib).vibmod(siren.depth)
  .decay(0.3).sustain(0)
  .room(0.3).roomsize(6)
  .gain(siren.vol.mul(tlOr('siren')))
  .mask(gateOf('siren'))
```

Use it as an event (2–3 returns per track), not a continuous lead.

---

## 5. Tempo blocks without changing BPM

Keep the project at one tempo and change layer rate:

```js
const rate = tlVal('rate', 1)      // section: 0.5, 1, 2
$: s(m('bd*4'))
  .fast(rate)
  // ...
```

Or simulate 8th/16th bursts by doubling the struct within a section.

---

## 6. Layout and gates

```
kick / sat      — hybrid kick, share the low bus
bass / sub      — pierced bass + clean sub, orbit 2
glitch / noise  — micro-events, gated, sparse
siren           — FM event, gated
voice           — chopped sample, gated
fill            — one-bar explosion
```

Every lane multiplies its gain by `tlOr(key)`; the timeline gates whole roles.
Switches tied to the timeline are hidden in SONG and interactive in LOOP.

---

## 7. CPU at 200+ BPM

- 16th = 75 ms at 200, 68 ms at 220. A worklet per 16th is 13–15/s **per layer**.
- `shape` on the kick and one `crush` on the bass are acceptable; do not stack
  worklets on glitch, noise, hats and bass at once.
- Prefer `ply`, `rev`, `chop`, `degradeBy`, filters and sample playback for
  density; reserve worklets for character.
