// techno - SCHRANZ - FORGE - 154 BPM - B phrygian - 218 bars (~5:40) - native arrange
// Fresh build (not derived from 25-schranz-beton). Stock strudel.cc sounds only: no WASM voices, no UI.sfx.
//   Kick   : 909 Bassdrum-04 tuned to B1 (61.7 Hz), s-curve saturation (tail stays up, attack stays punchy)
//   Rumble : rolling sine bass on the 16ths between the kicks, saturated AFTER the filter, hard-ducked
//   Top    : 16th hat carpet with accents, offbeat open hat, ride on the "a"s, clap on 2/4,
//            tuned noise blips in a 3-3-3 cross-rhythm, low-tom phrase fills, metal/factory hits
//   Hook   : one detuned supersaw dyad riff (A -> B -> C), the only melodic idea
//   Break  : two-chord drone + dark noise bed + riser
// Audition lanes: set SOLO = ['kick', 'rumble'] etc. (null = everything).
const BPM = 154
setcpm(BPM / 4) // one cycle = one 4/4 bar = 1558 ms

if (typeof samples === 'function') {
  samples('github:tidalcycles/Dirt-Samples')
}

const UI = {}
const SOLO = null
const lane = (name, pat) => (SOLO && !SOLO.includes(name) ? silence : pat)

// -- instruments ------------------------------------------------
const duck = slider(0.62, 0, 1, 0.01)
const duckRel = slider(0.12, 0.03, 0.3, 0.005)
const verb = slider(0.2, 0, 0.6, 0.01)

const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      vol: slider(0.5, 0, 1, 0.01),
      tune: slider(1.046, 0.9, 1.2, 0.001),
      clip: slider(0.9, 0.3, 1.5, 0.01),
      cut: slider(7000, 50, 12000, 100),
      drive: slider(1.5, 0, 5, 0.1),
      dvol: slider(0.66, 0.2, 1, 0.01),
    },
    click: {
      name: 'Kick click',
      vol: slider(0.28, 0, 0.6, 0.005),
      cut: slider(6000, 50, 14000, 100),
    },
    rumble: {
      name: 'Rumble',
      vol: slider(0.3, 0, 1, 0.01),
      cut: slider(80, 50, 200, 1),
      decay: slider(0.11, 0.04, 0.4, 0.005),
      drive: slider(2.5, 0, 6, 0.1),
      dvol: slider(0.55, 0.2, 1, 0.01),
    },
    hat: {
      name: 'Closed hat',
      vol: slider(0.3, 0, 0.8, 0.01),
      cut: slider(9000, 50, 16000, 100),
      decay: slider(0.05, 0.01, 0.12, 0.002),
    },
    oh: {
      name: 'Open hat',
      vol: slider(0.2, 0, 0.8, 0.01),
      cut: slider(10000, 50, 16000, 100),
      decay: slider(0.11, 0.04, 0.4, 0.005),
    },
    ride: {
      name: 'Ride',
      vol: slider(0.16, 0, 0.6, 0.01),
      cut: slider(11000, 50, 16000, 100),
      decay: slider(0.09, 0.03, 0.4, 0.005),
    },
    clap: {
      name: 'Clap',
      vol: slider(0.36, 0, 1, 0.01),
      cut: slider(5000, 50, 12000, 50),
      decay: slider(0.14, 0.03, 0.4, 0.005),
    },
    blip: {
      name: 'Tuned noise blips',
      vol: slider(1.3, 0, 3, 0.05),
      cut: slider(1.0, 0.3, 2.5, 0.01),
      q: slider(4, 1, 20, 0.5),
      decay: slider(0.05, 0.02, 0.2, 0.002),
    },
    tom: {
      name: 'Low tom fill',
      vol: slider(0.32, 0, 0.8, 0.01),
      cut: slider(900, 50, 5000, 20),
      decay: slider(0.22, 0.06, 0.8, 0.01),
    },
    metal: {
      name: 'Metal',
      vol: slider(0.3, 0, 0.8, 0.01),
      cut: slider(3000, 50, 9000, 50),
      q: slider(7, 0, 18, 0.5),
    },
    crash: {
      name: 'Crash',
      vol: slider(0.29, 0, 1, 0.01),
      cut: slider(9000, 50, 16000, 100),
    },
  },
  synths: {
    name: 'Synths',
    stab: {
      name: 'Dyad stab',
      vol: slider(0.22, 0, 1, 0.005),
      cut: slider(1100, 50, 6000, 20),
      res: slider(6, 0, 18, 0.5),
      env: slider(3, 0, 8, 0.1),
      decay: slider(0.13, 0.03, 0.5, 0.005),
      drive: slider(1.5, 0, 5, 0.1),
      dvol: slider(0.6, 0.2, 1, 0.01),
      detune: slider(0.18, 0, 0.5, 0.01),
    },
    drone: {
      name: 'Break drone',
      vol: slider(0.33, 0, 1, 0.005),
      cut: slider(600, 50, 3000, 10),
    },
  },
  fx: {
    name: 'FX',
    dark: {
      name: 'Dark bed',
      vol: slider(0.39, 0, 0.8, 0.005),
      cut: slider(300, 50, 900, 10),
    },
    riser: {
      name: 'Riser',
      vol: slider(0.9, 0, 2, 0.01),
      cut: slider(1000, 50, 9000, 50),
      q: slider(2.5, 0, 18, 0.5),
    },
    room: { name: 'Room (orbit 1)', size: slider(3.5, 1, 8, 0.5) },
    room2: { name: 'Room (ducked orbit 2)', size: slider(3, 1, 8, 0.5) },
    air: { name: 'Room (air orbit 3)', size: slider(6, 2, 10, 0.5) },
  },
}
const { drums, synths, fx } = instruments

