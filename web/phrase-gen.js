// Pure bar generators for the phrase editor (no DOM).
//
// Every generator returns a token array of `steps` entries: a note name or
// `~` rest. They are deterministic from (kind, steps, hits, seed), so the
// editor's A/B pair and the tests replay exactly the same bars.
//
// Covered by tools/phrase-gen.test.mjs.

import { midiLabel } from './phrase-parse.js'
import { hash5 } from './pure.js'

export const GEN_KINDS = ['euclid', 'walk', 'acid', 'chaos']
export const GEN_LABELS = { euclid: 'Euclidean', walk: 'Walk', acid: 'Acid', chaos: 'Chaos' }

const PENTA = [0, 3, 5, 7, 10]

const rnd = (seed, i, salt = 0) => hash5(seed, salt, i, 17, 3)

const noteAt = (deg, root, scale) => {
  const n = scale.length
  return root + 12 * Math.floor(deg / n) + scale[((deg % n) + n) % n]
}

// Euclidean distribution: k onsets spread as evenly as possible over n steps.
export function euclidMask(steps, hits, rotate = 0) {
  const n = Math.max(1, Math.round(steps))
  const k = Math.max(0, Math.min(n, Math.round(hits)))
  const r = Math.round(rotate)
  return Array.from({ length: n }, (_, i) => ((((i - r) * k) % n) + n) % n < k)
}

const maskToBar = (mask, opts, degreeAt) => {
  const root = Number(opts.root ?? 48)
  const scale = Array.isArray(opts.scale) && opts.scale.length ? opts.scale : PENTA
  return mask.map((on, i) => (on ? midiLabel(noteAt(degreeAt(i), root, scale)) : '~'))
}

export function euclidBar(opts = {}) {
  const steps = Math.max(1, Math.round(opts.steps ?? 16))
  const hits = Math.max(0, Math.round(opts.hits ?? 5))
  const rotate = Math.round(opts.rotate ?? 0)
  const root = Number(opts.root ?? 48)
  const scale = PENTA
  // Hits land on the scale in order, so the pattern has a melodic shape.
  let deg = 0
  return euclidMask(steps, hits, rotate).map((on) => {
    if (!on) return '~'
    const tok = midiLabel(noteAt(deg, root, scale))
    deg += 1
    return tok
  })
}

export function walkBar(opts = {}) {
  const steps = Math.max(1, Math.round(opts.steps ?? 16))
  const hits = Math.max(0, Math.round(opts.hits ?? 6))
  const seed = Number(opts.seed ?? 7)
  const mask = euclidMask(steps, hits, Math.floor(rnd(seed, 0) * steps))
  const degs = []
  let deg = 0
  for (let i = 0; i < steps; i++) {
    if (mask[i]) {
      const r = rnd(seed, i, 1)
      deg += r < 0.45 ? -1 : r < 0.8 ? 1 : 0
      deg = Math.max(-2, Math.min(6, deg))
    }
    degs.push(deg)
  }
  return maskToBar(mask, opts, (i) => degs[i])
}

export function acidBar(opts = {}) {
  const steps = Math.max(1, Math.round(opts.steps ?? 16))
  const hits = Math.max(0, Math.round(opts.hits ?? 6))
  const seed = Number(opts.seed ?? 7)
  const root = Number(opts.root ?? 36)
  const scale = [0, 3, 5, 6, 7, 10, 12]
  const mask = euclidMask(steps, hits, Math.floor(rnd(seed, 0) * steps))
  const off = [0, 0, 0, 2, 0, 3, 0, 4, 0, 0, 1, 0, 2, 0, 0, 0]
  return maskToBar(mask, { ...opts, root, scale }, (i) => off[Math.floor(rnd(seed, i, 2) * off.length)] % scale.length)
}

export function chaosBar(opts = {}) {
  const steps = Math.max(1, Math.round(opts.steps ?? 16))
  const hits = Math.max(0, Math.round(opts.hits ?? 6))
  const seed = Number(opts.seed ?? 7)
  const amt = Math.max(0, Math.min(1, Number(opts.chaos ?? 0.4)))
  const base = euclidMask(steps, hits, Math.floor(rnd(seed, 0) * steps))
  const mask = base.map((on, i) => {
    const r = rnd(seed, i, 3)
    if (on) return !(r < amt * 0.35)
    return r < amt * 0.3
  })
  let deg = 0
  return maskToBar(mask, opts, (i) => {
    if (mask[i]) deg += rnd(seed, i, 4) < 0.5 ? -1 : 1
    return Math.max(-2, Math.min(6, deg))
  })
}

export function generateBar(kind, opts = {}) {
  if (kind === 'walk') return walkBar(opts)
  if (kind === 'acid') return acidBar(opts)
  if (kind === 'chaos') return chaosBar(opts)
  return euclidBar(opts)
}
