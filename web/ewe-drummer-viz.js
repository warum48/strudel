// Ewe Drummer visualizer for the EWE DRUMMER complex instrument.
//
// Calls the same pure planGongan() the helper plays and draws one bell phrase:
//   - BEL / RAT / KAG / KID / SOG / ATS rows over the 32-step grid,
//   - the pulse ruler (12 pulses for Agbekor/Agbadza, 16 for Gahu/Kpanlogo),
//   - a playhead.
//
// All instances share one rAF loop; hidden groups are skipped.

import { planGongan } from '/web/ewe-drummer.js'
import { clamp01, num } from '/web/pure.js'
import { canObserve, createVizLoop } from '/web/viz-loop.js'

const STEPS = 32
const STYLE_NAMES = ['Agbekor', 'Agbadza', 'Gahu', 'Kpanlogo']
const COLORS = {
  bg: '#0d100b',
  grid: '#1c2318',
  cell: '#0a0d08',
  textDim: '#5c6850',
  playhead: '#e3f07a',
  bell: '#e8d24a',
  rattle: '#cfd8a8',
  kagan: '#e0704a',
  kidi: '#e8a44a',
  sogo: '#a9c72a',
  atsimevu: '#7fb0ff',
}

function drawEwe(ctx, w, h, controls, now, playing) {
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
    { key: 'gankogui', label: 'BEL', h: 12, color: COLORS.bell },
    { key: 'axatse', label: 'RAT', h: 10, color: COLORS.rattle },
    { key: 'kagan', label: 'KAG', h: 10, color: COLORS.kagan },
    { key: 'kidi', label: 'KID', h: 10, color: COLORS.kidi },
    { key: 'sogo', label: 'SOG', h: 11, color: COLORS.sogo },
    { key: 'atsimevu', label: 'ATS', h: 11, color: COLORS.atsimevu },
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
      const hits = plan.steps[s].hits.filter((hit) => hit.id === row.key)
      if (!hits.length) continue
      const vel = Math.max(...hits.map((hit) => hit.vel))
      const off = Math.min(0.45, Math.max(...hits.map((hit) => hit.offset || 0)))
      ctx.globalAlpha = 0.35 + 0.65 * clamp01(vel)
      ctx.fillStyle = row.color
      const bh = Math.max(2, (row.h - 2) * clamp01(vel))
      ctx.fillRect(x + 0.5 + off * colW, y + 1 + (row.h - 2 - bh), colW - 1, bh)
      ctx.globalAlpha = 1
    }
    ctx.strokeStyle = COLORS.grid
    ctx.beginPath()
    ctx.moveTo(left, y + row.h + 0.5)
    ctx.lineTo(left + plotW, y + row.h + 0.5)
    ctx.stroke()
    y += row.h + gap
  }

  // pulse ruler
  const ry = y + 4
  const rh = Math.min(20, h - ry - 4)
  ctx.fillStyle = COLORS.textDim
  ctx.fillText('PUL', left - 4, ry + rh / 2)
  for (let k = 0; k < plan.sub; k++) {
    const x = left + (k * 32 / plan.sub) * colW
    ctx.strokeStyle = k === 0 ? COLORS.bell : COLORS.grid
    ctx.beginPath()
    ctx.moveTo(Math.round(x) + 0.5, ry)
    ctx.lineTo(Math.round(x) + 0.5, ry + rh)
    ctx.stroke()
  }

  if (playing) {
    const x = left + frac * STEPS * colW
    ctx.strokeStyle = COLORS.playhead
    ctx.beginPath()
    ctx.moveTo(x, top)
    ctx.lineTo(x, ry + rh)
    ctx.stroke()
    ctx.globalAlpha = 0.08
    ctx.fillStyle = COLORS.playhead
    ctx.fillRect(left + stepNow * colW, top, colW, ry + rh - top)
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

export const pokeEweDrummerViz = vizLoop.poke

export function createEweDrummerViz(opts) {
  const el = document.createElement('div')
  el.className = 'ewe-viz'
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
    const { plan, stepNow } = drawEwe(ctx, width, height, controls, now, playing)

    const headText = `Ewe Drummer · ${STYLE_NAMES[Math.max(0, Math.min(3, Math.round(num(controls.style, 0))))]} · dens ${num(controls.dens, 0).toFixed(2)} · seed ${Math.round(num(controls.seed, 0))}`
    if (headText !== lastHead) {
      head.textContent = headText
      lastHead = headText
    }
    const footText = `bell ${plan.gongan} · step ${stepNow + 1}/${STEPS} · ${plan.sub} pulses`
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
