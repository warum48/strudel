// Amon Tobin-style · CARAPACE · 150 BPM (half-time, heavy) · C minor / phrygian colour · 4/4 · 152 bars (~4:03)
// An insect machine: talking claw bass, servo wind-ups, gear trains, tuned noise pipes, hydraulic press.
// Kit: Mattel Synsonics + Drumtraks + distorted kick + glitch crumbs, breaks cut from Mantronix and Apache.
// No snare rolls in builds (tension = servos, swarm, filters). No dominant chords.
setcpm(150 / 4)

if (typeof samples === 'function') {
  samples({
    cbd: 'hardkick/VEC1%20BD%20Distortion%2039.wav',
    msd: 'incoming/000_Mattel%20%20Snare.wav',
    mtom: ['incoming/001_Mattel%20%20Tom%20VHigh.wav', 'incoming/005_Mattel%20Tom%20High.wav', 'incoming/006_Mattel%20Tom%20Low.wav', 'incoming/007_Mattel%20Tom%20VLow.wav'],
    mhat: 'incoming/003_Mattel%20Hi-Hat.wav',
    mcym: 'incoming/002_Mattel%20Cymbal.wav',
    dtsd: 'drumtraks/009_DT%20Snare.wav',
    dtclap: 'drumtraks/001_DT%20Claps.wav',
    dtrim: 'drumtraks/008_DT%20Rimshot.wav',
    gbit: ['glitch/001_CB.wav', 'glitch/002_FX.wav', 'glitch/003_HH.wav', 'glitch/005_P1.wav', 'glitch/006_P2.wav'],
    flint: ['lighter/000_0.wav', 'lighter/003_3.wav', 'lighter/007_7.wav', 'lighter/012_12.wav'],
    slab: ['industrial/000_01.wav', 'industrial/006_07.wav', 'industrial/010_11.wav'],
  }, 'https://cdn.jsdelivr.net/gh/tidalcycles/Dirt-Samples@master/')
  samples({
    mantron: ['sounds/Mantronix_-_King_Of_The_Beats%20%5B2019-03-04%20124552%5D.wav'],
    apache: ['sounds/Michael_Viner%27s_Incredible_Bongo_Band_-_Apache_(1)(Fixed-End)%20%5B2019-03-04%20124550%5D.wav'],
  }, 'https://cdn.jsdelivr.net/gh/yaxu/clean-breaks@main/')
}

const UI = {}
const verb = slider(0.4, 0, 1, 0.01)
const chaos = slider(0.5, 0, 1, 0.01) // ratchets, reverses, crumbs
const talk = slider(1, 0.25, 3, 0.05) // how much the claw bass "speaks"

