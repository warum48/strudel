// techno - SCHRANZ - IRON - 152 BPM - F# phrygian - 186 bars (~4:53) - native arrange
// Lineup (stock strudel.cc only, no WASM voices / SFX):
//   909 kick (attack+body) + constant-pitch sine tail tuned to F#1 + the same
//   kick through a long wet reverb = rumble (ducked by the kick),
//   three drives with different jobs (909 hat / resonant noise / crushed rim),
//   909 ride as the energy switch, offbeat tom, 909 clap on 2 and 4,
//   industrial metal + factory hits, one short saw bass pulse, ONE detuned
//   supersaw dyad stab hook (the only melodic idea, mutated A -> B -> C),
//   a drone + dark noise bed for the breakdown, noise riser in the builds.
// Form: HP intro -> intro -> ride -> break -> build -> 1 bar gap -> drop 1 (+B)
//   -> stripped -> build 2 -> gap -> drop 2A -> drop 2B (peak) -> stripped
//   -> DJ outro -> HP tail. Roles come and go; the groove itself never changes.
// Playbook: docs/schranz/README.en.md. Mini-notation only through m(...).
// Levels are constant per layer; energy = roles, density, filter openings.
const BPM = 152
setcpm(BPM / 4) // one cycle = one 4/4 bar = 1579 ms

if (typeof samples === 'function') {
  samples('github:tidalcycles/Dirt-Samples')
}

const UI = {}

// -- global mix -------------------------------------------------
const verb = slider(0.22, 0, 0.6, 0.01)
const duck = slider(0.62, 0, 1, 0.01)
const duckRel = slider(0.12, 0.03, 0.3, 0.005)

