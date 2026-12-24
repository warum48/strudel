// hip-hop · NEW TRACK · FORM
// Built with the FORM panel: oscillators → patterns → sections.

setcpm(100 / 4)

// ── RIG: form model — edited by the FORM panel ───────────────────
const RIG = {
  bpm: 100,
  oscillators: [
    {
      id: 'osc1',
      name: 'Acid',
      preset: 'acid',
      defaultPattern: 'P1',
      lanes: [
        {
          id: 'l1',
          defaultPattern: 'P1',
        },
      ],
      link: '',
      polyphony: 'mono',
      voices: 1,
      params: {
        vol: 0.3,
        cut: 900,
        res: 6,
        decay: 0.18,
      },
    },
  ],
  patterns: {
    P1: {
      name: 'Acid 303 line',
    },
  },
  modules: [],
  automation: [],
  form: [
    {
      name: 'A',
      bars: 8,
      cells: {},
    },
    {
      name: 'B',
      bars: 8,
      cells: {},
    },
  ],
}

// ── patterns: shared note phrases — edited in the piano roll ────
const phrase = (bars) => m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')
const P1 = phrase([
  'c3 ~ c3 ~ eb3 ~ c3 ~ g3 ~ c3 ~ bb3 ~ c3 ~',
])

// ── sound: oscillator cards — generated from RIG ────────────────
const instruments = {
  rig: {
    name: 'Oscillators',
    osc1: {
      name: 'Acid',
      vol: slider(0.3, 0, 1, 0.01),
      cut: slider(900, 50, 8000, 10),
      res: slider(6, 0, 20, 0.5),
      decay: slider(0.18, 0.03, 1, 0.01),
      formant: slider(0, 0, 14, 1),
    },
  },
}
const { rig } = instruments

// ── live override hook (panel LIVE knobs win over everything) ────
const rigLive = (target, pat) => pat.fmap((v) => {
  const live = globalThis.__rigLive
  const o = live ? live[target] : undefined
  return o === undefined ? v : o
})

// ── lanes: one per oscillator lane (multi-lane voices) ─────────
$: note(P1)
  .s('sawtooth')
  .gain(rigLive('osc1.vol', rig.osc1.vol))
  .lpf(rigLive('osc1.cut', rig.osc1.cut))
  .lpq(rigLive('osc1.res', rig.osc1.res))
  .vowel(vowelOf(rigLive('osc1.formant', rig.osc1.formant)))
  .gain(0.9)
  .lpenv(2)
  .attack(0.003)
  .decay(rigLive('osc1.decay', rig.osc1.decay))
  .sustain(0.05)
  .release(0.04)
  .label('rig.osc1')
  ._pianoroll()
