// Passive Harmony Bus for composer instruments.
//
// A leader publishes a normal bar-level Strudel pattern under `<bus>.state`;
// followers read it with readActiveHarmony(time) and use key/scale/chord as
// inputs to their own planners. There is no central scheduler or orchestrator.
import { publishBus, readBus, getBus, getBusMeta } from './cv-bus.js'
import { canonicalMode } from './key-detect.js'

export const HARMONY_BUS = 'Harmony'
export const JAZZ_BUS = 'Jazz'
export const ROLE_OPTIONS = ['Auto', 'Lead', 'Follow', 'Free']
export const ROLE_INDEX = { auto: 0, lead: 1, follow: 2, free: 3 }

const ROLE_NAMES = ['auto', 'lead', 'follow', 'free']

export const MODE_STEPS = {
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  ionian: [0, 2, 4, 5, 7, 9, 11],
  locrian: [0, 1, 3, 5, 6, 8, 10],
  pentatonic: [0, 3, 5, 7, 10],
  'minor-pentatonic': [0, 3, 5, 7, 10],
  'major-pentatonic': [0, 2, 4, 7, 9],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  blues: [0, 3, 5, 6, 7, 10],
}

export const mod12 = (x) => {
  const n = Number(x)
  return Number.isFinite(n) ? ((Math.round(n) % 12) + 12) % 12 : 0
}

export function roleName(v, fallback = 'auto') {
  if (typeof v === 'string') {
    const s = v.trim().toLowerCase()
    if (ROLE_INDEX[s] != null) return s
    if (s === '0' || s === '1' || s === '2' || s === '3') return ROLE_NAMES[Number(s)]
    return fallback
  }
  const n = Math.round(Number(v))
  return Number.isFinite(n) ? (ROLE_NAMES[Math.max(0, Math.min(3, n))] || fallback) : fallback
}

export function stepsForMode(mode, fallback = MODE_STEPS.aeolian) {
  const id = canonicalMode(mode)
  return MODE_STEPS[id] || fallback
}

export function scaleIndexFor(mode, steps, scales) {
  const id = canonicalMode(mode)
  if (!Array.isArray(scales) || !scales.length) return -1
  const objectScales = typeof scales[0] === 'object' && !Array.isArray(scales[0])
  if (objectScales) {
    let i = scales.findIndex((s) => s && (canonicalMode(s.id) === id || canonicalMode(s.name) === id))
    if (i >= 0) return i
    if (Array.isArray(steps) && steps.length) {
      const sig = steps.join(',')
      i = scales.findIndex((s) => {
        const st = s?.steps || s?.iv || s?.intervals
        return Array.isArray(st) && st.join(',') === sig
      })
      if (i >= 0) return i
    }
    return -1
  }
  if (Array.isArray(steps) && steps.length) {
    const sig = steps.join(',')
    const i = scales.findIndex((s) => Array.isArray(s) && s.join(',') === sig)
    if (i >= 0) return i
  }
  return -1
}

export function publishHarmonyState(bus, statePattern, meta = {}) {
  if (!bus || !statePattern) return
  const b = String(bus)
  const tag = { kind: 'harmony', ...meta }
  publishBus(`${b}.state`, statePattern, tag)
  // Numeric/string projections for the MOD Bus tab and quick CV subscribers.
  publishBus(`${b}.root`, statePattern.fmap((s) => (s && s.key ? s.key.root : 0)), { ...tag, kind: 'harmony-field' })
  publishBus(`${b}.mode`, statePattern.fmap((s) => (s && s.key ? s.key.mode : '')), { ...tag, kind: 'harmony-field' })
  publishBus(`${b}.chordRoot`, statePattern.fmap((s) => (s && s.chord ? s.chord.root : (s && s.key ? s.key.root : 0))), { ...tag, kind: 'harmony-field' })
}

export function readHarmonyState(bus, time) {
  if (!bus) return null
  const st = readBus(`${String(bus)}.state`, time)
  return st && typeof st === 'object' ? st : null
}

