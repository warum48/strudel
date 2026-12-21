// Hakken Machine visualizer for the GABBER complex instrument.
//
// Calls the same pure planBar() the helper plays and draws one 16-step bar:
//   - KICK / DRUMS / SYNTH / FX rows, height by event gain, x by the
//     micro-offset the plan already uses,
//   - the scene name and the eight-bar phrase position at the bottom,
//   - a playhead.
//
// All instances share one rAF loop; hidden groups are skipped.

import { planBar, SCENES } from '/web/gabber.js'
import { clamp01, num } from '/web/pure.js'
import { canObserve, createVizLoop } from '/web/viz-loop.js'

const STEPS = 16
// Two palettes: `warm` is the original look, kept for later use; `cold` follows
// Aether Pads - pink at the top, purple in the middle, cyan at the bottom - and
// is the default. No switch yet: flip THEME when a selector is added.
const THEMES = {
  warm: {
    bg: '#0d100b',
    grid: '#1c2318',
    cell: '#0a0d08',
    textDim: '#5c6850',
    playhead: '#e3f07a',
    kick: '#e0704a',
    drums: '#e8b84a',
    synth: '#a9c72a',
    fx: '#7fb0ff',
    phrase: '#a9c72a',
    beatMark: '#e8b84a',
  },
  // Copied from Aether Pads: same flat background, row tints and the hue
  // ladder of VOICE_HUES, ordered top to bottom as pink, purple, blue, cyan.
  cold: {
    bg: '#0b0f12',
    grid: '#14202a',
    cell: '#10171c',
    textDim: '#506672',
    playhead: '#d6f1ff',
    kick: 'hsla(310, 55%, 58%, 0.95)',
    drums: 'hsla(280, 55%, 58%, 0.95)',
    synth: 'hsla(245, 55%, 58%, 0.95)',
    fx: 'hsla(198, 55%, 58%, 0.95)',
    phrase: 'hsla(230, 55%, 58%, 0.95)',
    beatMark: 'hsla(212, 55%, 58%, 0.95)',
  },
}
const THEME = 'cold'
const COLORS = THEMES[THEME]

const rowOf = (ev) => {
  if (ev.orbit === 3) return 'fx'
  if (ev.orbit === 2) return 'synth'
  if (ev.duckorbit || ['bass2', 'gabba', 'gabbalouder', 'hardkick'].includes(ev.s)) return 'kick'
  if (ev.note !== undefined && ev.note < 40 && (ev.s === 'sine' || ev.s === 'sawtooth')) return 'kick'
  return 'drums'
}

function drawGabber(ctx, w, h, controls, now, playing) {
  const bar = Math.floor(now + 1e-9)
  const frac = clamp01(now - bar)
  const stepNow = Math.min(STEPS - 1, Math.floor(frac * STEPS))
  const plan = planBar(controls, bar)

  ctx.fillStyle = COLORS.bg
  ctx.fillRect(0, 0, w, h)

  const left = 30
  const top = 5
  const plotW = Math.max(60, w - left - 6)
  const colW = plotW / STEPS
  const rows = [
    { key: 'kick', label: 'KICK', h: 24, color: COLORS.kick },
    { key: 'drums', label: 'DRM', h: 20, color: COLORS.drums },
    { key: 'synth', label: 'SYN', h: 24, color: COLORS.synth },
    { key: 'fx', label: 'FX', h: 18, color: COLORS.fx },
  ]
  const gap = 4
  let y = top

  ctx.font = '7px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'right'

  for (const row of rows) {
    ctx.fillStyle = COLORS.textDim
    ctx.fillText(row.label, left - 4, y + row.h / 2)
    // One continuous lane per row, like the Aether Pads pitch rows.
    ctx.fillStyle = COLORS.cell
    ctx.fillRect(left, y, plotW, row.h)
    for (let s = 0; s < STEPS; s++) {
      const x = left + s * colW
      const evs = plan.steps[s].filter((ev) => rowOf(ev) === row.key)
      if (!evs.length) continue
      const gain = Math.max(...evs.map((ev) => clamp01(Number(ev.gain) || 0)))
      const off = Math.min(0.45, Math.max(...evs.map((ev) => Number(ev.at) || 0)))
      const bh = Math.max(2, (row.h - 2) * gain)
      const bx = x + off * colW
      const bw = Math.max(1, colW - 1 - off * colW)
      const by = y + 1 + (row.h - 2 - bh)
      ctx.globalAlpha = 0.4 + 0.6 * gain
      ctx.fillStyle = row.color
      ctx.fillRect(bx, by, bw, bh)
      // attack swell, as in the pads
      ctx.globalAlpha = 1
      ctx.fillStyle = 'rgba(255,255,255,0.22)'
      ctx.fillRect(bx, by, Math.min(2, bw), bh)
    }
    ctx.strokeStyle = COLORS.grid
    ctx.beginPath()
    ctx.moveTo(left, y + row.h + 0.5)
    ctx.lineTo(left + plotW, y + row.h + 0.5)
    ctx.stroke()
    y += row.h + gap
  }

  // phrase strip: eight bars of the scene, the current one highlighted
  const py = y + 3
  const ph = Math.min(18, h - py - 4)
  ctx.fillStyle = COLORS.textDim
  ctx.fillText('PHR', left - 4, py + ph / 2)
  const scene = plan.scene
  for (let b = 0; b < 8; b++) {
    const x = left + b * (plotW / 8)
    const cellW = plotW / 8
    ctx.fillStyle = COLORS.cell
    ctx.fillRect(x + 0.5, py + 0.5, cellW - 1, ph - 1)
    if (b === (bar % 8)) {
      ctx.fillStyle = COLORS.phrase
      ctx.globalAlpha = 0.7
      ctx.fillRect(x + 1, py + 1, cellW - 2, ph - 2)
      ctx.globalAlpha = 1
    }
  }

  for (let s = 0; s <= STEPS; s += 4) {
    const x = left + s * colW
    ctx.strokeStyle = s === 0 || s === STEPS ? COLORS.beatMark : COLORS.grid
    ctx.beginPath()
    ctx.moveTo(Math.round(x) + 0.5, top)
    ctx.lineTo(Math.round(x) + 0.5, py + ph)
    ctx.stroke()
  }

  if (playing) {
    const x = left + frac * STEPS * colW
    ctx.strokeStyle = COLORS.playhead
    ctx.beginPath()
    ctx.moveTo(x, top)
    ctx.lineTo(x, py + ph)
    ctx.stroke()
    ctx.globalAlpha = 0.08
    ctx.fillStyle = COLORS.playhead
    ctx.fillRect(left + stepNow * colW, top, colW, py + ph - top)
    ctx.globalAlpha = 1
  }
  return { plan, stepNow, scene }
}

