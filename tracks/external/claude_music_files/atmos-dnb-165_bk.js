// ============================================================
//  HORIZONS · atmospheric drum & bass · 165 BPM · A minor
//  Good Looking / Logical Progression school, mid-90s:
//   - classic two-step: kick on 1 and the "and" of 2, snare on 2 and 4,
//     quiet ghost snares around them, crisp 16th hats, old-school amen chops
//   - deep round sub on the chord roots, sparse and syncopated
//   - jazz chords (m9, maj9, m7/11) on a Fender-Rhodes-style electric piano
//   - warm wide pad that opens slowly, flute-like lead, rain and wind
//   - long calm intro, drums come in gradually, two breakdowns, peak, DJ-friendly outro
//  176 bars (~4:16). Harmony: Am9 | Fmaj9 | Dm9 | Em7(11), two bars each.
// ============================================================
const BPM = 165
setcps(BPM / 60 / 4)

// @switches song=loop,song
const song = slider(1, 0, 1, 1)

// @mutes muteDrums,muteLow,muteLead
const muteDrums = slider(0, 0, 1, 1)
const muteLow = slider(0, 0, 1, 1)
const muteLead = slider(0, 0, 1, 1)

// @scenes {"warm":{"lead.rhodes.fm":1.5,"lead.pad.vol":0.5},"crisp":{"drums.hats.vol":0.4,"drums.snare.vol":0.9},"deeper":{"low.sub.vol":1,"low.mid.vol":0.15}}

const instruments = {
  drums: {
    name: 'Drums',
    kick: { name: 'Kick', mute: 'muteDrums',
      vol: slider(0.8, 0, 1.2, 0.01),
    },
    snare: { name: 'Snare', mute: 'muteDrums',
      vol: slider(0.75, 0, 1.2, 0.01),
    },
    ghost: { name: 'Ghost Snares', mute: 'muteDrums',
      vol: slider(0.25, 0, 1, 0.01),
    },
    hats: { name: 'Hats', mute: 'muteDrums',
      vol: slider(0.3, 0, 1, 0.01),
    },
    ride: { name: 'Ride', mute: 'muteDrums',
      vol: slider(0.2, 0, 1, 0.01),
    },
    amen: { name: 'Amen Chops', mute: 'muteDrums',
      vol: slider(0.35, 0, 1, 0.01),
      cut: slider(8000, 800, 16000, 100),
    },
    crash: { name: 'Crash / Reverse', mute: 'muteDrums',
      vol: slider(0.3, 0, 1, 0.01),
    },
  },
  low: {
    name: 'Low',
    sub: { name: 'Sub', mute: 'muteLow',
      vol: slider(0.8, 0, 1, 0.01),
    },
    mid: { name: 'Mid Bass (helper)', mute: 'muteLow',
      vol: slider(0.2, 0, 1, 0.01),
      cut: slider(450, 100, 1500, 10),
    },
  },
  lead: {
    name: 'Lead',
    rhodes: { name: 'Electric Piano', mute: 'muteLead',
      vol: slider(0.5, 0, 1, 0.01),
      cut: slider(5000, 500, 12000, 100),
      fm: slider(2.5, 0, 8, 0.1),
    },
    arp: { name: 'Piano Arps', mute: 'muteLead',
      vol: slider(0.3, 0, 1, 0.01),
      cut: slider(6000, 500, 12000, 100),
    },
    pad: { name: 'Warm Pad', mute: 'muteLead',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(2400, 200, 8000, 10),
    },
    flute: { name: 'Flute', mute: 'muteLead',
      vol: slider(0.3, 0, 1, 0.01),
    },
    atmos: { name: 'Rain / Wind', mute: 'muteLead',
      vol: slider(0.3, 0, 1, 0.01),
    },
  },
}
const { drums, low, lead } = instruments

