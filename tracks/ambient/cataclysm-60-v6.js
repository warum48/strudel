// DARK AMBIENT / DRONE / CINEMATIC - "cataclysm v6" - 60 BPM (1 bar = 4 s) - D minor / open fifths
// v6: v5 tamed the peaks by softening the impact distortion; v6 restores the full drive and
// keeps the effects by compensating it with distortvol + a gentle compressor, while the mix
// sits lower (drone/pad trimmed). Every section stays below -1 dBFS. Form intact.
// v2 changes: the thin noise bursts (they read as an 80s snare) are gone. All impacts are now
// BIA-style hits (idea of Noise Engineering Basimilus Iteritas: six additive partials with
// membrane/metal spread, fm bite, steep pitch sweep, noise attack, then a wavefold-like
// distortion), distorted with a make-up gain and sent into their own very deep reverb (orbit 3,
// no delay). v3: echo replaced by the deep reverb.
// v4: hits are rarer and each one carries its own distance (level, darker, wetter, less drive):
//   the first ones are far away and quiet, they come closer section by section. The kick body now
//   has an adjustable ATTACK (womb-like "uuup-dzh" swell instead of a click) and the click is
//   almost gone (CLICK slider). Hit lists in FORM are [bar offset, nearness 0..1] pairs.
// No drums, no beat, no pulse. Mega-massive sound design: mountains falling, the
// ground splitting, the sun bursting. Everything synthesized (plus pink/brown/white
// noise), nothing orchestral, no acoustic imitation, no vocals.
//
// Harmony: one D pedal all track. Chord tones above it come only from a small
// consonant pool (open fifths, sus4, m7, m9 without the 3rd rubbing the 9th): no
// tritones, no minor seconds between voices, so the darkness comes from register,
// weight and noise, not from dissonant pads.
//
// Form (84 bars, about 5:36):
//   VOID 8 / DRIFT 8 / FRACTURE 8 / TREMOR 8 / RUPTURE 8 / COLLAPSE 8 /
//   RISE 8 / SUNBURST 8 / AFTERMATH 8 / OUTRO 12
// Layers: sub, glide(world slows down), drone (detuned saws, filter opens over
//   each section), pad, shimmer, air, rumble, crackA (rock crack + rumble tail),
//   slab (ground split), rocks (random low thuds), debris (random stones), boom
//   (impact), braam (electronic low blast, not brass),
//   sun (swell, then burst).
// Events are long single haps per section (slow(bars)), so each section's
// impacts and swells are placed by offsets in FORM values (boom/slab lists of [bar, nearness], braam list, atA).
// Mini-notation only through m(...) (docs/pitfalls.en.md, Rule #1).
const BPM = 60
setcpm(BPM / 4)
const CYC = 240 / BPM // seconds per bar

const UI = {}

// -- global mix -----------------------------------------------------
const verb = slider(0.36, 0, 1, 0.01)

