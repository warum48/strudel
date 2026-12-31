// PSY MACHINE - dark psytrance complex instrument: kick, 3-layer bass, FM growl,
// Acid 303 v2 (per-event worklet), percussion, flying FX. Seeded: same knobs = same music.
// style: 0 forest (default), 1 darkpsy, 2 night, 3 hitech, 4 swamp, 5 ritual
// track: album track number (new notes and accents); section: -1 full form, 0..15 loop one
// follow: 1 = tune the key root to the host track's detected key, 0 = local Key knob.
import { detectKey, readTrackSource } from './key-detect.js'
const ACID_SRC = [
  '(pat[0] === 1 ? pulse(sFreq * Math.pow(2, pat[13]/1200), 0.5) : saw(sFreq * Math.pow(2, pat[13]/1200)))',
  '  .add(saw(sFreq * Math.pow(2, pat[13]/1200) * 1.006).mul(pat[15] * 0.4))',
  '  .add(saw(sFreq * Math.pow(2, pat[13]/1200) * 0.5).mul(pat[9] * 0.7))',
  '  .distort(pat[6])',
  '  .mul(1 / (1 + pat[6] * 2))',
  '  .qf(0, sGate.adsr(pat[7], pat[4] + pat[5]*pat[16]*pat[12], 0, pat[8]).mul((pat[3] + pat[5]*pat[16]*0.5) * Math.min(1, pat[1] / 600)).mul(6000).add(pat[1] + pat[14]), pat[2])',
  '  .qf(0, sGate.adsr(pat[7], pat[4] + pat[5]*pat[16]*pat[12], 0, pat[8]).mul((pat[3] + pat[5]*pat[16]*0.5) * Math.min(1, pat[1] / 600)).mul(6000).add(pat[1] + pat[14]), pat[2] * 0.7)',
  '  .add(qf(saw(sFreq * Math.pow(2, pat[13]/1200)), 0, Math.max(80, Math.min(pat[1] + pat[14], 400)), 0.7).mul(pat[10] * 0.6))',
  '  .mul(sGate.adsr(pat[7], pat[4] + pat[5]*pat[16]*pat[12], 0, pat[8]).mul(1 + pat[5]*pat[16]*0.4))',
  '  .apply(x => x.distort(pat[11]).mul(1 / (1 + pat[11] * 2)))',
  '  .clamp(-1, 1)',
  '  .mul(cc(\'live:acid.voice\').mul(0).add(1))',
  '  .out()',
].join('\n')

// key, default value
export const DEFAULTS = {
  vol: 0.8,
  style: 0, track: 7, section: -1, key: 6, follow: 1, dens: 0.5,
  dark: 0.6, open: 1, rough: 0.45, fx: 0.8, perc: 0.8, kick: 1, bass: 0.8, sub: 0.7, growl: 0.8,
  avol: 0.7, wave: -1, root: 0, cut: 520, sweep: 1, res: 14, env: 0.7, decay: 0.2, accent: 0.6,
  drive: 0.4, aAtt: 0.003, rel: 0.05, asub: 0.3, abass: 0.5, muffler: 0.45, accDecay: 0.3,
  slop: 4, cutJitter: 60, beef: 0.5, room: 0.1, delay: 0.25,
}
const STRUCT = ['style', 'track', 'section', 'key', 'follow', 'dens', 'wave']

// Panel manifest: flat slider keys, grouped into collapsible TONE sections.
// `label` is the short front-panel caption (fits the 74px knob column on one line).
const q = (key, def, min, max, step, group, order, label, options) =>
  ({ key, def, min, max, step, group, order, label, ...(options ? { options } : {}) })
