// AICF Techno — "Low Beam" (techno, 128 BPM, C minor). Full Strudel source: 160 bars = 5:00.
//  2026 AICF Techno. Code shared for personal study only. No commercial use, streaming or releasing the music
// or derivatives, no DJ/club performance, no reuploads.
// 1 cycle = 1 bar. Drums, pad and vocal use our own sample sets (kit01, pad01, vox2), which are not on strudel.cc —
// those layers stay silent there; the synth bass plays.
setcps(128/60/4)

// ---------- DRUMS (kit01) ----------
const kick   = s("k1kick*4").gain(0.34)
  .duck("2:3:4").duckattack(0.2).duckdepth(0.42)
const rumble = s("k1kick:1*4").late(0.0625).lpf(150).room(0.9).roomsize(7).roomfade(2.2).gain(0.07).orbit(5)
const hats   = s("k1hh*16").n("[0 1 2 1]*4").gain("[0.14 0.08 0.3 0.1]*4").hpf(6000).lpf(9500)
  .pan(sine.range(0.4, 0.6).slow(2))
const hatO   = s("k1oh").struct("[~ x]*4").gain(0.24).lpf(9000).pan(0.56)
const clap   = s("~ k1snap ~ k1snap").n("<0 1>").gain(0.34).lpf(6500).room(0.4).roomsize(4).roomfade(1.2).pan(0.5)

// ---------- BASS (orbit 2): rolling, kick-locked; sub carries the weight, body is warm and dark ----------
const bassRoll = "<[~ c2 c2 c2 ~ c2 c2 c2 ~ c2 c2 c2 ~ c2 eb2 c2] [~ c2 c2 c2 ~ c2 c2 c2 ~ c2 c2 c2 ~ bb1 c2 g1]>"
const bassDrop = "<[~ c2 c2 c2 ~ c2 c2 eb2 ~ c2 c2 c2 ~ eb2 c2 g1] [~ c2 c2 c2 ~ c2 bb1 c2 ~ c2 c2 c2 ~ g1 bb1 c2]>"
const bassBody = (p) => p.s("supersaw").unison(2).detune(0.08).spread(0.2)
  .attack(0.004).decay(0.12).sustain(0.3).release(0.05).lpq(0.7)
  .gain("[0 0.4 0.6 0.45]*4").orbit(2)
const bassSub  = (p) => p.s("sine").attack(0.004).decay(0.17).sustain(0.35).release(0.05).lpf(110).gain(0.5).orbit(2)
const bassIn   = stack(bassBody(note(bassRoll)).lpf(sine.range(170, 300).slow(16)), bassSub(note(bassRoll)))
const bassGr   = stack(bassBody(note(bassRoll)).lpf(sine.range(220, 460).slow(8)), bassSub(note(bassRoll)))

const bassUp   = stack(bassBody(note(bassDrop)).lpf(saw.range(200, 560).slow(8)), bassSub(note(bassDrop)))

// ---------- PAD (orbit 3): smooth, warm, wide; one chord per 2 bars ----------
const space = (p) => p.room(0.65).roomsize(7).roomfade(3.2).orbit(3)
const chords = "<[c3,g3,bb3,eb4] [ab2,eb3,g3,c4] [bb2,f3,bb3,d4] [g2,d3,g3,bb3]>"
const pad = (lp, g) => space(note(chords).slow(2).s("pad01").clip(1).attack(0.8).release(2.5).lpf(lp).gain(g))
const padLow  = pad(sine.range(900, 1500).slow(16), 0.12)
const padOpen = pad(sine.range(1300, 2600).slow(8), 0.17)

// ---------- VOCAL AS ATMOSPHERE (orbit 4): long hall + dotted echo, filtered; reversed swell leads into the phrase ----------
const atmos = (p) => p.room(0.85).roomsize(9).roomfade(5).delay(0.45).delaytime(0.3516).delayfeedback(0.55).orbit(4)
const voxHaze  = atmos(s("<~ ~ ~ ~ ~ ~ vox2:0 ~>")).hpf(700).lpf(3200).gain(0.5)              // "Nowhere to be." far away, 1x per 8 bars
const voxSwell = atmos(s("<~ ~ ~ ~ ~ [~ vox2:1] ~ ~>").speed(-1)).hpf(500).lpf(4000).gain(0.35) // reversed "road and you" rising into bar 7
const voxRoad  = atmos(s("<~ ~ ~ ~ ~ ~ vox2:1 ~>")).hpf(250).lpf(5500).gain(0.6)               // "Just the road and you." after the swell
const voxBreak = atmos(s("<vox2:0 ~ vox2:1 ~>")).room(0.7).hpf(200).lpf(7000).gain(0.85)         // the clear phrases, break only
const voxBreak2 = atmos(s("<vox2:0 ~ vox2:1 ~>")).speed(0.955).hpf(550).lpf(2600).room(0.95).roomsize(10).roomfade(6)
  .delayfeedback(0.66).pan(sine.range(0.25, 0.75).slow(2)).gain(0.72)                                // second pass: altered, further away

// ---------- FX ----------
const riser  = s("pink").slow(4).attack(6).decay(0.2).sustain(1).release(1)
  .hpf(1200).lpf(sine.range(1500, 5000).slow(4)).gain(0.07).room(0.7).roomsize(7).orbit(3)

// ---------- ARRANGEMENT — 160 bars = 5:00 ----------
//   0- 16 intro      kick, rumble, hats (+ open hat from 8)            — DJ-friendly, drums only
//  16- 32 build      + soft bass, low pad
//  32- 48 groove A   + snap, far "Nowhere to be."
//  48- 64 groove B   bass moves, reversed swell -> "Just the road and you."
//  64- 72 break 1    no kick: open pad, far voice, riser in the last 4 bars
//  72- 88 drop 1     full: bass filter opens, open hats
//  88-104 middle     calmer: bass closed again, voice swell/road
// 104-116 break 2    clear phrases (1st pass) -> altered 2nd pass -> riser
// 116-144 peak       full with open pad on top, voice haze; bass opens then rolls
// 144-160 outro      drums only (open hat for 8 more bars)
arrange(
  [8,  stack(kick, rumble, hats)],
  [8,  stack(kick, rumble, hats, hatO)],
  [16, stack(kick, rumble, hats, hatO, bassIn, padLow)],
  [16, stack(kick, rumble, hats, hatO, clap, bassIn, padLow, voxHaze)],
  [16, stack(kick, rumble, hats, hatO, clap, bassGr, padLow, voxSwell, voxRoad)],
  [4,  stack(hats.gain(0.04), padOpen, voxHaze)],
  [4,  stack(padOpen, voxHaze, riser)],
  [16, stack(kick, rumble, hats, hatO, clap, bassUp, padLow, voxHaze)],
  [16, stack(kick, rumble, hats, clap, bassIn, padLow, voxSwell, voxRoad)],
  [4,  stack(hats.gain(0.04), padOpen, voxBreak)],
  [4,  stack(padOpen, voxBreak2)],
  [4,  stack(padOpen, riser)],
  [8,  stack(kick, rumble, hats, hatO, clap, bassUp, padLow, padOpen.gain(0.08), voxHaze)],
  [20, stack(kick, rumble, hats, hatO, clap, bassGr, padLow, padOpen.gain(0.08), voxSwell, voxRoad)],
  [8,  stack(kick, rumble, hats, hatO, clap)],
  [8,  stack(kick, rumble, hats)]
)