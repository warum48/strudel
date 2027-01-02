// live session · NEW LIVE SESSION
// One-bar form, no instruments — add instruments from the TONE panel.

setcpm(100 / 4)

// ── RIG: form model — edited by the FORM panel ───────────────────
const RIG = {
  bpm: 100,
  oscillators: [],
  patterns: {},
  modules: [],
  automation: [],
  form: [
    {
      name: 'A',
      bars: 1,
      cells: {},
    },
  ],
}

// ── patterns: shared note phrases — edited in the piano roll ────
const phrase = (bars) => m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')
const _EMPTY = phrase(['~'])

// ── sound: oscillator cards — generated from RIG ────────────────
const instruments = {
  rig: {
    name: 'Oscillators',
  },
}
const { rig } = instruments

// ── lanes: one per oscillator lane (multi-lane voices) ─────────
$: silence
