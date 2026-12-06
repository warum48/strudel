# 03 · Schranz in Strudel (EN)

Mapping the Schranz roles to Strudel and this panel. Examples follow the project
rules: mini-notation only through `m(...)`, sliders inside the instrument tree,
cutoff sliders start at 50, layers muted with `gateOf`/`mask` rather than `gain(0)`.

---

## 1. Kick = attack + body + rumble

A sample kick plus a separately tuned sub tail covers the three jobs. The tail
is the bass: tune it to the key and give it the length the groove needs `[S4]`.

```js
// attack + body
$: s('bd')
  .struct(m('x*4'))
  .lpf(kick.cut)              // keep it controlled, not clean
  .shape(kick.grit)           // worklet: one per hit, keep it sparse
  .decay(kick.decay).sustain(0)
  .gain(kick.vol.mul(tlOr('kick')))
  .duckorbit(2).duckdepth(0.6).duckattack(0.12)
  .mask(gateOf('kick'))

// rumble / bass tail (orbit 2, ducked by the kick)
$: note(m('<c1 c1 c1 c1>'))
  .s('sine')
  .attack(0.004).decay(rumble.decay).sustain(0)
  .lpf(rumble.cut).lpq(1)
  .gain(rumble.vol.mul(tlOr('kick')))
  .orbit(2)
  .mask(gateOf('kick'))
```

Rules:

- one shared `roomsize`, one delay per role;
- `shape` is a worklet per event — fine on a 4-on-floor kick, not on 16ths;
- if the kick tail already carries the bass, drop the separate sub;
- `duckattack` is the **return time**, not the onset: 0.08–0.2 s pumps,
  0.01–0.02 s reads as a click. The target orbit must already have a sound,
  otherwise the engine logs "duck target orbit N does not exist".

---

## 2. Drives: two or three loops with different jobs

Each drive layer must differ in **function**, not just volume `[S3]`. In Strudel
that usually means a different sample, filter band and rhythm:

```js
// 1. percussive drive, acts like a hat pattern
$: s('hh')
  .struct(m('<[x ~ x ~ x ~ x ~] [x ~ x x ~ x x ~]>'))
  .hpf(600).lpf(drive1.cut)
  .gain(drive1.vol.mul(tlOr('drives')))

// 2. bright noisy texture
$: s('white')
  .struct(m('<[x ~ x x ~ x ~ x] [x x ~ x ~ x x ~]>'))
  .hpf(2200).lpf(drive2.cut)
  .decay(0.03).sustain(0)
  .gain(drive2.vol.mul(tlOr('drives')))

// 3. short bit-crushed edge
$: s('rim')
  .struct(m('<[~ x ~ x x ~ ~ x] [x ~ x ~ ~ x x ~]>'))
  .crush(drive3.crush)        // worklet: keep the layer sparse
  .decay(0.05).sustain(0)
  .gain(drive3.vol.mul(tlOr('drives')))
```

Do not clone the same pattern across three samples: that is the flat wall the
style warns about `[S3]`.

---

## 3. Percussion and ride

```js
// offbeat bounce
$: s('ht')
  .struct(m('~ ~ x ~ ~ ~ x ~'))
  .decay(0.08).sustain(0)
  .gain(perc.vol.mul(tlOr('perc')))

// ride as an energy switch, not a permanent layer
$: s('ride')
  .struct(m('<x*4 [x*4] x*4>'))
  .hpf(3500)
  .gain(ride.vol.mul(tlOr('ride')))
```

In SONG the ride comes and goes through TIMELINE values; in LOOP it is a switch.

---

## 4. Form: TIMELINE and gates

Use the project's native timeline pattern (see `tracks/techno/24-saw-partials-ramp.js`
for a full example):

```js
const TIMELINE = [
  { at: 0,  len: 16, name: 'INTRO',   values: { kick: 1, drives: 1, ride: 0, stab: 0 } },
  { at: 16, len: 16, name: 'BUILD',   values: { kick: 1, drives: 1, ride: 1, stab: 0 } },
  { at: 32, len: 16, name: 'DROP 1',  values: { kick: 1, drives: 1, ride: 1, stab: 1 } },
  { at: 48, len: 8,  name: 'BREAK',   values: { kick: 0, drives: 0, ride: 0, stab: 1 } },
  { at: 56, len: 16, name: 'BUILD 2', values: { kick: 1, drives: 1, ride: 1, stab: 1 } },
  { at: 72, len: 16, name: 'DROP 2',  values: { kick: 1, drives: 1, ride: 1, stab: 1 } },
  { at: 88, len: 32, name: 'OUTRO',   values: { kick: 1, drives: 1, ride: 0, stab: 0 } },
]
```

Every lane multiplies its gain by `tlOr(key)` and masks with `gateOf(key)`.

---

## 5. Panel integration

- Sliders live in the `instruments` tree, grouped by role (`kick`, `drives`,
  `perc`, `fx`), each timbre with its own knobs.
- Group mutes: put `mute: 'muteDrums'` on each instrument and declare
  `// @mutes muteDrums,…`. The mixer then draws the G button; there is no
  separate Mutes row anymore.
- Switches tied to TIMELINE are interactive only in LOOP and hidden in SONG;
  scenes declared via `// @scenes` stay visible.
- Cutoff lower bound is always 50; no negative literals in `slider(...)`.

---

## 6. CPU budget

- Drives: samples + biquad filters. Avoid `crush`/`shape` on 16th-note layers.
- One `shape` on the kick and maybe one on the rumble is enough.
- Keep worklets under ~150/s; check with `npm run cpu -- <file>`.
- Mute disabled layers at pattern level; silent worklets still cost CPU.