const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      vol: slider(0.6, 0, 1, 0.01),
      tune: slider(1, 0.7, 1.4, 0.01),
      cut: slider(230, 50, 800, 5),
      shape: slider(0.4, 0, 0.9, 0.01),
      decay: slider(0.26, 0.06, 0.5, 0.01),
    },
    sub: {
      name: 'Kick tail (F#1)',
      vol: slider(0.34, 0, 0.8, 0.01),
      cut: slider(95, 50, 200, 1),
      decay: slider(0.32, 0.1, 0.8, 0.01),
    },
    rumble: {
      name: 'Rumble',
      vol: slider(0.22, 0, 0.8, 0.01),
      cut: slider(160, 50, 400, 5),
      decay: slider(0.55, 0.15, 1.4, 0.01),
      drive: slider(0.7, 0, 0.95, 0.01),
      size: slider(7, 2, 10, 0.5),
    },
    ride: {
      name: 'Ride',
      vol: slider(0.08, 0, 0.3, 0.01),
      cut: slider(9000, 50, 14000, 100),
      decay: slider(0.1, 0.03, 0.4, 0.01),
    },
    perc: {
      name: 'Offbeat perc',
      vol: slider(0.1, 0, 0.35, 0.01),
      cut: slider(2200, 50, 9000, 50),
      decay: slider(0.06, 0.02, 0.2, 0.005),
    },
    tom: {
      name: 'Low tom',
      vol: slider(0.15, 0, 0.45, 0.01),
      cut: slider(700, 50, 4000, 20),
      decay: slider(0.25, 0.06, 0.8, 0.01),
    },
    clap: {
      name: 'Clap',
      vol: slider(0.13, 0, 0.4, 0.01),
      cut: slider(3500, 50, 9000, 50),
      decay: slider(0.12, 0.03, 0.4, 0.01),
    },
    metal: {
      name: 'Industrial metal',
      vol: slider(0.12, 0, 0.35, 0.01),
      cut: slider(2500, 50, 9000, 50),
      q: slider(8, 0, 18, 0.5),
      speed: slider(0.8, 0.4, 1.5, 0.01),
    },
    ind: {
      name: 'Factory hit',
      vol: slider(0.13, 0, 0.4, 0.01),
      cut: slider(1800, 50, 6000, 20),
      speed: slider(0.6, 0.4, 1.2, 0.01),
      decay: slider(0.25, 0.05, 0.8, 0.01),
    },
  },
  drives: {
    name: 'Drives',
    d1: {
      name: 'Drive - hat',
      vol: slider(0.16, 0, 0.5, 0.01),
      cut: slider(5200, 50, 16000, 100),
      decay: slider(0.03, 0.01, 0.12, 0.002),
    },
    d2: {
      name: 'Drive - noise',
      vol: slider(0.085, 0, 0.4, 0.005),
      cut: slider(2600, 50, 12000, 50),
      res: slider(6, 0, 18, 0.5),
      decay: slider(0.03, 0.01, 0.15, 0.002),
    },
    d3: {
      name: 'Drive - crushed rim',
      vol: slider(0.1, 0, 0.4, 0.01),
      cut: slider(3400, 50, 12000, 50),
      crush: slider(7, 1, 16, 1),
      decay: slider(0.035, 0.01, 0.15, 0.002),
    },
  },
  synths: {
    name: 'Synths',
    bass: {
      name: 'Saw bass pulse',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(80, 50, 600, 5),
      res: slider(8, 0, 18, 0.5),
      env: slider(3, 0, 8, 0.1),
      decay: slider(0.12, 0.03, 0.4, 0.005),
      drive: slider(0.5, 0, 0.9, 0.01),
      unison: slider(2, 1, 4, 1),
      detune: slider(0.04, 0, 0.4, 0.01),
    },
    stab: {
      name: 'Dyad stab',
      vol: slider(0.12, 0, 1, 0.005),
      cut: slider(900, 50, 6000, 20),
      res: slider(8, 0, 18, 0.5),
      env: slider(3, 0, 8, 0.1),
      decay: slider(0.08, 0.02, 0.3, 0.005),
      drive: slider(0.5, 0, 0.9, 0.01),
      dist: slider(1, 0, 4, 0.1),
      unison: slider(3, 1, 4, 1),
      detune: slider(0.12, 0, 0.4, 0.01),
      spread: slider(0.25, 0, 1, 0.01),
    },
    drone: {
      name: 'Break drone',
      vol: slider(0.1, 0, 0.4, 0.005),
      cut: slider(700, 50, 3000, 10),
      att: slider(1.6, 0.1, 4, 0.05),
    },
  },
  fx: {
    name: 'FX',
    dark: {
      name: 'Dark bed',
      vol: slider(0.07, 0, 0.25, 0.005),
      cut: slider(280, 50, 900, 10),
    },
    riser: {
      name: 'Riser',
      vol: slider(0.1, 0, 0.4, 0.01),
      cut: slider(1400, 50, 9000, 50),
      res: slider(8, 0, 20, 0.5),
    },
    reverb: {
      name: 'Room',
      size: slider(4, 1, 8, 0.5),
    },
    air: {
      name: 'Air tail',
      size: slider(6, 2, 10, 0.5),
    },
  },
}
const { drums, drives, synths, fx } = instruments

