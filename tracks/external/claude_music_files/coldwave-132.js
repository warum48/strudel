// COLDWAVE - "Glass Fog" - 132 BPM - D minor - 112 bars (~3:23)
// Fully synthesized, no sample packs. Drum machine + chorus bass + glass guitar +
// string machine + cold lead + FM bells + ghost choir.
// Structure is driven by TIMELINE, tone movement by AUTOMATION (see below).

setcps(132 / 60 / 4)

const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      mute: 'muteDrums',
      vol: slider(1.2, 0, 2, 0.01),
      punch: slider(26, 6, 48, 1),
      decay: slider(0.24, 0.08, 0.6, 0.01),
      cut: slider(900, 120, 6000, 10),
    },
    snare: {
      name: 'Snare',
      mute: 'muteDrums',
      vol: slider(0.8, 0, 2, 0.01),
      tone: slider(2400, 600, 9000, 50),
      decay: slider(0.17, 0.05, 0.5, 0.01),
      verb: slider(0.55, 0, 1.5, 0.01),
      bits: slider(12, 4, 16, 1),
    },
    hat: {
      name: 'Hats',
      mute: 'muteDrums',
      vol: slider(0.45, 0, 1.5, 0.01),
      cut: slider(7000, 2500, 14000, 100),
      decay: slider(0.035, 0.01, 0.2, 0.005),
    },
    rim: {
      name: 'Rim',
      mute: 'muteDrums',
      vol: slider(0.6, 0, 1.5, 0.01),
      cut: slider(1800, 500, 6000, 50),
      decay: slider(0.04, 0.01, 0.2, 0.005),
    },
    tom: {
      name: 'Toms',
      mute: 'muteDrums',
      vol: slider(0.9, 0, 2, 0.01),
      decay: slider(0.3, 0.1, 0.8, 0.01),
      cut: slider(1400, 300, 5000, 50),
    },
  },
  low: {
    name: 'Low',
    bass: {
      name: 'Bass',
      mute: 'muteLow',
      vol: slider(0.9, 0, 2, 0.01),
      cut: slider(700, 150, 4000, 10),
      res: slider(4, 0, 20, 0.5),
      env: slider(3, 0, 8, 0.1),
      chorus: slider(0.12, 0, 0.5, 0.01),
    },
  },
  gtr: {
    name: 'Guitars',
    arp: {
      name: 'Glass Arp',
      mute: 'muteGtr',
      vol: slider(0.6, 0, 1.5, 0.01),
      cut: slider(2600, 400, 9000, 50),
      echo: slider(0.35, 0, 0.9, 0.01),
      decay: slider(0.22, 0.05, 1, 0.01),
    },
    wash: {
      name: 'Tremolo Wash',
      mute: 'muteGtr',
      vol: slider(0.4, 0, 1.5, 0.01),
      cut: slider(2200, 400, 8000, 50),
      trem: slider(5, 1, 14, 0.5),
    },
  },
  keys: {
    name: 'Keys',
    strings: {
      name: 'Strings',
      mute: 'muteKeys',
      vol: slider(0.5, 0, 1.5, 0.01),
      cut: slider(1800, 300, 6000, 50),
      attack: slider(0.6, 0.05, 2, 0.05),
      phase: slider(0.4, 0, 1, 0.01),
    },
    lead: {
      name: 'Cold Lead',
      mute: 'muteKeys',
      vol: slider(0.55, 0, 1.5, 0.01),
      cut: slider(2400, 500, 8000, 50),
      vib: slider(0.25, 0, 1, 0.01),
      echo: slider(0.3, 0, 0.9, 0.01),
    },
    bell: {
      name: 'FM Bells',
      mute: 'muteKeys',
      vol: slider(0.45, 0, 1.5, 0.01),
      fm: slider(2.5, 0, 8, 0.1),
      decay: slider(0.9, 0.2, 2.5, 0.05),
      echo: slider(0.4, 0, 0.9, 0.01),
    },
    vox: {
      name: 'Ghost Choir',
      mute: 'muteKeys',
      vol: slider(0.45, 0, 1.5, 0.01),
      cut: slider(1400, 300, 5000, 50),
      vib: slider(0.2, 0, 1, 0.01),
    },
  },
}
const { drums, low, gtr, keys } = instruments

