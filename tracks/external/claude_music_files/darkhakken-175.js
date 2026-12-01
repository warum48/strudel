// ============================================================
//  DARK HAKKEN · pure gabber / hakken · 175 BPM · F phrygian
//  144 bars (~3:17). Rotterdam-style: the hardcore kick IS the bass line,
//  one tuned kick on every quarter; simple distorted offbeat bass above it;
//  terse minor stabs + hoover; open hats on the offbeat; acid; dark breakdowns.
//  Drum kit = dirt-samples 'hardcore'. Filters start low (~80 Hz) and open up.
// ============================================================
const BPM = 175
setcps(BPM / 60 / 4)

// If silent: HBASS = 'hb', HC = 'hc' (same files, jsDelivr mirror below).
const HBASS = 'bass2'
const HC = 'hardcore'
if (typeof samples === 'function') {
  samples({
    hb: [
      'bass2/69988__noizemassacre__hardcore-bass-1.wav',
      'bass2/69989__noizemassacre__hardcore-bass-2.wav',
      'bass2/69990__noizemassacre__hardcore-bass-3.wav',
      'bass2/69991__noizemassacre__hardcore-bass-4.wav',
      'bass2/69992__noizemassacre__hardcore-bass-5.wav',
    ],
    hc: [
      'hardcore/000_hcclosedhh.wav',
      'hardcore/001_hchit1.wav',
      'hardcore/002_hccrash.wav',
      'hardcore/003_hchit2.wav',
      'hardcore/004_hckick1.wav',
      'hardcore/005_hckick2.wav',
      'hardcore/006_hcopenhh.wav',
      'hardcore/007_hcperc1.wav',
      'hardcore/008_hcperc2.wav',
      'hardcore/009_hcride.wav',
      'hardcore/010_hcsnare1.wav',
      'hardcore/011_hcsnare2.wav',
    ],
  }, 'https://cdn.jsdelivr.net/gh/tidalcycles/Dirt-Samples@master/')
}

const verb = slider(0.15, 0, 1, 0.01)

// @switches song=loop,song riff=omen,fire
const song = slider(1, 0, 1, 1)
const riff = slider(0, 0, 1, 1)

// @mutes muteDrums,muteLow,muteLead
const muteDrums = slider(0, 0, 1, 1)
const muteLow = slider(0, 0, 1, 1)
const muteLead = slider(0, 0, 1, 1)

// @scenes {"clean":{"low.bass.drive":0.5,"drums.gkick.vol":0.55,"lead.screech.vol":0.15},"dark":{"low.bass.drive":1.5,"drums.gkick.vol":0.7,"lead.screech.vol":0.3},"insane":{"low.bass.drive":3,"drums.gkick.vol":0.9,"lead.acid.res":15,"lead.acid.cut":4200,"lead.screech.vol":0.5}}

