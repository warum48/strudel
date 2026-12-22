// AMON TOBIN (ISAM era) - CLOCKWORK - 112 BPM - F minor - 152 bars (~5:26) - native arrange
// Third Tobin track: mechanical / sci-fi instead of cut-up jazz breaks or wooden percussion.
// Drums are NOT the stock 808/909: a hybrid kit of odd machines from tidal-drum-machines
//   Kick   : Visco Space Drum + Roland SH-09 + MC-303 sine-ish thumps (muffled, long, no click)
//   Snare  : Simmons SDS5 / Korg T3 body snares; ghosts = Roland System-100 snaps
//   Hats   : MC-303 / Boss DR-660 / Simmons / Visco; ticks = System-100, Serge, Emu modular clicks
//   Clanks : Korg M1 metal, Boss FX chinks, MC-303 hyoshi - machine-room accents
//   Toms   : Simmons SDS400 (noisy) + a tuned Visco synth tom playing a 5-vs-7 clockwork motif
// Grooves (gr): 0 half-time, 1 broken, 2 fracture (3-pulse polymeter), 3 climax.
// Harmony (hm): 0 i-bVI-iv-bII (Fm9 Dbmaj9#11 Bbm9 Gbmaj7#11), 1 minor-third cycle
//   (Fm9 Abmaj9#11 Bm9 Dmaj9#11), 2 the first progression over an F pedal. No dominants anywhere.
// Audition lanes: set SOLO = ['kick', 'sub'] etc. (null = everything).
const BPM = 112
setcpm(BPM / 4) // one cycle = one 4/4 bar
const BAR = 240 / BPM // seconds per bar
const DT = (60 / BPM) * 0.75 // dotted-eighth delay

// ---------------------------------------------------------------- samples
if (typeof samples === 'function') {
  const BASE = 'https://cdn.jsdelivr.net/gh/ritchse/tidal-drum-machines@main/machines/'
  const nn = (dir, pre, nums, pad = 2) => nums.map((i) => dir + '/' + pre + String(i).padStart(pad, '0') + '.wav')
  samples(
    {
      // muffled, sine-like thumps (fundamentals 37-57 Hz)
      tx_kick: [
        ...nn('ViscoSpaceDrum/viscospacedrum-bd', 'Bassdrum-', [3, 4, 6, 9, 1]),
        ...nn('RolandSH09/rolandsh09-bd', 'Bassdrum-', [21, 4, 19, 33, 11]),
        'RolandMC303/rolandmc303-bd/606bd2.wav',
        'RolandMC303/rolandmc303-bd/Cavebd2.wav',
      ],
      // body snares (Simmons SDS5, Korg T3, Akai XR10, Visco)
      tx_sd: [
        ...nn('SimmonsSDS5/simmonssds5-sd', 'Snaredrum-', [3, 5, 6, 7, 18, 20]),
        ...nn('KorgT3/korgt3-sd', 'Snaredrum-', [1, 3, 4]),
        'AkaiXR10/akaixr10-sd/Snaredrum-07.wav',
        'ViscoSpaceDrum/viscospacedrum-sd/Snaredrum-01.wav',
      ],
      // tight snaps for ghost notes
      tx_gh: [
        ...nn('RolandSystem100/rolandsystem100-sd', 'Snaredrum-', [4, 11, 15, 16, 17, 19]),
        ...nn('ViscoSpaceDrum/viscospacedrum-sd', 'Snaredrum-', [1, 2, 3]),
      ],
      tx_hh: [
        'RolandMC303/rolandmc303-hh/606ch.wav',
        'RolandMC303/rolandmc303-hh/707ch.wav',
        'RolandMC303/rolandmc303-hh/Realch2.wav',
        'BossDR660/bossdr660-hh/78CHH.wav',
        'BossDR660/bossdr660-hh/808CHH.wav',
        'SimmonsSDS5/simmonssds5-hh/Hat%20Closed-01.wav',
        'SimmonsSDS5/simmonssds5-hh/Hat%20Closed-03.wav',
        'ViscoSpaceDrum/viscospacedrum-hh/Hat%20Closed-01.wav',
        'ViscoSpaceDrum/viscospacedrum-hh/Hat%20Closed-03.wav',
        'RolandSystem100/rolandsystem100-hh/Hat%20Closed-01.wav',
        'RolandSystem100/rolandsystem100-hh/Hat%20Closed-02.wav',
      ],
      tx_oh: [
        'RolandMC303/rolandmc303-oh/78oh.wav',
        'RolandMC303/rolandmc303-oh/707oh.wav',
        'BossDR660/bossdr660-oh/78OHH.wav',
        'BossDR660/bossdr660-oh/808OHH.wav',
        'ViscoSpaceDrum/viscospacedrum-oh/Hat%20Open-01.wav',
        'ViscoSpaceDrum/viscospacedrum-oh/Hat%20Open-03.wav',
        'RolandSystem100/rolandsystem100-oh/Hat%20Open-01.wav',
        'RolandSystem100/rolandsystem100-oh/Hat%20Open-02.wav',
      ],
      // electronic clicks: System-100, Serge, Emu modular, Simmons rims, MC-303 blip
      tx_clk: [
        ...nn('RolandSystem100/rolandsystem100-perc', 'Click-', [1, 2, 3, 4, 5, 6]),
        ...nn('SergeModular/sergemodular-perc', 'Click-', [1, 2, 3, 4]),
        'EmuModular/emumodular-perc/Flick01.wav',
        'EmuModular/emumodular-perc/Flick-02.wav',
        ...nn('SimmonsSDS5/simmonssds5-rim', 'Rimshot-', [1, 2, 3, 4]),
        'RolandMC303/rolandmc303-misc/Mgblip1.wav',
      ],
      // machine-room metal
      tx_pc: [
        'KorgM1/korgm1-misc/Metal.wav',
        'KorgM1/korgm1-misc/Pole.wav',
        'KorgM1/korgm1-misc/Hammer.wav',
        'KorgM1/korgm1-misc/Metronome-01.wav',
        'KorgM1/korgm1-misc/Metronome-02.wav',
        'SergeModular/sergemodular-misc/Clink.wav',
        'RolandMC303/rolandmc303-perc/78metalb.wav',
        'RolandMC303/rolandmc303-perc/Hihyoshi.wav',
        'RolandMC303/rolandmc303-perc/Lohyoshi.wav',
        'BossDR660/bossdr660-fx/Chink.wav',
        'BossDR660/bossdr660-fx/GlsSht.wav',
        'RolandSystem100/rolandsystem100-misc/Tock.wav',
        'KorgM1/korgm1-misc/Drop.wav',
        'BossDR660/bossdr660-fx/FXShot.wav',
        'RolandMC303/rolandmc303-perc/Hitimbal.wav',
        'RolandMC303/rolandmc303-perc/Mutesurd.wav',
      ],
      // noisy electronic toms
      tx_tm: [
        ...nn('SimmonsSDS400/simmonssds400-mt', 'Tom-', [4, 5, 11, 12, 15]),
        ...nn('SimmonsSDS400/simmonssds400-lt', 'Tom-', [1, 2, 3, 8, 14]),
        ...nn('SimmonsSDS400/simmonssds400-ht', 'Tom-', [7, 13]),
      ],
      // tuned tom: sine-like, fundamental 206.08 Hz = midi 55.87
      tx_tn: ['ViscoSpaceDrum/viscospacedrum-ht/Synth%20Tom%20H.wav'],
      // scratches and glitch bits
      tx_sc: [
        ...nn('BossDR660/bossdr660-fx', 'Scrch', [1, 2, 3, 4], 1),
        'BossDR660/bossdr660-fx/Uut.wav',
        'BossDR660/bossdr660-fx/Hoo.wav',
        'BossDR660/bossdr660-fx/HiQ.wav',
        'BossDR660/bossdr660-fx/Snaps.wav',
      ],
      // reversed swells (lengths in RV_LEN below)
      tx_rv: [
        'BossDR660/bossdr660-fx/RevCym.wav',
        'BossDR660/bossdr660-fx/RevSnr.wav',
        'BossDR660/bossdr660-fx/RevTom.wav',
        'BossDR660/bossdr660-fx/RevKik.wav',
        'BossDR660/bossdr660-fx/RevClp.wav',
        'BossDR660/bossdr660-fx/RevVrb.wav',
      ],
      // long sub booms for section impacts
      tx_im: [
        ...nn('RolandSH09/rolandsh09-bd', 'Bassdrum-', [23, 26, 24, 10]),
        'ViscoSpaceDrum/viscospacedrum-bd/Bassdrum-01.wav',
      ],
    },
    BASE,
  )
}
// sample file lengths in seconds, so a reversed swell ends exactly on the next downbeat
const RV_LEN = [1.484, 0.725, 0.774, 0.634, 0.527, 0.851]
const TN_REF = 55.87 // midi pitch of tx_tn

