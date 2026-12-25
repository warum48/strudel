// Amon Machine visualizer: story strip + events per voice, this bar and two ahead.
import { planBar, LANES } from './amon.js'
import { createVizLoop, canObserve } from './viz-loop.js'

const STORY = [['DUST', 8], ['ROOTS', 8], ['CRAWL', 16], ['SWARM', 8], ['GLASS', 16], ['BEAST', 16], ['SHATTER', 16], ['TAIL', 8]]
const NAMES = ['kick', 'dist', 'snare', 'breaks', 'machine', 'fx', 'bass', 'pad', 'e-piano', 'vibes']
const HUE = [8, 350, 42, 200, 90, 280, 160, 230, 55, 310]

const vizLoop = createVizLoop((visible) => {
  const now = Number(visible[0].now()) || 0
  for (const v of visible) v.update(now)
})

export function createAmonViz(opts) {
  const el = document.createElement('div')
  el.className = 'amon-viz'
  el.style.cssText = 'padding:6px;font:11px/1.5 ui-monospace,monospace;color:#cfd3da;'
  const head = document.createElement('div')
  const canvas = document.createElement('canvas')
  canvas.style.cssText = 'display:block;width:100%;border-radius:4px;background:#111317;'
  el.append(head, canvas)
  const ctx = canvas.getContext('2d')
  let dead = false, cacheKey = '', plans = []

  const update = (now) => {
    const P = opts.controls()
    const bar = opts.isPlaying() ? Math.floor(now) : 0
    const key = bar + JSON.stringify(P)
    if (key !== cacheKey) {
      plans = [0, 1, 2].map((k) => planBar(P, bar + k))
      cacheKey = key
    }
    const { scene, hold, loop, brk } = plans[0]
    const mode = hold ? 'HOLD' : loop ? 'LOOP' : 'AUTO'
    const next = hold || loop ? '' : ' -> ' + STORY[scene.next][0]
    head.textContent = `${mode} | ${scene.name} bar ${scene.pos + 1}/${scene.len}${next} | break ${brk} | seed ${Math.round(Number(P.seed) || 0)}`

    const W = Math.max(240, el.clientWidth - 12), ROW = 15, TOP = 24, H = TOP + LANES.length * ROW + 4
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      canvas.style.height = H + 'px'
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    ctx.font = '9px ui-monospace,monospace'
    ctx.textBaseline = 'middle'

    let x = 0
    const total = STORY.reduce((a, s) => a + s[1], 0)
    STORY.forEach(([name, len], k) => {
      const w = (len / total) * W, on = !hold && k === scene.k
      ctx.fillStyle = on ? '#4a5270' : '#1d2027'
      ctx.fillRect(x + 1, 2, w - 2, 16)
      if (on) {
        ctx.fillStyle = '#e8b04a'
        ctx.fillRect(x + 1, 16, (w - 2) * ((scene.pos + 1) / len), 2)
      }
      ctx.fillStyle = on ? '#fff' : '#7d828e'
      ctx.fillText(name.slice(0, Math.max(1, Math.floor(w / 6))), x + 3, 9)
      x += w
    })

    const left = 48, cw = (W - left) / 48
    LANES.forEach((lane, row) => {
      ctx.fillStyle = '#7d828e'
      ctx.fillText(NAMES[row], 3, TOP + row * ROW + ROW / 2)
    })
    plans.forEach((plan, b) => {
      ctx.fillStyle = '#3a3f4b'
      ctx.fillRect(left + b * 16 * cw, TOP, 1, H - TOP)
      plan.steps.forEach((evs, i) => {
        for (const { sub, lane, o } of evs) {
          const row = LANES.indexOf(lane), t = b * 16 + i + sub / 8
          const len = Math.min(48 - t, Math.max(0.3, (o.clip || 8) / 8))
          ctx.globalAlpha = Math.min(1, 0.3 + o.gain * 1.6) * (b ? 0.6 : 1)
          ctx.fillStyle = `hsl(${HUE[row]} 70% 60%)`
          ctx.fillRect(left + t * cw, TOP + row * ROW + 2, Math.max(1.5, len * cw - 1), ROW - 4)
        }
      })
    })
    ctx.globalAlpha = 1
    if (opts.isPlaying()) {
      ctx.fillStyle = '#fff'
      ctx.fillRect(left + (now - bar) * 16 * cw, TOP, 1.5, H - TOP)
    }
  }

  const instance = {
    now: () => opts.getNow(),
    playing: () => !!opts.isPlaying(),
    visible: () => !dead && !!el.getClientRects().length,
    update,
    poke: () => vizLoop.ensureLoop(),
  }
  const observer = canObserve ? new IntersectionObserver(() => vizLoop.ensureLoop()) : null
  observer?.observe(el)
  vizLoop.instances.add(instance)
  vizLoop.ensureLoop()
  return { el, destroy: () => { dead = true; observer?.disconnect(); vizLoop.instances.delete(instance) } }
}
