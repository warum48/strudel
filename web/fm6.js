// Built-in FM6 complex instrument: a full 154-parameter six-operator FM synth
// (web/fm6.wasm) with swappable note brains (Arp / Riff / Jazz Pad / Jazz Solo
// / Listen / Off), grouped TONE controls and a preset library.
//
// Track usage keeps every control flat:
//   $: fm6Synth({
//     label: 'fm6.main',
//     vol: slider(0.75, 0, 1.5, 0.01),
//     brain: slider(1, 0, 5, 1), // Off / Arp / Riff / Jazz Pad / Jazz Solo / Listen
//     ...
//   })

import {
  ENGINE_KEYS,
  MACRO_DEFAULTS,
  buildEnginePatch,
  enginePatchKey,
  patchReleaseSeconds,
} from './fm6-patch.js';
import { FM6_DEFAULTS, FM6_PARAMS } from './fm6-params.js';
import {
  ARP_SCALES,
  BRAIN_IDS,
  LISTEN_OWNER_IDS,
  planBrain,
} from './fm6-brains.js';
import {
  BRAIN_BUS,
  publishBrainState,
  readBrainState,
} from './brain-bus.js';
import {
  HARMONY_BUS,
  mod12,
  publishKeyHarmony,
  readActiveHarmony,
  scaleIndexFor,
  initialNum,
} from './harmony-bus.js';
import { SCALES as RIFF_SCALES } from './techno-riff.js';
import { JAZZ_FORMS, chordAt, qualityOf } from './jazz-core.js';
import { publishBus } from './cv-bus.js';

export const FM6_SOUND = 'fm6wasm';
export const MAX_VOICES = 24;
// Offline renders schedule the whole range in advance, so voice stealing would
// erase notes that are already in the graph; give them a wider pool instead.
export const OFFLINE_MAX_VOICES = 64;
export const BRAIN_BUS_OWNER = 'fm6';

const FADE = 0.006;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const clampInt = (v, lo, hi) => clamp(Math.round(Number(v) || 0), lo, hi);
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

function workletSource(processorName) {
  return `registerProcessor(${JSON.stringify(processorName)}, class extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const x = this.x = new WebAssembly.Instance(o.processorOptions.module, {}).exports;
    x.__wasm_call_ctors?.();
    x.init(sampleRate);
    this.views = [0, 1].map((c) => new Float32Array(x.memory.buffer, x.out_ptr(c), 128));
    this.q = [];
    this.port.onmessage = (e) => {
      const d = e.data;
      if (d?.[0] === '_ping') {
        this.port.postMessage({ type: 'ack', id: d[1] });
        return;
      }
      this.q.push(d);
    };
    this.port.postMessage({ type: 'ready' });
  }
  process(_, outputs) {
    const x = this.x, q = this.q, out = outputs[0];
    let keep = 0;
    for (let i = 0; i < q.length; i++) {
      const m = q[i];
      if (m[1] > currentTime) q[keep++] = m;
      else if (m.length === 2) x[m[0]]();
      else if (m.length === 3) x[m[0]](m[2]);
      else x[m[0]](m[2], m[3]);
    }
    q.length = keep;
    x.process(out[0].length);
    for (let c = 0; c < out.length; c++) out[c].set(this.views[c]);
    return true;
  }
});`;
}

let wasmPromise = null;
function loadWasm() {
  wasmPromise ??= fetch('/web/fm6.wasm')
    .then((res) => {
      if (!res.ok) throw new Error(`fm6.wasm: ${res.status}`);
      return res.arrayBuffer();
    })
    .then((buf) => WebAssembly.compile(buf))
    .catch((err) => {
      wasmPromise = null;
      throw err;
    });
  return wasmPromise;
}