// --- global knobs -----------------------------------------------------------
// @switches song=loop,song groove=sparse,four,drive
const song = slider(1, 0, 1, 1)
const groove = slider(0, 0, 2, 1)

// @mutes muteDrums,muteLow,muteGtr,muteKeys
const muteDrums = slider(0, 0, 1, 1)
const muteLow = slider(0, 0, 1, 1)
const muteGtr = slider(0, 0, 1, 1)
const muteKeys = slider(0, 0, 1, 1)

const verb = slider(0.35, 0, 1, 0.01)
const space = slider(0.8, 0, 1, 0.01)

// @scenes {"song":{"song":1,"muteDrums":0,"muteLow":0,"muteGtr":0,"muteKeys":0},"loop":{"song":0,"muteDrums":0,"muteLow":0,"muteGtr":0,"muteKeys":0},"rhythm":{"song":0,"muteDrums":0,"muteLow":0,"muteGtr":1,"muteKeys":1},"ghosts":{"song":0,"muteDrums":1,"muteLow":1,"muteGtr":0,"muteKeys":0},"drive":{"song":0,"groove":2,"muteGtr":0,"muteKeys":0,"muteDrums":0,"muteLow":0}}

const onDrums = muteDrums.fmap((v) => 1 - v)
const onLow = muteLow.fmap((v) => 1 - v)
const onGtr = muteGtr.fmap((v) => 1 - v)
const onKeys = muteKeys.fmap((v) => 1 - v)

