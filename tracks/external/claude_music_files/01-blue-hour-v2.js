// BLUE HOUR v2 · acid jazz · 92 BPM · D dorian
// v2: the solo voice is switchable (Rhodes / Moog) and the Rhodes solo gets
// length-following vibrato — a short note stays dry, a held note sings. All of
// the solo's tone controls live in the mixer (Keys → Rhodes solo / Moog solo).
// Compare voices in SONG (seek to a solo) or HOLD (pick a solo bar): the LOOP
// keeps the old arrangement, where the solo lane is off.
// Same sound world as 04-crate-changes: crate drums, GM Rhodes chord bed (held, phaser), GM acoustic bass,
// a GM Rhodes for the head, and the solo on either GM Rhodes or a Moog-style saw voice.
// Plain notes, one string per bar, 16 steps per bar.
// A swung-16ths feel (swingBy) on every lane; a cycle is one 4/4 bar at 92 BPM.
// Form: INTRO 8 | HEAD (A A B A) 32 | SOLO 1 (A A B A) 32 | SOLO 2 (A A B, last A = head out) 32 | OUTRO 8 = 112 bars
// A: Dm9 | Dm9 | G13 | G13 | Fmaj9 | Fmaj9 | Em7(11) | Eb13 (chromatic bass F-E-Eb-D into the next A)
// B: Bbmaj9 | Bbmaj9 | Gm9 | C13 | Fmaj9 | Fmaj9 | Em7b5 | A9sus4 (relative major, ii-V back to Dm9)
// @roots d d g g f f e eb

setcps(92 / 240) // one cycle = one 4/4 bar at 92 BPM

if (typeof samples === 'function') {
  samples('github:eddyflux/crate')
}

// ── transport ───────────────────────────────────────────────────
const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
  switches: { soloVoice: ['rhodes', 'moog'] },
}
const play = slider(1, 0, 2, 1) // 0 LOOP, 1 SONG, 2 HOLD
const holdBar = slider(0, 0, 111, 1)
const soloVoice = slider(0, 0, 1, 1) // 0 Rhodes solo, 1 Moog solo

// ── mixer ───────────────────────────────────────────────────────
const verb = slider(0.4, 0, 1, 0.01)

const instruments = {
  drums: {
    name: 'Drums',
    kick: { name: 'Kick', vol: slider(0.6, 0, 1, 0.01), cut: slider(7000, 50, 14000, 100) },
    snare: { name: 'Snare', vol: slider(0.34, 0, 0.8, 0.01), cut: slider(8000, 50, 16000, 100) },
    ghost: { name: 'Ghost snares', vol: slider(0.12, 0, 0.5, 0.01) },
    rim: { name: 'Rim', vol: slider(0.2, 0, 0.6, 0.01) },
    hat: { name: 'Hat', vol: slider(0.16, 0, 0.5, 0.01), cut: slider(9000, 50, 16000, 100) },
    oh: { name: 'Open hat', vol: slider(0.12, 0, 0.5, 0.01) },
    ride: { name: 'Ride', vol: slider(0.14, 0, 0.5, 0.01), cut: slider(8000, 50, 16000, 100) },
    conga: { name: 'Conga', vol: slider(0.3, 0, 0.8, 0.01) },
    shaker: { name: 'Shaker', vol: slider(0.14, 0, 0.5, 0.01) },
  },
  keys: {
    name: 'Keys',
    chords: { name: 'Rhodes chords', vol: slider(0.32, 0, 1.2, 0.01) },
    head: { name: 'Rhodes head', vol: slider(0.55, 0, 1, 0.01), cut: slider(5000, 50, 12000, 100) },
    solo: {
      name: 'Rhodes solo',
      vol: slider(0.6, 0, 1, 0.01),
      cut: slider(6000, 50, 12000, 100),
      q: slider(1, 0, 12, 0.1),
      attack: slider(0.005, 0, 0.5, 0.005),
      decay: slider(0.05, 0.005, 2, 0.005),
      sustain: slider(1, 0, 1, 0.01),
      release: slider(0.05, 0.01, 2, 0.01),
      vibRate: slider(5, 1, 9, 0.1),
      vibDepth: slider(0.3, 0, 1.2, 0.01),
      vibRamp: slider(4, 1, 10, 0.5),
      delay: slider(0.25, 0, 1, 0.01),
      delayTime: slider(0.489, 0.05, 1, 0.001),
      delayFb: slider(0.35, 0, 0.85, 0.01),
      room: slider(0.6, 0, 1, 0.01),
      pan: slider(0.5, 0, 1, 0.01),
    },
  },
  low: {
    name: 'Low',
    bass: { name: 'Acoustic bass', vol: slider(0.85, 0, 1.2, 0.01) },
  },
  moog: {
    name: 'Moog',
    solo: {
      name: 'Moog solo',
      vol: slider(0.8, 0, 1.5, 0.01),
      cut: slider(1700, 50, 6000, 50),
      q: slider(1.5, 0, 6, 0.1),
      unison: slider(2, 1, 4, 1),
      spread: slider(0.35, 0, 1, 0.01),
      detune: slider(0.06, 0, 0.3, 0.01),
      hpf: slider(90, 50, 800, 5),
      attack: slider(0.05, 0, 0.6, 0.005),
      decay: slider(0.45, 0.05, 2, 0.01),
      sustain: slider(0.85, 0, 1, 0.01),
      release: slider(0.6, 0.05, 3, 0.01),
      vibRate: slider(4.5, 1, 9, 0.1),
      vibDepth: slider(0.08, 0, 0.4, 0.01),
      delay: slider(0.18, 0, 1, 0.01),
      delayTime: slider(0.489, 0.05, 1, 0.001),
      delayFb: slider(0.28, 0, 0.85, 0.01),
      room: slider(0.55, 0, 1, 0.01),
      pan: slider(0.5, 0, 1, 0.01),
    },
  },
  fx: {
    reverb: { name: 'Reverb', size: slider(4, 1, 8, 0.1) },
  },
}
const { drums, keys, low, moog, fx } = instruments