export function readHarmonyLeader(bus, time) {
  const st = readHarmonyState(bus, time)
  if (!st) return null
  if (st.leader === false || st.role === 'free') return null
  if (!st.key || !Number.isFinite(Number(st.key.root))) return null
  return st
}

// Active leader for followers: generic Harmony first, then a leading Jazz Pad.
export function readActiveHarmony(time, bus = HARMONY_BUS) {
  const direct = readHarmonyLeader(bus, time)
  if (direct) return direct
  if (bus !== JAZZ_BUS) {
    const jazz = readHarmonyState(JAZZ_BUS, time)
    if (jazz && jazz.leader !== false && jazz.key && Number.isFinite(Number(jazz.key.root))) return jazz
  }
  return null
}

export function followState(time, role, bus = HARMONY_BUS) {
  const r = roleName(role)
  if (r === 'free' || r === 'lead') return null
  return readActiveHarmony(time, bus)
}

// Resolve a local root/scale pair from the active bus when the role follows.
export function followRootScale(time, role, bus, scales, fallback = {}, opts = {}) {
  const st = followState(time, role, bus)
  if (!st) return { root: fallback.root, scale: fallback.scale, state: null, followed: false, chord: null }
  const depth = opts.depth || 'key'
  const useChord = (depth === 'root' || depth === 'chord') && st.chord && Number.isFinite(Number(st.chord.root))
  const root = mod12(useChord ? st.chord.root : st.key.root)
  let scale = scaleIndexFor(st.key.mode, st.scale && st.scale.steps, scales)
  if (scale < 0) scale = fallback.scale
  return { root, scale, state: st, followed: true, chord: st.chord || null, depth }
}

export function initialNum(v, def) {
  if (v == null) return def
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string') {
    const s = v.trim().toLowerCase()
    if (ROLE_INDEX[s] != null) return ROLE_INDEX[s]
    const n = Number(v)
    return Number.isFinite(n) ? n : def
  }
  if (typeof v === 'object' && typeof v.queryArc === 'function') {
    try {
      const hs = v.queryArc(0, 1e-4)
      const x = Number(hs[hs.length - 1]?.value)
      if (Number.isFinite(x)) return x
    } catch {}
  }
  return def
}

// Publish a key/scale-only leader state (for non-chordal composer helpers).
export function publishKeyHarmony({ core, grid, acc, bus = HARMONY_BUS, owner, source, keyAt }) {
  if (!bus || !grid || !acc || typeof keyAt !== 'function') return null
  const { pure } = core
  const statePat = grid.fmap((info) => (P) => {
    const k = keyAt(P, info.bar)
    if (!k) return pure(null)
    return pure({
      bar: info.bar,
      key: k.key,
      scale: k.scale || null,
      chord: k.chord || null,
      source,
      owner,
      leader: true,
    })
  }).appLeft(acc).squeezeJoin()
  publishHarmonyState(bus, statePat, { owner, role: 'lead', source })
  return statePat
}

export function harmonyBusMeta(bus) {
  return getBusMeta(`${String(bus)}.state`)
}


// ── track harmony (`const HARMONY = {...}` at the bottom of a track) ────────
export function extractHarmonyLiteral(src) {
  if (!src) return null
  const m = /(?:^|\n)\s*(?:const|let|var)\s+HARMONY\s*=\s*/.exec(src)
  if (!m) return null
  const declStart = m.index + m[0].search(/\S/)
  let i = m.index + m[0].length
  while (i < src.length && /\s/.test(src[i])) i++
  if (src[i] !== '{') return null
  const start = i
  let depth = 0
  let quote = null
  for (; i < src.length; i++) {
    const c = src[i]
    if (quote) {
      if (c === '\\') { i++; continue }
      if (c === quote) quote = null
      continue
    }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue }
    if (c === '/' && src[i + 1] === '/') {
      const e = src.indexOf('\n', i)
      i = e < 0 ? src.length : e
      continue
    }
    if (c === '/' && src[i + 1] === '*') {
      const e = src.indexOf('*/', i + 2)
      i = e < 0 ? src.length : e + 1
      continue
    }
    if (c === '{') depth++
    else if (c === '}') {
      depth--
      if (depth === 0) {
        const end = i + 1
        const declEnd = src[end] === ';' ? end + 1 : end
        return { text: src.slice(start, end), start, end, declStart, declEnd }
      }
    }
  }
  return null
}

