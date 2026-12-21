// Strudex WASM voices as normal panel sounds: s('braids') and s('buchla259').
// AudioWorklet + wasm come from instruments/wasm/strudex-wasm/dist; controls
// are registered from its manifest so tracks use ordinary sliders/patterns.
//
// One WASM module instance per note, like the Kabel .worklet() instruments:
// the gate is sample-accurate in the worklet event queue and the note's node
// has its own release. Overlapping notes therefore never steal or cut a shared
// voice (the old shared-tap trigger clicked whenever notes overlapped).
const LOADER_URL = '/instruments/wasm/strudex-wasm/dist/strudex-dsp.js';
const VOICES = ['braids', 'buchla259', 'morph'];
const FADE = 0.006;

let coreRef = null;
let waRef = null;
let loaderRef = null;
let schema = null;

async function getLoader() {
  if (!loaderRef) {
    loaderRef = await import(LOADER_URL);
    schema = loaderRef.SCHEMA;
  }
  return loaderRef;
}

function midiOf(hap) {
  // numeric lanes carry the note in `.value` (the unnamed control), named
  // note patterns in `.note`, scale-degree patterns in `.n`/`.value`.
  for (const x of [hap?.note, hap?.n, hap?.value]) {
    if (x == null) continue;
    if (typeof x === 'string') {
      try { return coreRef.noteToMidi(x); } catch {}
      const num = Number(x);
      if (Number.isFinite(num)) return num;
      continue;
    }
    if (Number.isFinite(Number(x))) return Number(x);
  }
  return 48;
}

function rawParam(hap, p) {
  let v = hap?.['w_' + p.name];
  if (v == null) v = hap?.[p.name];
  if (v == null) v = p.default;
  return Number(v);
}

function paramValue(hap, p) {
  // Explicit `w_<param>` controls (instrument tracks) win over the bare name;
  // the bare fallback avoids colliding with core controls like `shape`/`coarse`.
  let v = rawParam(hap, p);
  if (!Number.isFinite(v)) v = Number(p.default) || 0;
  if (p.type === 'switch') v = Math.round(v);
  return Math.min(p.max, Math.max(p.min, v));
}

function isDrone(name, hap) {
  const def = schema[name];
  const pick = (n, fallback) => {
    const p = def.params.find((x) => x.name === n);
    return p ? rawParam(hap, p) : fallback;
  };
  if (name === 'braids') return !(Math.round(pick('vca_mode', 1)) >= 1);
  if (name === 'buchla259') return Math.round(pick('lpg_mode', 3)) === 0;
  return false;
}

function makeTrigger(name) {
  const def = schema[name];
  const specs = def.params.filter((p) => p.type !== 'cv');
  return async (time, hap, onended) => {
    const ctx = waRef.getAudioContext();
    const offline = typeof ctx?.startRendering === 'function';
    const t = Number.isFinite(Number(time)) ? Number(time) : ctx.currentTime;
    let api;
    try {
      const loader = await getLoader();
      api = await loader.createModule(ctx, name);
    } catch (e) {
      onended?.();
      throw e;
    }
    for (const p of specs) {
      try { api.set(p.name, paramValue(hap, p)); } catch {}
    }

    const gain = ctx.createGain();
    const drone = isDrone(name, hap);
    const at = Math.max(t, ctx.currentTime + 0.001);
    if (drone) {
      // Drone modes ignore the gate and start oscillating with the instance;
      // open the tap at the event time so nothing leaks during lookahead.
      gain.gain.value = 0;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(1, at + FADE);
    } else {
      gain.gain.value = 1;
    }
    api.node.connect(gain);

    const vel = Number.isFinite(Number(hap?.velocity)) ? Number(hap.velocity) : 1;
    api.noteOn(midiOf(hap), vel, t);

    const dur = Number.isFinite(Number(hap?.duration)) ? Math.max(0.005, Number(hap.duration)) : 0.25;
    const offAt = t + dur;
    const relRaw = hap?.release ?? hap?.w_release;
    const rel = Number.isFinite(Number(relRaw)) ? Math.max(0.01, Number(relRaw)) : 0.4;
    const endAt = offAt + rel;
    // Sample-accurate gate-off in the worklet's own event queue (no JS timer).
    api.noteOff(offAt);
    if (offline) {
      // OfflineAudioContext starts rendering before asynchronous port messages
      // reach the worklet thread; wait for the processor to acknowledge them.
      try { await api.flush(); } catch {}
    }

    // Fade the last few percent of the release tail before disconnecting.
    const hold = Math.max(ctx.currentTime, endAt);
    try {
      gain.gain.setValueAtTime(1, hold);
      gain.gain.linearRampToValueAtTime(0, hold + FADE);
    } catch {}

    let stopped = false;
    const finish = () => {
      if (stopped) return;
      stopped = true;
      try { api.node.disconnect(gain); } catch {}
      try { gain.disconnect(); } catch {}
      try { api.dispose(); } catch {}
      onended?.();
    };
    const stop = (when) => {
      const w = Number(when);
      if (Number.isFinite(w) && w > ctx.currentTime) setTimeout(finish, Math.max(0, (w - ctx.currentTime) * 1000));
      else finish();
    };
    // Live cleanup after the scheduled fade is silent (the worklet releases
    // sample-accurately); offline renders close their context and do not need
    // a wall-clock timer racing the fast render.
    if (!offline) {
      setTimeout(finish, Math.max(0, (endAt + FADE - ctx.currentTime) * 1000) + 60);
    }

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
      for (const ctrl of [p.name, 'w_' + p.name]) {
        if (proto && typeof proto[ctrl] === 'function') continue;
        try { registerControl(ctrl); } catch {}
      }
    }
    registerSound(name, makeTrigger(name), { type: 'synth', prebake: true });
  }
}
