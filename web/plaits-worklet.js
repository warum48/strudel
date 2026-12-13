// AudioWorklet processor for the faithful Plaits wasm (MIT DSP).
// The wasm ABI: plaits_new(block, sampleRate), plaits_set_param(id, value),
// plaits_render(), plaits_out_ptr(), plaits_aux_ptr().
const BLOCK = 128;

const P = {
  NOTE: 1,
  MOD_TRIGGER: 22,
  MOD_LEVEL: 23,
};

class PlaitsProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ready = false;
    this.stopped = false;
    this.mix = 0;
    this.triggerAt = null;
    this.triggered = false;
    this.port.onmessage = (event) => this.onMessage(event.data);
  }

  onMessage(msg) {
    switch (msg.type) {
      case 'wasm': {
        const module = new WebAssembly.Module(msg.bytes);
        const instance = new WebAssembly.Instance(module, {});
        this.x = instance.exports;
        this.memory = this.x.memory;
        this.synth = this.x.plaits_new(BLOCK, sampleRate);
        this.outPtr = this.x.plaits_out_ptr(this.synth);
        this.auxPtr = this.x.plaits_aux_ptr(this.synth);
        this.views = null;
        this.refresh();
        this.ready = true;
        this.port.postMessage({ type: 'ready', sampleRate });
        break;
      }
      case 'param':
        if (this.ready) this.x.plaits_set_param(this.synth, msg.id, msg.value);
        break;
      case 'mix':
        this.mix = msg.value;
        break;
      case 'go':
        // Retrigger on a clean 0 -> 1 edge.
        if (this.ready) this.x.plaits_set_param(this.synth, P.MOD_TRIGGER, 0);
        this.triggerAt = msg.at ?? 0;
        this.triggered = false;
        break;
    }
  }

  refresh() {
    // A Float32Array over wasm memory detaches if the memory grows.
    if (!this.views || this.views.buffer !== this.memory.buffer) {
      this.views = {
        buffer: this.memory.buffer,
        out: new Float32Array(this.memory.buffer, this.outPtr, BLOCK),
        aux: new Float32Array(this.memory.buffer, this.auxPtr, BLOCK),
      };
    }
  }

  process(_inputs, outputs) {
    const channels = outputs[0];
    const frames = channels[0].length;
    if (!this.ready || this.stopped || frames !== BLOCK) {
      for (const channel of channels) channel.fill(0);
      return !this.stopped;
    }

    // Gate the note on the audio clock, not on main-thread timers.
    if (this.triggerAt !== null && !this.triggered && currentTime >= this.triggerAt) {
      this.x.plaits_set_param(this.synth, P.MOD_TRIGGER, 1);
      this.triggered = true;
    }

    this.x.plaits_render(this.synth);
    this.refresh();

    const out = this.views.out;
    const aux = this.views.aux;
    const mix = this.mix;
    for (let i = 0; i < frames; i++) {
      const sample = out[i] * (1 - mix) + aux[i] * mix;
      for (const channel of channels) channel[i] = sample;
    }
    return true;
  }
}

registerProcessor('plaits', PlaitsProcessor);