// 176 bars. fill = amen fill on the 8th bar of each block; rev = reverse crash into the next block
const TIMELINE = [
  { at: 0,   len: 16, name: 'INTRO',     values: { kick: 0, snare: 0, ghost: 0,   hats: 0,   ride: 0,   amen: 0,   fill: 0, bass: 0,   rhodes: 0.5, arp: 0,   pad: 0.8, flute: 0.3, atmos: 1,   crash: 1, rev: 1 } },
  { at: 16,  len: 16, name: 'FLOAT',     values: { kick: 0, snare: 0, ghost: 0.6, hats: 1,   ride: 0.5, amen: 0,   fill: 0, bass: 0,   rhodes: 1,   arp: 0.5, pad: 1,   flute: 0,   atmos: 0.5, crash: 1, rev: 1 } },
  { at: 32,  len: 32, name: 'DROP 1',    values: { kick: 1, snare: 1, ghost: 1,   hats: 1,   ride: 0.5, amen: 0.4, fill: 1, bass: 1,   rhodes: 1,   arp: 0.5, pad: 0.6, flute: 0,   atmos: 0.3, crash: 1, rev: 1 } },
  { at: 64,  len: 16, name: 'BREAKDOWN', values: { kick: 0, snare: 0, ghost: 0,   hats: 0.3, ride: 0,   amen: 0,   fill: 0, bass: 0,   rhodes: 1,   arp: 1,   pad: 1,   flute: 1,   atmos: 1,   crash: 1, rev: 1 } },
  { at: 80,  len: 32, name: 'DROP 2',    values: { kick: 1, snare: 1, ghost: 1,   hats: 1,   ride: 0.5, amen: 0.5, fill: 1, bass: 1,   rhodes: 1,   arp: 0.6, pad: 0.5, flute: 0.6, atmos: 0.3, crash: 1, rev: 1 } },
  { at: 112, len: 8,  name: 'BREAK 2',   values: { kick: 0, snare: 0, ghost: 0,   hats: 0,   ride: 0.4, amen: 0,   fill: 0, bass: 0,   rhodes: 1,   arp: 0.5, pad: 1,   flute: 1,   atmos: 1,   crash: 1, rev: 1 } },
  { at: 120, len: 32, name: 'DROP 3',    values: { kick: 1, snare: 1, ghost: 1,   hats: 1,   ride: 0.6, amen: 1,   fill: 1, bass: 1,   rhodes: 1,   arp: 0.8, pad: 0.6, flute: 0.8, atmos: 0.3, crash: 1, rev: 1 } },
  { at: 152, len: 16, name: 'OUTRO',     values: { kick: 1, snare: 1, ghost: 0.6, hats: 0.8, ride: 0.4, amen: 0,   fill: 0, bass: 0.8, rhodes: 1,   arp: 0.4, pad: 1,   flute: 0.5, atmos: 0.8, crash: 0, rev: 0 } },
  { at: 168, len: 8,  name: 'END',       values: { kick: 0, snare: 0, ghost: 0,   hats: 0,   ride: 0,   amen: 0,   fill: 0, bass: 0,   rhodes: 0.5, arp: 0,   pad: 0.8, flute: 0,   atmos: 1,   crash: 0, rev: 0 } },
]
const TL_TOTAL = Math.max(...TIMELINE.map((s) => s.at + s.len))

// slow filter movements: pads and keys open over a section and close again at its end
const AUTOMATION = [
  { path: 'lead.pad.cut',    points: [[0, 0.1], [15, 0.6], [16, 0.5], [31, 0.8], [32, 0.5], [63, 0.7], [64, 0.2], [79, 1], [80, 0.5], [111, 0.7], [112, 0.2], [119, 1], [120, 0.6], [151, 0.8], [152, 0.7], [167, 0.2], [168, 0.2], [175, 0.05], [176, 0.05]] },
  { path: 'lead.rhodes.cut', points: [[0, 0.2], [15, 0.5], [16, 0.4], [31, 0.7], [32, 0.45], [63, 0.8], [64, 0.3], [79, 0.9], [80, 0.5], [111, 0.8], [112, 0.3], [119, 0.9], [120, 0.55], [151, 0.9], [152, 0.7], [167, 0.3], [168, 0.3], [175, 0.1], [176, 0.1]] },
  { path: 'lead.arp.cut',    points: [[0, 0.1], [15, 0.3], [16, 0.3], [31, 0.6], [32, 0.4], [63, 0.8], [64, 0.5], [79, 1], [80, 0.5], [111, 0.8], [112, 0.4], [119, 1], [120, 0.6], [151, 0.9], [152, 0.7], [167, 0.3], [168, 0.2], [175, 0.1], [176, 0.1]] },
]