// Source text without the HARMONY declaration: the hash is taken over this so
// editing the generated block itself never makes the annotation look stale.
export function stripTrackHarmony(src) {
  const text = String(src || '').replace(/\r\n/g, '\n')
  const found = extractHarmonyLiteral(text)
  const out = found ? text.slice(0, found.declStart) + text.slice(found.declEnd) : text
  return out.replace(/\n[ \t]*\n(?:[ \t]*\n)+/g, '\n\n').trimEnd()
}

// The Strudel transpiler turns the LAST top-level statement into the pattern
// the repl returns and throws "unexpected ast format without body expression"
// when that statement has no expression (a declaration, e.g. `const HARMONY =
// {...}` at the bottom of a track). Drop the HARMONY block ONLY when nothing but
// whitespace / comments follows it: everything before keeps its exact offsets,
// so slider and widget positions in the editor stay valid.
export function stripTrailingHarmony(src) {
  const text = String(src || '')
  const found = extractHarmonyLiteral(text)
  if (!found) return text
  const tail = text
    .slice(found.declEnd)
    .replace(/\/\/[^\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .trim()
  if (tail !== '') return text
  return text.slice(0, found.declStart).replace(/\s+$/, '\n')
}

function stripJsComments(src) {
  let out = ''
  let quote = null
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quote) {
      out += c
      if (c === '\\') { out += src[++i] ?? ''; continue }
      if (c === quote) quote = null
      continue
    }
    if (c === "'" || c === '"' || c === '`') { quote = c; out += c; continue }
    if (c === '/' && src[i + 1] === '/') {
      while (i < src.length && src[i] !== '\n') i++
      out += '\n'
      continue
    }
    if (c === '/' && src[i + 1] === '*') {
      i += 2
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++
      i++
      out += ' '
      continue
    }
    out += c
  }
  return out
}

// Complex-instrument blocks inserted by the panel are overlays, not part of the
// track's written harmony: ignore them so adding Aether/Jazz/Riff never marks
// the track annotation stale.
const HELPER_NAMES = [
  'windchimes', 'idmDrummer', 'baliDrummer', 'khmerDrummer', 'koreanDrummer',
  'eweDrummer', 'thaiDrummer', 'dnbDrummer', 'jungleDrummer', 'dubstep', 'hakken', 'gabber', 'amon', 'akkordMachine',
  'morphTable', 'breaksDrummer', 'technoRiff', 'aetherPads', 'minimalist', 'birds', 'fm6Synth', 'drone', 'darkDrone', 'sakamoto', 'grids', 'benjolin',
  'rings', 'marbles', 'marblesCv', 'jazzPad', 'jazzBass', 'jazzSolo', 'jazzDrummer',
]
const HELPER_CALL_RE = new RegExp(`^[ \\t]*(?:\\$\\s*:\\s*)?(?:${HELPER_NAMES.join('|')})\\s*\\(`)