// ── form: 112 bars ──────────────────────────────────────────────
// every gated key is listed in every section (HOLD mode reads the section, not the history)
const TIMELINE = [
  { bars: 8, name: 'INTRO', values: { kick: 0, snare: 0, ghost: 0, rim: 0, hat: 0, oh: 0, ride: 0, conga: 1, shaker: 1, bass1: 0, bass2: 0, head: 0, solo: 0 } },
  { bars: 8, name: 'HEAD A1', values: { kick: 1, snare: 1, ghost: 1, rim: 0, hat: 1, oh: 0, ride: 0, conga: 0, shaker: 1, bass1: 1, bass2: 0, head: 1, solo: 0 } },
  { bars: 8, name: 'HEAD A2', values: { kick: 1, snare: 1, ghost: 1, rim: 0, hat: 1, oh: 1, ride: 0, conga: 1, shaker: 1, bass1: 1, bass2: 0, head: 1, solo: 0 } },
  { bars: 8, name: 'HEAD B', values: { kick: 1, snare: 0, ghost: 1, rim: 1, hat: 0, oh: 0, ride: 1, conga: 1, shaker: 0, bass1: 1, bass2: 0, head: 1, solo: 0 } },
  { bars: 8, name: 'HEAD A3', values: { kick: 1, snare: 1, ghost: 1, rim: 0, hat: 1, oh: 1, ride: 0, conga: 1, shaker: 1, bass1: 1, bass2: 0, head: 1, solo: 0 } },
  { bars: 8, name: 'SOLO 1 A1', values: { kick: 1, snare: 1, ghost: 1, rim: 0, hat: 1, oh: 0, ride: 0, conga: 0, shaker: 1, bass1: 0, bass2: 1, head: 0, solo: 1 } },
  { bars: 8, name: 'SOLO 1 A2', values: { kick: 1, snare: 1, ghost: 1, rim: 0, hat: 1, oh: 1, ride: 0, conga: 1, shaker: 1, bass1: 0, bass2: 1, head: 0, solo: 1 } },
  { bars: 8, name: 'SOLO 1 B', values: { kick: 1, snare: 0, ghost: 1, rim: 1, hat: 0, oh: 0, ride: 1, conga: 1, shaker: 0, bass1: 0, bass2: 1, head: 0, solo: 1 } },
  { bars: 8, name: 'SOLO 1 A3', values: { kick: 1, snare: 1, ghost: 1, rim: 0, hat: 1, oh: 1, ride: 1, conga: 1, shaker: 1, bass1: 0, bass2: 1, head: 0, solo: 1 } },
  { bars: 8, name: 'SOLO 2 A1', values: { kick: 1, snare: 1, ghost: 1, rim: 0, hat: 1, oh: 1, ride: 1, conga: 1, shaker: 1, bass1: 0, bass2: 1, head: 0, solo: 1 } },
  { bars: 8, name: 'SOLO 2 A2', values: { kick: 1, snare: 1, ghost: 1, rim: 0, hat: 1, oh: 1, ride: 1, conga: 1, shaker: 1, bass1: 0, bass2: 1, head: 0, solo: 1 } },
  { bars: 8, name: 'SOLO 2 B', values: { kick: 1, snare: 0, ghost: 1, rim: 1, hat: 0, oh: 0, ride: 1, conga: 1, shaker: 1, bass1: 0, bass2: 1, head: 0, solo: 1 } },
  { bars: 8, name: 'HEAD OUT', values: { kick: 1, snare: 1, ghost: 1, rim: 0, hat: 1, oh: 1, ride: 0, conga: 1, shaker: 1, bass1: 1, bass2: 0, head: 1, solo: 0 } },
  { bars: 8, name: 'OUTRO', values: { kick: 0, snare: 0, ghost: 0, rim: 0, hat: 0, oh: 0, ride: 0, conga: 1, shaker: 1, bass1: 1, bass2: 0, head: 0, solo: 0 } },
]

const tlCurve = (key) => {
  let last = 0
  const segs = []
  for (const sec of TIMELINE) {
    if (Object.prototype.hasOwnProperty.call(sec.values, key)) last = sec.values[key]
    if (sec.bars > 0) segs.push([sec.bars, pure(last)])
  }
  return arrange(...segs)
}
const state = play.fmap((v) => Math.round(v))
const songGate = state.fmap((v) => (v === 1 ? 1 : 0))
const loopGate = state.fmap((v) => (v === 0 ? 1 : 0))
const holdGate = state.fmap((v) => (v === 2 ? 1 : 0))
const sectionAt = (bar) => {
  let at = 0
  for (let i = 0; i < TIMELINE.length; i++) {
    at += TIMELINE[i].bars
    if (bar < at) return i
  }
  return TIMELINE.length - 1
}
const holdIndex = holdBar.fmap((bar) => sectionAt(Math.max(0, Math.round(bar))))
const sectionValue = (key) => holdIndex.pick(TIMELINE.map((sec) => pure(sec.values[key] ?? 0)))
const tlOr = (key, loopLevel = pure(1)) =>
  tlCurve(key).mul(songGate).add(loopLevel.mul(loopGate)).add(sectionValue(key).mul(holdGate))
const gateOf = (key, loop = 1) => tlOr(key, pure(loop)).fmap((v) => v > 0.001)

