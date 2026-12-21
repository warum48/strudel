// GRANULAR TRIO -- three live granular voices for the Strudex UI.
// Built for hands-on playing: no timeline, everything is knobs, switches and scenes.
//
// Every voice is a grain cloud cut from one sample:
//   pos   where the grain window sits in the sample (0..1)
//   win   window size, squared, so the small end is fine (tiny = micro-loop / buzz)
//   dens  grains per cycle as 2^dens (0 = 1 grain, 8 = 256 grains)
//   ovl   grain length vs. its time slot (<1 gaps, 1 seamless loop, >1 overlap cloud)
//   pitch playback speed in semitones (quarter-tone steps)
//   scan  slow drift of the window over the sample, negative = backwards
//   jit   random scatter of the window position per grain (the "cloud")
//   soft  grain fade in/out as a share of grain length (hard click ... smooth)
//   spread random stereo position per grain
//   n     sample file number inside the chosen folder
// Switches: src (sample folder), rev (fwd / rev / alternate every grain), gate (rhythmic mask).
//
// Micro-loop recipe: scan 0, jit 0, ovl 1, small win, dens 2..5, soft low.
// Cloud recipe: dens 5..7, ovl 3..6, jit 0.2..0.6, soft 0.5+.

const CPS = 0.5
setcps(CPS)

const UI = {
  switchPanelOpen: true,
}

// @switches src1=padlong,space,wind,sitar,sax,sheffield,pad,world rev1=fwd,rev,alt gate1=free,half,tres,5of8,7of16,burst,sparse src2=breaks125,breaks165,jungle,tabla,metal,industrial,glitch,breaks152 rev2=fwd,rev,alt gate2=free,half,tres,5of8,7of16,burst,sparse src3=speech,speechless,mouth,numbers,voodoo,rave,birds3,crow rev3=fwd,rev,alt gate3=free,half,tres,5of8,7of16,burst,sparse
// @switchTargets src1=grain.g1 rev1=grain.g1 gate1=grain.g1 src2=grain.g2 rev2=grain.g2 gate2=grain.g2 src3=grain.g3 rev3=grain.g3 gate3=grain.g3
// @mutes mute1,mute2,mute3
// @scenes {"cloud":{"rev1":0,"gate1":0,"grain.g1.pos":0.35,"grain.g1.win":0.6,"grain.g1.dens":6,"grain.g1.ovl":4,"grain.g1.jit":0.35,"grain.g1.scan":0.1,"grain.g1.soft":0.6,"grain.g1.spread":1},"microloop":{"rev2":0,"gate2":0,"grain.g2.win":0.12,"grain.g2.dens":3,"grain.g2.ovl":1,"grain.g2.jit":0,"grain.g2.scan":0,"grain.g2.soft":0.05,"grain.g2.pitch":0},"buzz":{"rev2":0,"gate2":0,"grain.g2.win":0.03,"grain.g2.dens":7,"grain.g2.ovl":1,"grain.g2.jit":0,"grain.g2.scan":0,"grain.g2.soft":0.1,"grain.g2.pitch":0},"reverse wash":{"rev1":2,"rev3":1,"gate1":0,"gate3":1,"grain.g1.dens":5,"grain.g1.ovl":5,"grain.g1.soft":0.8,"grain.g3.dens":4,"grain.g3.ovl":2,"grain.g3.pitch":-12},"scatter":{"gate1":6,"gate2":3,"gate3":4,"grain.g1.jit":0.8,"grain.g2.jit":0.5,"grain.g3.jit":0.9,"grain.g1.dens":6.5,"grain.g2.dens":5.5,"grain.g3.dens":6}}

const mute1 = slider(0, 0, 1, 1)
const mute2 = slider(0, 0, 1, 1)
const mute3 = slider(0, 0, 1, 1)

const src1 = slider(3, 0, 7, 1)
const rev1 = slider(0, 0, 2, 1)
const gate1 = slider(0, 0, 6, 1)

const src2 = slider(5, 0, 7, 1)
const rev2 = slider(0, 0, 2, 1)
const gate2 = slider(2, 0, 6, 1)

const src3 = slider(3, 0, 7, 1)
const rev3 = slider(0, 0, 2, 1)
const gate3 = slider(6, 0, 6, 1)

