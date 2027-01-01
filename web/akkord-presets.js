// Whole presets: sound knobs plus a 32-step pattern (p) and per-step chord types (t).
const base = { auto: 0, type: -1, steps: 32, eco: 0, dub_on: 1, tails: 2, bass_on: 1, clicks_on: 0, filter: 0, shaper: 0 }
const make = (name, p, t, v) => ({ name, p, t, values: { ...base, ...v } })
export const AKKORD_PRESETS = [
  make('Deep', '..1...........1.....4.......1...', '..2...........2.....2.......2...',
    { cutoff: 380, res: 0.3, env: 0.35, ladder: 0.6, echo: 0.55, feedback: 0.7, space: 0.45, tails: 3 }),
  make('Stab', '...1.......1.......1.......6....', '................................',
    { cutoff: 900, res: 0.45, env: 0.6, ladder: 0.3, release: 0.35, echo: 0.4, dub_on: 0 }),
  make('Warehouse', '..1...1...1...1...1...1...5...4.', '..1...1...1...1...1...1...3...3.',
    { cutoff: 1400, env: 0.5, drive: 0.55, shaper: 1, release: 0.25, echo: 0.3, space: 0.2 }),
  make('Rain', '1...............4...............', '2...............4...............',
    { cutoff: 520, env: 0.25, release: 2.5, ladder: 0.75, clicks_on: 1, space: 0.6, lfo: 0.6 }),
  make('Minimal', '......1.......................1.', '......6.......................6.',
    { cutoff: 700, echo: 0.65, feedback: 0.75, bass_on: 0, tails: 4 }),
  make('Skank', '..1...1...1...1...4...4...5...5.', '..0...0...0...0...0...0...3...3.',
    { cutoff: 1800, filter: 2, env: 0.4, release: 0.12, echo: 0.45, ladder: 0 }),
]