const instruments = {
  drums: {
    name: 'Drums',
    gkick: {
      name: 'Hardcore Kick',
      mute: 'muteDrums',
      vol: slider(0.7, 0, 1, 0.01),
      cut: slider(9000, 300, 16000, 100),
      tune: slider(1.078, 0.8, 1.3, 0.001),
    },
    snare: {
      name: 'Snare',
      mute: 'muteDrums',
      vol: slider(0.55, 0, 1, 0.01),
      cut: slider(7000, 800, 16000, 100),
    },
    clap: {
      name: 'Clap',
      mute: 'muteDrums',
      vol: slider(0.3, 0, 1, 0.01),
    },
    hats: {
      name: 'Closed Hats',
      mute: 'muteDrums',
      vol: slider(0.35, 0, 1, 0.01),
      cut: slider(11000, 1500, 16000, 100),
    },
    ohat: {
      name: 'Offbeat Open Hat',
      mute: 'muteDrums',
      vol: slider(0.4, 0, 1, 0.01),
    },
    perc: {
      name: 'Hakken Perc',
      mute: 'muteDrums',
      vol: slider(0.3, 0, 1, 0.01),
    },
    crash: {
      name: 'Crash',
      mute: 'muteDrums',
      vol: slider(0.4, 0, 1, 0.01),
    },
  },
  low: {
    name: 'Low',
    bass: {
      name: 'Offbeat Bass',
      mute: 'muteLow',
      vol: slider(0.7, 0, 1, 0.01),
      cut: slider(500, 80, 1500, 10),
      drive: slider(1.5, 0, 10, 0.1),
    },
  },
  lead: {
    name: 'Lead',
    acid: {
      name: 'Acid 303',
      mute: 'muteLead',
      vol: slider(0.38, 0, 1, 0.01),
      cut: slider(2600, 80, 8000, 10),
      res: slider(12, 0, 25, 0.5),
    },
    stab: {
      name: 'Dark Stab',
      mute: 'muteLead',
      vol: slider(1.2, 0, 2, 0.01),
      cut: slider(6000, 200, 12000, 100),
      detune: slider(0.5, 0, 1.5, 0.01),
    },
    hoover: {
      name: 'Hoover',
      mute: 'muteLead',
      vol: slider(0.45, 0, 1, 0.01),
      cut: slider(4500, 300, 12000, 100),
    },
    screech: {
      name: 'Screech',
      mute: 'muteLead',
      vol: slider(0.3, 0, 1, 0.01),
      cut: slider(7000, 800, 14000, 100),
    },
    pad: {
      name: 'Dark Pad',
      mute: 'muteLead',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(2500, 80, 8000, 10),
    },
    arp: {
      name: 'Arp',
      mute: 'muteLead',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(5000, 200, 12000, 100),
    },
    riser: {
      name: 'Riser',
      mute: 'muteLead',
      vol: slider(0.35, 0, 1, 0.01),
    },
  },
}
const { drums, low, lead } = instruments

