// AudioWorklet host for glitch.wasm
class GlitchMasterProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const inst = new WebAssembly.Instance(options.processorOptions.module, { env: { abort() {} } });
    this.x = inst.exports;
    this.x.init(sampleRate);
    this.B = this.x.blockSize();
    const buf = this.x.memory.buffer;
    this.iL = new Float32Array(buf, this.x.inLPtr(), this.B);
    this.iR = new Float32Array(buf, this.x.inRPtr(), this.B);
    this.oL = new Float32Array(buf, this.x.outLPtr(), this.B);
    this.oR = new Float32Array(buf, this.x.outRPtr(), this.B);
    const init = options.processorOptions.params || {};
    for (const k in init) this.x.setParam(+k, init[k]);
    this.port.onmessage = (e) => { const d = e.data; if (d && d.p) this.x.setParam(d.p[0], d.p[1]); };
  }
  process(inputs, outputs) {
    const inp = inputs[0], out = outputs[0];
    const n = out[0].length; // 128
    const a = inp && inp[0], b = inp && (inp[1] || inp[0]);
    if (a) { this.iL.set(a); this.iR.set(b); } else { this.iL.fill(0, 0, n); this.iR.fill(0, 0, n); }
    this.x.process(n, sampleRate);
    out[0].set(this.oL.subarray(0, n));
    if (out[1]) out[1].set(this.oR.subarray(0, n));
    return true;
  }
}
registerProcessor('glitch-master', GlitchMasterProcessor);
