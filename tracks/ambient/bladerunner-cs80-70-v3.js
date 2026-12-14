// BLADE RUNNER MOOD v3 - "cosmic rain" - 70 BPM - D dorian/aeolian - native arrange - 96 bars
// Real ambient: no drums, no hats, no bass pulse. v1 and v2 stay as references.
//
// What changed against v2:
//   - chords no longer change in square blocks: every chord is four independent voices,
//     and the inner voices change 1 and 1.5 bars LATE, so the old chord is still sounding
//     under the new one (suspensions that dissolve). Offsets were picked by a script so the
//     overlap never makes a tritone or a semitone clash. Each voice has its own attack.
//   - the ribbon lead plays 2-3 very long notes per 8 bars, the filter breathes inside the note
//   - the plucks are replaced by a few distant "pings" that live in the echo
//   - drone sub and a low saw drone instead of a bass line; slower swells everywhere
//
// CS-80 emulation: two sawtooth channels (+9 / -8 cents) + centre saw + PWM pulse an octave up,
// HPF + resonant LPF with filter envelope, ribbon scoop up / sigh down (penv, prelease),
// slow vibrato, chorus, tape echo (dotted eighth) and a big dark reverb.
// Mini-notation only through m(...). Levels are constant; energy = filters and layers.
const BPM = 70
setcpm(BPM / 4) // one cycle = one 4/4 bar = 3.43 s

const UI = {}

// -- global mix ---------------------------------------------------
const verb = slider(0.55, 0, 1, 0.01)
const DT = (60 / BPM) * 0.75 // dotted-eighth echo time, seconds
const FB = 0.55 // one feedback value for the whole orbit

const instruments = {
  low: {
    name: 'Low',
    sub: {
      name: 'Sub drone',
      vol: slider(0.5, 0, 1.2, 0.01),
      cut: slider(120, 50, 300, 5),
      att: slider(1.5, 0.05, 3, 0.05),
    },
    bass: {
      name: 'CS-80 low drone',
      vol: slider(0.16, 0, 1, 0.01),
      cut: slider(80, 50, 200, 1),
      att: slider(1.8, 0.05, 3, 0.05),
    },
  },
  keys: {
    name: 'CS-80',
    brass: {
      name: 'Brass',
      vol: slider(0.14, 0, 0.5, 0.01),
      cut: slider(1100, 50, 6000, 20),
      q: slider(3, 0.5, 12, 0.1),
      env: slider(1.8, 0, 4, 0.1),
      att: slider(0.9, 0.02, 3, 0.01),
      rel: slider(3.5, 0.1, 6, 0.1),
      hp: slider(110, 50, 800, 10),
      scoop: slider(0.6, 0, 4, 0.05),
      vib: slider(0.07, 0, 0.5, 0.01),
      pwm: slider(0.3, 0, 1, 0.01),
    },
    strings: {
      name: 'Strings',
      vol: slider(0.07, 0, 0.3, 0.01),
      cut: slider(2400, 50, 8000, 50),
      att: slider(1.6, 0.05, 4, 0.05),
      hp: slider(400, 50, 1500, 10),
    },
    lead: {
      name: 'Ribbon lead',
      vol: slider(0.17, 0, 0.5, 0.01),
      cut: slider(2200, 50, 8000, 50),
      q: slider(3, 0.5, 12, 0.1),
      env: slider(2.2, 0, 4, 0.1),
      att: slider(0.25, 0.005, 2, 0.005),
      bend: slider(1, 0, 2, 0.05),
      vib: slider(0.14, 0, 0.6, 0.01),
      sub: slider(0.35, 0, 1, 0.01),
      echo: slider(0.5, 0, 1, 0.01),
    },
    ping: {
      name: 'Distant pings',
      vol: slider(0.12, 0, 0.5, 0.01),
      cut: slider(1400, 50, 6000, 50),
      q: slider(2, 0.5, 10, 0.1),
      env: slider(2.5, 0, 4, 0.1),
      dec: slider(1.1, 0.1, 2.5, 0.01),
      echo: slider(0.65, 0, 1, 0.01),
    },
  },
  atmos: {
    name: 'Atmos',
    rain: {
      name: 'Rain',
      vol: slider(0.1, 0, 0.4, 0.01),
      cut: slider(4200, 50, 10000, 100),
    },
    crackle: {
      name: 'Crackle',
      vol: slider(0.04, 0, 0.25, 0.01),
    },
  },
  fx: {
    reverb: {
      name: 'Reverb',
      size: slider(7, 1, 8, 0.1),
    },
  },
}
const { low, keys, atmos, fx } = instruments

