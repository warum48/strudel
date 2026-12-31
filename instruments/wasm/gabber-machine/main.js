// GABBER MACHINE: dark WASM gabber engine + seeded sequencer. GENERATED FILE.
// Source: instruments/wasm/gabber-machine/ (gm.c, worklet.js, main.js, build.mjs)
// Works built-in or imported through the studio menu -> Instruments.
// NOTE: the follow-key detect below is hand-added — keep it when rebuilding.
import { detectKey, readTrackSource } from './key-detect.js'
export const INSTRUMENT = { call: 'gabber', title: 'Gabber Machine', group: 'gabm', inst: 'machine' }
const WASM_B64 = '__WASM__'
const WORKLET = __WORKLET__
const SMP_BASE = 'https://cdn.jsdelivr.net/gh/tidalcycles/Dirt-Samples@master/'
const SMP = ['hardkick/VEC1%20BD%20Distortion%2039.wav', 'clubkick/3.wav']

export const SCENES = ['Manual', 'Intro', 'Grind', 'Gabber', 'Glitch', 'Void', 'Build', 'Peak', 'Outro', 'Auto']
export const AUTO_FORM = [[1, 16], [2, 16], [3, 16], [4, 16], [3, 8], [5, 16], [6, 8], [7, 32], [4, 8], [7, 16], [8, 16]]
const KITS = ['Amon Hard', 'Amon Hard + tail', 'Amon Club driven', 'Rotterdam', 'Zaag', 'Terror', 'Doom']
const RIFFS = ['Reese', 'Metal', 'Pluck', 'Reese + Metal']

const P_ = (key, def, min, max, step, label, options) => ({ key, def, min, max, step, label, ...(options && { options }) })
export const GABM_PARAMS = [
  P_('vol', 0.8, 0, 1.5, 0.01, 'Volume'),
  P_('scene', 9, 0, 9, 1, 'Scene', SCENES),
  P_('seed', 7, 0, 64, 1, 'Seed'),
  P_('key', 0, 0, 11, 1, 'Key'),
  P_('follow', 1, 0, 1, 1, 'Follow key', ['Local', 'Track']),
  P_('kit', 1, 0, 6, 1, 'Kick kit', KITS),
  P_('kick', 1, 0, 1.5, 0.01, 'Kick'),
  P_('tune', 0, -5, 5, 1, 'Kick tune'),
  P_('kdrive', 0.35, 0, 1, 0.01, 'Kick drive'),
  P_('tail', 0.6, 0, 1, 0.01, 'Kick tail'),
  P_('rumble', 0.5, 0, 1, 0.01, 'Rumble'),
  P_('perc', 1, 0, 1.5, 0.01, 'Perc'),
  P_('idm', 0.5, 0, 1, 0.01, 'IDM'),
  P_('riff', 3, 0, 3, 1, 'Riff', RIFFS),
  P_('synth', 1.05, 0, 1.5, 0.01, 'Synth'),
  P_('drone', 0.8, 0, 1.5, 0.01, 'Drone'),
  P_('bdist', 0.35, 0, 1, 0.01, 'Bass dist'),
  P_('width', 0.85, 0, 1.5, 0.01, 'Width'),
  P_('drive', 0.4, 0, 1, 0.01, 'Bus drive'),
  P_('dark', 0.55, 0, 1, 0.01, 'Dark'),
  P_('space', 0.3, 0, 1, 0.01, 'Space'),
  P_('duck', 0.55, 0, 1, 0.01, 'Duck'),
  P_('wall', 0.4, 0, 1, 0.01, 'Wall'),
]
export const DEFAULTS = Object.fromEntries(GABM_PARAMS.map((p) => [p.key, p.def]))

