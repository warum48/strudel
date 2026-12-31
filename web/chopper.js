// CHOPPER: one break, user-defined slice sets.
//   sets: 'SLICES;0 1 2r 3x2 4m|...'  (r reverse, xN roll, m mute; | splits sets)
import { labelParams } from './param-labels.js';

export const BREAKS = ['amen', 'funkydrummer', 'impeach', 'squib', 'newday', 'think', 'riffin', 'apache', 'action', 'neworleans', 'sport', 'do', 'eeloil', 'movement']
const BARS = { amen: 4, sport: 1, impeach: 1 }
const P_ = (key, def, min, max, step, options, label) => ({ key, def, min, max, step, ...(options ? { options } : {}), ...(label ? { label } : {}) })
export const CHOPPER_PARAMS = labelParams([
  P_('vol', 0.8, 0, 1.3, 0.01), P_('set', 1, 1, 16, 1),
  P_('brk', 1, 0, BREAKS.length, 1, ['URL', ...BREAKS], 'break'),
  P_('bars', 0, 0, 3, 1, ['Auto', '1', '2', '4'], 'break bars'),
])
export const defaultSets = () => '16;' + Array.from({ length: 16 }, (_, i) => i).join(' ')
export function parseSets(text) {
  const [n, body] = String(text || defaultSets()).split(';')
  const sets = String(body || '0').split('|').map((set) => set.trim().split(/\s+/).map((t) => {
    const m = /^(\d+)(r?)(?:x(\d))?(m?)$/.exec(t) || [0, 0]
    return { s: +m[1], r: m[2] ? 1 : 0, n: +m[3] || 1, m: m[4] ? 1 : 0 }
  }))
  return { ns: +n || 16, sets }
}
export const formatSets = ({ ns, sets }) => ns + ';' + sets.map((p) => p.map((x) => x.s + (x.r ? 'r' : '') + (x.n > 1 ? 'x' + x.n : '') + (x.m ? 'm' : '')).join(' ')).join('|')

const loaded = new Set()
export function urlKey(url) {
  let x = 0
  for (const c of url) x = (Math.imul(x, 31) + c.charCodeAt(0)) >>> 0
  const key = 'chop_' + x.toString(36)
  if (!loaded.has(url) && typeof globalThis.samples === 'function') {
    loaded.add(url)
    Promise.resolve(globalThis.samples({ [key]: url })).catch(() => loaded.delete(url))
  }
  return key
}

export function makeChopper({ core, mini }) {
  const { pure, stack, silence } = core
  const m = mini.m || mini.mini
  const DEF = Object.fromEntries(CHOPPER_PARAMS.map((p) => [p.key, p.def]))
  const chopper = (opts = {}) => {
    const label = String(opts.label || 'chopper.machine')
    const live = (globalThis.__chopper ||= {})
    live[label] = { sets: opts.sets || defaultSets(), url: opts.url || '' }
    const at = (k, t) => {
      const v = opts[k]
      if (v == null) return DEF[k]
      const x = Number(v.queryArc ? v.queryArc(t, t + 1e-4)[0]?.value : v)
      return Number.isFinite(x) ? x : DEF[k]
    }
    const cycle = (bar) => {
      const brk = Math.round(at('brk', bar)), { url, sets: text } = live[label]
      if (!brk && !url) return silence
      const name = BREAKS[brk - 1]
      const s = name ? 'am_' + name : urlKey(url)
      const bars = [0, 1, 2, 4][Math.round(at('bars', bar))] || BARS[name] || 2
      const { ns, sets } = parseSets(text)
      const set = sets[Math.min(sets.length, Math.max(1, Math.round(at('set', bar)))) - 1]
      const cps = globalThis.strudelMirror?.repl?.scheduler?.cps || 0.5
      const evs = [], nt = set.length, phase = ((bar % bars) + bars) % bars
      set.forEach((x, t) => {
        const start = (t * bars) / nt - phase, len = bars / nt / x.n
        if (x.m || start < -1e-9 || start >= 1 - 1e-9) return
        const b = (x.s % ns) / ns, e = b + 1 / ns
        const o = { s, begin: x.r ? 1 - e : b, end: x.r ? 1 - b : e, speed: ((x.r ? -1 : 1) * cps) / bars,
          unit: 'c', clip: 1, release: 0.008, gain: 0.8 * at('vol', bar) }
        for (let k = 0; k < x.n; k++) evs.push(pure(o).compress(start + k * len, start + (k + 1) * len))
      })
      return evs.length ? stack(...evs) : silence
    }
    return m('1').withHap((hap) => {
      const bar = Math.floor(hap.whole.begin.valueOf() + 1e-9)
      return hap.withValue(() => bar)
    }).fmap(cycle).squeezeJoin().label(label)
  }
  chopper.params = CHOPPER_PARAMS
  return chopper
}