// --- timeline (bars) --------------------------------------------------------
// keys: kick kickb snare hat hat16 open rim tom fill bassv bassh arp wash
//       strings lead leadc leadhi bell vox
const TIMELINE = [
  { at: 0,   len: 8,  name: 'INTRO',    values: { kick: 0, kickb: 0, snare: 0, hat: 1, hat16: 0, open: 0, rim: 1, tom: 0, fill: 0, bassv: 1, bassh: 0, arp: 0, wash: 0, strings: 0, lead: 0, leadc: 0, leadhi: 0, bell: 0, vox: 0 } },
  { at: 8,   len: 8,  name: 'VERSE 1',  values: { kick: 1, kickb: 0, snare: 1, hat: 1, hat16: 0, open: 0, rim: 1, tom: 0, fill: 0, bassv: 1, bassh: 0, arp: 0, wash: 0, strings: 0, lead: 0, leadc: 0, leadhi: 0, bell: 0, vox: 0 } },
  { at: 16,  len: 8,  name: 'VERSE 2',  values: { kick: 1, kickb: 0, snare: 1, hat: 1, hat16: 0, open: 0, rim: 1, tom: 0, fill: 0, bassv: 1, bassh: 0, arp: 1, wash: 0, strings: 0, lead: 0, leadc: 0, leadhi: 0, bell: 0, vox: 0 } },
  { at: 24,  len: 8,  name: 'LIFT',     values: { kick: 1, kickb: 0, snare: 1, hat: 1, hat16: 0, open: 0, rim: 1, tom: 0, fill: 1, bassv: 1, bassh: 0, arp: 1, wash: 0, strings: 1, lead: 1, leadc: 0, leadhi: 0, bell: 0, vox: 0 } },
  { at: 32,  len: 8,  name: 'TOMS',     values: { kick: 0, kickb: 0, snare: 0, hat: 1, hat16: 0, open: 0, rim: 0, tom: 1, fill: 1, bassv: 1, bassh: 0, arp: 1, wash: 0, strings: 0, lead: 0, leadc: 0, leadhi: 0, bell: 1, vox: 0 } },
  { at: 40,  len: 8,  name: 'VERSE 3',  values: { kick: 1, kickb: 0, snare: 1, hat: 1, hat16: 0, open: 0, rim: 1, tom: 0, fill: 0, bassv: 1, bassh: 0, arp: 1, wash: 0, strings: 1, lead: 1, leadc: 0, leadhi: 0, bell: 1, vox: 0 } },
  { at: 48,  len: 8,  name: 'CHORUS 1', values: { kick: 0, kickb: 1, snare: 1, hat: 0, hat16: 1, open: 1, rim: 0, tom: 0, fill: 1, bassv: 0, bassh: 1, arp: 1, wash: 0, strings: 1, lead: 0, leadc: 1, leadhi: 0, bell: 1, vox: 1 } },
  { at: 56,  len: 8,  name: 'BREAK',    values: { kick: 0, kickb: 0, snare: 0, hat: 0, hat16: 0, open: 0, rim: 1, tom: 0, fill: 1, bassv: 0, bassh: 0, arp: 1, wash: 0, strings: 1, lead: 0, leadc: 0, leadhi: 0, bell: 1, vox: 1 } },
  { at: 64,  len: 16, name: 'CLIMAX',   values: { kick: 0, kickb: 1, snare: 1, hat: 0, hat16: 1, open: 0, rim: 0, tom: 0, fill: 1, bassv: 0, bassh: 1, arp: 1, wash: 1, strings: 1, lead: 0, leadc: 1, leadhi: 1, bell: 1, vox: 1 } },
  { at: 80,  len: 16, name: 'CHORUS 2', values: { kick: 0, kickb: 1, snare: 1, hat: 0, hat16: 1, open: 1, rim: 0, tom: 0, fill: 1, bassv: 0, bassh: 1, arp: 1, wash: 1, strings: 1, lead: 0, leadc: 1, leadhi: 1, bell: 1, vox: 1 } },
  { at: 96,  len: 8,  name: 'OUTRO 1',  values: { kick: 1, kickb: 0, snare: 0, hat: 1, hat16: 0, open: 0, rim: 1, tom: 0, fill: 0, bassv: 1, bassh: 0, arp: 1, wash: 0, strings: 1, lead: 0, leadc: 0, leadhi: 0, bell: 1, vox: 0 } },
  { at: 104, len: 8,  name: 'OUTRO 2',  values: { kick: 0, kickb: 0, snare: 0, hat: 1, hat16: 0, open: 0, rim: 1, tom: 0, fill: 0, bassv: 1, bassh: 0, arp: 0, wash: 0, strings: 0.6, lead: 0, leadc: 0, leadhi: 0, bell: 1, vox: 0 } },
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

// --- automation (multipliers on the slider value, bar positions) ------------
const AUTOMATION = [
  { path: 'low.bass.cut',        points: [[0, 0.55], [24, 0.55], [31, 1.1], [32, 0.5], [40, 0.6], [47, 0.6], [48, 1.6], [56, 1.6], [58, 0.45], [63, 1.3], [64, 1.9], [80, 2.1], [96, 1.0], [104, 0.6], [111, 0.4]] },
  { path: 'gtr.arp.cut',         points: [[0, 0.5], [16, 0.5], [24, 1.2], [31, 2.2], [32, 0.7], [39, 1.8], [40, 0.9], [47, 1.9], [48, 1.0], [56, 0.5], [63, 1.6], [64, 1.0], [72, 1.8], [80, 1.0], [96, 1.0], [111, 0.35]] },
  { path: 'gtr.wash.cut',        points: [[0, 0.5], [64, 0.5], [72, 1.6], [80, 0.6], [88, 1.6], [96, 0.4]] },
  { path: 'keys.strings.cut',    points: [[0, 0.3], [24, 0.3], [31, 1.6], [32, 0.4], [40, 0.6], [47, 1.5], [48, 1.1], [56, 0.35], [63, 1.8], [64, 1.2], [80, 1.4], [96, 0.9], [111, 0.25]] },
  { path: 'keys.lead.cut',       points: [[0, 0.6], [24, 0.6], [31, 1.5], [32, 0.8], [40, 0.7], [47, 1.6], [48, 1.0], [56, 0.8], [64, 1.0], [72, 1.8], [80, 1.2], [96, 0.7], [104, 0.5]] },
  { path: 'keys.bell.fm',        points: [[0, 1], [32, 1], [40, 2.4], [48, 1], [56, 2.8], [63, 1], [64, 2.0], [80, 1.5], [96, 0.6], [111, 0.3]] },
  { path: 'keys.vox.cut',        points: [[0, 0.5], [48, 0.5], [56, 1.6], [64, 0.8], [80, 1.2], [96, 0.5], [111, 0.3]] },
  { path: 'drums.snare.verb',    points: [[0, 1], [24, 1], [31, 2.2], [32, 1], [47, 2.0], [48, 1.2], [63, 2.5], [64, 1.5], [80, 1.5], [96, 1], [111, 1]] },
  { path: 'drums.hat.cut',       points: [[0, 0.5], [8, 0.5], [24, 0.7], [31, 1.4], [32, 0.8], [48, 1.0], [56, 0.6], [64, 1.1], [80, 1.0], [96, 0.8], [111, 0.5]] },
]

const autoCurve = (path) => {
  const pts = AUTOMATION.find((a) => a.path === path)?.points || []
  if (pts.length === 0) return pure(1)
  const segs = []
  let pos = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i], [b, vb] = pts[i + 1]
    if (a > pos) segs.push([a - pos, pure(va)])
    if (b > a) segs.push([b - a, va === vb ? pure(va) : saw.range(va, vb).slow(b - a)])
    pos = b
  }
  if (pos < TL_TOTAL) segs.push([TL_TOTAL - pos, pure(pts.at(-1)[1])])
  return arrange(...segs)
}

