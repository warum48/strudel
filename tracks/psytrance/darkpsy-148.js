// ============================================================
//  DARK PSY · dark psytrance · 148 BPM · A phrygian
//  208 bars (~5:37). Synth kick (sine + pitch drop + click), rolling
//  16th bass between the kicks, acid, hypnotic arp, dark pads, long breakdowns
//  WITHOUT kick/bass, builds, three drops. Filters start low (~80 Hz) and open.
// ============================================================
const BPM = 148
setcps(BPM / 60 / 4)

const verb = slider(0.2, 0, 1, 0.01)

// @switches song=loop,song riff=roll,dark
const song = slider(1, 0, 1, 1)
const riff = slider(0, 0, 1, 1)

// @mutes muteDrums,muteLow,muteLead
const muteDrums = slider(0, 0, 1, 1)
const muteLow = slider(0, 0, 1, 1)
const muteLead = slider(0, 0, 1, 1)

// @scenes {"clean":{"low.bass.drive":0.3,"drums.kick.click":0.2,"lead.acid.res":8},"dark":{"low.bass.drive":1,"drums.kick.click":0.35,"lead.acid.res":14},"insane":{"low.bass.drive":2.5,"drums.kick.punch":36,"drums.kick.decay":0.4,"lead.acid.res":20,"lead.acid.cut":5000}}