// -- automation: section-relative multipliers (x1 = neutral) -----
const AUTOMATION = [
  { path: 'drums.kick.cut', points: [['INTRO_HP', 0, 0.55], ['INTRO_HP', 16, 1], ['DROP2B', 0, 1.25], ['STRIPPED2', 0, 1]] },
  { path: 'drums.rumble.cut', points: [['INTRO', 0, 0.7], ['RIDE', 0, 1], ['BUILD', 0, 0.8], ['BUILD', 8, 1.3], ['DROP1', 0, 1], ['DROP2B', 0, 1.25], ['STRIPPED2', 0, 1], ['OUTRO', 0, 1], ['OUTRO', 24, 0.6]] },
  { path: 'drives.d1.cut', points: [['INTRO_HP', 0, 0.6], ['INTRO', 0, 0.8], ['RIDE', 0, 1], ['BREAK', 0, 0.6], ['BUILD', 0, 0.8], ['BUILD', 8, 1.4], ['DROP1', 0, 1], ['STRIPPED', 0, 0.7], ['BUILD2', 0, 0.8], ['BUILD2', 8, 1.5], ['DROP2A', 0, 1], ['DROP2B', 0, 1.3], ['STRIPPED2', 0, 0.8], ['OUTRO', 0, 0.9], ['OUTRO', 24, 0.5]] },
  { path: 'drives.d2.cut', points: [['INTRO', 0, 0.6], ['RIDE', 0, 1], ['BREAK', 0, 0.5], ['BREAK', 8, 1.2], ['BUILD', 8, 1.5], ['DROP1', 0, 1], ['STRIPPED', 0, 0.7], ['BUILD2', 8, 1.5], ['DROP2A', 0, 1], ['DROP2B', 0, 1.3], ['STRIPPED2', 0, 0.8], ['OUTRO', 24, 0.6]] },
  { path: 'synths.stab.cut', points: [['BREAK', 0, 0.6], ['BUILD', 0, 0.8], ['BUILD', 8, 1.3], ['DROP1', 0, 0.8], ['DROP1B', 0, 1.2], ['STRIPPED', 0, 1], ['BUILD2', 0, 0.9], ['BUILD2', 8, 1.4], ['DROP2A', 0, 1], ['DROP2B', 0, 1.5], ['STRIPPED2', 0, 1]] },
  { path: 'synths.bass.cut', points: [['INTRO', 0, 0.8], ['DROP1', 0, 1], ['DROP2B', 0, 1.3], ['STRIPPED2', 0, 1], ['OUTRO', 0, 1], ['OUTRO', 24, 0.7]] },
  { path: 'synths.drone.cut', points: [['BREAK', 0, 0.4], ['BREAK', 8, 1.2], ['BUILD', 8, 1.5]] },
  { path: 'fx.dark.cut', points: [['INTRO', 0, 0.7], ['BREAK', 0, 1], ['BUILD', 8, 1.5], ['DROP1', 0, 0.8]] },
  { path: 'fx.riser.cut', points: [['BUILD', 0, 0.4], ['BUILD', 8, 2.5], ['BUILD2', 0, 0.4], ['BUILD2', 8, 2.5]] },
]

const sectionStart = (name) => SECTION_START[name] ?? TL_TOTAL
const autoDef = (path) => AUTOMATION.find((a) => a.path === path)
const autoPoints = (path) => {
  const def = autoDef(path)
  if (!def || def.off === true) return []
  return (def.points || []).map((p) => p.length >= 3
    ? [sectionStart(p[0]) + Number(p[1]), Number(p[2])]
    : [Number(p[0]), Number(p[1])])
}
const autoCurve = (path) => {
  const def = autoDef(path)
  if (!def || def.off === true) return pure(1)
  const pts = autoPoints(path)
  if (!pts.length) return pure(1)
  const segs = []
  let pos = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i]
    const [b, vb] = pts[i + 1]
    if (a > pos) segs.push([a - pos, pure(1)])
    if (b > a) segs.push([b - a, def.step === true || va === vb ? pure(va) : saw.range(va, vb).slow(b - a)])
    pos = b
  }
  if (pos < TL_TOTAL) segs.push([TL_TOTAL - pos, pure(pts[pts.length - 1][1])])
  return arrange(...segs)
}

// -- material ---------------------------------------------------
// Phrase vars are read by `npm run tension` (one bar per line).
const phrase = (bars) => m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')

