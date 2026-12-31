// s('acid303w'): persistent monophonic WASM acid voice.
// One AudioWorklet node per (context, orbit), so slide and accent build-up
// carry across notes. Each event opens its own tap into the superdough chain
// (gain/room/delay/SFX keep working); the tap closes when the next note starts.
//
// Event controls: w_hit (accent), w_glide (slide into this note), w_tie (no note off,
// the next note slides out of it), w_gate (0..1 of the step) and w_<param>.
const LOADER_URL = '/instruments/wasm/strudex-wasm/dist/strudex-dsp.js'
const XFADE = 0.003
const TAIL = 3
const voices = new WeakMap() // AudioContext -> Map<orbit, voice>

export async function setupAcidVoice({ core, wa }) {
  if (setupAcidVoice.done) return
  setupAcidVoice.done = true
  const loader = await import(LOADER_URL)
  const specs = loader.SCHEMA.acid303.params

  const voiceFor = (ctx, orbit) => {
    let byOrbit = voices.get(ctx)
    if (!byOrbit) voices.set(ctx, (byOrbit = new Map()))
    let v = byOrbit.get(orbit)
    if (!v) {
      v = { api: loader.createModule(ctx, 'acid303'), tap: null, last: {} }
      v.api.catch(() => byOrbit.delete(orbit))
      byOrbit.set(orbit, v)
    }
    return v
  }

  const closeTap = (ctx, v, tap, at) => {
    if (!tap || tap.closed) return
    tap.closed = true
    clearTimeout(tap.timer)
    const t = Math.max(at, ctx.currentTime)
    tap.gain.gain.setValueAtTime(1, Math.max(ctx.currentTime, t - XFADE))
    tap.gain.gain.linearRampToValueAtTime(0, t + XFADE)
    if (typeof ctx.startRendering === 'function') return
    setTimeout(() => {
      try { tap.source.disconnect(tap.gain) } catch {}
      tap.done()
    }, (t + XFADE - ctx.currentTime) * 1000 + 50)
  }

  const trigger = async (time, hap, onended) => {
    const ctx = wa.getAudioContext()
    const v = voiceFor(ctx, hap?.orbit ?? 1)
    const api = await v.api
    const t = Math.max(Number(time) || 0, ctx.currentTime)

    for (const p of specs) {
      const raw = Number(hap?.['w_' + p.name] ?? p.default)
      const x = Math.min(p.max, Math.max(p.min, Number.isFinite(raw) ? raw : p.default))
      api.set(p.name, x, t)
    }

    const gain = ctx.createGain()
    gain.gain.value = 0
    gain.gain.setValueAtTime(0, ctx.currentTime)
    gain.gain.setValueAtTime(0, Math.max(ctx.currentTime, t - XFADE))
    gain.gain.linearRampToValueAtTime(1, t + XFADE)
    closeTap(ctx, v, v.tap, t)
    api.node.connect(gain)
    const tap = { gain, source: api.node, closed: false, done: () => onended?.() }
    v.tap = tap

    const note = typeof hap?.note === 'string' ? core.noteToMidi(hap.note) : Number(hap?.note ?? 36)
    const accent = Number(hap?.w_hit) > 0.5
    const slide = Number(hap?.w_glide) > 0.5
    api.noteOn(note, (accent ? 1 : 0.5) * (slide ? -1 : 1), t)
    const dur = Math.max(0.01, Number(hap?.duration) || 0.2)
    const gate = Number.isFinite(Number(hap?.w_gate)) ? Number(hap.w_gate) : 0.6
    if (!(Number(hap?.w_tie) > 0.5)) api.noteOff(t + dur * gate)
    if (typeof ctx.startRendering === 'function') await api.flush()
    else tap.timer = setTimeout(() => closeTap(ctx, v, tap, ctx.currentTime), (t + dur + TAIL - ctx.currentTime) * 1000)

    // superdough may call stop() at the event end: the next note closes the tap.
    return { node: gain, stop: () => {} }
  }

  wa.registerSound('acid303w', trigger, { type: 'synth', prebake: true })
}