// One pooled worklet node per sounding note (click-free overlapping tails,
// bounded WASM instances). Each node loads fm6.wasm in its worklet constructor.
export function registerFm6Sound(wa, soundName = FM6_SOUND, opts = {}) {
  if (!wa || typeof wa.registerSound !== 'function' || typeof wa.getAudioContext !== 'function') return false;
  const processorName = `fm6synth_${Math.random().toString(36).slice(2, 10)}`;
  const maxVoices = clampInt(opts.maxVoices, 1, 64) || MAX_VOICES;
  const pools = new WeakMap(); // AudioContext -> { entries, creating, ready, url }
  let workletUrl = '';

  const getWorkletUrl = () => {
    if (!workletUrl) {
      workletUrl = URL.createObjectURL(new Blob([workletSource(processorName)], { type: 'application/javascript' }));
    }
    return workletUrl;
  };
  const poolFor = (ctx) => {
    let pool = pools.get(ctx);
    if (!pool) {
      pool = { entries: [], creating: 0, ready: null, url: '' };
      pools.set(ctx, pool);
    }
    return pool;
  };
  const createNode = async (ctx, pool) => {
    if (!pool.ready) {
      pool.ready = (async () => {
        const url = getWorkletUrl();
        pool.url = url;
        await ctx.audioWorklet.addModule(url);
        return loadWasm();
      })();
      pool.ready.catch(() => {
        pool.ready = null;
      });
    }
    const module = await pool.ready;
    const node = new AudioWorkletNode(ctx, processorName, {
      numberOfInputs: 0,
      outputChannelCount: [2],
      processorOptions: { module },
    });
    node.__fmPatch = '';
    node.__fmAcks = new Map();
    node.__fmAckId = 0;
    // Wait for the processor constructor before posting notes: an
    // OfflineAudioContext starts rendering before late port messages arrive.
    await new Promise((resolve, reject) => {
      let done = false;
      node.port.onmessage = (e) => {
        const d = e.data;
        if (d?.type === 'ready') {
          if (!done) { done = true; resolve(); }
          return;
        }
        if (d?.type === 'ack') {
          const ack = node.__fmAcks.get(d.id);
          if (ack) { node.__fmAcks.delete(d.id); ack(); }
        }
      };
      node.onprocessorerror = () => {
        if (!done) { done = true; reject(new Error('fm6: processor error')); }
      };
    });
    return node;
  };
  // `at` is the audio-time of the new note. Offline renders have no cleanup
  // timers, so an entry whose tail finished before `at` can be reused safely.
  // Offline must NOT detach anything: the whole range is scheduled before
  // rendering, so a disconnect would retroactively reroute/erase notes that
  // have not been rendered yet. A reused worklet keeps every gain it played
  // into connected; each gain's own envelope is open only during its note.
  const acquire = async (ctx, at) => {
    const pool = poolFor(ctx);
    const offline = typeof ctx?.startRendering === 'function';
    const limit = offline ? Math.max(maxVoices, OFFLINE_MAX_VOICES) : maxVoices;
    for (;;) {
      const idle = pool.entries.find((e) => !e.busy || (offline && (e.busyUntil ?? 0) <= at));
      if (idle) {
        if (!offline) {
          try { idle.gain?.disconnect(); } catch {}
          try { idle.node.disconnect(); } catch {}
        }
        idle.busy = true;
        return idle;
      }
      if (pool.entries.length + pool.creating < limit) {
        pool.creating++;
        try {
          const node = await createNode(ctx, pool);
          const entry = { node, gain: null, busy: true, busyUntil: 0, started: 0, token: null, cut: null };
          pool.entries.push(entry);
          return entry;
        } finally {
          pool.creating--;
        }
      }
      const busy = pool.entries.filter((e) => e.busy);
      if (busy.length) {
        const oldest = busy.reduce((a, b) => ((a.busyUntil ?? a.started) <= (b.busyUntil ?? b.started) ? a : b));
        try { oldest.cut?.(); } catch {}
        oldest.busy = true;
        return oldest;
      }
      await new Promise((r) => setTimeout(r, 10));
    }
  };

  wa.registerSound(
    soundName,
    async (time, hap, onended) => {
      const ctx = wa.getAudioContext();
      const offline = typeof ctx?.startRendering === 'function';
      const now = ctx.currentTime;
      const t = Number.isFinite(Number(time)) ? Number(time) : now;
      const at = Math.max(t, now + 0.002);
      let entry;
      try {
        entry = await acquire(ctx, at);
      } catch (err) {
        console.warn('[fm6Synth] could not start FM6 worklet:', err);
        onended?.();
        throw err;
      }
      const token = {};
      entry.token = token;
      const node = entry.node;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.setValueAtTime(0, Math.max(now, at - 0.001));
      gain.gain.linearRampToValueAtTime(1, at + FADE);
      node.connect(gain);
      entry.started = now;
      entry.gain = gain;

      const send = (fn, when, ...args) => node.port.postMessage([fn, when, ...args]);
      const flat = Array.isArray(hap.fmFlat)
        ? hap.fmFlat
        : buildEnginePatch({}, MACRO_DEFAULTS);
      const patchKey = enginePatchKey(flat);
      if (node.__fmPatch !== patchKey) {
        for (let id = 0; id < flat.length; id++) send('set_param', at, id, flat[id]);
        node.__fmPatch = patchKey;
      }

      const midi = clamp(Number(hap.note ?? hap.n), 0, 127);
      const vel = clamp(Number(hap.fmVel ?? hap.velocity ?? 0.85), 0.01, 1);
      const baseDur = Number(hap.duration) > 0 ? Number(hap.duration) : 1 / 16;
      const gate = clamp(Number(hap.fmGate) > 0 ? Number(hap.fmGate) : 1, 0.05, 64);
      const dur = Math.max(0.02, baseDur * gate);
      send('panic', at);
      send('note_on', at, midi, vel);
      send('note_off', at + dur, midi);

      const tail = clamp(Number(hap.fmRelease ?? 0.25), 0.05, 20);
      const endAt = at + dur + tail;
      entry.busyUntil = endAt;
      try {
        gain.gain.setValueAtTime(1, Math.max(now, endAt - FADE));
        gain.gain.linearRampToValueAtTime(0, endAt);
      } catch {}

      let stopped = false;
      let timer = null;
      const cleanup = (fadeSec) => {
        if (stopped) return;
        stopped = true;
        if (timer != null) { clearTimeout(timer); timer = null; }
        const releaseNow = () => {
          if (!offline) {
            try { node.disconnect(gain); } catch {}
            try { gain.disconnect(); } catch {}
          }
          if (entry.token === token) {
            entry.token = null;
            entry.gain = null;
            entry.cut = null;
            entry.busy = false;
            entry.busyUntil = 0;
          }
          onended?.();
        };
        if (fadeSec > 0 && !offline) {
          const ts = ctx.currentTime;
          try {
            gain.gain.cancelScheduledValues(ts);
            gain.gain.setValueAtTime(gain.gain.value, ts);
            gain.gain.linearRampToValueAtTime(0, ts + fadeSec);
          } catch {}
          setTimeout(releaseNow, fadeSec * 1000 + 25);
        } else {
          releaseNow();
        }
      };
      entry.cut = () => cleanup(FADE);
      if (!offline) {
        timer = setTimeout(() => cleanup(0), Math.max(0, (endAt + FADE - ctx.currentTime) * 1000) + 40);
      }
      return { node: gain, stop: () => cleanup(0) };
    },
    { type: 'synth', prebake: true },
  );
  return true;
}