const tlCurve = (key) => {
  let last = 0
  const segs = []
  for (let i = 0; i < TIMELINE.length; i++) {
    const sec = TIMELINE[i]
    if (Object.prototype.hasOwnProperty.call(sec.values, key)) last = sec.values[key]
    const next = i + 1 < TIMELINE.length ? TIMELINE[i + 1].at : TL_TOTAL
    if (next - sec.at > 0) segs.push([next - sec.at, pure(last)])
  }
  return arrange(...segs)
}
const autoCurve = (path) => {
  const pts = AUTOMATION.find((a) => a.path === path)?.points || []
  const segs = []
  let pos = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i], [b, vb] = pts[i + 1]
    if (a > pos) segs.push([a - pos, pure(va)])
    if (b > a) segs.push([b - a, va === vb ? pure(va) : saw.fmap((t) => va * Math.pow(vb / va, t)).slow(b - a)])
    pos = b
  }
  if (pos < TL_TOTAL) segs.push([TL_TOTAL - pos, pure(pts.at(-1)[1])])
  return arrange(...segs)
}
const songGate = song.fmap((v) => (v > 0.5 ? 1 : 0))
// what plays when LOOP mode is selected (the timeline is ignored there)
const LOOP = { kick: 1, snare: 1, ghost: 0.6, hats: 1, ride: 0.5, bass: 1, rhodes: 1, arp: 0.5, pad: 0.6, flute: 0.4, atmos: 0.3 }
const lv = (k) => tlCurve(k).mul(songGate).add(pure(LOOP[k] ?? 0).mul(songGate.fmap((v) => 1 - v)))
const on = (k) => lv(k).fmap((v) => (v > 0.001 ? 1 : 0))
const onDrums = muteDrums.fmap((v) => 1 - v)
const onLow = muteLow.fmap((v) => 1 - v)
const onLead = muteLead.fmap((v) => 1 - v)

// ============================================================
//  DRUMS: two-step, 16 steps per bar
// ============================================================
// kick on 1 and the "a" of 2; the 3rd bar of the phrase adds a push, the 4th a late kick
$: s("<[bd ~ ~ ~ ~ ~ ~ ~ ~ ~ bd ~ ~ ~ ~ ~] [bd ~ ~ ~ ~ ~ ~ ~ ~ ~ bd ~ ~ ~ ~ ~] [bd ~ ~ bd ~ ~ ~ ~ ~ ~ bd ~ ~ ~ ~ ~] [bd ~ ~ ~ ~ ~ ~ ~ ~ ~ bd ~ ~ ~ bd ~]>")
  .bank('RolandTR909').lpf(6000)
  .mask(on('kick')).gain(drums.kick.vol.mul(onDrums).mul(lv('kick')))

// snare on 2 and 4
$: s("~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~")
  .bank('RolandTR909').lpf(9000).room(0.15)
  .mask(on('snare')).gain(drums.snare.vol.mul(onDrums).mul(lv('snare')))

// ghost snares: soft, around the backbeat, a little different every bar
$: s("<[~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd] [~ ~ ~ ~ ~ ~ ~ sd ~ sd ~ ~ ~ ~ ~ ~] [~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~ sd] [~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~ ~ ~ sd ~ sd]>")
  .bank('RolandTR909').lpf(5000).hpf(200)
  .mask(on('ghost')).gain(drums.ghost.vol.mul(onDrums).mul(lv('ghost')))

// 16th hats with the classic accent shape; an open hat late in every other bar
$: s("hh*16").bank('RolandTR909').hpf(5000)
  .mask(on('hats')).gain(drums.hats.vol.mul("[.6 .25 .45 .25]*4").mul(onDrums).mul(lv('hats')))