// --- song / loop gating -----------------------------------------------------
const songGate = song.fmap((v) => (v > 0.5 ? 1 : 0))
const loopGate = song.fmap((v) => (v > 0.5 ? 0 : 1))
const tlOr = (key, loopLevel = pure(1)) =>
  tlCurve(key).mul(songGate).add(loopLevel.mul(loopGate))
const au = (path) => autoCurve(path).mul(songGate).add(loopGate)
const off = pure(0)

// level helper: slider * timeline * group mute
const L = (v, key, on, loopLevel = pure(1)) => v.mul(tlOr(key, loopLevel)).mul(on)

// --- harmony: 8-bar loop in D minor (degrees of the scale) ------------------
// Dm | Bb | F | C | Gm | Dm | Bb | Am
const roots = "<0 -2 2 -1 3 0 -2 4>"

// --- rhythm patterns --------------------------------------------------------
const kickPat = groove.pick([
  "x ~ ~ ~ ~ ~ ~ ~ x ~ x ~ ~ ~ ~ ~",
  "x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~",
  "x ~ ~ x ~ ~ x ~ x ~ ~ ~ x ~ x ~",
])
const kickFour = "x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ x"
const snarePat = groove.pick([
  "~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~",
  "~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ x",
  "~ ~ ~ ~ x ~ ~ ~ ~ ~ x ~ x ~ ~ x",
])

// --- drums ------------------------------------------------------------------
const kickVoice = (pat, key, loopLevel = pure(1)) =>
  s('sine').note('a1')
    .struct(pat)
    .penv(drums.kick.punch)
    .pdecay(0.04)
    .decay(drums.kick.decay)
    .sustain(0)
    .clip(6)
    .lpf(drums.kick.cut)
    .gain(L(drums.kick.vol, key, onDrums, loopLevel))

$: kickVoice(kickPat, 'kick')
$: kickVoice(kickFour, 'kickb', off)

$: stack(
    s('white').hpf(drums.snare.tone).lpf(9500).decay(drums.snare.decay),
    s('triangle').note('g3').penv(10).pdecay(0.05).lpf(2600).decay(drums.snare.decay.mul(0.6)).velocity(0.8)
  )
  .struct(snarePat)
  .sustain(0)
  .clip(6)
  .crush(drums.snare.bits)
  .room(drums.snare.verb.mul(au('drums.snare.verb')))
  .rsize(1.6)
  .gain(L(drums.snare.vol, 'snare', onDrums))

const hatCut = drums.hat.cut.mul(au('drums.hat.cut'))

$: s('white')
  .struct("x*8")
  .velocity("[1 .5 .75 .5]*2")
  .hpf(hatCut)
  .decay(drums.hat.decay)
  .sustain(0)
  .gain(L(drums.hat.vol, 'hat', onDrums))

