// Akkord Machine sequencer in TONE: 8 patterns, edits are live and saved into the track code.
import { createStepGrid } from './step-grid.js'
import { AKKORD_PRESETS } from './akkord-presets.js'
import { generate, motion, AKKORD_PARAMS, AKKORD_ROWS } from './akkord-machine.js'

export function createAkkordViz({ getCode, replaceCode, controls, getNow, isPlaying, label = 'akkord.machine' }) {
  const el = document.createElement('div')
  el.style.width = '100%'
  const bar = document.createElement('div')
  const hint = document.createElement('div')
  hint.style.cssText = 'font:10px monospace;color:#e8a13a'
  const DEFAULTS = Object.fromEntries(AKKORD_PARAMS.map((p) => [p.key, p.def]))
  const values = () => ({ ...DEFAULTS, ...controls() })
  const field = (n, row = 'p') => new RegExp(`(akkordMachine\\(\\{[\\s\\S]*?\\b${row}${n}:\\s*')([^'\\n]*)'`)
  let cur = 1, chromatic = false, grid, typeGrid, before = null, seenCode = '', seenPreset = 0
  const len = () => Math.round(values().steps) || 32
  const store = () => ((globalThis.__akkord ||= {})[label] ||= {})
  const read = (row, n) => field(n, row).exec(getCode())?.[2] ?? (row === 'p' ? AKKORD_ROWS[n - 1] : '')
  const write = (row, n, text) => {
    store()[row + n] = text
    const m = field(n, row).exec(getCode())
    if (m) return replaceCode(m.index + m[1].length, m.index + m[1].length + m[2].length, text)
    const at = /akkordMachine\(\{/.exec(getCode())
    if (at) replaceCode(at.index + at[0].length, at.index + at[0].length, `\n  ${row}${n}: '${text}',`)
  }
  const get = () => read('p', cur)
  const set = (text) => write('p', cur, text)
  // rewrite the knob numbers in the code; also override live until evaluated
  const setKnobs = (next) => {
    const now = values(), over = {}
    for (const [k, to] of Object.entries(next)) {
      over[k] = { from: now[k], to }
      const m = new RegExp(`(akkordMachine\\(\\{[\\s\\S]*?\\b${k}:\\s*slider\\(\\s*)(-?[\\d.]+)`).exec(getCode())
      if (m) replaceCode(m.index + m[1].length, m.index + m[0].length, String(to))
    }
    store().preset = over
  }
  const apply = (preset) => {
    const now = values()
    before = { p: get(), t: read('t', cur), values: Object.fromEntries(Object.keys(preset.values).concat('preset', 'chain').map((k) => [k, now[k]])) }
    write('p', cur, preset.p)
    write('t', cur, preset.t)
    setKnobs({ ...preset.values, preset: cur, chain: 0 })
  }
  const capture = () => {
    const o = values()
    return Array.from({ length: len() }, (_, i) => { const g = generate(o, i); return g ? String(g.deg + 1) : '.' }).join('')
  }
  const lanes = () => chromatic
    ? [...'abcdefghijkl'].map((ch, i) => ({ ch, label: `+${i}` }))
    : [...'1234567'].map((ch) => ({ ch, label: ch }))
  let typesOpen = false
  const views_ = []
  const presets = document.createElement('div')
  presets.innerHTML = AKKORD_PRESETS.map((p, i) => `<button data-s="${i}">${p.name}</button>`).join('') + '<button data-s="undo">Undo preset</button>'
  presets.addEventListener('click', (ev) => {
    const k = ev.target.dataset.s
    if (k === undefined) return
    if (k !== 'undo') apply(AKKORD_PRESETS[+k])
    else if (before) { write('p', cur, before.p); write('t', cur, before.t); setKnobs(before.values); before = null }
    build()
  })
  function build() {
    grid = createStepGrid({ lanes: lanes(), steps: len(), get, set, buttons: [['Capture generator', capture]] })
    typeGrid = createStepGrid({ steps: len(), lanes: ['min', 'm7', 'm9', 'sus', 'maj7', 'm11', '5th', 'maj', 'one'].map((l, i) => ({ ch: String(i), label: l })),
      get: () => read('t', cur), set: (text) => write('t', cur, text) })
    bar.innerHTML = Array.from({ length: 8 }, (_, i) => `<button data-p="${i + 1}" style="${cur === i + 1 ? 'background:#e8a13a' : ''}">P${i + 1}</button>`).join('')
      + `<button data-p="mode">${chromatic ? 'Chromatic' : 'Degrees'}</button>`
    const types = document.createElement('details')
    types.innerHTML = '<summary style="font:11px monospace;cursor:pointer">Chord type per step (empty = auto)</summary>'
    types.open = typesOpen
    types.addEventListener('toggle', () => { typesOpen = types.open })
    types.append(typeGrid.el)
    el.replaceChildren(presets, bar, grid.el, types, hint, ...views_.filter(Boolean))
  }
  bar.addEventListener('click', (ev) => {
    const p = ev.target.dataset.p
    if (!p) return
    if (p === 'mode') chromatic = !chromatic
    else cur = +p
    build()
  })
  build()
  // two read-only views: what plays next, and how the tone moves
  const view = (title) => {
    const box = document.createElement('details')
    box.open = true
    box.innerHTML = `<summary style="font:11px monospace;cursor:pointer">${title}</summary><canvas width="512" height="70" style="width:100%;height:56px;background:#1b1d22"></canvas>`
    el.append(box)
    views_.push(box)
    return box
  }
  const next = view('Next 8 bars (height = chord degree)'), tone = view('Filter (line) and echo ladder, 32 bars')
  function views(o, step) {
    const a = next.open && next.querySelector('canvas').getContext('2d')
    const first = Math.floor(step / 128) * 128
    if (a) {
      a.clearRect(0, 0, 512, 70)
      for (let i = 0; i < 128; i++) {
        const s = first + i, n = o.chain >= 1 ? Math.floor(s / 32) % 8 : Math.round(o.preset) - 1
        const ch = read('p', n + 1)[s % len()]
        const deg = o.auto >= 1 ? generate(o, s)?.deg : ch === '.' || !ch ? undefined : parseInt(ch, 36) - (ch > '9' ? 10 : 1)
        a.fillStyle = '#444'
        if (i % 16 === 0) a.fillRect(i * 4, 0, 1, 70)
        a.fillStyle = s === step ? '#fff' : '#e8a13a'
        if (deg !== undefined) a.fillRect(i * 4, 62 - deg * 5, 3, 7)
      }
    }
    const b = tone.open && tone.querySelector('canvas').getContext('2d')
    if (b) {
      b.clearRect(0, 0, 512, 70)
      for (let x = 0; x < 512; x += 2) {
        const m = motion(o, x * 2)
        b.fillStyle = '#35506a'
        b.fillRect(x, 70 - m.ladder * 40, 2, m.ladder * 40)
        b.fillStyle = '#e8a13a'
        b.fillRect(x, 66 - (Math.log2(Math.max(m.cutoff, 30) / 30) / 10) * 62, 2, 2)
      }
      b.fillStyle = '#fff'
      b.fillRect((step % 1024) / 2, 0, 1, 70)
    }
  }
  let drawn = ''
  let seenLen = len()
  const timer = setInterval(() => {
    if (len() !== seenLen) { seenLen = len(); build() }
    const o = values(), code = getCode(), preset = Math.round(o.preset)
    if (preset !== seenPreset) { seenPreset = preset; cur = preset; build() }
    else if (code !== seenCode) { grid.draw(); typeGrid.draw() }
    seenCode = code
    const step = Math.floor(getNow() * 16)
    const playing = o.chain >= 1 ? (((Math.floor(step / len()) % 8) + 8) % 8) + 1 : preset
    grid.playhead(isPlaying() && playing === cur ? step % len() : -1)
    const now = isPlaying() ? step : 0, sig = now + JSON.stringify(o) + code.length
    if (sig !== drawn && next.querySelector('canvas').getContext) { drawn = sig; views(o, now) }
    hint.textContent = o.auto >= 1 ? 'Generator is ON: set Generator = 0 to hear this grid.' : ''
  }, 80)
  return { el, destroy: () => clearInterval(timer) }
}