const hash = (...a) => {
  let h = 2166136261
  for (const x of a) { h = Math.imul(h ^ (x | 0), 16777619); h ^= h >>> 13 }
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
const euclid = (i, k, n) => (i * k) % n < k
const PHRYG = [0, 1, 3, 5, 7, 8, 10]
const DEG = [0, 0, 0, 1, 2, 0, -1, 5] // b2 and b3 colour, no dominant cadences

export function sceneAt(scene, bar) {
  if (scene !== 9) return { id: scene, pos: bar % 16, len: 16 }
  const total = AUTO_FORM.reduce((a, f) => a + f[1], 0)
  let b = bar % total
  for (const [id, len] of AUTO_FORM) { if (b < len) return { id, pos: b, len }; b -= len }
}

export function planBar(Pin = {}, bar = 0, hostRoot = null) {
  const P = { ...DEFAULTS, ...Pin }
  // follow >= 0.5 tunes the key root to the host track's detected key pitch class
  const key = P.follow >= 0.5 && hostRoot != null
    ? ((Math.round(hostRoot) % 12) + 12) % 12
    : Math.round(P.key)
  const steps = Array.from({ length: 16 }, () => [])
  const sc = sceneAt(Math.round(P.scene), bar)
  const id = sc.id, s = Math.round(P.seed), V = P.vol
  const rnd = (...a) => hash(s, ...a)
  const phrase = Math.floor(bar / 8), q = bar % 8, ramp = sc.pos / Math.max(1, sc.len - 1)
  const add = (i, e) => { if (V > 0.001 && e.g > 0.002) steps[i].push(e) }
  const idm = P.idm * [1, 0.5, 0.45, 0.6, 1.3, 0.8, 0.7, 0.8, 0.4][id]

  // kick: one sample, one pitch, quarters. Broken variants move to 8ths, never rolls.
  const kit = Math.round(P.kit)
  let kicks = [0, 4, 8, 12]
  if (id === 1) kicks = sc.pos < 8 ? [] : [0, 8]
  if (id === 4 && rnd(1, bar) < 0.4 + idm * 0.4) kicks = [[0, 4, 10], [0, 6, 8, 14], [0, 10, 12], [0, 4, 8, 14]][Math.floor(rnd(2, bar) * 4)]
  if (id === 5) kicks = []
  if (id === 6) kicks = sc.pos < sc.len - 2 ? [0, 8] : []
  if (id === 8 && sc.pos >= 8) kicks = [0, 8]
  if ((id === 3 || id === 7) && q === 7) kicks = rnd(3, phrase) < 0.5 ? [0, 4, 8] : [0, 4, 8, 14]
  const kg = (id === 1 || id === 8 ? 0.75 : 1) * P.kick
  kicks.forEach((i, k) => add(i, { t: 0, kit, n: 33 + Math.round(P.tune), g: 0.95 * kg, d: (kicks[k + 1] ?? 16) - i }))

  // snare and hats
  const pc = P.perc * [1, 0.25, 0.8, 1, 0.8, 0.2, 0.5, 1.1, 0.4][id]
  if (id !== 1 && id !== 5) for (const i of [4, 12]) add(i, { t: 1, g: 0.32 * pc, d: 3, x: rnd(4, phrase) })
  for (let i = 0; i < 16; i++) {
    if (i % 4 === 2) add(i, { t: 2, kit: 1, g: 0.2 * pc, d: 2, pan: 0.2 })
    else if (rnd(5, q % 4, i, phrase) < (id === 7 ? 0.55 : 0.2)) add(i, { t: 2, g: 0.13 * pc, d: 1, x: rnd(6, i), pan: -0.25 })
  }

  // IDM layer: polymeter of 7 / 11 / 13 steps over the 4/4 kick
  const abs = bar * 16
  for (let i = 0; i < 16; i++) {
    const a = abs + i
    if (euclid(a % 7, 3, 7) && rnd(7, phrase, a % 7) < idm)
      add(i, { t: 3, n: 70 + PHRYG[(a * a) % 7], g: 0.2 * idm, d: 1, x: rnd(8, phrase, a % 7), pan: (a % 5) / 3 - 0.66 })
    if (euclid(a % 11, 2, 11) && rnd(9, phrase) < idm)
      add(i, { t: 4, n: 56 + 3 * (a % 5), g: 0.22 * idm, d: 2, x: rnd(10, a % 11), pan: (a % 3) * 0.5 - 0.5 })
    if (euclid(a % 13, 2, 13) && rnd(11, phrase) < idm * 0.8)
      add(i, { t: 6, n: 57 + key + PHRYG[a % 4], g: 0.13 * idm, d: 4, x: rnd(12, a % 13), pan: 0.6 - (a % 7) / 5 })
  }
  // buffer cuts on the music bus only, so the kick is never retriggered
  if (rnd(13, bar) < idm * (q % 4 === 3 ? 0.9 : 0.2)) {
    const at = [8, 10, 12][Math.floor(rnd(14, bar) * 3)]
    add16(at, { cut: [[1, 2, 3, 0.75][Math.floor(rnd(15, bar) * 4)], 16 - at, [1, 1, 0.5, 2][Math.floor(rnd(16, bar) * 4)], rnd(17, bar) < 0.3 ? 1 : 0] })
  }
  function add16(i, e) { if (V > 0.001) steps[i].push(e) }

  // synth riff: 2-bar cell repeated, fourth phrase bar mutates
  const root = 33 + key
  const sy = P.synth * [1, 0, 0.55, 1, 0.8, 0.5, 0.9, 1.15, 0.35][id]
  const cell = q % 4 === 3 ? 2 : bar % 2
  const motif = Math.floor(bar / 16)
  const riff = Math.round(P.riff)
  for (let i = 0; i < 16; i++) {
    if (!(euclid((i + cell * 3) % 16, 5 + Math.floor(rnd(18, motif) * 3), 16)) || i % 4 === 0) continue
    const d = DEG[Math.floor(rnd(19, motif, cell, i) * DEG.length)]
    const note = root + 12 * Math.floor(d / 7) + PHRYG[((d % 7) + 7) % 7]
    const x = id === 6 ? ramp : id === 7 ? 0.5 + 0.5 * rnd(20, bar, i) : 0.15 + 0.5 * rnd(21, motif, i)
    if (riff === 0 || riff === 3) add(i, { t: 5, n: note, g: 0.34 * sy, d: 1.7, x })
    // second reese an octave up, off-centre: body in the mids
    if (riff === 0 || riff === 3) add(i, { t: 5, n: note + 12, g: 0.17 * sy, d: 1.4, x: x * 0.7, pan: i % 4 < 2 ? 0.35 : -0.35 })
    if (riff === 1 || (riff === 3 && i % 2)) add(i, { t: 6, n: note + 24, g: 0.2 * sy, d: 1.5, x, pan: i % 4 < 2 ? -0.4 : 0.4 })
    if (riff === 2) add(i, { t: 7, n: note + 24, g: 0.3 * sy, d: 5, x, pan: i % 4 < 2 ? -0.3 : 0.3 })
  }

  // bed: root, fifth, octave; moves to b2 once per 8 bars
  const dr = P.drone * [1, 1, 0.3, 0.35, 0.5, 1.4, 0.8, 0.45, 1][id]
  if (bar % 2 === 0) for (const [iv, g, pan] of [[0, 1, 0], [19, 0.5, -0.5], [24, 0.4, 0.5]])
    add(0, { t: 8, n: root + 12 + iv + (q === 6 ? 1 : 0), g: 0.16 * dr * g, d: 32, pan })

  // section marks
  if (sc.pos === 0 && id !== 1) add(0, { t: 9, g: 0.25 * P.perc, d: 14, x: 0 })
  if (id === 6 && sc.pos === sc.len - 4) add(0, { t: 9, g: 0.3 * P.perc, d: 62, x: 1 })
  return { scene: id, steps }
}

const engines = new WeakMap()
const modules = new WeakMap()

async function createEngine(ctx, wa) {
  if (!modules.has(ctx)) {
    const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }))
    modules.set(ctx, ctx.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url)))
  }
  await modules.get(ctx)
  const wasm = Uint8Array.from(atob(WASM_B64), (c) => c.charCodeAt(0))
  const node = new AudioWorkletNode(ctx, 'gabm-engine', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { wasm } })
  node.connect(wa.getSuperdoughAudioController?.()?.output?.destinationGain || ctx.destination)
  const waiting = new Map()
  let n = 0
  node.port.onmessage = (e) => { waiting.get(e.data)?.(); waiting.delete(e.data) }
  const post = (msg) => {
    if (typeof ctx.startRendering !== 'function') return node.port.postMessage(msg)
    return new Promise((res) => { const ack = ++n; waiting.set(ack, res); node.port.postMessage({ ...msg, ack }) })
  }
  // kick samples load in the background; a synth kick covers the gap
  const load = Promise.all(SMP.map(async (path, slot) => {
    try {
      const res = await fetch(SMP_BASE + path)
      if (!res.ok) throw new Error('HTTP ' + res.status)
      const buf = await ctx.decodeAudioData(await res.arrayBuffer())
      const mono = buf.getChannelData(0).slice()
      if (buf.numberOfChannels > 1) buf.getChannelData(1).forEach((v, i) => { mono[i] = (mono[i] + v) / 2 })
      await post({ sample: mono, slot, rate: buf.sampleRate })
    } catch (e) { console.warn('[gabber] kick sample failed', path, e) }
  }))
  if (typeof ctx.startRendering === 'function') await load
  return { post }
}

