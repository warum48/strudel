// ============================================================
//  SMOKED GLASS · jazzy IDM · 112 BPM · twelve-tone harmony
//  144 bars (~5:08). No pads, no dominant chords, no sub-bass growl.
//  HARMONY: one 12-tone row (and its inversion / retrograde / retrograde-inversion).
//  The first six row notes are the chord roots, a 6-bar cycle against 8-bar phrases;
//  every chord is a stack of perfect fourths (quartal: ambiguous, never a dominant).
//  The bass walks / breaks / pedals on those roots with chromatic approach notes.
//  Melodies are the whole row, voice-led to the nearest octave, with rests, on a
//  22-step cycle read at 12 steps per bar (it drifts against the bar).
//  DARKNESS comes from SHORT notes: staccato French-horn samples (every pitch is
//  measured and re-tuned with speed), pizzicato bass, tines, vibes, brush kit, and
//  lots of silence. Drums: real brush kit (dirt-samples 'gretsch') on a swing
//  triplet grid, broken every bar (8 different kick / snare / ghost / ride bars).
//  Form: head / solos / trading fours / interlude / reharmonised head / double-time.
// ============================================================
const BPM = 112
setcps(BPM / 60 / 4)

const verb = slider(0.2, 0, 1, 0.01)

// @switches song=loop,song variant=P,I,R,RI bstyle=walk,broken,pedal,sparse
const song = slider(1, 0, 1, 1)
const variant = slider(0, 0, 3, 1)
const bstyle = slider(0, 0, 3, 1)

// @mutes muteDrums,muteLow,muteLead
const muteDrums = slider(0, 0, 1, 1)
const muteLow = slider(0, 0, 1, 1)
const muteLead = slider(0, 0, 1, 1)

// @scenes {"dry":{"lead.rhodes.fm":1.5,"lead.vibes.fm":2,"drums.tick.vol":0.1},"warm":{"lead.rhodes.fm":4,"lead.vibes.vol":0.5,"lead.horn.vol":0.7},"insane":{"lead.rhodes.fm":8,"lead.vibes.fm":8,"drums.tick.vol":0.4,"lead.solo.vol":0.5}}

const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick (feathered)',
      mute: 'muteDrums',
      vol: slider(0.6, 0, 1, 0.01),
    },
    snare: {
      name: 'Snare Accents',
      mute: 'muteDrums',
      vol: slider(0.5, 0, 1, 0.01),
    },
    ghost: {
      name: 'Ghost Notes',
      mute: 'muteDrums',
      vol: slider(0.3, 0, 1, 0.01),
    },
    hat: {
      name: 'Foot Hat',
      mute: 'muteDrums',
      vol: slider(0.3, 0, 1, 0.01),
    },
    ride: {
      name: 'Ride (swing)',
      mute: 'muteDrums',
      vol: slider(0.35, 0, 1, 0.01),
      hpf: slider(1200, 200, 6000, 50),
    },
    brush: {
      name: 'Brush Swish',
      mute: 'muteDrums',
      vol: slider(0.3, 0, 1, 0.01),
    },
    tom: {
      name: 'Tom Fills',
      mute: 'muteDrums',
      vol: slider(0.45, 0, 1, 0.01),
    },
    tick: {
      name: 'Micro Ticks',
      mute: 'muteDrums',
      vol: slider(0.18, 0, 1, 0.01),
    },
    swell: {
      name: 'Cymbal Rub',
      mute: 'muteDrums',
      vol: slider(0.3, 0, 1, 0.01),
    },
    kick16: {
      name: 'Kick (double-time)',
      mute: 'muteDrums',
      vol: slider(0.6, 0, 1, 0.01),
    },
    snare16: {
      name: 'Snare (double-time)',
      mute: 'muteDrums',
      vol: slider(0.5, 0, 1, 0.01),
    },
    hat16: {
      name: 'Hats (double-time)',
      mute: 'muteDrums',
      vol: slider(0.3, 0, 1, 0.01),
    },
  },
  low: {
    name: 'Low',
    bass: {
      name: 'Pizzicato Bass',
      mute: 'muteLow',
      vol: slider(0.8, 0, 1.5, 0.01),
      cut: slider(1100, 80, 4000, 10),
      fm: slider(0.6, 0, 4, 0.1),
    },
    sub: {
      name: 'Sub (sine)',
      mute: 'muteLow',
      vol: slider(0.35, 0, 1, 0.01),
    },
  },
  lead: {
    name: 'Lead',
    rhodes: {
      name: 'Tine Piano (quartal comp)',
      mute: 'muteLead',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(5000, 200, 12000, 100),
      fm: slider(3, 0, 10, 0.1),
    },
    horn: {
      name: 'Horn Stabs (staccato)',
      mute: 'muteLead',
      vol: slider(0.55, 0, 1, 0.01),
      cut: slider(5000, 200, 12000, 100),
    },
    vibes: {
      name: 'Vibes (row theme)',
      mute: 'muteLead',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(7000, 200, 12000, 100),
      fm: slider(4, 0, 10, 0.1),
    },
    hornm: {
      name: 'Horn Melody',
      mute: 'muteLead',
      vol: slider(0.55, 0, 1, 0.01),
      cut: slider(6000, 200, 12000, 100),
    },
    solo: {
      name: 'Improv (random walk)',
      mute: 'muteLead',
      vol: slider(0.35, 0, 1, 0.01),
      cut: slider(6000, 200, 12000, 100),
    },
    pluck: {
      name: 'High Pluck',
      mute: 'muteLead',
      vol: slider(0.3, 0, 1, 0.01),
      cut: slider(7000, 200, 12000, 100),
    },
    tex: {
      name: 'Crackle',
      mute: 'muteLead',
      vol: slider(0.2, 0, 1, 0.01),
    },
  },
}
const { drums, low, lead } = instruments