// ── voice + vibrato helpers ─────────────────────────────────────
// The solo switches between two complete voices; each lane keeps its own knobs.
const voiceGate = (idx) => soloVoice.fmap((v) => Math.round(v) === idx)

// A slider sampled at one instant, so it can be read inside withHap.
const signalAt = (sig, t) => {
  if (typeof sig === 'number') return sig
  const at = Number(t)
  const hs = sig.queryArc(at, at + 1 / 2048)
  return hs.length ? Number(hs[hs.length - 1].value) : 0
}

// Vibrato follows note length: one 16th stays dry, `ramp` sixteenths reach full
// depth (the depth itself comes from the lane's vibDepth slider).
const vibByLength = (ramp, curve = 1.4) => (pat) =>
  pat.withHap((hap) => {
    if (!hap.value || typeof hap.value !== 'object') return hap
    const steps = hap.duration.valueOf() * 16
    const full = Math.max(1, signalAt(ramp, hap.part.begin))
    const k = Math.pow(Math.min(1, Math.max(0, (steps - 1) / full)), curve)
    return hap.withValue((v) =>
      k <= 0 ? { ...v, vib: 0, vibmod: 0 } : { ...v, vibmod: (v.vibmod ?? 0) * k },
    )
  })

// ── material: one bar per string, 16 steps per bar ──────────────
const phrase = (bars) => m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')
const SW = 0.2 // swung 16ths: the second 16th of each 8th falls at 60%

// Harmony: Rhodes voicings, smooth voice leading (every voice moves by step or stays)
const Dm9 = '[f3,a3,c4,e4,g4]'
const G13 = '[f3,b3,d4,e4,a4]'
const Fmaj9 = '[a3,c4,e4,g4,b4]'
const Em7 = '[g3,b3,d4,e4,a4]'
const Eb13 = '[g3,bb3,c4,db4,f4]'
const Bbmaj9 = '[a3,c4,d4,f4,g4]'
const Gm9 = '[bb3,d4,f4,a4,c5]'
const C13 = '[bb3,d4,e4,g4,a4]'
const Em7b5 = '[g3,bb3,d4,e4,a4]'
const A9sus = '[g3,b3,d4,e4,a4]'
// two bars per chord (a pair like [Em7 Eb13] = one bar each); 32 bars, starts after the 8-bar intro
const CHORDS = note(m('<' + [
  Dm9, G13, Fmaj9, '[' + Em7 + ' ' + Eb13 + ']',
  Dm9, G13, Fmaj9, '[' + Em7 + ' ' + Eb13 + ']',
  Bbmaj9, '[' + Gm9 + ' ' + C13 + ']', Fmaj9, '[' + Em7b5 + ' ' + A9sus + ']',
  Dm9, G13, Fmaj9, '[' + Em7 + ' ' + Eb13 + ']',
].join(' ') + '>')).slow(2).late(8)

// Bass: roots with octave pops, chromatic descent F-E-Eb-D, approach notes. 32 bars (one chorus).
const BASS_HEAD = note(phrase([
  'd2 ~ ~ d3 ~ ~ ~ a2 ~ ~ d2 ~ ~ ~ f2 ~',  // A1 Dm9
  'd2 ~ ~ ~ ~ d3 ~ ~ c3 ~ ~ a2 ~ ~ ~ ~',  // A2 Dm9
  'g2 ~ ~ g1 ~ ~ ~ d2 ~ ~ g2 ~ ~ ~ f2 ~',  // A3 G13
  'g2 ~ ~ ~ ~ g1 ~ ~ f2 ~ ~ d2 ~ ~ e2 ~',  // A4 G13
  'f2 ~ ~ f1 ~ ~ ~ c2 ~ ~ f2 ~ ~ ~ a2 ~',  // A5 Fmaj9
  'f2 ~ ~ ~ ~ f1 ~ ~ e2 ~ ~ c2 ~ ~ ~ ~',  // A6 Fmaj9
  'e2 ~ ~ e1 ~ ~ ~ b1 ~ ~ e2 ~ ~ ~ g2 ~',  // A7 Em7(11)
  'eb2 ~ ~ eb2 ~ ~ ~ bb1 ~ ~ db2 ~ ~ ~ ~ d2',  // A8 Eb13
  'd2 ~ ~ d3 ~ ~ ~ a2 ~ ~ d2 ~ ~ ~ f2 ~',  // A1 Dm9
  'd2 ~ ~ ~ ~ d3 ~ ~ c3 ~ ~ a2 ~ ~ ~ ~',  // A2 Dm9
  'g2 ~ ~ g1 ~ ~ ~ d2 ~ ~ g2 ~ ~ ~ f2 ~',  // A3 G13
  'g2 ~ ~ ~ ~ g1 ~ ~ f2 ~ ~ d2 ~ ~ e2 ~',  // A4 G13
  'f2 ~ ~ f1 ~ ~ ~ c2 ~ ~ f2 ~ ~ ~ a2 ~',  // A5 Fmaj9
  'f2 ~ ~ ~ ~ f1 ~ ~ e2 ~ ~ c2 ~ ~ ~ ~',  // A6 Fmaj9
  'e2 ~ ~ e1 ~ ~ ~ b1 ~ ~ e2 ~ ~ ~ g2 ~',  // A7 Em7(11)
  'eb2 ~ ~ eb2 ~ ~ ~ bb1 ~ ~ db2 ~ ~ ~ ~ d2',  // A8 Eb13
  'bb1 ~ ~ bb2 ~ ~ ~ f2 ~ ~ bb1 ~ ~ ~ d2 ~',  // B1 Bbmaj9
  'bb1 ~ ~ ~ ~ bb2 ~ ~ a2 ~ ~ f2 ~ ~ ~ ~',  // B2 Bbmaj9
  'g1 ~ ~ g2 ~ ~ ~ d2 ~ ~ g1 ~ ~ ~ bb1 ~',  // B3 Gm9
  'c2 ~ ~ c3 ~ ~ ~ g2 ~ ~ e2 ~ ~ bb1 ~ ~',  // B4 C13
  'f2 ~ ~ f1 ~ ~ ~ c2 ~ ~ f2 ~ ~ ~ a2 ~',  // B5 Fmaj9
  'f2 ~ ~ ~ ~ f1 ~ ~ e2 ~ ~ c2 ~ ~ ~ ~',  // B6 Fmaj9
  'e2 ~ ~ e1 ~ ~ ~ bb1 ~ ~ e2 ~ ~ ~ g2 ~',  // B7 Em7b5
  'a1 ~ ~ a2 ~ ~ ~ e2 ~ ~ g2 ~ ~ ~ ~ d2',  // B8 A9sus4
  'd2 ~ ~ d3 ~ ~ ~ a2 ~ ~ d2 ~ ~ ~ f2 ~',  // A1 Dm9
  'd2 ~ ~ ~ ~ d3 ~ ~ c3 ~ ~ a2 ~ ~ ~ ~',  // A2 Dm9
  'g2 ~ ~ g1 ~ ~ ~ d2 ~ ~ g2 ~ ~ ~ f2 ~',  // A3 G13
  'g2 ~ ~ ~ ~ g1 ~ ~ f2 ~ ~ d2 ~ ~ e2 ~',  // A4 G13
  'f2 ~ ~ f1 ~ ~ ~ c2 ~ ~ f2 ~ ~ ~ a2 ~',  // A5 Fmaj9
  'f2 ~ ~ ~ ~ f1 ~ ~ e2 ~ ~ c2 ~ ~ ~ ~',  // A6 Fmaj9
  'e2 ~ ~ e1 ~ ~ ~ b1 ~ ~ e2 ~ ~ ~ g2 ~',  // A7 Em7(11)
  'eb2 ~ ~ eb2 ~ ~ ~ bb1 ~ ~ db2 ~ ~ ~ ~ d2',  // A8 Eb13
])).late(8)