const instruments = {
  low: {
    name: 'Low',
    sub: {
      name: 'Sub',
      vol: slider(0.44, 0, 1.0, 0.01),
      cut: slider(80, 50, 120, 1),
    },
    glide: {
      name: 'Falling glide',
      vol: slider(0.26, 0, 1.0, 0.01),
      cut: slider(300, 50, 1500, 10),
    },
    drone: {
      name: 'Drone',
      vol: slider(0.2, 0, 1.0, 0.01),
      cut: slider(160, 50, 1500, 10),
    },
  },
  keys: {
    name: 'Keys',
    pad: {
      name: 'Pad',
      vol: slider(0.26, 0, 1.2, 0.01),
      cut: slider(1100, 50, 8000, 20),
      att: slider(3.5, 0.5, 6, 0.1),
    },
    shim: {
      name: 'Shimmer',
      vol: slider(0.2, 0, 1.0, 0.01),
      cut: slider(7000, 50, 12000, 100),
    },
  },
  atmos: {
    name: 'Atmos',
    air: {
      name: 'Void air',
      vol: slider(0.07, 0, 0.4, 0.01),
    },
    rumble: {
      name: 'Rumble',
      vol: slider(0.23, 0, 0.9, 0.01),
      cut: slider(110, 50, 600, 5),
    },
    crackA: {
      name: 'Rock crack',
      vol: slider(0.18, 0, 1.0, 0.01),
      cut: slider(140, 50, 800, 5),
    },
    slab: {
      name: 'Ground split',
      vol: slider(0.34, 0, 1.0, 0.01),
      cut: slider(900, 50, 3000, 10),
      drive: slider(4, 0, 10, 0.1),
      post: slider(0.07, 0.05, 1.5, 0.01),
    },
    rocks: {
      name: 'Rock thuds',
      vol: slider(0.30, 0, 1.0, 0.01),
      att: slider(0.08, 0.002, 0.4, 0.002),
      click: slider(0.08, 0, 1, 0.01),
      drive: slider(3.5, 0, 10, 0.1),
      post: slider(0.07, 0.05, 1.5, 0.01),
    },
    debris: {
      name: 'Debris',
      vol: slider(0.09, 0, 0.5, 0.01),
    },
    boom: {
      name: 'Impact',
      vol: slider(0.24, 0, 1.0, 0.01),
      cut: slider(500, 50, 2500, 10),
      att: slider(0.14, 0.002, 0.6, 0.002),
      click: slider(0.08, 0, 1, 0.01),
      drive: slider(3, 0, 10, 0.1),
      post: slider(0.07, 0.05, 1.5, 0.01),
    },
    braam: {
      name: 'Low blast',
      vol: slider(0.18, 0, 0.9, 0.01),
      cut: slider(220, 50, 1500, 10),
    },
    sun: {
      name: 'Sun',
      vol: slider(0.25, 0, 0.9, 0.01),
      cut: slider(300, 50, 2000, 10),
    },
  },
  fx: {
    reverb: {
      name: 'Reverb',
      size: slider(6, 1, 8, 0.1),
    },
    deep: {
      name: 'Deep reverb (impacts)',
      level: slider(0.55, 0, 1.5, 0.01),
      size: slider(9, 2, 10, 0.1),
    },
  },
}
const { low, keys, atmos, fx } = instruments

