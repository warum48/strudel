// SYNTHESIS · ELEMENTS ENGINE (inspired, stock-compatible)
// A Mutable Instruments Elements-inspired physical-modelling voice as one Kabel
// program: three exciters (strike / bow / blow) drive either a modal resonator
// — 8 band-pass modes, stretched by `geometry`, shaped by `position` (cosine
// pickup), `brightness` and `damping` — or a fed-back string (delay + low-pass
// in the loop). Plain `.worklet()` — works in stock strudel.cc.
//
// Not sample-accurate to the firmware: an inspired modal/string voice.
// A faithful Elements (faust-elements wasm) is panel-only.

setcpm(84 / 4) // one cycle = one 4/4 bar at 84 BPM

const ELEMENTS_SRC = [
  '(noise().qf(2, Math.min(12000, sFreq * (2 + pat[8] * 12)), 1.2).mul(sGate.adsr(0.001, Math.max(0.02, pat[11] * 0.35), 0, 0.05)).mul(pat[5])',
  '  .add(pink().qf(2, Math.min(8000, sFreq * (1 + pat[10] * 5)), 2).mul(sGate.adsr(0.06, 0.05, 0.9, Math.max(0.05, pat[11] * 0.5))).mul(pat[6] * 0.18))',
  '  .add(brown().qf(2, Math.min(6000, sFreq * (0.5 + pat[9] * 2)), 6).add(pink().qf(2, Math.min(9000, sFreq * (2 + pat[9] * 6)), 3)).mul(sGate.adsr(0.09, 0.05, 0.92, Math.max(0.05, pat[11] * 0.5))).mul(pat[7] * 0.10)))',
  '  .apply(ex => (pat[4] === 1',
  '    ? ex.add(x => x.delay(Math.max(0.0005, 1 / sFreq)).qf(0, 600 + pat[1] * 6000, 0.7).mul(0.55 + (1 - pat[2]) * 0.43)).mul(2.5)',
  '    : [1,2,3,4,5,6,7,8].map(k => ex.qf(2, Math.min(18000, sFreq * Math.pow(k, 1 + pat[0] * 1.3)), 1.5 + (1 - pat[2]) * 120 / k).mul(Math.cos(Math.PI * pat[3] * k) * Math.pow(k, -(1 + (1 - pat[1]) * 2)))).reduce((a, b) => a.add(b)).mul(4)))',
  '  .mul(pat[12] * 1.6)',
  '  .clamp(-1, 1)',
  '  .mul(cc(\'live:elements.voice\').mul(0).add(1))',
  '  .out()',
].join('\n')

const UI = {
  switches: { model: ['modal', 'string'] },
  voice: {
    target: 'elements.voice',
    switches: ['model'],
  },
}

const model = slider(0, 0, 1, 1)

const instruments = {
  elements: {
    name: 'Elements Engine',
    voice: {
      name: 'Elements',
      vol: slider(0.6, 0, 1, 0.01),
      root: slider(0, -24, 24, 1),
      geometry: slider(0.45, 0, 1, 0.01),
      brightness: slider(0.55, 0, 1, 0.01),
      damping: slider(0.45, 0, 1, 0.01),
      position: slider(0.25, 0, 1, 0.01),
      strike: slider(0.8, 0, 1, 0.01),
      bow: slider(0, 0, 1, 0.01),
      blow: slider(0, 0, 1, 0.01),
      strikeTone: slider(0.5, 0, 1, 0.01),
      blowTone: slider(0.4, 0, 1, 0.01),
      bowTone: slider(0.4, 0, 1, 0.01),
      decay: slider(0.9, 0.02, 3, 0.01),
      strength: slider(0.8, 0, 1, 0.01),
      cutLive: slider(18000, 50, 18000, 50),
      room: slider(0.45, 0, 1, 0.01),
      delay: slider(0.15, 0, 1, 0.01),
    },
  },
}
const { elements } = instruments
const v = elements.voice

// Input params: 0 geometry, 1 brightness, 2 damping, 3 position, 4 model,
// 5 strike, 6 bow, 7 blow, 8 strikeTone, 9 blowTone, 10 bowTone, 11 decay,
// 12 strength.
const elementsVoice = (p) =>
  p
    .worklet(
      ELEMENTS_SRC,
      v.geometry, v.brightness, v.damping, v.position, model,
      v.strike, v.bow, v.blow,
      v.strikeTone, v.blowTone, v.bowTone,
      v.decay, v.strength,
    )
    .room(v.room).delay(v.delay).gain(v.vol)

// Quarter notes (0.71 s at 84 BPM): long enough for the bow/blow attacks to open.
const LINE = m('d3@4 a3@4 f3@4 c4@4')

$: elementsVoice(note(LINE.add(v.root))).label('elements.voice')