$: s("<~ [~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ oh ~]>").bank('RolandTR909').hpf(6000).clip(1)
  .mask(on('hats')).gain(drums.hats.vol.mul(0.8).mul(onDrums).mul(lv('hats')))

// soft ride on the 8ths
$: s("rd*8").bank('RolandTR909').hpf(3000)
  .mask(on('ride')).gain(drums.ride.vol.mul("[1 .6]*4").mul(onDrums).mul(lv('ride')))

// the old-school texture: a few quiet random amen slices (re-pitched from 136 to 165 BPM) under the beat
$: s("amencutup*16").n(irand(32)).degradeBy(0.75).speed(165 / 136).hpf(200).lpf(drums.amen.cut)
  .mask(on('amen')).gain(drums.amen.vol.mul(0.5).mul(onDrums).mul(lv('amen')))

// on the 8th bar of a block: an amen fill
$: s("<~ ~ ~ ~ ~ ~ ~ amencutup*16>").n(irand(32)).degradeBy(0.15).speed(165 / 136).hpf(150).lpf(drums.amen.cut)
  .mask(on('fill')).gain(drums.amen.vol.mul(onDrums).mul(lv('fill')))

// crash on every block start (8 bars) and a reverse crash into the next block
$: s("cr").bank('RolandTR909').slow(8)
  .mask(on('crash')).gain(drums.crash.vol.mul(onDrums).mul(lv('crash')))

$: s("cr").bank('RolandTR909').speed(-1).slow(8).late(7)
  .mask(on('rev')).gain(drums.crash.vol.mul(0.8).mul(onDrums).mul(lv('rev')))

// ============================================================
//  LOW: round sub on the chord roots (2 bars per chord)
// ============================================================
const bassLine = "<[a1 _ _ _ ~ ~ ~ ~ ~ ~ a1 ~ ~ ~ ~ ~] [a1 _ _ _ ~ ~ ~ ~ ~ ~ a1 ~ ~ ~ a1 ~] [f1 _ _ _ ~ ~ ~ ~ ~ ~ f1 ~ ~ ~ ~ ~] [f1 _ _ _ ~ ~ ~ ~ ~ ~ f1 ~ ~ ~ f1 ~] [d1 _ _ _ ~ ~ ~ ~ ~ ~ d1 ~ ~ ~ ~ ~] [d1 _ _ _ ~ ~ ~ ~ ~ ~ d1 ~ d1 ~ ~ ~] [e1 _ _ _ ~ ~ ~ ~ ~ ~ e1 ~ ~ ~ ~ ~] [e1 _ _ _ ~ ~ ~ ~ ~ ~ e1 ~ ~ ~ e1 g1]>"

$: note(bassLine).s('sine').attack(0.01).decay(0.9).sustain(0.6).release(0.15).lpf(160)
  .mask(on('bass')).gain(low.sub.vol.mul(0.7).mul(onLow).mul(lv('bass')))

// the same notes an octave up, soft and filtered: keeps the bass audible on small speakers
$: note(bassLine).add(note(12)).s('sawtooth').attack(0.01).decay(0.5).sustain(0.4).release(0.1)
  .lpf(low.mid.cut).hpf(60)
  .mask(on('bass')).gain(low.mid.vol.mul(onLow).mul(lv('bass')))

// ============================================================
//  HARMONY: Am9 | Fmaj9 | Dm9 | Em7(11), two bars each
// ============================================================
const chords = "<[a3,c4,e4,g4,b4] [f3,a3,c4,e4,g4] [d3,f3,a3,c4,e4] [e3,g3,b3,d4,a4]>"

// electric piano: syncopated comping, the rhythm alternates every bar
$: note(chords).slow(2)
  .struct("<[x ~ ~ ~ ~ ~ x ~ ~ x ~ ~ ~ ~ ~ ~] [x ~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~ ~ ~ ~]>")
  .s('sine').fm(lead.rhodes.fm).fmh(1).fmdecay(0.35).fmsustain(0.1)
  .attack(0.005).decay(0.8).sustain(0.15).release(0.6)
  .lpf(lead.rhodes.cut.mul(autoCurve('lead.rhodes.cut'))).hpf(120).room(0.4)
  .pan(sine.range(0.4, 0.6).slow(9))
  .mask(on('rhodes')).gain(lead.rhodes.vol.mul(0.3).mul("{1 .7 .85}%16").mul(onLead).mul(lv('rhodes')))

