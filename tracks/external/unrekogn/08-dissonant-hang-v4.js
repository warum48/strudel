// ============================================================
//  FOREST · forest psytrance · 158 BPM · G phrygian
//  224 bars (~5:40). Organic, hypnotic, not pop: polymetric melodies and
//  percussion (7-step / 5-step cycles drifting against the 16ths), four different
//  rolling-bass patterns, FM plucks and bells, tabla / metal / insect / wind from
//  dirt-samples, kickless breakdowns, a tribal section. Filters start ~80 Hz.
// ============================================================
const BPM = 158
setcps(BPM / 60 / 4)

const verb = slider(0.25, 0, 1, 0.01)

// @switches song=loop,song riff=roll,triplet,sync,deep
const song = slider(1, 0, 1, 1)
const riff = slider(0, 0, 3, 1)

// @mutes muteDrums,muteLow,muteLead
const muteDrums = slider(0, 0, 1, 1)
const muteLow = slider(0, 0, 1, 1)
const muteLead = slider(0, 0, 1, 1)

// @scenes {"clean":{"low.bass.fm":0.4,"low.bass.drive":0.3,"drums.kick.click":0.2},"deep":{"low.bass.fm":1.2,"drums.insect.vol":0.15,"lead.poly.vol":0.3},"insane":{"low.bass.fm":3,"low.bass.drive":2,"drums.kick.punch":34,"lead.acid.res":20,"lead.acid.cut":5000}}

const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Forest Kick',
      mute: 'muteDrums',
      vol: slider(0.9, 0, 1.5, 0.01),
      tune: slider(31, 24, 40, 0.1),
      punch: slider(26, 6, 48, 0.5),
      decay: slider(0.22, 0.1, 0.6, 0.01),
      click: slider(0.3, 0, 1, 0.01),
    },
    hats: {
      name: 'Closed Hats',
      mute: 'muteDrums',
      vol: slider(0.3, 0, 1, 0.01),
    },
    ohat: {
      name: 'Offbeat Open Hat',
      mute: 'muteDrums',
      vol: slider(0.3, 0, 1, 0.01),
    },
    insect: {
      name: 'Insect Ticks',
      mute: 'muteDrums',
      vol: slider(0.2, 0, 1, 0.01),
    },
    bubble: {
      name: 'Bubble Glitch',
      mute: 'muteDrums',
      vol: slider(0.25, 0, 1, 0.01),
    },
    tabla: {
      name: 'Tabla Ticks (7/5)',
      mute: 'muteDrums',
      vol: slider(0.5, 0, 1, 0.01),
    },
    drum: {
      name: 'Low Drums',
      mute: 'muteDrums',
      vol: slider(0.5, 0, 1, 0.01),
    },
    metal: {
      name: 'Metal Ticks',
      mute: 'muteDrums',
      vol: slider(0.25, 0, 1, 0.01),
    },
    crash: {
      name: 'Crash',
      mute: 'muteDrums',
      vol: slider(0.3, 0, 1, 0.01),
    },
  },
  low: {
    name: 'Low',
    bass: {
      name: 'Rolling Bass',
      mute: 'muteLow',
      vol: slider(0.7, 0, 1, 0.01),
      cut: slider(1800, 80, 6000, 10),
      res: slider(8, 0, 20, 0.5),
      fm: slider(1.5, 0, 6, 0.1),
      drive: slider(0.8, 0, 10, 0.1),
    },
  },
  lead: {
    name: 'Lead',
    acid: {
      name: 'Acid',
      mute: 'muteLead',
      vol: slider(0.36, 0, 1, 0.01),
      cut: slider(3200, 80, 8000, 10),
      res: slider(15, 0, 25, 0.5),
    },
    poly: {
      name: 'Poly Pluck (7-step)',
      mute: 'muteLead',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(6000, 200, 12000, 100),
    },
    bell: {
      name: 'FM Bell',
      mute: 'muteLead',
      vol: slider(0.3, 0, 1, 0.01),
    },
    pad: {
      name: 'Dark Pad',
      mute: 'muteLead',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(2500, 80, 8000, 10),
    },
    wind: {
      name: 'Wind Gusts',
      mute: 'muteLead',
      vol: slider(0.3, 0, 1, 0.01),
    },
    riser: {
      name: 'Riser',
      mute: 'muteLead',
      vol: slider(0.35, 0, 1, 0.01),
    },
    sweep: {
      name: 'Noise Sweep',
      mute: 'muteLead',
      vol: slider(0.22, 0, 1, 0.01),
    },
  },
}
const { drums, low, lead } = instruments