const UI = {}
const SOLO = null
const lane = (name, pat) => (SOLO && !SOLO.includes(name) ? silence : pat)

// ---------------------------------------------------------------- mixer
const duck = slider(0.5, 0, 1, 0.01)
const duckRel = slider(0.16, 0.03, 0.4, 0.005)
const verb = slider(0.25, 0, 0.6, 0.01)

const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      vol: slider(0.85, 0, 1.5, 0.01),
      smp: slider(2, 0, 11, 1),
      pitch: slider(1, 0.7, 1.4, 0.005),
      cut: slider(3500, 50, 12000, 50),
    },
    kick2: {
      name: 'Ghost kick',
      vol: slider(0.35, 0, 1.5, 0.01),
      smp: slider(3, 0, 11, 1),
      cut: slider(1800, 50, 9000, 50),
    },
    snare: {
      name: 'Snare',
      vol: slider(0.8, 0, 1.5, 0.01),
      smp: slider(0, 0, 10, 1),
      pitch: slider(1, 0.7, 1.4, 0.005),
      cut: slider(9000, 50, 16000, 100),
      room: slider(0.35, 0, 1, 0.01),
    },
    ghost: {
      name: 'Ghost snaps',
      vol: slider(0.3, 0, 1, 0.01),
      smp: slider(1, 0, 8, 1),
      cut: slider(9000, 50, 16000, 100),
      room: slider(0.3, 0, 1, 0.01),
    },
    hat: {
      name: 'Closed hat',
      vol: slider(0.3, 0, 1, 0.01),
      smp: slider(3, 0, 10, 1),
      hp: slider(6500, 50, 12000, 100),
      cut: slider(15000, 50, 18000, 100),
    },
    oh: {
      name: 'Open hat',
      vol: slider(0.24, 0, 1, 0.01),
      smp: slider(2, 0, 7, 1),
      hp: slider(5000, 50, 12000, 100),
      cut: slider(14000, 50, 18000, 100),
    },
    tick: {
      name: 'Machine ticks',
      vol: slider(0.3, 0, 1.5, 0.01),
      smp: slider(0, 0, 10, 1),
      cut: slider(12000, 50, 18000, 100),
    },
    clank: {
      name: 'Clanks',
      vol: slider(0.5, 0, 1.5, 0.01),
      smp: slider(0, 0, 8, 1),
      cut: slider(9000, 50, 16000, 100),
      room: slider(0.45, 0, 1, 0.01),
    },
    tom: {
      name: 'Tom fills',
      vol: slider(0.6, 0, 1.5, 0.01),
      smp: slider(0, 0, 6, 1),
      cut: slider(4500, 50, 14000, 100),
      room: slider(0.4, 0, 1, 0.01),
    },
    tune: {
      name: 'Tuned tom motif',
      vol: slider(0.5, 0, 1.5, 0.01),
      cut: slider(3200, 50, 12000, 50),
      room: slider(0.35, 0, 1, 0.01),
    },
    glitch: {
      name: 'Glitch cuts',
      vol: slider(0.28, 0, 1.5, 0.01),
      cut: slider(9000, 50, 16000, 100),
      room: slider(0.3, 0, 1, 0.01),
    },
  },
  synth: {
    name: 'Synths',
    sub: {
      name: 'Sub',
      vol: slider(0.5, 0, 1, 0.01),
      cut: slider(130, 50, 400, 5),
      rel: slider(0.22, 0.05, 0.8, 0.01),
      drive: slider(2.2, 0, 6, 0.1),
      dvol: slider(0.5, 0.2, 1, 0.01),
    },
    growl: {
      name: 'Breathing mid bass',
      vol: slider(0.22, 0, 1, 0.01),
      cut: slider(520, 50, 3000, 10),
      res: slider(5, 0, 14, 0.5),
      env: slider(3.5, 0, 7, 0.1),
      decay: slider(0.3, 0.05, 1, 0.01),
      detune: slider(0.25, 0, 0.8, 0.01),
      drive: slider(1.6, 0, 5, 0.1),
      dvol: slider(0.5, 0.2, 1, 0.01),
    },
    pad: {
      name: 'Harmony pad',
      vol: slider(0.14, 0, 0.6, 0.005),
      cut: slider(1900, 50, 8000, 20),
      res: slider(1.5, 0, 12, 0.1),
      detune: slider(0.22, 0, 0.8, 0.01),
      att: slider(1.2, 0.05, 3, 0.05),
    },
    sheen: {
      name: 'Quartal sheen',
      vol: slider(0.13, 0, 0.6, 0.005),
      cut: slider(5200, 50, 12000, 50),
      att: slider(1.6, 0.05, 3, 0.05),
    },
    comp: {
      name: 'Comp stabs',
      vol: slider(0.14, 0, 0.8, 0.005),
      cut: slider(2400, 50, 9000, 50),
      res: slider(4, 0, 14, 0.5),
      env: slider(3, 0, 7, 0.1),
      decay: slider(0.22, 0.05, 0.8, 0.01),
    },
    arp: {
      name: 'Clockwork arp',
      vol: slider(0.24, 0, 0.8, 0.005),
      cut: slider(2600, 50, 9000, 50),
      res: slider(6, 0, 14, 0.5),
      env: slider(3.5, 0, 7, 0.1),
      decay: slider(0.11, 0.03, 0.5, 0.005),
    },
    lead: {
      name: 'Floating lead',
      vol: slider(0.36, 0, 0.8, 0.005),
      cut: slider(2700, 50, 9000, 50),
      res: slider(3, 0, 12, 0.5),
      vib: slider(0.15, 0, 1, 0.01),
      dly: slider(0.35, 0, 1, 0.01),
    },
  },
  fx: {
    name: 'FX',
    air: {
      name: 'Air bed',
      vol: slider(0.32, 0, 1, 0.01),
      cut: slider(1300, 50, 6000, 50),
      q: slider(1.5, 0, 12, 0.1),
    },
    riser: {
      name: 'Riser',
      vol: slider(0.9, 0, 2, 0.01),
      cut: slider(1000, 50, 9000, 50),
      q: slider(2.5, 0, 14, 0.5),
    },
    swell: {
      name: 'Reverse swell',
      vol: slider(0.7, 0, 1.5, 0.01),
      cut: slider(7000, 50, 16000, 100),
    },
    impact: {
      name: 'Impact',
      vol: slider(0.8, 0, 1.5, 0.01),
      smp: slider(0, 0, 4, 1),
      cut: slider(700, 50, 4000, 50),
    },
    room1: { name: 'Room (drums, orbit 1)', size: slider(3, 1, 8, 0.5) },
    room2: { name: 'Room (ducked synths, orbit 2)', size: slider(5, 1, 9, 0.5) },
    room3: { name: 'Room (air, orbit 3)', size: slider(8, 2, 10, 0.5) },
  },
}
const { drums, synth, fx } = instruments