// -- automation (section-relative) ---------------------------------
const AUTOMATION = [
  { path: 'low.drone.cut', points: [['FRACTURE', 0, 0.8], ['RUPTURE', 0, 1.1], ['COLLAPSE', 0, 1.4], ['RISE', 0, 1.2], ['RISE', 7, 1.8], ['SUNBURST', 0, 2.6], ['AFTERMATH', 0, 1.2], ['OUTRO', 0, 0.8], ['OUTRO', 11, 0.5]] },
  { path: 'keys.pad.cut', points: [['VOID', 0, 0.6], ['DRIFT', 0, 0.8], ['COLLAPSE', 0, 1], ['RISE', 7, 1.6], ['SUNBURST', 0, 2.2], ['AFTERMATH', 0, 1.2], ['OUTRO', 0, 0.9], ['OUTRO', 11, 0.4]] },
  { path: 'atmos.rumble.cut', points: [['FRACTURE', 0, 0.8], ['COLLAPSE', 0, 1.3], ['COLLAPSE', 7, 1.7], ['RISE', 0, 1], ['SUNBURST', 0, 1.6], ['AFTERMATH', 0, 0.8]] },
  { path: 'atmos.braam.cut', points: [['RUPTURE', 0, 0.9], ['COLLAPSE', 0, 1.3], ['SUNBURST', 0, 1.8], ['AFTERMATH', 0, 0.8]] },
  { path: 'atmos.sun.cut', points: [['RISE', 0, 0.8], ['RISE', 7, 1.2], ['SUNBURST', 0, 1.6], ['AFTERMATH', 0, 1]] },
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

// -- material -------------------------------------------------------
// Pad pool above the D pedal: Dm, Dsus4-ish, Dm9 (no 3rd), Dm7. Each lasts 4 bars.
const POOL = ['[d2,a2,d3,a3,f4]', '[d2,a2,g3,d4,a4]', '[d2,a2,e3,c4,g4]', '[d2,a2,f3,a3,c4]']
const chordPat = (idx) => m('<' + idx.map((i) => POOL[i]).join(' ') + '>/4')

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// Pad voice: two detuned saws + triangle, very slow attack, very long release.
const padVoice = (pat, g, cut, att) => stack(
    pat.s('sawtooth').gain(g.mul(0.3)).detune(9),
    pat.s('sawtooth').gain(g.mul(0.3)).detune(-9),
    pat.s('triangle').gain(g.mul(0.8)),
  )
  .attack(att).decay(3).sustain(0.85).release(7).clip(1)
  .hpf(60).lpf(cut).lpq(0.8)
  .chorus(0.35)

// BIA-style hit. Six sine partials spread like a membrane (SKIN) or a metal bar (METAL):
// [semitones above root, level, decay scale]. The root body gets the big pitch sweep and an
// fm bite, a short white click is the attack, and the caller adds distort + make-up gain.
const SKIN = [[0, 1, 1], [8.07, 0.5, 0.55], [13.1, 0.35, 0.37], [14.4, 0.3, 0.3], [16.8, 0.2, 0.22], [18.6, 0.15, 0.17]]
const METAL = [[0, 1, 1], [17.5, 0.45, 0.6], [29.3, 0.3, 0.4], [37.9, 0.2, 0.3], [44.9, 0.15, 0.2], [50.5, 0.1, 0.15]]
const biaHit = (root, trig, spread, g, att, dec, sweep, sweepDec, fmIdx, clickG, clickDec) => stack(
    ...spread.map(([st, amp, ds], i) => note(root).ctranspose(st).s('sine')
      .gain(g.mul(amp)).attack(att).decay(dec * ds).penv(i === 0 ? sweep : sweep * 0.5)),
    note(root).s('sine').gain(g.mul(0.5)).attack(att)
      .fm(fmIdx).fmh(1.5).fmdecay(0.1).fmsustain(0).decay(dec * 0.5).penv(sweep),
    s('white').struct(trig).gain(clickG).attack(0.001).decay(clickDec).hpf(1800),
  ).sustain(0).release(0.3).pdecay(sweepDec).psustain(0)

// Random rock thuds: one shared pattern so every partial fires on the same random hits.
const ROCK_TRIG = m('x*8?0.95')
const ROCK_ROOT = m('[d1 a0 d1 f1]*4').struct(ROCK_TRIG)

const braamVoice = (g, cut) => stack(
    note(m('d1')).s('sawtooth').gain(g).detune(10),
    note(m('d1')).s('sawtooth').gain(g).detune(-10),
    note(m('a1')).s('sawtooth').gain(g.mul(0.7)),
    note(m('d2')).s('square').gain(g.mul(0.35)).detune(6),
  )
  .attack(0.5).decay(8).sustain(0).release(4)
  .lpf(cut).lpenv(2.8).lpa(2.5).lpd(6).lps(0).lpq(3)
  .fm(1.5).fmh(0.5)

// -- native arrange: one scene per section --------------------------
const SCENE_DEFAULTS = {
  ch: [0, 1], open: 1.5,
  sub: 0, glide: 0, drone: 0, pad: 0, shim: 0,
  air: 0, rumble: 0, crackA: 0, atA: 3, slab: [],
  rocks: 0, debris: 0, boom: [], braam: [], sun: 0,
}

const scene = (overrides, start, bars) => {
  const v = { ...SCENE_DEFAULTS, ...overrides }
  // Nested arrange resets local time to 0: shift the global curve back.
  const autoAt = (path) => autoCurve(path).early(start)
  const chordsP = chordPat(v.ch)
  const L = bars * CYC // section length in seconds
  const noEv = pure(0).struct(m('~'))
  return stack(
    // SUB - one long sine on D1 per section, fades over the boundary.
    note(m('d1')).s('sine').slow(bars)
      .gain(low.sub.vol.mul(v.sub))
      .attack(4).sustain(1).release(8).clip(1)
      .lpf(low.sub.cut).hpf(22)
      .pan(0.5).orbit(5),

    // GLIDE - slow descending sine/triangle, the world slowing down.
    note(m('d2')).s('triangle').slow(bars)
      .gain(low.glide.vol.mul(v.glide))
      .penv(12).pdecay(L * 0.85).psustain(0)
      .attack(L * 0.2).sustain(1).release(6).clip(1)
      .lpf(low.glide.cut)
      .pan(0.5).orbit(5),

    // DRONE - four detuned saws on D / A, the filter opens over the section.
    stack(
      note(m('d1')).s('sawtooth').gain(0.2).detune(11),
      note(m('d1')).s('sawtooth').gain(0.2).detune(-11),
      note(m('a1')).s('sawtooth').gain(0.14),
      note(m('d2')).s('sawtooth').gain(0.1).detune(7),
    ).slow(bars)
      .gain(low.drone.vol.mul(v.drone))
      .attack(5).sustain(1).release(8).clip(1)
      .lpf(low.drone.cut.mul(autoAt('low.drone.cut'))).lpq(2)
      .lpenv(v.open).lpa(L * 0.9).lpd(1).lps(1)
      .hpf(30)
      .pan(0.5).orbit(5),

    // PAD - dark, open, slow: fifths and a single minor third at most.
    padVoice(note(chordsP), keys.pad.vol.mul(v.pad), keys.pad.cut.mul(autoAt('keys.pad.cut')), keys.pad.att)
      .room(verb.mul(1.0)).roomsize(8).roomlp(9000).roomdim(0.2)
      .pan(sine.slow(14).range(0.3, 0.7))
      .orbit(2),

    // SHIMMER - two sine octaves above the pad, very slow and wide.
    stack(
      note(chordsP).ctranspose(12).s('sine').gain(keys.shim.vol.mul(v.shim)),
      note(chordsP).ctranspose(24).s('sine').gain(keys.shim.vol.mul(v.shim).mul(0.3)),
    ).attack(4).decay(3).sustain(0.8).release(7).clip(1)
      .hpf(500).lpf(keys.shim.cut)
      .room(verb.mul(1.0)).roomsize(8).roomlp(9000).roomdim(0.2)
      .pan(sine.slow(11).range(0.15, 0.85))
      .orbit(2),

    // VOID AIR - one slow band-passed pink swell per section.
    s('pink').slow(bars)
      .gain(atmos.air.vol.mul(v.air))
      .attack(L * 0.3).sustain(1).release(6).clip(1)
      .hpf(150).lpf(1800)
      .pan(0.5),

    // RUMBLE - brown noise bed, low-passed deep.
    s('brown').slow(bars)
      .gain(atmos.rumble.vol.mul(v.rumble))
      .attack(L * 0.25).sustain(1).release(6).clip(1)
      .lpf(atmos.rumble.cut.mul(autoAt('atmos.rumble.cut'))).hpf(20)
      .room(verb.mul(0.2)).roomsize(fx.reverb.size),

    // CRACK A - one sudden rock crack: filter burst, a sine body under it, long rumbling tail.
    stack(
      s('brown').gain(atmos.crackA.vol.mul(v.crackA))
        .attack(0.003).decay(5).sustain(0).release(2)
        .lpf(atmos.crackA.cut).lpenv(5.5).lpa(0.004).lpd(3).lps(0).hpf(30),
      note(m('a1')).s('sine').gain(atmos.crackA.vol.mul(v.crackA).mul(0.8))
        .penv(24).pdecay(0.2).psustain(0)
        .attack(0.002).decay(1.6).sustain(0).release(0.5),
    ).slow(bars).late(v.atA)
      .room(fx.deep.level).roomsize(fx.deep.size).roomlp(6000).roomdim(0.2)
      .orbit(3),

    // GROUND SPLIT - BIA-style metal slab: inharmonic partials, hard sweep, folded, deep reverb.
    // Each hit is [bar offset, nearness]: far hits are quieter, darker, wetter, less driven.
    ...v.slab.map(([o, lv]) => stack(
        biaHit(m('a1'), m('x'), METAL, atmos.slab.vol.mul(0.5 * lv), 0.004, 2.6, 18, 0.12, 6, atmos.slab.vol.mul(0.15 * lv), 0.03)
          .lpf(250 + 5500 * lv * lv)
          .distort(atmos.slab.drive.mul(0.3 + 0.7 * lv)).distortvol(atmos.slab.post).compressor('-14:6:8:.003:.12'),
        s('brown').gain(atmos.slab.vol.mul(0.45 * lv))
          .attack(0.002).decay(2.4).sustain(0).release(1)
          .lpf(atmos.slab.cut.mul(0.4 + 0.6 * lv)).lpenv(3).lpa(0.003).lpd(1.8).lps(0).hpf(60),
      ).slow(bars).late(o)
        .room(fx.deep.level.mul(1.5 - 0.5 * lv)).roomsize(fx.deep.size).roomlp(6000).roomdim(0.2)
        .orbit(3)),

    // ROCKS - rare low BIA-style thuds (about one every 2-3 bars at most); v.rocks = nearness.
    biaHit(ROCK_ROOT, ROCK_TRIG, SKIN, atmos.rocks.vol.mul(v.rocks).mul(0.5), atmos.rocks.att, 0.5, 20, 0.05, 2, atmos.rocks.vol.mul(atmos.rocks.click.mul(0.15 * v.rocks)), 0.015)
      .lpf(250 + 5500 * v.rocks * v.rocks)
      .distort(atmos.rocks.drive.mul(0.3 + 0.7 * v.rocks)).distortvol(atmos.rocks.post).compressor('-14:6:8:.003:.12')
      .room(fx.deep.level.mul(1.5 - 0.5 * v.rocks)).roomsize(fx.deep.size).roomlp(6000).roomdim(0.2)
      .orbit(3),

    // DEBRIS - random stones: tiny band-passed noise bits, wide.
    s('white').struct(v.debris > 1 ? m('x*32?0.7') : m('x*16?0.88'))
      .gain(atmos.debris.vol.mul(v.debris > 0 ? 1 : 0).mul(rand.range(0.4, 1)))
      .attack(0.001).decay(0.06).sustain(0).release(0.02).clip(0.1)
      .bpf(rand.range(400, 3500)).bpq(1.5).hpf(250)
      .pan(rand)
      .room(verb.mul(0.5)).roomsize(fx.reverb.size),

    // IMPACT - big BIA-style hit: six partials on D1 with a slow swell (ATTACK slider) and a long
    // growl sweep, folded, dry sub weight and a soft brown tail. [bar offset, nearness].
    ...v.boom.map(([o, lv]) => stack(
        biaHit(m('d1'), m('x'), SKIN, atmos.boom.vol.mul(0.5 * lv), atmos.boom.att, 6, 30, 0.4, 3, atmos.boom.vol.mul(atmos.boom.click.mul(0.3 * lv)), 0.02)
          .lpf(250 + 5500 * lv * lv)
          .distort(atmos.boom.drive.mul(0.3 + 0.7 * lv)).distortvol(atmos.boom.post).compressor('-14:6:8:.003:.12'),
        note(m('a0')).s('sine').gain(atmos.boom.vol.mul(0.5 * lv))
          .attack(atmos.boom.att.mul(1.5)).decay(9).sustain(0).release(3),
        s('brown').gain(atmos.boom.vol.mul(0.6 * lv))
          .attack(atmos.boom.att.mul(1.3)).decay(3.5).sustain(0).release(2)
          .lpf(atmos.boom.cut.mul(0.4 + 0.6 * lv)).lpenv(1.5).lpa(atmos.boom.att.mul(1.3)).lpd(2.5).lps(0),
      ).slow(bars).late(o)
        .room(fx.deep.level.mul(1.5 - 0.5 * lv)).roomsize(fx.deep.size).roomlp(6000).roomdim(0.2)
        .orbit(3)),

    // LOW BLAST - detuned saw stack, the filter flares open and closes.
    ...v.braam.map((o) => braamVoice(atmos.braam.vol.mul(0.3), atmos.braam.cut.mul(autoAt('atmos.braam.cut'))).slow(bars).late(o)
      .room(verb.mul(0.35)).roomsize(fx.reverb.size)),

    // SUN - 1: one long swell over the whole section; 2: the burst.
    v.sun === 1
      ? stack(
          s('white').gain(atmos.sun.vol.mul(0.35))
            .lpf(300).lpenv(5).lpa(L * 0.95).lpd(2).lps(1).hpf(120),
          note(m('[d3,a3,d4,f4,a4,d5]')).s('sawtooth').gain(atmos.sun.vol.mul(0.12))
            .detune(8)
            .lpf(500).lpenv(3).lpa(L * 0.95).lpd(2).lps(1),
        ).slow(bars)
          .attack(L * 0.95).sustain(1).release(8).clip(1)
          .room(verb.mul(0.6)).roomsize(8).roomlp(9000).roomdim(0.2)
          .orbit(2)
      : v.sun === 2
        ? stack(
            s('white').gain(atmos.sun.vol.mul(0.5))
              .lpf(atmos.sun.cut.mul(autoAt('atmos.sun.cut')).mul(6)).lpenv(1.5).lpa(0.02).lpd(12).lps(0.15).hpf(150),
            note(m('[d1,a1,d2,a2,d3,f3,a3,d4,a4,d5]')).s('sawtooth').gain(atmos.sun.vol.mul(0.07))
              .detune(9)
              .lpf(3500).lpq(1),
          ).slow(bars)
            .attack(0.03).decay(14).sustain(0.25).release(8).clip(1)
            .room(verb.mul(0.7)).roomsize(8).roomlp(9000).roomdim(0.2)
            .orbit(2)
        : noEv,
  ).filter(audible)
}

const FORM = [
  { name: 'VOID', bars: 8, values: { ch: [0, 1], sub: 1, air: 1, shim: 1 } },
  { name: 'DRIFT', bars: 8, values: { ch: [0, 3], sub: 1, air: 1, pad: 1, shim: 1, rumble: 1, boom: [[6, 0.1]], open: 1 } },
  { name: 'FRACTURE', bars: 8, values: { ch: [3, 1], sub: 1, glide: 1, drone: 1, pad: 1, shim: 1, air: 1, rumble: 1, crackA: 0.5, atA: 3, boom: [[3, 0.2]], open: 1.5 } },
  { name: 'TREMOR', bars: 8, values: { ch: [1, 3], sub: 1, drone: 1, pad: 1, shim: 1, air: 1, rumble: 1, rocks: 0.3, crackA: 0.7, atA: 5, boom: [[1, 0.3]], open: 1.8 } },
  { name: 'RUPTURE', bars: 8, values: { ch: [2, 0], sub: 1, glide: 1, drone: 1, pad: 1, shim: 1, air: 1, rumble: 1, rocks: 0.5, debris: 1, crackA: 1, atA: 2, slab: [[6, 0.5]], boom: [[0, 0.55], [6, 0.8]], braam: [0], open: 2 } },
  { name: 'COLLAPSE', bars: 8, values: { ch: [3, 2], sub: 1, drone: 1, pad: 1, shim: 1, air: 1, rumble: 1, rocks: 0.8, debris: 2, crackA: 1, atA: 4, slab: [[2, 0.9]], boom: [[0, 1], [5, 1]], braam: [0, 4], open: 2.2 } },
  { name: 'RISE', bars: 8, values: { ch: [1, 2], sub: 1, glide: 1, drone: 1, pad: 1, shim: 1, air: 1, rumble: 1, sun: 1, open: 2.5 } },
  { name: 'SUNBURST', bars: 8, values: { ch: [0, 1], sub: 1, drone: 1, pad: 1, shim: 1, air: 1, rumble: 1, debris: 1, slab: [[3, 0.8]], sun: 2, boom: [[0, 1]], braam: [0], open: 2.5 } },
  { name: 'AFTERMATH', bars: 8, values: { ch: [3, 0], sub: 1, glide: 1, drone: 1, pad: 1, shim: 1, air: 1, rumble: 1, crackA: 0.5, atA: 5, boom: [[2, 0.4]], open: 1 } },
  { name: 'OUTRO', bars: 12, values: { ch: [0, 3, 0], sub: 1, pad: 1, shim: 1, air: 1, boom: [[7, 0.12]], open: 1 } },
]

const SECTION_START = {}
let _at = 0
for (const s of FORM) { SECTION_START[s.name] = _at; _at += s.bars }
const TL_TOTAL = _at
const SCENES = {}
for (const s of FORM) SCENES[s.name] = scene(s.values, SECTION_START[s.name], s.bars)

$: arrange(...FORM.map((s) => [s.bars, SCENES[s.name]]))