const instruments = {
  grain: {
    name: 'Granular',
    g1: {
      name: 'Voice 1 pad',
      mute: 'mute1',
      vol: slider(0.5, 0, 1, 0.01),
      n: slider(0, 0, 15, 1),
      pos: slider(0.243, 0, 1, 0.001),
      win: slider(0.55, 0.02, 1, 0.005),
      dens: slider(3, 0, 8, 0.25),
      ovl: slider(3, 0.2, 8, 0.1),
      pitch: slider(-1, -24, 24, 0.25),
      scan: slider(0.1, -1, 1, 0.005),
      jit: slider(0.15, 0, 1, 0.005),
      soft: slider(0.5, 0, 1, 0.01),
      spread: slider(0.8, 0, 1, 0.01),
      cut: slider(5450, 200, 18000, 50),
      hp: slider(80, 20, 4000, 10),
      room: slider(0.79, 0, 1, 0.01),
      dly: slider(0.46, 0, 1, 0.01),
    },
    g2: {
      name: 'Voice 2 rhythm',
      mute: 'mute2',
      vol: slider(0.5, 0, 1, 0.01),
      n: slider(0, 0, 15, 1),
      pos: slider(0.141, 0, 1, 0.001),
      win: slider(0.25, 0.02, 1, 0.005),
      dens: slider(2, 0, 8, 0.25),
      ovl: slider(1, 0.2, 8, 0.1),
      pitch: slider(0, -24, 24, 0.25),
      scan: slider(0, -1, 1, 0.005),
      jit: slider(0.825, 0, 1, 0.005),
      soft: slider(0.1, 0, 1, 0.01),
      spread: slider(0.2, 0, 1, 0.01),
      cut: slider(14000, 200, 18000, 50),
      hp: slider(60, 20, 4000, 10),
      room: slider(0.2, 0, 1, 0.01),
      dly: slider(0.2, 0, 1, 0.01),
    },
    g3: {
      name: 'Voice 3 texture',
      mute: 'mute3',
      vol: slider(0.4, 0, 1, 0.01),
      n: slider(2, 0, 15, 1),
      pos: slider(0.227, 0, 1, 0.001),
      win: slider(0.31, 0.02, 1, 0.005),
      dens: slider(1.75, 0, 8, 0.25),
      ovl: slider(0.8, 0.2, 8, 0.1),
      pitch: slider(-1.5, -24, 24, 0.25),
      scan: slider(0.66, -1, 1, 0.005),
      jit: slider(0.725, 0, 1, 0.005),
      soft: slider(0.33, 0, 1, 0.01),
      spread: slider(0.37, 0, 1, 0.01),
      cut: slider(10000, 200, 18000, 50),
      hp: slider(200, 20, 4000, 10),
      room: slider(0.6, 0, 1, 0.01),
      dly: slider(0.3, 0, 1, 0.01),
    },
  },
}
const { grain } = instruments

// ---------------------------------------------------------------------------
// engine

const BANKS = [
  ['padlong', 'space', 'wind', 'sitar', 'sax', 'sheffield', 'pad', 'world'],
  ['breaks125', 'breaks165', 'jungle', 'tabla', 'metal', 'industrial', 'glitch', 'breaks152'],
  ['speech', 'speechless', 'mouth', 'numbers', 'voodoo', 'rave', 'birds3', 'crow'],
]

const GATES = [
  m('1'),
  m('1 ~ 1 ~'),
  m('1(3,8)'),
  m('1(5,8)'),
  m('1(7,16)'),
  m('1 1 1 1 ~ ~ ~ ~'),
  m('1 ~ ~ ~ ~ 1 ~ ~ ~ ~ ~ ~ 1 ~ ~ ~'),
]

const wrap01 = (v) => ((v % 1) + 1) % 1
const grainsPerCycle = (d) => d.fmap((v) => Math.max(1, Math.round(Math.pow(2, v))))

const voice = (p, bank, srcSw, revSw, gateSw, muteSw, orb, seed) => {
  const rate = grainsPerCycle(p.dens)
  const W = p.win.fmap((v) => v * v)
  const P = p.pos
    .add(saw.slow(8).mul(p.scan))
    .add(rand.late(seed).sub(0.5).mul(p.jit))
    .fmap(wrap01)
  const startPos = P.mul(W.fmap((w) => 1 - w))
  const endPos = startPos.add(W)

  const dir = revSw.pick([
    pure(1),
    pure(-1),
    fastcat(1, -1).fast(rate.fmap((r) => r / 2)),
  ])
  const speed = dir.mul(p.pitch.fmap((v) => Math.pow(2, v / 12)))

  const grainSec = p.ovl.div(rate).mul(1 / CPS)
  const fade = grainSec.mul(p.soft).mul(0.5)
  const comp = p.ovl.fmap((o) => 1 / Math.sqrt(Math.max(1, o)))
  const on = muteSw.fmap((v) => 1 - v)
  const pan = rand.late(seed + 0.5).sub(0.5).mul(p.spread).add(0.5)

  return s(srcSw.pick(bank))
    .n(p.n)
    .segment(rate)
    .mask(gateSw.pick(GATES))
    .begin(startPos)
    .end(endPos)
    .speed(speed)
    .clip(p.ovl)
    .attack(fade)
    .release(fade)
    .gain(p.vol.mul(comp).mul(on))
    .pan(pan)
    .lpf(p.cut)
    .hpf(p.hp)
    .room(p.room)
    .delay(p.dly)
    .delaytime(0.375)
    .delayfeedback(0.45)
    .orbit(orb)
}

$: voice(grain.g1, BANKS[0], src1, rev1, gate1, mute1, 1, 0).label('grain.g1')
$: voice(grain.g2, BANKS[1], src2, rev2, gate2, mute2, 2, 0.31).label('grain.g2')
$: voice(grain.g3, BANKS[2], src3, rev3, gate3, mute3, 3, 0.67).label('grain.g3')

// panel:anim:start — generated, edit in the A popover; delete to stop
globalThis.panelAnim = {
  'grain.g1.pos': { from: 0.24, to: 0.8, cycles: 16, shape: 'sine' },
  'grain.g3.pitch': { from: -2, to: 5, cycles: 4, shape: 'sine' },
  'grain.g1.pitch': { from: -1, to: -0.5, cycles: 4, shape: 'sine' },
};
// panel:anim:end