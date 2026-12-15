// Faithful Plaits integration for the panel.
//
// The panel runs a vendored Strudel bundle. `setupPlaits({ core, wa })` is
// called from web/panel.js with that exact instance, so the custom
// `s('plaits')` source and the `engine/harmonics/morph/lpg/aux` controls are
// visible to the editor. It drives the real Plaits DSP (MIT wasm in
// web/plaits.wasm) through an AudioWorklet.
//
// Panel-only: stock strudel.cc does not load this module, so the Kabel engine
// in tracks/synthesis/plaits/strudel/plaits-engine.js stays the stock-compatible voice.
//
// Track usage:
//   note('c3').s('plaits').engine(0).harmonics(.5).timbre(.5).morph(.5)
//     .decay(.5).lpg(.5).aux(0)

const PARAM = {
  ENGINE: 0,
  NOTE: 1,
  HARMONICS: 2,
  TIMBRE: 3,
  MORPH: 4,
  DECAY: 5,
  LPG_COLOUR: 6,
  MOD_TRIGGER: 22,
  MOD_LEVEL: 23,
  TRIGGER_PATCHED: 35,
  LEVEL_PATCHED: 36,
};

const clamp01 = (value, fallback = 0.5) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : fallback;
};
const clampInt = (value, lo, hi, fallback) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback;
};

let wasmPromise = null;
function loadWasm() {
  wasmPromise ??= fetch('/web/plaits.wasm')
    .then((res) => {
      if (!res.ok) throw new Error(`plaits.wasm: ${res.status}`);
      return res.arrayBuffer();
    })
    .catch((err) => {
      wasmPromise = null;
      throw err;
    });
  return wasmPromise;
}

let workletReady = false;
async function ensurePlaitsWorklet(wa, ctx) {
  if (workletReady) return;
  for (let i = 0; i < 4; i++) {
    try {
      new AudioWorkletNode(ctx, 'plaits').disconnect();
      workletReady = true;
      return;
    } catch {}
    try {
      await wa.loadWorklets();
    } catch {}
  }
  throw new Error('plaits worklet not loaded');
}

export async function setupPlaits({ core, wa }) {
  if (setupPlaits.done) return;
  setupPlaits.done = true;

  const { registerControl, noteToMidi } = core;
  const { registerWorklet, registerSound, getAudioContext } = wa;

  // `decay` already exists in this core; the rest are Plaits-specific.
  for (const name of ['engine', 'harmonics', 'timbre', 'morph', 'lpg', 'aux']) {
    registerControl(name);
  }
  registerWorklet('/web/plaits-worklet.js');
  // The worklet is loaded on the live context at the first note (see
  // ensurePlaitsWorklet): the editor may replace the context after this setup.

  const midiOf = (hap) => {
    if (typeof hap.note === 'string') return noteToMidi(hap.note);
    if (Number.isFinite(Number(hap.note))) return Number(hap.note);
    return 48;
  };

  let voice = null;
  let voiceCtx = null;

  const getVoice = async (ctx, bytes) => {
    if (voice && voiceCtx === ctx) return voice;
    await ensurePlaitsWorklet(wa, ctx);
    const node = new AudioWorkletNode(ctx, 'plaits', {
      numberOfInputs: 0,
      numberOfOutputs: 1,
      outputChannelCount: [2],
    });
    node.port.postMessage({ type: 'wasm', bytes });
    const send = (id, value) => node.port.postMessage({ type: 'param', id, value });
    send(PARAM.MOD_LEVEL, 1);
    send(PARAM.TRIGGER_PATCHED, 1);
    send(PARAM.LEVEL_PATCHED, 1);
    send(PARAM.MOD_TRIGGER, 0);
    node.lastGain = null;
    voice = node;
    voiceCtx = ctx;
    return node;
  };

  registerSound(
    'plaits',
    async (time, hap, onended) => {
      const ctx = getAudioContext();
      const bytes = await loadWasm();
      const v = await getVoice(ctx, bytes);

      // One Plaits voice (monophonic, like the module); each event gets its
      // own gain tap so superdough can apply gain/effects per note.
      const gain = ctx.createGain();
      gain.gain.value = 1;
      if (v.lastGain) {
        try {
          v.disconnect(v.lastGain);
        } catch {}
      }
      v.connect(gain);
      v.lastGain = gain;

      const send = (id, value) => v.port.postMessage({ type: 'param', id, value });
      send(PARAM.NOTE, midiOf(hap));
      send(PARAM.ENGINE, clampInt(hap.engine, 0, 23, 0));
      send(PARAM.HARMONICS, clamp01(hap.harmonics));
      send(PARAM.TIMBRE, clamp01(hap.timbre));
      send(PARAM.MORPH, clamp01(hap.morph));
      send(PARAM.DECAY, clamp01(hap.decay));
      send(PARAM.LPG_COLOUR, clamp01(hap.lpg));
      send(PARAM.MOD_LEVEL, 1);
      v.port.postMessage({ type: 'mix', value: clamp01(hap.aux, 0) });
      v.port.postMessage({ type: 'go', at: time });

      const duration = Number.isFinite(Number(hap.duration)) ? Number(hap.duration) : 0.25;
      const tail = 0.1 + 2.5 * (1 - clamp01(hap.decay));
      let stopped = false;
      const stop = () => {
        if (stopped) return;
        stopped = true;
        clearTimeout(timer);
        if (v.lastGain === gain) {
          try {
            v.disconnect(gain);
          } catch {}
          v.lastGain = null;
        }
        try {
          gain.disconnect();
        } catch {}
        onended?.();
      };
      const timer = setTimeout(
        stop,
        Math.max(80, (time + duration + tail - ctx.currentTime) * 1000),
      );
      return { node: gain, stop: () => stop() };
    },
    { type: 'synth', prebake: true },
  );
}
