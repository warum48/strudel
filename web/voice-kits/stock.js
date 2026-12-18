// Stock native voice for riff generators: plain saw/square SuperDough synth.
// All timbre controls live here; generators only supply notes.

export const stock = {
  id: 'stock',
  title: 'Stock Synth',
  kind: 'native',
  params: [
    { key: 'wave', label: 'Wave', def: 0, min: 0, max: 1, step: 1 },
    { key: 'cut', label: 'Cutoff', def: 1200, min: 50, max: 8000, step: 10 },
    { key: 'res', label: 'Resonance', def: 8, min: 0, max: 20, step: 0.1 },
    { key: 'env', label: 'Filter env', def: 1.8, min: 0, max: 4, step: 0.01 },
    { key: 'fdec', label: 'Filter decay', def: 0.18, min: 0.02, max: 0.8, step: 0.01 },
    { key: 'dec', label: 'Amp decay', def: 0.22, min: 0.03, max: 0.8, step: 0.01 },
  ],
  play(note, v, ctx) {
    const acc = note.acc
    const wave = v.wave >= 0.5 ? 'square' : 'sawtooth'
    const gain = 0.62 * v.vol
      * (acc ? 1.35 : 1)
      * (0.88 + 0.16 * ctx.rnd(701))
    const dec = Math.max(0.03, v.dec * (acc ? 1.2 : 1))
    const rel = Math.min(0.06, dec * 0.25)
    return {
      s: wave,
      note: note.midi,
      gain,
      clip: Math.max(1, (dec + rel + 0.005) / ctx.stepS),
      cutoff: v.cut,
      resonance: v.res,
      lpenv: v.env * (acc ? 1.7 : 1),
      lpattack: 0.002,
      lpdecay: Math.max(0.02, v.fdec * (acc ? 1.25 : 1)),
      lpsustain: 0,
      lprelease: 0.02,
      attack: 0.002,
      decay: dec,
      sustain: 0,
      release: rel,
    }
  },
}
