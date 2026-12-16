// Strudex WASM voices as normal panel sounds: s('braids') and s('buchla259').
// AudioWorklet + wasm come from tracks/synthesis/strudex-wasm/dist; controls
// are registered from its manifest so tracks use ordinary sliders/patterns.
const LOADER_URL = '/tracks/synthesis/strudex-wasm/dist/strudex-dsp.js';
const VOICES = ['braids', 'buchla259'];

let coreRef = null;
let waRef = null;
let loaderRef = null;
let schema = null;
const voicePromises = new WeakMap(); // ctx -> { [name]: Promise<module api> }

async function getLoader() {
  if (!loaderRef) {
    loaderRef = await import(LOADER_URL);
    schema = loaderRef.SCHEMA;
  }
  return loaderRef;
}

async function getVoice(ctx, name) {
  let perCtx = voicePromises.get(ctx);
  if (!perCtx) { perCtx = {}; voicePromises.set(ctx, perCtx); }
  if (!perCtx[name]) perCtx[name] = getLoader().then((l) => l.createModule(ctx, name));
  return perCtx[name];
}

function midiOf(hap) {
  const note = hap?.note;
  if (typeof note === 'string') return coreRef.noteToMidi(note);
  if (Number.isFinite(Number(note))) return Number(note);
  return 48;
}

function paramValue(hap, p) {
  let v = hap?.[p.name];
  if (v == null) v = p.default;
  v = Number(v);
  if (!Number.isFinite(v)) v = Number(p.default) || 0;
  if (p.type === 'switch') v = Math.round(v);
  return Math.min(p.max, Math.max(p.min, v));
}

function makeTrigger(name) {
  const def = schema[name];
  const specs = def.params.filter((p) => p.type !== 'cv');
  return async (time, hap, onended) => {
    const ctx = waRef.getAudioContext();
    const t = Number.isFinite(Number(time)) ? Number(time) : ctx.currentTime;
    let api;
    try { api = await getVoice(ctx, name); } catch (e) {
      onended?.();
      throw e;
    }
    for (const p of specs) {
      try { api.set(p.name, paramValue(hap, p), t); } catch {}
    }
    // One mono voice like the module (and faithful Plaits): per-event gain tap,
    // previous tap disconnected when a new note steals the voice.
    const gain = ctx.createGain();
    gain.gain.value = 1;
    if (api.lastGain) { try { api.node.disconnect(api.lastGain); } catch {} }
    api.node.connect(gain);
    api.lastGain = gain;

    const gen = (api.gen = (api.gen || 0) + 1);
    const vel = Number.isFinite(Number(hap?.velocity)) ? Number(hap.velocity) : 1;
    api.noteOn(midiOf(hap), vel, t);

    const dur = Number.isFinite(Number(hap?.duration)) ? Math.max(0.005, Number(hap.duration)) : 0.25;
    const offAt = t + dur;
    const rel = Number.isFinite(Number(hap?.release)) ? Math.max(0.01, Number(hap.release)) : 0.4;
    let stopped = false;
    const stop = () => {
      if (stopped) return;
      stopped = true;
      clearTimeout(offTimer);
      clearTimeout(endTimer);
      if (api.lastGain === gain) {
        try { api.node.disconnect(gain); } catch {}
        api.lastGain = null;
      }
      try { gain.disconnect(); } catch {}
      onended?.();
    };
    const offTimer = setTimeout(() => {
      if (api.gen !== gen) return;
      try { api.noteOff(offAt); } catch {}
    }, Math.max(0, (offAt - ctx.currentTime) * 1000));
    const endTimer = setTimeout(stop, Math.max(0, (offAt - ctx.currentTime + rel) * 1000));

    return { node: gain, stop };
  };
}

export async function setupStrudexVoices({ core, wa }) {
  if (setupStrudexVoices.done) return;
  setupStrudexVoices.done = true;
  coreRef = core;
  waRef = wa;
  await getLoader();
  const { registerControl } = core;
  const { registerSound } = wa;
  const proto = core.Pattern?.prototype;
  for (const name of VOICES) {
    const def = schema[name];
    if (!def) continue;
    for (const p of def.params) {
      if (p.type === 'cv') continue;
      if (proto && typeof proto[p.name] === 'function') continue;
      try { registerControl(p.name); } catch {}
    }
    registerSound(name, makeTrigger(name), { type: 'synth', prebake: true });
  }
}
