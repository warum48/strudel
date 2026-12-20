// Khmer Drummer visualizer for the KHMER DRUMMER complex instrument.
//
// Calls the same pure planGongan() the helper plays and draws one pinpeat
// gongan over the 32-step grid:
//   - SAM row: sampho strokes (open T/U bright, closed t/u dim),
//   - SKOR row: the skor thom pair (lo/hi, open vs closed),
//   - CHH row: chhing closed/open,
//   - KONG row: kong vong circles,
//   - RON row: roneat ek / thung / dek,
//   - POKOK strip: the eight skeleton tones.
//
// All instances share one rAF loop; hidden groups are skipped.

import { planGongan } from '/web/khmer-drummer.js'
import { clamp01, num } from '/web/pure.js'
import { canObserve, createVizLoop } from '/web/viz-loop.js'

const STEPS = 32
const MODE_NAMES = ['Sathukar', 'Pinpeat', 'Boxing', 'Percussion']
const CHOAN_NAMES = ['Muoy', 'Pi', 'Bey']
const COLORS = {
  bg: '#0d100b',
  grid: '#1c2318',
  beat: '#2f3c25',
  cell: '#0a0d08',
  textDim: '#5c6850',
  playhead: '#e3f07a',
  sampho: '#e0704a',
  skor: '#e8b84a',
  chhing: '#d8d24a',
  kong: '#c98a3a',
  roneat: '#a9c72a',
}

function drawKhmer(ctx, w, h, controls, now, playing) {
  const gongan = Math.floor(now + 1e-9)
  const frac = clamp01(now - gongan)
  const stepNow = Math.min(STEPS - 1, Math.floor(frac * STEPS))
  const plan = planGongan(controls, gongan)

  ctx.fillStyle = COLORS.bg
  ctx.fillRect(0, 0, w, h)

  const left = 30
  const top = 4
  const plotW = Math.max(60, w - left - 5)
  const colW = plotW / STEPS
  const rows = [
    { key: 'sampho', label: 'SAM', h: 12, color: COLORS.sampho },
    { key: 'skor', label: 'SKOR', h: 12, color: COLORS.skor },
    { key: 'chhing', label: 'CHH', h: 9, color: COLORS.chhing },
    { key: 'kong', label: 'KONG', h: 9, color: COLORS.kong },
    { key: 'roneat', label: 'RON', h: 9, color: COLORS.roneat },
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
        if (row.key === 'sampho') return hit.id === 'sampho'
        if (row.key === 'skor') return hit.id === 'skor_lo' || hit.id === 'skor_hi'
        if (row.key === 'chhing') return hit.id === 'chhing' || hit.id === 'chap' || hit.id === 'krap'
        if (row.key === 'kong') return hit.id.startsWith('kong')
        return hit.id.startsWith('roneat')
      })
      if (!hits.length) continue
      const vel = Math.max(...hits.map((hit) => hit.vel))
      const off = Math.min(0.45, Math.max(...hits.map((hit) => hit.offset || 0)))
      ctx.globalAlpha = 0.35 + 0.65 * clamp01(vel)
      ctx.fillStyle = row.color
      const bh = Math.max(2, (row.h - 2) * clamp01(vel))
      if (row.key === 'skor') {
        // two drums: loose below the centre, tight above
        for (const hit of hits) {
          const top2 = hit.id === 'skor_hi'
          const hh = Math.max(1.5, bh * 0.5)
          ctx.fillRect(x + 0.5 + off * colW, y + (top2 ? 1 : row.h - 1 - hh), colW - 1, hh)
        }
      } else {
        ctx.fillRect(x + 0.5 + off * colW, y + 1 + (row.h - 2 - bh), colW - 1, bh)
      }
      ctx.globalAlpha = 1
    }
    ctx.strokeStyle = COLORS.grid
    ctx.beginPath()
    ctx.moveTo(left, y + row.h + 0.5)
    ctx.lineTo(left + plotW, y + row.h + 0.5)
    ctx.stroke()
    y += row.h + gap
  }

  // pokok strip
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
    ctx.globalAlpha = 0.3 + 0.1 * (6 - Math.min(6, deg))
    ctx.fillStyle = COLORS.roneat
    ctx.fillRect(x + 1, py + 1, cellW - 2, ph - 2)
    ctx.globalAlpha = 1
    ctx.fillStyle = '#0b0e08'
    ctx.fillText(String(deg), x + cellW / 2, py + ph / 2 + 0.5)
  }
  ctx.textAlign = 'right'

  for (let s = 0; s <= STEPS; s += 4) {
    const x = left + s * colW
    ctx.strokeStyle = s === 0 || s === STEPS ? COLORS.skor : (s % 16 === 0 ? COLORS.beat : COLORS.grid)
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

export const pokeKhmerDrummerViz = vizLoop.poke

export function createKhmerDrummerViz(opts) {
  const el = document.createElement('div')
  el.className = 'khmer-viz'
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
    const { plan, stepNow } = drawKhmer(ctx, width, height, controls, now, playing)

    const mode = MODE_NAMES[Math.max(0, Math.min(3, Math.round(num(controls.mode, 1))))]
    const choan = CHOAN_NAMES[Math.max(0, Math.min(2, Math.round(num(controls.choan, 0))))]
    const headText = `Khmer Drummer · ${mode} · ${choan} · dens ${num(controls.dens, 0).toFixed(2)} · seed ${Math.round(num(controls.seed, 0))}`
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
