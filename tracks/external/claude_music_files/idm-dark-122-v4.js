// ============================================================
//  ASHEN CODE v4 · dark IDM · 122 BPM · atonal / microtonal
//  144 bars (~4:43). Broken beats (8 different kick bars, 8 snare bars, shifted
//  against each other), polymetric ticks (7/5-step cycles), a 7-note ATONAL cell with
//  quarter-tones that is inverted / reversed / shifted from section to section (so the
//  material is always the same family, never random), beating drones, sub notes on
//  tritone/semitone intervals. MICRO-EVENTS: 32nd ticks, noise bursts, chopped
//  sample grains, tiny sine pings from a quarter-tone pool, ply-stutters.
//  Dark: low filters, long reverbs, FM with an inharmonic ratio.
//  v2: BEAST growl bass (FM + vibrato wobble + filter sweep on every note, appears
//  on some bars only), abstract acid bass, rumble, 8-bar sub with slips, and a
//  FLOATING 303 (12 steps/bar against an 11-step cycle, slides, per-note accent depth,
//  cutoff + resonance moving on their own periods) laid through the clicks.
//  v3: no more 'meow / pew': the filter envelopes are now small and slow (env in
//  octaves, dec in seconds), the cutoff never drops to inaudible values, the
//  amplitude ADSR has no pluck blip, pitch slips are gentle (acid.slide), and the
//  growl sits an octave lower (G1). Every voice has env / dec knobs.
//  v4: `snap` slider on both acid voices (0 = the soft, sax-like attack, 1 = a sharp
//  acid pluck: instant attack, fast amplitude decay, deeper and quicker filter sweep).
//  Anti-mud: the low voices TAKE TURNS (growl, abstract acid bass and FM bass/sub never
//  sound on the same bar), every kick ducks the low orbit (sidechain), pads / cell / acid
//  are high-passed out of the bass range, and the bass layers carry no reverb.
// ============================================================
const BPM = 122
setcps(BPM / 60 / 4)

const verb = slider(0.3, 0, 1, 0.01)

// @switches song=loop,song variant=A,inverted,retro,shifted
const song = slider(1, 0, 1, 1)
const variant = slider(0, 0, 3, 1)

// @mutes muteDrums,muteLow,muteLead
const muteDrums = slider(0, 0, 1, 1)
const muteLow = slider(0, 0, 1, 1)
const muteLead = slider(0, 0, 1, 1)

// @scenes {"sharp":{"lead.acid.snap":0.8,"low.abass.snap":0.8},"clean":{"lead.cell.fm":2,"drums.micro.vol":0.1,"drums.burst.vol":0.1,"low.growl.drive":0.5,"low.growl.env":1},"dark":{"lead.cell.fm":6,"low.bass.fm":3},"insane":{"lead.cell.fm":10,"low.bass.fm":5,"drums.micro.vol":0.35,"drums.burst.vol":0.35,"drums.snare.stutter":2,"low.growl.drive":2.5,"low.growl.fm":16,"low.growl.env":3,"lead.acid.res":14,"lead.acid.env":1.5}}

const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Soft Kick',
      mute: 'muteDrums',
      vol: slider(0.8, 0, 1.5, 0.01),
      tune: slider(36, 24, 48, 0.1),
      punch: slider(20, 4, 40, 0.5),
      decay: slider(0.14, 0.05, 0.5, 0.01),
    },
    thud: {
      name: 'Sample Thud',
      mute: 'muteDrums',
      vol: slider(0.5, 0, 1, 0.01),
    },
    snare: {
      name: 'Noise Snare',
      mute: 'muteDrums',
      vol: slider(0.45, 0, 1, 0.01),
      cut: slider(4500, 800, 12000, 100),
      stutter: slider(1, 0, 3, 1),
    },
    tick: {
      name: 'Ticks (7/5-step)',
      mute: 'muteDrums',
      vol: slider(0.3, 0, 1, 0.01),
      hpf: slider(5000, 500, 12000, 100),
    },
    ghost: {
      name: 'Ghost Clicks',
      mute: 'muteDrums',
      vol: slider(0.25, 0, 1, 0.01),
    },
    perc: {
      name: 'Tink (quarter-tone)',
      mute: 'muteDrums',
      vol: slider(0.35, 0, 1, 0.01),
    },
    glass: {
      name: 'Glass / Bottle',
      mute: 'muteDrums',
      vol: slider(0.3, 0, 1, 0.01),
    },
    grain: {
      name: 'Sample Grains',
      mute: 'muteDrums',
      vol: slider(0.3, 0, 1, 0.01),
    },
    micro: {
      name: 'Micro Ticks (32nd)',
      mute: 'muteDrums',
      vol: slider(0.22, 0, 1, 0.01),
    },
    burst: {
      name: 'Noise Bursts',
      mute: 'muteDrums',
      vol: slider(0.2, 0, 1, 0.01),
    },
  },
  low: {
    name: 'Low',
    sub: {
      name: 'Sub + Sidechain',
      mute: 'muteLow',
      vol: slider(0.6, 0, 1, 0.01),
      duck: slider(0.7, 0, 1, 0.01),
      duckatt: slider(0.14, 0.02, 0.6, 0.01),
    },
    bass: {
      name: 'FM Bass',
      mute: 'muteLow',
      vol: slider(0.5, 0, 1, 0.01),
      cut: slider(1600, 80, 6000, 10),
      fm: slider(3, 0, 8, 0.1),
    },
    growl: {
      name: 'Beast Growl',
      mute: 'muteLow',
      vol: slider(0.5, 0, 1, 0.01),
      cut: slider(300, 60, 4000, 10),
      res: slider(2, 0, 20, 0.5),
      fm: slider(12, 0, 16, 0.1),
      drive: slider(1.2, 0, 6, 0.1),
      sub: slider(1, 0, 1, 0.01),
      env: slider(2, 0, 5, 0.1),
      dec: slider(0.35, 0.05, 1.5, 0.01),
      wob: slider(0.3, 0, 1, 0.05),
      reg: slider(0, -12, 12, 12),
    },
    abass: {
      name: 'Abstract Acid Bass',
      mute: 'muteLow',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(500, 60, 6000, 10),
      res: slider(10, 0, 25, 0.5),
      env: slider(1.2, 0, 5, 0.1),
      dec: slider(0.4, 0.05, 1.5, 0.01),
      snap: slider(0, 0, 1, 0.01),
      reg: slider(0, -12, 12, 12),
    },
    rumble: {
      name: 'Rumble',
      mute: 'muteLow',
      vol: slider(0.35, 0, 1, 0.01),
    },
  },
  lead: {
    name: 'Lead',
    cell: {
      name: 'Atonal Cell',
      mute: 'muteLead',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(7000, 200, 12000, 100),
      fm: slider(6, 0, 12, 0.1),
      echo: slider(0.6, 0, 0.95, 0.01),
    },
    acid: {
      name: 'Floating 303',
      mute: 'muteLead',
      vol: slider(0.3, 0, 1, 0.01),
      cut: slider(900, 80, 8000, 10),
      res: slider(6, 0, 25, 0.5),
      env: slider(0.6, 0, 5, 0.1),
      dec: slider(0.5, 0.05, 1.5, 0.01),
      slide: slider(0.3, 0, 3, 0.05),
      snap: slider(0, 0, 1, 0.01),
      reg: slider(0, -12, 12, 12),
    },
    pad: {
      name: 'Beating Drone',
      mute: 'muteLead',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(2200, 80, 8000, 10),
    },
    blip: {
      name: 'Sine Pings',
      mute: 'muteLead',
      vol: slider(0.2, 0, 1, 0.01),
    },
    tex: {
      name: 'Crackle / Hiss',
      mute: 'muteLead',
      vol: slider(0.25, 0, 1, 0.01),
      cut: slider(8000, 300, 14000, 100),
    },
    swell: {
      name: 'Reverse Swell',
      mute: 'muteLead',
      vol: slider(0.3, 0, 1, 0.01),
    },
  },
}
const { drums, low, lead } = instruments