export function makeGabber({ core, mini, wa }) {
  const { pure, stack, silence, signal } = core
  const m = mini.m || mini.mini
  const detectedRoot = (() => {
    try { const k = detectKey(readTrackSource()); return k ? k.root : null } catch { return null }
  })()
  wa?.registerSound?.('gabm_engine', async (time, value, onended) => {
    const ctx = wa.getAudioContext()
    if (!engines.has(ctx)) engines.set(ctx, createEngine(ctx, wa).catch((e) => { engines.delete(ctx); throw e }))
    const eng = await engines.get(ctx)
    if (time > ctx.currentTime - 0.05) await eng.post({ time, ev: value.gmev, par: value.gmpar, step: value.duration || 1 / 12 })
    // silent timer source: lets superdough release the voice slot
    const src = ctx.createConstantSource()
    src.offset.value = 0
    src.onended = () => onended?.()
    src.start()
    src.stop(Math.max(time, ctx.currentTime) + 0.05)
    return { node: src, stop() {} }
  }, { type: 'synth', prebake: true })

  const helper = (opts = {}) => {
    const keys = Object.fromEntries(Object.keys(DEFAULTS).map((k) => {
      const v = opts[k]
      return [k, v == null ? pure(DEFAULTS[k]) : v && typeof v.fmap === 'function' ? v : pure(Number(v))]
    }))
    const at = (k, t) => {
      const x = Number(keys[k].queryArc(t, t + 1e-4)[0]?.value)
      return Number.isFinite(x) ? x : DEFAULTS[k]
    }
    const grid = m('1*16').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * 16) }))
    })
    const slot = ({ bar, i }) => {
      const P = Object.fromEntries(Object.keys(DEFAULTS).map((k) => [k, at(k, bar)]))
      const par = ['kdrive', 'tail', 'rumble', 'drive', 'dark', 'space', 'duck', 'wall', 'vol', 'bdist', 'width'].map((k) => P[k])
      const evs = planBar(P, bar, detectedRoot).steps[i].map((gmev) => pure({ s: 'gabm_engine', gmev, gmpar: par }))
      return evs.length ? stack(...evs) : silence
    }
    return grid.fmap(slot).squeezeJoin().label(String(opts.label || 'gabm.machine'))
  }
  helper.params = GABM_PARAMS
  helper.defaults = DEFAULTS
  return helper
}