const instruments = {
  drums: {
    name: 'Drums',
    kick: { name: 'Kick', vol: slider(0.62, 0, 1.2, 0.01), cut: slider(5000, 50, 9000, 50) },
    snare: { name: 'Mattel Snare', vol: slider(0.5, 0, 1.2, 0.01) },
    ghost: { name: 'Ghosts / Toms', vol: slider(0.34, 0, 1, 0.01) },
    hat: { name: 'Hats', vol: slider(0.3, 0, 1, 0.01) },
    crumbs: { name: 'Glitch Crumbs', vol: slider(0.28, 0, 1, 0.01) },
  },
  breaks: {
    name: 'Breaks',
    brk: { name: 'Mantronix Cuts', vol: slider(0.46, 0, 1.2, 0.01), cut: slider(7000, 50, 12000, 50) },
    shred: { name: 'Apache Shred', vol: slider(0.4, 0, 1.2, 0.01), cut: slider(2600, 50, 9000, 50) },
  },
  mech: {
    name: 'Machines',
    gears: { name: 'Gear Train', vol: slider(0.2, 0, 0.7, 0.01), cut: slider(4200, 50, 10000, 50) },
    pipes: { name: 'Noise Pipes', vol: slider(0.9, 0, 2.5, 0.05) },
    servo: { name: 'Servo', vol: slider(0.2, 0, 0.7, 0.01) },
    press: { name: 'Press', vol: slider(0.5, 0, 1.2, 0.01) },
    swarm: { name: 'Swarm', vol: slider(0.13, 0, 0.5, 0.01), cut: slider(3000, 50, 9000, 50) },
  },
  low: {
    name: 'Low',
    sub: { name: 'Sub', vol: slider(0.46, 0, 1, 0.01), cut: slider(150, 50, 400, 5) },
    claw: { name: 'Claw Bass', vol: slider(0.46, 0, 1.2, 0.01), cut: slider(1100, 50, 5000, 10), drive: slider(2.2, 0, 4, 0.1) },
    grind: { name: 'Grinder', vol: slider(0.26, 0, 0.8, 0.01), cut: slider(520, 50, 3000, 10) },
  },
  keys: {
    name: 'Harmony',
    pad: { name: 'Resin Pad', vol: slider(0.17, 0, 0.6, 0.01), cut: slider(1300, 50, 6000, 10) },
    choir: { name: 'Husk Choir', vol: slider(0.3, 0, 1, 0.01), cut: slider(2400, 50, 8000, 10) },
    wing: { name: 'Wing Arp', vol: slider(0.17, 0, 0.6, 0.01), cut: slider(2400, 50, 8000, 10) },
  },
  fx: {
    reverb: { name: 'Reverb', size: slider(5, 1, 9, 0.5) },
  },
}
const { drums, breaks, mech, low, keys, fx } = instruments

// ── form ────────────────────────────────────────────────────────
// lane order: kick snare ghost hat crumbs brk shred gears pipes servo press swarm sub claw grind pad choir wing
const LANES = ['kick', 'snare', 'ghost', 'hat', 'crumbs', 'brk', 'shred', 'gears', 'pipes', 'servo', 'press', 'swarm', 'sub', 'claw', 'grind', 'pad', 'choir', 'wing']
const FORM = [
  //                      k s g h c  b s  g p s p s  s c g  p c w
  { name: 'HATCH', bars: 8, on: '00001 00 11010 000 100', harm: 'A' },
  { name: 'SCUTTLE', bars: 16, on: '10111 10 10010 100 100', harm: 'A' },
  { name: 'MAUL', bars: 16, on: '11111 10 10110 111 100', harm: 'A' },
  { name: 'MOLT', bars: 8, on: '00101 01 01101 100 110', harm: 'A' },
  { name: 'HIVE', bars: 24, on: '11111 01 11010 110 101', harm: 'A' },
  { name: 'SILK', bars: 16, on: '00101 00 01000 100 111', harm: 'B' },
  { name: 'PRESS', bars: 16, on: '11101 00 10110 111 010', harm: 'B' },
  { name: 'SWARM', bars: 16, on: '10111 11 11111 110 101', harm: 'A' },
  { name: 'MAUL2', bars: 24, on: '11111 11 11111 111 101', harm: 'A' },
  { name: 'HUSK', bars: 8, on: '00001 00 11010 100 110', harm: 'A' },
]
const SECTION_START = {}
let _at = 0
for (const s of FORM) { SECTION_START[s.name] = _at; _at += s.bars }
const TL_TOTAL = _at
const sectionStart = (name) => SECTION_START[name] ?? TL_TOTAL

