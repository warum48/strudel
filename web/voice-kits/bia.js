// BIA lite Kabel voice kit (Basimilus Iteritas Alter-inspired). DSP source is
// inlined for `.worklet()`; the same source is used by the standalone
// instruments/strudel/bia/bia-lite.js track.

export const BIA_SRC = "(\n  pat[7] === 0\n    ? sine([sFreq, sFreq*(1.5 + pat[5]*0.2), sFreq*(2 + pat[5]*0.4), sFreq*(2.5 + pat[5]*0.6), sFreq*(3 + pat[5]*0.8), sFreq*(4 + pat[5])])\n        .mul([1, .7+pat[4]*.2, .5+pat[4]*.3, .35+pat[4]*.3, .25+pat[4]*.2, .18+pat[4]*.2])\n        .add(zaw([sFreq, sFreq*(1.5 + pat[5]*0.2), sFreq*(2 + pat[5]*0.4), sFreq*(2.5 + pat[5]*0.6), sFreq*(3 + pat[5]*0.8), sFreq*(4 + pat[5])]).mul(pat[2]))\n        .mix(1)\n    : pat[7] === 1\n    ? sGate.adsr(0, .05, 0, .05).mul(pat[8]).add(1).mul(sFreq).apply(f =>\n        sine([f, f.mul(1.5), f.mul(2), f.mul(2.5), f.mul(3), f.mul(4)])\n          .mul([1, .7, .5, .35, .25, .18])\n          .add(zaw([f, f.mul(1.5), f.mul(2), f.mul(2.5), f.mul(3), f.mul(4)]).mul(pat[2]))\n          .mix(1)\n      )\n    : sine([sFreq, sFreq*1.5, sFreq*2])\n        .add(sine([sFreq*2, sFreq*3, sFreq*4]).mul(1 + pat[2]*4 + pat[4]*2))\n        .mix(1)\n).apply(x => x\n  .mul(sGate.adsr(pat[0], pat[1], 0, pat[1]))\n  .add(noise().mul(pat[6]).mul(sGate.adsr(pat[0], .05, 0, .05)))\n  .mul(0.2)\n  .fold(pat[3]*8)\n  .mul(0.35)\n).out()"

export const bia = {
  id: 'bia',
  title: 'BIA lite',
  kind: 'kabel',
  src: BIA_SRC,
  params: [
    { key: 'attack', label: 'Attack', def: 0.003, min: 0.001, max: 0.2, step: 0.001 },
    { key: 'decay', label: 'Decay', def: 0.32, min: 0.01, max: 1.5, step: 0.01 },
    { key: 'morph', label: 'Morph', def: 0.55, min: 0, max: 1, step: 0.01 },
    { key: 'fold', label: 'Fold', def: 0.35, min: 0, max: 1, step: 0.01 },
    { key: 'harm', label: 'Harmonic', def: 0.55, min: 0, max: 1, step: 0.01 },
    { key: 'spread', label: 'Spread', def: 0.35, min: 0, max: 1, step: 0.01 },
    { key: 'noise', label: 'Noise', def: 0.08, min: 0, max: 1, step: 0.01 },
    { key: 'penv', label: 'Pitch env', def: 0.55, min: 0, max: 1, step: 0.01 },
    { key: 'mode', label: 'Mode', def: 0, min: 0, max: 2, step: 1 },
    { key: 'range', label: 'Range', def: 1, min: 0, max: 2, step: 1 },
    { key: 'cut', label: 'Cutoff', def: 2600, min: 50, max: 9000, step: 50 },
    { key: 'res', label: 'Resonance', def: 1.5, min: 0, max: 20, step: 0.1 },
    { key: 'room', label: 'Room', def: 0.12, min: 0, max: 1, step: 0.01 },
    { key: 'delay', label: 'Delay', def: 0.08, min: 0, max: 1, step: 0.01 },
  ],
  play(note, v, ctx) {
    const midi = note.midi + Math.round(v.range - 1) * 24
    const gain = v.vol * 0.9 * (note.acc ? 1.2 : 0.92)
    return ctx.pure({ note: midi })
      .worklet(
        BIA_SRC,
        v.attack, v.decay, v.morph, v.fold, v.harm, v.spread, v.noise,
        Math.round(v.mode), v.penv,
      )
      .lpf(v.cut)
      .lpq(v.res)
      .room(v.room)
      .delay(v.delay)
      .gain(gain)
  },
}
