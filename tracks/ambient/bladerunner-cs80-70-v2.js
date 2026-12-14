// BLADE RUNNER MOOD v2 - "rain city" - 70 BPM - D dorian/aeolian - native arrange - 96 bars
// Mood and sound only: the harmony is original (i - VI - IV - v, then VI - IV - I - sus).
//
// CS-80 emulation (what the patch is built from):
//   - two channels per voice: sawtooth I (+9 cents) and sawtooth II (-8 cents),
//     plus a centre saw and a PWM pulse an octave up (the hollow "reed" part)
//   - HPF + resonant LPF with a filter envelope: fast "blat" of brass on the attack,
//     then the cutoff settles; cutoff opens over whole sections (AUTOMATION)
//   - ribbon controller: every note scoops UP into pitch (penv + pattack) and
//     falls DOWN on release (prelease) - this is the Vangelis "sigh"
//   - slow channel vibrato (the aftertouch vibrato), chorus, long tape echo
//     (dotted eighth, one delay config per orbit) and a big dark reverb
// v2: the ribbon lead is sparser and darker. Sparse phrases (A/B) in quiet sections, the full
//     phrases (old A/B) only at the peaks; per-bar cutoff and per-bar scoop vary instead of
//     repeating the same gesture; filter envelope is halved outside the peaks.
// Mini-notation only through m(...). Levels are constant; energy = density + filters.
const BPM = 70
setcpm(BPM / 4) // one cycle = one 4/4 bar = 3.43 s

const UI = {}

// -- global mix ---------------------------------------------------
const verb = slider(0.5, 0, 1, 0.01)
const DT = (60 / BPM) * 0.75 // dotted-eighth echo time, seconds
const FB = 0.5 // one feedback value for the whole orbit

const instruments = {
  drums: {
    name: 'Drums',
    heart: {
      name: 'Heart',
      vol: slider(0.7, 0, 1.2, 0.01),
      cut: slider(110, 50, 400, 5),
      decay: slider(0.38, 0.1, 0.8, 0.01),
      sweep: slider(18, 0, 36, 1),
    },
    tom: {
      name: 'Toms',
      vol: slider(0.45, 0, 1, 0.01),
    },
    tick: {
      name: 'Ticks',
      vol: slider(0.1, 0, 0.4, 0.01),
    },
  },
  low: {
    name: 'Low',
    sub: {
      name: 'Sub',
      vol: slider(0.55, 0, 1.2, 0.01),
      cut: slider(120, 50, 300, 5),
    },
    bass: {
      name: 'CS-80 Bass',
      vol: slider(0.22, 0, 1, 0.01),
      cut: slider(80, 50, 200, 1),
      env: slider(2, 0, 4, 0.1),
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
      att: slider(0.35, 0.02, 2, 0.01),
      rel: slider(2.2, 0.1, 5, 0.1),
      hp: slider(110, 50, 800, 10),
      scoop: slider(0.6, 0, 4, 0.05),
      vib: slider(0.07, 0, 0.5, 0.01),
      pwm: slider(0.3, 0, 1, 0.01),
    },
    strings: {
      name: 'Strings',
      vol: slider(0.07, 0, 0.3, 0.01),
      cut: slider(2400, 50, 8000, 50),
      att: slider(1.2, 0.05, 3, 0.05),
      hp: slider(400, 50, 1500, 10),
    },
    lead: {
      name: 'Ribbon lead',
      vol: slider(0.17, 0, 0.5, 0.01),
      cut: slider(2200, 50, 8000, 50),
      q: slider(3, 0.5, 12, 0.1),
      env: slider(2.2, 0, 4, 0.1),
      att: slider(0.06, 0.005, 1, 0.005),
      bend: slider(1, 0, 2, 0.05),
      vib: slider(0.14, 0, 0.6, 0.01),
      sub: slider(0.35, 0, 1, 0.01),
      echo: slider(0.45, 0, 1, 0.01),
    },
    pluck: {
      name: 'Pluck sequence',
      vol: slider(0.13, 0, 0.5, 0.01),
      cut: slider(1000, 50, 6000, 50),
      q: slider(2, 0.5, 10, 0.1),
      env: slider(2.5, 0, 4, 0.1),
      dec: slider(0.55, 0.1, 1.5, 0.01),
      echo: slider(0.4, 0, 1, 0.01),
    },
  },
  atmos: {
    name: 'Atmos',
    rain: {
      name: 'Rain',
      vol: slider(0.13, 0, 0.4, 0.01),
      cut: slider(4200, 50, 10000, 100),
    },
    crackle: {
      name: 'Crackle',
      vol: slider(0.05, 0, 0.25, 0.01),
    },
  },
  fx: {
    reverb: {
      name: 'Reverb',
      size: slider(6.5, 1, 8, 0.1),
    },
  },
}
const { drums, low, keys, atmos, fx } = instruments