// Drives: 16-step grids, two alternating bars. mode 0 straight, 1 broken, 2 peak wall.
const D1 = [
  m('<[~ x x x ~ x x x ~ x x x ~ x x x] [~ x x x ~ x x x ~ x x x ~ x x ~]>'),
  m('<[~ x ~ x ~ x x x ~ x ~ x x x ~ x] [~ x x ~ ~ x ~ x ~ x x x ~ x x x]>'),
  m('<[x x x x ~ x x x x x x x ~ x x x] [~ x x x x x x ~ ~ x x x x x ~ x]>'),
]
const D2 = [
  m('<[~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~] [~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ x ~ ~]>'),
  m('<[~ ~ x ~ ~ x ~ x ~ ~ x ~ ~ x ~ x] [~ x ~ x ~ ~ x ~ ~ x ~ x ~ ~ x ~]>'),
  m('<[~ x x ~ ~ x ~ x ~ x x ~ ~ x ~ x] [~ x ~ x ~ x x ~ ~ x ~ x ~ x x ~]>'),
]
const D3 = [
  m('<[~ x ~ ~ ~ ~ x ~ ~ x ~ ~ ~ ~ x ~] [~ ~ x ~ ~ x ~ ~ ~ ~ x ~ ~ x ~ ~]>'),
  m('<[~ x ~ x ~ ~ x ~ ~ x ~ x ~ ~ x ~] [x ~ ~ x ~ x ~ ~ x ~ x ~ ~ x ~ x]>'),
  m('<[~ x ~ x ~ x x ~ ~ x ~ x ~ x x ~] [x ~ x ~ ~ x ~ x x ~ x ~ ~ x ~ x]>'),
]
const RIDE = [
  m('<[~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~] [~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ x x ~]>'),
  m('<[~ ~ x ~ ~ x x ~ ~ ~ x ~ ~ ~ x x] [~ ~ x ~ ~ ~ x ~ ~ x x ~ ~ ~ x ~]>'),
  m('<[~ x x ~ ~ x x ~ ~ x x ~ ~ x x ~] [~ x x ~ ~ x x ~ ~ x x ~ ~ x x x]>'),
]

// Stab hook: F# dyads (root + fifth), a semitone step up (g/d) only as colour.
// A = offbeat 8ths, B = syncopated 16ths, C = B an octave up for the peak.
const STAB_A = phrase([
  '~ ~ [f#2,c#3] ~ ~ ~ [f#2,c#3] ~ ~ ~ [f#2,c#3] ~ ~ ~ [f#2,c#3] ~',
  '~ ~ [f#2,c#3] ~ ~ ~ [f#2,c#3] ~ ~ ~ [f#2,c#3] ~ ~ ~ [g2,d3] ~',
  '~ ~ [f#2,c#3] ~ ~ ~ [f#2,c#3] ~ ~ ~ [f#2,c#3] ~ ~ ~ [f#2,c#3] ~',
  '~ ~ [f#2,c#3] ~ ~ ~ [f#2,c#3] ~ ~ ~ [f#2,c#3] ~ ~ [g2,d3] [f#2,c#3] ~',
])
const STAB_B = phrase([
  '~ ~ [f#2,c#3] [f#2,c#3] ~ ~ [f#2,c#3] ~ ~ ~ [f#2,c#3] [f#2,c#3] ~ ~ [f#2,c#3] ~',
  '~ ~ [f#2,c#3] [f#2,c#3] ~ ~ [f#2,c#3] ~ ~ ~ [g2,d3] [g2,d3] ~ ~ [f#2,c#3] ~',
  '~ ~ [f#2,c#3] [f#2,c#3] ~ ~ [f#2,c#3] ~ ~ ~ [f#2,c#3] [f#2,c#3] ~ ~ [f#2,c#3] ~',
  '~ ~ [f#2,c#3] ~ ~ [f#2,c#3] [g2,d3] ~ ~ ~ [f#2,c#3] ~ [e2,b2] ~ [f#2,c#3] ~',
])
const STABS = [note(STAB_A), note(STAB_B), note(STAB_B).ctranspose(12)]

// Saw bass pulse: one note, short, off the kick. F#1.
const BASS_PULSE = [
  m('~ x ~ ~ ~ x ~ ~'),
  m('~ x ~ ~ ~ x ~ x'),
  m('~ x ~ x ~ x ~ x'),
]