// -- automation: section-relative multipliers (x1 = neutral) -----
const AUTOMATION = [
  { path: 'drums.kick.cut', points: [['INTRO_A', 0, 0.45], ['INTRO_A', 8, 0.8], ['INTRO_B', 8, 1], ['DROP2', 0, 1], ['PEAK', 0, 1.2], ['OUTRO', 0, 1], ['OUTRO', 16, 0.6]] },
  { path: 'drums.rumble.cut', points: [['INTRO_B', 0, 0.8], ['GROOVE', 0, 1], ['BREAK', 0, 1], ['RISE', 0, 1], ['RISE', 8, 1.5], ['DROP1', 0, 1], ['PEAK', 0, 1.3], ['OUTRO', 0, 1], ['OUTRO', 16, 0.8]] },
  { path: 'drums.hat.cut', points: [['INTRO_A', 0, 0.55], ['INTRO_A', 8, 0.9], ['GROOVE', 0, 1], ['BUILD', 0, 0.8], ['BUILD', 16, 1.3], ['RISE', 0, 0.8], ['RISE', 8, 1.4], ['DROP1', 0, 1], ['STRIP', 0, 0.7], ['RISE2', 0, 0.8], ['RISE2', 8, 1.4], ['DROP2', 0, 1], ['PEAK', 0, 1.2], ['OUTRO', 0, 1], ['OUTRO', 16, 0.6]] },
  { path: 'synths.stab.cut', points: [['BUILD', 0, 0.55], ['BUILD', 16, 1.2], ['BREAK', 0, 0.6], ['BREAK', 16, 1.1], ['RISE', 8, 1.5], ['DROP1', 0, 0.85], ['DROP1', 32, 1.15], ['DROP1B', 16, 1.25], ['STRIP', 0, 1], ['BREAK2', 0, 0.7], ['RISE2', 8, 1.5], ['DROP2', 0, 0.9], ['PEAK', 0, 1.4], ['PEAK', 16, 1.6]] },
  { path: 'synths.drone.cut', points: [['BREAK', 0, 0.4], ['BREAK', 16, 1.4], ['RISE', 8, 1.7]] },
  { path: 'fx.dark.cut', points: [['INTRO_B', 0, 0.6], ['BREAK', 0, 1], ['BREAK', 16, 1.4], ['DROP1', 0, 0.8]] },
  { path: 'fx.riser.cut', points: [['BUILD', 8, 0.35], ['BUILD', 16, 2.2], ['RISE', 0, 0.4], ['RISE', 8, 2.5], ['RISE2', 0, 0.4], ['RISE2', 8, 2.5]] },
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
const phrase = (bars) => m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')

// Rolling sine bass between the kicks (kick = steps 0 4 8 12). B1 root, c2/d2 = phrygian colour.
const RUMBLE = [
  phrase(['~ ~ b1 ~ ~ ~ b1 ~ ~ ~ b1 ~ ~ ~ b1 ~']),
  phrase([
    '~ b1 b1 b1 ~ b1 b1 b1 ~ b1 b1 b1 ~ b1 b1 b1',
    '~ b1 b1 b1 ~ b1 b1 b1 ~ b1 b1 b1 ~ b1 b1 c2',
  ]),
  phrase([
    '~ b1 b1 b1 ~ b1 b1 c2 ~ b1 b1 b1 ~ b1 d2 b1',
    '~ b1 b1 b1 ~ b1 b1 b1 ~ b1 c2 b1 ~ b1 b1 b1',
    '~ b1 b1 c2 ~ b1 b1 b1 ~ b1 b1 b1 ~ d2 b1 b1',
    '~ b1 b1 b1 ~ b1 c2 b1 ~ b1 b1 d2 ~ b1 b1 b1',
  ]),
]

// 16th hat carpet (+ accent shapes): 0 straight, 1 broken, 2 dense
const HAT = [
  m('x x x x x x x x x x x x x x x x'),
  m('<[x x x x x x x ~ x x x x x x x x] [x x x x x x x x x x x ~ x x x x]>'),
  m('<[x x x x x x x x x x x x x x x x] [x x x x x x x x x x x x x x ~ x]>'),
]
const HAT_ACC = m('.5 .3 .95 .35 .55 .3 1 .4 .5 .3 .95 .35 .6 .3 1 .45')
const OH = m('~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~')
const RIDE = [
  m('~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x'),
  m('<[~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x] [~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ x x]>'),
]
const CLAP = m('~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~')

// Tuned noise blips: 3-3-3-3-3-1 cross-rhythm over the 4/4
const BLIP = [
  m('~ x ~ ~ x ~ ~ x ~ ~ x ~ ~ x ~ ~'),
  m('<[~ x ~ ~ x ~ ~ x ~ ~ x ~ ~ x ~ ~] [~ x ~ ~ x ~ ~ x ~ ~ x ~ ~ x ~ x]>'),
]
const BLIP_TUNE = m('1400 2400 900 3200 1700 2800 1100 2100')

// 8-bar tom fill: last bar only
const TOM = m('<[~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ x ~ x x]>')

// Stab hook: B dyads (root + fifth), c/g = phrygian b2 as colour. A sparse, B busy, C = B up an octave.
const STAB_A = phrase([
  '~ ~ [b2,f#3] ~ ~ ~ ~ [b2,f#3] ~ ~ [b2,f#3] ~ ~ ~ ~ ~',
  '~ ~ [b2,f#3] ~ ~ ~ ~ [b2,f#3] ~ ~ [c3,g3] ~ ~ ~ [b2,f#3] ~',
  '~ ~ [b2,f#3] ~ ~ ~ ~ [b2,f#3] ~ ~ [b2,f#3] ~ ~ ~ ~ ~',
  '~ ~ [b2,f#3] ~ ~ ~ [b2,f#3] [b2,f#3] ~ ~ [c3,g3] ~ [b2,f#3] ~ ~ ~',
])
const STAB_B = phrase([
  '~ ~ [b2,f#3] [b2,f#3] ~ ~ [b2,f#3] ~ ~ ~ [b2,f#3] [b2,f#3] ~ ~ [b2,f#3] ~',
  '~ ~ [b2,f#3] [b2,f#3] ~ ~ [b2,f#3] ~ ~ ~ [c3,g3] [c3,g3] ~ ~ [b2,f#3] ~',
  '~ ~ [b2,f#3] [b2,f#3] ~ ~ [b2,f#3] ~ ~ ~ [b2,f#3] [b2,f#3] ~ ~ [b2,f#3] ~',
  '~ ~ [b2,f#3] ~ ~ [b2,f#3] [c3,g3] ~ ~ ~ [b2,f#3] ~ [a2,e3] ~ [b2,f#3] ~',
])
const STABS = [note(STAB_A), note(STAB_B), note(STAB_B).ctranspose(12)]

// Break drone: Bm(no 3rd, add9) -> same with a b9 (c). No tritones.
const DRONE = note(m('<[b2,f#3,a3,c#4] [b2,f#3,a3,c4]>/4'))

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// -- native arrange: one scene per section -----------------------
const SCENE_DEFAULTS = {
  mode: 0, stabPart: 0, hp: 0, crash: 0,
  kick: 0, rumble: 0, hat: 0, oh: 0, ride: 0, clap: 0, blip: 0, tom: 0, metal: 0,
  stab: 0, drone: 0, dark: 0, riser: 0,
}

const scene = (overrides, start) => {
  const v = { ...SCENE_DEFAULTS, ...overrides }
  // Nested arrange resets local time to 0: shift global automation back by the section start.
  const autoAt = (path) => autoCurve(path).early(start)
  const mode = v.mode ?? 0
  return stack(
    // KICK: one 909 sample at constant pitch (B1), s-curve saturation raises the tail, not the click.
    lane('kick', s(m('bd*4')).bank('RolandTR909').n(3)
      .speed(drums.kick.tune)
      .gain(drums.kick.vol.mul(v.kick))
      .clip(drums.kick.clip).release(0.03)
      .hpf(v.hp > 0.5 ? 300 : 30)
      .lpf(drums.kick.cut.mul(autoAt('drums.kick.cut'))).lpq(1)
      .distort(drums.kick.drive).distorttype('scurve').distortvol(drums.kick.dvol)
      .duckorbit(2).duckdepth(duck).duckattack(duckRel)),

    // KICK CLICK: a few ms of noise for the beater, plain filter.
    lane('click', s('white').struct(m('x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~'))
      .gain(drums.click.vol.mul(v.kick))
      .hpf(3000).lpf(drums.click.cut)
      .attack(0.0005).decay(0.008).sustain(0).release(0.002)),

    // RUMBLE: sine on the 16ths between the kicks. Filtered at 80, saturated after the filter
    // so the harmonics survive on small speakers. Ducked by the kick (orbit 2).
    lane('rumble', RUMBLE[Math.min(mode, 2)].note().s('sine')
      .gain(drums.rumble.vol.mul(v.rumble))
      .lpf(drums.rumble.cut.mul(autoAt('drums.rumble.cut'))).lpq(1)
      .distort(drums.rumble.drive).distorttype('scurve').distortvol(drums.rumble.dvol)
      .attack(0.003).decay(drums.rumble.decay).sustain(0).release(0.03)
      .orbit(2).pan(0.5)),

    // CLOSED HAT carpet: 909 hh, accent shape on top, plain filters.
    lane('hat', s('hh').bank('RolandTR909').n(m('<2 3 2 1>'))
      .struct(HAT[mode])
      .gain(drums.hat.vol.mul(v.hat).mul(HAT_ACC))
      .hpf(600).lpf(drums.hat.cut.mul(autoAt('drums.hat.cut'))).lpq(1)
      .decay(drums.hat.decay).sustain(0)
      .pan(rand.mul(0.5).add(0.25))),

    // OPEN HAT: offbeat 8ths.
    lane('oh', s('oh').bank('RolandTR909')
      .struct(OH)
      .gain(drums.oh.vol.mul(v.oh))
      .hpf(700).lpf(drums.oh.cut)
      .decay(drums.oh.decay).sustain(0)
      .room(verb.mul(0.5)).roomsize(fx.room.size)
      .pan(0.65)),

    // RIDE: on the "a" of every beat.
    lane('ride', s('rd').bank('RolandTR909')
      .struct(RIDE[Math.min(mode, 1)])
      .velocity(m('<.7 1 .6 .9>'))
      .gain(drums.ride.vol.mul(v.ride))
      .hpf(900).lpf(drums.ride.cut)
      .decay(drums.ride.decay).sustain(0)
      .pan(0.32)),

    // CLAP on 2 and 4.
    lane('clap', s('cp').bank('RolandTR909')
      .struct(CLAP)
      .velocity(m('<.85 1 .75 1>'))
      .gain(drums.clap.vol.mul(v.clap))
      .hpf(500).lpf(drums.clap.cut)
      .decay(drums.clap.decay).sustain(0)
      .room(verb.mul(1.1)).roomsize(fx.room.size)),

    // TUNED NOISE BLIPS: white noise through a resonant band-pass, a different centre every hit.
    lane('blip', s('white')
      .struct(BLIP[Math.min(mode, 1)])
      .gain(drums.blip.vol.mul(v.blip))
      .bpf(BLIP_TUNE.mul(drums.blip.cut)).bpq(drums.blip.q)
      .decay(drums.blip.decay).sustain(0)
      .room(verb.mul(0.4)).roomsize(fx.room.size)
      .pan(rand.mul(0.5).add(0.25))),

    // TOM FILL on the last bar of every 8.
    lane('tom', s('lt').bank('RolandTR909')
      .struct(TOM)
      .speed(m('1 .9 1.1 .95'))
      .gain(drums.tom.vol.mul(v.tom))
      .lpf(drums.tom.cut).lpq(2)
      .decay(drums.tom.decay).sustain(0)
      .room(verb.mul(0.8)).roomsize(fx.room.size)),

    // METAL + FACTORY: sparse dirt-samples accents.
    lane('metal', s('metal')
      .n(m('<0 3 5 2 7 1>'))
      .struct(m('<[x ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ x ~] [~ ~ ~ ~ ~ ~ ~ ~]>'))
      .speed(0.8)
      .gain(drums.metal.vol.mul(v.metal))
      .lpf(drums.metal.cut).lpq(drums.metal.q)
      .room(verb.mul(1.0)).roomsize(fx.room.size)
      .pan(sine.slow(16).range(0.35, 0.65))),

    // CRASH on the first beat of the section (local cycle 0).
    lane('crash', s('cr').bank('RolandTR909')
      .struct(m('<x ~ ~ ~ ~ ~ ~ ~>'))
      .gain(drums.crash.vol.mul(v.crash))
      .hpf(500).lpf(drums.crash.cut)
      .room(verb.mul(0.6)).roomsize(fx.room.size)),

    // STAB HOOK: detuned supersaw dyads, short filter-envelope, s-curve grit. On the ducked orbit with the rumble.
    lane('stab', STABS[Math.min(v.stabPart, 2)].s('supersaw')
      .unison(3).detune(synths.stab.detune).spread(0.6)
      .gain(synths.stab.vol.mul(v.stab))
      .lpf(synths.stab.cut.mul(autoAt('synths.stab.cut'))).lpq(synths.stab.res)
      .lpenv(synths.stab.env).lpa(0.002).lpd(0.06)
      .distort(synths.stab.drive).distorttype('scurve').distortvol(synths.stab.dvol)
      .decay(synths.stab.decay).sustain(0).release(0.04)
      .room(0.25).roomsize(fx.room2.size)
      .orbit(2).pan(0.5)),

    // BREAK DRONE: two slow chords on the air orbit (3).
    lane('drone', DRONE.s('sawtooth')
      .attack(1.6).decay(1).sustain(0.8).release(2.5)
      .gain(synths.drone.vol.mul(v.drone))
      .hpf(120).lpf(synths.drone.cut.mul(autoAt('synths.drone.cut'))).lpq(1)
      .chorus(0.3)
      .room(0.5).roomsize(fx.air.size)
      .orbit(3).pan(0.5)),

    // DARK BED: low pink noise, no sweep.
    lane('dark', s('pink').slow(8)
      .attack(2).release(3)
      .gain(fx.dark.vol.mul(v.dark))
      .lpf(fx.dark.cut.mul(autoAt('fx.dark.cut'))).lpq(1)
      .room(0.35).roomsize(fx.air.size)
      .orbit(3).pan(0.5)),

    // RISER: noise swell, band-pass opens with the automation.
    lane('riser', s('white').slow(2)
      .attack(1.6).release(0.4)
      .gain(fx.riser.vol.mul(v.riser))
      .bpf(fx.riser.cut.mul(autoAt('fx.riser.cut'))).bpq(fx.riser.q)
      .room(0.5).roomsize(fx.air.size)
      .orbit(3).pan(0.5)),
  ).filter(audible)
}

const D = { kick: 1, rumble: 1, hat: 1, oh: 1, ride: 1, clap: 1, blip: 1, tom: 1, metal: 1, stab: 1, dark: 1 }

const FORM = [
  { name: 'INTRO_A', bars: 8, values: { hp: 1, kick: 1, hat: 1 } },
  { name: 'INTRO_B', bars: 8, values: { kick: 1, rumble: 1, hat: 1, oh: 1, dark: 1 } },
  { name: 'GROOVE', bars: 16, values: { crash: 1, kick: 1, rumble: 1, hat: 1, oh: 1, clap: 1, blip: 1, dark: 1 } },
  { name: 'BUILD', bars: 16, values: { mode: 1, kick: 1, rumble: 1, hat: 1, oh: 1, ride: 1, clap: 1, blip: 1, tom: 1, metal: 1, dark: 1, riser: 1 } },
  { name: 'BREAK', bars: 16, values: { crash: 1, blip: 1, metal: 1, stab: 1, drone: 1, dark: 1 } },
  { name: 'RISE', bars: 8, values: { mode: 1, kick: 1, rumble: 1, hat: 1, ride: 1, blip: 1, tom: 1, stab: 1, drone: 1, dark: 1, riser: 1 } },
  { name: 'GAP', bars: 1, values: {} },
  { name: 'DROP1', bars: 32, values: { ...D, crash: 1, mode: 1 } },
  { name: 'DROP1B', bars: 16, values: { ...D, mode: 2, stabPart: 1 } },
  { name: 'STRIP', bars: 8, values: { mode: 1, kick: 1, rumble: 1, hat: 1, oh: 1, blip: 1, dark: 1 } },
  { name: 'BREAK2', bars: 8, values: { crash: 1, blip: 1, metal: 1, stab: 1, stabPart: 1, drone: 1, dark: 1 } },
  { name: 'RISE2', bars: 8, values: { mode: 2, kick: 1, rumble: 1, hat: 1, ride: 1, blip: 1, tom: 1, stab: 1, stabPart: 1, drone: 1, dark: 1, riser: 1 } },
  { name: 'GAP2', bars: 1, values: {} },
  { name: 'DROP2', bars: 32, values: { ...D, crash: 1, mode: 2, stabPart: 1 } },
  { name: 'PEAK', bars: 16, values: { ...D, mode: 2, stabPart: 2 } },
  { name: 'OUTRO', bars: 16, values: { mode: 1, kick: 1, rumble: 1, hat: 1, oh: 1, blip: 1, dark: 1 } },
  { name: 'OUTRO_HP', bars: 8, values: { hp: 1, kick: 1, hat: 1 } },
]

const SECTION_START = {}
let _at = 0
for (const s of FORM) { SECTION_START[s.name] = _at; _at += s.bars }
const TL_TOTAL = _at
const SCENES = {}
for (const s of FORM) SCENES[s.name] = scene(s.values, SECTION_START[s.name])

$: arrange(...FORM.map((s) => [s.bars, SCENES[s.name]]))