// Bass for the solos: same notes, plus ghost notes and approach notes.
const BASS_SOLO = note(phrase([
  'd2 ~ ~ d3 ~ ~ ~ a2 ~ ~ d2 ~ ~ ~ f2 ~',  // A1 Dm9
  'd2 ~ ~ ~ ~ d3 ~ ~ c3 ~ ~ a2 ~ ~ g2 ~',  // A2 Dm9
  'g2 ~ ~ g1 ~ ~ ~ d2 ~ ~ g2 g2 ~ ~ f2 ~',  // A3 G13
  'g2 ~ ~ ~ ~ g1 ~ ~ f2 ~ ~ d2 ~ ~ e2 ~',  // A4 G13
  'f2 ~ ~ f1 ~ ~ ~ c2 ~ ~ f2 ~ ~ ~ a2 ~',  // A5 Fmaj9
  'f2 ~ ~ ~ ~ f1 ~ ~ e2 ~ ~ c2 ~ ~ e2 ~',  // A6 Fmaj9
  'e2 ~ ~ e1 ~ ~ ~ b1 ~ ~ e2 ~ ~ ~ g2 ~',  // A7 Em7(11)
  'eb2 ~ ~ eb2 ~ eb1 ~ bb1 ~ ~ db2 eb2 ~ ~ ~ d2',  // A8 Eb13
  'd2 ~ ~ d3 ~ d1 ~ a2 ~ ~ d2 d2 ~ ~ f2 ~',  // A1 Dm9
  'd2 ~ ~ ~ ~ d3 ~ ~ c3 ~ ~ a2 ~ ~ ~ ~',  // A2 Dm9
  'g2 ~ ~ g1 ~ ~ ~ d2 ~ ~ g2 ~ ~ ~ f2 ~',  // A3 G13
  'g2 ~ ~ ~ ~ g1 ~ ~ f2 ~ ~ d2 ~ ~ e2 ~',  // A4 G13
  'f2 ~ ~ f1 ~ ~ ~ c2 ~ ~ f2 f2 ~ ~ a2 ~',  // A5 Fmaj9
  'f2 ~ ~ ~ ~ f1 ~ ~ e2 ~ ~ c2 ~ ~ e2 ~',  // A6 Fmaj9
  'e2 ~ ~ e1 ~ e1 ~ b1 ~ ~ e2 e2 ~ ~ g2 ~',  // A7 Em7(11)
  'eb2 ~ ~ eb2 ~ eb1 ~ bb1 ~ ~ db2 eb2 ~ ~ ~ d2',  // A8 Eb13
  'bb1 ~ ~ bb2 ~ ~ ~ f2 ~ ~ bb1 bb1 ~ ~ d2 ~',  // B1 Bbmaj9
  'bb1 ~ ~ ~ ~ bb2 ~ ~ a2 ~ ~ f2 ~ ~ ~ ~',  // B2 Bbmaj9
  'g1 ~ ~ g2 ~ g1 ~ d2 ~ ~ g1 g1 ~ ~ bb1 ~',  // B3 Gm9
  'c2 ~ ~ c3 ~ c1 ~ g2 ~ ~ e2 c2 ~ bb1 ~ ~',  // B4 C13
  'f2 ~ ~ f1 ~ ~ ~ c2 ~ ~ f2 f2 ~ ~ a2 ~',  // B5 Fmaj9
  'f2 ~ ~ ~ ~ f1 ~ ~ e2 ~ ~ c2 ~ ~ ~ ~',  // B6 Fmaj9
  'e2 ~ ~ e1 ~ e1 ~ bb1 ~ ~ e2 ~ ~ ~ g2 ~',  // B7 Em7b5
  'a1 ~ ~ a2 ~ ~ ~ e2 ~ ~ g2 ~ ~ ~ ~ d2',  // B8 A9sus4
  'd2 ~ ~ d3 ~ ~ ~ a2 ~ ~ d2 ~ ~ ~ f2 ~',  // A1 Dm9
  'd2 ~ ~ ~ ~ d3 ~ ~ c3 ~ ~ a2 ~ ~ ~ ~',  // A2 Dm9
  'g2 ~ ~ g1 ~ g1 ~ d2 ~ ~ g2 ~ ~ ~ f2 ~',  // A3 G13
  'g2 ~ ~ ~ ~ g1 ~ ~ f2 ~ ~ d2 ~ ~ e2 ~',  // A4 G13
  'f2 ~ ~ f1 ~ ~ ~ c2 ~ ~ f2 ~ ~ ~ a2 ~',  // A5 Fmaj9
  'f2 ~ ~ ~ ~ f1 ~ ~ e2 ~ ~ c2 ~ ~ e2 ~',  // A6 Fmaj9
  'e2 ~ ~ e1 ~ ~ ~ b1 ~ ~ e2 ~ ~ ~ g2 ~',  // A7 Em7(11)
  'eb2 ~ ~ eb2 ~ ~ ~ bb1 ~ ~ db2 eb2 ~ ~ ~ d2',  // A8 Eb13
])).late(8)

