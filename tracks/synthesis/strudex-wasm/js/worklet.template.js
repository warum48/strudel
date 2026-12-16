// Strudex DSP - AudioWorklet glue (generated file: edit js/worklet.template.js).
// One processor per module: strudex-clouds, strudex-braids, strudex-buchla259.
// The compiled WebAssembly.Module arrives in processorOptions (the worklet scope has no fetch).
const MANIFEST = /*__MANIFEST__*/ {};
const WASM_BLOCK = 512;

class StrudexProcessor extends AudioWorkletProcessor {
  constructor(options, name) {
    super();
    const po = (options && options.processorOptions) || {};
    this.def = MANIFEST[name];
    this.instance = new WebAssembly.Instance(po.module, {});
    this.ex = this.instance.exports;
    if (this.ex._initialize) this.ex._initialize();
    this.ex.init(sampleRate);
    this.params = this.def.params;
    this.last = new Float32Array(this.params.length).fill(NaN);
    this.events = [];
    this.alive = true;
    this.viewBuf = null;
    this.blocks = 0;
    this.port.onmessage = (e) => this.onMessage(e.data);
  }

  views() {
    const buf = this.ex.memory.buffer;
    if (buf !== this.viewBuf) {
      const f = (p) => new Float32Array(buf, p, WASM_BLOCK);
      this.viewBuf = buf;
      this.v = {
        in: [f(this.ex.in_ptr(0)), f(this.ex.in_ptr(1))],
        out: [f(this.ex.out_ptr(0)), f(this.ex.out_ptr(1))],
        mod: [0, 1, 2, 3].map((k) => f(this.ex.mod_ptr(k))),
      };
    }
    return this.v;
  }

  onMessage(msg) {
    if (!msg) return;
    if (msg.type === 'noteOn' || msg.type === 'noteOff' || msg.type === 'trigger') {
      const frame = msg.time == null ? 0 : Math.round(msg.time * sampleRate);
      this.events.push({ frame, type: msg.type, note: msg.note, vel: msg.vel == null ? 1 : msg.vel });
      this.events.sort((a, b) => a.frame - b.frame);
    } else if (msg.type === 'reset') {
      this.ex.init(sampleRate);
      this.last.fill(NaN);
    } else if (msg.type === 'dispose') {
      this.alive = false;
    }
  }

  apply(ev) {
    if (ev.type === 'noteOn' && this.ex.note_on) this.ex.note_on(ev.note, ev.vel);
    else if (ev.type === 'noteOff' && this.ex.note_off) this.ex.note_off();
    else if (ev.type === 'trigger' && this.ex.trigger) this.ex.trigger();
  }

  process(inputs, outputs, parameters) {
    const out = outputs[0];
    if (!out || !out.length) return this.alive;
    const n = out[0].length;
    const v = this.views();
    const ex = this.ex;

    // control-rate parameters -> WASM (only when changed)
    for (let i = 0; i < this.params.length; i++) {
      const p = this.params[i];
      if (p.rate !== 'k') continue;
      const arr = parameters[p.name];
      const val = arr[0];
      if (val !== this.last[i]) { ex.set_param(p.id, val); this.last[i] = val; }
    }

    const inp = inputs[0] || [];
    const inL = inp[0], inR = inp[1] || inp[0];
    const base = currentFrame;
    let start = 0;
    while (start < n) {
      while (this.events.length && this.events[0].frame - base <= start) this.apply(this.events.shift());
      let end = n;
      if (this.events.length) {
        const off = this.events[0].frame - base;
        if (off > start && off < n) end = off;
      }
      const len = end - start;
      for (let j = 0; j < len; j++) {
        v.in[0][j] = inL ? inL[start + j] : 0;
        v.in[1][j] = inR ? inR[start + j] : 0;
      }
      for (let k = 0; k < this.params.length; k++) {
        const p = this.params[k];
        if (p.rate !== 'a') continue;
        const arr = parameters[p.name];
        const dst = v.mod[p.mod];
        if (arr.length > 1) for (let j = 0; j < len; j++) dst[j] = arr[start + j];
        else dst.fill(arr[0], 0, len);
      }
      ex.process(len);
      out[0].set(v.out[0].subarray(0, len), start);
      if (out[1]) out[1].set(v.out[1].subarray(0, len), start);
      start = end;
    }
    // light meter message about 20 times a second
    if ((++this.blocks & 31) === 0) {
      const m = {};
      if (ex.active_grains) m.grains = ex.active_grains();
      if (ex.get_env) m.env = ex.get_env();
      if (ex.get_lpg) m.lpg = ex.get_lpg();
      this.port.postMessage({ type: 'meter', ...m });
    }
    return this.alive;
  }
}

function descriptors(name) {
  return MANIFEST[name].params.map((p) => ({
    name: p.name,
    defaultValue: p.default,
    minValue: p.min,
    maxValue: p.max,
    automationRate: p.rate === 'a' ? 'a-rate' : 'k-rate',
  }));
}

for (const name of Object.keys(MANIFEST)) {
  const Cls = class extends StrudexProcessor {
    static get parameterDescriptors() { return descriptors(name); }
    constructor(options) { super(options, name); }
  };
  registerProcessor('strudex-' + name, Cls);
}