const AUTOMATION = [
  { path: 'low.claw.cut', points: [['SCUTTLE', 0, 0.3], ['MAUL', 0, 0.8], ['MAUL', 16, 1.7], ['HIVE', 0, 0.6], ['HIVE', 24, 1.5], ['PRESS', 0, 0.45], ['PRESS', 16, 1.8], ['MAUL2', 0, 1], ['MAUL2', 24, 2.6]] },
  { path: 'low.grind.cut', points: [['MAUL', 0, 0.4], ['MAUL', 16, 1.6], ['PRESS', 0, 0.5], ['PRESS', 16, 2.2], ['MAUL2', 0, 1], ['MAUL2', 24, 2.4]] },
  { path: 'breaks.brk.cut', points: [['SCUTTLE', 0, 0.12], ['SCUTTLE', 16, 1], ['SWARM', 0, 0.4], ['SWARM', 16, 1.4]] },
  { path: 'keys.pad.cut', points: [['HATCH', 0, 0.25], ['HATCH', 8, 0.9], ['SILK', 0, 0.8], ['SILK', 16, 2], ['SWARM', 0, 1], ['HUSK', 0, 1], ['HUSK', 8, 0.2]] },
  { path: 'mech.swarm.cut', points: [['MOLT', 0, 0.2], ['MOLT', 8, 2], ['HIVE', 0, 0.6], ['SWARM', 0, 0.4], ['SWARM', 16, 2.2], ['MAUL2', 0, 1]] },
]
const autoCurve = (path) => {
  const def = AUTOMATION.find((a) => a.path === path)
  if (!def || def.off === true) return pure(1)
  const pts = def.points.map((p) => [sectionStart(p[0]) + Number(p[1]), Number(p[2])])
  const segs = []
  let pos = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i]
    const [b, vb] = pts[i + 1]
    if (a > pos) segs.push([a - pos, pure(1)])
    if (b > a) segs.push([b - a, va === vb ? pure(va) : saw.range(va, vb).slow(b - a)])
    pos = b
  }
  if (pos < TL_TOTAL) segs.push([TL_TOTAL - pos, pure(pts[pts.length - 1][1])])
  return arrange(...segs)
}

// ── harmony: one chord per 2 bars ───────────────────────────────
// A: Cm(add9) → Dbmaj7#11 → Abm(maj7) → Amaj7#11
// B: Gbmaj7#11 → Em(add9) → Cm11 → Dbmaj9
const HARM = {
  A: {
    pad: m('<[c3,eb3,g3,d4] [db3,f3,c4,g4] [ab2,b2,eb3,g3] [a2,c#3,g#3,eb4]>/2'),
    root: m('<c2 db2 ab1 a1>/2'),
    tones: [m('<60 61 56 57>/2'), m('<63 65 59 61>/2'), m('<67 72 63 68>/2'), m('<74 79 67 75>/2')],
  },
  B: {
    pad: m('<[gb3,bb3,c4,f4] [e3,g3,b3,f#4] [c3,bb3,eb4,f4] [db3,ab3,c4,eb4]>/2'),
    root: m('<gb1 e1 c2 db2>/2'),
    tones: [m('<66 64 60 61>/2'), m('<70 67 70 68>/2'), m('<72 71 75 72>/2'), m('<77 78 77 75>/2')],
  },
}
const mtof = (n) => 440 * Math.pow(2, (n - 69) / 12)

// ── drum grids (4-bar sentences) ────────────────────────────────
const KICK = m('<[x@3 x ~@6 x ~@5] [x ~@2 x ~@2 x ~ ~ ~ x ~@5] [x@3 x ~@6 x ~ x ~@3] [x ~@2 x ~ x ~@4 x x ~ x ~ ~]>')
const SNARE = m('<[~@8 x ~@7] [~@8 x ~@6 x] [~@8 x ~@7] [~@8 x ~@2 x ~@2 x x]>')

// ── scene ───────────────────────────────────────────────────────
const audible = (hap) => (hap.value?.gain ?? 1) > 0.001