export const PSY_PARAMS = [
  q('vol', 0.8, 0, 1.5, 0.01, 'Machine', 1, 'Volume'),
  q('style', 0, 0, 5, 1, 'Brain', 1, 'Style'), q('track', 7, 1, 16, 1, 'Brain', 2, 'Track'),
  q('section', -1, -1, 15, 1, 'Brain', 3, 'Section'), q('key', 6, 0, 11, 1, 'Brain', 4, 'Key'),
  q('follow', 1, 0, 1, 1, 'Brain', 5, 'Follow key', ['Local', 'Track']),
  q('dens', 0.5, 0, 1, 0.01, 'Brain', 6, 'Density'),
  q('kick', 1, 0, 1.3, 0.01, 'Mix', 1, 'Kick'), q('bass', 0.8, 0, 1.3, 0.01, 'Mix', 2, 'Bass'),
  q('sub', 0.7, 0, 1.2, 0.01, 'Mix', 3, 'Sub'), q('growl', 0.8, 0, 1.5, 0.01, 'Mix', 4, 'Growl'),
  q('perc', 0.8, 0, 1.5, 0.01, 'Mix', 5, 'Perc'), q('fx', 0.8, 0, 1.5, 0.01, 'Mix', 6, 'Air fx'),
  q('dark', 0.6, 0, 1, 0.01, 'Tone', 1, 'Dark'), q('open', 1, 0.4, 2, 0.01, 'Tone', 2, 'Open'),
  q('rough', 0.45, 0, 1, 0.01, 'Tone', 3, 'Rough'),
  q('avol', 0.7, 0, 1.5, 0.01, 'Acid 303', 1, 'Acid vol'), q('wave', -1, -1, 1, 1, 'Acid 303', 2, 'Wave', ['Auto', 'Saw', 'Pulse']),
  q('root', 0, -24, 24, 1, 'Acid 303', 3, 'Root'), q('cut', 520, 50, 4200, 10, 'Acid 303', 4, 'Cutoff'),
  q('sweep', 1, 0.3, 2, 0.01, 'Acid 303', 5, 'Sweep'), q('res', 14, 0, 26, 0.1, 'Acid 303', 6, 'Reso'),
  q('env', 0.7, 0, 1, 0.01, 'Acid 303', 7, 'Env'), q('decay', 0.2, 0.02, 1.2, 0.01, 'Acid 303', 8, 'Decay'),
  q('accent', 0.6, 0, 1, 0.01, 'Acid 303', 9, 'Accent'), q('drive', 0.4, 0, 1, 0.01, 'Acid 303', 10, 'Drive'),
  q('aAtt', 0.003, 0.001, 0.08, 0.001, 'Acid 303', 11, 'Attack'), q('rel', 0.05, 0.01, 0.8, 0.01, 'Acid 303', 12, 'Release'),
  q('asub', 0.3, 0, 1, 0.01, 'Acid 303', 13, 'Acid sub'), q('abass', 0.5, 0, 1, 0.01, 'Acid 303', 14, 'Acid bass'),
  q('muffler', 0.45, 0, 1, 0.01, 'Acid 303', 15, 'Muffler'), q('accDecay', 0.3, 0, 1, 0.01, 'Acid 303', 16, 'Acc decay'),
  q('slop', 4, 0, 15, 0.5, 'Acid 303', 17, 'Slop'), q('cutJitter', 60, 0, 400, 5, 'Acid 303', 18, 'Cut jitter'),
  q('beef', 0.5, 0, 1, 0.01, 'Acid 303', 19, 'Beef'), q('room', 0.1, 0, 1, 0.01, 'Acid 303', 20, 'Room'),
  q('delay', 0.25, 0, 1, 0.01, 'Acid 303', 21, 'Delay'),
]
PSY_PARAMS.find((p) => p.key === 'style').options = ['Forest', 'Darkpsy', 'Night', 'Hitech', 'Swamp', 'Ritual']
PSY_PARAMS.find((p) => p.key === 'wave').select = false // keep -1 = Auto as a range, show the name

