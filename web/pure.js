// Pure math / hash helpers shared by panel helpers and visualizers.
// No DOM, no Strudel imports: safe in the browser and in Node checkers.

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export const clampInt = (x, a, b) => Math.round(clamp(x, a, b))
export const clamp01 = (x) => Math.max(0, Math.min(1, x))
export const num = (value, fallback = 0) => {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

// 32-bit mixer used by the riff hash.
export const mix32 = (x) => {
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  x ^= x >>> 16
  return x >>> 0
}

// Seeked 4-input hash (Techno Riff): 0..1 from (seed, tag, bar, slot).
export const hash4 = (a, b, c, d) => {
  let h = 0x9e3779b9
  h = mix32(h ^ Math.imul(a | 0, 0x85ebca6b))
  h = mix32(h ^ Math.imul(b | 0, 0xc2b2ae35))
  h = mix32(h ^ Math.imul(c | 0, 0x27d4eb2f))
  h = mix32(h ^ Math.imul(d | 0, 0x165667b1))
  return h / 4294967296
}

// 5-input hash shared by Windchimes and IDM Drummer (keep the constants: the
// generated grooves depend on the exact sequence).
export const hash5 = (a, b, c, d, e) => {
  let x = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263)
    ^ Math.imul(c | 0, 1274126177) ^ Math.imul(d | 0, 2246822519)
    ^ Math.imul(e | 0, 3266489917)
  x = Math.imul(x ^ (x >>> 15), 2246822519)
  x = Math.imul(x ^ (x >>> 13), 3266489917)
  x ^= x >>> 16
  return (x >>> 0) / 4294967296
}