// -- automation (section-relative; multipliers on the base cutoffs) --
const AUTOMATION = [
  { path: 'keys.brass.cut', points: [['TITLES_A', 0, 0.3], ['TITLES_B', 0, 0.6], ['PULSE_A', 0, 0.95], ['PULSE_B', 0, 1.1], ['CITY_A', 0, 1.35], ['CITY_B', 0, 1.7], ['CITY_B', 6, 2.4], ['BREAK', 0, 0.4], ['RETURN_A', 0, 0.9], ['RETURN_B', 0, 1.6], ['RETURN_B', 6, 3.0], ['OUTRO_A', 0, 1.4], ['OUTRO_B', 0, 0.9], ['OUTRO_B', 8, 0.28]] },
  { path: 'keys.lead.cut', points: [['TITLES_B', 0, 0.6], ['PULSE_A', 0, 0.8], ['CITY_A', 0, 1.2], ['CITY_B', 6, 1.9], ['BREAK', 0, 0.45], ['RETURN_A', 0, 0.9], ['RETURN_B', 0, 1.3], ['RETURN_B', 6, 2.0], ['OUTRO_A', 0, 0.6], ['OUTRO_B', 8, 0.5]] },
  { path: 'keys.strings.cut', points: [['RAIN', 0, 0.35], ['TITLES_B', 0, 0.5], ['CITY_A', 0, 0.8], ['RETURN_B', 0, 1.2], ['OUTRO_A', 0, 0.7], ['OUTRO_B', 8, 0.3]] },
  { path: 'atmos.rain.cut', points: [['RAIN', 0, 0.5], ['TITLES_A', 0, 0.7], ['PULSE_A', 0, 0.8], ['BREAK', 0, 1.1], ['OUTRO_B', 0, 0.9], ['OUTRO_B', 8, 0.4]] },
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

// Chords: two bars each, open voicings, no thirds in the "sus" colours, no tritones.
//   A: Dm9 | Bb(add9) | G(sus, 9) | Am7(9) no third     (i - VI - IV - v)
//   B: Bbmaj7 | Fmaj7(9) no third | C(add9) | G(add6,9)  (VI - IV - I - sus)
const PADS = [
  m(mid('<[d3,a3,f4,e5] [bb2,f3,d4,c5] [g2,d3,c4,a4] [a2,e3,b3,g4]>')).slow(2),
  m(mid('<[bb2,f3,a3,d4] [f2,c3,e4,g4] [c3,g3,e4,d5] [g2,d3,a3,e4]>')).slow(2),
]

// Bass: roots per chord, figure per bar. R = root, O = root an octave up.
const up = (n) => n.replace(/\d$/, (d) => String(Number(d) + 1))
const ROOTS = [['d2', 'bb1', 'g1', 'a1'], ['bb1', 'f1', 'c2', 'g1']]
const BASS_FIGS = [
  ['R@16', 'R@16'],
  ['R ~ ~ R ~ ~ R ~ ~ ~ R ~ ~ ~ ~ ~', 'R ~ ~ R ~ ~ R ~ ~ ~ O ~ ~ ~ R ~'],
  ['R ~ ~ ~ ~ ~ R ~ ~ ~ ~ ~ R ~ ~ ~', 'R ~ ~ ~ ~ ~ R ~ ~ ~ ~ ~ ~ ~ O ~'],
  ['R ~ O ~ R ~ ~ ~ R ~ O ~ ~ ~ R ~', 'R ~ ~ R ~ O ~ ~ R ~ ~ ~ O ~ R ~'],
]
const bassSet = (roots, fig) => m(mid('<' + roots.flatMap((r) => fig.map((f) => '[' + f.replace(/R/g, r).replace(/O/g, up(r)) + ']')).join(' ') + '>'))
const BASS_PATS = ROOTS.map((roots) => BASS_FIGS.map((fig) => bassSet(roots, fig)))

// Ribbon lead: a few long notes per chord, 16 units per bar, wide and landscape-like.
const leadSet = (bars) => m(mid('<' + bars.map((b) => '[' + b + ']').join(' ') + '>'))
const LEAD_A = leadSet([
  'a4@10 ~@6', '~@4 c5@6 ~@6',
  'd5@12 ~@4', '~@8 c5@4 ~@4',
  'e5@6 ~@2 d5@8', '~@16',
  'g4@8 ~@8', '~@4 a4@12',
])
const LEAD_B = leadSet([
  'f5@8 ~@2 d5@6', '~@6 c5@10',
  'a5@12 ~@4', '~@4 g5@4 ~@2 e5@6',
  'g5@10 ~@6', '~@2 e5@6 ~@2 d5@6',
  'a5@4 ~@4 d5@8', '~@16',
])
// Low floating line: one note per chord, fits both progressions.
const LEAD_C = leadSet([
  'f4@16', '~@16', 'd4@16', '~@16',
  'c4@16', '~@16', 'e4@16', '~@16',
])
// Sparse versions for the quiet sections: fewer, longer notes, long silences between phrases.
const LEAD_A_SPARSE = leadSet([
  'a4@12 ~@4', '~@16',
  'd5@12 ~@4', '~@8 c5@8',
  'e5@16', '~@16',
  'g4@10 ~@6', '~@4 a4@12',
])
const LEAD_B_SPARSE = leadSet([
  'f5@12 ~@4', '~@16',
  'a5@12 ~@4', '~@8 e5@8',
  'g5@12 ~@4', '~@16',
  'd5@16', '~@16',
])
// 0 sparse A, 1 sparse B, 2 low floating, 3 full A (peak), 4 full B (peak)
const LEADS = [LEAD_A_SPARSE, LEAD_B_SPARSE, LEAD_C, LEAD_A, LEAD_B]
// Ribbon scoop in semitones, one value per bar (scaled by the Bend knob).
const LEAD_BEND = m('<4 0.5 3 0 6 0 2 1>')
// Cutoff multiplier per bar: dark and low in the quiet sections, climbing to the peak in the open ones.
const LEAD_CUT_DARK = m('<0.4 0.5 0.45 0.6 0.5 0.4 0.55 0.7>')
const LEAD_CUT_OPEN = m('<0.7 0.8 1 1.2 1 1.4 1.8 2.2>')

// Pluck sequence: chord tones only, 3-step pulses over a 16-step bar (drifts against the kick).
const rot = (str, k) => { const t = str.split(' '); return t.slice(k).concat(t.slice(0, k)).join(' ') }
const pluckSet = (list) => m(mid('<' + list.flatMap((b) => [b, rot(b, 6)]).map((b) => '[' + b + ']').join(' ') + '>'))
const PLUCKS = [
  pluckSet([
    'a4 ~ ~ d5 ~ ~ f5 ~ ~ a5 ~ ~ f5 ~ d5 ~',
    'f4 ~ ~ bb4 ~ ~ d5 ~ ~ f5 ~ ~ d5 ~ bb4 ~',
    'g4 ~ ~ d5 ~ ~ c5 ~ ~ a4 ~ ~ d5 ~ g4 ~',
    'e4 ~ ~ a4 ~ ~ b4 ~ ~ e5 ~ ~ b4 ~ a4 ~',
  ]),
  pluckSet([
    'a4 ~ ~ d5 ~ ~ f5 ~ ~ d5 ~ ~ a4 ~ f4 ~',
    'c5 ~ ~ e5 ~ ~ g5 ~ ~ e5 ~ ~ c5 ~ g4 ~',
    'g4 ~ ~ c5 ~ ~ e5 ~ ~ g5 ~ ~ e5 ~ c5 ~',
    'a4 ~ ~ d5 ~ ~ e5 ~ ~ a5 ~ ~ e5 ~ d5 ~',
  ]),
]

const HEART = [
  m('x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~'),
  m('x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ x ~'),
  m('x ~ ~ x ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~'),
]

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}
// One reverb config per orbit: orbits 3 and 4 always get the same roomlp/roomdim.
const wet = (p, amt) => p.room(verb.mul(amt)).roomsize(fx.reverb.size).roomlp(6500).roomdim(0.25)