// Kick: 8-bar phrase, syncopated; the sample changes bar by bar.
const KICK = phrase([
  'x ~ ~ ~ ~ ~ x ~ ~ ~ x ~ ~ ~ ~ ~',
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~',
  'x ~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~',
  'x ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~',
  'x ~ ~ ~ ~ ~ x ~ ~ ~ x ~ ~ ~ ~ ~',
  'x ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~',
  'x ~ ~ x ~ ~ x ~ ~ ~ x ~ ~ ~ ~ ~',
  'x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ x ~',
])
const KICK_N = m('<7 13 7 22 7 13 30 22>')

// Snare on 2 and 4, with soft ghost snares around it (a different set every bar).
const BACKBEAT = m('~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~')
const SNARE_N = m('<21 4 21 21 4 21 21 4>')
const GHOST = phrase([
  '~ ~ ~ x ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~ ~ x',
  '~ ~ x ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ x ~',
  '~ ~ ~ x ~ ~ ~ x ~ ~ ~ ~ ~ x ~ ~',
  '~ ~ ~ x ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ x',
  '~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ x ~ ~ ~ ~',
  '~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ x ~ x ~ ~',
  '~ ~ ~ x ~ ~ x ~ ~ ~ ~ ~ ~ x ~ x',
])
const GHOST_N = m('<28 35 37 28 35 28 37 35>')

// Rim on beat 4 (bridge): the dry cross-stick replaces the snare.
const RIM = m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~')

// Hat: sixteenths with a gentle accent shape; open hat on the "a" of 4 in some bars.
const HAT_N = m('<41 38 41 47>')
const OPEN = phrase([
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~',
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  '~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~',
])

// Ride: eighths with a skip; two samples alternate.
const RIDE = phrase([
  'x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~',
  'x ~ x ~ ~ ~ x ~ x ~ x ~ ~ ~ x ~',
])
const RIDE_N = m('<10 17>')

// Conga: a tumbao-like figure, open and slap.
const CONGA = phrase([
  '~ ~ ~ x ~ ~ x ~ ~ ~ ~ x ~ x ~ ~',
  '~ ~ ~ x ~ ~ x ~ ~ ~ ~ x ~ ~ x ~',
  '~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ x ~ ~',
  '~ ~ x ~ ~ ~ x ~ ~ x ~ ~ ~ x ~ x',
])
const CONGA_N = m('[8 5 9 8]*4')

// Shaker: constant sixteenths, very soft.
const SHAKER_N = m('<9 4 11 4>')