const TIMELINE = [
  { at: 0, len: 16, name: 'DAWN', values: { kick: 0, kick8: 0, hats: 0, ohat: 0, insect: 1, bubble: 0, tabla: 0.4, drum: 0, metal: 0, crash: 0, rev: 0, bass: 0, riff: 0, acid: 0, poly: 0, bell: 0.6, pad: 1, riser: 0, sweep: 0, wind: 1 } },
  { at: 16, len: 16, name: 'INTRO', values: { kick: 1, kick8: 0, hats: 0.5, ohat: 0, insect: 1, bubble: 0, tabla: 0.7, drum: 0, metal: 0, crash: 1, rev: 0, bass: 0, riff: 0, acid: 0, poly: 0, bell: 0, pad: 1, riser: 0, sweep: 0, wind: 0.5 } },
  { at: 32, len: 16, name: 'GROOVE', values: { kick: 1, kick8: 0, hats: 1, ohat: 1, insect: 0, bubble: 0, tabla: 1, drum: 1, metal: 0.6, crash: 1, rev: 0, bass: 1, riff: 0, acid: 0, poly: 1, bell: 0, pad: 0, riser: 0, sweep: 0, wind: 0 } },
  { at: 48, len: 16, name: 'MAIN 1A', values: { kick: 1, kick8: 0, hats: 1, ohat: 1, insect: 0.6, bubble: 0, tabla: 1, drum: 1, metal: 1, crash: 1, rev: 0, bass: 1, riff: 0, acid: 0, poly: 1, bell: 0, pad: 0, riser: 0, sweep: 0, wind: 0 } },
  { at: 64, len: 16, name: 'MAIN 1B', values: { kick: 1, kick8: 0, hats: 1, ohat: 1, insect: 0.6, bubble: 1, tabla: 1, drum: 1, metal: 1, crash: 1, rev: 0, bass: 1, riff: 1, acid: 1, poly: 1, bell: 0, pad: 0, riser: 0, sweep: 0, wind: 0 } },
  { at: 80, len: 16, name: 'BREAK 1', values: { kick: 0, kick8: 0, hats: 0, ohat: 0, insect: 1, bubble: 0, tabla: 0.3, drum: 0, metal: 0, crash: 1, rev: 0, bass: 0, riff: 0, acid: 0, poly: 0.5, bell: 1, pad: 1, riser: 1, sweep: 1, wind: 1 } },
  { at: 96, len: 8, name: 'BUILD', values: { kick: 1, kick8: 1, hats: 0.6, ohat: 0.6, insect: 0, bubble: 0, tabla: 1, drum: 0.6, metal: 0, crash: 0, rev: 1, bass: 1, riff: 2, acid: 0.7, poly: 0.6, bell: 0, pad: 1, riser: 1, sweep: 1, wind: 0 } },
  { at: 104, len: 16, name: 'MAIN 2A', values: { kick: 1, kick8: 0, hats: 1, ohat: 1, insect: 0, bubble: 1, tabla: 1, drum: 1, metal: 1, crash: 1, rev: 0, bass: 1, riff: 2, acid: 1, poly: 0.6, bell: 0, pad: 0, riser: 0, sweep: 0, wind: 0 } },
  { at: 120, len: 16, name: 'MAIN 2B', values: { kick: 1, kick8: 0, hats: 1, ohat: 1, insect: 1, bubble: 0.6, tabla: 1, drum: 1, metal: 1, crash: 1, rev: 0, bass: 1, riff: 1, acid: 1, poly: 1, bell: 0, pad: 0, riser: 0, sweep: 0, wind: 0 } },
  { at: 136, len: 16, name: 'TRIBAL', values: { kick: 1, kick8: 0, hats: 0.5, ohat: 0, insect: 1, bubble: 1, tabla: 1, drum: 1, metal: 1, crash: 1, rev: 0, bass: 1, riff: 3, acid: 0, poly: 0, bell: 0, pad: 0, riser: 0, sweep: 0, wind: 0.5 } },
  { at: 152, len: 16, name: 'BREAK 2', values: { kick: 0, kick8: 0, hats: 0, ohat: 0, insect: 1, bubble: 0, tabla: 0.3, drum: 0, metal: 0, crash: 1, rev: 0, bass: 0, riff: 0, acid: 0, poly: 0.7, bell: 1, pad: 1, riser: 1, sweep: 1, wind: 1 } },
  { at: 168, len: 8, name: 'BUILD 2', values: { kick: 1, kick8: 1, hats: 0.6, ohat: 0.6, insect: 0, bubble: 1, tabla: 1, drum: 0.6, metal: 0, crash: 0, rev: 1, bass: 1, riff: 1, acid: 0.7, poly: 0.6, bell: 0, pad: 1, riser: 1, sweep: 1, wind: 0 } },
  { at: 176, len: 16, name: 'MAIN 3A', values: { kick: 1, kick8: 0, hats: 1, ohat: 1, insect: 0, bubble: 1, tabla: 1, drum: 1, metal: 1, crash: 1, rev: 0, bass: 1, riff: 1, acid: 1, poly: 1, bell: 0.4, pad: 0, riser: 0, sweep: 0, wind: 0 } },
  { at: 192, len: 16, name: 'MAIN 3B', values: { kick: 1, kick8: 0, hats: 1, ohat: 1, insect: 1, bubble: 1, tabla: 1, drum: 1, metal: 1, crash: 1, rev: 0, bass: 1, riff: 2, acid: 1, poly: 1, bell: 0, pad: 0, riser: 0, sweep: 0, wind: 0 } },
  { at: 208, len: 16, name: 'OUTRO', values: { kick: 1, kick8: 0, hats: 0.5, ohat: 0, insect: 1, bubble: 0, tabla: 0.7, drum: 0, metal: 0, crash: 0, rev: 0, bass: 1, riff: 3, acid: 0, poly: 0, bell: 0, pad: 1, riser: 0, sweep: 0, wind: 1 } },
]
const TL_TOTAL = Math.max(...TIMELINE.map((s) => s.at + s.len))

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