function brainIdOf(P) {
  return BRAIN_IDS[clampInt(P.brain, 0, BRAIN_IDS.length - 1)] || 'arp';
}

function brainParams(P) {
  return {
    root: clampInt(P.jazz_root, 0, 11),
    form: clampInt(P.jazz_form, 0, JAZZ_FORMS.length - 1),
    mood: clamp(num(P.jazz_mood, 0.55), 0, 1),
    dens: clamp(num(P.jazz_dens, 0.75), 0, 1),
    spice: clamp(num(P.jazz_spice, 0.25), 0, 1),
    swing: clamp(num(P.jazz_swing, 0.535), 0, 1),
    half: num(P.jazz_half, 0) >= 0.5 ? 1 : 0,
    seed: Math.round(num(P.jazz_seed, 34)),
    voicing: clampInt(P.jazz_pad_voicing, 0, 4),
    solo: clamp(num(P.jazz_solo_gate, 0.79), 0, 1),
    follow: num(P.jazz_follow, 0) >= 0.5 ? 1 : 0,
  };
}

function currentBpm(fallback = 120) {
  const cps = globalThis.strudelMirror?.repl?.scheduler?.cps;
  return cps > 0 ? cps * 240 : fallback;
}

function followHarmony(P, bar, brain) {
  if (brain === 'off' || brain === 'listen') return P;
  if (num(P.jazz_follow, 0) < 0.5) return P;
  const st = readActiveHarmony(bar, HARMONY_BUS);
  if (!st || !st.key || !Number.isFinite(Number(st.key.root))) return P;
  const root = mod12(st.key.root);
  const next = { ...P, jazz_follow: 0 };
  if (brain === 'arp' || brain === 'riff') {
    next.arp_root = root;
    next.riff_root = root;
    const mode = String(st.key.mode || '').toLowerCase();
    const steps = st.scale && Array.isArray(st.scale.steps) ? st.scale.steps : null;
    if (brain === 'arp') {
      const idx = scaleIndexFor(mode, steps, ARP_SCALES);
      if (idx >= 0) next.arp_scale = idx;
    }
    if (brain === 'riff') {
      const idx = scaleIndexFor(mode, steps, RIFF_SCALES);
      if (idx >= 0) next.riff_mode = idx;
    }
  }
  if (brain === 'jazzPad' || brain === 'jazzSolo') next.jazz_root = root;
  return next;
}