// -- native arrange: one scene per section -------------------------
const SCENE_DEFAULTS = { prog: 0, bassFig: 0, groove: 0, leadPart: 0, leadOpen: 0, rain: 0, drops: 0, sub: 0, bass: 0, heart: 0, tom: 0, tick: 0, brass: 0, strings: 0, lead: 0, pluck: 0 }

const scene = (overrides, start) => {
  const v = { ...SCENE_DEFAULTS, ...overrides }
  const autoAt = (path) => autoCurve(path).early(start)
  const pad = PADS[v.prog]
  const bassPat = BASS_PATS[v.prog][v.bassFig]
  const clipB = v.bassFig === 0 ? 1 : 3
  const gBrass = keys.brass.vol.mul(v.brass)
  const gStr = keys.strings.vol.mul(v.strings)
  const gLead = keys.lead.vol.mul(v.lead)
  const gPluck = keys.pluck.vol.mul(v.pluck)
  return stack(
    // RAIN - one long pink-noise event per section, filtered; the city under it.
    s('pink').slow(8)
      .gain(atmos.rain.vol.mul(v.rain))
      .attack(2).sustain(1).release(2)
      .hpf(450).lpf(atmos.rain.cut.mul(autoAt('atmos.rain.cut'))).lpq(0.7),

    s('crackle')
      .gain(atmos.crackle.vol.mul(v.drops))
      .hpf(1800),

    // HEART - muffled sine kick with a short pitch drop, two soft hits per bar.
    note(m('d1')).s('sine').struct(HEART[v.groove])
      .gain(drums.heart.vol.mul(v.heart))
      .penv(drums.heart.sweep).pattack(0.002).pdecay(0.09).psustain(0).panchor(0)
      .attack(0.002).decay(drums.heart.decay).sustain(0).release(0.05)
      .lpf(drums.heart.cut).hpf(30)
      .clip(2),

    // TOMS - tuned sine toms, a falling fill on the last bar of every 8.
    note(m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ f2 e2 d2 a1')).s('sine')
      .mask(m('<0 0 0 0 0 0 0 1>'))
      .gain(drums.tom.vol.mul(v.tom))
      .penv(7).pattack(0.002).pdecay(0.12).psustain(0).panchor(0)
      .attack(0.003).decay(0.5).sustain(0).release(0.2)
      .hpf(40).clip(3)
      .room(verb.mul(0.3)).roomsize(fx.reverb.size),

    // TICKS - sparse dry hats from the 909 bank, random pan.
    s('hh').bank('RolandTR909').struct(m('~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ x ~ ~')).degradeBy(0.3)
      .gain(drums.tick.vol.mul(v.tick))
      .hpf(7000).pan(rand.mul(0.4).add(0.3)),

    // SUB - sine doubling the bass root (drone in sections with bassFig 0).
    note(bassPat).s('sine')
      .gain(low.sub.vol.mul(v.sub))
      .attack(0.03).decay(0.6).sustain(0.8).release(0.5)
      .lpf(low.sub.cut).clip(clipB)
      .orbit(2),

    // CS-80 BASS - saw, cutoff 80 with a short filter pop for definition.
    note(bassPat).s('sawtooth')
      .gain(low.bass.vol.mul(v.bass))
      .attack(0.005).decay(0.5).sustain(0.6).release(0.25)
      .lpf(low.bass.cut).lpq(2).lpenv(low.bass.env).lpa(0.005).lpd(0.15).lps(0)
      .hpf(30).clip(clipB)
      .orbit(2),

    // CS-80 BRASS - the core patch. Three saws (centre, +9 and -8 cents) and a PWM pulse
    // an octave up, filter blat on the attack, ribbon scoop up / sigh down, slow vibrato.
    wet(
      stack(
        note(pad.add(0.09)).s('sawtooth').pan(0.36).gain(gBrass),
        note(pad.add(-0.08)).s('sawtooth').pan(0.64).gain(gBrass),
        note(pad).s('sawtooth').pan(0.5).gain(gBrass.mul(0.6)),
        note(pad.add(12)).s('pulse').pw(0.4).pwrate(0.3).pwsweep(0.3).pan(0.5).gain(gBrass.mul(keys.brass.pwm)),
      )
        .penv(keys.brass.scoop).pattack(0.22).pdecay(0.01).psustain(1).panchor(1).prelease(1.2)
        .attack(keys.brass.att).decay(1.2).sustain(0.8).release(keys.brass.rel)
        .hpf(keys.brass.hp).lpf(keys.brass.cut.mul(autoAt('keys.brass.cut'))).lpq(keys.brass.q)
        .lpenv(keys.brass.env).lpa(0.22).lpd(1.6).lps(0.45)
        .vib(5.3).vibmod(keys.brass.vib)
        .chorus(0.3),
      0.55,
    ).orbit(3),

    // CS-80 STRINGS - the same chords an octave up, thin, very slow attack, wide.
    wet(
      stack(
        note(pad.add(12.1)).s('sawtooth').pan(0.28).gain(gStr),
        note(pad.add(11.9)).s('sawtooth').pan(0.72).gain(gStr),
      )
        .attack(keys.strings.att).decay(1.5).sustain(0.85).release(3)
        .hpf(keys.strings.hp).lpf(keys.strings.cut.mul(autoAt('keys.strings.cut'))).lpq(1)
        .vib(4.8).vibmod(0.05)
        .chorus(0.5),
      0.7,
    ).orbit(3),

    // CS-80 RIBBON LEAD - two saws and a sub square, scoop up into every note, dive on release,
    // tape echo (dotted eighth) and the same reverb as the brass.
    wet(
      stack(
        note(LEADS[v.leadPart].add(0.08)).s('sawtooth').pan(0.45).gain(gLead),
        note(LEADS[v.leadPart].add(-0.1)).s('sawtooth').pan(0.55).gain(gLead),
        note(LEADS[v.leadPart].add(-12)).s('square').pan(0.5).gain(gLead.mul(keys.lead.sub)),
      )
        .penv(LEAD_BEND.mul(keys.lead.bend)).pattack(0.14).pdecay(0.01).psustain(1).panchor(1).prelease(0.5)
        .attack(keys.lead.att).decay(0.9).sustain(0.8).release(1.6)
        .hpf(260).lpf(keys.lead.cut.mul(autoAt('keys.lead.cut')).mul(v.leadOpen ? LEAD_CUT_OPEN : LEAD_CUT_DARK)).lpq(keys.lead.q)
        .lpenv(keys.lead.env.mul(v.leadOpen ? 1 : 0.45)).lpa(v.leadOpen ? 0.03 : 0.12).lpd(0.9).lps(0.5)
        .vib(5.6).vibmod(keys.lead.vib)
        .chorus(0.25)
        .delay(keys.lead.echo).delaytime(DT).delayfeedback(FB),
      0.6,
    ).orbit(4),

    // CS-80 PLUCK - short saw + square, filter pop, long echo. Chord tones only.
    wet(
      stack(
        note(PLUCKS[v.prog].add(0.07)).s('sawtooth').pan(0.4).gain(gPluck),
        note(PLUCKS[v.prog].add(-0.07)).s('square').pan(0.6).gain(gPluck.mul(0.5)),
      )
        .attack(0.003).decay(keys.pluck.dec).sustain(0).release(0.25)
        .hpf(300).lpf(keys.pluck.cut).lpq(keys.pluck.q)
        .lpenv(keys.pluck.env).lpa(0.002).lpd(0.22).lps(0)
        .clip(2)
        .delay(keys.pluck.echo).delaytime(DT).delayfeedback(FB),
      0.5,
    ).orbit(4),
  ).filter(audible)
}

// -- form: 96 bars ------------------------------------------------
const FORM = [
  { name: 'RAIN', bars: 8, values: { prog: 0, rain: 1, drops: 1, sub: 1, strings: 1 } },
  { name: 'TITLES_A', bars: 8, values: { prog: 0, rain: 1, drops: 1, sub: 1, brass: 1 } },
  { name: 'TITLES_B', bars: 8, values: { prog: 0, rain: 1, drops: 1, sub: 1, brass: 1, strings: 1, lead: 1, leadPart: 2 } },
  { name: 'PULSE_A', bars: 8, values: { prog: 0, rain: 1, sub: 1, bass: 1, bassFig: 1, heart: 1, brass: 1, strings: 1, lead: 1, leadPart: 0 } },
  { name: 'PULSE_B', bars: 8, values: { prog: 0, rain: 1, sub: 1, bass: 1, bassFig: 2, heart: 1, groove: 1, tick: 1, tom: 1, brass: 1, strings: 1, lead: 1, leadPart: 0, pluck: 1 } },
  { name: 'CITY_A', bars: 8, values: { prog: 1, rain: 1, sub: 1, bass: 1, bassFig: 3, heart: 1, groove: 1, tick: 1, brass: 1, strings: 1, lead: 1, leadPart: 1, pluck: 1 } },
  { name: 'CITY_B', bars: 8, values: { prog: 1, rain: 1, sub: 1, bass: 1, bassFig: 3, heart: 1, groove: 2, tick: 1, tom: 1, brass: 1, strings: 1, lead: 1, leadPart: 4, leadOpen: 1, pluck: 1 } },
  { name: 'BREAK', bars: 8, values: { prog: 0, rain: 1, drops: 1, sub: 1, brass: 1, strings: 1, lead: 1, leadPart: 2, pluck: 1 } },
  { name: 'RETURN_A', bars: 8, values: { prog: 0, rain: 1, sub: 1, bass: 1, bassFig: 3, heart: 1, groove: 1, tick: 1, tom: 1, brass: 1, strings: 1, lead: 1, leadPart: 3, leadOpen: 1, pluck: 1 } },
  { name: 'RETURN_B', bars: 8, values: { prog: 1, rain: 1, sub: 1, bass: 1, bassFig: 3, heart: 1, groove: 2, tick: 1, tom: 1, brass: 1, strings: 1, lead: 1, leadPart: 4, leadOpen: 1, pluck: 1 } },
  { name: 'OUTRO_A', bars: 8, values: { prog: 1, rain: 1, drops: 1, sub: 1, brass: 1, strings: 1, lead: 1, leadPart: 2, pluck: 1 } },
  { name: 'OUTRO_B', bars: 8, values: { prog: 0, rain: 1, drops: 1, sub: 1, brass: 1, strings: 1 } },
]

const SECTION_START = {}
let _at = 0
for (const sec of FORM) { SECTION_START[sec.name] = _at; _at += sec.bars }
const TL_TOTAL = _at
const SCENES = {}
for (const sec of FORM) SCENES[sec.name] = scene(sec.values, SECTION_START[sec.name])

$: arrange(...FORM.map((sec) => [sec.bars, SCENES[sec.name]]))