// Breakdown drone: two slow chords, no tritone, no pop dominant.
const DRONE = note(m('<[f#2,c#3,e3,a3] [f#2,c#3,e3,b3]>/4'))

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// -- native arrange: one scene per section -----------------------
const SCENE_DEFAULTS = {
  mode: 0, stabPart: 0, hp: 0,
  kick: 0, sub: 0, rumble: 0, bass: 0,
  d1: 0, d2: 0, d3: 0,
  ride: 0, perc: 0, tom: 0, clap: 0, metal: 0, ind: 0,
  stab: 0, drone: 0, dark: 0, riser: 0,
}

const scene = (overrides, start) => {
  const v = { ...SCENE_DEFAULTS, ...overrides }
  // Nested arrange resets local time to 0: shift the global automation back
  // by the section start so local cycle 0 reads the real global value.
  const autoAt = (path) => autoCurve(path).early(start)
  const mode = v.mode ?? 0
  return stack(
    // KICK attack + body: one 909 sample, constant pitch, plain filter + shape.
    // Four per bar, so one shaper worklet per hit is cheap. It owns the duck.
    s(m('bd*4')).bank('RolandTR909')
      .speed(drums.kick.tune)
      .gain(drums.kick.vol.mul(v.kick))
      .shape(drums.kick.shape)
      .hpf(v.hp > 0.5 ? 320 : 28)
      .lpf(drums.kick.cut.mul(autoAt('drums.kick.cut'))).lpq(1)
      .decay(drums.kick.decay).sustain(0).release(0.02)
      .duckorbit(2).duckdepth(duck).duckattack(duckRel),

    // KICK TAIL: sine at F#1, constant pitch (no glide), the tail reads as a note.
    note(m('f#1*4')).s('sine')
      .attack(0.004).decay(drums.sub.decay).sustain(0).release(0.03)
      .gain(drums.sub.vol.mul(v.sub))
      .lpf(drums.sub.cut).lpq(1)
      .pan(0.5),

    // RUMBLE: the kick into a long wet room, saturated, low-passed. Orbit 2 is
    // the ducked bass orbit; this is its only reverb lane (one roomsize).
    s(m('bd*4')).bank('RolandTR909')
      .gain(drums.rumble.vol.mul(v.rumble))
      .attack(0.004).decay(drums.rumble.decay).sustain(0)
      .shape(drums.rumble.drive)
      .lpf(drums.rumble.cut.mul(autoAt('drums.rumble.cut'))).lpq(5)
      .room(0.95).roomsize(drums.rumble.size)
      .orbit(2).pan(0.5),

    // BASS PULSE: one short saw note, off the kick, ducked.
    note(m('f#1')).s('supersaw')
      .struct(BASS_PULSE[Math.min(mode, 2)])
      .unison(synths.bass.unison).detune(synths.bass.detune).spread(0)
      .gain(synths.bass.vol.mul(v.bass))
      .shape(synths.bass.drive)
      .lpf(synths.bass.cut.mul(autoAt('synths.bass.cut'))).lpq(synths.bass.res)
      .lpenv(synths.bass.env).lpa(0.002).lpd(0.05)
      .decay(synths.bass.decay).sustain(0).release(0.04)
      .orbit(2).pan(0.5),

    // DRIVE 1: 909 closed hat, kick-free 16ths. Plain filters, no worklet.
    s('hh').bank('RolandTR909')
      .n(m('<2 3 2 1>'))
      .struct(D1[mode])
      .gain(drives.d1.vol.mul(v.d1).mul(m('<.9 .5 .75 .45>')))
      .hpf(500).lpf(drives.d1.cut.mul(autoAt('drives.d1.cut'))).lpq(1)
      .decay(drives.d1.decay).sustain(0)
      .pan(0.5),

    // DRIVE 2: resonant white-noise ticks, a different function (bright texture).
    s('white')
      .struct(D2[mode])
      .gain(drives.d2.vol.mul(v.d2))
      .hpf(1200).lpf(drives.d2.cut.mul(autoAt('drives.d2.cut'))).lpq(drives.d2.res)
      .decay(drives.d2.decay).sustain(0)
      .pan(0.5),

    // DRIVE 3: short bit-crushed rim, the rhythmic edge (sparse: worklet per hit).
    s('rim').bank('RolandTR909')
      .struct(D3[mode])
      .gain(drives.d3.vol.mul(v.d3))
      .crush(drives.d3.crush)
      .hpf(300).lpf(drives.d3.cut)
      .decay(drives.d3.decay).sustain(0),

    // RIDE: the energy switch. Offbeat, velocity-varied, short room.
    s('rd').bank('RolandTR909')
      .struct(RIDE[mode])
      .velocity(m('<.65 1 .55 .9 .7 1 .5 .85>'))
      .gain(drums.ride.vol.mul(v.ride))
      .hpf(700).lpf(drums.ride.cut)
      .decay(drums.ride.decay).sustain(0)
      .room(verb.mul(0.5)).roomsize(fx.reverb.size)
      .pan(0.4),

    // OFFBEAT PERC: 909 high tom, the bounce between kicks.
    s('ht').bank('RolandTR909')
      .struct(m('~ ~ x ~ ~ ~ x ~'))
      .gain(drums.perc.vol.mul(v.perc))
      .hpf(400).lpf(drums.perc.cut)
      .decay(drums.perc.decay).sustain(0)
      .pan(rand.mul(0.3).add(0.35))
      .room(verb.mul(0.4)).roomsize(fx.reverb.size),

    // LOW TOM: phrase-end accent every 4 bars, like a second kick for one beat.
    s('lt').bank('RolandTR909')
      .struct(m('<[~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ x ~ x x]>'))
      .gain(drums.tom.vol.mul(v.tom))
      .lpf(drums.tom.cut).lpq(2)
      .decay(drums.tom.decay).sustain(0)
      .room(verb.mul(0.8)).roomsize(fx.reverb.size),

    // CLAP: backbeat on 2 and 4 only.
    s('cp').bank('RolandTR909')
      .struct(m('~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~'))
      .velocity(m('<.8 1 .7 1>'))
      .gain(drums.clap.vol.mul(v.clap))
      .hpf(500).lpf(drums.clap.cut)
      .decay(drums.clap.decay).sustain(0)
      .room(verb.mul(1.1)).roomsize(fx.reverb.size),

    // INDUSTRIAL METAL: dirt-samples metal, resonant, sparse accents.
    s('metal')
      .n(m('<0 3 5 2>'))
      .struct(m('<[x ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ x ~ ~ ~]>'))
      .speed(drums.metal.speed)
      .gain(drums.metal.vol.mul(v.metal))
      .lpf(drums.metal.cut).lpq(drums.metal.q)
      .room(verb.mul(1.0)).roomsize(fx.reverb.size)
      .pan(sine.slow(16).range(0.35, 0.65)),

    // FACTORY HIT: one hit per 8 bars, a different sample each time.
    s('industrial')
      .n(m('<0 1 2 3>').slow(8))
      .struct(m('<x ~ ~ ~ ~ ~ ~ ~>'))
      .speed(drums.ind.speed)
      .gain(drums.ind.vol.mul(v.ind))
      .lpf(drums.ind.cut).lpq(3)
      .decay(drums.ind.decay).sustain(0)
      .room(verb.mul(1.0)).roomsize(fx.reverb.size)
      .pan(rand.mul(0.4).add(0.3)),

    // STAB HOOK: detuned supersaw dyads, short, filter envelope, a touch of grit.
    STABS[Math.min(v.stabPart, 2)].s('supersaw')
      .unison(synths.stab.unison).detune(synths.stab.detune).spread(synths.stab.spread)
      .gain(synths.stab.vol.mul(v.stab))
      .shape(synths.stab.drive)
      .distort(synths.stab.dist)
      .lpf(synths.stab.cut.mul(autoAt('synths.stab.cut'))).lpq(synths.stab.res)
      .lpenv(synths.stab.env).lpa(0.002).lpd(0.04)
      .decay(synths.stab.decay).sustain(0).release(0.03)
      .room(verb.mul(0.4)).roomsize(fx.reverb.size)
      .pan(0.5),

    // BREAK DRONE: two slow chords on the air orbit (own roomsize, own orbit).
    DRONE.s('sawtooth')
      .attack(synths.drone.att).decay(1).sustain(0.8).release(2.5)
      .gain(synths.drone.vol.mul(v.drone))
      .hpf(120).lpf(synths.drone.cut.mul(autoAt('synths.drone.cut'))).lpq(1)
      .chorus(0.3)
      .room(0.5).roomsize(fx.air.size)
      .orbit(3).pan(0.5),

    // DARK BED: low filtered pink noise, no sweep.
    s('pink').slow(8)
      .attack(2).release(3)
      .gain(fx.dark.vol.mul(v.dark))
      .lpf(fx.dark.cut.mul(autoAt('fx.dark.cut'))).lpq(1)
      .room(0.35).roomsize(fx.air.size)
      .orbit(3).pan(0.5),

    // RISER: noise swell in the builds only.
    s('white').slow(2)
      .attack(1.6).release(0.4)
      .gain(fx.riser.vol.mul(v.riser))
      .bpf(fx.riser.cut.mul(autoAt('fx.riser.cut'))).bpq(fx.riser.res)
      .room(0.5).roomsize(fx.air.size)
      .orbit(3).pan(0.5),
  ).filter(audible)
}

