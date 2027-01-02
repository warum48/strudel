// Minimalist Machine visualizer: scrolling time x pitch ribbon for all 8 voices.
// Uses the same pure planStep() as the sound engine (web/minimalist.js),
// adapted from the Phase Loom "Phase Loom Presets_2.html" canvas.
import { planStep, ownHarmony, VOICES, MINIMALIST_PARAMS } from './minimalist.js'
import { createVizLoop, canObserve } from './viz-loop.js'

const COLORS = ['#4cc3df', '#fb8a52', '#a99af0', '#6fcf93', '#f07ab0', '#9ca3af', '#e5c454', '#dce6ec']
const DEFAULTS = Object.fromEntries(MINIMALIST_PARAMS.map((p) => [p.key, p.def]))

const vizLoop = createVizLoop((visible) => {
  const now = Number(visible[0].now()) || 0
  for (const v of visible) v.update(now)
})

export function createMinimalistViz(opts) {
  const el = document.createElement('div')
  el.className = 'mini-viz'
  el.style.cssText = 'padding:6px;'
  const canvas = document.createElement('canvas')
  canvas.style.cssText = 'display:block;width:100%;height:180px;border-radius:4px;background:#101113;border:1px solid #000;'
  el.append(canvas)
  const ctx = canvas.getContext('2d')
  let dead = false, key = '', played = []

  const update = (nowCycles) => {
    const P = { ...DEFAULTS, ...opts.controls() }
    const isPlaying = !!opts.isPlaying()
    const step = Math.floor(nowCycles * 16)
    const start = isPlaying ? step - 36 : 0
    const sig = `${isPlaying ? step : 0}|${JSON.stringify(P)}`
    if (sig === key) { draw(played, P, start, isPlaying, 36); return }
    key = sig
    const H = ownHarmony(P)
    const evs = []
    for (let n = Math.max(0, Math.floor(start) - 1); n < start + 48 + 1; n++) evs.push(...planStep(P, n, H))
    played = evs
    draw(evs, P, start, isPlaying, 36)
  }

  function draw(evs, P, start, isPlaying, playAhead) {
    const W = Math.max(240, el.clientWidth - 12), H = 180
    const dpr = window.devicePixelRatio || 1
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = '#30343a'
    for (let c = Math.max(0, Math.floor(start / 16)); c <= (start + 48) / 16; c++) {
      const x = (c * 16 - start) / 48 * W
      if (x >= 0 && x <= W) ctx.fillRect(x, 0, 1, H)
    }
    for (const e of evs) {
      const x = (e.t - start) / 48 * W
      if (x < -60 || x > W) continue
      const level = Number(P[`${VOICES[e.voice]}_vol`])
      const y = H - (e.midi - 30) / 66 * H
      ctx.fillStyle = COLORS[e.voice] || COLORS[0]
      ctx.globalAlpha = Math.min(1, 0.2 + e.vel) * (e.t <= start + playAhead || !isPlaying ? 1 : 0.3) * (level > 0.001 ? 1 : 0.08)
      ctx.fillRect(x, y, Math.max(3, Math.min(e.dur, 23) / 48 * W - 2), 4)
    }
    ctx.globalAlpha = 1
    if (isPlaying) { ctx.fillStyle = '#dce6ec'; ctx.fillRect(W * 0.75, 0, 1, H) }
  }

  const instance = {
    now: () => opts.getNow(),
    playing: () => !!opts.isPlaying(),
    visible: () => !dead && !!el.getClientRects().length,
    update,
    poke: () => { key = ''; vizLoop.ensureLoop() },
  }
  const observer = canObserve ? new IntersectionObserver(() => vizLoop.ensureLoop()) : null
  observer?.observe(el)
  vizLoop.instances.add(instance)
  vizLoop.ensureLoop()
  return { el, destroy: () => { dead = true; observer?.disconnect(); vizLoop.instances.delete(instance) } }
}