const SCALES = [
  [0, 1, 3, 5, 7, 8, 10], [0, 1, 4, 5, 7, 8, 10], [0, 1, 3, 5, 6, 8, 10],
  [0, 2, 3, 6, 7, 8, 11], [0, 1, 4, 5, 7, 8, 11],
]
// x root, o octave, n scale neighbour, . rest
const BASS = [
  '.xxx.xxx.xxx.xxx', '.xxx.xxn.xxx.xox', '.xx..xxx.xx..xnn', '.xox.xnx.xox.xnx',
  '.xxx.x.x.xxn.xxo', '.x.x.xxx.x.x.nox', '..x...x...x...xn', '.xxxxxox.xxnxxxx',
  '.xx.xx.xx.xn.xo.', 'x..x..x..xx.n.o.',
]
const RIFF = [
  'x..x..x...x.x...', '..xx..x...xx..x.', 'x.x...xx.x...x.x', '...x.xx....x.xxx',
  'x....x..x.x..x..', 'xxx.xx.xxx.x.xxx', '..x...x...x...x.', 'x.......x..x....',
]
const CELLS = [[0, 1, 0, 3], [0, 4, 1, 0], [7, 8, 7, 4], [0, 2, 1, 6], [4, 5, 1, 0], [7, 3, 8, 1]]
// bass/riff = pattern pools, sc = scale map, fm = growl FM, air = FX types
const STYLES = [
  { name: 'forest', bass: [0, 1, 2, 3, 4, 5], riff: [0, 1, 2, 3, 4], sc: [0, 1, 2, 3, 4], fm: 1, decay: 0.34, air: [0, 1, 2, 3, 4] },
  { name: 'darkpsy', bass: [0, 1, 3, 7, 1, 7], riff: [5, 3, 2, 5, 0], sc: [2, 0, 4, 2, 3], fm: 2.5, decay: 0.28, air: [3, 0, 4, 1, 3] },
  { name: 'night', bass: [0, 0, 1, 0, 4, 3], riff: [1, 6, 4, 0, 2], sc: [1, 0, 1, 3, 4], fm: 0.5, decay: 0.36, air: [1, 2, 1, 2, 4] },
  { name: 'hitech', bass: [7, 8, 7, 3, 5, 7], riff: [5, 5, 3, 2, 5], sc: [4, 3, 2, 4, 1], fm: 4, decay: 0.24, air: [4, 0, 4, 3, 4] },
  { name: 'swamp', bass: [6, 2, 9, 6, 2, 9], riff: [7, 6, 4, 7, 1], sc: [2, 2, 0, 3, 2], fm: 2, decay: 0.45, air: [0, 3, 0, 2, 1] },
  { name: 'ritual', bass: [9, 8, 2, 9, 4, 8], riff: [4, 2, 7, 1, 0], sc: [3, 4, 1, 3, 0], fm: 1.5, decay: 0.38, air: [3, 2, 1, 3, 0] },
]
// [kick, layers, bass, riff, scale, voice]; layers: b bass, g growl, r acid, d drums, f fx
const FORM = [
  [0, 'f'], [1, 'bf'], [2, 'bdf', 1], [1, 'bdgf', 1], [2, 'bdrf'], [2, 'bdrgf', 3, 1, 1],
  [0, 'rf', 0, 4, 2, 1], [0, 'dgf', 0, 0, 2], [2, 'bdgf', 2, 0, 2], [2, 'bdrf', 4, 2, 3, 1],
  [2, 'bdrgf', 5, 3, 3], [0, 'gf', 0, 0, 4], [1, 'bdf', 3, 0, 4], [2, 'bdrgf', 1, 1, 4, 1],
  [2, 'bdrgf', 3, 3, 1], [1, 'bf'],
]