// piano arps: soft 8th-note figures that follow the chords
$: note("<[a3 c4 e4 b4 e4 c4 a3 e4] [a3 c4 e4 g4 e4 c4 g3 e4] [f3 a3 c4 g4 c4 a3 f3 c4] [f3 a3 c4 e4 c4 a3 e3 c4] [d3 f3 a3 e4 a3 f3 d3 a3] [d3 f3 a3 c4 a3 f3 c3 a3] [e3 g3 b3 a4 b3 g3 e3 b3] [e3 g3 b3 d4 b3 g3 d3 b3]>")
  .s('sine').fm(1.5).fmh(2).fmdecay(0.2).fmsustain(0).attack(0.003).decay(0.4).sustain(0).release(0.1)
  .lpf(lead.arp.cut.mul(autoCurve('lead.arp.cut'))).hpf(200)
  .delay(0.3).delaytime((60 / BPM) * 0.75).delayfeedback(0.4).room(0.4)
  .pan(sine.range(0.3, 0.7).slow(5))
  .mask(on('arp')).gain(lead.arp.vol.mul(0.4).mul(onLead).mul(lv('arp')))

// warm pad: detuned saws, slow attack and release, a lot of room
$: note(chords).slow(2).add(note(-12)).add(note("<0 0 0 0>"))
  .s('supersaw').detune(0.4).attack(1.4).decay(0.4).sustain(0.8).release(2.5).clip(1)
  .lpf(lead.pad.cut.mul(autoCurve('lead.pad.cut'))).room(0.85).roomsize(6)
  .pan(sine.range(0.35, 0.65).slow(13))
  .mask(on('pad')).gain(lead.pad.vol.mul(0.25).mul(onLead).mul(lv('pad')))

// flute-like lead: a slow, simple phrase in A minor pentatonic, vibrato and a lot of echo
$: note("<[e5 ~ ~ g5 ~ a5 ~ ~ ~ ~ g5 ~ e5 ~ ~ ~] [~ ~ d5 ~ e5 ~ ~ ~ g5 ~ ~ ~ ~ ~ ~ ~] [c5 ~ ~ e5 ~ g5 ~ ~ ~ ~ e5 ~ c5 ~ ~ ~] [~ ~ a4 ~ c5 ~ ~ ~ e5 ~ ~ ~ ~ ~ ~ ~] [a4 ~ ~ c5 ~ d5 ~ ~ ~ ~ c5 ~ a4 ~ ~ ~] [~ ~ f4 ~ a4 ~ ~ ~ c5 ~ ~ ~ ~ ~ ~ ~] [b4 ~ ~ d5 ~ e5 ~ ~ ~ ~ d5 ~ b4 ~ ~ ~] [~ ~ g4 ~ b4 ~ ~ ~ d5 ~ e5 ~ ~ ~ ~ ~]>")
  .s('sine').vib(5).vibmod(0.15).attack(0.04).decay(0.4).sustain(0.5).release(0.4)
  .hpf(300).delay(0.4).delaytime((60 / BPM) * 0.75).delayfeedback(0.5).room(0.5)
  .mask(on('flute')).gain(lead.flute.vol.mul(0.35).mul(onLead).mul(lv('flute')))

// ============================================================
//  ATMOSPHERE: rain, wind
// ============================================================
$: s("crackle").density(0.4).hpf(2500)
  .mask(on('atmos')).gain(lead.atmos.vol.mul(0.6).mul(onLead).mul(lv('atmos')))

$: s("pink").hpf(5000).lpf(11000)
  .mask(on('atmos')).gain(lead.atmos.vol.mul(0.12).mul(onLead).mul(lv('atmos')))

$: s("wind").n(irand(10)).slow(4).hpf(200).room(0.7)
  .mask(on('atmos')).gain(lead.atmos.vol.mul(onLead).mul(lv('atmos')))