const songGate = song.fmap((v) => (v > 0.5 ? 1 : 0))
const loopGate = song.fmap((v) => (v > 0.5 ? 0 : 1))
const tlOr = (key, loopLevel = pure(1)) =>
  tlCurve(key).mul(songGate).add(loopLevel.mul(loopGate))
const isRiff = (n) => tlCurve('riff').mul(songGate).add(riff.mul(loopGate)).fmap((v) => (Math.round(v) === n ? 1 : 0))

// ---------- CUTOFF / FM AUTOMATION ----------
// multipliers on the slider value (= the PEAK), exponential ramps.
// Every section starts low (~80 Hz) and opens; the last bar closes it again.
const AUTOMATION = [
  { path: 'low.bass.cut', points: [[0, 0.045], [15, 0.045], [16, 0.045], [31, 0.045], [32, 0.045], [40, 0.15], [47, 0.4], [48, 0.2], [56, 0.5], [63, 0.8], [64, 0.3], [72, 0.7], [79, 1], [80, 0.1], [95, 0.1], [96, 0.08], [103, 0.9], [104, 0.4], [112, 0.8], [119, 0.6], [120, 0.5], [128, 1], [135, 0.8], [136, 0.25], [144, 0.5], [151, 0.35], [152, 0.1], [167, 0.1], [168, 0.1], [175, 1], [176, 0.5], [184, 1], [191, 0.7], [192, 0.6], [200, 1], [207, 1], [208, 0.6], [223, 0.045], [224, 0.045]] },
  { path: 'low.bass.fm', points: [[0, 0.1], [15, 0.1], [16, 0.1], [31, 0.1], [32, 0.1], [47, 0.5], [48, 0.2], [56, 0.7], [63, 0.4], [64, 0.3], [72, 1], [79, 0.6], [80, 0.1], [95, 0.1], [96, 0.2], [103, 1], [104, 0.4], [112, 1], [119, 0.5], [120, 0.5], [135, 1], [136, 0.2], [151, 0.6], [152, 0.1], [167, 0.1], [168, 0.2], [175, 1], [176, 0.5], [184, 1], [191, 0.5], [192, 0.6], [207, 1], [208, 0.4], [223, 0.1], [224, 0.1]] },
  { path: 'lead.acid.cut', points: [[0, 0.03], [15, 0.03], [16, 0.03], [31, 0.03], [32, 0.03], [47, 0.03], [48, 0.03], [63, 0.03], [64, 0.05], [72, 0.3], [79, 0.8], [80, 0.05], [95, 0.05], [96, 0.1], [103, 1], [104, 0.2], [112, 0.7], [119, 0.4], [120, 0.3], [128, 1], [135, 0.6], [136, 0.05], [151, 0.05], [152, 0.05], [167, 0.05], [168, 0.1], [175, 1], [176, 0.4], [184, 1], [191, 0.5], [192, 0.5], [200, 1], [207, 1], [208, 0.03], [223, 0.03], [224, 0.03]] },
  { path: 'lead.poly.cut', points: [[0, 0.03], [15, 0.03], [16, 0.03], [31, 0.03], [32, 0.04], [40, 0.2], [47, 0.5], [48, 0.15], [56, 0.5], [63, 0.8], [64, 0.3], [72, 0.7], [79, 0.5], [80, 0.05], [88, 0.3], [95, 0.7], [96, 0.4], [103, 1], [104, 0.3], [112, 0.8], [119, 0.5], [120, 0.4], [128, 1], [135, 0.7], [136, 0.05], [151, 0.05], [152, 0.05], [160, 0.4], [167, 1], [168, 0.4], [175, 1], [176, 0.5], [184, 1], [191, 0.6], [192, 0.6], [207, 1], [208, 0.03], [223, 0.03], [224, 0.03]] },
  { path: 'lead.pad.cut', points: [[0, 0.04], [15, 0.5], [16, 0.5], [31, 0.15], [32, 0.1], [47, 0.1], [48, 0.1], [63, 0.1], [64, 0.1], [79, 0.1], [80, 0.05], [95, 0.8], [96, 0.8], [103, 1], [104, 0.1], [119, 0.1], [120, 0.1], [135, 0.1], [136, 0.1], [151, 0.1], [152, 0.05], [167, 1], [168, 0.8], [175, 1], [176, 0.1], [191, 0.1], [192, 0.1], [207, 0.1], [208, 0.3], [223, 0.04], [224, 0.04]] },
]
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