const ALL = { kick: 1, sub: 1, rumble: 1, bass: 1, d1: 1, d2: 1, d3: 1, ride: 1, perc: 1, tom: 1, clap: 1, metal: 1, ind: 1, stab: 1, dark: 1 }

const FORM = [
  { name: 'INTRO_HP', bars: 16, values: { hp: 1, kick: 1, d1: 1 } },
  { name: 'INTRO', bars: 16, values: { kick: 1, sub: 1, rumble: 1, bass: 1, d1: 1, d2: 1, perc: 1, dark: 1 } },
  { name: 'RIDE', bars: 16, values: { mode: 1, kick: 1, sub: 1, rumble: 1, bass: 1, d1: 1, d2: 1, d3: 1, ride: 1, perc: 1, dark: 1 } },
  { name: 'BREAK', bars: 8, values: { d2: 1, perc: 1, metal: 1, ind: 1, stab: 1, drone: 1, dark: 1 } },
  { name: 'BUILD', bars: 8, values: { ...ALL, mode: 1, clap: 0, drone: 1, riser: 1 } },
  { name: 'GAP', bars: 1, values: {} },
  { name: 'DROP1', bars: 24, values: { ...ALL } },
  { name: 'DROP1B', bars: 8, values: { ...ALL, mode: 1, stabPart: 1 } },
  { name: 'STRIPPED', bars: 8, values: { kick: 1, sub: 1, rumble: 1, bass: 1, d1: 1, perc: 1, dark: 1 } },
  { name: 'BUILD2', bars: 8, values: { ...ALL, mode: 1, stabPart: 1, riser: 1 } },
  { name: 'GAP2', bars: 1, values: {} },
  { name: 'DROP2A', bars: 16, values: { ...ALL, mode: 1, stabPart: 1 } },
  { name: 'DROP2B', bars: 16, values: { ...ALL, mode: 2, stabPart: 2 } },
  { name: 'STRIPPED2', bars: 8, values: { mode: 1, kick: 1, sub: 1, rumble: 1, bass: 1, d1: 1, d2: 1, ride: 1, perc: 1, dark: 1 } },
  { name: 'OUTRO', bars: 24, values: { kick: 1, sub: 1, rumble: 1, bass: 1, d1: 1, d2: 1, perc: 1, dark: 1 } },
  { name: 'OUTRO_HP', bars: 8, values: { hp: 1, kick: 1, d1: 1 } },
]

const SECTION_START = {}
let _at = 0
for (const s of FORM) { SECTION_START[s.name] = _at; _at += s.bars }
const TL_TOTAL = _at
const SCENES = {}
for (const s of FORM) SCENES[s.name] = scene(s.values, SECTION_START[s.name])

$: arrange(...FORM.map((s) => [s.bars, SCENES[s.name]]))