const scene = (section, start) => {
  const bits = section.on.replace(/ /g, '')
  const v = {}
  LANES.forEach((id, i) => { v[id] = Number(bits[i] || 0) })
  const H = HARM[section.harm]
  const tone = (idx) => m(idx).fmap((i) => H.tones[i]).outerJoin() // rhythm comes from idx, pitch from the chord

  return stack(
    // ── drums ──
    s('cbd').struct(KICK).lpf(drums.kick.cut).clip(1).release(0.05)
      .duckorbit(m('3:4')).duckdepth(0.55).duckattack(0.16)
      .gain(drums.kick.vol.mul(v.kick)),
    note(m('c1')).s('sine').struct(KICK)
      .penv(30).pdecay(0.045).panchor(0).decay(0.32).sustain(0)
      .gain(drums.kick.vol.mul(0.8).mul(v.kick)),
    stack(
        s('msd').speed(m('<0.82 0.82 0.82 0.74>')),
        s('dtsd').speed(0.7).velocity(0.7),
        s('dtclap').late(0.006).speed(0.85).velocity(0.45),
      )
      .struct(SNARE).hpf(130)
      .room(verb.mul(0.4)).roomsize(fx.reverb.size)
      .gain(drums.snare.vol.mul(v.snare)),
    s('mtom').n(m('<[3 2 1 0 2 1] [0 3 1 3 2 0]>'))
      .struct(m('<[~@14 x x] [~@5 x ~@10] [~@11 x ~ x x x] [~@3 x ~@9 x x x]>'))
      .speed(perlin.range(0.6, 1.1).fast(3))
      .pan(sine.range(0.2, 0.8).slow(3))
      .gain(drums.ghost.vol.mul(v.ghost)),
    s('dtrim').struct(m('x(5,16,3)')).degradeBy(0.25)
      .speed(m('1.4 0.9 1.9 1.2 0.7'))
      .velocity(perlin.range(0.3, 0.9).fast(7))
      .gain(drums.ghost.vol.mul(v.ghost)),
    s('mhat').struct(m('<x(11,16) x(13,16,2)>'))
      .speed(m('1.5 1.1 2.2 1.3 1.8'))
      .velocity(m('1 0.3 0.6 0.4 0.8 0.3 0.5'))
      .sometimesBy(chaos.mul(0.25), (p) => p.ply(m('<2 3 4>')))
      .hpf(3000).pan(rand.range(0.25, 0.75))
      .gain(drums.hat.vol.mul(v.hat)),
    s('gbit').n(m('0 3 1 4 2 0 4').fast(2))
      .struct(m('<x(7,16,1) x(9,32,5) x(5,12) x(13,32,3)>'))
      .speed(m('<1 -1 2 0.5 -2 1.5 0.75>*7'))
      .sometimesBy(chaos.mul(0.4), (p) => p.ply(m('<4 6 3 8>')))
      .pan(rand).clip(0.7)
      .delay(0.3).delaytime(0.15).delayfeedback(0.45).orbit(2)
      .gain(drums.crumbs.vol.mul(v.crumbs)),

    // ── breaks: 2-bar loops, 16 slices, eight per bar ──
    s('mantron')
      .splice(16, m('<[0 1 2 2 4 5 3 7] [8 9 10 10 4 [12 12] 14 15] [0 1 8 1 4 4 13 7] [8 [9 9] 2 11 12 [6 6 6 6] 14 [15 15 15]]>'))
      .hpf(160).lpf(breaks.brk.cut.mul(autoCurve('breaks.brk.cut')))
      .cut(1)
      .gain(breaks.brk.vol.mul(v.brk)),
    s('apache')
      .splice(16, m('<[~ ~ 6 6 ~ 3 ~ ~] [~ 12 ~ ~ [9 9 9] ~ ~ 1] [14 ~ ~ 5 ~ ~ [11 11] ~] [~ [2 2 2 2] ~ 7 ~ [15 15] 4 [0 0 0]]>'))
      .sometimesBy(chaos.mul(0.5), (p) => p.speed(-1))
      .bpf(breaks.shred.cut.mul(sine.range(0.5, 1.8).slow(7))).bpq(2)
      .pan(perlin.range(0.15, 0.85).fast(3)).cut(2)
      .delay(0.2).delaytime(0.3).delayfeedback(0.35).orbit(2)
      .gain(breaks.shred.vol.mul(v.shred)),

    // ── machines ──
    // gear train: inharmonic FM teeth, 7 against 16, ratio changes every 3 bars
    note(tone('{0 2 1 3 1 2 0}%16'))
      .s('sine').fmh(m('<3.17 5.43 1.41 7.02>/3')).fmi(sine.range(1.5, 6).slow(5))
      .struct(m('<x(11,16) x(9,16,2) x(13,16,1)>'))
      .attack(0.001).decay(0.06).sustain(0).release(0.03)
      .lpf(mech.gears.cut).hpf(500)
      .pan(sine.range(0.1, 0.9).slow(2)).orbit(5)
      .room(verb.mul(0.35)).roomsize(fx.reverb.size)
      .gain(mech.gears.vol.mul(v.gears)),
    // noise pipes: white noise rung at chord pitches
    s('white').struct(m('<x(3,8) x(5,16,2) [x ~ ~ x ~ x ~ ~] x(7,16,4)>'))
      .bpf(tone('<0 3 1 2 3 0 2>*5').fmap(mtof)).bpq(28)
      .attack(0.002).decay(0.16).sustain(0).release(0.1)
      .pan(rand.range(0.1, 0.9))
      .delay(0.35).delaytime(0.3).delayfeedback(0.45).orbit(2)
      .room(verb.mul(0.6)).roomsize(fx.reverb.size)
      .gain(mech.pipes.vol.mul(v.pipes)),
    // servo: a motor that winds up or down inside one long note
    note(m('<g3 ~ c3 ~ ~ db4 ~ [eb3 g2]>')).s('pulse').pw(0.15).pwrate(9).pwsweep(0.12)
      .penv(m('<19 -24 12 31 -17>')).pattack(0.7).panchor(0)
      .vib(27).vibmod(0.35)
      .attack(0.02).decay(0.2).sustain(0.8).release(0.08).clip(0.9)
      .bpf(sine.range(500, 2600).fast(1.5)).bpq(5)
      .pan(saw.range(0.1, 0.9)).orbit(5)
      .room(verb.mul(0.35)).roomsize(fx.reverb.size)
      .gain(mech.servo.vol.mul(v.servo)),
    // hydraulic press: flint clicks, slab hit, sine falling into the floor
    s('flint').n(m('0 1 2 3')).struct(m('<[~@12 x x x x] ~ ~ ~>'))
      .speed(m('1.2 1 0.8 0.6')).orbit(5)
      .gain(mech.press.vol.mul(0.6).mul(v.press)),
    s('slab').n(m('<0 1 2>/4')).struct(m('<x ~ ~ ~>')).speed(0.55)
      .lpf(3200).orbit(5)
      .room(verb.mul(1.4)).roomsize(fx.reverb.size)
      .gain(mech.press.vol.mul(v.press)),
    note(m('c2')).s('sine').struct(m('<x ~ ~ ~>'))
      .penv(24).pdecay(0.6).panchor(1).decay(1.1).sustain(0).lpf(300)
      .gain(mech.press.vol.mul(v.press)),
    // swarm: three detuned saws, each trembling at its own rate
    note(H.pad.add(note(12))).s('sawtooth')
      .vib(m('<11 13 17 7>*3')).vibmod(perlin.range(0.1, 0.9).fast(2))
      .struct(m('x*8')).degradeBy(0.6)
      .attack(0.03).decay(0.12).sustain(0.3).release(0.1)
      .lpf(mech.swarm.cut.mul(autoCurve('mech.swarm.cut'))).hpf(700).lpq(6)
      .pan(rand).orbit(5)
      .room(verb.mul(0.5)).roomsize(fx.reverb.size)
      .gain(mech.swarm.vol.mul(v.swarm)),

    // ── low ──
    note(m('<[0@6 ~@2 0 ~@3 0 ~@3] [0@5 ~ 0@2 ~@4 1@2 ~@2]>')).add(note(H.root))
      .s('sine').attack(0.01).decay(0.2).sustain(0.9).release(0.06)
      .lpf(low.sub.cut).orbit(3)
      .gain(low.sub.vol.mul(v.sub)),
    // claw bass: pulse with moving width + formants, answers the snare
    note(m('<[0 ~ 0 12 ~ ~ 1 ~ ~ ~ 0 ~ 13 ~ 7 ~] [~ ~ 0 ~ 0 ~ ~ 12 ~ 3 1 ~ 0 ~ ~ ~] [0@3 ~ 0 12 0 ~ ~ ~ 6 7 ~ 1 ~ 0] [~ 0 ~ 0 1 ~ 13 ~ ~ 12 ~ 7 6 3 1 0]>'))
      .add(note(H.root)).add(note(12))
      .s('pulse').pw(sine.range(0.12, 0.5).fast(1.3)).pwrate(5).pwsweep(0.2)
      .fmh(m('<0.5 1 0.5 2>*3')).fmi(perlin.range(0.2, 2.4).fast(6))
      .vowel(m('<a o u e i o a u e>*7').fast(talk))
      .penv(m('<0 12 0 -7 0 0 5>*5')).pdecay(0.07)
      .attack(0.004).decay(0.15).sustain(0.6).release(0.04).clip(0.9)
      .lpf(low.claw.cut.mul(autoCurve('low.claw.cut'))).lpq(7)
      .distort(low.claw.drive).distortvol(0.35)
      .sometimesBy(chaos.mul(0.3), (p) => p.ply(m('<2 3>')))
      .orbit(3)
      .gain(low.claw.vol.mul(v.claw)),
    // grinder: two saws a hair apart, slow phaser, one long bite per bar
    note(m('<[0,0.18] [0,0.23] [0,-0.2] [1,1.15]>')).add(note(H.root)).add(note(12))
      .s('sawtooth').struct(m('<[x@10 ~@6] [~@4 x@8 ~@4] [x@12 ~@4] [x@3 ~ x@3 ~ x@5 ~@3]>'))
      .phaser(m('<1 3 0.5 6>')).phaserdepth(0.8)
      .attack(0.02).decay(0.4).sustain(0.8).release(0.1)
      .lpf(low.grind.cut.mul(autoCurve('low.grind.cut'))).lpq(9)
      .lpenv(m('<2 -2 3 -1>')).lpa(0.35).lpd(0.5)
      .hpf(90).orbit(3)
      .gain(low.grind.vol.mul(v.grind)),

    // ── harmony ──
    note(H.pad).s('triangle').fmh(1.003).fmi(sine.range(0.3, 1.8).slow(11))
      .attack(0.6).decay(1).sustain(0.8).release(1.4)
      .lpf(keys.pad.cut.mul(autoCurve('keys.pad.cut'))).hpf(170).orbit(4)
      .room(verb.mul(1.2)).roomsize(fx.reverb.size)
      .gain(keys.pad.vol.mul(v.pad)),
    note(H.pad.add(note(12))).s('sawtooth')
      .vowel(m('<u o a o>/2')).vib(4.3).vibmod(0.18)
      .attack(1.2).decay(1).sustain(0.8).release(1.8)
      .lpf(keys.choir.cut).orbit(4)
      .room(verb.mul(1.2)).roomsize(fx.reverb.size)
      .gain(keys.choir.vol.mul(v.choir)),
    // wing arp: groups of five over sixteen, gaps move on their own
    note(tone('{3 1 2 0 2}%16').fmap((n) => n + 12))
      .s('square').attack(0.002).decay(0.09).sustain(0).release(0.05)
      .degradeBy(perlin.range(0.2, 0.7).slow(3))
      .lpf(keys.wing.cut).bpf(perlin.range(900, 3600).fast(1.5)).bpq(2)
      .pan(sine.range(0.15, 0.85).fast(0.7))
      .delay(0.45).delaytime(0.3).delayfeedback(0.45).orbit(2)
      .room(verb.mul(0.7)).roomsize(fx.reverb.size)
      .gain(keys.wing.vol.mul(v.wing)),
  ).early(start).filter(audible)
}

$: arrange(...FORM.map((s) => [s.bars, scene(s, SECTION_START[s.name])]))