const onDrums = muteDrums.fmap((v) => 1 - v)
const onLow = muteLow.fmap((v) => 1 - v)
const onLead = muteLead.fmap((v) => 1 - v)

// ================= KICK =================
// sine kick: pitch falls `punch` semitones to `tune` (MIDI) in 40 ms
// (negative penv + pattack), + a short high-passed 909 click.
const kickVoice = (pat, k, loopLevel) => pat
  .note(drums.kick.tune)
  .penv(drums.kick.punch.mul(-1))
  .pattack(0.04)
  .decay(drums.kick.decay)
  .sustain(0)
  .gain(drums.kick.vol.mul(onDrums).mul(tlOr(k, loopLevel)))

$: kickVoice(s('sine*4'), 'kick', pure(1))

// builds: extra offbeat kicks (8ths) in the last two bars of 8
$: kickVoice(s('<~ ~ ~ ~ ~ ~ [~ sine]*4 [~ sine]*4>'), 'kick8', pure(0))

$: s('bd*4')
  .bank('RolandTR909')
  .hpf(2500)
  .clip(0.15)
  .gain(drums.kick.click.mul(onDrums).mul(tlOr('kick', pure(1))))

// ================= PERCUSSION =================
// hats: 16ths, accents on a 7-step cycle that drifts against the bar
$: s('hh*16')
  .bank('RolandTR909')
  .hpf(6000)
  .gain(drums.hats.vol.mul("{.3 .7 .5 .9 .4 .6 .35}%16").mul(onDrums).mul(tlOr('hats')))