const vizLoop = createVizLoop((visible) => {
  const first = visible[0]
  const now = num(first.now(), 0)
  for (const inst of visible) inst.update(now)
})
const { instances, ensureLoop } = vizLoop

export const pokeGabberViz = vizLoop.poke

export function createGabberViz(opts) {
  const el = document.createElement('div')
  el.className = 'gabber-viz'
  const head = document.createElement('div')
  head.className = 'iv-head'
  const canvas = document.createElement('canvas')
  canvas.className = 'iv-canvas'
  const foot = document.createElement('div')
  foot.className = 'iv-foot'
  el.append(head, canvas, foot)

  const ctx = canvas.getContext('2d')
  const readControls = () => (typeof opts.controls === 'function' ? opts.controls() : (opts.controls || {}))

  let destroyed = false
  let onScreen = true
  let lastHead = ''
  let lastFoot = ''

  const observer = canObserve
    ? new IntersectionObserver((entries) => {
      onScreen = entries.some((entry) => entry.isIntersecting)
      if (onScreen) ensureLoop()
    })
    : null
  observer?.observe(el)

  const visible = () => {
    if (destroyed) return false
    if (!onScreen) return false
    if (!el.getClientRects().length) return false
    return true
  }

  const update = (now) => {
    if (destroyed) return
    const width = Math.max(160, Math.floor((el.clientWidth || 280) - 12))
    const height = 152
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = width + 'px'
      canvas.style.height = height + 'px'
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, width, height)

    const controls = readControls()
    const playing = !!opts.isPlaying?.()
    const { plan, stepNow, scene } = drawGabber(ctx, width, height, controls, now, playing)

    const sceneName = SCENES[scene] || String(scene)
    const headText = `Hakken Machine · ${sceneName} · energy ${num(controls.energy, 0).toFixed(2)} · seed ${Math.round(num(controls.seed, 0))}`
    if (headText !== lastHead) {
      head.textContent = headText
      lastHead = headText
    }
    const footText = `bar ${plan.scene >= 0 ? Math.floor(now + 1e-9) : 0} · step ${stepNow + 1}/${STEPS} · scene ${sceneName}`
    if (footText !== lastFoot) {
      foot.textContent = footText
      lastFoot = footText
    }
  }

  const instance = {
    el,
    now: () => opts.getNow?.(),
    playing: () => !!opts.isPlaying?.(),
    visible,
    update,
    poke() {
      onScreen = true
      ensureLoop()
    },
    destroy() {
      destroyed = true
      observer?.disconnect()
      instances.delete(instance)
    },
  }
  instances.add(instance)
  ensureLoop()

  return { el, destroy: () => instance.destroy() }
}