// ---------------------------------------------------------------- automation (section-relative multipliers, x1 = neutral)
const AUTOMATION = [
  { path: 'drums.kick.cut', points: [['GROOVE_A', 0, 0.55], ['GROOVE_A', 8, 1], ['THEME_A', 0, 1], ['BUILD', 0, 0.7], ['BUILD', 8, 1.3], ['PEAK_A', 0, 1.2], ['DECON', 0, 0.6], ['OUTRO', 0, 1], ['OUTRO', 8, 0.5]] },
  { path: 'drums.snare.cut', points: [['GROOVE_A', 0, 0.5], ['GROOVE_A', 8, 1], ['FRACTURE', 0, 0.7], ['FRACTURE', 8, 1.2], ['PEAK_A', 0, 1.1], ['DECON', 0, 0.55], ['DECON', 8, 0.9]] },
  { path: 'drums.hat.cut', points: [['GROOVE_A', 0, 0.55], ['GROOVE_A', 8, 1], ['THEME_A', 0, 0.8], ['THEME_A', 16, 1.2], ['BUILD', 0, 0.6], ['BUILD', 8, 1.3], ['PEAK_A', 0, 1], ['THEME_C', 0, 0.8], ['THEME_C', 16, 1.1], ['OUTRO', 0, 1], ['OUTRO', 8, 0.5]] },
  { path: 'synth.sub.cut', points: [['GROOVE_A', 0, 0.7], ['THEME_A', 0, 1], ['THEME_B', 0, 1.1], ['BREAK', 0, 0.8], ['BUILD', 0, 0.9], ['BUILD', 8, 1.5], ['PEAK_A', 0, 1.2], ['PEAK_B', 8, 1.5], ['DECON', 0, 0.8], ['OUTRO', 0, 1], ['OUTRO', 8, 0.7]] },
  { path: 'synth.growl.cut', points: [['GROOVE_B', 0, 0.5], ['GROOVE_B', 8, 1], ['THEME_A', 0, 0.8], ['THEME_A', 16, 1.3], ['FRACTURE', 0, 0.7], ['FRACTURE', 8, 1.5], ['THEME_B', 0, 0.8], ['THEME_B', 16, 1.4], ['BUILD', 0, 0.8], ['BUILD', 8, 1.8], ['PEAK_A', 0, 1], ['PEAK_A', 16, 1.6], ['PEAK_B', 0, 1.2], ['PEAK_B', 16, 2], ['THEME_C', 0, 1], ['THEME_C', 16, 1.3]] },
  { path: 'synth.pad.cut', points: [['INTRO', 0, 0.3], ['INTRO', 8, 0.8], ['GROOVE_A', 0, 0.8], ['THEME_A', 0, 0.9], ['THEME_A', 16, 1.3], ['FRACTURE', 0, 0.8], ['THEME_B', 0, 1], ['THEME_B', 16, 1.4], ['BREAK', 0, 0.55], ['BREAK', 8, 1.2], ['BREAK', 16, 1.7], ['BUILD', 0, 1.2], ['PEAK_A', 0, 1.1], ['PEAK_B', 16, 1.6], ['DECON', 0, 0.7], ['THEME_C', 0, 1], ['THEME_C', 16, 1.3], ['OUTRO', 0, 1], ['OUTRO', 8, 0.3]] },
  { path: 'synth.sheen.cut', points: [['THEME_A', 0, 0.6], ['THEME_A', 16, 1.2], ['THEME_B', 0, 0.7], ['THEME_B', 16, 1.3], ['BREAK', 0, 0.6], ['BREAK', 16, 1.5], ['PEAK_A', 0, 1], ['PEAK_B', 16, 1.4], ['THEME_C', 0, 0.8], ['THEME_C', 16, 1.2]] },
  { path: 'synth.comp.cut', points: [['THEME_A', 0, 0.6], ['THEME_A', 16, 1.2], ['THEME_B', 0, 0.7], ['THEME_B', 16, 1.3], ['PEAK_A', 0, 1], ['PEAK_B', 16, 1.4], ['THEME_C', 0, 0.8], ['THEME_C', 16, 1.2]] },
  { path: 'synth.arp.cut', points: [['GROOVE_B', 0, 0.45], ['GROOVE_B', 8, 1], ['THEME_A', 0, 0.8], ['THEME_A', 16, 1.2], ['FRACTURE', 0, 0.9], ['FRACTURE', 8, 1.5], ['THEME_B', 0, 0.8], ['THEME_B', 16, 1.3], ['BREAK', 0, 0.5], ['BREAK', 16, 1.3], ['BUILD', 0, 1], ['BUILD', 8, 1.6], ['PEAK_A', 0, 1.1], ['PEAK_B', 16, 1.5], ['THEME_C', 0, 0.9], ['THEME_C', 16, 1.2]] },
  { path: 'synth.lead.cut', points: [['THEME_A', 0, 0.6], ['THEME_A', 16, 1.3], ['THEME_B', 0, 0.7], ['THEME_B', 16, 1.4], ['BREAK', 0, 0.6], ['BREAK', 16, 1.5], ['PEAK_A', 0, 1], ['PEAK_B', 16, 1.5], ['THEME_C', 0, 0.8], ['THEME_C', 16, 1.2]] },
  { path: 'fx.air.cut', points: [['INTRO', 0, 0.5], ['INTRO', 8, 1], ['BREAK', 0, 0.7], ['BREAK', 16, 1.6], ['BUILD', 0, 1], ['DECON', 0, 0.8], ['OUTRO', 0, 1], ['OUTRO', 8, 0.5]] },
  { path: 'fx.riser.cut', points: [['BUILD', 0, 0.35], ['BUILD', 8, 2.5], ['BREAK', 8, 0.5], ['BREAK', 16, 2]] },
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

// ---------------------------------------------------------------- note helpers
const PC = { c: 0, db: 1, d: 2, eb: 3, e: 4, f: 5, gb: 6, g: 7, ab: 8, a: 9, bb: 10, b: 11 }
const PCN = ['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b']
const mid = (n) => {
  const t = /^([a-g]b?)(\d)$/.exec(n)
  return (Number(t[2]) + 1) * 12 + PC[t[1]]
}
const nm = (x) => PCN[((x % 12) + 12) % 12] + (Math.floor(x / 12) - 1)
const mkChord = (root, up) => ({ r: mid(root), up: up.map(mid) })

// three harmonic modes, four chords each, two bars per chord
const PROG_A = [
  mkChord('f1', ['ab3', 'c4', 'eb4', 'g4']), // Fm9
  mkChord('db2', ['f3', 'ab3', 'c4', 'eb4', 'g4']), // Dbmaj9#11
  mkChord('bb1', ['ab3', 'c4', 'db4', 'f4']), // Bbm9
  mkChord('gb1', ['bb3', 'db4', 'f4', 'c5']), // Gbmaj7#11
]
const PROG_B = [
  PROG_A[0], // Fm9
  mkChord('ab1', ['c4', 'eb4', 'g4', 'd5']), // Abmaj9#11
  mkChord('b1', ['d4', 'gb4', 'a4', 'db5']), // Bm9
  mkChord('d2', ['gb3', 'a3', 'db4', 'ab4']), // Dmaj9#11
]
const PROG_C = PROG_A.map((c) => ({ r: mid('f1'), up: c.up })) // same uppers over an F pedal
const PROGS = [PROG_A, PROG_B, PROG_C]
const rootAt = (prog, bar) => prog[Math.floor(bar / 2) % 4].r

// ---------------------------------------------------------------- bass cells (16 steps per bar, 4-bar phrase per groove)
// tokens: R root, F fifth, O octave; the number after @ is the step length
const SUB_CELLS = [
  ['R@12 ~@2 R@2', 'R@10 ~@2 F@2 R@2', 'R@12 O@2 ~@2', 'R@6 ~@2 R@4 ~@2 R@2'],
  ['R@3 ~ R@2 ~@2 R@3 ~ R@4', 'R@2 ~ R@3 ~@3 F@2 R@3 ~@2', 'R@4 ~@2 R@2 O@2 ~@2 R@4', 'R@3 ~ R@3 ~ R@2 F@3 O@1 ~@2'],
  ['R@3 R@3 R@3 R@3 R@3 ~', 'R@2 O@3 R@3 ~ R@3 F@2 ~@2', 'R@5 R@5 R@5 ~', 'R@2 ~ R@2 ~ R@2 ~ R@2 ~ R@2 ~ R@1'],
  ['R@2 R@1 ~ R@2 ~ R@1 R@2 ~ R@2 R@1 ~ R@1', 'R@4 O@2 R@2 ~ R@3 F@2 R@2', 'R@3 R@3 O@2 R@3 R@3 ~ R@1', 'R@2 ~ R@1 R@2 ~ R@1 F@2 R@2 ~ R@1 O@1 R@1'],
]
const GROWL_CELLS = [
  ['~@4 R@2 ~@6 R@2 ~@2', '~@8 R@3 ~@3 F@2', '~@4 R@2 ~@2 R@2 ~@6', '~@10 R@2 F@2 ~@2'],
  ['~@2 R@2 ~@4 R@1 ~@3 R@2 ~@2', '~@6 R@2 ~@2 F@2 ~@2 R@2', '~@2 R@1 ~@5 R@2 ~@2 O@2 ~@2', '~@4 R@2 ~@2 R@1 ~@1 F@2 ~@4'],
  ['~ R@2 ~ R@2 ~ R@2 ~ R@2 ~ R@2 ~', '~@2 R@3 ~@2 O@2 ~@3 R@2 ~@2', '~@3 R@2 ~@3 R@2 ~@3 F@2 ~@1', '~@5 R@2 ~@5 R@2 ~@2'],
  ['R@1 ~ R@1 ~ R@1 ~ R@1 ~ R@1 ~ R@1 ~ R@1 ~ R@1 ~', 'R@1 ~ R@1 ~ R@1 ~ R@1 ~ O@1 ~ R@1 ~ F@1 ~ R@1 ~', 'R@2 ~ R@2 ~ R@2 ~@2 R@2 ~ R@2 ~@1', '~ R@1 ~ R@1 ~ R@1 ~ R@1 ~ O@1 ~ R@1 ~ F@1 ~ R@1'],
]
const cellBar = (cell, root, shift) =>
  cell.split(' ').map((w) => {
    const [t, d] = w.split('@')
    const out = t === '~' ? '~' : nm(root + (t === 'R' ? 0 : t === 'O' ? 12 : 7) + shift)
    return d ? out + '@' + d : out
  }).join(' ')
const bassLine = (prog, cells, shift) =>
  cat(...Array.from({ length: 8 }, (_, i) => note(m(cellBar(cells[i % 4], rootAt(prog, i), shift)))))
const SUB = PROGS.map((p) => SUB_CELLS.map((cells) => bassLine(p, cells, 0)))
const GROWL = PROGS.map((p) => GROWL_CELLS.map((cells) => bassLine(p, cells, 12)))

// ---------------------------------------------------------------- harmony lanes
const padPat = (prog, shift) => note(m('<' + prog.map((c) => '[' + c.up.map((x) => nm(x + shift)).join(',') + ']').join(' ') + '>/2'))
const PAD = PROGS.map((p) => padPat(p, 0))
const SHEEN = PROGS.map((p) =>
  note(m('<' + p.map((c) => '[' + c.up.slice(-3).map((x) => nm(x + 12)).join(',') + ']').join(' ') + '>/2')))

// comp stabs: syncopated cells, chord voicing fills every hit
const COMP_CELLS = [
  '~ ~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~',
  '~ ~ x ~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~ ~',
  '~ x ~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~ x ~',
  '~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~ ~ ~ ~ x',
]
const COMP = PROGS.map((p) =>
  cat(...Array.from({ length: 8 }, (_, i) => {
    const v = '[' + p[Math.floor(i / 2) % 4].up.map((x) => nm(x)).join(',') + ']'
    return note(m(COMP_CELLS[i % 4].split(' ').map((t) => (t === 'x' ? v : '~')).join(' ')))
  })))

// clockwork arp: a 7-step cycle drifting over the 16-step bar (polyrhythm 7 against 16)
const arpLine = (prog, dense) =>
  cat(...Array.from({ length: 8 }, (_, bar) => {
    const c = prog[Math.floor(bar / 2) % 4]
    const pool = [...c.up, ...c.up.map((x) => x + 12)]
    const toks = []
    for (let i = 0; i < 16; i++) {
      const g = (bar % 2) * 16 + i
      const on = dense ? g % 7 !== 3 : [0, 2, 5].includes(g % 7)
      toks.push(on ? nm(pool[(g * 3 + (g >> 3)) % pool.length]) : '~')
    }
    return note(m(toks.join(' ')))
  }))
const ARP = PROGS.map((p) => [arpLine(p, false), arpLine(p, true)])

// tuned tom motif: 5 against 7, tuned to the chord tones
const tuneLine = (prog) =>
  cat(...Array.from({ length: 8 }, (_, bar) => {
    const c = prog[Math.floor(bar / 2) % 4]
    const toks = []
    for (let i = 0; i < 16; i++) {
      const g = (bar % 2) * 16 + i
      if (g % 5 === 0 || g % 7 === 3) {
        const p = c.up[(g * 2) % c.up.length] - (g % 3 === 0 ? 12 : 0)
        toks.push(Math.pow(2, (p - TN_REF) / 12).toFixed(4))
      } else toks.push('~')
    }
    return m(toks.join(' ')).fmap((sp) => ({ s: 'tx_tn', speed: sp }))
  }))
const TUNE = PROGS.map(tuneLine)

// lead: few long notes, 8 bars per harmony; the second 8 bars is the same line an octave away
const LEAD8 = [
  ['~@2 c5@10 ~@4', '~@6 eb5@6 ~@4', '~@4 g4@12', 'ab4@8 ~@8', '~@2 f5@8 db5@6', '~@8 ab4@8', '~@3 c5@13', 'f4@10 ~@6'],
  ['~@4 g4@12', 'eb5@8 ~@8', '~@2 d5@14', '~@8 bb4@8', 'a4@8 gb4@8', '~@16', '~@2 ab4@14', 'e4@8 ~@8'],
  ['~@2 c5@14', '~@16', '~@4 g4@12', 'ab4@6 ~@10', '~@2 f5@6 ~@8', '~@8 db5@8', '~@4 c5@12', 'f4@8 ~@8'],
]
const moveOct = (bar) => bar.replace(/([a-g]b?)(\d)/g, (_, n, o) => n + (mid(n + o) >= 72 ? Number(o) - 1 : Number(o) + 1))
const LEAD = LEAD8.map((l) => cat(...[...l, ...l.map(moveOct)].map((b) => note(m(b)))))

// ---------------------------------------------------------------- rhythm programs (16 steps per bar)
const phrase = (bars) => m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')

const KICK = [
  phrase(['x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~', 'x ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~', 'x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ x', 'x ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ x ~ ~ ~']),
  phrase(['x ~ ~ ~ ~ ~ x ~ ~ ~ x ~ ~ ~ ~ ~', 'x ~ ~ x ~ ~ ~ ~ ~ x ~ ~ x ~ ~ ~', 'x ~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~ ~ x ~', 'x ~ x ~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~ ~']),
  phrase(['x ~ ~ x ~ ~ x ~ ~ x ~ ~ x ~ ~ ~', '~ ~ x ~ ~ x ~ ~ x ~ ~ x ~ ~ x ~', 'x ~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~ ~ ~ x', '~ x ~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~ ~ ~']),
  phrase(['x ~ ~ x ~ ~ x ~ x ~ ~ ~ x ~ x ~', 'x ~ x ~ ~ ~ x ~ ~ ~ x ~ x ~ ~ x', 'x ~ ~ ~ x ~ ~ x ~ ~ x ~ ~ x ~ ~', 'x ~ x ~ ~ x ~ ~ x ~ x ~ x ~ ~ ~']),
]
const KICK2 = [m('x(2,16,<5 9>)'), m('x(3,16,<2 6>)'), m('x(4,16,<1 3 5 7>)'), m('x(5,16,<3 6>)')]
const SNARE = [
  phrase(['~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~', '~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~', '~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~', '~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ x ~']),
  phrase(['~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~', '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ x', '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ x ~', '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ x ~']),
  phrase(['~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~', '~ x ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ x ~', '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~', '~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ x']),
  phrase(['~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~', '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~', '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~', '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ x']),
]
const GHOST = [m('x(3,16,<0 5 2 7>)'), m('x(5,16,<0 3 5 2>)'), m('x(7,16,<2 0 5 3>)'), m('x(9,16,<0 4 2 6>)')]
const HAT = [
  m('x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~'),
  phrase(['x x ~ x x x ~ x x x ~ x x x ~ x', 'x x x ~ x x x ~ x x x ~ x x ~ x', 'x ~ x x x ~ x x x ~ x x x ~ x ~', 'x x ~ x x ~ x x x ~ x x ~ x x x']),
  m('x(11,16,<0 2 5 3>)'),
  phrase(['x x x x x x x x x x x x x x x x', 'x x x x x x x x x x x x x x x x', 'x x x x x x x x x x x x x x x x', 'x x x x x x x x [x x] x [x x] x [x x] [x x] x [x x x x]']),
]
const HAT_ACC = m('.9 .35 .6 .4 .85 .35 .6 .45 .9 .35 .6 .4 .85 .4 .65 .5')
const OHAT = [
  m('~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~'),
  phrase(['~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~', '~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~']),
  m('x(3,16,<2 5>)'),
  m('~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~'),
]
const TICK = [m('x(9,16,<0 3>)'), m('x(11,16,<1 4 2>)'), m('x(7,16)'), m('x(13,16,<0 5>)')]
const CLANK = m('<[~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~] [~ x ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~]>')
// an 8-bar tom fill: only the last bar plays
const TOMFILL = m('<~ ~ ~ ~ ~ ~ ~ [~ ~ ~ ~ ~ ~ ~ ~ x ~ x ~ x x x x]>')
const GLITCH = [
  m('<~ ~ ~ [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ x x]>'),
  m('x(3,8,<2 4 1>)?'),
  m('x(5,16,<1 4>)?'),
  m('x(7,16,<0 3 6>)?'),
]

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// ---------------------------------------------------------------- native arrange: one scene per section
const SCENE_DEFAULTS = {
  gr: 0, hm: 0, arpd: 0, rv: 0,
  kick: 0, kick2: 0, snare: 0, ghost: 0, hat: 0, oh: 0, tick: 0, clank: 0, tom: 0, tune: 0, glitch: 0,
  sub: 0, growl: 0, pad: 0, sheen: 0, comp: 0, arp: 0, lead: 0,
  air: 0, riser: 0, swell: 0, impact: 0,
}

const scene = (overrides, start, len) => {
  const v = { ...SCENE_DEFAULTS, ...overrides }
  // nested arrange restarts the clock: shift the global automation back by the section start
  const autoAt = (path) => autoCurve(path).early(start)
  const g = Math.min(v.gr, 3)
  const h = Math.min(v.hm, 2)
  const first = (p) => cat(p, ...Array.from({ length: len - 1 }, () => silence))
  return stack(
    // KICK: one muffled sine-ish thump, constant pitch. It ducks every synth on orbit 2.
    lane('kick', s('tx_kick').n(drums.kick.smp)
      .struct(KICK[g])
      .speed(drums.kick.pitch)
      .gain(drums.kick.vol.mul(v.kick))
      .hpf(28).lpf(drums.kick.cut.mul(autoAt('drums.kick.cut'))).lpq(1)
      .duckorbit(2).duckdepth(duck).duckattack(duckRel)
      .label('drums.kick')),

    // GHOST KICK: short thumps between the main hits, from a different machine.
    lane('kick2', s('tx_kick').n(drums.kick2.smp)
      .struct(KICK2[g])
      .gain(drums.kick2.vol.mul(v.kick2))
      .hpf(28).lpf(drums.kick2.cut)
      .label('drums.kick2')),

    // SNARE: Simmons / Korg body snares, one tight room.
    lane('snare', s('tx_sd').n(drums.snare.smp)
      .struct(SNARE[g])
      .speed(drums.snare.pitch)
      .gain(drums.snare.vol.mul(v.snare))
      .hpf(120).lpf(drums.snare.cut.mul(autoAt('drums.snare.cut')))
      .room(verb.mul(drums.snare.room)).roomsize(fx.room1.size)
      .label('drums.snare')),

    // GHOST SNAPS: euclid cells rotating every bar, System-100 and Visco snares.
    lane('ghost', s('tx_gh').n(drums.ghost.smp.add(irand(3)))
      .struct(GHOST[g])
      .gain(drums.ghost.vol.mul(v.ghost).mul(rand.range(0.45, 1)))
      .hpf(300).lpf(drums.ghost.cut)
      .room(verb.mul(drums.ghost.room)).roomsize(fx.room1.size)
      .pan(rand.range(0.3, 0.7))
      .label('drums.ghost')),

    // HATS: accent shape on top of the groove program.
    lane('hat', s('tx_hh').n(drums.hat.smp)
      .struct(HAT[g])
      .gain(drums.hat.vol.mul(v.hat).mul(HAT_ACC))
      .hpf(drums.hat.hp).lpf(drums.hat.cut.mul(autoAt('drums.hat.cut')))
      .pan(rand.range(0.35, 0.65))
      .label('drums.hat')),

    lane('oh', s('tx_oh').n(drums.oh.smp)
      .struct(OHAT[g])
      .gain(drums.oh.vol.mul(v.oh))
      .hpf(drums.oh.hp).lpf(drums.oh.cut)
      .room(verb.mul(0.5)).roomsize(fx.room1.size)
      .pan(0.62)
      .label('drums.oh')),

    // MACHINE TICKS: electronic clicks, random pick above the knob, random pan.
    lane('tick', s('tx_clk').n(drums.tick.smp.add(irand(6)))
      .struct(TICK[g])
      .gain(drums.tick.vol.mul(v.tick).mul(rand.range(0.5, 1)))
      .hpf(600).lpf(drums.tick.cut)
      .pan(rand.range(0.2, 0.8))
      .label('drums.tick')),

    // CLANKS: sparse metal accents in the machine room.
    lane('clank', s('tx_pc').n(drums.clank.smp.add(irand(8)))
      .struct(CLANK)
      .speed(rand.range(0.85, 1.15))
      .gain(drums.clank.vol.mul(v.clank))
      .hpf(250).lpf(drums.clank.cut)
      .room(verb.mul(drums.clank.room)).roomsize(fx.room1.size)
      .pan(rand.range(0.25, 0.75))
      .label('drums.clank')),

    // TOM FILLS: last bar of every 8, noisy Simmons toms falling in pitch.
    lane('tom', s('tx_tm').n(drums.tom.smp.add(irand(4)))
      .struct(TOMFILL)
      .speed(m('1.1 1 .95 .9 .85 .8 .75 .7'))
      .gain(drums.tom.vol.mul(v.tom))
      .hpf(80).lpf(drums.tom.cut)
      .room(verb.mul(drums.tom.room)).roomsize(fx.room1.size)
      .pan(rand.range(0.3, 0.7))
      .label('drums.tom')),

    // TUNED TOM MOTIF: sine-like tom, 5-vs-7 pulse over the bar, tuned to the chord tones.
    lane('tune', TUNE[h]
      .gain(drums.tune.vol.mul(v.tune))
      .hpf(120).lpf(drums.tune.cut)
      .room(verb.mul(drums.tune.room)).roomsize(fx.room1.size)
      .pan(0.58)
      .label('drums.tune')),

    // GLITCH CUTS: scratch/fx bits chopped into stutters.
    lane('glitch', s('tx_sc').n(irand(8))
      .struct(GLITCH[g])
      .chop(m('<2 4 3 6>'))
      .speed(rand.range(0.7, 1.5))
      .gain(drums.glitch.vol.mul(v.glitch))
      .hpf(300).lpf(drums.glitch.cut)
      .room(verb.mul(drums.glitch.room)).roomsize(fx.room1.size)
      .pan(rand.range(0.2, 0.8))
      .label('drums.glitch')),

    // SUB: sine, filtered then saturated so the harmonics survive small speakers. Ducked (orbit 2).
    lane('sub', SUB[h][g].s('sine')
      .gain(synth.sub.vol.mul(v.sub))
      .lpf(synth.sub.cut.mul(autoAt('synth.sub.cut'))).lpq(1)
      .distort(synth.sub.drive).distorttype('scurve').distortvol(synth.sub.dvol)
      .attack(0.004).release(synth.sub.rel)
      .orbit(2).pan(0.5)
      .label('synth.sub')),

    // BREATHING MID BASS: detuned saws, filter envelope per note, s-curve grit, ducked by the kick.
    lane('growl', GROWL[h][g].s('supersaw')
      .unison(3).detune(synth.growl.detune).spread(0.3)
      .gain(synth.growl.vol.mul(v.growl))
      .lpf(synth.growl.cut.mul(autoAt('synth.growl.cut'))).lpq(synth.growl.res)
      .lpenv(synth.growl.env).lpa(0.004).lpd(0.18)
      .distort(synth.growl.drive).distorttype('scurve').distortvol(synth.growl.dvol)
      .attack(0.004).decay(synth.growl.decay).sustain(0.35).release(0.1)
      .orbit(2).pan(0.5)
      .label('synth.growl')),

    // PAD: voice-led jazz chords, two bars each, slow attack. Ducked.
    lane('pad', PAD[h].s('supersaw')
      .unison(4).detune(synth.pad.detune).spread(0.8)
      .gain(synth.pad.vol.mul(v.pad))
      .attack(synth.pad.att).release(2)
      .hpf(120).lpq(synth.pad.res)
      .lpf(sine.range(0.85, 1.15).slow(5).mul(synth.pad.cut.mul(autoAt('synth.pad.cut'))))
      .chorus(0.25)
      .room(0.4).roomsize(fx.room2.size)
      .orbit(2).pan(0.5)
      .label('synth.pad')),

    // SHEEN: top notes of each chord an octave up, very slow, triangle, wide.
    lane('sheen', SHEEN[h].s('triangle')
      .gain(synth.sheen.vol.mul(v.sheen))
      .attack(synth.sheen.att).release(2.4)
      .hpf(300).lpf(synth.sheen.cut.mul(autoAt('synth.sheen.cut')))
      .chorus(0.4)
      .room(0.55).roomsize(fx.room3.size)
      .orbit(3).pan(sine.range(0.3, 0.7).slow(9))
      .label('synth.sheen')),

    // COMP: syncopated polysynth stabs with a filter envelope. Ducked.
    lane('comp', COMP[h].s('supersaw')
      .unison(2).detune(0.14).spread(0.5)
      .gain(synth.comp.vol.mul(v.comp))
      .hpf(150).lpf(synth.comp.cut.mul(autoAt('synth.comp.cut'))).lpq(synth.comp.res)
      .lpenv(synth.comp.env).lpa(0.002).lpd(0.1)
      .attack(0.003).decay(synth.comp.decay).sustain(0).release(0.08)
      .room(0.3).roomsize(fx.room2.size)
      .orbit(2).pan(0.45)
      .label('synth.comp')),

    // CLOCKWORK ARP: a 7-step cycle against the 16-step bar; sparse or dense per section.
    lane('arp', ARP[h][Math.min(v.arpd, 1)].s('triangle')
      .gain(synth.arp.vol.mul(v.arp).mul(m('1 .5 .7 .5 .9 .5 .65 .5 1 .5 .7 .5 .9 .5 .65 .5')))
      .hpf(200).lpf(synth.arp.cut.mul(autoAt('synth.arp.cut'))).lpq(synth.arp.res)
      .lpenv(synth.arp.env).lpa(0.001).lpd(0.06)
      .attack(0.002).decay(synth.arp.decay).sustain(0).release(0.04)
      .room(0.25).roomsize(fx.room2.size)
      .orbit(2).pan(sine.range(0.35, 0.65).slow(3))
      .label('synth.arp')),

    // LEAD: a few long notes floating over the chords, dotted-eighth echo. Not ducked.
    lane('lead', LEAD[h].s('supersaw')
      .unison(2).detune(0.12).spread(0.4)
      .gain(synth.lead.vol.mul(v.lead))
      .attack(0.08).release(1.5)
      .penv(1.2).pattack(0.1).pdecay(0.02)
      .vib(5).vibmod(synth.lead.vib)
      .hpf(200).lpf(synth.lead.cut.mul(autoAt('synth.lead.cut'))).lpq(synth.lead.res)
      .room(0.5).roomsize(fx.room3.size)
      .delay(synth.lead.dly).delaytime(DT).delayfeedback(0.5)
      .orbit(3).pan(0.5)
      .label('synth.lead')),

    // AIR BED: pink noise through a moving band-pass.
    lane('air', s('pink').slow(8)
      .attack(2).release(3)
      .gain(fx.air.vol.mul(v.air))
      .bpf(fx.air.cut.mul(autoAt('fx.air.cut'))).bpq(fx.air.q)
      .room(0.4).roomsize(fx.room3.size)
      .orbit(3).pan(0.5)
      .label('fx.air')),

    // RISER: white noise swell, band-pass opens with the automation.
    lane('riser', s('white').slow(2)
      .attack(1.6).release(0.4)
      .gain(fx.riser.vol.mul(v.riser))
      .bpf(fx.riser.cut.mul(autoAt('fx.riser.cut'))).bpq(fx.riser.q)
      .room(0.5).roomsize(fx.room3.size)
      .orbit(3).pan(0.5)
      .label('fx.riser')),

    // REVERSE SWELL: ends exactly on the next downbeat (last bar of the section).
    lane('swell', cat(...Array.from({ length: len }, (_, i) =>
      i === len - 1 ? s('tx_rv').n(v.rv).late(1 - RV_LEN[v.rv % RV_LEN.length] / BAR) : silence))
      .gain(fx.swell.vol.mul(v.swell))
      .hpf(300).lpf(fx.swell.cut)
      .room(0.4).roomsize(fx.room3.size)
      .orbit(3)),

    // IMPACT: a long sub boom on the first beat of the section.
    lane('impact', first(s('tx_im').n(fx.impact.smp))
      .gain(fx.impact.vol.mul(v.impact))
      .hpf(30).lpf(fx.impact.cut)
      .room(0.45).roomsize(fx.room3.size)
      .orbit(3)),
  ).filter(audible)
}

// ---------------------------------------------------------------- form
const FORM = [
  { name: 'INTRO', bars: 8, values: { gr: 0, hm: 2, pad: 1, air: 1, tick: 1, clank: 1, glitch: 1, impact: 1 } },
  { name: 'GROOVE_A', bars: 8, values: { gr: 0, hm: 0, kick: 1, snare: 1, hat: 1, tick: 1, clank: 1, sub: 1, pad: 1, air: 1 } },
  { name: 'GROOVE_B', bars: 8, values: { gr: 1, hm: 0, kick: 1, kick2: 1, snare: 1, ghost: 1, hat: 1, oh: 1, tick: 1, tom: 1, sub: 1, growl: 1, pad: 1, arp: 1, air: 1, swell: 1, rv: 1 } },
  { name: 'THEME_A', bars: 16, values: { gr: 1, hm: 0, kick: 1, kick2: 1, snare: 1, ghost: 1, hat: 1, oh: 1, tick: 1, clank: 1, tom: 1, tune: 1, sub: 1, growl: 1, pad: 1, sheen: 1, comp: 1, arp: 1, arpd: 1, lead: 1, air: 1, impact: 1 } },
  { name: 'FRACTURE', bars: 8, values: { gr: 2, hm: 2, kick: 1, kick2: 1, snare: 1, ghost: 1, hat: 1, tick: 1, clank: 1, tom: 1, tune: 1, glitch: 1, sub: 1, growl: 1, pad: 1, arp: 1, arpd: 1, swell: 1, rv: 0 } },
  { name: 'THEME_B', bars: 16, values: { gr: 1, hm: 1, kick: 1, kick2: 1, snare: 1, ghost: 1, hat: 1, oh: 1, tick: 1, clank: 1, tom: 1, tune: 1, sub: 1, growl: 1, pad: 1, sheen: 1, comp: 1, arp: 1, lead: 1, air: 1, impact: 1 } },
  { name: 'BREAK', bars: 16, values: { gr: 0, hm: 2, tick: 1, clank: 1, glitch: 1, tune: 1, sub: 1, pad: 1, sheen: 1, arp: 1, lead: 1, air: 1, riser: 1, swell: 1, rv: 2, impact: 1 } },
  { name: 'BUILD', bars: 8, values: { gr: 2, hm: 2, kick: 1, hat: 1, oh: 1, tick: 1, tom: 1, glitch: 1, sub: 1, growl: 1, pad: 1, arp: 1, arpd: 1, air: 1, riser: 1, swell: 1, rv: 3 } },
  { name: 'PEAK_A', bars: 16, values: { gr: 3, hm: 2, kick: 1, kick2: 1, snare: 1, ghost: 1, hat: 1, oh: 1, tick: 1, clank: 1, tom: 1, tune: 1, sub: 1, growl: 1, pad: 1, sheen: 1, comp: 1, arp: 1, arpd: 1, lead: 1, air: 1, impact: 1 } },
  { name: 'PEAK_B', bars: 16, values: { gr: 3, hm: 1, kick: 1, kick2: 1, snare: 1, ghost: 1, hat: 1, oh: 1, tick: 1, clank: 1, tom: 1, tune: 1, glitch: 1, sub: 1, growl: 1, pad: 1, sheen: 1, comp: 1, arp: 1, arpd: 1, lead: 1, air: 1, swell: 1, rv: 4 } },
  { name: 'DECON', bars: 8, values: { gr: 0, hm: 2, kick: 1, snare: 1, ghost: 1, tick: 1, clank: 1, glitch: 1, tune: 1, sub: 1, pad: 1, air: 1, impact: 1 } },
  { name: 'THEME_C', bars: 16, values: { gr: 1, hm: 0, kick: 1, kick2: 1, snare: 1, ghost: 1, hat: 1, oh: 1, tick: 1, clank: 1, tom: 1, tune: 1, sub: 1, growl: 1, pad: 1, sheen: 1, comp: 1, arp: 1, arpd: 1, lead: 1, air: 1, impact: 1, swell: 1, rv: 5 } },
  { name: 'OUTRO', bars: 8, values: { gr: 0, hm: 0, kick: 1, hat: 1, tick: 1, clank: 1, sub: 1, pad: 1, air: 1 } },
]

const SECTION_START = {}
let _at = 0
for (const sec of FORM) { SECTION_START[sec.name] = _at; _at += sec.bars }
const TL_TOTAL = _at
const SCENES = {}
for (const sec of FORM) SCENES[sec.name] = scene(sec.values, SECTION_START[sec.name], sec.bars)

$: arrange(...FORM.map((sec) => [sec.bars, SCENES[sec.name]]))