$: s('[~ oh]*4')
  .bank('RolandTR909')
  .hpf(5000)
  .clip(1)
  .release(0.02)
  .gain(drums.ohat.vol.mul(onDrums).mul(tlOr('ohat')))

// insect chirps as ghost hats (random, sparse)
$: s('insect*16')
  .n(irand(3))
  .degradeBy(0.65)
  .hpf(3000)
  .clip(1)
  .gain(drums.insect.vol.mul(onDrums).mul(tlOr('insect', pure(0.5))))

// bubble pops, random pitch, sparse
$: s('bubble*16')
  .n(irand(8))
  .degradeBy(0.72)
  .speed("<1 1.25 0.8 1.5>")
  .hpf(200)
  .gain(drums.bubble.vol.mul(onDrums).mul(tlOr('bubble', pure(0))))

// tabla ticks: 5-step cycle against 16 steps (phasing, never the same bar twice)
$: n("{9 11 18 3 ~}%16")
  .s('tabla')
  .clip(1.5)
  .release(0.02)
  .gain(drums.tabla.vol.mul(onDrums).mul(tlOr('tabla')))

// low tabla hits (resonant), syncopated
$: n("[~ ~ 24 ~ ~ 21 ~ ~ ~ ~ 24 ~ ~ ~ 19 ~]")
  .s('tabla')
  .clip(3)
  .release(0.05)
  .gain(drums.drum.vol.mul(onDrums).mul(tlOr('drum')))

// metal ticks: another 5-step cycle
$: n("{0 ~ 4 ~ 8}%16")
  .s('metal')
  .clip(0.8)
  .hpf(2500)
  .gain(drums.metal.vol.mul(onDrums).mul(tlOr('metal', pure(0))))

$: s('cr')
  .bank('RolandTR909')
  .slow(8)
  .gain(drums.crash.vol.mul(onDrums).mul(tlOr('crash', pure(0))))

$: s('cr')
  .bank('RolandTR909')
  .speed(-1)
  .slow(8)
  .late(7)
  .gain(drums.crash.vol.mul(0.9).mul(onDrums).mul(tlOr('rev', pure(0))))

// ================= BASS: four different patterns =================
// 0 roll    : 16ths, rest on every kick
// 1 triplet : rest, then a triplet in the second 8th of each beat
// 2 sync    : off-grid syncopation, always rests on the kick
// 3 deep    : single offbeat notes
const bassRoll = note('<[~ g1 g1 g1 ~ g1 g1 g1 ~ g1 g1 g1 ~ g1 g1 g1] [~ g1 g1 ab1 ~ g1 g1 g1 ~ g1 g1 ab1 ~ g1 g1 g1] [~ g1 g1 g1 ~ g1 g1 g1 ~ g1 g1 g1 ~ g1 g1 g1] [~ g1 g1 bb1 ~ g1 g1 db2 ~ g1 g1 g2 ~ g2 g1 ab1]>')
const bassTrip = note('<[[~ [g1 g1 g1]]*4] [[~ [g1 g1 g1]]*2 [~ [g1 g1 g2]]*2] [[~ [g1 g1 g1]]*4] [[~ [g1 g1 ab1]]*2 [~ [g1 bb1 g1]]*2]>')
const bassSync = note('<[~ g1 ~ g1 ~ g1 g1 ~ ~ g1 ~ g1 ~ g1 g1 g1] [~ g1 g1 ~ ~ g1 ~ g1 ~ g1 g1 ~ ~ ab1 ~ g1] [~ g1 ~ g1 ~ g1 g1 ~ ~ g1 ~ g1 ~ g1 g1 g1] [~ g1 ~ bb1 ~ g1 g1 ~ ~ db2 ~ g1 ~ g1 ab1 g1]>')
const bassDeep = note('<[[~ g1]*4] [[~ g1]*4] [[~ g1]*2 [~ ab1]*2] [[~ g1]*3 [~ bb1]]>')

const bassVoice = (pat, k) => pat
  .s('sawtooth')
  .clip(0.9)
  .hpf(35)
  .lpf(low.bass.cut.mul(autoCurve('low.bass.cut')))
  .lpq(low.bass.res)
  .lpenv(3)
  .lpd(0.09)
  .fm(low.bass.fm.mul(autoCurve('low.bass.fm')))
  .fmh(1)
  .distort(low.bass.drive)
  .gain(low.bass.vol.mul(0.5).mul(onLow).mul(isRiff(k)).mul(tlOr('bass')))