function harmonyStateFor(P, bar, brain) {
  if (brain === 'riff') {
    const root = clampInt(P.riff_root, 0, 11);
    const sc = RIFF_SCALES[clampInt(P.riff_mode, 0, RIFF_SCALES.length - 1)] || RIFF_SCALES[0];
    return { key: { root, mode: sc.id }, scale: { id: sc.id, root, steps: sc.steps.slice() }, chord: null };
  }
  if (brain === 'arp') {
    const root = clampInt(P.arp_root, 0, 11);
    const sc = ARP_SCALES[clampInt(P.arp_scale, 0, ARP_SCALES.length - 1)] || ARP_SCALES[0];
    const mode = sc.name.toLowerCase().replace(/\s+/g, '-');
    return { key: { root, mode }, scale: { id: mode, root, steps: sc.steps.slice() }, chord: null };
  }
  if (brain === 'jazzPad' || brain === 'jazzSolo') {
    const jp = brainParams(P);
    const root = jp.root;
    const chord = chordAt(jp, bar);
    const q = chord ? qualityOf(chord) : null;
    const scaleSteps = q && q.scale ? q.scale : [0, 2, 3, 5, 7, 8, 10];
    const chordPcs = chord
      ? (Array.isArray(chord.pcs) && chord.pcs.length
        ? chord.pcs.map(mod12)
        : (q && Array.isArray(q.tones) ? q.tones : [0]).map((t) => mod12(chord.root + t)))
      : null;
    return {
      key: { root, mode: 'aeolian' },
      scale: { id: 'aeolian', root, steps: scaleSteps.slice() },
      chord: chord ? { root: mod12(chord.root), quality: chord.quality, pcs: chordPcs, bar } : null,
    };
  }
  return null;
}

function jazzBusState(P, bar, harmony) {
  const jp = brainParams(P);
  return {
    bar,
    leader: true,
    source: 'fm6',
    owner: BRAIN_BUS_OWNER,
    mood: jp.mood,
    dens: jp.dens,
    swing: jp.swing,
    half: jp.half,
    form: jp.form,
    root: jp.root,
    voicing: jp.voicing,
    spice: jp.spice,
    seed: jp.seed,
    key: harmony?.key || null,
    scale: harmony?.scale || null,
    chord: harmony?.chord || null,
  };
}

function patchFromP(P) {
  const patch = {};
  for (const key of ENGINE_KEYS) patch[key] = num(P[key], FM6_DEFAULTS[key] ?? 0);
  const macros = {};
  for (const key of Object.keys(MACRO_DEFAULTS)) macros[key] = num(P[key], MACRO_DEFAULTS[key]);
  return { patch, macros };
}