export function stripHelperCalls(src) {
  const lines = String(src || '').split('\n')
  let out = ''
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (/^\s*if\s*\(\s*typeof samples\s*===\s*['"]function['"]\s*\)\s*samples\s*\(/.test(line)) {
      i++
      continue
    }
    const m = HELPER_CALL_RE.exec(line)
    if (m) {
      const openCol = line.indexOf('(', m[0].length - 1)
      let depth = 0
      let quote = null
      let started = false
      let j = i
      for (; j < lines.length; j++) {
        const L = lines[j]
        let k = j === i ? openCol : 0
        for (; k < L.length; k++) {
          const c = L[k]
          if (quote) {
            if (c === '\\') { k++; continue }
            if (c === quote) quote = null
            continue
          }
          if (c === "'" || c === '"' || c === '`') { quote = c; continue }
          if (c === '/' && L[k + 1] === '/') break
          if (c === '(') { depth++; started = true }
          else if (c === ')') {
            depth--
            if (started && depth === 0) { j++; k = L.length; break }
          }
        }
        if (started && depth === 0) { j++; break }
      }
      i = j
      out += '\n'
      continue
    }
    out += line + '\n'
    i++
  }
  return out
}

// Small non-cryptographic FNV-1a hash (stable across browser and Node).
// Comments, whitespace and panel-inserted helper blocks are ignored so editing
// prose or adding a complex instrument never marks the annotation stale; any
// code/note change in the track itself does.
export function harmonySourceHash(src) {
  const text = stripJsComments(stripHelperCalls(stripTrackHarmony(src))).replace(/\s+/g, ' ').trim()
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

export function isTrackHarmonyStale(src, harmony) {
  if (!harmony || typeof harmony.hash !== 'string' || !harmony.hash) return false
  return harmonySourceHash(src) !== harmony.hash
}

// Pretty-print a HARMONY object as a normal JS literal appended to a track.
export function formatTrackHarmony(harmony) {
  const h = normalizeTrackHarmony(harmony)
  if (!h) return ''
  const seg = (s) => {
    const parts = [
      `bar: ${s.bar}`,
      `bars: ${s.bars}`,
      s.root == null ? 'root: null' : `root: ${s.root}`,
      s.quality ? `quality: '${s.quality}'` : 'quality: null',
      `pcs: [${s.pcs.join(', ')}]`,
      `scalePcs: [${s.scalePcs.join(', ')}]`,
    ]
    if (s.conf != null) parts.push(`conf: ${Number(s.conf.toFixed(2))}`)
    return `    { ${parts.join(', ')} },`
  }
  const lines = [
    'const HARMONY = {',
    '  // Track harmony for the Harmony Bus: key + per-bar chord segments.',
    `  version: ${h.version || 1},`,
  ]
  if (h.hash) lines.push(`  hash: '${h.hash}',`)
  lines.push(
    `  key: { root: ${h.key.root}, mode: '${h.key.mode}' },`,
    `  bars: ${h.bars},`,
    '  segments: [',
    ...h.segments.map(seg),
    '  ],',
    '};',
  )
  return lines.join('\n')
}

export function upsertTrackHarmony(src, harmony) {
  const text = String(src || '').replace(/\r\n/g, '\n')
  const found = extractHarmonyLiteral(text)
  const withHash = { ...harmony, hash: harmonySourceHash(text) }
  const formatted = formatTrackHarmony(withHash)
  if (found) {
    const before = text.slice(0, found.declStart).replace(/\s+$/, '\n')
    const after = text.slice(found.declEnd).replace(/^\n+/, '\n')
    return (before + formatted + '\n' + after).replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
  }
  const base = text.replace(/\s+$/, '')
  return base + '\n\n' + formatted + '\n'
}

export function parseTrackHarmony(src) {
  const found = extractHarmonyLiteral(src)
  if (!found) return null
  try {
    const obj = Function(`"use strict"; return (${found.text});`)()
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null
    return obj
  } catch {
    return null
  }
}

export function normalizeTrackHarmony(harmony) {
  if (!harmony || typeof harmony !== 'object') return null
  const key0 = harmony.key && typeof harmony.key === 'object' ? harmony.key : { root: 0, mode: 'aeolian' }
  const key = { root: mod12(key0.root), mode: canonicalMode(key0.mode || 'aeolian') }
  const segments = (Array.isArray(harmony.segments) ? harmony.segments : [])
    .map((s) => {
      if (!s || typeof s !== 'object') return null
      const bar = Math.max(0, Math.floor(Number(s.bar) || 0))
      const bars = Math.max(1, Math.floor(Number(s.bars) || 1))
      const hasChord = s.root != null && Number.isFinite(Number(s.root)) && s.chord !== false
      return {
        bar,
        bars,
        root: hasChord ? mod12(s.root) : null,
        quality: hasChord && s.quality ? String(s.quality) : null,
        pcs: hasChord && Array.isArray(s.pcs) ? s.pcs.map(mod12) : [],
        scalePcs: Array.isArray(s.scalePcs) ? s.scalePcs.map(mod12) : [],
        conf: Number.isFinite(Number(s.conf)) ? Number(s.conf) : null,
      }
    })
    .filter(Boolean)
    .sort((a, b) => a.bar - b.bar)
  const total = Math.max(
    Math.floor(Number(harmony.bars) || 0),
    ...segments.map((s) => s.bar + s.bars),
    0,
  )
  return { ...harmony, version: harmony.version || 1, key, segments, bars: total }
}

export function trackHarmonyAt(harmony, rawBar) {
  const h = normalizeTrackHarmony(harmony)
  if (!h || !h.segments.length) return null
  const total = h.bars || 0
  const bar = total > 0 ? ((Math.floor(rawBar) % total) + total) % total : Math.max(0, Math.floor(rawBar))
  let seg = h.segments.find((s) => bar >= s.bar && bar < s.bar + s.bars)
  if (!seg) seg = [...h.segments].reverse().find((s) => s.bar <= bar) || h.segments[0]
  const key = h.key
  const steps = stepsForMode(key.mode)
  const scale = { id: key.mode, root: key.root, steps }
  const scalePcs = seg.scalePcs && seg.scalePcs.length
    ? seg.scalePcs
    : steps.map((iv) => mod12(key.root + iv))
  const chord = seg.root != null
    ? {
        root: seg.root,
        quality: seg.quality,
        pcs: seg.pcs && seg.pcs.length ? seg.pcs : [seg.root],
        scalePcs,
        bass: seg.root,
        bar,
      }
    : null
  return { bar, key, scale, chord, source: 'track', owner: 'track', leader: true, conf: seg.conf }
}

export function publishTrackHarmony({ core, mini, src, bus = HARMONY_BUS }) {
  const harmony = parseTrackHarmony(src)
  if (!harmony) return null
  const norm = normalizeTrackHarmony(harmony)
  if (!norm || !norm.segments.length) return null
  const { pure } = core
  const m = typeof mini === 'function'
    ? mini
    : (typeof mini?.m === 'function' ? mini.m
      : (typeof mini?.mini === 'function' ? mini.mini
        : (typeof globalThis.m === 'function' ? globalThis.m : null)))
  if (!m) return null
  const grid = m('1').withHap((h) => {
    const b = h.whole.begin.valueOf()
    return h.withValue(() => ({ bar: Math.floor(b + 1e-9) }))
  })
  const statePat = grid.fmap((info) => pure(trackHarmonyAt(norm, info.bar))).squeezeJoin()
  publishHarmonyState(bus, statePat, { owner: 'track', role: 'lead', source: 'track' })
  return norm
}

// How deeply each composer follows a Harmony Bus leader. Add new helpers here
// (and pass followDepth(name) to followRootScale) to extend the contract.
export const FOLLOW_DEPTH = {
  aetherPads: 'chord',
  minimalist: 'chord',
  fm6Synth: 'key',
  drone: 'chord',
  darkDrone: 'chord',
  sakamoto: 'chord',
  jazzPad: 'chord',
  jazzBass: 'chord',
  jazzSolo: 'chord',
  jazzDrummer: 'feel',
  technoRiff: 'root',
  hakken: 'root',
  dubstep: 'root',
  windchimes: 'key',
  rings: 'key',
  marbles: 'key',
  benjolin: 'key',
  morphTable: 'key',
}
export const followDepth = (source) => FOLLOW_DEPTH[source] || 'key'