const TIMELINE = [
  { at: 0, len: 8, name: 'PRELUDE', values: { kick: 0, snare: 0, ghost: 0, hat: 0, ride: 0, brush: 0.6, tom: 0, tick: 0.4, swell: 1, k16: 0, s16: 0, h16: 0, bass: 0.5, bs: 3, sub: 0, rhodes: 0, horn: 0, vibes: 0.5, hornm: 0, solo: 0, pluck: 0, stut: 0, tex: 1, var: 0 } },
  { at: 8, len: 16, name: 'HEAD A', values: { kick: 1, snare: 0.6, ghost: 0.6, hat: 1, ride: 1, brush: 0.4, tom: 1, tick: 0.3, swell: 1, k16: 0, s16: 0, h16: 0, bass: 1, bs: 0, sub: 1, rhodes: 1, horn: 0, vibes: 1, hornm: 0, solo: 0, pluck: 0, stut: 0, tex: 0.4, var: 0 } },
  { at: 24, len: 16, name: 'HEAD B', values: { kick: 1, snare: 1, ghost: 1, hat: 1, ride: 1, brush: 0, tom: 1, tick: 0.5, swell: 1, k16: 0, s16: 0, h16: 0, bass: 1, bs: 1, sub: 1, rhodes: 0.5, horn: 1, vibes: 0.5, hornm: 1, solo: 0, pluck: 0, stut: 0, tex: 0, var: 1 } },
  { at: 40, len: 16, name: 'SOLO 1', values: { kick: 1, snare: 1, ghost: 1, hat: 1, ride: 1, brush: 0, tom: 1, tick: 0.6, swell: 1, k16: 0, s16: 0, h16: 0, bass: 1, bs: 2, sub: 1, rhodes: 0.6, horn: 0, vibes: 0, hornm: 0, solo: 1, pluck: 0.5, stut: 0.5, tex: 0, var: 2 } },
  { at: 56, len: 4, name: 'TRADE 1', values: { kick: 1, snare: 1, ghost: 1, hat: 1, ride: 1, brush: 0, tom: 0, tick: 0.3, swell: 0, k16: 0, s16: 0, h16: 0, bass: 0.7, bs: 0, sub: 1, rhodes: 0.5, horn: 0, vibes: 1, hornm: 0, solo: 0, pluck: 0, stut: 0, tex: 0, var: 0 } },
  { at: 60, len: 4, name: 'TRADE 2', values: { kick: 1, snare: 1, ghost: 1, hat: 1, ride: 1, brush: 0, tom: 1, tick: 0.3, swell: 0, k16: 0, s16: 0, h16: 0, bass: 0.7, bs: 1, sub: 1, rhodes: 0.4, horn: 0, vibes: 0, hornm: 0, solo: 1, pluck: 0, stut: 0, tex: 0, var: 1 } },
  { at: 64, len: 4, name: 'TRADE 3', values: { kick: 1, snare: 1, ghost: 1, hat: 1, ride: 1, brush: 0, tom: 0, tick: 0.3, swell: 0, k16: 0, s16: 0, h16: 0, bass: 0.7, bs: 0, sub: 1, rhodes: 0, horn: 0, vibes: 0, hornm: 1, solo: 0, pluck: 1, stut: 0, tex: 0, var: 1 } },
  { at: 68, len: 4, name: 'TRADE 4', values: { kick: 1, snare: 0.6, ghost: 0.6, hat: 1, ride: 1, brush: 0, tom: 1, tick: 0, swell: 1, k16: 0, s16: 0, h16: 0, bass: 1.4, bs: 1, sub: 1, rhodes: 0.3, horn: 0, vibes: 0, hornm: 0, solo: 0, pluck: 0, stut: 0, tex: 0, var: 1 } },
  { at: 72, len: 8, name: 'INTERLUDE', values: { kick: 0, snare: 0, ghost: 0, hat: 0.6, ride: 0, brush: 1, tom: 0, tick: 0.5, swell: 1, k16: 0, s16: 0, h16: 0, bass: 0.6, bs: 3, sub: 0, rhodes: 0, horn: 0.6, vibes: 0.6, hornm: 0, solo: 0, pluck: 0, stut: 0, tex: 1, var: 3 } },
  { at: 80, len: 16, name: 'HEAD A2', values: { kick: 1, snare: 1, ghost: 1, hat: 1, ride: 1, brush: 0, tom: 1, tick: 0.3, swell: 1, k16: 0, s16: 0, h16: 0, bass: 1, bs: 0, sub: 1, rhodes: 1, horn: 0, vibes: 1, hornm: 0.6, solo: 0, pluck: 0.5, stut: 0.3, tex: 0, var: 2 } },
  { at: 96, len: 16, name: 'SOLO 2', values: { kick: 0, snare: 0, ghost: 0.4, hat: 0, ride: 0, brush: 0, tom: 0, tick: 1, swell: 0, k16: 1, s16: 1, h16: 1, bass: 1, bs: 1, sub: 1, rhodes: 0.8, horn: 0, vibes: 0.5, hornm: 0, solo: 1, pluck: 0, stut: 1, tex: 0, var: 3 } },
  { at: 112, len: 16, name: 'HEAD C', values: { kick: 1, snare: 1, ghost: 1, hat: 1, ride: 1, brush: 0, tom: 1, tick: 0.5, swell: 1, k16: 0, s16: 0, h16: 0, bass: 1, bs: 1, sub: 1, rhodes: 1, horn: 1, vibes: 1, hornm: 1, solo: 0.4, pluck: 1, stut: 0.6, tex: 0, var: 1 } },
  { at: 128, len: 16, name: 'OUTRO', values: { kick: 0, snare: 0, ghost: 0, hat: 0.5, ride: 0, brush: 1, tom: 0, tick: 0.3, swell: 1, k16: 0, s16: 0, h16: 0, bass: 0.7, bs: 3, sub: 0, rhodes: 0, horn: 0, vibes: 0.6, hornm: 0, solo: 0, pluck: 0, stut: 0, tex: 1, var: 0 } },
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
// events outside a layer's sections are removed, not just muted
const on = (key, loopLevel = pure(1)) => tlOr(key, loopLevel).fmap((v) => (v > 0.001 ? 1 : 0))
// which transformation of the row is active (0 P, 1 I, 2 R, 3 RI) and which bass style
const vIdx = tlCurve('var').mul(songGate).add(variant.mul(loopGate)).fmap((v) => Math.round(v))
const isBs = (n) => tlCurve('bs').mul(songGate).add(bstyle.mul(loopGate)).fmap((v) => (Math.round(v) === n ? 1 : 0))

// ---------- KNOB AUTOMATION ----------
// multipliers on the slider value (= the PEAK), exponential ramps; every knob on its own period.
const AUTOMATION = [
  { path: 'lead.rhodes.cut', points: [[0, 0.15], [7, 0.15], [8, 0.15], [12, 0.7], [16, 0.15], [20, 0.7], [23, 0.22], [24, 0.2], [30, 0.8], [36, 0.2], [39, 0.4], [40, 0.2], [43, 0.9], [46, 0.2], [49, 0.9], [52, 0.2], [55, 0.9], [56, 0.3], [59, 0.9], [60, 0.4], [63, 1], [64, 0.3], [67, 0.8], [68, 0.2], [71, 0.6], [72, 0.12], [79, 0.4], [80, 0.2], [85, 0.8], [90, 0.2], [95, 0.8], [96, 0.25], [100, 1], [104, 0.25], [108, 1], [111, 0.354], [112, 0.3], [118, 1], [124, 0.3], [127, 0.548], [128, 0.6], [143, 0.12], [144, 0.12]] },
  { path: 'lead.rhodes.fm', points: [[0, 0.3], [7, 0.3], [8, 0.3], [15, 0.8], [22, 0.3], [23, 0.345], [24, 0.3], [29, 1], [34, 0.3], [39, 1], [40, 0.4], [44, 1], [48, 0.4], [52, 1], [55, 0.503], [56, 0.6], [59, 0.6], [60, 0.8], [63, 0.8], [64, 0.5], [67, 0.5], [68, 0.5], [71, 0.5], [72, 0.3], [79, 0.3], [80, 0.3], [86, 0.9], [92, 0.3], [95, 0.52], [96, 0.4], [99, 1], [102, 0.4], [105, 1], [108, 0.4], [111, 1], [112, 0.4], [120, 1], [127, 0.449], [128, 0.5], [143, 0.2], [144, 0.2]] },
  { path: 'lead.vibes.cut', points: [[0, 0.12], [7, 0.5], [8, 0.2], [16, 0.8], [23, 0.238], [24, 0.2], [28, 0.6], [32, 0.2], [36, 0.6], [39, 0.263], [40, 0.2], [55, 0.2], [56, 0.4], [59, 1], [60, 0.3], [63, 0.3], [64, 0.3], [67, 0.3], [68, 0.2], [71, 0.2], [72, 0.2], [79, 0.8], [80, 0.2], [86, 0.9], [92, 0.2], [95, 0.424], [96, 0.3], [111, 0.3], [112, 0.3], [117, 1], [122, 0.3], [127, 1], [128, 0.8], [143, 0.12], [144, 0.12]] },
  { path: 'lead.vibes.fm', points: [[0, 0.2], [7, 0.6], [8, 0.3], [14, 0.9], [20, 0.3], [23, 0.52], [24, 0.3], [32, 0.7], [39, 0.334], [40, 0.4], [55, 0.4], [56, 0.4], [59, 1], [60, 0.4], [63, 0.4], [64, 0.4], [67, 0.4], [68, 0.4], [71, 0.4], [72, 0.3], [79, 0.9], [80, 0.3], [87, 1], [94, 0.3], [95, 0.356], [96, 0.4], [111, 0.4], [112, 0.4], [116, 1], [120, 0.4], [124, 1], [127, 0.503], [128, 0.7], [143, 0.2], [144, 0.2]] },
  { path: 'low.bass.cut', points: [[0, 0.12], [7, 0.3], [8, 0.15], [14, 0.6], [20, 0.15], [23, 0.3], [24, 0.2], [28, 0.8], [32, 0.2], [36, 0.8], [39, 0.283], [40, 0.2], [45, 0.7], [50, 0.2], [55, 0.7], [56, 0.5], [59, 0.5], [60, 0.5], [63, 0.5], [64, 0.5], [67, 0.5], [68, 0.3], [70, 1], [71, 0.548], [72, 0.15], [79, 0.15], [80, 0.2], [87, 0.7], [94, 0.2], [95, 0.239], [96, 0.2], [99, 0.9], [102, 0.2], [105, 0.9], [108, 0.2], [111, 0.9], [112, 0.3], [117, 1], [122, 0.3], [127, 1], [128, 0.5], [143, 0.12], [144, 0.12]] },
  { path: 'lead.horn.cut', points: [[0, 0.25], [7, 0.25], [8, 0.25], [23, 0.25], [24, 0.2], [30, 1], [36, 0.2], [39, 0.447], [40, 0.25], [55, 0.25], [56, 0.25], [59, 0.25], [60, 0.25], [63, 0.25], [64, 0.3], [67, 1], [68, 0.25], [71, 0.25], [72, 0.15], [79, 0.6], [80, 0.2], [88, 0.7], [95, 0.234], [96, 0.25], [111, 0.25], [112, 0.3], [116, 1], [120, 0.3], [124, 1], [127, 0.405], [128, 0.25], [143, 0.25], [144, 0.25]] },
  { path: 'lead.pluck.cut', points: [[0, 0.3], [7, 0.3], [8, 0.3], [23, 0.3], [24, 0.3], [39, 0.3], [40, 0.3], [45, 1], [50, 0.3], [55, 1], [56, 0.3], [59, 0.3], [60, 0.3], [63, 0.3], [64, 0.3], [66, 1], [67, 0.548], [68, 0.3], [71, 0.3], [72, 0.3], [79, 0.3], [80, 0.3], [86, 0.9], [92, 0.3], [95, 0.52], [96, 0.3], [111, 0.3], [112, 0.4], [115, 1], [118, 0.4], [121, 1], [124, 0.4], [127, 1], [128, 0.3], [143, 0.3], [144, 0.3]] },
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

const tickN = irand(6).fmap((i) => [1, 2, 4, 5, 6, 7][i])
const stutter = tlOr('stut', pure(0)).mul("<0 0 0 0 0 0 1 2>").add(1).fmap(Math.round)

// ================= DRUMS: brush kit, swing triplet grid (12 steps per bar) =================
// 8 different bars of each part, so no two bars of the groove are alike
$: s("<[gretsch:13 ~ ~ ~ ~ ~ ~ gretsch:13 ~ ~ ~ ~] [gretsch:13 ~ ~ ~ ~ gretsch:13 ~ ~ ~ ~ gretsch:13 ~] [gretsch:13 ~ ~ gretsch:13 ~ ~ ~ ~ ~ gretsch:13 ~ ~] [~ ~ ~ gretsch:13 ~ ~ gretsch:13 ~ ~ ~ ~ gretsch:13] [gretsch:13 ~ ~ ~ ~ ~ ~ ~ gretsch:13 ~ ~ ~] [gretsch:13 ~ ~ ~ gretsch:13 ~ ~ gretsch:13 ~ ~ gretsch:13 ~] [gretsch:13 ~ ~ ~ ~ ~ gretsch:13 ~ ~ gretsch:13 ~ ~] [~ ~ gretsch:13 ~ ~ gretsch:13 ~ ~ ~ gretsch:13 ~ ~]>")
  .mask(on('kick'))
  .gain(drums.kick.vol.mul(onDrums).mul(tlOr('kick')))

$: s("<[~ ~ ~ ~ ~ ~ gretsch:22 ~ ~ ~ ~ ~] [~ ~ ~ gretsch:22 ~ ~ ~ ~ ~ gretsch:22 ~ ~] [~ ~ ~ ~ ~ ~ gretsch:22 ~ ~ ~ gretsch:22 ~] [~ ~ ~ ~ gretsch:22 ~ ~ ~ ~ gretsch:22 ~ ~] [~ ~ ~ ~ ~ ~ gretsch:22 ~ ~ ~ ~ ~] [~ ~ ~ gretsch:22 ~ ~ ~ gretsch:22 ~ ~ ~ gretsch:22] [~ ~ ~ ~ ~ ~ ~ ~ ~ gretsch:22 ~ ~] [~ ~ ~ ~ ~ gretsch:22 ~ ~ gretsch:22 ~ ~ ~]>")
  .mask(on('snare'))
  .gain(drums.snare.vol.mul(onDrums).mul(tlOr('snare')))

$: s("<[~ ~ gretsch:21 ~ ~ gretsch:21 ~ ~ gretsch:21 ~ ~ gretsch:21] [~ gretsch:21 ~ ~ gretsch:21 ~ ~ gretsch:21 ~ ~ ~ ~] [~ ~ gretsch:21 ~ ~ ~ ~ ~ gretsch:21 ~ gretsch:21 ~] [~ gretsch:21 ~ ~ ~ gretsch:21 ~ gretsch:21 ~ ~ ~ gretsch:21] [~ ~ gretsch:21 ~ gretsch:21 ~ ~ ~ ~ gretsch:21 ~ ~] [gretsch:21 ~ ~ ~ ~ gretsch:21 ~ gretsch:21 ~ ~ ~ ~] [~ gretsch:21 ~ gretsch:21 ~ ~ ~ ~ gretsch:21 ~ gretsch:21 ~] [~ ~ ~ ~ gretsch:21 ~ ~ gretsch:21 ~ ~ ~ gretsch:21]>")
  .mask(on('ghost'))
  .gain(drums.ghost.vol.mul("{.8 .5 1 .6}%12").mul(onDrums).mul(tlOr('ghost')))

// ride: spang-a-lang, a different arrangement each bar
$: s("<[gretsch:19 ~ ~ gretsch:19 ~ gretsch:19 gretsch:19 ~ ~ gretsch:19 ~ gretsch:19] [gretsch:19 ~ ~ gretsch:19 ~ gretsch:19 gretsch:19 ~ gretsch:19 gretsch:19 ~ gretsch:19] [gretsch:19 ~ ~ gretsch:19 ~ ~ gretsch:19 ~ ~ gretsch:19 ~ gretsch:19] [gretsch:19 ~ gretsch:19 gretsch:19 ~ gretsch:19 gretsch:19 ~ ~ gretsch:19 ~ ~] [gretsch:19 ~ ~ gretsch:19 ~ gretsch:19 gretsch:19 ~ ~ gretsch:19 ~ ~] [gretsch:19 ~ ~ gretsch:19 ~ gretsch:19 ~ ~ ~ gretsch:19 ~ gretsch:19] [gretsch:19 ~ ~ gretsch:19 ~ gretsch:19 gretsch:19 ~ ~ gretsch:19 gretsch:19 gretsch:19] [gretsch:19 ~ ~ gretsch:19 ~ ~ gretsch:19 ~ gretsch:19 gretsch:19 ~ gretsch:19]>")
  .clip(2)
  .release(0.05)
  .hpf(drums.ride.hpf)
  .mask(on('ride'))
  .gain(drums.ride.vol.mul("{1 .6 .8 .5 .9}%12").mul(onDrums).mul(tlOr('ride')))

$: s("<[~ ~ ~ gretsch:10 ~ ~ ~ ~ ~ gretsch:10 ~ ~] [~ ~ ~ gretsch:10 ~ ~ ~ ~ ~ gretsch:10 ~ ~] [~ ~ ~ gretsch:10 ~ ~ ~ ~ ~ gretsch:10 ~ ~] [~ ~ ~ gretsch:10 ~ ~ ~ ~ ~ gretsch:10 ~ gretsch:10] [~ ~ ~ gretsch:10 ~ ~ ~ ~ ~ gretsch:10 ~ ~] [~ ~ ~ gretsch:10 ~ ~ gretsch:10 ~ ~ gretsch:10 ~ ~] [~ ~ ~ gretsch:10 ~ ~ ~ ~ ~ gretsch:10 ~ ~] [~ ~ ~ gretsch:10 ~ ~ ~ ~ gretsch:10 gretsch:10 ~ ~]>")
  .mask(on('hat'))
  .gain(drums.hat.vol.mul(onDrums).mul(tlOr('hat')))

$: s("<[gretsch:3 ~ ~ ~ ~ ~ gretsch:3 ~ ~ ~ ~ ~] [gretsch:3 ~ ~ gretsch:3 ~ ~ gretsch:3 ~ ~ gretsch:3 ~ ~] [gretsch:3 ~ ~ ~ ~ ~ gretsch:3 ~ ~ ~ ~ ~] [gretsch:3 ~ ~ gretsch:3 ~ ~ gretsch:3 ~ ~ ~ ~ ~] [gretsch:3 ~ ~ ~ ~ ~ gretsch:3 ~ ~ gretsch:3 ~ ~] [gretsch:3 ~ ~ ~ ~ ~ gretsch:3 ~ ~ ~ ~ ~] [~ ~ ~ gretsch:3 ~ ~ ~ ~ ~ gretsch:3 ~ ~] [gretsch:3 ~ ~ gretsch:3 ~ ~ gretsch:3 ~ ~ gretsch:3 ~ ~]>")
  .mask(on('brush', pure(0)))
  .gain(drums.brush.vol.mul(onDrums).mul(tlOr('brush', pure(0))))

// tom fill on the 4th bar of each phrase
$: s("<~ ~ ~ [~ ~ gretsch:15 ~ gretsch:12 ~ gretsch:0 ~ gretsch:1 ~ ~ ~]>")
  .clip(1.5)
  .mask(on('tom', pure(0)))
  .gain(drums.tom.vol.mul(onDrums).mul(tlOr('tom', pure(0))))

// cymbal rub swell at the end of an 8-bar block
$: s("<~ ~ ~ ~ ~ ~ ~ gretsch:8>")
  .mask(on('swell', pure(0)))
  .gain(drums.swell.vol.mul(onDrums).mul(tlOr('swell', pure(0))))

// micro ticks: sparse, random sample, random position
$: s("procshort*12")
  .n(tickN)
  .degradeBy("<0.8 0.75 0.85 0.7 0.82 0.78 0.88 0.72>")
  .hpf(3000)
  .pan(rand)
  .mask(on('tick', pure(0)))
  .gain(drums.tick.vol.mul(onDrums).mul(tlOr('tick', pure(0))))

// ---- double-time feel (SOLO 2): 16 steps per bar ----
$: s("<[gretsch:13 ~ ~ ~ ~ ~ gretsch:13 ~ ~ ~ gretsch:13 ~ ~ ~ ~ ~] [gretsch:13 ~ ~ gretsch:13 ~ ~ ~ ~ gretsch:13 ~ ~ ~ ~ gretsch:13 ~ ~] [gretsch:13 ~ ~ ~ ~ ~ gretsch:13 ~ ~ gretsch:13 ~ ~ ~ gretsch:13 ~ ~] [gretsch:13 ~ ~ ~ gretsch:13 ~ ~ ~ ~ ~ ~ ~ gretsch:13 ~ gretsch:13 ~] [gretsch:13 ~ gretsch:13 ~ ~ ~ ~ ~ gretsch:13 ~ ~ ~ gretsch:13 ~ ~ ~] [gretsch:13 ~ ~ ~ ~ ~ gretsch:13 ~ gretsch:13 ~ ~ ~ ~ ~ gretsch:13 ~] [gretsch:13 ~ ~ gretsch:13 ~ ~ gretsch:13 ~ ~ ~ ~ ~ gretsch:13 ~ ~ ~] [gretsch:13 ~ ~ ~ ~ ~ gretsch:13 ~ ~ ~ gretsch:13 ~ gretsch:13 ~ ~ ~]>")
  .mask(on('k16', pure(0)))
  .gain(drums.kick16.vol.mul(onDrums).mul(tlOr('k16', pure(0))))

$: s("<[~ ~ ~ ~ gretsch:22 ~ ~ ~ ~ ~ ~ ~ gretsch:22 ~ ~ gretsch:22] [~ ~ ~ ~ gretsch:22 ~ ~ ~ ~ ~ ~ gretsch:22 ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ gretsch:22 ~ ~ ~ ~ ~ gretsch:22 ~ ~ ~] [~ ~ ~ ~ gretsch:22 ~ ~ gretsch:22 ~ ~ ~ ~ ~ ~ gretsch:22 ~] [~ ~ ~ ~ gretsch:22 ~ ~ ~ ~ gretsch:22 ~ ~ ~ ~ ~ ~] [~ ~ gretsch:22 ~ ~ ~ ~ ~ gretsch:22 ~ ~ ~ ~ gretsch:22 ~ ~] [~ ~ ~ ~ gretsch:22 ~ ~ ~ ~ ~ ~ ~ gretsch:22 ~ gretsch:22 ~] [~ ~ ~ gretsch:22 ~ ~ ~ ~ gretsch:22 ~ ~ ~ ~ ~ gretsch:22 ~]>")
  .mask(on('s16', pure(0)))
  .gain(drums.snare16.vol.mul(onDrums).mul(tlOr('s16', pure(0))))

$: s("gretsch:4*16")
  .mask(on('h16', pure(0)))
  .gain(drums.hat16.vol.mul("{.5 .9 .6 1 .4}%16").mul(onDrums).mul(tlOr('h16', pure(0))))

$: s("crackle")
  .density(0.15)
  .hpf(1500)
  .mask(on('tex', pure(0)))
  .gain(lead.tex.vol.mul(onLead).mul(tlOr('tex', pure(0))))

// ================= BASS: pizzicato on the row roots =================
// 4 styles x 4 row transformations; a 6-bar cycle (the chord roots); beat-4 chromatic approach
const bassVoice = (lookup, k, sound, level) => vIdx.pick(lookup)
  .s(sound)
  .attack(0.003)
  .decay(0.25)
  .sustain(0)
  .release(0.05)
  .fm(low.bass.fm)
  .fmh(2)
  .fmdecay(0.05)
  .fmsustain(0)
  .lpf(low.bass.cut.mul(autoCurve('low.bass.cut')))
  .hpf(35)
  .mask(on('bass'))
  .mask(isBs(k))
  .gain(low.bass.vol.mul(level).mul(onLow).mul(tlOr('bass')))

$: bassVoice([note("<[29 ~ ~ 34 ~ ~ 39 ~ ~ 27 ~ ~] [28 ~ ~ 33 ~ ~ 38 ~ ~ 35 ~ ~] [36 ~ ~ 41 ~ ~ 46 ~ ~ 32 ~ ~] [33 ~ ~ 38 ~ ~ 43 ~ ~ 30 ~ ~] [31 ~ ~ 36 ~ ~ 41 ~ ~ 37 ~ ~] [38 ~ ~ 43 ~ ~ 36 ~ ~ 28 ~ ~]>"), note("<[29 ~ ~ 34 ~ ~ 39 ~ ~ 29 ~ ~] [30 ~ ~ 35 ~ ~ 40 ~ ~ 33 ~ ~] [34 ~ ~ 39 ~ ~ 44 ~ ~ 36 ~ ~] [37 ~ ~ 42 ~ ~ 35 ~ ~ 38 ~ ~] [39 ~ ~ 44 ~ ~ 37 ~ ~ 31 ~ ~] [32 ~ ~ 37 ~ ~ 42 ~ ~ 28 ~ ~]>"), note("<[35 ~ ~ 40 ~ ~ 45 ~ ~ 33 ~ ~] [34 ~ ~ 39 ~ ~ 44 ~ ~ 29 ~ ~] [30 ~ ~ 35 ~ ~ 40 ~ ~ 38 ~ ~] [39 ~ ~ 44 ~ ~ 37 ~ ~ 36 ~ ~] [37 ~ ~ 42 ~ ~ 35 ~ ~ 31 ~ ~] [32 ~ ~ 37 ~ ~ 42 ~ ~ 34 ~ ~]>"), note("<[35 ~ ~ 40 ~ ~ 45 ~ ~ 35 ~ ~] [36 ~ ~ 41 ~ ~ 46 ~ ~ 27 ~ ~] [28 ~ ~ 33 ~ ~ 38 ~ ~ 30 ~ ~] [31 ~ ~ 36 ~ ~ 41 ~ ~ 32 ~ ~] [33 ~ ~ 38 ~ ~ 43 ~ ~ 37 ~ ~] [38 ~ ~ 43 ~ ~ 36 ~ ~ 34 ~ ~]>")], 0, 'triangle', 0.6)
$: bassVoice([note("<[29 ~ ~ ~ 41 ~ ~ 34 ~ 29 ~ 27] [28 ~ ~ ~ 40 ~ ~ 33 ~ 28 ~ 35] [36 ~ ~ ~ 36 ~ ~ 41 ~ 36 ~ 32] [33 ~ ~ ~ 45 ~ ~ 38 ~ 33 ~ 30] [31 ~ ~ ~ 43 ~ ~ 36 ~ 31 ~ 37] [38 ~ ~ ~ 38 ~ ~ 43 ~ 38 ~ 28]>"), note("<[29 ~ ~ ~ 41 ~ ~ 34 ~ 29 ~ 29] [30 ~ ~ ~ 42 ~ ~ 35 ~ 30 ~ 33] [34 ~ ~ ~ 46 ~ ~ 39 ~ 34 ~ 36] [37 ~ ~ ~ 37 ~ ~ 42 ~ 37 ~ 38] [39 ~ ~ ~ 39 ~ ~ 44 ~ 39 ~ 31] [32 ~ ~ ~ 44 ~ ~ 37 ~ 32 ~ 28]>"), note("<[35 ~ ~ ~ 35 ~ ~ 40 ~ 35 ~ 33] [34 ~ ~ ~ 46 ~ ~ 39 ~ 34 ~ 29] [30 ~ ~ ~ 42 ~ ~ 35 ~ 30 ~ 38] [39 ~ ~ ~ 39 ~ ~ 44 ~ 39 ~ 36] [37 ~ ~ ~ 37 ~ ~ 42 ~ 37 ~ 31] [32 ~ ~ ~ 44 ~ ~ 37 ~ 32 ~ 34]>"), note("<[35 ~ ~ ~ 35 ~ ~ 40 ~ 35 ~ 35] [36 ~ ~ ~ 36 ~ ~ 41 ~ 36 ~ 27] [28 ~ ~ ~ 40 ~ ~ 33 ~ 28 ~ 30] [31 ~ ~ ~ 43 ~ ~ 36 ~ 31 ~ 32] [33 ~ ~ ~ 45 ~ ~ 38 ~ 33 ~ 37] [38 ~ ~ ~ 38 ~ ~ 43 ~ 38 ~ 34]>")], 1, 'triangle', 0.6)
$: bassVoice([note("<[29 ~ 29 ~ ~ 41 29 ~ ~ 36 29 ~] [28 ~ 28 ~ ~ 40 28 ~ ~ 35 28 ~] [36 ~ 36 ~ ~ 36 36 ~ ~ 43 36 ~] [33 ~ 33 ~ ~ 45 33 ~ ~ 40 33 ~] [31 ~ 31 ~ ~ 43 31 ~ ~ 38 31 ~] [38 ~ 38 ~ ~ 38 38 ~ ~ 45 38 ~]>"), note("<[29 ~ 29 ~ ~ 41 29 ~ ~ 36 29 ~] [30 ~ 30 ~ ~ 42 30 ~ ~ 37 30 ~] [34 ~ 34 ~ ~ 46 34 ~ ~ 41 34 ~] [37 ~ 37 ~ ~ 37 37 ~ ~ 44 37 ~] [39 ~ 39 ~ ~ 39 39 ~ ~ 46 39 ~] [32 ~ 32 ~ ~ 44 32 ~ ~ 39 32 ~]>"), note("<[35 ~ 35 ~ ~ 35 35 ~ ~ 42 35 ~] [34 ~ 34 ~ ~ 46 34 ~ ~ 41 34 ~] [30 ~ 30 ~ ~ 42 30 ~ ~ 37 30 ~] [39 ~ 39 ~ ~ 39 39 ~ ~ 46 39 ~] [37 ~ 37 ~ ~ 37 37 ~ ~ 44 37 ~] [32 ~ 32 ~ ~ 44 32 ~ ~ 39 32 ~]>"), note("<[35 ~ 35 ~ ~ 35 35 ~ ~ 42 35 ~] [36 ~ 36 ~ ~ 36 36 ~ ~ 43 36 ~] [28 ~ 28 ~ ~ 40 28 ~ ~ 35 28 ~] [31 ~ 31 ~ ~ 43 31 ~ ~ 38 31 ~] [33 ~ 33 ~ ~ 45 33 ~ ~ 40 33 ~] [38 ~ 38 ~ ~ 38 38 ~ ~ 45 38 ~]>")], 2, 'triangle', 0.6)
$: bassVoice([note("<[29 ~ ~ ~ ~ ~ ~ 36 ~ ~ ~ ~] [28 ~ ~ ~ ~ ~ ~ 35 ~ ~ ~ ~] [36 ~ ~ ~ ~ ~ ~ 43 ~ ~ ~ ~] [33 ~ ~ ~ ~ ~ ~ 40 ~ ~ ~ ~] [31 ~ ~ ~ ~ ~ ~ 38 ~ ~ ~ ~] [38 ~ ~ ~ ~ ~ ~ 45 ~ ~ ~ ~]>"), note("<[29 ~ ~ ~ ~ ~ ~ 36 ~ ~ ~ ~] [30 ~ ~ ~ ~ ~ ~ 37 ~ ~ ~ ~] [34 ~ ~ ~ ~ ~ ~ 41 ~ ~ ~ ~] [37 ~ ~ ~ ~ ~ ~ 44 ~ ~ ~ ~] [39 ~ ~ ~ ~ ~ ~ 46 ~ ~ ~ ~] [32 ~ ~ ~ ~ ~ ~ 39 ~ ~ ~ ~]>"), note("<[35 ~ ~ ~ ~ ~ ~ 42 ~ ~ ~ ~] [34 ~ ~ ~ ~ ~ ~ 41 ~ ~ ~ ~] [30 ~ ~ ~ ~ ~ ~ 37 ~ ~ ~ ~] [39 ~ ~ ~ ~ ~ ~ 46 ~ ~ ~ ~] [37 ~ ~ ~ ~ ~ ~ 44 ~ ~ ~ ~] [32 ~ ~ ~ ~ ~ ~ 39 ~ ~ ~ ~]>"), note("<[35 ~ ~ ~ ~ ~ ~ 42 ~ ~ ~ ~] [36 ~ ~ ~ ~ ~ ~ 43 ~ ~ ~ ~] [28 ~ ~ ~ ~ ~ ~ 35 ~ ~ ~ ~] [31 ~ ~ ~ ~ ~ ~ 38 ~ ~ ~ ~] [33 ~ ~ ~ ~ ~ ~ 40 ~ ~ ~ ~] [38 ~ ~ ~ ~ ~ ~ 45 ~ ~ ~ ~]>")], 3, 'triangle', 0.6)

// a quiet sine under the bass (same notes), on/off by its own level
const subVoice = (lookup, k) => vIdx.pick(lookup)
  .s('sine')
  .attack(0.005)
  .decay(0.3)
  .sustain(0)
  .release(0.05)
  .mask(on('sub', pure(0)))
  .mask(isBs(k))
  .gain(low.sub.vol.mul(onLow).mul(tlOr('sub', pure(0))))

$: subVoice([note("<[29 ~ ~ 34 ~ ~ 39 ~ ~ 27 ~ ~] [28 ~ ~ 33 ~ ~ 38 ~ ~ 35 ~ ~] [36 ~ ~ 41 ~ ~ 46 ~ ~ 32 ~ ~] [33 ~ ~ 38 ~ ~ 43 ~ ~ 30 ~ ~] [31 ~ ~ 36 ~ ~ 41 ~ ~ 37 ~ ~] [38 ~ ~ 43 ~ ~ 36 ~ ~ 28 ~ ~]>"), note("<[29 ~ ~ 34 ~ ~ 39 ~ ~ 29 ~ ~] [30 ~ ~ 35 ~ ~ 40 ~ ~ 33 ~ ~] [34 ~ ~ 39 ~ ~ 44 ~ ~ 36 ~ ~] [37 ~ ~ 42 ~ ~ 35 ~ ~ 38 ~ ~] [39 ~ ~ 44 ~ ~ 37 ~ ~ 31 ~ ~] [32 ~ ~ 37 ~ ~ 42 ~ ~ 28 ~ ~]>"), note("<[35 ~ ~ 40 ~ ~ 45 ~ ~ 33 ~ ~] [34 ~ ~ 39 ~ ~ 44 ~ ~ 29 ~ ~] [30 ~ ~ 35 ~ ~ 40 ~ ~ 38 ~ ~] [39 ~ ~ 44 ~ ~ 37 ~ ~ 36 ~ ~] [37 ~ ~ 42 ~ ~ 35 ~ ~ 31 ~ ~] [32 ~ ~ 37 ~ ~ 42 ~ ~ 34 ~ ~]>"), note("<[35 ~ ~ 40 ~ ~ 45 ~ ~ 35 ~ ~] [36 ~ ~ 41 ~ ~ 46 ~ ~ 27 ~ ~] [28 ~ ~ 33 ~ ~ 38 ~ ~ 30 ~ ~] [31 ~ ~ 36 ~ ~ 41 ~ ~ 32 ~ ~] [33 ~ ~ 38 ~ ~ 43 ~ ~ 37 ~ ~] [38 ~ ~ 43 ~ ~ 36 ~ ~ 34 ~ ~]>")], 0)
$: subVoice([note("<[29 ~ ~ ~ 41 ~ ~ 34 ~ 29 ~ 27] [28 ~ ~ ~ 40 ~ ~ 33 ~ 28 ~ 35] [36 ~ ~ ~ 36 ~ ~ 41 ~ 36 ~ 32] [33 ~ ~ ~ 45 ~ ~ 38 ~ 33 ~ 30] [31 ~ ~ ~ 43 ~ ~ 36 ~ 31 ~ 37] [38 ~ ~ ~ 38 ~ ~ 43 ~ 38 ~ 28]>"), note("<[29 ~ ~ ~ 41 ~ ~ 34 ~ 29 ~ 29] [30 ~ ~ ~ 42 ~ ~ 35 ~ 30 ~ 33] [34 ~ ~ ~ 46 ~ ~ 39 ~ 34 ~ 36] [37 ~ ~ ~ 37 ~ ~ 42 ~ 37 ~ 38] [39 ~ ~ ~ 39 ~ ~ 44 ~ 39 ~ 31] [32 ~ ~ ~ 44 ~ ~ 37 ~ 32 ~ 28]>"), note("<[35 ~ ~ ~ 35 ~ ~ 40 ~ 35 ~ 33] [34 ~ ~ ~ 46 ~ ~ 39 ~ 34 ~ 29] [30 ~ ~ ~ 42 ~ ~ 35 ~ 30 ~ 38] [39 ~ ~ ~ 39 ~ ~ 44 ~ 39 ~ 36] [37 ~ ~ ~ 37 ~ ~ 42 ~ 37 ~ 31] [32 ~ ~ ~ 44 ~ ~ 37 ~ 32 ~ 34]>"), note("<[35 ~ ~ ~ 35 ~ ~ 40 ~ 35 ~ 35] [36 ~ ~ ~ 36 ~ ~ 41 ~ 36 ~ 27] [28 ~ ~ ~ 40 ~ ~ 33 ~ 28 ~ 30] [31 ~ ~ ~ 43 ~ ~ 36 ~ 31 ~ 32] [33 ~ ~ ~ 45 ~ ~ 38 ~ 33 ~ 37] [38 ~ ~ ~ 38 ~ ~ 43 ~ 38 ~ 34]>")], 1)
$: subVoice([note("<[29 ~ 29 ~ ~ 41 29 ~ ~ 36 29 ~] [28 ~ 28 ~ ~ 40 28 ~ ~ 35 28 ~] [36 ~ 36 ~ ~ 36 36 ~ ~ 43 36 ~] [33 ~ 33 ~ ~ 45 33 ~ ~ 40 33 ~] [31 ~ 31 ~ ~ 43 31 ~ ~ 38 31 ~] [38 ~ 38 ~ ~ 38 38 ~ ~ 45 38 ~]>"), note("<[29 ~ 29 ~ ~ 41 29 ~ ~ 36 29 ~] [30 ~ 30 ~ ~ 42 30 ~ ~ 37 30 ~] [34 ~ 34 ~ ~ 46 34 ~ ~ 41 34 ~] [37 ~ 37 ~ ~ 37 37 ~ ~ 44 37 ~] [39 ~ 39 ~ ~ 39 39 ~ ~ 46 39 ~] [32 ~ 32 ~ ~ 44 32 ~ ~ 39 32 ~]>"), note("<[35 ~ 35 ~ ~ 35 35 ~ ~ 42 35 ~] [34 ~ 34 ~ ~ 46 34 ~ ~ 41 34 ~] [30 ~ 30 ~ ~ 42 30 ~ ~ 37 30 ~] [39 ~ 39 ~ ~ 39 39 ~ ~ 46 39 ~] [37 ~ 37 ~ ~ 37 37 ~ ~ 44 37 ~] [32 ~ 32 ~ ~ 44 32 ~ ~ 39 32 ~]>"), note("<[35 ~ 35 ~ ~ 35 35 ~ ~ 42 35 ~] [36 ~ 36 ~ ~ 36 36 ~ ~ 43 36 ~] [28 ~ 28 ~ ~ 40 28 ~ ~ 35 28 ~] [31 ~ 31 ~ ~ 43 31 ~ ~ 38 31 ~] [33 ~ 33 ~ ~ 45 33 ~ ~ 40 33 ~] [38 ~ 38 ~ ~ 38 38 ~ ~ 45 38 ~]>")], 2)
$: subVoice([note("<[29 ~ ~ ~ ~ ~ ~ 36 ~ ~ ~ ~] [28 ~ ~ ~ ~ ~ ~ 35 ~ ~ ~ ~] [36 ~ ~ ~ ~ ~ ~ 43 ~ ~ ~ ~] [33 ~ ~ ~ ~ ~ ~ 40 ~ ~ ~ ~] [31 ~ ~ ~ ~ ~ ~ 38 ~ ~ ~ ~] [38 ~ ~ ~ ~ ~ ~ 45 ~ ~ ~ ~]>"), note("<[29 ~ ~ ~ ~ ~ ~ 36 ~ ~ ~ ~] [30 ~ ~ ~ ~ ~ ~ 37 ~ ~ ~ ~] [34 ~ ~ ~ ~ ~ ~ 41 ~ ~ ~ ~] [37 ~ ~ ~ ~ ~ ~ 44 ~ ~ ~ ~] [39 ~ ~ ~ ~ ~ ~ 46 ~ ~ ~ ~] [32 ~ ~ ~ ~ ~ ~ 39 ~ ~ ~ ~]>"), note("<[35 ~ ~ ~ ~ ~ ~ 42 ~ ~ ~ ~] [34 ~ ~ ~ ~ ~ ~ 41 ~ ~ ~ ~] [30 ~ ~ ~ ~ ~ ~ 37 ~ ~ ~ ~] [39 ~ ~ ~ ~ ~ ~ 46 ~ ~ ~ ~] [37 ~ ~ ~ ~ ~ ~ 44 ~ ~ ~ ~] [32 ~ ~ ~ ~ ~ ~ 39 ~ ~ ~ ~]>"), note("<[35 ~ ~ ~ ~ ~ ~ 42 ~ ~ ~ ~] [36 ~ ~ ~ ~ ~ ~ 43 ~ ~ ~ ~] [28 ~ ~ ~ ~ ~ ~ 35 ~ ~ ~ ~] [31 ~ ~ ~ ~ ~ ~ 38 ~ ~ ~ ~] [33 ~ ~ ~ ~ ~ ~ 40 ~ ~ ~ ~] [38 ~ ~ ~ ~ ~ ~ 45 ~ ~ ~ ~]>")], 3)

// ================= COMPING: quartal chords, short, irregular =================
// tine piano: the chord of the bar (6-bar cycle) hit on a different rhythm every bar (8 rhythms)
$: vIdx.pick([note("<[53,58,63,68] [52,57,62,67] [48,53,58,63] [57,62,67,72] [55,60,65,70] [50,55,60,65]>"), note("<[53,58,63,68] [54,59,64,69] [58,63,68,73] [49,54,59,64] [51,56,61,66] [56,61,66,71]>"), note("<[59,64,69,74] [58,63,68,73] [54,59,64,69] [51,56,61,66] [49,54,59,64] [56,61,66,71]>"), note("<[59,64,69,74] [48,53,58,63] [52,57,62,67] [55,60,65,70] [57,62,67,72] [50,55,60,65]>")])
  .struct("<[x ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~] [~ ~ ~ x ~ ~ ~ ~ ~ x ~ x] [x ~ ~ x ~ ~ x ~ ~ ~ ~ ~] [~ ~ x ~ ~ ~ ~ ~ x ~ ~ ~] [x ~ ~ ~ ~ ~ x ~ ~ x ~ ~] [~ ~ ~ x ~ ~ x ~ ~ ~ ~ ~] [x ~ ~ ~ ~ ~ ~ ~ ~ x ~ x] [~ ~ x ~ ~ x ~ ~ ~ x ~ ~]>")
  .s('sine')
  .fm(lead.rhodes.fm.mul(autoCurve('lead.rhodes.fm')))
  .fmh(1)
  .fmdecay(0.25)
  .fmsustain(0)
  .attack(0.004)
  .decay(0.3)
  .sustain(0)
  .release(0.08)
  .lpf(lead.rhodes.cut.mul(autoCurve('lead.rhodes.cut')))
  .hpf(120)
  .room(0.2)
  .pan(sine.range(0.35, 0.65).slow(11))
  .ply(stutter)
  .mask(on('rhodes'))
  .gain(lead.rhodes.vol.mul(0.35).mul("{.9 .6 .8 .5 1 .7}%12").mul(onLead).mul(tlOr('rhodes')))

// staccato horn stabs: three voices (root, +4th, +minor 7th) from the mute samples,
// each re-tuned with speed to the exact chord note
const hornStab = (nl, sl) => n(vIdx.pick(nl))
  .s('mute')
  .speed(vIdx.pick(sl))
  .struct("<[x ~ ~ ~ ~ ~ x ~ ~ x ~ ~] [~ ~ ~ x ~ ~ ~ ~ ~ x ~ x] [x ~ ~ ~ ~ ~ ~ ~ ~ x ~ x] [x ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~] [~ ~ x ~ ~ x ~ ~ ~ x ~ ~] [~ ~ x ~ ~ ~ ~ ~ x ~ ~ ~] [x ~ ~ x ~ ~ x ~ ~ ~ ~ ~] [~ ~ ~ x ~ ~ x ~ ~ ~ ~ ~]>")
  .lpf(lead.horn.cut.mul(autoCurve('lead.horn.cut')))
  .hpf(100)
  .room(0.25)
  .mask(on('horn'))
  .gain(lead.horn.vol.mul(0.4).mul("{1 .7 .9 .6}%12").mul(onLead).mul(tlOr('horn')))

$: hornStab(["<17 13 5 1 22 11>", "<17 17 1 5 11 22>", "<0 1 17 11 5 22>", "<0 5 13 22 1 11>"], ["<1.0035 1.0019 0.9344 0.9955 0.9538 0.9955>", "<1.0035 1.0632 1.0547 0.9899 1.0547 1.0105>", "<1.0644 1.0547 1.0632 1.0547 0.9899 1.0105>", "<1.0644 0.9344 1.0019 0.9538 0.9955 0.9955>"])
$: hornStab(["<1 1 17 9 8 22>", "<1 2 9 17 22 8>", "<13 9 2 22 17 8>", "<13 17 1 8 9 22>"], ["<1.0547 0.9955 1.0035 0.9443 1.0043 0.9538>", "<1.0547 0.9977 1.0004 1.0632 1.0105 1.0640>", "<1.0019 1.0004 0.9977 1.0105 1.0632 1.0640>", "<1.0019 1.0035 0.9955 1.0043 0.9443 0.9538>"])
$: hornStab(["<9 9 1 24 15 8>", "<9 9 24 2 8 15>", "<1 24 9 8 2 15>", "<1 1 9 15 24 8>"], ["<1.0004 0.9443 1.0547 0.9503 0.9451 1.0043>", "<1.0004 1.0599 1.0068 0.9977 1.0640 1.0013>", "<0.9955 1.0068 1.0599 1.0640 0.9977 1.0013>", "<0.9955 1.0547 0.9443 0.9451 0.9503 1.0043>"])

// ================= MELODY: the row, voice-led, rests between notes =================
// vibes: FM bell with an inharmonic ratio 4, short decay
$: vIdx.pick([note("{65 ~ 64 60 ~ ~ 57 67 ~ 62 ~ 68 73 ~ ~ 75 ~ 78 82 ~ 83 ~}%12"), note("{65 ~ ~ 66 70 ~ 73 ~ 75 80 ~ ~ 74 ~ 69 67 ~ 64 ~ 60 ~ 59}%12"), note("{71 ~ 70 ~ 66 63 ~ ~ 61 ~ 68 74 ~ 79 ~ 81 ~ 84 76 ~ ~ 77}%12"), note("{71 72 ~ ~ 76 ~ 79 81 ~ 74 ~ 80 ~ 75 73 ~ ~ 70 66 ~ 65 ~}%12")])
  .s('sine')
  .fm(lead.vibes.fm.mul(autoCurve('lead.vibes.fm')))
  .fmh(4)
  .fmdecay(0.3)
  .fmsustain(0)
  .attack(0.003)
  .decay(0.6)
  .sustain(0)
  .release(0.1)
  .lpf(lead.vibes.cut.mul(autoCurve('lead.vibes.cut')))
  .hpf(200)
  .room(0.3)
  .delay(0.25)
  .delaytime((60 / BPM) * 0.75)
  .delayfeedback(0.4)
  .pan(sine.range(0.3, 0.7).slow(7))
  .mask(on('vibes'))
  .gain(lead.vibes.vol.mul(0.4).mul("{1 .7 .9}%12").mul(onLead).mul(tlOr('vibes')))

// the same row on staccato horn samples, a register lower
$: n(vIdx.pick(["{15 9 ~ ~ 8 ~ 1 22 ~ 11 ~ ~ 22 8 ~ 9 ~ 15 3 ~ ~ 3}%12", "{15 15 ~ 3 ~ ~ 7 10 ~ 24 ~ 7 24 ~ ~ 24 9 8 ~ ~ 2 ~}%12", "{2 1 ~ 17 ~ 11 8 ~ ~ 22 11 22 ~ ~ 1 ~ 8 9 ~ 15 ~ ~}%12", "{2 8 ~ ~ 9 24 24 ~ ~ 7 ~ 24 9 ~ 8 ~ ~ 1 17 ~ 17 ~}%12"]))
  .s('mute')
  .speed(vIdx.pick(["{0.9451 1.0599 ~ ~ 1.0043 ~ 0.9955 0.9538 ~ 0.9955 ~ ~ 1.0105 1.0640 ~ 1.0004 ~ 1.0013 0.9456 ~ ~ 1.0018}%12", "{0.9451 1.0013 ~ 0.9456 ~ ~ 0.9944 1.0020 ~ 1.0068 ~ 1.0535 1.0667 ~ ~ 0.9503 1.0599 1.0043 ~ ~ 0.9977 ~}%12", "{0.9977 1.0547 ~ 1.0632 ~ 1.0547 1.0640 ~ ~ 1.0105 0.9955 0.9538 ~ ~ 0.9955 ~ 1.0043 1.0599 ~ 0.9451 ~ ~}%12", "{0.9977 1.0043 ~ ~ 1.0599 0.9503 1.0667 ~ ~ 1.0535 ~ 1.0068 1.0004 ~ 1.0640 ~ ~ 1.0547 1.0632 ~ 1.0035 ~}%12"]))
  .lpf(lead.hornm.cut)
  .hpf(100)
  .room(0.3)
  .mask(on('hornm'))
  .gain(lead.hornm.vol.mul(0.45).mul(onLead).mul(tlOr('hornm', pure(0))))

// high pluck: the row rotated, an octave and a half up, call and response
$: vIdx.pick([note("{81 ~ ~ 79 ~ 74 80 85 ~ ~ 87 ~ 90 ~ 82 83 ~ ~ 77 76 72 ~}%12"), note("{73 ~ 75 80 74 ~ ~ 81 ~ 79 ~ 76 72 ~ ~ 83 77 78 ~ 82 ~ ~}%12"), note("{75 73 80 ~ ~ 74 ~ 79 ~ 81 84 ~ ~ 88 89 83 ~ 82 ~ ~ 78 ~}%12"), note("{79 81 ~ ~ 86 ~ 80 ~ 75 73 ~ ~ 82 78 77 ~ 83 ~ ~ 84 ~ 88}%12")])
  .s('triangle')
  .fm(1.5)
  .fmh(3)
  .fmdecay(0.06)
  .fmsustain(0)
  .attack(0.002)
  .decay(0.18)
  .sustain(0)
  .lpf(lead.pluck.cut.mul(autoCurve('lead.pluck.cut')))
  .hpf(300)
  .delay(0.3)
  .delaytime((60 / BPM) * 0.75)
  .delayfeedback(0.35)
  .pan(sine.range(0.2, 0.8).slow(5))
  .mask(on('pluck'))
  .gain(lead.pluck.vol.mul(0.4).mul(onLead).mul(tlOr('pluck', pure(0))))

// improvisation: random notes from the row's own pitch pool on 8 different rhythms
const soloPool = [77, 76, 72, 69, 67, 74, 68, 73, 75, 78]
$: note(irand(10).fmap((i) => soloPool[i]))
  .struct("<[x ~ x ~ ~ x x ~ ~ x ~ ~] [~ x ~ x x ~ ~ x ~ ~ x ~] [x ~ ~ x ~ x ~ ~ x x ~ x] [~ ~ x ~ x ~ x ~ ~ x ~ ~] [x x ~ ~ ~ x ~ x ~ ~ x ~] [~ ~ ~ x ~ ~ x ~ x ~ ~ x] [x ~ x ~ x ~ ~ x ~ x ~ ~] [~ x ~ ~ ~ x x ~ ~ ~ x ~]>")
  .s('sine')
  .fm(5)
  .fmh(2)
  .fmdecay(0.12)
  .fmsustain(0)
  .attack(0.003)
  .decay(0.22)
  .sustain(0)
  .release(0.06)
  .degradeBy("<0.2 0.35 0.25 0.5 0.3 0.4 0.25 0.6>")
  .lpf(lead.solo.cut)
  .hpf(250)
  .room(0.25)
  .ply(stutter)
  .pan(rand)
  .mask(on('solo'))
  .gain(lead.solo.vol.mul(0.4).mul(onLead).mul(tlOr('solo', pure(0))))