// Head: 32 bars. A = a hook on the 5th of each chord, answered by a pickup into the next chord;
// B = long notes in the upper register.
const HEAD = note(phrase([
  'a4 _ _ c5 d5 _ ~ ~ c5 _ a4 _ ~ ~ ~ ~',  // A1 Dm9
  '~ ~ g4 _ ~ ~ a4 _ ~ ~ f4 _ ~ ~ b4 _',  // A2 Dm9
  'd5 _ _ f5 g5 _ ~ ~ f5 _ d5 _ ~ ~ ~ ~',  // A3 G13
  '~ ~ c5 _ ~ ~ d5 _ ~ ~ b4 _ ~ ~ c5 _',  // A4 G13
  'c5 _ _ e5 f5 _ ~ ~ e5 _ c5 _ ~ ~ ~ ~',  // A5 Fmaj9
  '~ ~ b4 _ ~ ~ c5 _ ~ ~ a4 _ ~ ~ g4 _',  // A6 Fmaj9
  'g4 _ _ ~ f4 _ ~ ~ e4 _ ~ ~ d4 _ _ ~',  // A7 Em7(11)
  'bb4 _ ~ g4 f4 _ ~ ~ db4 _ ~ ~ c4 _ ~ d4',  // A8 Eb13
  'a4 _ _ c5 d5 _ ~ ~ c5 _ a4 _ ~ ~ ~ ~',  // A1 Dm9
  '~ ~ g4 _ ~ ~ a4 _ ~ ~ f4 _ ~ ~ b4 _',  // A2 Dm9
  'd5 _ _ f5 g5 _ ~ ~ f5 _ d5 _ ~ ~ ~ ~',  // A3 G13
  '~ ~ c5 _ ~ ~ d5 _ ~ ~ b4 _ ~ ~ c5 _',  // A4 G13
  'c5 _ _ e5 f5 _ ~ ~ e5 _ c5 _ ~ ~ ~ ~',  // A5 Fmaj9
  '~ ~ b4 _ ~ ~ c5 _ ~ ~ a4 _ ~ ~ g4 _',  // A6 Fmaj9
  'g4 _ _ ~ f4 _ ~ ~ e4 _ ~ ~ d4 _ _ ~',  // A7 Em7(11)
  'bb4 _ ~ g4 f4 _ ~ ~ db4 _ _ _ d4 _ ~ ~',  // A8 Eb13
  'd5 _ _ ~ e5 _ _ _ _ _ e5 _ _ _ _ _',  // B1 Bbmaj9
  'c5 _ _ _ ~ ~ d5 _ _ ~ e5 _ _ _ _ _',  // B2 Bbmaj9
  'f5 _ _ _ _ _ _ f5 _ _ _ ~ a5 _ _ _',  // B3 Gm9
  'bb5 _ a5 a5 _ _ e5 _ c5 _ _ g4 _ _ _ ~',  // B4 C13
  'a4 _ _ _ _ _ ~ b4 _ _ _ _ bb4 _ _ _',  // B5 Fmaj9
  '~ ~ ~ a4 _ _ _ _ c5 _ _ _ _ _ b4 _',  // B6 Fmaj9
  'd5 _ _ ~ ~ ~ ~ ~ bb4 _ _ _ _ _ _ _',  // B7 Em7b5
  '~ ~ ~ ~ g4 _ _ _ _ _ e4 _ _ _ _ _',  // B8 A9sus4
  'a4 _ _ c5 d5 _ ~ ~ c5 _ a4 _ ~ ~ ~ ~',  // A1 Dm9
  '~ ~ g4 _ ~ ~ a4 _ ~ ~ f4 _ ~ ~ b4 _',  // A2 Dm9
  'd5 _ _ f5 g5 _ ~ ~ f5 _ d5 _ ~ ~ ~ ~',  // A3 G13
  '~ ~ c5 _ ~ ~ d5 _ ~ ~ b4 _ ~ ~ c5 _',  // A4 G13
  'c5 _ _ e5 f5 _ ~ ~ e5 _ c5 _ ~ ~ ~ ~',  // A5 Fmaj9
  'a4 _ ~ c5 _ _ ~ ~ g4 _ ~ ~ a4 _ _ _',  // A6 Fmaj9
  'g4 _ _ ~ f4 _ ~ ~ e4 _ ~ ~ d4 _ _ _',  // A7 Em7(11)
  'd4 _ _ _ ~ ~ f4 _ a4 _ _ _ _ _ _ _',  // A8 Eb13
])).late(8)