// -- automation (section-relative; multipliers on the base cutoffs) --
const AUTOMATION = [
  { path: 'keys.brass.cut', points: [['TITLES_A', 0, 0.3], ['TITLES_B', 0, 0.6], ['DEEP_A', 0, 0.95], ['DEEP_B', 0, 1.1], ['NEBULA_A', 0, 1.35], ['NEBULA_B', 0, 1.7], ['NEBULA_B', 6, 2.4], ['VOID', 0, 0.4], ['AURORA_A', 0, 0.9], ['AURORA_B', 0, 1.6], ['AURORA_B', 6, 3.0], ['OUTRO_A', 0, 1.4], ['OUTRO_B', 0, 0.9], ['OUTRO_B', 8, 0.28]] },
  { path: 'keys.lead.cut', points: [['TITLES_B', 0, 0.6], ['DEEP_A', 0, 0.8], ['NEBULA_A', 0, 1.2], ['NEBULA_B', 6, 1.9], ['VOID', 0, 0.45], ['AURORA_A', 0, 0.9], ['AURORA_B', 0, 1.3], ['AURORA_B', 6, 2.0], ['OUTRO_A', 0, 0.6], ['OUTRO_B', 8, 0.5]] },
  { path: 'keys.strings.cut', points: [['RAIN', 0, 0.35], ['TITLES_B', 0, 0.5], ['NEBULA_A', 0, 0.8], ['AURORA_B', 0, 1.2], ['OUTRO_A', 0, 0.7], ['OUTRO_B', 8, 0.3]] },
  { path: 'atmos.rain.cut', points: [['RAIN', 0, 0.5], ['TITLES_A', 0, 0.7], ['DEEP_A', 0, 0.8], ['VOID', 0, 1.1], ['OUTRO_B', 0, 0.9], ['OUTRO_B', 8, 0.4]] },
]

const sectionStart = (name) => SECTION_START[name] ?? TL_TOTAL
const autoDef = (path) => AUTOMATION.find((a) => a.path === path)
const autoPoints = (path) => {
  const def = autoDef(path)
  if (!def || def.off === true) return []
  return (def.points || []).map((p) => p.length >= 3
    ? [sectionStart(p[0]) + Number(p[1]), Number(p[2])]
    : [Number(p[0]), Number(p[1])])
}
const autoCurve = (path) => {
  const def = autoDef(path)
  if (!def || def.off === true) return pure(1)
  const pts = autoPoints(path)
  if (!pts.length) return pure(1)
  const segs = []
  let pos = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i]
    const [b, vb] = pts[i + 1]
    if (a > pos) segs.push([a - pos, pure(1)])
    if (b > a) segs.push([b - a, def.step === true || va === vb ? pure(va) : saw.range(va, vb).slow(b - a)])
    pos = b
  }
  if (pos < TL_TOTAL) segs.push([TL_TOTAL - pos, pure(pts[pts.length - 1][1])])
  return arrange(...segs)
}