$: s('white')
  .struct("x*16")
  .velocity("[1 .4 .65 .4]*4")
  .hpf(hatCut)
  .decay(drums.hat.decay.mul(0.8))
  .sustain(0)
  .gain(L(drums.hat.vol, 'hat16', onDrums, off))

$: s('white')
  .struct("~ x ~ x ~ x ~ x")
  .hpf(hatCut.mul(0.8))
  .decay(drums.hat.decay.mul(7))
  .sustain(0)
  .gain(L(drums.hat.vol.mul(0.8), 'open', onDrums, off))

$: s('white')
  .struct("x(3,8,<0 2 1 2>)")
  .bpf(drums.rim.cut)
  .bpq(8)
  .decay(drums.rim.decay)
  .sustain(0)
  .gain(L(drums.rim.vol, 'rim', onDrums))

const tomVoice = (notes, key, loopLevel) =>
  note(notes).s('sine')
    .penv(7)
    .pdecay(0.12)
    .decay(drums.tom.decay)
    .sustain(0)
    .clip(8)
    .lpf(drums.tom.cut)
    .gain(L(drums.tom.vol, key, onDrums, loopLevel))

$: tomVoice("d2 ~ ~ d2 ~ a2 ~ d2 g2 ~ a2 ~ ~ d2 a2 ~", 'tom', off)
$: tomVoice("<~ ~ ~ ~ ~ ~ ~ [a2 a2 d2 d2 g2 g2 a2 d3]>", 'fill', off)

// --- bass: chorused saw, melodic like a post-punk bass guitar ---------------
const bvA = "0 0 7 0 0 7 0 4"
const bvB = "0 0 7 0 7 4 2 4"
const bhA = "7 ~ 7 9 ~ 7 11 9"
const bhB = "7 ~ 7 9 ~ 11 9 7"

const bassVoice = (pat, key, loopLevel) =>
  n(pat.add(roots)).scale('D2:minor')
    .s('supersaw')
    .unison(2)
    .detune(low.bass.chorus)
    .spread(0.15)
    .attack(0.003)
    .decay(0.18)
    .sustain(0.35)
    .release(0.06)
    .clip(0.9)
    .lpf(low.bass.cut.mul(au('low.bass.cut')))
    .lpq(low.bass.res)
    .lpenv(low.bass.env)
    .lpd(0.14)
    .gain(L(low.bass.vol, key, onLow, loopLevel))

$: bassVoice(cat(bvA, bvA, bvA, bvB), 'bassv', pure(1))
$: bassVoice(cat(bhA, bhB), 'bassh', off)

// --- glass guitar arpeggio --------------------------------------------------
const arpA = "0 4 7 9 7 4 2 4 0 4 7 9 7 4 7 4"
const arpB = "0 4 7 9 7 4 2 4 0 4 7 9 11 9 7 4"

$: n(cat(arpA, arpA, arpA, arpB).add(roots)).scale('D4:minor')
  .s('supersaw')
  .unison(2)
  .detune(0.1)
  .attack(0.002)
  .decay(gtr.arp.decay)
  .sustain(0)
  .clip(2)
  .spread(0.5)
  .lpf(gtr.arp.cut.mul(au('gtr.arp.cut')))
  .lpenv(1.8)
  .lpd(0.12)
  .pan(sine.range(0.3, 0.7).slow(5))
  .delay(gtr.arp.echo.mul(space))
  .delaytime(0.3409)
  .delayfeedback(0.5)
  .room(verb.mul(0.5))
  .rsize(3)
  .orbit(2)
  .gain(L(gtr.arp.vol, 'arp', onGtr))

// --- tremolo wash guitar ----------------------------------------------------
$: n("[0,4,7] [0,4,7]".add(roots)).scale('D4:minor')
  .s('supersaw')
  .unison(3)
  .detune(0.2)
  .attack(0.05)
  .sustain(1)
  .release(0.4)
  .clip(1)
  .lpf(gtr.wash.cut.mul(au('gtr.wash.cut')))
  .tremolo(gtr.wash.trem)
  .tremolodepth(0.7)
  .room(verb)
  .rsize(3)
  .orbit(2)
  .gain(L(gtr.wash.vol, 'wash', onGtr, off))

