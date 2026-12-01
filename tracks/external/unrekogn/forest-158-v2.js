// ============================================================
//  FOREST v2 · forest psytrance · 158 BPM · G phrygian
//  224 bars (~5:40). The three MAIN parts are now 4 different 8-bar blocks
//  each (different bass pattern, layers, fills). Knobs move on DIFFERENT periods
//  (bass 8, acid 12, poly 16 ... bars) so the combination never repeats inside a
//  part. Every fill block: kick gap, bass drop-out, tabla roll, hat burst, noise
//  impact. Microtonal poly variant (quarter-tones + slow drift), FM glitch blips,
//  pan movement, tabla / metal / insect / wind from dirt-samples.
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

// @scenes {"clean":{"low.bass.fm":0.4,"low.bass.drive":0.3,"drums.kick.click":0.2,"lead.poly.drift":0},"deep":{"low.bass.fm":1.2,"drums.insect.vol":0.15,"lead.poly.vol":0.3},"insane":{"low.bass.fm":3,"low.bass.drive":2,"drums.kick.punch":34,"lead.acid.res":24,"lead.acid.cut":5000,"lead.poly.drift":0.4}}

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
      hpf: slider(9000, 500, 14000, 100),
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
      name: 'Tabla Ticks (5-step)',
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
      res: slider(12, 0, 24, 0.5),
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
      res: slider(20, 0, 25, 0.5),
    },
    poly: {
      name: 'Poly Pluck (7-step)',
      mute: 'muteLead',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(6000, 200, 12000, 100),
      fm: slider(5, 0, 12, 0.1),
      echo: slider(0.5, 0, 0.95, 0.01),
      drift: slider(0.12, 0, 1, 0.01),
    },
    bell: {
      name: 'FM Bell',
      mute: 'muteLead',
      vol: slider(0.3, 0, 1, 0.01),
    },
    blip: {
      name: 'FM Glitch Blips',
      mute: 'muteLead',
      vol: slider(0.22, 0, 1, 0.01),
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
      name: 'Noise Sweep / Impact',
      mute: 'muteLead',
      vol: slider(0.22, 0, 1, 0.01),
    },
  },
}
const { drums, low, lead } = instruments