// Solo: Rhodes, SOLO 1 (A A B A) then SOLO 2 (A A B). 64 bars, starts at bar 40.
const SOLO = note(phrase([
  'a4 _ ~ ~ ~ ~ ~ g4 _ _ ~ ~ a4 ~ ~ ~',  // S1 A1 bar 1
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',  // S1 A1 bar 2
  '~ ~ ~ ~ e4 _ _ ~ ~ ~ f4 _ _ ~ ~ ~',  // S1 A1 bar 3
  'f4 _ ~ ~ ~ ~ a4 _ ~ ~ g4 _ ~ ~ ~ ~',  // S1 A1 bar 4
  '~ ~ ~ a4 _ _ ~ ~ a4 _ ~ ~ ~ ~ b4 _',  // S1 A1 bar 5
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',  // S1 A1 bar 6
  'a4 _ g4 _ a4 _ ~ g4 e4 _ ~ f4 ~ ~ ab4 ~',  // S1 A1 bar 7
  '~ ~ ~ ~ ~ ~ g4 ~ ~ ~ ~ ~ f4 _ _ ~',  // S1 A1 bar 8
  'f4 _ ~ g4 ~ ~ ~ ~ a4 _ ~ ~ ~ ~ ~ ~',  // S1 A2 bar 1
  '~ ~ ~ d5 a4 _ ab4 _ ~ ~ bb4 b4 _ _ e5 _',  // S1 A2 bar 2
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',  // S1 A2 bar 3
  'f5 _ g5 b5 _ ~ g5 ~ e5 ~ ~ bb4 _ ~ ~ ~',  // S1 A2 bar 4
  '~ ~ ~ a4 _ ~ ~ ~ e4 ~ ~ ~ ~ ~ f4 _',  // S1 A2 bar 5
  'a4 _ e5 _ f5 _ ~ c5 d5 ~ ~ c5 _ ~ eb5 ~',  // S1 A2 bar 6
  'd5 _ ~ ~ e5 _ f5 ~ d5 _ _ ~ e5 _ ~ ab5',  // S1 A2 bar 7
  'g5 _ _ ab5 bb5 _ _ g5 ~ ~ g5 _ g5 _ ~ ~',  // S1 A2 bar 8
  '~ ~ ~ a5 _ _ _ _ f5 _ _ _ _ _ e5 _',  // S1 B bar 1
  'd5 _ _ _ a4 _ _ _ _ _ gb4 _ _ _ _ _',  // S1 B bar 2
  'bb4 _ d5 c5 _ _ bb4 _ f4 _ _ a4 _ _ _ _',  // S1 B bar 3
  'a4 _ _ _ c5 _ d5 _ e5 _ _ _ d5 _ _ ab4',  // S1 B bar 4
  'a4 _ _ b4 c5 _ _ c5 _ _ e5 _ f5 _ _ _',  // S1 B bar 5
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',  // S1 B bar 6
  '~ ~ ~ g5 a5 _ c6 _ _ _ a5 g5 _ _ f5 _',  // S1 B bar 7
  '~ ~ g5 a5 e5 _ a5 c6 g5 ~ ~ a5 b5 _ g5 db5',  // S1 B bar 8
  '~ ~ c5 d5 ~ ~ c5 _ f5 ~ d5 _ _ ~ b4 ~',  // S1 A3 bar 1
  '~ ~ ~ c5 c5 _ b4 _ ~ ~ f4 c5 ~ ~ b4 _',  // S1 A3 bar 2
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',  // S1 A3 bar 3
  'b4 ~ ~ g4 e4 ~ ~ f4 _ ~ g4 ~ e4 _ _ ~',  // S1 A3 bar 4
  '~ ~ e4 g4 ~ ~ a4 ~ c5 _ a4 _ ~ ~ g4 ~',  // S1 A3 bar 5
  '~ ~ a4 gb4 g4 ~ a4 c5 d5 ~ ~ g5 f5 _ g5 f5',  // S1 A3 bar 6
  '~ ~ g5 f5 ~ ~ d5 _ b4 _ c5 ~ ~ ~ b4 _',  // S1 A3 bar 7
  'db5 _ ~ ~ g5 ~ eb5 _ db5 _ ~ ~ bb4 _ ~ f5',  // S1 A3 bar 8
  '~ ~ ~ f5 g5 ~ a5 ~ ~ ~ c6 b5 _ ~ c6 ~',  // S2 A1 bar 1
  'c6 _ _ b5 c6 ~ ~ a5 _ ~ f5 ~ g5 _ _ ~',  // S2 A1 bar 2
  '~ ~ f5 d5 b4 _ d5 f5 e5 ~ ~ g5 b5 ~ c6 c6',  // S2 A1 bar 3
  '~ ~ ~ b5 b5 ~ d6 ~ ~ ~ c6 b5 _ ~ ab5 _',  // S2 A1 bar 4
  'a5 _ db6 a5 ~ ~ a5 _ a5 _ ~ ab5 ~ ~ ~ ~',  // S2 A1 bar 5
  'a5 b5 c6 bb5 ~ ~ g5 ~ e5 _ d5 _ e5 d5 a4 ~',  // S2 A1 bar 6
  'g4 ~ ~ ~ b4 ~ b4 _ g4 ~ ~ ~ b4 _ _ ab4',  // S2 A1 bar 7
  'g4 ab4 c5 _ bb4 ~ ab4 g4 c5 _ bb4 ~ bb4 ~ ab4 _',  // S2 A1 bar 8
  'f4 _ b4 c5 b4 ~ d5 _ e5 d5 b4 ~ c5 ~ ~ e5',  // S2 A2 bar 1
  'c5 _ _ e5 d5 _ ~ c5 _ ~ d5 ~ bb4 _ ~ ~',  // S2 A2 bar 2
  'b4 e5 c5 d5 ~ ~ c5 ~ a4 _ f4 ~ a4 a4 b4 _',  // S2 A2 bar 3
  'e5 _ g5 _ b5 ~ c6 ~ b5 ~ f5 _ e5 _ f5 ~',  // S2 A2 bar 4
  'e5 _ ~ d5 e5 _ ~ c5 _ _ c5 ~ eb5 ~ ~ ~',  // S2 A2 bar 5
  'e5 ~ ~ f5 c5 _ ~ e5 _ ~ g5 _ e5 _ ~ ~',  // S2 A2 bar 6
  'd5 _ c5 _ e5 _ e5 _ d5 ~ e5 _ f5 ~ d5 ~',  // S2 A2 bar 7
  '~ ~ ~ db5 eb5 _ f5 _ _ ~ eb5 f5 _ ~ e5 _',  // S2 A2 bar 8
  '~ ~ c5 a4 _ ~ bb4 _ f4 _ c5 _ _ ~ bb4 ~',  // S2 B bar 1
  'a4 b4 c5 ~ f5 ~ d5 e5 bb4 _ g4 ~ f4 ~ e4 _',  // S2 B bar 2
  '~ ~ f4 f4 _ _ f4 ~ g4 _ bb4 _ ~ ~ a4 _',  // S2 B bar 3
  '~ ~ bb4 e5 g5 ~ a5 ab5 bb5 _ ~ bb5 c6 _ c6 a5',  // S2 B bar 4
  'g5 a5 e5 d5 _ ~ c5 ~ c5 ~ d5 _ c5 g4 a4 _',  // S2 B bar 5
  '~ ~ ~ c5 e5 _ f5 ~ ~ ~ e5 d5 _ ~ gb5 ~',  // S2 B bar 6
  'g5 ~ e5 ~ bb4 _ g4 ~ f4 ~ g4 _ a4 _ g4 _',  // S2 B bar 7
  'g4 e4 g4 ~ e4 _ a4 b4 d5 ~ b4 ~ b4 ~ a4 _',  // S2 B bar 8
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',  // (unused) bar 1
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',  // (unused) bar 2
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',  // (unused) bar 3
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',  // (unused) bar 4
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',  // (unused) bar 5
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',  // (unused) bar 6
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',  // (unused) bar 7
  '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',  // (unused) bar 8
])).late(40)

// ── lanes ───────────────────────────────────────────────────────

// RHODES — the chord bed: one voicing per chord, held, phaser.
$: CHORDS.s('gm_epiano1:1')
  .gain(keys.chords.vol)
  .phaser(4)
  .room(verb.mul(0.5)).roomsize(fx.reverb.size)
  .label('keys.chords')

// ACOUSTIC BASS — head chorus and outro
$: BASS_HEAD.s('gm_acoustic_bass')
  .gain(low.bass.vol)
  .swingBy(SW, 8)
  .mask(gateOf('bass1'))
  .label('low.bass')
  ._pianoroll()

