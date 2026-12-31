class GabmEngine extends AudioWorkletProcessor {
  constructor(o) {
    super()
    this.w = new WebAssembly.Instance(new WebAssembly.Module(o.processorOptions.wasm), {}).exports
    this.w._initialize?.()
    this.w.init(sampleRate)
    this.q = []
    this.port.onmessage = ({ data: d }) => {
      if (d.sample) {
        const n = Math.min(d.sample.length, this.w.smp_max())
        new Float32Array(this.w.memory.buffer, this.w.smp_ptr(d.slot), n).set(d.sample.subarray(0, n))
        this.w.smp_set(d.slot, n, d.rate)
      }
      if (d.ev) { this.q.push(d); this.q.sort((a, b) => a.time - b.time) }
      if (d.ack) this.port.postMessage(d.ack)
    }
  }
  fire({ ev, step, par }) {
    const w = this.w
    par.forEach((v, i) => w.set(i, v))
    if (ev.cut) w.glitch(ev.cut[0] * step * sampleRate, ev.cut[1] * step * sampleRate, ev.cut[2], ev.cut[3])
    else w.trig(ev.t, ev.kit || 0, ev.n ?? 33, ev.g, ev.d * step, ev.pan || 0, ev.x || 0)
  }
  process(_, [out]) {
    const now = currentFrame / sampleRate
    while (this.q.length && this.q[0].time < now + 128 / sampleRate) this.fire(this.q.shift())
    this.w.process(128)
    out[0].set(new Float32Array(this.w.memory.buffer, this.w.out_l(), 128))
    out[1]?.set(new Float32Array(this.w.memory.buffer, this.w.out_r(), 128))
    return true
  }
}
registerProcessor('gabm-engine', GabmEngine)