export function makePsy({ core, mini }) {
  const { pure, stack, seq, silence, signal, note, s, sine, perlin, rand, irand, saw } = core
  const m = mini.m || mini.mini

  // one bar of music; P = structural values, L = live knob patterns
  // hostRoot = detected track key pitch class (null when the track has no key)
  function barPattern(bar, P, L, hostRoot = null) {
    const style = STYLES[Math.max(0, Math.min(5, Math.round(P.style)))]
    const sec = P.section >= 0 ? Math.round(P.section) % 16 : Math.floor(bar / 8) % 16
    const b = bar % 8
    const [kickMode, layers, bassI = 0, riffI = 0, scI = 0, voice = 0] = FORM[sec]
    const k = sec
    const seed = Math.round(P.track) + Math.round(P.style) * 101
    const h = (x, y = 0, z = 0) => {
      const v = Math.sin(seed * 91.7 + x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453
      return v - Math.floor(v)
    }
    const pick = (list, ...a) => list[Math.floor(h(...a) * list.length)]
    const steps = (f) => seq(...Array.from({ length: 16 }, (_, i) => f(i)))
    const keyRoot = P.follow >= 0.5 && hostRoot != null
      ? ((Math.round(hostRoot) % 12) + 12) % 12
      : Math.round(P.key)
    const ROOT = 24 + keyRoot
    const sc = SCALES[style.sc[scI]]
    const deg = (d) => ROOT + sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)
    const tone = L.open.mul(L.dark.fmap((d) => 1.35 - d * 0.6))
    const spm = P.cps * 240
    const out = []

    if (kickMode && !(kickMode === 2 && b === 7 && k % 2)) {
      const fill = kickMode === 2 && b === 7
      const half = style.name === 'swamp' && sec % 4 === 2
      const p = fill ? 'c1 c1 c1 [c1 ~ c1 c1]' : half ? 'c1 ~ ~ [~ c1]' : 'c1*4'
      out.push(note(m(p)).s('sine').penv(34).pdecay(0.035).decay(style.decay).sustain(0)
        .distort('1.4:.6').gain(L.kick))
    }
    if (layers.includes('b')) {
      const pat = BASS[style.bass[(bassI + (b % 4 === 3 ? 1 : 0)) % 6]]
      const n = note(steps((i) => {
        const c = pat[i]
        if (c === '.') return silence
        if (c === 'o') return ROOT + 12
        return c === 'n' ? deg(pick([1, 1, 4, -1, 2], k, b, i)) : ROOT
      }))
      const env = steps((i) => 2 + h(k, b % 4, i) * 2.2)
      out.push(n.s('sine').decay(0.1).sustain(0.7).release(0.012).gain(L.sub.mul(L.bass)))
      out.push(n.add(note(m('-0.09,0.09'))).s('sawtooth').lpf(tone.mul(230)).lpenv(env).lpd(0.075).lps(0).lpq(7)
        .hpf(85).decay(0.11).sustain(0.25).release(0.012).distort(L.rough.mul(1.8)).postgain(0.38).gain(L.bass))
      out.push(n.add(note(12)).s('square').lpf(tone.mul(500)).lpenv(2).lpd(0.04).lps(0)
        .hpf(300).decay(0.06).sustain(0).distort(L.rough.mul(2)).postgain(0.18).gain(L.bass))
    }
    if (layers.includes('g') && b % 2) {
      const n = steps((i) => {
        if (h(k, b, i + 20) > (i % 4 === 0 ? 0 : 0.1 + P.dens * 0.4) || i < 4) return silence
        return deg(pick([0, 0, 1, 4, 5, 7], k, b, i)) + 12
      })
      out.push(note(n).add(note(m('-0.16,0.16'))).s('sawtooth').hpf(110)
        .fm(L.rough.mul(3).add(style.fm)).fmh(pick([0.5, 1.01, 1.5], k, b))
        .vowel(m(pick(['o a u o', 'u o', 'a e o u', 'o u a'], k, b)))
        .decay(0.18).sustain(0.5).release(0.03).distort(L.rough.mul(2)).postgain(0.45).gain(L.growl))
    }
    if (layers.includes('r')) {
      const pat = RIFF[style.riff[(riffI + (b >= 4 ? 2 : 0)) % 5]]
      const cell = pick(CELLS, k, b >> 1)
      let c = 0
      const n = steps((i) => {
        if (pat[i] === '.') return silence
        const d = cell[c++ % 4] + (b % 4 === 3 && i > 11 ? i - 11 : 0)
        return deg(d) + 12
      })
      const accent = steps((i) => (h(k, b, i + 40) < 0.3 ? 1 : 0))
      const wave = P.wave < 0 ? voice : Math.round(P.wave)
      const cut = L.cut.mul(sine.range(0.6, 2.4).slow(5 + (k % 4))).mul(L.sweep).mul(L.open)
      const jit = (x) => rand.range(x.mul(-1), x)
      out.push(note(n).add(note(L.root)).worklet(ACID_SRC, wave, cut, L.res, L.env, L.decay, L.accent,
        L.drive, L.aAtt, L.rel, L.asub, L.abass, L.muffler, L.accDecay, jit(L.slop), jit(L.cutJitter), L.beef, accent)
        .hpf(120).delay(L.delay).delaytime(60 / spm * 0.75).delayfeedback(0.4).room(L.room).orbit(2)
        .gain(L.avol.mul(0.32)))
    }
    if (layers.includes('d')) {
      const fill = b === 7
      const g = (x) => L.perc.mul(x)
      out.push(s('white').struct(m('~ x ~ x ~ x ~ x')).decay(0.07).sustain(0).hpf(8000).gain(g(0.22)))
      out.push(s('white*16').decay(0.018).sustain(0).hpf(10000).pan(sine.range(0.3, 0.7).fast(3))
        .gain(g(m('.06 .02 .11 .03'))).degradeBy(Math.max(0, 0.5 - P.dens)))
      out.push(s('white').struct(m(fill ? '~ x ~ [x x x]' : '~ x ~ x')).decay(0.11).sustain(0).bpf(1800).bpq(1.2)
        .room(0.25).orbit(3).gain(g(0.4)))
      out.push(s('pm_skin').struct(m('x').euclidRot(pick([3, 5, 7], k) + (style.name === 'ritual' ? 4 : 0), 16, k % 5))
        .n(irand(3)).speed(fill ? m('1 1.3 1.7 2.2') : 1).clip(1.5).pan(0.3).gain(g(0.35)))
      out.push(s('pm_metal').struct(m('x').euclidRot(pick([2, 3, 5], k, 1), 11, b)).n(irand(3))
        .speed(pick([1.6, 2.3, -1.4], k, b)).clip(0.6).hpf(2500).pan(0.75).room(0.15).orbit(3).gain(g(0.2)))
      if (style.name === 'hitech' && b % 2) out.push(s('pm_glass*32').degradeBy(0.6).speed(perlin.range(1, 4).fast(8))
        .clip(0.3).pan(rand).gain(g(0.25)))
    }
    if (layers.includes('f')) {
      const type = style.air[(k + (b >> 1)) % 5]
      const air = (x) => x.room(0.6).roomsize(7).orbit(4).gain(L.fx)
      if (type === 0) out.push(air(s('pm_bug').n(irand(2)).chop(32).rev().speed(perlin.range(0.35, 1.4))
        .pan(sine.slow(2.3)).hpf(1200).postgain(0.35)))
      else if (type === 1) out.push(air(s('pink').attack(0.6).decay(0.8).sustain(0.3).bpf(sine.range(250, 2600).slow(1.7))
        .bpq(8).pan(sine.slow(1.3)).postgain(0.7)))
      else if (type === 2) out.push(air(b % 2 ? s('pm_metal').n(k % 3).speed(-0.35).clip(1).pan(saw)
        .delay(0.5).delayfeedback(0.6).postgain(0.4) : s('pm_wind').speed(-0.6).clip(1).postgain(0.45)))
      else if (type === 3) out.push(air(note(ROOT + 24).s('sawtooth').penv(m('<-5 3 -2 7>')).pattack(0.5).pdecay(0.7)
        .vowel(m('u a o i')).attack(0.3).decay(1).sustain(0).pan(sine.slow(3)).postgain(0.45)))
      else out.push(air(s('pm_glass*16').n(irand(2)).degradeBy(0.6).speed(perlin.range(0.3, 0.9).fast(4)).clip(0.7)
        .pan(rand).delay(0.6).delaytime(0.13).delayfeedback(0.55).postgain(0.3)))
    }
    return out.length ? stack(...out).gain(L.vol) : silence
  }

  const psy = (opts = {}) => {
    const L = {}
    for (const [k, def] of Object.entries(DEFAULTS)) {
      const v = opts[k]
      L[k] = v && typeof v.fmap === 'function' ? v : pure(v === undefined ? def : Number(v))
    }
    let acc = signal(() => ({}))
    for (const k of STRUCT) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(L[k])
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps || 150 / 240
    const detectedRoot = (() => {
      try { const k = detectKey(readTrackSource()); return k ? k.root : null } catch { return null }
    })()
    // one event per bar; structural knobs are read at the bar line
    return m('1').withHap((hap) => hap.withValue(() => Math.floor(hap.whole.begin.valueOf() + 1e-9)))
      .fmap((bar) => (P) => barPattern(bar, { ...P, cps }, L, detectedRoot)).appLeft(acc).innerJoin()
  }
  psy.params = PSY_PARAMS
  psy.defaults = DEFAULTS
  return psy
}

export const STYLE_NAMES = STYLES.map((s) => s.name)
export const FORM_MAP = FORM
export const BASS_PATTERNS = BASS
export const RIFF_PATTERNS = RIFF