export function makeFm6Synth({ core, mini, wa } = {}) {
  const { pure, stack, signal, silence } = core;
  const m = mini.m || mini.mini;

  registerFm6Sound(wa, FM6_SOUND, { skipIfRegistered: true, maxVoices: MAX_VOICES });

  const asPat = (o, name, def) => {
    const v = o[name];
    if (v == null) return pure(def);
    if (v && typeof v.fmap === 'function') return v;
    return pure(Number(v));
  };

  const eventsFor = (P, bar, info, selfOwner) => {
    const brain = brainIdOf(P);
    if (brain === 'off') return { brain, events: [], gate: 1 };
    if (brain === 'listen') {
      const ownerIdx = clampInt(P.listen_owner, 0, LISTEN_OWNER_IDS.length - 1);
      const owner = LISTEN_OWNER_IDS[ownerIdx];
      const st = readBrainState(BRAIN_BUS, bar, owner, { excludeOwner: selfOwner || BRAIN_BUS_OWNER });
      const oct = clampInt(P.listen_oct, -2, 2) * 12;
      const all = (st?.events || []).map((e) => ({ ...e, midi: e.midi + oct }));
      const events = all.filter((e) => (e.slot ?? 0) === info.i);
      return { brain, events, all, gate: 1 };
    }
    const PP = followHarmony(P, bar, brain);
    const all = planBrain(brain, PP, bar, { bpm: currentBpm() });
    const events = all.filter((e) => e.slot === info.i);
    return { brain, events, all };
  };

  const slotPattern = (info, P, selfOwner) => {
    const brain = brainIdOf(P);
    if (brain === 'off') return silence;
    const { events, all } = eventsFor(P, info.bar, info, selfOwner);
    if (!events.length) return silence;
    const vol = Math.max(0, num(P.vol, FM6_DEFAULTS.vol));
    const arpGate = brain === 'arp' ? clamp(num(P.arp_gate, 0.85), 0.1, 2) : 1;
    const { patch, macros } = patchFromP(P);
    const flat = buildEnginePatch(patch, macros);
    const release = patchReleaseSeconds(patch, macros);
    // A chord or overlapping riff notes sum at the lane gain, so normalise by
    // the local voice load (sqrt keeps single notes unchanged, tames chords).
    const bpm = currentBpm();
    const relBars = Math.min(release * bpm / 240, 0.5);
    const polyOf = (e) => {
      const s = num(e.slot, 0) / 16;
      let load = 0;
      for (const o of (all || events)) {
        const os = num(o.slot, 0) / 16;
        const od = Math.max(num(o.dur, 1 / 16), 1 / 16);
        if (os <= s + 1e-6 && os + od > s - 1e-6) load += 1;
        else if (os + od <= s && os + od + relBars * 0.5 > s) load += 0.5;
      }
      return Math.max(1, load);
    };
    // Planner `dur` is in bars; the slot grid has a 1/16-bar base duration.
    const gateOf = (e) => clamp(num(e.dur, 1 / 16) * 16 * arpGate, 0.05, 64);
    const layers = events.map((e) => {
      const v = clamp(num(e.vel, 0.85), 0.01, 1);
      return pure({
        s: FM6_SOUND,
        note: clamp(num(e.midi, 48), 0, 127),
        gain: vol * 0.9 * v / Math.sqrt(polyOf(e)),
        fmVel: v,
        fmFlat: flat,
        fmRelease: release,
        fmGate: gateOf(e),
        fmBrain: brain,
      });
    });
    return layers.length === 1 ? layers[0] : stack(...layers);
  };

  const fm6Synth = (opts = {}) => {
    const o = opts.vol === undefined && opts.master !== undefined ? { ...opts, vol: opts.master } : opts;
    const keys = {};
    for (const k of Object.keys(FM6_DEFAULTS)) keys[k] = asPat(o, k, FM6_DEFAULTS[k]);
    let acc = signal(() => ({}));
    for (const k of Object.keys(keys)) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(keys[k]);

    const grid = m('1*16').withHap((h) => {
      const b = h.whole.begin.valueOf();
      const bar = Math.floor(b + 1e-9);
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * 16) }));
    });
    const stateGrid = m('1').withHap((h) => {
      const b = h.whole.begin.valueOf();
      return h.withValue(() => ({ bar: Math.floor(b + 1e-9) }));
    });

    const label = String(o.label || 'fm6.main');
    // Each lane publishes under its own owner id (defaults to its label), so two
    // FM6 lanes do not overwrite each other and Listen can pick one of them.
    const owner = String(o.owner || label);
    const initialBrain = BRAIN_IDS[clampInt(initialNum(o.brain, FM6_DEFAULTS.brain), 0, BRAIN_IDS.length - 1)] || 'arp';

    // Publish planned events for other instruments' Listen brain (not for
    // listen/off lanes, which would otherwise claim the generic bus key).
    const publishesNotes = initialBrain === 'arp' || initialBrain === 'riff'
      || initialBrain === 'jazzPad' || initialBrain === 'jazzSolo';
    if (publishesNotes) {
      const brainState = stateGrid.fmap((info) => (P) => {
        const brain = brainIdOf(P);
        const events = [];
        if (brain === 'arp' || brain === 'riff' || brain === 'jazzPad' || brain === 'jazzSolo') {
          const PP = followHarmony(P, info.bar, brain);
          for (const e of planBrain(brain, PP, info.bar, { bpm: currentBpm() })) {
            events.push({ bar: info.bar, slot: e.slot, midi: e.midi, dur: e.dur, vel: e.vel });
          }
        }
        return pure({
          bar: info.bar,
          owner,
          source: 'fm6',
          brain,
          label,
          leader: true,
          events,
        });
      }).appLeft(acc).squeezeJoin();
      publishBrainState(BRAIN_BUS, owner, brainState, { owner, source: 'fm6', leader: true });
    }

    // Harmony / Jazz bus publishing when a harmony-carrying brain leads.
    const publishesHarmony = initialBrain === 'arp' || initialBrain === 'riff'
      || initialBrain === 'jazzPad' || initialBrain === 'jazzSolo';
    if (publishesHarmony) {
      const leads = initialNum(o.jazz_follow, FM6_DEFAULTS.jazz_follow) < 0.5;
      if (leads) {
        publishKeyHarmony({
          core,
          grid: stateGrid,
          acc,
          bus: HARMONY_BUS,
          owner: label,
          source: 'fm6',
          keyAt: (P, bar) => {
            const brain = brainIdOf(P);
            if (num(P.jazz_follow, 0) >= 0.5) return null;
            return harmonyStateFor(P, bar, brain);
          },
        });
        if (initialBrain === 'jazzPad' || initialBrain === 'jazzSolo') {
          const jazzState = stateGrid.fmap((info) => (P) => {
            const brain = brainIdOf(P);
            const follows = num(P.jazz_follow, 0) >= 0.5;
            const harmony = follows ? null : harmonyStateFor(P, info.bar, brain);
            return pure({ ...jazzBusState(P, info.bar, harmony), leader: !follows });
          }).appLeft(acc).squeezeJoin();
          publishBus('Jazz.state', jazzState, { kind: 'harmony', owner: 'fm6', role: 'jazzpad', source: 'fm6' });
          for (const field of ['mood', 'dens', 'swing', 'half', 'form', 'root', 'voicing', 'spice', 'seed']) {
            publishBus(`Jazz.${field}`, jazzState.fmap((s) => num(s?.[field], 0)), { kind: 'harmony-field', owner: 'fm6', source: 'fm6' });
          }
        }
      }
    }

    return grid.fmap((info) => (P) => slotPattern(info, P, owner)).appLeft(acc).squeezeJoin()
      .lpf(asPat(o, 'cut', FM6_DEFAULTS.cut))
      .room(asPat(o, 'room', FM6_DEFAULTS.room))
      .delay(asPat(o, 'dly', FM6_DEFAULTS.dly))
      .delaytime(asPat(o, 'dlytime', FM6_DEFAULTS.dlytime))
      .delayfeedback(asPat(o, 'dlyfb', FM6_DEFAULTS.dlyfb))
      .label(label);
  };

  fm6Synth.defaults = FM6_DEFAULTS;
  fm6Synth.params = FM6_PARAMS;
  return fm6Synth;
}