// ACOUSTIC BASS — solo choruses (busier)
$: BASS_SOLO.s('gm_acoustic_bass')
  .gain(low.bass.vol)
  .swingBy(SW, 8)
  .mask(gateOf('bass2', 0))
  .label('low.bass')

// KICK
$: s('bd').struct(KICK).n(KICK_N).bank('crate')
  .gain(drums.kick.vol)
  .lpf(drums.kick.cut)
  .swingBy(SW, 8)
  .mask(gateOf('kick'))
  .label('drums.kick')
  ._scope()

// SNARE — backbeat on 2 and 4
$: s('sd').struct(BACKBEAT).n(SNARE_N).bank('crate')
  .gain(drums.snare.vol)
  .lpf(drums.snare.cut)
  .room(verb.mul(0.22)).roomsize(fx.reverb.size)
  .mask(gateOf('snare'))
  .label('drums.snare')

// GHOST SNARES
$: s('sd').struct(GHOST).n(GHOST_N).bank('crate')
  .gain(drums.ghost.vol)
  .lpf(5000)
  .swingBy(SW, 8)
  .mask(gateOf('ghost'))
  .label('drums.ghost')

// RIM — bridge
$: s('rim').struct(RIM).n(m('<0 1 2 1>')).bank('crate')
  .gain(drums.rim.vol)
  .room(verb.mul(0.3)).roomsize(fx.reverb.size)
  .mask(gateOf('rim', 0))
  .label('drums.rim')

// HAT
$: s('hh').struct(m('x*16')).n(HAT_N).bank('crate')
  .gain(m('[1 .35 .6 .35]*4').mul(drums.hat.vol))
  .lpf(drums.hat.cut)
  .swingBy(SW, 8)
  .mask(gateOf('hat'))
  .label('drums.hat')

// OPEN HAT
$: s('oh').struct(OPEN).n(0).bank('crate')
  .gain(drums.oh.vol)
  .swingBy(SW, 8)
  .mask(gateOf('oh', 0))
  .label('drums.oh')

// RIDE
$: s('rd').struct(RIDE).n(RIDE_N).bank('crate')
  .gain(m('[1 .5]*8').mul(drums.ride.vol))
  .lpf(drums.ride.cut)
  .mask(gateOf('ride', 0))
  .label('drums.ride')

// CONGA
$: s('conga').struct(CONGA).n(CONGA_N).bank('crate')
  .gain(drums.conga.vol)
  .room(verb.mul(0.2)).roomsize(fx.reverb.size)
  .swingBy(SW, 8)
  .mask(gateOf('conga'))
  .label('drums.conga')

// SHAKER
$: s('sh').struct(m('x*16')).n(SHAKER_N).bank('crate')
  .gain(m('[1 .4 .7 .4]*4').mul(drums.shaker.vol))
  .swingBy(SW, 8)
  .mask(gateOf('shaker'))
  .label('drums.shaker')

// RHODES HEAD — the theme, two Rhodes voices: bright and dry.
$: HEAD.s('gm_epiano1')
  .gain(keys.head.vol)
  .lpf(keys.head.cut)
  .swingBy(SW, 8)
  .delay(0.2).delaytime(0.489).delayfeedback(0.3)
  .room(verb.mul(0.5)).roomsize(fx.reverb.size)
  .mask(gateOf('head', 0))
  .label('keys.head')
  ._pianoroll()

// Solo voice chain (all tone controls live in Keys → Rhodes solo).
const rhodesSolo = vibByLength(keys.solo.vibRamp)(
  SOLO.s('gm_epiano1')
    .gain(keys.solo.vol)
    .lpf(keys.solo.cut)
    .lpq(keys.solo.q)
    .attack(keys.solo.attack)
    .decay(keys.solo.decay)
    .sustain(keys.solo.sustain)
    .release(keys.solo.release)
    .swingBy(SW, 8)
    .vib(keys.solo.vibRate)
    .vibmod(keys.solo.vibDepth),
)

// RHODES SOLO — the held note gets more vibrato (vibRamp / vibDepth).
$: rhodesSolo
  .pan(keys.solo.pan)
  .delay(keys.solo.delay).delaytime(keys.solo.delayTime).delayfeedback(keys.solo.delayFb)
  .room(verb.mul(keys.solo.room)).roomsize(fx.reverb.size)
  .mask(gateOf('solo', 0))
  .mask(voiceGate(0))
  .label('keys.solo')
  ._pianoroll()

// Moog voice chain (all tone controls live in Moog → Moog solo).
const moogSolo = SOLO.s('supersaw')
  .unison(moog.solo.unison)
  .spread(moog.solo.spread)
  .detune(moog.solo.detune)
  .gain(moog.solo.vol)
  .hpf(moog.solo.hpf)
  .lpf(moog.solo.cut)
  .lpq(moog.solo.q)
  .attack(moog.solo.attack)
  .decay(moog.solo.decay)
  .sustain(moog.solo.sustain)
  .release(moog.solo.release)
  .vib(moog.solo.vibRate)
  .vibmod(moog.solo.vibDepth)
  .swingBy(SW, 8)

// MOOG SOLO — the same melody on a soft two-voice saw: low cutoff, no filter
// envelope, gentle vibrato. Switch soloVoice to compare it with the Rhodes.
$: moogSolo
  .pan(moog.solo.pan)
  .delay(moog.solo.delay).delaytime(moog.solo.delayTime).delayfeedback(moog.solo.delayFb)
  .room(verb.mul(moog.solo.room)).roomsize(fx.reverb.size)
  .mask(gateOf('solo', 0))
  .mask(voiceGate(1))
  .label('moog.solo')
  ._pianoroll()
