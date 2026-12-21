// Named CV buses for the STRUDEX panel.
//
// A helper "dispatches into the air": it publishes one or more patterns under a
// name, and any other helper (or the panel) subscribes by name instead of
// passing a pattern variable around.
//
//   const CV = marblesCv({ bus: 'A', ... })   // publishes A.x / A.y / A.t
//   $: rings({ cvBus: 'A', ... })              // subscribes
//
// The registry is rebuilt on every track evaluation, so a bus never leaks
// between tracks. Values are read by querying the published pattern at a time.

const buses = new Map()
const metas = new Map()

export function publishBus(name, pattern, meta) {
  if (!name || !pattern) return
  const key = String(name)
  buses.set(key, pattern)
  if (meta && typeof meta === 'object') metas.set(key, { ...meta })
  else if (!metas.has(key)) metas.delete(key)
}

export function getBus(name) {
  return buses.get(String(name)) || null
}

export function getBusMeta(name) {
  return metas.get(String(name)) || null
}

export function listBusMetas() {
  return [...metas.entries()].map(([name, meta]) => ({ name, ...meta }))
}

export function listBuses() {
  return [...buses.keys()].sort()
}

export function clearBuses() {
  buses.clear()
  metas.clear()
}

// Sample a bus at `time` (in cycles). Returns null when the bus is missing or
// has no event there.
export function readBus(name, time) {
  const pat = getBus(name)
  if (!pat || typeof pat.queryArc !== 'function') return null
  // A 1e-6 span hits a pathological slow path in Strudel's cycle splitter
  // (~1.6 ms per query); 1e-4 is still far below a 16th step and ~100x faster.
  const haps = pat.queryArc(time, time + 1e-4)
  return haps.length ? haps[haps.length - 1].value : null
}