// --- string machine ---------------------------------------------------------
$: n("[0,4,7,9]".add(roots)).scale('D3:minor')
  .s('supersaw')
  .unison(3)
  .detune(0.22)
  .spread(0.8)
  .attack(keys.strings.attack)
  .sustain(1)
  .release(1.2)
  .clip(1.02)
  .lpf(keys.strings.cut.mul(au('keys.strings.cut')))
  .phaser(0.25)
  .phaserdepth(keys.strings.phase)
  .room(verb.mul(1.4))
  .rsize(5)
  .orbit(3)
  .gain(L(keys.strings.vol, 'strings', onKeys))

// --- cold lead: verse motif and chorus hook ---------------------------------
const leadVerse = cat(
  "4 ~ ~ 4 5 ~ 4 ~",
  "2 ~ ~ 2 4 ~ 5 ~",
  "7 ~ 6 ~ 4 ~ ~ ~",
  "6 ~ ~ 8 ~ 6 4 ~",
  "5 ~ 7 ~ ~ 5 4 ~",
  "4 ~ ~ 4 5 ~ 7 ~",
  "5 ~ 4 ~ 2 ~ ~ ~",
  "4 ~ 6 ~ 8 ~ 7 ~"
)
const leadHook = cat(
  "7 ~ 9 ~ 8 ~ 7 ~",
  "5 ~ 7 ~ 9 ~ ~ ~",
  "9 ~ 8 ~ 7 ~ 6 ~",
  "6 ~ ~ 8 ~ ~ 7 6",
  "5 ~ 7 ~ 9 ~ 7 ~",
  "7 ~ ~ 9 ~ 10 ~ 9",
  "9 ~ 7 ~ 5 ~ 4 ~",
  "8 ~ 6 ~ 4 ~ 6 ~"
)

const leadVoice = (pat, key, shift, loopLevel) =>
  n(pat.add(shift)).scale('D4:minor')
    .s('supersaw')
    .unison(2)
    .detune(0.07)
    .spread(0.3)
    .attack(0.01)
    .decay(0.2)
    .sustain(0.8)
    .release(0.25)
    .clip(1.5)
    .lpf(keys.lead.cut.mul(au('keys.lead.cut')))
    .vib(5.5)
    .vibmod(keys.lead.vib)
    .delay(keys.lead.echo.mul(space))
    .delaytime(0.6818)
    .delayfeedback(0.45)
    .room(verb.mul(0.7))
    .rsize(3)
    .orbit(4)
    .gain(L(keys.lead.vol, key, onKeys, loopLevel))

$: leadVoice(leadVerse, 'lead', 0, pure(1))
$: leadVoice(leadHook, 'leadc', 0, off)
$: leadVoice(leadHook, 'leadhi', 7, off)

// --- FM bells: 9-step figure phasing against the 16-step bar ----------------
$: n("{7 9 11 14 11 9}%16".add(roots)).scale('D4:minor')
  .s('sine')
  .fm(keys.bell.fm.mul(au('keys.bell.fm')))
  .fmh(3.5)
  .fmdecay(0.3)
  .attack(0.002)
  .decay(keys.bell.decay)
  .sustain(0)
  .clip(10)
  .delay(keys.bell.echo.mul(space))
  .delaytime(0.3409)
  .delayfeedback(0.55)
  .room(verb)
  .rsize(4)
  .orbit(5)
  .gain(L(keys.bell.vol, 'bell', onKeys))

// --- ghost choir ------------------------------------------------------------
$: n("[0,4]".add(roots)).scale('D3:minor')
  .s('sawtooth')
  .vowel("<a o u o>")
  .attack(0.8)
  .sustain(1)
  .release(1.6)
  .clip(1.02)
  .lpf(keys.vox.cut.mul(au('keys.vox.cut')))
  .vib(4.5)
  .vibmod(keys.vox.vib)
  .room(verb.mul(1.6))
  .rsize(5)
  .orbit(3)
  .gain(L(keys.vox.vol, 'vox', onKeys, off))