const TIMELINE = [
  { at: 0, len: 16, name: 'DAWN', values: { kick: 0, kick8: 0, fill: 0, hats: 0, ohat: 0, insect: 1, bubble: 0, tabla: 0.4, drum: 0, metal: 0, crash: 0, rev: 0, bass: 0, riff: 0, acid: 0, poly: 0, micro: 0, bell: 0.6, blip: 0, pad: 1, riser: 0, sweep: 0, wind: 1 } },
  { at: 16, len: 16, name: 'INTRO', values: { kick: 1, kick8: 0, fill: 0, hats: 0.5, ohat: 0, insect: 1, bubble: 0, tabla: 0.7, drum: 0, metal: 0, crash: 1, rev: 0, bass: 0, riff: 0, acid: 0, poly: 0, micro: 0, bell: 0, blip: 0, pad: 1, riser: 0, sweep: 0, wind: 0.5 } },
  { at: 32, len: 16, name: 'GROOVE', values: { kick: 1, kick8: 0, fill: 0, hats: 1, ohat: 1, insect: 0, bubble: 0, tabla: 1, drum: 1, metal: 0.6, crash: 1, rev: 0, bass: 1, riff: 0, acid: 0, poly: 1, micro: 0, bell: 0, blip: 0, pad: 0, riser: 0, sweep: 0, wind: 0 } },
  { at: 48, len: 8, name: 'M1.1', values: { kick: 1, kick8: 0, fill: 0, hats: 1, ohat: 1, insect: 0.6, bubble: 0, tabla: 1, drum: 1, metal: 0, crash: 1, rev: 0, bass: 1, riff: 0, acid: 0, poly: 1, micro: 0, bell: 0, blip: 0, pad: 0, riser: 0, sweep: 0, wind: 0 } },
  { at: 56, len: 8, name: 'M1.2', values: { kick: 1, kick8: 0, fill: 1, hats: 1, ohat: 1, insect: 0.6, bubble: 0.6, tabla: 1, drum: 1, metal: 0.8, crash: 1, rev: 1, bass: 1, riff: 1, acid: 0, poly: 1, micro: 0, bell: 0, blip: 0, pad: 0, riser: 0, sweep: 0, wind: 0 } },
  { at: 64, len: 8, name: 'M1.3', values: { kick: 1, kick8: 0, fill: 0, hats: 0, ohat: 1, insect: 1, bubble: 1, tabla: 1, drum: 1, metal: 1, crash: 1, rev: 0, bass: 1, riff: 2, acid: 0, poly: 1, micro: 1, bell: 0, blip: 0.6, pad: 0, riser: 0, sweep: 1, wind: 0 } },
  { at: 72, len: 8, name: 'M1.4', values: { kick: 1, kick8: 0, fill: 1, hats: 1, ohat: 1, insect: 0, bubble: 0, tabla: 1, drum: 1, metal: 1, crash: 1, rev: 1, bass: 1, riff: 0, acid: 1, poly: 1, micro: 0, bell: 0, blip: 0, pad: 0, riser: 0, sweep: 0, wind: 0 } },
  { at: 80, len: 16, name: 'BREAK 1', values: { kick: 0, kick8: 0, fill: 0, hats: 0, ohat: 0, insect: 1, bubble: 0, tabla: 0.3, drum: 0, metal: 0, crash: 1, rev: 0, bass: 0, riff: 0, acid: 0, poly: 0.5, micro: 0, bell: 1, blip: 0, pad: 1, riser: 1, sweep: 1, wind: 1 } },
  { at: 96, len: 8, name: 'BUILD', values: { kick: 1, kick8: 1, fill: 0, hats: 0.6, ohat: 0.6, insect: 0, bubble: 0, tabla: 1, drum: 0.6, metal: 0, crash: 0, rev: 1, bass: 1, riff: 2, acid: 0.7, poly: 0.6, micro: 0, bell: 0, blip: 0, pad: 1, riser: 1, sweep: 1, wind: 0 } },
  { at: 104, len: 8, name: 'M2.1', values: { kick: 1, kick8: 0, fill: 0, hats: 1, ohat: 1, insect: 1, bubble: 1, tabla: 1, drum: 1, metal: 1, crash: 1, rev: 0, bass: 1, riff: 2, acid: 1, poly: 1, micro: 1, bell: 0, blip: 0, pad: 0, riser: 0, sweep: 0, wind: 0 } },
  { at: 112, len: 8, name: 'M2.2', values: { kick: 1, kick8: 0, fill: 1, hats: 1, ohat: 1, insect: 0, bubble: 0.6, tabla: 1, drum: 0.6, metal: 1, crash: 1, rev: 1, bass: 1, riff: 1, acid: 1, poly: 1, micro: 0, bell: 0.3, blip: 1, pad: 0, riser: 0, sweep: 0, wind: 0 } },
  { at: 120, len: 8, name: 'M2.3', values: { kick: 1, kick8: 0, fill: 0, hats: 0.5, ohat: 1, insect: 1, bubble: 1, tabla: 1, drum: 1, metal: 1, crash: 1, rev: 0, bass: 1, riff: 3, acid: 0, poly: 1, micro: 1, bell: 0, blip: 1, pad: 0, riser: 0, sweep: 1, wind: 0.5 } },
  { at: 128, len: 8, name: 'M2.4', values: { kick: 1, kick8: 0, fill: 1, hats: 1, ohat: 1, insect: 0, bubble: 0, tabla: 1, drum: 1, metal: 1, crash: 1, rev: 1, bass: 1, riff: 0, acid: 1, poly: 1, micro: 0, bell: 0, blip: 0.6, pad: 0, riser: 0, sweep: 0, wind: 0 } },
  { at: 136, len: 16, name: 'TRIBAL', values: { kick: 1, kick8: 0, fill: 0, hats: 0.5, ohat: 0, insect: 1, bubble: 1, tabla: 1, drum: 1, metal: 1, crash: 1, rev: 0, bass: 1, riff: 3, acid: 0, poly: 0, micro: 0, bell: 0, blip: 0, pad: 0, riser: 0, sweep: 0, wind: 0.5 } },
  { at: 152, len: 16, name: 'BREAK 2', values: { kick: 0, kick8: 0, fill: 0, hats: 0, ohat: 0, insect: 1, bubble: 0, tabla: 0.3, drum: 0, metal: 0, crash: 1, rev: 0, bass: 0, riff: 0, acid: 0, poly: 0.7, micro: 0, bell: 1, blip: 0, pad: 1, riser: 1, sweep: 1, wind: 1 } },
  { at: 168, len: 8, name: 'BUILD 2', values: { kick: 1, kick8: 1, fill: 0, hats: 0.6, ohat: 0.6, insect: 0, bubble: 1, tabla: 1, drum: 0.6, metal: 0, crash: 0, rev: 1, bass: 1, riff: 1, acid: 0.7, poly: 0.6, micro: 0, bell: 0, blip: 0, pad: 1, riser: 1, sweep: 1, wind: 0 } },
  { at: 176, len: 8, name: 'M3.1', values: { kick: 1, kick8: 0, fill: 0, hats: 1, ohat: 1, insect: 0.6, bubble: 1, tabla: 1, drum: 1, metal: 1, crash: 1, rev: 0, bass: 1, riff: 0, acid: 1, poly: 1, micro: 0, bell: 0, blip: 0, pad: 0, riser: 0, sweep: 0, wind: 0 } },
  { at: 184, len: 8, name: 'M3.2', values: { kick: 1, kick8: 0, fill: 1, hats: 1, ohat: 1, insect: 1, bubble: 0, tabla: 1, drum: 1, metal: 0.6, crash: 1, rev: 1, bass: 1, riff: 2, acid: 0.6, poly: 1, micro: 1, bell: 0.6, blip: 1, pad: 0, riser: 0, sweep: 0, wind: 0 } },
  { at: 192, len: 8, name: 'M3.3', values: { kick: 1, kick8: 0, fill: 0, hats: 1, ohat: 1, insect: 1, bubble: 1, tabla: 1, drum: 1, metal: 1, crash: 1, rev: 0, bass: 1, riff: 1, acid: 1, poly: 1, micro: 0, bell: 0, blip: 1, pad: 0, riser: 0, sweep: 0, wind: 0 } },
  { at: 200, len: 8, name: 'M3.4', values: { kick: 1, kick8: 0, fill: 1, hats: 0.6, ohat: 1, insect: 1, bubble: 0, tabla: 1, drum: 0.6, metal: 0.6, crash: 1, rev: 1, bass: 1, riff: 3, acid: 0.5, poly: 1, micro: 1, bell: 1, blip: 0, pad: 0, riser: 0, sweep: 0.5, wind: 1 } },
  { at: 208, len: 16, name: 'OUTRO', values: { kick: 1, kick8: 0, fill: 0, hats: 0.5, ohat: 0, insect: 1, bubble: 0, tabla: 0.7, drum: 0, metal: 0, crash: 0, rev: 0, bass: 1, riff: 3, acid: 0, poly: 0, micro: 0, bell: 0, blip: 0, pad: 1, riser: 0, sweep: 0, wind: 1 } },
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
const isMicro = (n) => tlOr('micro', pure(0)).fmap((v) => (Math.round(v) === n ? 1 : 0))

// ---------- KNOB AUTOMATION ----------
// multipliers on the slider value (= the PEAK), exponential ramps.
// Outside the MAIN parts every section starts low (~80 Hz) and opens. Inside a
// MAIN part each knob runs its OWN triangle: bass cutoff 8 bars, bass resonance 6,
// bass FM 10, acid cutoff 12, acid resonance 14, poly cutoff 16, poly echo 18,
// hat filter 20, poly FM 24. They drift against each other, so no 8-bar block
// sounds like the previous one.
const AUTOMATION = [
  { path: 'low.bass.cut', points: [[0, 0.045], [15, 0.045], [16, 0.045], [31, 0.045], [32, 0.045], [40, 0.15], [47, 0.4], [48, 0.1], [52, 0.6], [56, 0.1], [60, 0.6], [64, 0.1], [68, 0.6], [72, 0.1], [76, 0.6], [79, 0.157], [80, 0.1], [95, 0.1], [96, 0.08], [103, 0.9], [104, 0.15], [108, 0.85], [112, 0.15], [116, 0.85], [120, 0.15], [124, 0.85], [128, 0.15], [132, 0.85], [135, 0.231], [136, 0.25], [144, 0.5], [151, 0.35], [152, 0.1], [167, 0.1], [168, 0.1], [175, 1], [176, 0.25], [180, 1.0], [184, 0.25], [188, 1.0], [192, 0.25], [196, 1.0], [200, 0.25], [204, 1.0], [207, 0.354], [208, 0.6], [223, 0.045], [224, 0.045]] },
  { path: 'low.bass.fm', points: [[0, 0.1], [15, 0.1], [16, 0.1], [31, 0.1], [32, 0.1], [47, 0.5], [48, 0.35], [53, 0.8], [58, 0.35], [63, 0.8], [68, 0.35], [73, 0.8], [78, 0.35], [79, 0.413], [80, 0.1], [95, 0.1], [96, 0.2], [103, 1], [104, 0.4], [109, 0.95], [114, 0.4], [119, 0.95], [124, 0.4], [129, 0.95], [134, 0.4], [135, 0.476], [136, 0.2], [151, 0.6], [152, 0.1], [167, 0.1], [168, 0.2], [175, 1], [176, 0.5], [181, 1.0], [186, 0.5], [191, 1.0], [196, 0.5], [201, 1.0], [206, 0.5], [207, 0.574], [208, 0.4], [223, 0.1], [224, 0.1]] },
  { path: 'low.bass.res', points: [[0, 0.4], [15, 0.4], [16, 0.4], [31, 0.4], [32, 0.4], [47, 0.4], [48, 0.35], [51, 0.8], [54, 0.35], [57, 0.8], [60, 0.35], [63, 0.8], [66, 0.35], [69, 0.8], [72, 0.35], [75, 0.8], [78, 0.35], [79, 0.461], [80, 0.4], [95, 0.4], [96, 0.3], [103, 1], [104, 0.4], [107, 0.95], [110, 0.4], [113, 0.95], [116, 0.4], [119, 0.95], [122, 0.4], [125, 0.95], [128, 0.4], [131, 0.95], [134, 0.4], [135, 0.534], [136, 0.4], [144, 0.8], [151, 0.5], [152, 0.4], [167, 0.4], [168, 0.3], [175, 1], [176, 0.5], [179, 1.0], [182, 0.5], [185, 1.0], [188, 0.5], [191, 1.0], [194, 0.5], [197, 1.0], [200, 0.5], [203, 1.0], [206, 0.5], [207, 0.63], [208, 0.5], [223, 0.3], [224, 0.3]] },
  { path: 'lead.acid.cut', points: [[0, 0.03], [15, 0.03], [16, 0.03], [31, 0.03], [32, 0.03], [47, 0.03], [48, 0.1], [54, 0.6], [60, 0.1], [66, 0.6], [72, 0.1], [78, 0.6], [79, 0.445], [80, 0.05], [95, 0.05], [96, 0.1], [103, 1], [104, 0.15], [110, 0.85], [116, 0.15], [122, 0.85], [128, 0.15], [134, 0.85], [135, 0.637], [136, 0.05], [151, 0.05], [152, 0.05], [167, 0.05], [168, 0.1], [175, 1], [176, 0.25], [182, 1.0], [188, 0.25], [194, 1.0], [200, 0.25], [206, 1.0], [207, 0.794], [208, 0.03], [223, 0.03], [224, 0.03]] },
  { path: 'lead.acid.res', points: [[0, 0.5], [15, 0.5], [16, 0.5], [31, 0.5], [32, 0.5], [47, 0.5], [48, 0.35], [55, 0.8], [62, 0.35], [69, 0.8], [76, 0.35], [79, 0.499], [80, 0.5], [95, 0.5], [96, 0.4], [103, 1], [104, 0.4], [111, 0.95], [118, 0.4], [125, 0.95], [132, 0.4], [135, 0.58], [136, 0.5], [151, 0.5], [152, 0.5], [167, 0.5], [168, 0.4], [175, 1], [176, 0.5], [183, 1.0], [190, 0.5], [197, 1.0], [204, 0.5], [207, 0.673], [208, 0.5], [223, 0.5], [224, 0.5]] },
  { path: 'lead.poly.cut', points: [[0, 0.03], [15, 0.03], [16, 0.03], [31, 0.03], [32, 0.04], [40, 0.2], [47, 0.5], [48, 0.1], [56, 0.6], [64, 0.1], [72, 0.6], [79, 0.125], [80, 0.05], [88, 0.3], [95, 0.7], [96, 0.4], [103, 1], [104, 0.15], [112, 0.85], [120, 0.15], [128, 0.85], [135, 0.186], [136, 0.05], [151, 0.05], [152, 0.05], [160, 0.4], [167, 1], [168, 0.4], [175, 1], [176, 0.25], [184, 1.0], [192, 0.25], [200, 1.0], [207, 0.297], [208, 0.03], [223, 0.03], [224, 0.03]] },
  { path: 'lead.poly.fm', points: [[0, 0.3], [15, 0.3], [16, 0.3], [31, 0.3], [32, 0.3], [47, 0.6], [48, 0.35], [60, 0.8], [72, 0.35], [79, 0.567], [80, 0.2], [95, 1], [96, 0.5], [103, 1], [104, 0.4], [116, 0.95], [128, 0.4], [135, 0.663], [136, 0.4], [151, 0.4], [152, 0.2], [167, 1], [168, 0.5], [175, 1], [176, 0.5], [188, 1.0], [200, 0.5], [207, 0.749], [208, 0.5], [223, 0.2], [224, 0.2]] },
  { path: 'lead.poly.echo', points: [[0, 0.5], [15, 0.5], [16, 0.5], [31, 0.5], [32, 0.4], [47, 0.8], [48, 0.35], [57, 0.8], [66, 0.35], [75, 0.8], [79, 0.554], [80, 0.5], [95, 1], [96, 0.6], [103, 1], [104, 0.4], [113, 0.95], [122, 0.4], [131, 0.95], [135, 0.647], [136, 0.5], [151, 0.5], [152, 0.5], [167, 1], [168, 0.6], [175, 1], [176, 0.5], [185, 1.0], [194, 0.5], [203, 1.0], [207, 0.735], [208, 0.7], [223, 0.3], [224, 0.3]] },
  { path: 'lead.pad.cut', points: [[0, 0.04], [15, 0.5], [16, 0.5], [31, 0.15], [32, 0.1], [47, 0.1], [48, 0.1], [79, 0.1], [80, 0.05], [95, 0.8], [96, 0.8], [103, 1], [104, 0.1], [135, 0.1], [136, 0.1], [151, 0.1], [152, 0.05], [167, 1], [168, 0.8], [175, 1], [176, 0.1], [207, 0.1], [208, 0.3], [223, 0.04], [224, 0.04]] },
  { path: 'drums.hats.hpf', points: [[0, 0.5], [15, 0.5], [16, 0.2], [31, 0.6], [32, 0.5], [47, 0.8], [48, 0.35], [58, 0.8], [68, 0.35], [78, 0.8], [79, 0.737], [80, 0.5], [95, 0.5], [96, 0.5], [103, 1], [104, 0.4], [114, 0.95], [124, 0.4], [134, 0.95], [135, 0.871], [136, 0.4], [151, 0.4], [152, 0.5], [167, 0.5], [168, 0.5], [175, 1], [176, 0.5], [186, 1.0], [196, 0.5], [206, 1.0], [207, 0.933], [208, 0.8], [223, 0.3], [224, 0.3]] },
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

// ---------- FILL (last bar of an 8-bar block, where the timeline says fill) ----------
// kick loses its 4th beat, bass and acid drop out for the bar; tabla roll, hat
// burst and a noise impact take over.
const fillAmt = tlOr('fill', pure(0))
const kgap = "<1 1 1 1 1 1 1 [1 1 1 0]>".mul(fillAmt).add(fillAmt.fmap((v) => 1 - v))
const bgap = "<1 1 1 1 1 1 1 0>".mul(fillAmt).add(fillAmt.fmap((v) => 1 - v))

// ================= KICK =================
// sine kick: pitch falls `punch` semitones to `tune` (MIDI) in 40 ms
// (negative penv + pattack), + a short high-passed 909 click.
const kickVoice = (pat, k, loopLevel) => pat
  .note(drums.kick.tune)
  .penv(drums.kick.punch.mul(-1))
  .pattack(0.04)
  .decay(drums.kick.decay)
  .sustain(0)
  .gain(drums.kick.vol.mul(onDrums).mul(tlOr(k, loopLevel)).mul(kgap))

$: kickVoice(s('sine*4'), 'kick', pure(1))

// builds: extra offbeat kicks (8ths) in the last two bars of 8
$: kickVoice(s('<~ ~ ~ ~ ~ ~ [~ sine]*4 [~ sine]*4>'), 'kick8', pure(0))

$: s('bd*4')
  .bank('RolandTR909')
  .hpf(2500)
  .clip(0.15)
  .gain(drums.kick.click.mul(onDrums).mul(tlOr('kick', pure(1))).mul(kgap))

// ================= PERCUSSION =================
// hats: 16ths, accents on a 7-step cycle that drifts against the bar; the high-pass
// opens and closes on its own 20-bar triangle
$: s('hh*16')
  .bank('RolandTR909')
  .hpf(drums.hats.hpf.mul(autoCurve('drums.hats.hpf')))
  .gain(drums.hats.vol.mul("{.3 .7 .5 .9 .4 .6 .35}%16").mul(onDrums).mul(tlOr('hats')))

// open hat on the offbeat; the 4th bar of each phrase gets a 16th pickup
$: s('<[~ oh]*4 [~ oh]*4 [~ oh]*4 [~ oh [~ oh] [oh oh]]>')
  .bank('RolandTR909')
  .hpf(5000)
  .clip(1)
  .release(0.02)
  .gain(drums.ohat.vol.mul(onDrums).mul(tlOr('ohat')))

// insect chirps as ghost hats (random, density changes bar by bar)
$: s('insect*16')
  .n(irand(3))
  .degradeBy("<0.65 0.55 0.7 0.5 0.75 0.6 0.65 0.4>")
  .hpf(3000)
  .clip(1)
  .pan(rand)
  .gain(drums.insect.vol.mul(onDrums).mul(tlOr('insect', pure(0.5))))

// bubble pops, random pitch and position
$: s('bubble*16')
  .n(irand(8))
  .degradeBy("<0.72 0.8 0.65 0.78>")
  .speed("<1 1.25 0.8 1.5>")
  .hpf(200)
  .pan(rand)
  .gain(drums.bubble.vol.mul(onDrums).mul(tlOr('bubble', pure(0))))

// tabla ticks: 5-step cycle against 16 steps (phasing, never the same bar twice)
$: n("{9 11 18 3 ~}%16")
  .s('tabla')
  .clip(1.5)
  .release(0.02)
  .gain(drums.tabla.vol.mul(onDrums).mul(tlOr('tabla')))

// low tabla hits, a different arrangement every bar of the phrase
$: n("<[~ ~ 24 ~ ~ 21 ~ ~ ~ ~ 24 ~ ~ ~ 19 ~] [~ ~ 24 ~ ~ ~ 21 ~ ~ ~ 24 ~ 19 ~ ~ ~] [~ ~ 24 ~ ~ 21 ~ ~ ~ ~ 24 ~ ~ ~ 19 ~] [~ 24 ~ ~ ~ 21 ~ 24 ~ ~ 24 ~ ~ 19 ~ 21]>")
  .s('tabla')
  .clip(3)
  .release(0.05)
  .gain(drums.drum.vol.mul(onDrums).mul(tlOr('drum')))

// metal ticks: another 5-step cycle, panning back and forth
$: n("{0 ~ 4 ~ 8}%16")
  .s('metal')
  .clip(0.8)
  .hpf(2500)
  .pan(sine.range(0.15, 0.85).slow(3))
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

// ---- fill content (bar 8 of an 8-bar block) ----
// tabla roll
$: n("<~ ~ ~ ~ ~ ~ ~ [9*4 11*4 18*8]>")
  .s('tabla')
  .clip(1)
  .release(0.02)
  .gain(drums.tabla.vol.mul(0.9).mul(onDrums).mul(fillAmt))

// hat burst, 32nds growing louder
$: s('<~ ~ ~ ~ ~ ~ ~ hh*32>')
  .bank('RolandTR909')
  .hpf(7000)
  .gain(drums.hats.vol.mul(saw.range(0.3, 1)).mul(onDrums).mul(fillAmt))

// noise impact: swells up through the fill bar (slow amplitude attack + a rising high-pass)
$: s('<~ ~ ~ ~ ~ ~ ~ white>')
  .attack(0.9)
  .release(0.05)
  .hpf(400)
  .hpenv(6)
  .hpa(0.9)
  .gain(lead.sweep.vol.mul(onLead).mul(fillAmt))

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
  .lpq(low.bass.res.mul(autoCurve('low.bass.res')))
  .lpenv(3)
  .lpd(0.09)
  .fm(low.bass.fm.mul(autoCurve('low.bass.fm')))
  .fmh(1)
  .distort(low.bass.drive)
  .gain(low.bass.vol.mul(0.5).mul(onLow).mul(isRiff(k)).mul(tlOr('bass')).mul(bgap))

$: bassVoice(bassRoll, 0)
$: bassVoice(bassTrip, 1)
$: bassVoice(bassSync, 2)
$: bassVoice(bassDeep, 3)

// ================= LEAD =================
// squelchy acid in G phrygian, 4-bar phrase; cutoff and resonance move on their own periods
$: note('<[g1 g1 g2 g1 ~ g1 g2 ab1 g1 g1 g2 g1 bb1 g1 g2 d2] [g1 g2 g1 g1 ab1 g2 ab1 f2 g1 g2 g1 g1 d2 bb1 ab1 g2] [g1 g1 g2 g1 ~ g1 g2 ab1 g1 g1 g2 g1 bb1 g1 g2 d2] [g1 g1 g2 g1 ab1 g1 g2 f2 g1 d2 d2 bb1 ab1 g1 f1 g1]>')
  .s('sawtooth')
  .clip(0.7)
  .lpf(lead.acid.cut.mul(autoCurve('lead.acid.cut')))
  .lpq(lead.acid.res.mul(autoCurve('lead.acid.res')))
  .lpenv(4)
  .lpd(0.15)
  .distort(0.4)
  .gain(lead.acid.vol.mul(0.5).mul(onLead).mul(tlOr('acid', pure(0))).mul(bgap))

// poly pluck: a 7-note motif (MIDI numbers) cycling over 16 steps; it takes 7 bars
// to realign. Octave jumps on bars 4 and 7 of each 8. FM pluck, dotted-8th echo, slow pan.
const polyVoice = (pat, sel) => pat
  .s('sine')
  .fm(lead.poly.fm.mul(autoCurve('lead.poly.fm')))
  .fmh(3)
  .fmdecay(0.12)
  .fmsustain(0)
  .decay(0.16)
  .sustain(0)
  .lpf(lead.poly.cut.mul(autoCurve('lead.poly.cut')))
  .delay(lead.poly.echo.mul(autoCurve('lead.poly.echo')))
  .delaytime((60 / BPM) * 0.75)
  .delayfeedback(0.45)
  .room(0.3)
  .pan(sine.range(0.25, 0.75).slow(5))
  .gain(lead.poly.vol.mul(0.5).mul(onLead).mul(sel).mul(tlOr('poly', pure(0.7))))

// A: the plain motif  G Ab D Db G F Bb
$: polyVoice(note("{55 56 62 61 67 65 58}%16").add(note("<0 0 0 12 0 0 -12 0>")), isMicro(0))

// B: MICROTONAL variant (no samples needed, fractional MIDI notes): Ab, Db, F and Bb
// pushed a quarter-tone, plus a slow pitch drift of `drift` semitones (12 bars per cycle)
$: polyVoice(note("{55 56.5 62 60.5 67 64.5 58.5}%16").add(note("<0 0 12 0 0 0 0 -12>")).add(note(sine.range(-1, 1).slow(12).mul(lead.poly.drift))), isMicro(1))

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
  .pan(sine.range(0.3, 0.7).slow(7))
  .gain(lead.bell.vol.mul(onLead).mul(tlOr('bell', pure(0))))

// FM glitch blips: short, high, sparse, random stereo position (no sweeping: not a siren)
$: note('g5 ~ ab5 ~ d6 ~ db5 g5 ~ f5 bb5 ~ d5 ~ g5 ab5')
  .s('sine')
  .fm(6)
  .fmh(1.5)
  .fmdecay(0.05)
  .fmsustain(0)
  .decay(0.06)
  .sustain(0)
  .degradeBy("<0.6 0.75 0.5 0.8>")
  .delay(0.5)
  .delaytime((60 / BPM) * 0.75)
  .delayfeedback(0.55)
  .pan(rand)
  .gain(lead.blip.vol.mul(onLead).mul(tlOr('blip', pure(0))))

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
