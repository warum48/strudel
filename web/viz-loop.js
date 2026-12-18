// Shared animation loop for TONE visualizers.
//
// One rAF loop serves every registered instance, throttles to 30fps while
// playing and ~8fps when idle, skips hidden/collapsed groups, and nudges all
// instances after a flyout moves. Visualizers provide { visible(), playing(),
// now(), poke(), update(...) } on their instance objects.

export const canObserve = typeof IntersectionObserver === 'function'

export function createVizLoop(onTick) {
  const instances = new Set()
  let raf = 0
  let lastTick = 0

  function tick(t) {
    const visible = [...instances].filter((inst) => inst.visible())
    if (!instances.size || (!visible.length && canObserve)) {
      raf = 0
      return
    }
    raf = requestAnimationFrame(tick)
    if (!visible.length) return
    const live = visible.some((inst) => inst.playing())
    if (t - lastTick < (live ? 33 : 120)) return
    lastTick = t
    onTick(visible)
  }

  function ensureLoop() {
    if (!raf) raf = requestAnimationFrame(tick)
  }

  function poke() {
    for (const inst of instances) inst.poke()
    ensureLoop()
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('strudex:flyout-moved', poke)
  }

  return { instances, ensureLoop, poke }
}