const TIMELINE = [
  { at: 0, len: 8, name: 'DUST', values: { kick: 0, thud: 0, half: 0, snare: 0, tick: 0, ghost: 0, perc: 0, glass: 0, grain: 0.4, micro: 0.6, burst: 0, stutter: 0, sub: 0, bass: 0, growl: 0, abass: 0, acid: 0, rumble: 0.4, cell: 0, var: 0, pad: 1, blip: 0.6, tex: 1, swell: 0 } },
  { at: 8, len: 8, name: 'SEED', values: { kick: 0, thud: 0, half: 0, snare: 0, tick: 0, ghost: 0.6, perc: 1, glass: 0, grain: 0, micro: 0.8, burst: 0, stutter: 0, sub: 0.5, bass: 0, growl: 0, abass: 0, acid: 0.3, rumble: 0.6, cell: 0, var: 0, pad: 1, blip: 1, tex: 1, swell: 0 } },
  { at: 16, len: 16, name: 'FRAME', values: { kick: 1, thud: 0, half: 0, snare: 0.8, tick: 1, ghost: 0.6, perc: 0.6, glass: 0, grain: 0, micro: 0, burst: 0, stutter: 0, sub: 1, bass: 0, growl: 0, abass: 0, acid: 0.5, rumble: 0.5, cell: 0.7, var: 0, pad: 0.6, blip: 0.5, tex: 0.5, swell: 0 } },
  { at: 32, len: 16, name: 'SHIFT', values: { kick: 1, thud: 0.6, half: 0, snare: 1, tick: 1, ghost: 1, perc: 1, glass: 1, grain: 0, micro: 0.6, burst: 0.5, stutter: 0.5, sub: 1, bass: 1, growl: 0, abass: 1, acid: 0.6, rumble: 0.5, cell: 1, var: 1, pad: 0, blip: 0, tex: 0.5, swell: 0 } },
  { at: 48, len: 8, name: 'DISSOLVE', values: { kick: 0, thud: 0, half: 0, snare: 0, tick: 0, ghost: 0, perc: 0.6, glass: 1, grain: 1, micro: 1, burst: 0, stutter: 0, sub: 0, bass: 0, growl: 0, abass: 0, acid: 0.5, rumble: 1, cell: 0.4, var: 2, pad: 1, blip: 1, tex: 1, swell: 1 } },
  { at: 56, len: 16, name: 'MOTOR', values: { kick: 1, thud: 1, half: 0, snare: 1, tick: 1, ghost: 1, perc: 0, glass: 0.6, grain: 0, micro: 1, burst: 1, stutter: 1, sub: 1, bass: 1, growl: 1, abass: 0, acid: 0.5, rumble: 0.5, cell: 1, var: 2, pad: 0.3, blip: 0, tex: 0, swell: 0 } },
  { at: 72, len: 16, name: 'HALF', values: { kick: 0, thud: 0, half: 1, snare: 0, tick: 0.5, ghost: 0, perc: 1, glass: 1, grain: 0.5, micro: 0, burst: 0, stutter: 0, sub: 1, bass: 0, growl: 1, abass: 0.6, acid: 0.6, rumble: 0.7, cell: 1, var: 3, pad: 1, blip: 0.6, tex: 0.5, swell: 0 } },
  { at: 88, len: 16, name: 'FRACTURE', values: { kick: 0.6, thud: 0, half: 0, snare: 0.6, tick: 1, ghost: 1, perc: 1, glass: 1, grain: 1, micro: 1, burst: 1, stutter: 1, sub: 0, bass: 0.6, growl: 0.6, abass: 1, acid: 1, rumble: 0, cell: 0.7, var: 1, pad: 0, blip: 1, tex: 0, swell: 0 } },
  { at: 104, len: 16, name: 'RETURN', values: { kick: 1, thud: 0.4, half: 0, snare: 1, tick: 1, ghost: 0.6, perc: 0.8, glass: 0.6, grain: 0, micro: 0, burst: 0, stutter: 0.3, sub: 1, bass: 1, growl: 0.7, abass: 0.5, acid: 0.6, rumble: 0.4, cell: 1, var: 0, pad: 1, blip: 0.5, tex: 0.5, swell: 0 } },
  { at: 120, len: 8, name: 'TURN', values: { kick: 1, thud: 0.6, half: 0, snare: 1, tick: 1, ghost: 0, perc: 1, glass: 1, grain: 1, micro: 0.8, burst: 0, stutter: 0, sub: 1, bass: 1, growl: 1, abass: 0.6, acid: 1, rumble: 0, cell: 1, var: 3, pad: 1, blip: 0.6, tex: 0, swell: 1 } },
  { at: 128, len: 8, name: 'ASH', values: { kick: 0.6, thud: 0, half: 0, snare: 0, tick: 0.5, ghost: 0, perc: 0.4, glass: 0, grain: 0.6, micro: 0.6, burst: 0, stutter: 0, sub: 0.4, bass: 0, growl: 0, abass: 0, acid: 0.5, rumble: 1, cell: 0.6, var: 2, pad: 1, blip: 0.6, tex: 1, swell: 0 } },
  { at: 136, len: 8, name: 'END', values: { kick: 0, thud: 0, half: 0, snare: 0, tick: 0, ghost: 0, perc: 0, glass: 0, grain: 0.3, micro: 0.3, burst: 0, stutter: 0, sub: 0, bass: 0, growl: 0, abass: 0, acid: 0, rumble: 0.5, cell: 0, var: 0, pad: 1, blip: 0.4, tex: 1, swell: 0 } },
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
const isVar = (n) => tlCurve('var').mul(songGate).add(variant.mul(loopGate)).fmap((v) => (Math.round(v) === n ? 1 : 0))

// ---------- KNOB AUTOMATION ----------
// multipliers on the slider value (= the PEAK), exponential ramps. Each section
// starts low and each knob moves on its own period (the half-period differs per knob).
const AUTOMATION = [
  { path: 'lead.pad.cut', points: [[0, 0.05], [7, 0.4], [8, 0.15], [12, 0.5], [15, 0.203], [16, 0.2], [24, 0.5], [31, 0.224], [32, 0.2], [47, 0.2], [48, 0.1], [55, 1], [56, 0.15], [71, 0.15], [72, 0.3], [76, 0.9], [80, 0.3], [84, 0.9], [87, 0.395], [88, 0.15], [103, 0.15], [104, 0.2], [112, 0.7], [119, 0.234], [120, 0.3], [127, 1], [128, 0.8], [135, 0.2], [136, 0.2], [143, 0.04], [144, 0.04]] },
  { path: 'low.bass.cut', points: [[0, 0.06], [7, 0.06], [8, 0.06], [15, 0.06], [16, 0.08], [20, 0.4], [24, 0.08], [28, 0.4], [31, 0.12], [32, 0.1], [35, 0.6], [38, 0.1], [41, 0.6], [44, 0.1], [47, 0.6], [48, 0.06], [55, 0.06], [56, 0.12], [62, 0.8], [68, 0.12], [71, 0.31], [72, 0.06], [87, 0.06], [88, 0.1], [91, 0.7], [94, 0.1], [97, 0.7], [100, 0.1], [103, 0.7], [104, 0.1], [108, 0.5], [112, 0.1], [116, 0.5], [119, 0.15], [120, 0.1], [127, 1], [128, 0.06], [135, 0.06], [136, 0.06], [143, 0.06], [144, 0.06]] },
  { path: 'low.bass.fm', points: [[0, 0.1], [7, 0.1], [8, 0.1], [15, 0.1], [16, 0.1], [21, 0.6], [26, 0.1], [31, 0.6], [32, 0.2], [36, 0.9], [40, 0.2], [44, 0.9], [47, 0.291], [48, 0.1], [55, 0.1], [56, 0.2], [61, 1], [66, 0.2], [71, 1], [72, 0.1], [87, 0.1], [88, 0.3], [91, 1], [94, 0.3], [97, 1], [100, 0.3], [103, 1], [104, 0.1], [110, 0.5], [116, 0.1], [119, 0.224], [120, 0.2], [127, 1], [128, 0.1], [135, 0.1], [136, 0.1], [143, 0.1], [144, 0.1]] },
  { path: 'lead.cell.cut', points: [[0, 0.05], [7, 0.05], [8, 0.05], [15, 0.05], [16, 0.1], [31, 0.5], [32, 0.15], [36, 0.8], [40, 0.15], [44, 0.8], [47, 0.228], [48, 0.05], [55, 0.4], [56, 0.2], [62, 1], [68, 0.2], [71, 0.447], [72, 0.1], [80, 0.6], [87, 0.125], [88, 0.2], [91, 1], [94, 0.2], [97, 1], [100, 0.2], [103, 1], [104, 0.15], [112, 0.8], [119, 0.185], [120, 0.2], [127, 1], [128, 0.6], [135, 0.1], [136, 0.05], [143, 0.05], [144, 0.05]] },
  { path: 'lead.cell.fm', points: [[0, 0.3], [7, 0.3], [8, 0.3], [15, 0.3], [16, 0.4], [31, 0.4], [32, 0.3], [37, 1], [42, 0.3], [47, 1], [48, 0.2], [55, 0.6], [56, 0.4], [60, 1], [64, 0.4], [68, 1], [71, 0.503], [72, 0.2], [80, 0.7], [87, 0.234], [88, 0.3], [93, 1], [98, 0.3], [103, 1], [104, 0.3], [111, 0.9], [118, 0.3], [119, 0.351], [120, 0.3], [127, 1], [128, 0.6], [135, 0.2], [136, 0.3], [143, 0.3], [144, 0.3]] },
  { path: 'lead.cell.echo', points: [[0, 0.3], [7, 0.3], [8, 0.3], [15, 0.3], [16, 0.3], [31, 0.7], [32, 0.3], [38, 0.9], [44, 0.3], [47, 0.52], [48, 0.5], [55, 1], [56, 0.2], [61, 0.8], [66, 0.2], [71, 0.8], [72, 0.6], [87, 1], [88, 0.3], [92, 1], [96, 0.3], [100, 1], [103, 0.405], [104, 0.3], [111, 0.8], [118, 0.3], [119, 0.345], [120, 0.4], [127, 1], [128, 0.8], [135, 0.3], [136, 0.3], [143, 0.3], [144, 0.3]] },
  { path: 'lead.tex.cut', points: [[0, 0.1], [4, 0.5], [7, 0.15], [8, 0.2], [12, 0.6], [15, 0.263], [16, 0.3], [31, 0.3], [32, 0.2], [36, 0.7], [40, 0.2], [44, 0.7], [47, 0.274], [48, 0.2], [55, 0.9], [56, 0.3], [71, 0.3], [72, 0.2], [80, 0.6], [87, 0.229], [88, 0.2], [90, 0.9], [92, 0.2], [94, 0.9], [96, 0.2], [98, 0.9], [100, 0.2], [102, 0.9], [103, 0.424], [104, 0.3], [119, 0.3], [120, 0.3], [127, 0.8], [128, 0.8], [135, 0.2], [136, 0.3], [143, 0.05], [144, 0.05]] },
  { path: 'lead.acid.cut', points: [[0, 0.22], [7, 0.22], [8, 0.22], [15, 0.3], [16, 0.22], [22, 0.5], [28, 0.22], [31, 0.22], [32, 0.22], [37, 0.7], [42, 0.22], [47, 0.7], [48, 0.22], [52, 1], [55, 0.22], [56, 0.22], [63, 0.6], [70, 0.22], [71, 0.22], [72, 0.22], [80, 0.8], [87, 0.22], [88, 0.22], [91, 1], [94, 0.22], [97, 1], [100, 0.22], [103, 1], [104, 0.22], [113, 0.7], [119, 0.22], [120, 0.22], [127, 1], [128, 0.7], [135, 0.22], [136, 0.22], [143, 0.22], [144, 0.22]] },
  { path: 'lead.acid.res', points: [[0, 0.3], [7, 0.3], [8, 0.3], [15, 0.3], [16, 0.3], [21, 0.7], [26, 0.3], [31, 0.7], [32, 0.4], [36, 0.9], [40, 0.4], [44, 0.9], [47, 0.49], [48, 0.3], [51, 1], [54, 0.3], [55, 0.448], [56, 0.3], [62, 0.8], [68, 0.3], [71, 0.49], [72, 0.4], [79, 1], [86, 0.4], [87, 0.456], [88, 0.4], [90, 1], [92, 0.4], [94, 1], [96, 0.4], [98, 1], [100, 0.4], [102, 1], [103, 0.632], [104, 0.3], [112, 0.8], [119, 0.339], [120, 0.4], [127, 1], [128, 0.8], [135, 0.3], [136, 0.3], [143, 0.3], [144, 0.3]] },
  { path: 'low.growl.cut', points: [[0, 0.3], [7, 0.3], [8, 0.3], [15, 0.3], [16, 0.3], [31, 0.3], [32, 0.3], [47, 0.3], [48, 0.3], [55, 0.3], [56, 0.3], [59, 0.9], [62, 0.3], [65, 0.9], [68, 0.3], [71, 0.9], [72, 0.3], [76, 1], [80, 0.3], [84, 1], [87, 0.3], [88, 0.3], [91, 1], [94, 0.3], [97, 1], [100, 0.3], [103, 1], [104, 0.3], [109, 0.8], [114, 0.3], [119, 0.8], [120, 0.3], [127, 1], [128, 0.3], [135, 0.3], [136, 0.3], [143, 0.3], [144, 0.3]] },
  { path: 'low.growl.fm', points: [[0, 0.3], [7, 0.3], [8, 0.3], [15, 0.3], [16, 0.3], [31, 0.3], [32, 0.3], [47, 0.3], [48, 0.3], [55, 0.3], [56, 0.3], [60, 1], [64, 0.3], [68, 1], [71, 0.405], [72, 0.4], [78, 1], [84, 0.4], [87, 0.632], [88, 0.3], [90, 1], [92, 0.3], [94, 1], [96, 0.3], [98, 1], [100, 0.3], [102, 1], [103, 0.548], [104, 0.3], [109, 0.9], [114, 0.3], [119, 0.9], [120, 0.3], [127, 1], [128, 0.3], [135, 0.3], [136, 0.3], [143, 0.3], [144, 0.3]] },
  { path: 'low.abass.cut', points: [[0, 0.25], [7, 0.25], [8, 0.25], [15, 0.25], [16, 0.25], [31, 0.25], [32, 0.25], [36, 0.7], [40, 0.25], [44, 0.7], [47, 0.25], [48, 0.25], [55, 0.25], [56, 0.25], [71, 0.25], [72, 0.25], [77, 0.6], [82, 0.25], [87, 0.6], [88, 0.25], [91, 1], [94, 0.25], [97, 1], [100, 0.25], [103, 1], [104, 0.25], [110, 0.6], [116, 0.25], [119, 0.25], [120, 0.25], [127, 0.8], [128, 0.25], [135, 0.25], [136, 0.25], [143, 0.25], [144, 0.25]] },
  { path: 'low.abass.res', points: [[0, 0.4], [7, 0.4], [8, 0.4], [15, 0.4], [16, 0.4], [31, 0.4], [32, 0.4], [35, 1], [38, 0.4], [41, 1], [44, 0.4], [47, 1], [48, 0.4], [55, 0.4], [56, 0.4], [71, 0.4], [72, 0.4], [76, 0.9], [80, 0.4], [84, 0.9], [87, 0.49], [88, 0.5], [90, 1], [92, 0.5], [94, 1], [96, 0.5], [98, 1], [100, 0.5], [102, 1], [103, 0.707], [104, 0.4], [109, 0.9], [114, 0.4], [119, 0.9], [120, 0.4], [127, 1], [128, 0.4], [135, 0.4], [136, 0.4], [143, 0.4], [144, 0.4]] },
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

// sidechain: every kick ducks orbit 2 (all the low voices live there). Guarded, so an older
// Strudel without duckorbit simply skips it instead of throwing.
const sidechain = (p) => (typeof p.duckorbit === 'function'
  ? p.duckorbit(2).duckattack(low.sub.duckatt).duckdepth(low.sub.duck)
  : p)

// ---------- microtonal helpers (no samples needed) ----------
// speed ratios in QUARTER-TONE steps, one octave down to one octave up
const qspeed = irand(24).fmap((k) => Math.pow(2, (k - 12) / 24))
// pitch pool for pings (MIDI, quarter-tones included)
const pingPool = irand(8).fmap((i) => [72, 72.5, 75, 78.5, 79, 81, 84.5, 85][i])
const tickN = irand(6).fmap((i) => [1, 2, 4, 5, 6, 7][i])

// ================= BROKEN BEAT =================
// 8 different kick bars and 8 different snare bars; the snare list is not aligned
// with the kick list in meaning (backbeat moves), so no two bars feel the same.
const kickV = (pat, k, loopLevel) => sidechain(pat
  .note(drums.kick.tune)
  .penv(drums.kick.punch.mul(-1))
  .pattack(0.03)
  .decay(drums.kick.decay)
  .sustain(0)
  .gain(drums.kick.vol.mul(onDrums).mul(tlOr(k, loopLevel))))

$: kickV(s("<[sine ~ ~ ~ ~ ~ sine ~ ~ ~ sine ~ ~ ~ ~ ~] [sine ~ ~ sine ~ ~ ~ ~ sine ~ ~ ~ ~ sine ~ ~] [sine ~ ~ ~ ~ sine ~ ~ ~ ~ sine ~ sine ~ ~ ~] [sine ~ sine ~ ~ ~ ~ sine ~ ~ ~ ~ sine ~ ~ sine] [sine ~ ~ ~ ~ ~ sine ~ ~ sine ~ ~ ~ ~ sine ~] [sine ~ ~ sine ~ ~ ~ ~ ~ ~ sine ~ ~ ~ sine ~] [sine ~ ~ ~ sine ~ ~ ~ ~ sine ~ sine ~ ~ ~ ~] [sine ~ ~ sine ~ sine ~ ~ ~ ~ ~ ~ sine ~ sine ~]>"), 'kick', pure(1))

// half-time reinterpretation (HALF section)
$: kickV(s("<[sine ~ ~ ~ ~ ~ ~ ~ ~ ~ sine ~ ~ ~ ~ ~] [sine ~ ~ ~ ~ ~ ~ sine ~ ~ ~ ~ ~ ~ ~ ~] [sine ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ sine ~ ~ ~ ~] [sine ~ ~ ~ ~ ~ ~ ~ ~ sine ~ ~ ~ ~ ~ ~]>"), 'half', pure(0))

// sample thud: kick positions rotated by 3 bars (cross-rhythm against the synth kick)
$: sidechain(s("<[dr_few:6 ~ dr_few:6 ~ ~ ~ ~ dr_few:6 ~ ~ ~ ~ dr_few:6 ~ ~ dr_few:6] [dr_few:6 ~ ~ ~ ~ ~ dr_few:6 ~ ~ dr_few:6 ~ ~ ~ ~ dr_few:6 ~] [dr_few:6 ~ ~ dr_few:6 ~ ~ ~ ~ ~ ~ dr_few:6 ~ ~ ~ dr_few:6 ~] [dr_few:6 ~ ~ ~ dr_few:6 ~ ~ ~ ~ dr_few:6 ~ dr_few:6 ~ ~ ~ ~] [dr_few:6 ~ ~ dr_few:6 ~ dr_few:6 ~ ~ ~ ~ ~ ~ dr_few:6 ~ dr_few:6 ~] [dr_few:6 ~ ~ ~ ~ ~ dr_few:6 ~ ~ ~ dr_few:6 ~ ~ ~ ~ ~] [dr_few:6 ~ ~ dr_few:6 ~ ~ ~ ~ dr_few:6 ~ ~ ~ ~ dr_few:6 ~ ~] [dr_few:6 ~ ~ ~ ~ dr_few:6 ~ ~ ~ ~ dr_few:6 ~ dr_few:6 ~ ~ ~]>")
  .hpf(60)
  .lpf(700)
  .gain(drums.thud.vol.mul(onDrums).mul(tlOr('thud', pure(0)))))

// noise snare, brittle; in MOTOR / FRACTURE some hits are stuttered (ply)
$: s("<[~ ~ ~ ~ white ~ ~ ~ ~ ~ ~ ~ white ~ ~ white] [~ ~ ~ ~ white ~ ~ ~ ~ ~ ~ white ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ white ~ ~ ~ ~ ~ white ~ ~ ~] [~ ~ ~ ~ white ~ ~ white ~ ~ ~ ~ ~ ~ white ~] [~ ~ ~ ~ white ~ ~ ~ ~ white ~ ~ ~ ~ ~ ~] [~ ~ white ~ ~ ~ ~ ~ white ~ ~ ~ ~ white ~ ~] [~ ~ ~ ~ white ~ ~ ~ ~ ~ ~ ~ white ~ white ~] [~ ~ ~ white ~ ~ ~ ~ white ~ ~ ~ ~ ~ white ~]>")
  .decay(0.08)
  .sustain(0)
  .hpf(400)
  .bpf(drums.snare.cut)
  .bpq(1.2)
  .ply(tlOr('stutter', pure(0)).mul("<0 0 0 0 0 0 1 2>").mul(drums.snare.stutter).add(1).fmap(Math.round))
  .gain(drums.snare.vol.mul(onDrums).mul(tlOr('snare')))

$: s("<[~ ~ ~ ~ ~ ~ ~ ~ white ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ white ~ ~ ~ ~ ~ white ~] [~ ~ ~ ~ ~ ~ ~ ~ white ~ ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ ~ ~ ~ ~ ~ white ~ ~ ~ ~ ~ ~]>")
  .decay(0.12)
  .sustain(0)
  .hpf(300)
  .bpf(drums.snare.cut)
  .bpq(1.2)
  .room(0.4)
  .gain(drums.snare.vol.mul(1.1).mul(onDrums).mul(tlOr('half', pure(0))))

// ================= TICKS & GHOSTS (polymetric) =================
// 7-step cycle of digital ticks drifting against the bar, random sample, random pan
$: s("{procshort ~ procshort procshort ~ procshort ~}%16")
  .n(tickN)
  .hpf(drums.tick.hpf)
  .pan(rand)
  .gain(drums.tick.vol.mul("{.5 1 .6 .8 .4}%16").mul(onDrums).mul(tlOr('tick')))

// 5-step cycle of glitch hat ticks
$: s("{glitch ~ glitch glitch ~}%16")
  .n(3)
  .pan(rand)
  .gain(drums.tick.vol.mul(0.8).mul(onDrums).mul(tlOr('tick')))

// ghost clicks: random density that changes every bar
$: s("click*16")
  .n(irand(4))
  .degradeBy("<0.7 0.6 0.8 0.5 0.75 0.65 0.85 0.55>")
  .speed(qspeed)
  .pan(rand)
  .gain(drums.ghost.vol.mul(onDrums).mul(tlOr('ghost')))

// ================= PITCHED PERCUSSION (quarter-tone speeds) =================
$: s("<tink(5,16) tink(3,8,2) tink(7,16,3) tink(5,16,5)>")
  .n(irand(5))
  .speed(qspeed)
  .pan(rand)
  .room(0.5)
  .gain(drums.perc.vol.mul(onDrums).mul(tlOr('perc')))

$: s("<bottle(3,8) glasstap(5,16,2) bottle(7,16,1) glasstap(3,8,3)>")
  .n(irand(3))
  .speed(qspeed)
  .pan(rand)
  .room(0.4)
  .gain(drums.glass.vol.mul(onDrums).mul(tlOr('glass')))

// ================= MICRO-EVENTS =================
// sample grains: one tink chopped into 16 grains per bar, each with its own pan
$: s("<tink:0 tink:2 tink:1 tink:3>")
  .chop(16)
  .speed(0.75)
  .pan(rand)
  .room(0.4)
  .gain(drums.grain.vol.mul(onDrums).mul(tlOr('grain')))

// 32nd-note digital ticks, very sparse, random sample / pitch / position
$: s("procshort*32")
  .n(tickN)
  .degradeBy("<0.9 0.85 0.92 0.8 0.88 0.93 0.86 0.75>")
  .speed(qspeed)
  .hpf(2000)
  .pan(rand)
  .gain(drums.micro.vol.mul(onDrums).mul(tlOr('micro')))

// noise bursts, a few ms long, random band
$: s("white*16")
  .decay(0.012)
  .sustain(0)
  .bpf(rand.range(800, 9000))
  .bpq(4)
  .degradeBy("<0.9 0.85 0.92 0.88>")
  .pan(rand)
  .gain(drums.burst.vol.mul(onDrums).mul(tlOr('burst')))

// tiny sine pings from the quarter-tone pool, with a long echo
$: s("sine*32")
  .note(pingPool)
  .decay(0.015)
  .sustain(0)
  .degradeBy("<0.93 0.9 0.95 0.88>")
  .delay(0.4)
  .delaytime((60 / BPM) * 0.75)
  .delayfeedback(0.5)
  .pan(rand)
  .gain(lead.blip.vol.mul(onLead).mul(tlOr('blip')))

// ================= LOW =================
// ---- low-end traffic control ----
// growl and abstract acid bass never share a bar; the sub and the FM bass step aside
// on every bar where either of them speaks (proportionally to its timeline level)
const growlMask = "<1 0 0 1 0 1 1 0>"
const abassMask = "<0 1 0 0 1 0 0 1>"
const growlBar = growlMask.mul(tlOr('growl', pure(0)))
const abassBar = abassMask.mul(tlOr('abass', pure(0)))
const lowRoom = growlBar.add(abassBar).fmap((v) => Math.max(0, 1 - 1.6 * v))

// sub: 8 bars of notes on semitone / tritone / quarter-tone intervals (G1 and its neighbours),
// some with a small pitch dip (slip) for movement from below
$: note("<[31 _ _ _ _ _ ~ ~ 30.5 _ _ ~ ~ ~ 36 _] [31 _ _ _ ~ ~ ~ ~ ~ ~ 36 _ _ _ ~ ~] [~ ~ 31 _ _ _ _ _ ~ ~ ~ ~ 30.5 _ _ _] [31 _ _ ~ ~ 36 _ _ _ ~ ~ ~ 37.5 _ _ _] [31 _ _ _ _ _ _ _ 32 _ _ _ 30.5 _ _ _] [~ ~ ~ ~ 31 _ _ _ 36 _ ~ ~ 31 _ 30 _] [31 31 ~ ~ ~ ~ 37 _ _ _ _ _ 31 _ _ _] [30.5 _ _ _ _ _ _ _ 31 _ _ _ 36 _ 37.5 _]>")
  .s('sine')
  .penv("<0 0 -0.5 0 0 -1 0 0>")
  .pattack(0.15)
  .decay(0.5)
  .sustain(0.3)
  .release(0.1)
  .orbit(2)
  .gain(low.sub.vol.mul(onLow).mul(lowRoom).mul(tlOr('sub', pure(0))))

// rumble: low-passed brown-noise pulses on the beat, density changes every bar
$: s("brown*4")
  .decay(0.35)
  .sustain(0)
  .lpf(120)
  .lpq(2)
  .degradeBy("<0.3 0.5 0.2 0.6>")
  .orbit(2)
  .gain(low.rumble.vol.mul(onLow).mul(tlOr('rumble', pure(0))))

// ===== BEAST: growl bass =====
// sawtooth, heavy FM whose ratio changes bar by bar, a 4.5 Hz pitch wobble, and a filter
// that opens over every note (lpenv + attack). It only speaks on some bars (mask).
$: note("<[31 _ _ _ _ _ _ _ ~ ~ ~ ~ 31 31 31 ~] [~ ~ ~ ~ 30.5 _ _ _ _ _ ~ ~ 36 _ ~ ~] [31 _ _ _ 37 _ _ _ ~ ~ ~ ~ ~ ~ 31 31] [~ ~ 31 _ _ _ _ _ _ _ _ _ 30.5 30.5 ~ ~]>")
  .add(note(low.growl.reg))
  .s('sawtooth')
  .attack(0.008)
  .decay(0.35)
  .sustain(0.75)
  .release(0.15)
  .fm(low.growl.fm.mul(autoCurve('low.growl.fm')))
  .fmh("<1 2 1.5 3 1 2 0.5 1>")
  .vib(4.5)
  .vibmod(low.growl.wob)
  .lpf(low.growl.cut.mul(autoCurve('low.growl.cut')))
  .lpq(low.growl.res)
  .lpenv(low.growl.env)
  .lpa(0.05)
  .lpd(low.growl.dec)
  .lps(0.25)
  .distort(low.growl.drive)
  .hpf(35)
  .orbit(2)
  .gain(low.growl.vol.mul(0.5).mul(growlMask).mul(onLow).mul(tlOr('growl', pure(0))))

// the animal's weight: a clean sine on the SAME pitch (G1 and its neighbours)
$: note("<[31 _ _ _ _ _ _ _ ~ ~ ~ ~ 31 31 31 ~] [~ ~ ~ ~ 30.5 _ _ _ _ _ ~ ~ 36 _ ~ ~] [31 _ _ _ 37 _ _ _ ~ ~ ~ ~ ~ ~ 31 31] [~ ~ 31 _ _ _ _ _ _ _ _ _ 30.5 30.5 ~ ~]>")
  .add(note(low.growl.reg))
  .s('sine')
  .attack(0.01)
  .decay(0.6)
  .sustain(0.6)
  .release(0.2)
  .orbit(2)
  .gain(low.growl.sub.mul(0.5).mul(growlMask).mul(onLow).mul(tlOr('growl', pure(0))))

// ===== abstract acid bass: 13-step cycle (shifts against the bar), squelch without the zap =====
$: note("{31 ~ 31 30.5 ~ 36 ~ 31 37.5 ~ 31 ~ 32}%16")
  .add(note("<0 0 0 5.5 0 -1 0 6>"))
  .add(note(low.abass.reg))
  .s('sawtooth')
  .attack(low.abass.snap.mul(-0.009).add(0.01))
  .decay(low.abass.snap.mul(-0.23).add(0.3))
  .sustain(low.abass.snap.mul(-0.4).add(0.7))
  .release(0.1)
  .clip(0.9)
  .lpf(low.abass.cut.mul(autoCurve('low.abass.cut')))
  .lpq(low.abass.res.mul(autoCurve('low.abass.res')))
  .lpenv(low.abass.env.mul(low.abass.snap.mul(3).add(1)).mul("{1 1.5 1 1.8}%16"))
  .lpa(low.abass.snap.mul(-0.019).add(0.02))
  .lpd(low.abass.dec.mul(low.abass.snap.mul(-0.7).add(1)))
  .lps(0.3)
  .distort(0.4)
  .hpf(40)
  .orbit(2)
  .gain(low.abass.vol.mul(0.5).mul(abassMask).mul(onLow).mul(tlOr('abass', pure(0))))

// FM bass: short mid-low stabs in the gaps of the beat, same atonal family
$: note("<[~ 43 ~ ~ 42.5 ~ ~ 43 ~ ~ 49 ~ ~ 43 ~ ~] [43 ~ ~ ~ ~ 49.5 ~ 43 ~ ~ ~ 42.5 ~ ~ 43 ~] [~ ~ 43 ~ ~ 43 ~ ~ 48.5 ~ ~ ~ 43 ~ 42.5 ~] [~ 43 ~ 49 ~ ~ ~ 43 ~ ~ 43 ~ ~ ~ 49 ~]>")
  .s('sawtooth')
  .clip(0.6)
  .lpf(low.bass.cut.mul(autoCurve('low.bass.cut')))
  .lpq(6)
  .fm(low.bass.fm.mul(autoCurve('low.bass.fm')))
  .fmh(1.414)
  .hpf(60)
  .orbit(2)
  .gain(low.bass.vol.mul(0.5).mul(onLow).mul(lowRoom).mul(tlOr('bass', pure(0))))

// ================= THE ATONAL CELL =================
// 7 notes (offsets 0 1 6 5.5 10 8.5 3 over G3): a semitone, a tritone, quarter-tones.
// A: plain  B: inversion  C: retrograde  D: shifted by 6.5 semitones (a tritone + a quarter).
// A 7-note cycle over 16 steps = it only realigns every 7 bars.
// Per-bar octave jumps and a half-step nudge keep it moving.
const cellVoice = (pat, k) => pat
  .add(note("<0 0 12 0 0 -12 0 0.5>"))
  .s('sine')
  .fm(lead.cell.fm.mul(autoCurve('lead.cell.fm')))
  .fmh(1.414)
  .fmdecay(0.1)
  .fmsustain(0)
  .decay(0.18)
  .sustain(0)
  .lpf(lead.cell.cut.mul(autoCurve('lead.cell.cut')))
  .delay(lead.cell.echo.mul(autoCurve('lead.cell.echo')))
  .delaytime((60 / BPM) * 0.75)
  .delayfeedback(0.5)
  .hpf(150)
  .room(0.4)
  .pan(sine.range(0.2, 0.8).slow(7))
  .gain(lead.cell.vol.mul(0.5).mul(onLead).mul(isVar(k)).mul(tlOr('cell', pure(0.7))))

$: cellVoice(note("{55 56 61 60.5 65 63.5 58}%16"), 0)
$: cellVoice(note("{67 66 61 61.5 57 58.5 64}%16"), 1)
$: cellVoice(note("{58 63.5 65 60.5 61 56 55}%16"), 2)
$: cellVoice(note("{61.5 62.5 67.5 67 71.5 70 64.5}%16"), 3)

// ===== FLOATING 303 =====
// Same atonal cell family (A / inverted / retro / shifted, over G2) but a different rhythm:
// 12 steps per bar (3 against 4) read from an 11-token cycle with rests, so the line
// only realigns every 11 bars. Slides (pitch dip into the note), a different filter-
// envelope depth on every note (accents), sparse by design (random drop-outs).
// Cutoff and resonance each move on their own period. Quiet enough not to turn into big beat.
const acidVoice = (pat, k) => pat
  .add(note(lead.acid.reg))
  .s('sawtooth')
  .attack(lead.acid.snap.mul(-0.011).add(0.012))
  .decay(lead.acid.snap.mul(-0.19).add(0.25))
  .sustain(lead.acid.snap.mul(-0.4).add(0.85))
  .release(0.1)
  .clip(1)
  .penv(lead.acid.slide.mul("{0 0 -1 0 -0.5 0 0 -1.5 0}%12"))
  .pattack(0.12)
  .lpf(lead.acid.cut.mul(autoCurve('lead.acid.cut')))
  .lpq(lead.acid.res.mul(autoCurve('lead.acid.res')))
  .lpenv(lead.acid.env.mul(lead.acid.snap.mul(3).add(1)).mul("{1 1.4 1 1.8 1.2}%12"))
  .lpa(lead.acid.snap.mul(-0.019).add(0.02))
  .lpd(lead.acid.dec.mul(lead.acid.snap.mul(-0.7).add(1)))
  .lps(0.35)
  .distort(0.3)
  .hpf(90)
  .degradeBy("<0.2 0.4 0.3 0.5 0.25 0.45 0.35 0.3>")
  .room(0.15)
  .pan(sine.range(0.3, 0.7).slow(9))
  .gain(lead.acid.vol.mul(0.5).mul("{1 .6 .85 1 .5 .7}%12").mul(onLead).mul(isVar(k)).mul(tlOr('acid', pure(0))))

$: acidVoice(note("{43 ~ 44 49 ~ 48.5 53 ~ 51.5 46 ~}%12"), 0)
$: acidVoice(note("{55 ~ 54 49 ~ 49.5 45 ~ 46.5 52 ~}%12"), 1)
$: acidVoice(note("{46 ~ 51.5 53 ~ 48.5 49 ~ 44 43 ~}%12"), 2)
$: acidVoice(note("{49.5 ~ 50.5 55.5 ~ 55 59.5 ~ 58 52.5 ~}%12"), 3)

// beating drone: pairs of saws a few cents apart (slow beating), slow vibrato, dark filter
$: note("<[43,43.2,49.5,55] [42.5,42.7,49,54.5] [43,43.25,48.5,54] [41,41.2,47,53.5]>")
  .slow(2)
  .s('sawtooth')
  .attack(0.6)
  .release(1.2)
  .clip(1)
  .vib(0.4)
  .vibmod(0.15)
  .lpf(lead.pad.cut.mul(autoCurve('lead.pad.cut')))
  .hpf(180)
  .room(0.8)
  .gain(lead.pad.vol.mul(0.3).mul(onLead).mul(tlOr('pad', pure(0))))

// ================= TEXTURE =================
// vinyl-like crackle and a very quiet hiss that is band-passed with a moving centre
$: s("crackle")
  .density(0.15)
  .hpf(1500)
  .gain(lead.tex.vol.mul(onLead).mul(tlOr('tex', pure(0))))

$: s("pink")
  .bpf(lead.tex.cut.mul(autoCurve('lead.tex.cut')))
  .bpq(3)
  .gain(lead.tex.vol.mul(0.15).mul(onLead).mul(tlOr('tex', pure(0))))

// reverse tink swell at the end of an 8-bar block
$: s("<~ ~ ~ ~ ~ ~ ~ tink:3>")
  .speed(-0.6)
  .room(0.7)
  .gain(lead.swell.vol.mul(onLead).mul(tlOr('swell', pure(0))))