// -- material -----------------------------------------------------
// Pitch material is written with note names and converted to MIDI numbers, so detune
// (+0.09 semitone) and octaves (+12) are plain arithmetic (.add) that every Strudel build honours.
const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
const mid = (str) => str.replace(/([a-g])([#b]?)(\d)/g, (_, n, acc, o) => String((Number(o) + 1) * 12 + PC[n] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0)))

// Four voices per progression, two bars per step (an 8-bar loop), low to high.
//   A: Dm9 | Bb(add9) | G(sus, 9) | Am7(9) no third     (i - VI - IV - v)
//   B: Bbmaj7 | Fmaj7(9) no third | C(add9) | G(add6,9)  (VI - IV - I - sus)
// e4@2 in B is held through two chord steps (a common tone).
const VOICES = [
  [['d3', 'bb2', 'g2', 'a2'], ['a3', 'f3', 'd3', 'e3'], ['f4', 'd4', 'c4', 'b3'], ['e5', 'c5', 'a4', 'g4']],
  [['bb2', 'f2', 'c3', 'g2'], ['f3', 'c3', 'g3', 'd3'], ['a3', 'e4@2', 'a3'], ['d4', 'g4', 'd5', 'e4']],
]
// Voice stagger in bars: bass and top change on the grid, inner voices arrive late.
const vseq = (notes, off) => m(mid('<' + notes.join(' ') + '>')).slow(2).late(off)
const BRASS_OFF = [0, 1, 1.5, 0]
const BRASS_ATT = [1.6, 1, 1.3, 2] // attack multiplier per voice: the top one breathes in last
const BRASS_V = VOICES.map((vs) => vs.map((n, i) => vseq(n, BRASS_OFF[i])))
const STR_V = VOICES.map((vs) => [vseq(vs[1], 1.5), vseq(vs[3], 0)])
// Drone roots follow the bass voice.
const DRONE = [['d2', 'bb1', 'g1', 'a1'], ['bb1', 'f1', 'c2', 'g1']].map((r) => vseq(r, 0))

// Very long lead notes and pings, written as [note, start, end] in 1/16 of a bar over 8 bars.
const longSet = (events) => {
  let cur = 0
  const parts = []
  for (const [n, a, b] of events) {
    if (a > cur) parts.push('~@' + (a - cur))
    parts.push(n + '@' + (b - a))
    cur = b
  }
  if (cur < 128) parts.push('~@' + (128 - cur))
  return m(mid('[' + parts.join(' ') + ']')).slow(8)
}
const LEADS = [
  longSet([['a4', 0, 24], ['d5', 44, 72], ['e5', 92, 112]]), // over A
  longSet([['f5', 6, 36], ['a5', 60, 88], ['e5', 100, 128]]), // over B
  longSet([['f4', 24, 54], ['d4', 76, 112]]), // low floating, fits both
]
const PINGS = [
  longSet([['a5', 10, 11], ['d6', 40, 41], ['e5', 70, 71], ['g5', 104, 105]]),
  longSet([['d6', 8, 9], ['e5', 44, 45], ['g5', 76, 77], ['a5', 110, 111]]),
]
// Ribbon scoop in semitones, one value per bar (scaled by the Bend knob); 0 = no scoop.
const LEAD_BEND = m('<4 0.5 3 0 6 0 2 1>')
// Cutoff multiplier per bar: dark in the quiet sections, climbing to the peak in the open ones.
const LEAD_CUT_DARK = m('<0.4 0.5 0.45 0.6 0.5 0.4 0.55 0.7>')
const LEAD_CUT_OPEN = m('<0.7 0.8 1 1.2 1 1.4 1.8 2.2>')

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}
// One reverb config per orbit: orbits 3 and 4 always get the same roomlp/roomdim.
const wet = (p, amt) => p.room(verb.mul(amt)).roomsize(fx.reverb.size).roomlp(6500).roomdim(0.25)

// -- native arrange: one scene per section ------------------------
const SCENE_DEFAULTS = { prog: 0, leadPart: 0, leadOpen: 0, rain: 0, drops: 0, sub: 0, bass: 0, brass: 0, strings: 0, lead: 0, ping: 0 }

const scene = (overrides, start) => {
  const v = { ...SCENE_DEFAULTS, ...overrides }
  const autoAt = (path) => autoCurve(path).early(start)
  const gBrass = keys.brass.vol.mul(v.brass)
  const gStr = keys.strings.vol.mul(v.strings)
  const gLead = keys.lead.vol.mul(v.lead)
  const gPing = keys.ping.vol.mul(v.ping)
  const lead = LEADS[v.leadPart]
  const ping = PINGS[v.prog]
  const brassVoice = (vp, f) => stack(
    note(vp.add(0.09)).s('sawtooth').pan(0.36).gain(gBrass),
    note(vp.add(-0.08)).s('sawtooth').pan(0.64).gain(gBrass),
    note(vp).s('sawtooth').pan(0.5).gain(gBrass.mul(0.6)),
    note(vp.add(12)).s('pulse').pw(0.4).pwrate(0.3).pwsweep(0.3).pan(0.5).gain(gBrass.mul(keys.brass.pwm)),
  ).attack(keys.brass.att.mul(f))
  return stack(
    // RAIN - one long pink-noise event per section, filtered; the city under it.
    s('pink').slow(8)
      .gain(atmos.rain.vol.mul(v.rain))
      .attack(2).sustain(1).release(2)
      .hpf(450).lpf(atmos.rain.cut.mul(autoAt('atmos.rain.cut'))).lpq(0.7),

    s('crackle')
      .gain(atmos.crackle.vol.mul(v.drops))
      .hpf(1800),

    // SUB DRONE - sine on the chord root, two-bar notes, slow swell.
    note(DRONE[v.prog]).s('sine')
      .gain(low.sub.vol.mul(v.sub))
      .attack(low.sub.att).decay(1).sustain(0.9).release(3)
      .lpf(low.sub.cut)
      .orbit(2),

    // CS-80 LOW DRONE - a saw behind the sub, cutoff 80, barely moving.
    note(DRONE[v.prog]).s('sawtooth')
      .gain(low.bass.vol.mul(v.bass))
      .attack(low.bass.att).decay(1).sustain(0.8).release(3)
      .lpf(low.bass.cut).lpq(2).lpenv(0.5).lpa(1.5).lpd(2).lps(0.5)
      .hpf(30)
      .orbit(2),

    // CS-80 BRASS - four voices, each with its own attack and its own change time (see VOICES).
    // Three saws (centre, +9 and -8 cents) and a PWM pulse an octave up per voice, slow filter
    // blat, ribbon scoop up / sigh down, slow vibrato.
    wet(
      stack(...BRASS_V[v.prog].map((vp, i) => brassVoice(vp, BRASS_ATT[i])))
        .penv(keys.brass.scoop).pattack(0.45).pdecay(0.01).psustain(1).panchor(1).prelease(1.6)
        .decay(1.5).sustain(0.8).release(keys.brass.rel)
        .hpf(keys.brass.hp).lpf(keys.brass.cut.mul(autoAt('keys.brass.cut'))).lpq(keys.brass.q)
        .lpenv(keys.brass.env).lpa(0.7).lpd(2.5).lps(0.45)
        .vib(5.3).vibmod(keys.brass.vib)
        .chorus(0.3),
      0.6,
    ).orbit(3),

    // CS-80 STRINGS - upper voices an octave up, thin, very slow attack, wide.
    wet(
      stack(...STR_V[v.prog].map((vp) => stack(
        note(vp.add(12.1)).s('sawtooth').pan(0.28).gain(gStr),
        note(vp.add(11.9)).s('sawtooth').pan(0.72).gain(gStr),
      )))
        .attack(keys.strings.att).decay(2).sustain(0.85).release(4)
        .hpf(keys.strings.hp).lpf(keys.strings.cut.mul(autoAt('keys.strings.cut'))).lpq(1)
        .vib(4.8).vibmod(0.05)
        .chorus(0.5),
      0.75,
    ).orbit(3),

    // CS-80 RIBBON LEAD - very long notes. Two saws and a sub square, scoop up into the note,
    // dive on release; the filter opens and closes inside each note (slow lpa / lpd).
    wet(
      stack(
        note(lead.add(0.08)).s('sawtooth').pan(0.45).gain(gLead),
        note(lead.add(-0.1)).s('sawtooth').pan(0.55).gain(gLead),
        note(lead.add(-12)).s('square').pan(0.5).gain(gLead.mul(keys.lead.sub)),
      )
        .penv(LEAD_BEND.mul(keys.lead.bend)).pattack(0.2).pdecay(0.01).psustain(1).panchor(1).prelease(0.9)
        .attack(keys.lead.att).decay(1.5).sustain(0.85).release(3)
        .hpf(260).lpf(keys.lead.cut.mul(autoAt('keys.lead.cut')).mul(v.leadOpen ? LEAD_CUT_OPEN : LEAD_CUT_DARK)).lpq(keys.lead.q)
        .lpenv(keys.lead.env.mul(v.leadOpen ? 1 : 0.6)).lpa(v.leadOpen ? 0.8 : 1.2).lpd(3).lps(0.6)
        .vib(5.2).vibmod(keys.lead.vib)
        .chorus(0.25)
        .delay(keys.lead.echo).delaytime(DT).delayfeedback(FB),
      0.65,
    ).orbit(4),

    // DISTANT PINGS - a few short CS-80 plucks that mostly live in the echo.
    wet(
      stack(
        note(ping.add(0.07)).s('sawtooth').pan(0.4).gain(gPing),
        note(ping.add(-0.07)).s('square').pan(0.6).gain(gPing.mul(0.5)),
      )
        .attack(0.003).decay(keys.ping.dec).sustain(0).release(0.4)
        .hpf(300).lpf(keys.ping.cut).lpq(keys.ping.q)
        .lpenv(keys.ping.env).lpa(0.002).lpd(0.3).lps(0)
        .clip(3)
        .delay(keys.ping.echo).delaytime(DT).delayfeedback(FB),
      0.6,
    ).orbit(4),
  ).filter(audible)
}

// -- form: 96 bars ------------------------------------------------
const FORM = [
  { name: 'RAIN', bars: 8, values: { prog: 0, rain: 1, drops: 1, sub: 1, strings: 1 } },
  { name: 'TITLES_A', bars: 8, values: { prog: 0, rain: 1, drops: 1, sub: 1, bass: 1, brass: 1 } },
  { name: 'TITLES_B', bars: 8, values: { prog: 0, rain: 1, drops: 1, sub: 1, bass: 1, brass: 1, strings: 1, lead: 1, leadPart: 2 } },
  { name: 'DEEP_A', bars: 8, values: { prog: 0, rain: 1, sub: 1, bass: 1, brass: 1, strings: 1, lead: 1, leadPart: 0 } },
  { name: 'DEEP_B', bars: 8, values: { prog: 0, rain: 1, sub: 1, bass: 1, brass: 1, strings: 1, lead: 1, leadPart: 0, ping: 1 } },
  { name: 'NEBULA_A', bars: 8, values: { prog: 1, rain: 1, sub: 1, bass: 1, brass: 1, strings: 1, lead: 1, leadPart: 1, ping: 1 } },
  { name: 'NEBULA_B', bars: 8, values: { prog: 1, rain: 1, sub: 1, bass: 1, brass: 1, strings: 1, lead: 1, leadPart: 1, leadOpen: 1, ping: 1 } },
  { name: 'VOID', bars: 8, values: { prog: 0, rain: 1, drops: 1, sub: 1, brass: 1, strings: 1, lead: 1, leadPart: 2, ping: 1 } },
  { name: 'AURORA_A', bars: 8, values: { prog: 0, rain: 1, sub: 1, bass: 1, brass: 1, strings: 1, lead: 1, leadPart: 0, leadOpen: 1, ping: 1 } },
  { name: 'AURORA_B', bars: 8, values: { prog: 1, rain: 1, sub: 1, bass: 1, brass: 1, strings: 1, lead: 1, leadPart: 1, leadOpen: 1, ping: 1 } },
  { name: 'OUTRO_A', bars: 8, values: { prog: 1, rain: 1, drops: 1, sub: 1, brass: 1, strings: 1, lead: 1, leadPart: 2 } },
  { name: 'OUTRO_B', bars: 8, values: { prog: 0, rain: 1, drops: 1, sub: 1, brass: 1, strings: 1 } },
]

const SECTION_START = {}
let _at = 0
for (const sec of FORM) { SECTION_START[sec.name] = _at; _at += sec.bars }
const TL_TOTAL = _at
const SCENES = {}
for (const sec of FORM) SCENES[sec.name] = scene(sec.values, SECTION_START[sec.name])

$: arrange(...FORM.map((sec) => [sec.bars, SCENES[sec.name]]))
