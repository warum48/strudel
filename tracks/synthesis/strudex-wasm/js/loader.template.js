// Strudex DSP - main-thread loader (generated file: edit js/loader.template.js).
//
//   import { createModule, SCHEMA } from './strudex-dsp.js';
//   const clouds = await createModule(audioCtx, 'clouds');
//   someSource.connect(clouds.node); clouds.node.connect(audioCtx.destination);
//   clouds.set('position', 0.6);            // AudioParam, can also be automated / modulated
//   const braids = await createModule(audioCtx, 'braids');
//   braids.noteOn(60, 1, audioCtx.currentTime + 0.1);
//   lfo.connect(braids.param('cv_timbre'));  // audio-rate modulation
export const SCHEMA = /*__MANIFEST__*/ {};

const workletLoaded = new WeakMap();
const moduleCache = new Map();

async function ensureWorklet(ctx, baseUrl) {
  if (!workletLoaded.has(ctx)) workletLoaded.set(ctx, ctx.audioWorklet.addModule(baseUrl + 'strudex-dsp-worklet.js'));
  await workletLoaded.get(ctx);
}

async function loadWasm(name, baseUrl) {
  const url = baseUrl + name + '.wasm';
  if (!moduleCache.has(url)) {
    moduleCache.set(url, (async () => {
      const res = await fetch(url);
      if (!res.ok) throw new Error('strudex-dsp: cannot fetch ' + url);
      if (WebAssembly.compileStreaming && (res.headers.get('content-type') || '').includes('application/wasm')) {
        return WebAssembly.compileStreaming(res);
      }
      return WebAssembly.compile(await res.arrayBuffer());
    })());
  }
  return moduleCache.get(url);
}

export async function createModule(ctx, name, opts = {}) {
  const def = SCHEMA[name];
  if (!def) throw new Error('strudex-dsp: unknown module ' + name + ' (have: ' + Object.keys(SCHEMA).join(', ') + ')');
  const baseUrl = opts.baseUrl || new URL('.', import.meta.url).href;
  await ensureWorklet(ctx, baseUrl);
  const module = await loadWasm(name, baseUrl);
  const node = new AudioWorkletNode(ctx, 'strudex-' + name, {
    numberOfInputs: 1,
    numberOfOutputs: 1,
    outputChannelCount: [2],
    channelCount: 2,
    channelCountMode: 'explicit',
    channelInterpretation: 'speakers',
    processorOptions: { module },
  });
  const meter = { grains: 0, env: 0, lpg: 0 };
  node.port.onmessage = (e) => {
    if (e.data && e.data.type === 'meter') { Object.assign(meter, e.data); if (api.onmeter) api.onmeter(meter); }
  };
  const api = {
    name, schema: def, node, meter, onmeter: null,
    param: (p) => node.parameters.get(p),
    set(p, value, time) {
      const ap = node.parameters.get(p);
      if (!ap) throw new Error('strudex-dsp: ' + name + ' has no parameter ' + p);
      if (time == null) ap.value = value; else ap.setValueAtTime(value, time);
    },
    get: (p) => node.parameters.get(p).value,
    // apply a {param: value} preset
    load(preset) { for (const k of Object.keys(preset)) api.set(k, preset[k]); },
    defaults() { const o = {}; for (const p of def.params) if (p.type !== 'cv') o[p.name] = p.default; return o; },
    noteOn(note, vel = 1, time) { node.port.postMessage({ type: 'noteOn', note, vel, time }); },
    noteOff(time) { node.port.postMessage({ type: 'noteOff', time }); },
    trigger(time) { node.port.postMessage({ type: 'trigger', time }); },
    reset() { node.port.postMessage({ type: 'reset' }); },
    connect(dest, ...a) { return node.connect(dest, ...a); },
    disconnect(...a) { return node.disconnect(...a); },
    dispose() { node.port.postMessage({ type: 'dispose' }); node.disconnect(); },
  };
  return api;
}