$: bassVoice(bassRoll, 0)
$: bassVoice(bassTrip, 1)
$: bassVoice(bassSync, 2)
$: bassVoice(bassDeep, 3)

// ================= LEAD =================
// squelchy acid in G phrygian, 4-bar phrase
$: note('<[g1 g1 g2 g1 ~ g1 g2 ab1 g1 g1 g2 g1 bb1 g1 g2 d2] [g1 g2 g1 g1 ab1 g2 ab1 f2 g1 g2 g1 g1 d2 bb1 ab1 g2] [g1 g1 g2 g1 ~ g1 g2 ab1 g1 g1 g2 g1 bb1 g1 g2 d2] [g1 g1 g2 g1 ab1 g1 g2 f2 g1 d2 d2 bb1 ab1 g1 f1 g1]>')
  .s('sawtooth')
  .clip(0.7)
  .lpf(lead.acid.cut.mul(autoCurve('lead.acid.cut')))
  .lpq(lead.acid.res)
  .lpenv(4)
  .lpd(0.15)
  .distort(0.4)
  .gain(lead.acid.vol.mul(0.5).mul(onLead).mul(tlOr('acid', pure(0))))

// poly pluck: a 7-note motif cycling over 16 steps; it takes 7 bars to realign.
// FM pluck (index decays), dotted-8th echo.
$: note("{g3 ab3 d4 db4 g4 f4 bb3}%16")
  .s('sine')
  .fm(4)
  .fmh(3)
  .fmdecay(0.12)
  .fmsustain(0)
  .decay(0.16)
  .sustain(0)
  .lpf(lead.poly.cut.mul(autoCurve('lead.poly.cut')))
  .delay(0.35)
  .delaytime((60 / BPM) * 0.75)
  .delayfeedback(0.45)
  .room(0.3)
  .gain(lead.poly.vol.mul(0.5).mul(onLead).mul(tlOr('poly', pure(0.7))))

// FM bell, sparse, inharmonic (ratio 3.5), long tail
$: note('<[g4 ~ ~ ~ ab4 ~ ~ ~] [~ ~ d5 ~ ~ ~ db5 ~] [bb4 ~ ~ g4 ~ ~ ~ ~] [~ ~ ~ ~ f4 ~ ~ ~]>')
  .s('sine')
  .fm(2)
  .fmh(3.5)
  .decay(0.9)
  .sustain(0)
  .room(0.6)
  .delay(0.4)
  .delaytime((60 / BPM) * 0.75)
  .delayfeedback(0.5)
  .gain(lead.bell.vol.mul(onLead).mul(tlOr('bell', pure(0))))

// dark pad: one chord per 2 bars, clustered (b2 against the root)
$: note('<[g2,d3,ab3] [ab2,eb3,bb3] [g2,d3,bb3] [f2,c3,eb3]>')
  .slow(2)
  .s('supersaw')
  .detune(0.5)
  .attack(0.5)
  .release(1)
  .clip(1)
  .lpf(lead.pad.cut.mul(autoCurve('lead.pad.cut')))
  .room(0.5)
  .gain(lead.pad.vol.mul(0.35).mul(onLead).mul(tlOr('pad', pure(0))))

// wind gusts (one every 2 bars, random sample)
$: s('wind')
  .n(irand(10))
  .slow(2)
  .hpf(150)
  .room(0.6)
  .gain(lead.wind.vol.mul(onLead).mul(tlOr('wind', pure(0))))

// noise sweep + riser
$: s('white')
  .bpf(sine.range(300, 5000).slow(4))
  .bpq(5)
  .gain(lead.sweep.vol.mul(0.4).mul(onLead).mul(tlOr('sweep', pure(0))))

$: s('white')
  .attack(0.01)
  .hpf(saw.range(400, 10000).slow(8))
  .gain(lead.riser.vol.mul(saw.range(0, 1).slow(8)).mul(0.5).mul(onLead).mul(tlOr('riser', pure(0))))