const TIMELINE = [
  { at: 0, len: 16, name: 'INTRO', values: { gkick: 1, gkH: 0, rise: 0, hats: 0.6, ohat: 0, snare: 0, clap: 0, perc: 0, crash: 0, rev: 0, bass: 0, riff: 0, acid: 1, stab: 0, hoover: 0, screech: 0, pad: 0, arp: 0, riser: 1 } },
  { at: 16, len: 8, name: 'GROOVE', values: { gkick: 1, gkH: 0, rise: 0, hats: 1, ohat: 1, snare: 0, clap: 0, perc: 0, crash: 1, rev: 0, bass: 1, riff: 0, acid: 1, stab: 0, hoover: 0, screech: 0, pad: 0, arp: 0, riser: 0 } },
  { at: 24, len: 16, name: 'DROP 1', values: { gkick: 1, gkH: 0, rise: 0, hats: 1, ohat: 1, snare: 1, clap: 1, perc: 0, crash: 1, rev: 0, bass: 1, riff: 0, acid: 1, stab: 1, hoover: 0, screech: 0, pad: 0, arp: 0, riser: 0 } },
  { at: 40, len: 8, name: 'BREAK', values: { gkick: 1, gkH: 0, rise: 0, hats: 0, ohat: 0, snare: 0, clap: 0, perc: 0, crash: 1, rev: 0, bass: 0, riff: 0, acid: 0, stab: 0, hoover: 0, screech: 0, pad: 1, arp: 1, riser: 1 } },
  { at: 48, len: 8, name: 'BUILD', values: { gkick: 1, gkH: 0, rise: 1, hats: 0.6, ohat: 0.6, snare: 0, clap: 0, perc: 0, crash: 0, rev: 1, bass: 0, riff: 0, acid: 1, stab: 0, hoover: 0, screech: 0, pad: 1, arp: 1, riser: 1 } },
  { at: 56, len: 16, name: 'DROP 2', values: { gkick: 1, gkH: 0, rise: 0, hats: 1, ohat: 1, snare: 1, clap: 1, perc: 0, crash: 1, rev: 0, bass: 1, riff: 1, acid: 1, stab: 1, hoover: 1, screech: 0, pad: 0, arp: 0, riser: 0 } },
  { at: 72, len: 16, name: 'HAKKEN', values: { gkick: 0, gkH: 1, rise: 0, hats: 1, ohat: 1, snare: 1, clap: 1, perc: 1, crash: 1, rev: 0, bass: 1, riff: 1, acid: 1, stab: 1, hoover: 0, screech: 1, pad: 0, arp: 0, riser: 0 } },
  { at: 88, len: 8, name: 'BREAK 2', values: { gkick: 1, gkH: 0, rise: 0, hats: 0, ohat: 0, snare: 0, clap: 0, perc: 0, crash: 1, rev: 0, bass: 0, riff: 0, acid: 0, stab: 0, hoover: 0.6, screech: 0, pad: 1, arp: 1, riser: 1 } },
  { at: 96, len: 8, name: 'BUILD 2', values: { gkick: 1, gkH: 0, rise: 1, hats: 0.6, ohat: 0.6, snare: 0, clap: 0, perc: 0, crash: 0, rev: 1, bass: 0, riff: 0, acid: 1, stab: 0, hoover: 0.6, screech: 0, pad: 1, arp: 1, riser: 1 } },
  { at: 104, len: 24, name: 'PEAK', values: { gkick: 0, gkH: 1, rise: 0, hats: 1, ohat: 1, snare: 1, clap: 1, perc: 1, crash: 1, rev: 0, bass: 1, riff: 1, acid: 1, stab: 1, hoover: 1, screech: 1, pad: 0, arp: 0, riser: 0 } },
  { at: 128, len: 16, name: 'OUTRO', values: { gkick: 1, gkH: 0, rise: 0, hats: 0.6, ohat: 0, snare: 0, clap: 0, perc: 0, crash: 0, rev: 0, bass: 0, riff: 0, acid: 1, stab: 0, hoover: 0, screech: 0, pad: 0, arp: 0, riser: 0 } },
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
const pickTl = (key, sw) => tlCurve(key).mul(songGate).add(sw.mul(loopGate))
const isRiff = (n) => pickTl('riff', riff).fmap((v) => (Math.round(v) === n ? 1 : 0))

// ---------- CUTOFF AUTOMATION ----------
// multipliers on the slider value (= the PEAK cutoff), exponential ramps.
// every section starts low (~80-300 Hz) and opens; the last bar closes it again.
const AUTOMATION = [
  { path: 'lead.acid.cut', points: [[0, 0.031], [8, 0.1], [15, 0.35], [16, 0.08], [23, 0.5], [24, 0.12], [28, 0.5], [30, 0.2], [32, 0.55], [36, 0.3], [39, 0.9], [40, 0.05], [47, 0.4], [48, 0.1], [55, 1], [56, 0.3], [60, 1], [64, 0.45], [68, 1], [71, 0.9], [72, 0.35], [76, 0.9], [80, 0.5], [84, 1], [87, 0.8], [88, 0.05], [95, 0.5], [96, 0.15], [103, 1], [104, 0.5], [108, 1], [112, 0.6], [116, 1], [120, 0.7], [124, 1], [127, 1], [128, 0.7], [136, 0.25], [143, 0.031], [144, 0.031]] },
  { path: 'low.bass.cut', points: [[0, 0.16], [15, 0.16], [16, 0.16], [23, 0.6], [24, 0.2], [32, 0.7], [39, 1], [40, 0.16], [47, 0.16], [48, 0.16], [55, 0.4], [56, 0.3], [64, 0.8], [71, 1], [72, 0.4], [80, 1], [87, 0.8], [88, 0.16], [95, 0.16], [96, 0.2], [103, 0.5], [104, 0.5], [112, 1], [120, 0.8], [127, 1], [128, 0.3], [143, 0.16], [144, 0.16]] },
  { path: 'lead.stab.cut', points: [[0, 0.03], [15, 0.03], [16, 0.03], [23, 0.03], [24, 0.05], [32, 0.3], [39, 0.6], [40, 0.1], [47, 0.1], [48, 0.2], [55, 0.8], [56, 0.25], [64, 0.9], [71, 1], [72, 0.4], [80, 1], [87, 1], [88, 0.1], [95, 0.1], [96, 0.3], [103, 0.9], [104, 0.6], [112, 1], [127, 1], [128, 0.05], [143, 0.05], [144, 0.05]] },
  { path: 'lead.hoover.cut', points: [[0, 0.1], [15, 0.1], [16, 0.1], [23, 0.1], [24, 0.1], [39, 0.1], [40, 0.1], [47, 0.1], [48, 0.1], [55, 0.1], [56, 0.2], [71, 0.8], [72, 0.4], [87, 1], [88, 0.15], [95, 0.5], [96, 0.3], [103, 0.9], [104, 0.5], [127, 1], [128, 0.1], [143, 0.1], [144, 0.1]] },
  { path: 'lead.pad.cut', points: [[0, 0.05], [15, 0.05], [16, 0.05], [23, 0.05], [24, 0.05], [39, 0.05], [40, 0.05], [47, 0.6], [48, 0.3], [55, 1], [56, 0.05], [71, 0.05], [72, 0.05], [87, 0.05], [88, 0.06], [95, 0.7], [96, 0.3], [103, 1], [104, 0.05], [127, 0.05], [128, 0.05], [143, 0.05], [144, 0.05]] },
  { path: 'lead.arp.cut', points: [[0, 0.1], [15, 0.1], [16, 0.1], [23, 0.1], [24, 0.1], [39, 0.1], [40, 0.08], [47, 0.9], [48, 0.4], [55, 1], [56, 0.1], [71, 0.1], [72, 0.1], [87, 0.1], [88, 0.1], [95, 1], [96, 0.4], [103, 1], [104, 0.1], [127, 0.1], [128, 0.1], [143, 0.1], [144, 0.1]] },
  { path: 'drums.gkick.cut', points: [[0, 0.15], [8, 0.3], [15, 0.6], [16, 0.4], [23, 1], [24, 0.5], [32, 0.8], [39, 1], [40, 0.12], [47, 0.5], [48, 0.3], [55, 1], [56, 0.6], [71, 1], [72, 0.7], [87, 1], [88, 0.12], [95, 0.5], [96, 0.3], [103, 1], [104, 0.8], [127, 1], [128, 0.8], [143, 0.15], [144, 0.15]] },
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

// ================= THE KICK (bass2:0, one pitch, one sample) =================
// Straight 4/4. The kick is the bass: tuned to F, long natural tail, gated at the
// event length with a short release (smooth, no clicks). `tune` = pitch (speed).
const gkCut = drums.gkick.cut.mul(autoCurve('drums.gkick.cut'))
const gkSnd = (nPat, k, loopLevel) => n(nPat)
  .s(HBASS)
  .speed(drums.gkick.tune)
  .clip(1)
  .release(0.05)
  .lpf(gkCut)
  .gain(drums.gkick.vol.mul(0.7).mul(onDrums).mul(tlOr(k, loopLevel)))

// every quarter; the 4th bar of a phrase ends with an 8th-note double hit
$: gkSnd("<[0 0 0 0] [0 0 0 0] [0 0 0 0] [0 0 0 [0 0]]>", 'gkick', pure(1))

// HAKKEN step: 8th-note double hit on beat 4 of every bar, extra doubles on later bars
$: gkSnd("<[0 0 0 [0 0]] [0 0 0 [0 0]] [0 [0 0] 0 [0 0]] [0 0 [0 0] [0 0]]>", 'gkH', pure(0))

// build: 8th-note kicks over the last two bars of 8
$: gkSnd("<~ ~ ~ ~ ~ ~ [0*8] [0*8]>", 'rise', pure(0))

// ================= HARDCORE KIT (dirt-samples 'hardcore') =================
// 0 closed hat, 2 crash, 6 open hat, 7/8 perc, 10 snare
const hcSnd = (nPat) => n(nPat).s(HC).clip(1).release(0.02)

$: hcSnd("0*16")
  .hpf(500)
  .lpf(drums.hats.cut)
  .gain(drums.hats.vol.mul("[.5 .8 .6 1]*4").mul(onDrums).mul(tlOr('hats')))

// open hats on the offbeat (the classic hard-techno pulse)
$: hcSnd("[~ 6]*4")
  .hpf(800)
  .gain(drums.ohat.vol.mul(onDrums).mul(tlOr('ohat')))

// snare on 2 and 4 (every other kick), kept low; clap underneath
$: hcSnd("~ 10 ~ 10")
  .lpf(drums.snare.cut)
  .gain(drums.snare.vol.mul(onDrums).mul(tlOr('snare')))

$: s('~ cp ~ cp')
  .bank('RolandTR909')
  .room(verb)
  .gain(drums.clap.vol.mul(onDrums).mul(tlOr('clap')))

// hakken percussion: syncopated 16th accents
$: hcSnd("[~ ~ 7 ~ ~ 8 ~ ~]*2")
  .hpf(300)
  .gain(drums.perc.vol.mul(onDrums).mul(tlOr('perc', pure(0))))

// crash on section starts (every 8 bars) + reverse crash into the next section
$: n(2).s(HC).slow(8)
  .gain(drums.crash.vol.mul(onDrums).mul(tlOr('crash', pure(0))))

$: n(2).s(HC).speed(-1).slow(8).late(7)
  .gain(drums.crash.vol.mul(0.9).mul(onDrums).mul(tlOr('rev', pure(0))))

// ================= BASS (simple, above the kick) =================
// root + octave on the offbeat, low-passed so the distortion stays out of the kick
const bassOmen = note('<[~ f2 ~ f2 ~ f2 ~ f3] [~ f2 ~ f2 ~ f2 ~ gb2] [~ f2 ~ f2 ~ f2 ~ f3] [~ f2 ~ eb2 ~ eb2 ~ f2]>')
const bassFire = note('<[[~ f2 f2 f2]*4] [[~ f2 f2 f2]*4] [[~ f2 f2 f3]*4] [[~ eb2 eb2 f2]*4]>')

const bassVoice = (pat, k) => pat
  .s('sawtooth')
  .clip(0.8)
  .hpf(70)
  .lpf(low.bass.cut.mul(autoCurve('low.bass.cut')))
  .lpq(3)
  .distort(low.bass.drive)
  .gain(low.bass.vol.mul(0.5).mul(onLow).mul(isRiff(k)).mul(tlOr('bass')))

$: bassVoice(bassOmen, 0)
$: bassVoice(bassFire, 1)

// ================= LEAD =================
// Rotterdam-style acid line
$: note('<[f2 f2 f3 f2 gb2 f2 f3 eb3 f2 f2 f3 f2 ab2 gb2 f3 c3] [f2 f3 f2 f2 gb2 f3 gb2 eb3 f2 f3 f2 f2 c3 ab2 gb2 f3] [f2 f2 f3 f2 gb2 f2 f3 eb3 f2 f2 f3 f2 ab2 gb2 f3 c3] [f2 f2 f3 f2 gb2 f2 f3 eb3 f2 c3 c3 ab2 gb2 f2 eb2 f2]>')
  .s('sawtooth')
  .clip(0.7)
  .lpf(lead.acid.cut.mul(autoCurve('lead.acid.cut')))
  .lpq(lead.acid.res)
  .lpenv(4)
  .lpd(0.16)
  .distort(0.6)
  .gain(lead.acid.vol.mul(0.5).mul(onLead).mul(tlOr('acid')))

// terse minor stabs
$: note('<[[f3,ab3,c4] ~ ~ [f3,ab3,c4] ~ ~ [f3,ab3,c4] ~ ~ ~ [gb3,bb3,db4] ~ ~ ~ ~ ~] [[f3,ab3,c4] ~ ~ [f3,ab3,c4] ~ ~ [ab3,c4,eb4] ~ ~ ~ [gb3,bb3,db4] ~ ~ [f3,ab3,c4] ~ ~]>')
  .s('supersaw')
  .detune(lead.stab.detune)
  .decay(0.14)
  .sustain(0)
  .lpf(lead.stab.cut.mul(autoCurve('lead.stab.cut')))
  .room(verb)
  .gain(lead.stab.vol.mul(0.5).mul(onLead).mul(tlOr('stab')))

// hoover: pitch-diving supersaw chords
$: note('<[~ [f3,c4,f4] ~ ~ [f3,c4,f4] ~ ~ ~ [gb3,db4,gb4] ~ ~ ~ ~ ~ ~ ~] [~ [f3,c4,f4] ~ ~ [f3,c4,f4] ~ ~ ~ [eb3,bb3,eb4] ~ ~ [ab3,eb4,ab4] ~ ~ ~ ~]>')
  .s('supersaw')
  .detune(0.9)
  .penv(5)
  .pdecay(0.14)
  .decay(0.25)
  .sustain(0.15)
  .lpf(lead.hoover.cut.mul(autoCurve('lead.hoover.cut')))
  .room(verb)
  .gain(lead.hoover.vol.mul(0.45).mul(onLead).mul(tlOr('hoover', pure(0))))

// screech: short dissonant minor-second stabs (not a siren: no sweeping)
$: note('<[[f5,gb5] ~ ~ [f5,gb5] ~ ~ [f5,gb5] ~ ~ ~ [ab5,a5] ~ ~ ~ ~ ~] [[f5,gb5] ~ ~ [f5,gb5] ~ ~ [bb5,b5] ~ ~ ~ [gb5,g5] ~ ~ [f5,gb5] ~ ~]>')
  .s('sawtooth')
  .decay(0.1)
  .sustain(0)
  .penv(2)
  .pdecay(0.05)
  .hpf(900)
  .lpf(lead.screech.cut)
  .distort(0.8)
  .room(verb)
  .gain(lead.screech.vol.mul(0.4).mul(onLead).mul(tlOr('screech', pure(0))))

// breakdown: dark pad (one chord per 2 bars) + 16th arp with dotted-8th echo
$: note('<[f3,ab3,c4] [gb3,bb3,db4] [f3,ab3,c4] [eb3,gb3,bb3]>')
  .slow(2)
  .s('supersaw')
  .detune(0.6)
  .attack(0.4)
  .release(0.8)
  .clip(1)
  .lpf(lead.pad.cut.mul(autoCurve('lead.pad.cut')))
  .room(0.4)
  .gain(lead.pad.vol.mul(0.35).mul(onLead).mul(tlOr('pad', pure(0))))

$: note('<[f4 ab4 c5 ab4 f4 ab4 c5 eb5 f4 ab4 c5 ab4 f4 ab4 c5 db5] [gb4 bb4 db5 bb4 gb4 bb4 db5 f5 eb4 gb4 bb4 gb4 eb4 gb4 bb4 db5]>')
  .s('sawtooth')
  .decay(0.12)
  .sustain(0)
  .lpf(lead.arp.cut.mul(autoCurve('lead.arp.cut')))
  .delay(0.35)
  .delaytime((60 / BPM) * 0.75)
  .delayfeedback(0.45)
  .gain(lead.arp.vol.mul(0.4).mul(onLead).mul(tlOr('arp', pure(0))))

$: s('white')
  .attack(0.01)
  .hpf(saw.range(400, 10000).slow(8))
  .gain(lead.riser.vol.mul(saw.range(0, 1).slow(8)).mul(0.5).mul(onLead).mul(tlOr('riser', pure(0))))