const instruments = {
  drums: {
    name: 'Drums',
    kick: {
      name: 'Psy Kick',
      mute: 'muteDrums',
      vol: slider(0.9, 0, 1.5, 0.01),
      tune: slider(33, 24, 40, 0.1),
      punch: slider(28, 6, 48, 0.5),
      decay: slider(0.3, 0.1, 0.6, 0.01),
      click: slider(0.35, 0, 1, 0.01),
    },
    hats: {
      name: 'Closed Hats',
      mute: 'muteDrums',
      vol: slider(0.3, 0, 1, 0.01),
    },
    ohat: {
      name: 'Offbeat Open Hat',
      mute: 'muteDrums',
      vol: slider(0.35, 0, 1, 0.01),
    },
    clap: {
      name: 'Clap',
      mute: 'muteDrums',
      vol: slider(0.5, 0, 1, 0.01),
    },
    perc: {
      name: 'Tribal Toms',
      mute: 'muteDrums',
      vol: slider(0.3, 0, 1, 0.01),
    },
    crash: {
      name: 'Crash',
      mute: 'muteDrums',
      vol: slider(0.35, 0, 1, 0.01),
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
      drive: slider(1, 0, 10, 0.1),
    },
  },
  lead: {
    name: 'Lead',
    acid: {
      name: 'Acid',
      mute: 'muteLead',
      vol: slider(0.38, 0, 1, 0.01),
      cut: slider(3000, 80, 8000, 10),
      res: slider(14, 0, 25, 0.5),
    },
    arp: {
      name: 'Hypnotic Arp',
      mute: 'muteLead',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(6000, 200, 12000, 100),
    },
    mel: {
      name: 'Dark Melody',
      mute: 'muteLead',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(5000, 200, 12000, 100),
    },
    pad: {
      name: 'Dark Pad',
      mute: 'muteLead',
      vol: slider(0.4, 0, 1, 0.01),
      cut: slider(2500, 80, 8000, 10),
    },
    bleep: {
      name: 'Glitch Bleeps',
      mute: 'muteLead',
      vol: slider(0.25, 0, 1, 0.01),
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
  { at: 0, len: 16, name: 'INTRO A', values: { kick: 1, kick8: 0, hats: 0.5, ohat: 0, clap: 0, perc: 0, crash: 0, rev: 0, bass: 0, riff: 0, acid: 0, arp: 0, mel: 0, pad: 1, bleep: 0, riser: 1, sweep: 0 } },
  { at: 16, len: 16, name: 'INTRO B', values: { kick: 1, kick8: 0, hats: 1, ohat: 1, clap: 0, perc: 0, crash: 1, rev: 0, bass: 1, riff: 0, acid: 0, arp: 0, mel: 0, pad: 1, bleep: 0, riser: 1, sweep: 0 } },
  { at: 32, len: 16, name: 'GROOVE', values: { kick: 1, kick8: 0, hats: 1, ohat: 1, clap: 1, perc: 1, crash: 1, rev: 0, bass: 1, riff: 0, acid: 0, arp: 1, mel: 0, pad: 0, bleep: 0, riser: 0, sweep: 0 } },
  { at: 48, len: 32, name: 'DROP 1', values: { kick: 1, kick8: 0, hats: 1, ohat: 1, clap: 1, perc: 1, crash: 1, rev: 0, bass: 1, riff: 0, acid: 1, arp: 1, mel: 0, pad: 0, bleep: 0, riser: 0, sweep: 0 } },
  { at: 80, len: 16, name: 'BREAK', values: { kick: 0, kick8: 0, hats: 0, ohat: 0, clap: 0, perc: 0, crash: 1, rev: 0, bass: 0, riff: 0, acid: 0, arp: 0.6, mel: 1, pad: 1, bleep: 0, riser: 1, sweep: 1 } },
  { at: 96, len: 8, name: 'BUILD', values: { kick: 1, kick8: 1, hats: 0.6, ohat: 0.6, clap: 0, perc: 0, crash: 0, rev: 1, bass: 1, riff: 0, acid: 0.7, arp: 1, mel: 0, pad: 1, bleep: 0, riser: 1, sweep: 1 } },
  { at: 104, len: 32, name: 'DROP 2', values: { kick: 1, kick8: 0, hats: 1, ohat: 1, clap: 1, perc: 1, crash: 1, rev: 0, bass: 1, riff: 1, acid: 1, arp: 1, mel: 0, pad: 0, bleep: 1, riser: 0, sweep: 0 } },
  { at: 136, len: 16, name: 'BREAK 2', values: { kick: 0, kick8: 0, hats: 0, ohat: 0, clap: 0, perc: 0, crash: 1, rev: 0, bass: 0, riff: 0, acid: 0, arp: 1, mel: 1, pad: 1, bleep: 1, riser: 1, sweep: 1 } },
  { at: 152, len: 8, name: 'BUILD 2', values: { kick: 1, kick8: 1, hats: 0.6, ohat: 0.6, clap: 0, perc: 0, crash: 0, rev: 1, bass: 1, riff: 1, acid: 1, arp: 1, mel: 0, pad: 1, bleep: 1, riser: 1, sweep: 1 } },
  { at: 160, len: 32, name: 'DROP 3', values: { kick: 1, kick8: 0, hats: 1, ohat: 1, clap: 1, perc: 1, crash: 1, rev: 0, bass: 1, riff: 1, acid: 1, arp: 1, mel: 0.7, pad: 0, bleep: 1, riser: 0, sweep: 0 } },
  { at: 192, len: 16, name: 'OUTRO', values: { kick: 1, kick8: 0, hats: 0.6, ohat: 0.6, clap: 0, perc: 0.5, crash: 0, rev: 0, bass: 1, riff: 0, acid: 0, arp: 0, mel: 0, pad: 0, bleep: 0, riser: 0, sweep: 0 } },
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

// ---------- CUTOFF AUTOMATION ----------
// multipliers on the slider value (= the PEAK cutoff), exponential ramps.
// Every section starts low (~80 Hz) and opens; the last bar closes it again.
const AUTOMATION = [
  { path: 'low.bass.cut', points: [[0, 0.045], [15, 0.045], [16, 0.045], [24, 0.12], [31, 0.3], [32, 0.1], [40, 0.35], [47, 0.6], [48, 0.2], [56, 0.5], [64, 0.35], [72, 0.7], [79, 1], [80, 0.1], [95, 0.1], [96, 0.08], [103, 0.9], [104, 0.4], [112, 0.8], [120, 0.5], [128, 1], [135, 0.8], [136, 0.1], [151, 0.1], [152, 0.1], [159, 1], [160, 0.5], [168, 1], [176, 0.6], [184, 1], [191, 1], [192, 0.6], [207, 0.045], [208, 0.045]] },
  { path: 'lead.acid.cut', points: [[0, 0.03], [15, 0.03], [16, 0.03], [31, 0.03], [32, 0.03], [47, 0.03], [48, 0.04], [56, 0.2], [64, 0.1], [72, 0.5], [79, 0.9], [80, 0.05], [95, 0.05], [96, 0.1], [103, 1], [104, 0.2], [112, 0.7], [120, 0.3], [128, 0.9], [135, 1], [136, 0.05], [151, 0.05], [152, 0.1], [159, 1], [160, 0.3], [168, 0.9], [176, 0.4], [184, 1], [191, 1], [192, 0.03], [207, 0.03], [208, 0.03]] },
  { path: 'lead.arp.cut', points: [[0, 0.03], [15, 0.03], [16, 0.03], [31, 0.03], [32, 0.05], [40, 0.2], [47, 0.5], [48, 0.15], [56, 0.5], [64, 0.25], [72, 0.7], [79, 0.9], [80, 0.2], [88, 0.5], [95, 0.9], [96, 0.3], [103, 1], [104, 0.3], [112, 0.8], [120, 0.4], [128, 1], [135, 1], [136, 0.1], [151, 1], [152, 0.4], [159, 1], [160, 0.4], [176, 1], [191, 1], [192, 0.03], [207, 0.03], [208, 0.03]] },
  { path: 'lead.mel.cut', points: [[0, 0.04], [15, 0.04], [16, 0.04], [31, 0.04], [32, 0.04], [47, 0.04], [48, 0.04], [79, 0.04], [80, 0.04], [88, 0.3], [95, 0.8], [96, 0.04], [103, 0.04], [104, 0.04], [135, 0.04], [136, 0.05], [144, 0.4], [151, 1], [152, 0.04], [159, 0.04], [160, 0.5], [191, 0.8], [192, 0.04], [207, 0.04], [208, 0.04]] },
  { path: 'lead.pad.cut', points: [[0, 0.04], [15, 0.5], [16, 0.5], [31, 0.2], [32, 0.1], [47, 0.1], [48, 0.1], [79, 0.1], [80, 0.05], [95, 0.8], [96, 0.8], [103, 1], [104, 0.1], [135, 0.1], [136, 0.05], [151, 1], [152, 0.8], [159, 1], [160, 0.1], [191, 0.1], [192, 0.3], [207, 0.04], [208, 0.04]] },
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
// Synth kick: sine, pitch drops from `punch` semitones above `tune` (MIDI) down
// to the note in 40 ms (negative penv + pattack = downward sweep), + a short
// high-passed 909 click for the attack. Straight 4/4.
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

// ================= DRUMS =================
$: s('hh*16')
  .bank('RolandTR909')
  .hpf(6000)
  .gain(drums.hats.vol.mul("[.4 .6 .5 .8]*4").mul(onDrums).mul(tlOr('hats')))

// open hat on the offbeat: the psytrance 'tss'
$: s('[~ oh]*4')
  .bank('RolandTR909')
  .hpf(5000)
  .clip(1)
  .release(0.02)
  .gain(drums.ohat.vol.mul(onDrums).mul(tlOr('ohat')))

$: s('~ cp ~ cp')
  .bank('RolandTR909')
  .room(verb)
  .gain(drums.clap.vol.mul(onDrums).mul(tlOr('clap')))

// tribal toms, syncopated 16ths, low in the mix
$: s('~ ~ ht ~ ~ mt ~ ~ ~ ~ lt ~ ~ ~ mt ~')
  .bank('RolandTR909')
  .hpf(150)
  .gain(drums.perc.vol.mul(onDrums).mul(tlOr('perc')))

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

// ================= ROLLING BASS =================
// 16ths in the gaps between the kicks (rest on each kick, three notes after it)
const bassRoll = note('<[~ a1 a1 a1 ~ a1 a1 a1 ~ a1 a1 a1 ~ a1 a1 a1] [~ a1 a1 a2 ~ a1 a1 a1 ~ a1 a1 a2 ~ a1 a1 a1] [~ a1 a1 a1 ~ a1 a1 a1 ~ a1 a1 a1 ~ a1 a1 a1] [~ a1 a1 bb1 ~ a1 a1 bb1 ~ a1 a1 a2 ~ a2 a1 bb1]>')
const bassDark = note('<[~ a1 a1 eb2 ~ a1 a1 a1 ~ a1 bb1 a1 ~ a1 a1 eb2] [~ a1 bb1 a1 ~ a1 a2 a1 ~ a1 a1 bb1 ~ c2 bb1 a1] [~ a1 a1 eb2 ~ a1 a1 a1 ~ a1 bb1 a1 ~ a1 a1 eb2] [~ a1 a1 bb1 ~ a1 a1 e2 ~ a1 a1 f2 ~ e2 bb1 a1]>')

const bassVoice = (pat, k) => pat
  .s('sawtooth')
  .clip(0.9)
  .hpf(35)
  .lpf(low.bass.cut.mul(autoCurve('low.bass.cut')))
  .lpq(low.bass.res)
  .lpenv(3)
  .lpd(0.09)
  .distort(low.bass.drive)
  .gain(low.bass.vol.mul(0.5).mul(onLow).mul(isRiff(k)).mul(tlOr('bass')))

$: bassVoice(bassRoll, 0)
$: bassVoice(bassDark, 1)

// ================= LEAD =================
// squelchy acid, 4-bar phrase
$: note('<[a1 a1 a2 a1 ~ a1 a2 bb1 a1 a1 a2 a1 c2 a1 a2 e2] [a1 a2 a1 a1 bb1 a2 bb1 g2 a1 a2 a1 a1 e2 c2 bb1 a2] [a1 a1 a2 a1 ~ a1 a2 bb1 a1 a1 a2 a1 c2 a1 a2 e2] [a1 a1 a2 a1 bb1 a1 a2 g2 a1 e2 e2 c2 bb1 a1 g1 a1]>')
  .s('sawtooth')
  .clip(0.7)
  .lpf(lead.acid.cut.mul(autoCurve('lead.acid.cut')))
  .lpq(lead.acid.res)
  .lpenv(4)
  .lpd(0.15)
  .distort(0.5)
  .gain(lead.acid.vol.mul(0.5).mul(onLead).mul(tlOr('acid', pure(0.7))))

// hypnotic 16th arpeggio (Am / Bb / Am / G -> E at the turnaround), dotted-8th echo
$: note('<[a3 c4 e4 a4 c4 e4 a4 c5 a3 c4 e4 a4 bb4 a4 e4 c4] [bb3 d4 f4 bb4 d4 f4 bb4 d5 bb3 d4 f4 bb4 a4 f4 d4 bb3] [a3 c4 e4 a4 c4 e4 a4 c5 a3 c4 e4 a4 g4 e4 c4 a3] [g3 bb3 d4 g4 bb3 d4 g4 bb4 e3 g#3 b3 e4 g#3 b3 e4 g#4]>')
  .s('sawtooth')
  .decay(0.12)
  .sustain(0)
  .lpf(lead.arp.cut.mul(autoCurve('lead.arp.cut')))
  .lpq(4)
  .delay(0.35)
  .delaytime((60 / BPM) * 0.75)
  .delayfeedback(0.45)
  .gain(lead.arp.vol.mul(0.4).mul(onLead).mul(tlOr('arp')))

// sparse dark melody for the breakdowns
$: note('<[a4 ~ c5 ~ bb4 ~ a4 ~] [e4 ~ ~ f4 ~ e4 ~ ~] [a4 ~ c5 ~ d5 ~ c5 bb4] [a4 ~ ~ ~ ~ ~ e4 ~]>')
  .s('supersaw')
  .detune(0.4)
  .decay(0.4)
  .sustain(0.2)
  .lpf(lead.mel.cut.mul(autoCurve('lead.mel.cut')))
  .room(0.5)
  .delay(0.4)
  .delaytime((60 / BPM) * 0.75)
  .delayfeedback(0.5)
  .gain(lead.mel.vol.mul(0.4).mul(onLead).mul(tlOr('mel', pure(0))))

// dark pad: one chord per 2 bars (Am add b2 / Bb / Am / Gm), slow attack
$: note('<[a2,e3,bb3] [bb2,f3,c4] [a2,e3,c4] [g2,d3,f3]>')
  .slow(2)
  .s('supersaw')
  .detune(0.5)
  .attack(0.5)
  .release(1)
  .clip(1)
  .lpf(lead.pad.cut.mul(autoCurve('lead.pad.cut')))
  .room(0.5)
  .gain(lead.pad.vol.mul(0.35).mul(onLead).mul(tlOr('pad', pure(0))))

// glitch bleeps: sparse high sine blips with a long echo
$: note('<[~ ~ a6 ~ ~ ~ e6 ~ ~ bb6 ~ ~ ~ ~ ~ ~] [~ ~ ~ ~ e6 ~ ~ a6 ~ ~ ~ ~ c7 ~ ~ ~]>')
  .s('sine')
  .decay(0.08)
  .sustain(0)
  .delay(0.5)
  .delaytime((60 / BPM) * 0.75)
  .delayfeedback(0.55)
  .room(0.3)
  .gain(lead.bleep.vol.mul(onLead).mul(tlOr('bleep', pure(0))))

// noise sweep: band-passed noise, slow motion (breakdowns / builds)
$: s('white')
  .bpf(sine.range(300, 5000).slow(4))
  .bpq(5)
  .gain(lead.sweep.vol.mul(0.4).mul(onLead).mul(tlOr('sweep', pure(0))))

$: s('white')
  .attack(0.01)
  .hpf(saw.range(400, 10000).slow(8))
  .gain(lead.riser.vol.mul(saw.range(0, 1).slow(8)).mul(0.5).mul(onLead).mul(tlOr('riser', pure(0))))
