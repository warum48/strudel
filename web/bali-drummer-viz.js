// Bali Drummer visualizer for the BALI DRUMMER complex instrument.
//
// Reads the live TONE controls, calls the same pure planGongan() the helper
// plays, and draws one gongan over the 32-step grid:
//   - GONG row: gong / kempur / kemong / kempli / kajar markers,
//   - KL / KW rows: kendang lanang and wadon strokes, height by velocity,
//     bright for the open strokes (P K U A), dim for the muted ones (t k a x),
//   - POL / SAN rows: gangsa kotekan parts (polos / sangsih),
//   - REY: reyong,
//   - POKOK strip: the eight core-melody tones of the gongan.
//
// All instances share one rAF loop; hidden groups are skipped.

import { planGongan } from '/web/bali-drummer.js'
import { clamp01, num } from '/web/pure.js'
import { canObserve, createVizLoop } from '/web/viz-loop.js'

const STEPS = 32
const STYLE_NAMES = ['Gilak', 'Bapang', 'Pengawak', 'Kebyar']
const COLORS = {
  bg: '#0d100b',
  grid: '#1c2318',
  beat: '#2f3c25',
  cell: '#0a0d08',
  text: '#8b9a7a',
  textDim: '#5c6850',
  playhead: '#e3f07a',
  gong: '#e8b84a',
  kendang: '#e0704a',
  gangsa: '#a9c72a',
  reyong: '#7fb0ff',
}

function drawBali(ctx, w, h, controls, now, playing) {
  const gongan = Math.floor(now + 1e-9)
  const frac = clamp01(now - gongan)
  const stepNow = Math.min(STEPS - 1, Math.floor(frac * STEPS))
  const plan = planGongan(controls, gongan)

  ctx.fillStyle = COLORS.bg
  ctx.fillRect(0, 0, w, h)

  const left = 28
  const top = 4
  const plotW = Math.max(60, w - left - 5)
  const colW = plotW / STEPS
  const rows = [
    { key: 'gong', label: 'GONG', h: 12, color: COLORS.gong },
    { key: 'klanang', label: 'KL', h: 13, color: COLORS.kendang },
    { key: 'kwadon', label: 'KW', h: 13, color: COLORS.kendang },
    { key: 'polos', label: 'POL', h: 11, color: COLORS.gangsa },
    { key: 'sangsih', label: 'SAN', h: 11, color: COLORS.gangsa },
    { key: 'reyong', label: 'REY', h: 9, color: COLORS.reyong },
  ]
  const gap = 3
  let y = top

  ctx.font = '7px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'right'

  for (const row of rows) {
    ctx.fillStyle = COLORS.textDim
    ctx.fillText(row.label, left - 4, y + row.h / 2)
    for (let s = 0; s < STEPS; s++) {
      const x = left + s * colW
      ctx.fillStyle = COLORS.cell
      ctx.fillRect(x + 0.5, y + 0.5, colW - 1, row.h - 1)
      const hits = plan.steps[s].hits.filter((hit) => {
        if (row.key === 'gong') return hit.family === 'gongs' || hit.family === 'ceng'
        if (row.key === 'reyong') return hit.id === 'reyong'
        if (row.key === 'polos' || row.key === 'sangsih') return hit.id === 'gangsa' && hit.part === row.key
        return hit.id === row.key
      })
      if (!hits.length) continue
      const vel = Math.max(...hits.map((hit) => hit.vel))
      // Show the late-only micro-drift inside the step cell.
      const off = row.key === 'gong' ? 0 : Math.min(0.45, Math.max(...hits.map((hit) => hit.offset || 0)))
      const xx = x + off * colW
      ctx.globalAlpha = 0.35 + 0.65 * clamp01(vel)
      ctx.fillStyle = row.color
      const bh = Math.max(2, (row.h - 2) * clamp01(vel))
      if (row.key === 'gong') {
        // gong is tall, kempur three quarters, kemong half, kempli/kajar dots.
        let level = 0.2
        for (const hit of hits) {
          if (hit.id === 'gong') level = 1
          else if (hit.id === 'kempur') level = Math.max(level, 0.75)
          else if (hit.id === 'kemong') level = Math.max(level, 0.5)
          else if (hit.id === 'ceng') level = Math.max(level, 0.3)
          else level = Math.max(level, 0.2)
        }
        ctx.fillRect(x + 0.5, y + row.h - 1 - (row.h - 2) * level, colW - 1, (row.h - 2) * level)
      } else {
        ctx.fillRect(xx + 0.5, y + 1 + (row.h - 2 - bh), colW - 1, bh)
      }
    }
    ctx.globalAlpha = 1
    ctx.strokeStyle = COLORS.grid
    ctx.beginPath()
    ctx.moveTo(left, y + row.h + 0.5)
    ctx.lineTo(left + plotW, y + row.h + 0.5)
    ctx.stroke()
    y += row.h + gap
  }

  // pokok strip: one cell per beat, numbered by scale degree.
  const py = y + 2
  const ph = Math.min(20, h - py - 4)
  ctx.fillStyle = COLORS.textDim
  ctx.fillText('POK', left - 4, py + ph / 2)
  ctx.textAlign = 'center'
  for (let b = 0; b < 8; b++) {
    const x = left + b * (plotW / 8)
    const cellW = plotW / 8
    ctx.fillStyle = COLORS.cell
    ctx.fillRect(x + 0.5, py + 0.5, cellW - 1, ph - 1)
    const deg = plan.pokok[b]
    ctx.globalAlpha = 0.3 + 0.14 * (4 - Math.min(4, deg))
    ctx.fillStyle = COLORS.gangsa
    ctx.fillRect(x + 1, py + 1, cellW - 2, ph - 2)
    ctx.globalAlpha = 1
    ctx.fillStyle = '#0b0e08'
    ctx.fillText(String(deg), x + cellW / 2, py + ph / 2 + 0.5)
  }
  ctx.textAlign = 'right'

  // beat lines and the gong turn.
  for (let s = 0; s <= STEPS; s += 4) {
    const x = left + s * colW
    ctx.strokeStyle = s === 0 || s === STEPS ? COLORS.gong : (s % 16 === 0 ? COLORS.beat : COLORS.grid)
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
  return { plan, stepNow }
}

const vizLoop = createVizLoop((visible) => {
  const first = visible[0]
  const now = num(first.now(), 0)
  for (const inst of visible) inst.update(now)
})
const { instances, ensureLoop } = vizLoop

export const pokeBaliDrummerViz = vizLoop.poke

export function createBaliDrummerViz(opts) {
  const el = document.createElement('div')
  el.className = 'bali-viz'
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
    const { plan, stepNow } = drawBali(ctx, width, height, controls, now, playing)

    const style = STYLE_NAMES[Math.max(0, Math.min(3, Math.round(num(controls.style, 0))))]
    const headText = `Bali Drummer · ${style} · dens ${num(controls.dens, 0).toFixed(2)} · seed ${Math.round(num(controls.seed, 0))}`
    if (headText !== lastHead) {
      head.textContent = headText
      lastHead = headText
    }
    const footText = `gongan ${plan.gongan} · step ${stepNow + 1}/${STEPS} · pokok ${plan.pokok.join(' ')}`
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
