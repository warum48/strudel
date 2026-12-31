// Per-instrument and master SFX with WASM effects from instruments/wasm/strudex-wasm.
// Clouds / Parasites Monsoon / Glitch Master record and process their input live.
//
// Routing:
//   master  : panel masterChain maps sources into preEq; SFX inserts the effect
//             between preEq and eqIn (EAX chain), so every source is affected.
//   instrument: haps of that instrument get their `.orbit` rewritten (in
//             panel.js -> meteredOutput) to a private orbit; the orbit's output
//             node is tapped into this effect instance before the master bus.
import { $, clamp } from '/web/dom.js';
import { closeButtonHTML, confirmAction } from '/web/ui-kit.js';

const LOADER_URL = '/instruments/wasm/strudex-wasm/dist/strudex-dsp.js';
import { createGlitchViz } from '/web/glitch-viz.js';
import { createWarpsViz } from '/web/warps-viz.js';
import { createCloudsViz, CLOUDS_MODES, MONSOON_MODES } from '/web/clouds-viz.js';

const EFFECTS = ['dubecho', 'clouds', 'monsoon', 'glitch', 'shred', 'scar', 'superverb', 'shimmer', 'afterneath', 'rainbow', 'avalanche', 'phase', 'phase12', 'chorus', 'envelope', 'filterbank', 'warps', 'beads'];

// Menu grouping by role. All effects are PROCESSORS: no input, no output.
//   Space      time/depth effects (echo, reverbs)
//   Texture    granular / destructive mangling of the input
//   Modulation phase / chorus / filter movement
//   Color      spectral tone shaping
const EFFECT_GROUPS = [
  ['Space', ['dubecho', 'superverb', 'shimmer', 'afterneath']],
  ['Texture', ['clouds', 'monsoon', 'beads', 'glitch', 'scar', 'shred']],
  ['Modulation', ['phase', 'phase12', 'chorus', 'envelope', 'filterbank', 'warps']],
  ['Color', ['rainbow', 'avalanche']],
];

let waRef = null;
let coreRef = null;
let bridgeRef = null;
let loader = null;
let schema = null;
let chain = null;
let controller = null;
let ctxSeen = null;

// Slot id is `target` for the first effect and `target.2`, `target.3` ... for
// the rest of that target's chain. Each slot keeps its own params/bypass; slots
// of the same target are wired in `order` (glitch -> shimmer -> ...).
const assignments = new Map(); // slotId -> { key, target, order, effect, orbit, bypass, values, label, source, mods }
const instances = new Map(); // slotId -> { api, ctx }
const chainOrder = new Map(); // target -> [effect, ...] manual order, kept across re-evals
const sfxVizByHost = new WeakMap(); // controls host element -> mounted SFX viz
const SFX_VIZ = {
  glitch: (opts) => createGlitchViz(opts),
  warps: (opts) => createWarpsViz(opts),
  clouds: (opts) => createCloudsViz({ ...opts, modes: CLOUDS_MODES }),
  monsoon: (opts) => createCloudsViz({ ...opts, modes: MONSOON_MODES }),
};
const orbitOwners = new Map(); // orbit -> target ('group.inst')
const orbitByTarget = new Map(); // target ('group.inst') -> orbit
let nextOrbit = 40;
let menuFor = null;
let popupKey = null;
let listDirty = true;
let sfxUiBuilt = false;
let getAutomationFn = null;
let trackSfxRaw = {};
let persistFn = null;
let persistTimer = 0;
let applyingTrack = false;
const patchedControllers = new WeakSet();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const safe = (fn) => { try { fn(); } catch {} };

async function ensureLoader() {
  if (loader) return loader;
  loader = await import(LOADER_URL);
  schema = loader.SCHEMA;
  applyRawToAllTrackAssignments();
  if (chain?.ctx) applyTrackSpecs();
  listDirty = true;
  refreshSfxUi();
  return loader;
}

function defaultsFor(name) {
  const def = schema?.[name];
  const out = {};
  if (!def) return out;
  for (const p of def.params) if (p.type !== 'cv') out[p.name] = p.default;
  return out;
}

function paramClamp(p, v) {
  let n = Number(v);
  if (!Number.isFinite(n)) n = Number(p.default) || 0;
  if (p.type === 'switch') return Math.min(p.max, Math.max(p.min, Math.round(n)));
  return Math.min(p.max, Math.max(p.min, n));
}

function paramFromRaw(p, v) {
  if (p.type === 'switch') {
    if (typeof v === 'string') {
      const i = (p.options || []).indexOf(v);
      if (i >= 0) return i;
      const n = Number(v);
      return paramClamp(p, Number.isFinite(n) ? n : 0);
    }
    if (typeof v === 'boolean') return v ? 1 : 0;
  }
  return paramClamp(p, v);
}

function normalizeMod(m) {
  const wave = ['sine', 'tri', 'saw', 'square', 'random'].includes(m?.wave) ? m.wave : 'sine';
  const mode = m?.mode === 'hz' ? 'hz' : 'bars';
  const amode = ['around', 'to', 'mul'].includes(m?.amode) ? m.amode : 'around';
  let rate = Number(m?.rate);
  if (!Number.isFinite(rate) || rate <= 0) rate = mode === 'hz' ? 0.2 : 4;
  let depth = Number(m?.depth);
  if (!Number.isFinite(depth)) depth = 0.25;
  depth = Math.max(0, Math.min(1, depth));
  const to = Number.isFinite(Number(m?.to)) ? Number(m.to) : null;
  let factor = Number(m?.factor);
  if (!Number.isFinite(factor) || factor <= 0) factor = 2;
  const bypass = !!m?.bypass;
  return { wave, mode, rate, depth, amode, to, factor, bypass };
}

function valueToMap(p, v) {
  if (p.scale === 'log') return Math.log(v / p.min) / Math.log(p.max / p.min) * 1000;
  return (v - p.min) / (p.max - p.min) * 1000;
}

function mapToValue(p, x) {
  const r = x / 1000;
  let v = p.scale === 'log'
    ? p.min * Math.pow(p.max / p.min, r)
    : p.min + r * (p.max - p.min);
  if (p.step && p.step >= 1) v = Math.round(v);
  else if (p.step) v = Math.round(v / p.step) * p.step;
  return paramClamp(p, v);
}

function fmt(p, v) {
  const digits = Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2;
  return (p.step >= 1 ? v.toFixed(0) : v.toFixed(digits)) + (p.unit ? ' ' + p.unit : '');
}

function targetLabel(key) {
  if (key === 'master') return 'Master';
  const row = document.querySelector(`details.inst[data-inst="${CSS.escape(key)}"]`);
  return row?.dataset?.label || assignments.get(key)?.label || key;
}

function setParam(key, pname, value) {
  const ass = assignments.get(key);
  if (!ass) return;
  ass.values[pname] = value;
  const def = schema?.[ass.effect];
  const inst = instances.get(key);
  const tempo = def?.tempo;
  if (inst?.api && !(tempo && pname === tempo.bpm)) safe(() => inst.api.set(pname, value));
  if (tempo && (pname === tempo.switch || pname === tempo.bpm)) {
    syncSfxTempo();
    if (pname === tempo.switch) safe(() => setTimeout(() => rerenderControls(key), 0));
  }
  refreshModRanges();
  refreshModParams(ass);
  schedulePersist();
}

// The SFX LFO swings around the current value: show the resulting min/max next
// to the depth box so 0.75 reads as "± 75% of the range", not "goes to 0.75".
function paintModRange(el) {
  const ass = assignments.get(el.dataset.key);
  const p = schema?.[ass?.effect]?.params.find((x) => x.name === el.dataset.pname);
  if (!ass || !p) return;
  const spec = normalizeMod(ass.mods?.[p.name]);
  const base = Number(ass.values[p.name] ?? p.default);
  if (spec.amode === 'to') {
    const target = paramClamp(p, spec.to ?? base);
    el.textContent = `${fmt(p, base)} → ${fmt(p, target)}`;
    el.title = `from the current value to ${fmt(p, target)} (${spec.wave}, ${spec.mode === 'hz' ? spec.rate + ' Hz' : spec.rate + ' bars'})`;
    return;
  }
  if (spec.amode === 'mul') {
    const target = paramClamp(p, base * spec.factor);
    el.textContent = `${fmt(p, base)} ×${spec.factor} → ${fmt(p, target)}`;
    el.title = `from the current value multiplied by ${spec.factor} (${spec.wave}, ${spec.mode === 'hz' ? spec.rate + ' Hz' : spec.rate + ' bars'})`;
    return;
  }
  const half = spec.depth * (p.max - p.min) / 2;
  const lo = paramClamp(p, base - half);
  const hi = paramClamp(p, base + half);
  el.textContent = `${fmt(p, lo)}–${fmt(p, hi)}`;
  el.title = `base ${fmt(p, base)} ± ${fmt(p, half)} (depth ${spec.depth})`;
}
function refreshModRanges() {
  for (const el of document.querySelectorAll('.sfx-mod-range')) paintModRange(el);
}

function applyValues(ass, api) {
  const def = schema?.[ass.effect];
  if (!def) return;
  for (const p of def.params) {
    if (p.type === 'cv') continue;
    safe(() => api.set(p.name, paramClamp(p, ass.values[p.name] ?? p.default)));
  }
  const t = tempoTarget(ass, def);
  if (t) {
    ass._tempoApplied = t.value;
    ass._tempoSource = t.source;
    safe(() => api.set(t.param.name, t.value));
  }
}

function modCps() {
  const c = globalThis.strudelMirror?.repl?.scheduler?.cps;
  return Number.isFinite(c) && c > 0 ? c : 0.5;
}

function trackCps() {
  const c = globalThis.strudelMirror?.repl?.scheduler?.cps;
  return Number.isFinite(c) && c > 0 ? c : null;
}

// Effects can declare `tempo: { switch, bpm, beatsPerCycle }`: the bpm knob is
// the live / manual value; in track mode the BPM follows the evaluated track's
// cps, falling back to that live knob when no track tempo is available.
function tempoTarget(ass, def) {
  const spec = def?.tempo;
  if (!spec) return null;
  const bpmP = def.params.find((p) => p.name === spec.bpm && p.type !== 'cv');
  const modeP = def.params.find((p) => p.name === spec.switch && p.type !== 'cv');
  if (!bpmP || !modeP) return null;
  const live = paramClamp(bpmP, ass.values[spec.bpm] ?? bpmP.default);
  const mode = Math.round(paramClamp(modeP, ass.values[spec.switch] ?? modeP.default));
  if (mode === 1) return { param: bpmP, value: live, source: 'live' };
  const cps = trackCps();
  if (cps) {
    const bpm = Math.round(cps * 60 * (spec.beatsPerCycle || 4) * 100) / 100;
    return { param: bpmP, value: paramClamp(bpmP, bpm), source: 'track' };
  }
  return { param: bpmP, value: live, source: 'live' };
}

export function syncSfxTempo() {
  if (!schema) return;
  const automation = getAutomationFn ? getAutomationFn() : null;
  for (const ass of assignments.values()) {
    const def = schema[ass.effect];
    const spec = def?.tempo;
    if (!spec) continue;
    const inst = instances.get(ass.key);
    if (!inst?.api) continue;
    if (Array.isArray(automation) && automation.some((a) => a && a.path === `sfx.${ass.key}.${spec.bpm}` && !a.off)) continue;
    const t = tempoTarget(ass, def);
    if (!t) continue;
    if (ass._tempoApplied === t.value && ass._tempoSource === t.source) continue;
    ass._tempoApplied = t.value;
    ass._tempoSource = t.source;
    safe(() => inst.api.set(t.param.name, t.value));
    safe(() => rerenderControls(ass.key));
  }
}

function clearMods(ass) {
  if (!ass?._modAudio) { if (ass) ass._modAudio = new Map(); return; }
  for (const m of ass._modAudio.values()) {
    safe(() => m.src.stop());
    safe(() => m.src.disconnect());
    safe(() => m.gain.disconnect());
    safe(() => m.off?.stop());
    safe(() => m.off?.disconnect());
  }
  ass._modAudio.clear();
}

function applyMods(ass) {
  if (!ass) return;
  clearMods(ass);
  const inst = instances.get(ass.key);
  const def = schema?.[ass.effect];
  if (!inst?.api || inst.ctx !== chain?.ctx || !def) return;
  const ctx = inst.ctx;
  for (const [pname, rawSpec] of Object.entries(ass.mods || {})) {
    const p = def.params.find((x) => x.name === pname && x.type !== 'cv' && x.type !== 'switch');
    if (!p) continue;
    const param = inst.api.param(pname);
    if (!param) continue;
    const spec = normalizeMod(rawSpec);
    if (spec.bypass) continue;
    const base = Number(ass.values[pname] ?? p.default);
    let gainV = spec.depth * (p.max - p.min) * 0.5;
    let offV = 0;
    if (spec.amode !== 'around') {
      const target = spec.amode === 'to'
        ? paramClamp(p, spec.to ?? base)
        : paramClamp(p, base * spec.factor);
      gainV = (target - base) * 0.5;
      offV = gainV;
    }
    const gain = ctx.createGain();
    gain.gain.value = gainV;
    let src = null;
    let off = null;
    try {
      if (spec.wave === 'random') {
        const rateHz = spec.mode === 'hz' ? spec.rate : Math.max(0.02, modCps() / Math.max(0.05, spec.rate));
        const dur = 16;
        const n = Math.max(64, Math.floor(ctx.sampleRate * dur));
        const buf = ctx.createBuffer(1, n, ctx.sampleRate);
        const d = buf.getChannelData(0);
        const hold = Math.max(1, Math.floor(ctx.sampleRate / Math.max(0.05, rateHz)));
        let v = 0;
        for (let i = 0; i < n; i++) { if (i % hold === 0) v = Math.random() * 2 - 1; d[i] = v; }
        const bs = ctx.createBufferSource();
        bs.buffer = buf; bs.loop = true; src = bs;
      } else {
        const osc = ctx.createOscillator();
        osc.type = spec.wave === 'tri' ? 'triangle' : spec.wave === 'saw' ? 'sawtooth' : spec.wave === 'square' ? 'square' : 'sine';
        const hz = spec.mode === 'hz' ? spec.rate : modCps() / Math.max(0.05, spec.rate);
        osc.frequency.value = Math.min(100, Math.max(0.01, hz));
        src = osc;
      }
      src.connect(gain);
      gain.connect(param);
      src.start();
      if (offV !== 0) {
        off = ctx.createConstantSource();
        off.offset.value = offV;
        off.connect(param);
        off.start();
      }
      ass._modAudio.set(pname, { src, gain, off });
    } catch {
      safe(() => src?.disconnect());
      safe(() => gain.disconnect());
      safe(() => off?.disconnect());
    }
  }
}

// The base value moved: retarget → / × mods without restarting their LFO.
function refreshModParams(ass) {
  if (!ass?._modAudio?.size) return;
  const def = schema?.[ass.effect];
  if (!def) return;
  for (const [pname, nodes] of ass._modAudio) {
    const p = def.params.find((x) => x.name === pname);
    if (!p) continue;
    const spec = normalizeMod(ass.mods?.[pname]);
    if (spec.amode === 'around') continue;
    const base = Number(ass.values[pname] ?? p.default);
    const target = spec.amode === 'to' ? paramClamp(p, spec.to ?? base) : paramClamp(p, base * spec.factor);
    const v = (target - base) * 0.5;
    nodes.gain.gain.value = v;
    if (nodes.off) nodes.off.offset.value = v;
  }
}

const isMaster = (target) => target === 'master';
const slotIdFor = (target, order) => (order === 0 ? target : `${target}.${order + 1}`);

function slotsOfTarget(target) {
  return [...assignments.values()]
    .filter((a) => a.target === target)
    .sort((a, b) => a.order - b.order);
}

function orbitForTarget(target) {
  if (isMaster(target)) return null;
  let orbit = orbitByTarget.get(target);
  if (orbit == null) {
    orbit = nextOrbit++;
    orbitByTarget.set(target, orbit);
    orbitOwners.set(orbit, target);
  }
  return orbit;
}

const ownerOfAss = (ass) => (ass?.shareKey ? assignments.get(ass.shareKey) : ass);

// A slot may reference another slot's instance (`shareKey`): one DSP node and
// one set of controls, fed by several targets. The owner owns the node output
// (it follows the owner's downstream chain); shared targets only feed its input.
function activeNodeFor(ass) {
  if (!ass) return null;
  const owner = ownerOfAss(ass);
  if (!owner || ass.bypass || owner.bypass) return null;
  if (!EFFECTS.includes(owner.effect)) return null;
  const inst = instances.get(owner.key);
  if (!inst?.api?.node || inst.ctx !== chain?.ctx) return null;
  return { ass, owner, node: inst.api.node, shared: !!ass.shareKey };
}

function disconnectOwnedNodes(target) {
  for (const ass of slotsOfTarget(target)) {
    if (ass.shareKey) continue;
    const inst = instances.get(ass.key);
    if (inst?.api?.node) safe(() => inst.api.node.disconnect());
  }
}

function routeTarget(target) {
  if (!chain) return;
  if (isMaster(target)) {
    safe(() => chain.preEq.disconnect());
    disconnectOwnedNodes('master');
    const nodes = [];
    for (const ass of slotsOfTarget('master')) {
      const ent = activeNodeFor(ass);
      if (ent && !ent.shared) nodes.push(ent.node);
    }
    if (!nodes.length) {
      safe(() => chain.preEq.connect(chain.eqIn));
      return;
    }
    safe(() => chain.preEq.connect(nodes[0]));
    for (let i = 0; i < nodes.length - 1; i++) safe(() => nodes[i].connect(nodes[i + 1]));
    safe(() => nodes[nodes.length - 1].connect(chain.eqIn));
    return;
  }
  const orbit = orbitByTarget.get(target);
  if (orbit == null) return;
  const ctrl = controller || chain?.controller;
  if (!ctrl) return;
  const node = ctrl.nodes?.[orbit];
  const dest = ctrl.output?.destinationGain;
  if (!node || !dest) return;
  safe(() => node.output.disconnect());
  disconnectOwnedNodes(target);
  let tail = node.output;
  let terminalShared = false;
  for (const ass of slotsOfTarget(target)) {
    const ent = activeNodeFor(ass);
    if (!ent) continue;
    safe(() => tail.connect(ent.node));
    if (ent.shared) { terminalShared = true; break; }
    tail = ent.node;
  }
  if (!terminalShared) safe(() => tail.connect(dest));
}

function routeAllTargets() {
  const targets = new Set(['master']);
  for (const ass of assignments.values()) targets.add(ass.target);
  for (const target of targets) routeTarget(target);
}

function routeOrbit(orbit) {
  if (orbit == null) return;
  const target = orbitOwners.get(orbit);
  if (target) return routeTarget(target);
  const ctrl = controller || chain?.controller;
  if (!ctrl) return;
  const node = ctrl.nodes?.[orbit];
  const dest = ctrl.output?.destinationGain;
  if (!node || !dest) return;
  safe(() => node.output.disconnect());
  safe(() => node.output.connect(dest));
}

function patchController(ctrl) {
  if (!ctrl || patchedControllers.has(ctrl)) return;
  patchedControllers.add(ctrl);
  const orig = ctrl.getOrbit.bind(ctrl);
  ctrl.getOrbit = function (orbit, channels) {
    const existed = ctrl.nodes?.[orbit] != null;
    const node = orig(orbit, channels);
    if (!existed && orbitOwners.has(orbit)) routeOrbit(orbit);
    return node;
  };
}

const loadingModules = new Map(); // key -> { ctx, promise }

async function ensureModuleFor(key) {
  const ass = assignments.get(key);
  if (!ass) return;
  await ensureLoader();
  if (!chain?.ctx) return;
  const ctx = chain.ctx;
  const effect = ass.effect;
  const existing = instances.get(key);
  if (existing && existing.ctx === ctx) { applyValues(ass, existing.api); applyMods(ass); return existing; }
  const flight = loadingModules.get(key);
  if (flight && flight.ctx === ctx) return flight.promise;
  const promise = (async () => {
    if (existing) safe(() => existing.api.dispose());
    try {
      const api = await ensureLoader().then((l) => l.createModule(ctx, effect));
      const cur = assignments.get(key);
      if (chain?.ctx !== ctx || !cur || cur.effect !== effect) { safe(() => api.dispose()); return null; }
      const inst = { api, ctx };
      instances.set(key, inst);
      applyValues(cur, api);
      applyMods(cur);
      routeAllTargets();
      return inst;
    } catch (e) {
      console.warn('[sfx] init failed', e);
      return null;
    }
  })();
  loadingModules.set(key, { ctx, promise });
  try {
    return await promise;
  } finally {
    if (loadingModules.get(key)?.promise === promise) loadingModules.delete(key);
  }
}

// Offline WAV export: bind the same SFX assignments to an OfflineAudioContext
// and wait until every module is instantiated and routed before rendering.
export async function prepareWasmSfxOffline(chainArg) {
  if (!chainArg?.ctx) return;
  bindWasmSfxAudio(chainArg);
  for (let pass = 0; pass < 4; pass++) {
    const pending = [...assignments.values()].filter((a) => !a.shareKey && !a.bypass
      && EFFECTS.includes(a.effect) && instances.get(a.key)?.ctx !== chainArg.ctx);
    if (!pending.length) break;
    await Promise.allSettled(pending.map((a) => ensureModuleFor(a.key)));
  }
  if (chain === chainArg) routeAllTargets();
}

export function bindWasmSfxAudio(chainArg) {
  if (!chainArg?.ctx) return;
  chain = chainArg;
  controller = chain.controller || waRef?.getSuperdoughAudioController?.();
  if (controller) patchController(controller);
  if (ctxSeen !== chain.ctx) {
    ctxSeen = chain.ctx;
    for (const ass of assignments.values()) clearMods(ass);
    for (const inst of instances.values()) safe(() => inst.api.dispose());
    instances.clear();
  }
  // keep every target chain consistent with the new audio chain (bypass when empty)
  routeAllTargets();
  for (const ass of assignments.values()) if (!ass.shareKey) void ensureModuleFor(ass.key);
}

export function sfxOrbitFor(ids) {
  if (!ids?.length) return null;
  for (const id of ids) {
    const slots = slotsOfTarget(id);
    if (!slots.length) continue;
    if (slots.some((a) => !a.bypass && EFFECTS.includes(a.effect))) return orbitForTarget(id);
  }
  return null;
}

function applyRawToAss(ass, raw) {
  const def = schema?.[ass.effect];
  if (!def) return;
  const rawChanged = ass._appliedRaw !== raw;
  if (rawChanged) {
    const vals = defaultsFor(ass.effect);
    const applyObj = (obj) => {
      if (!obj || typeof obj !== 'object') return;
      for (const [k, v] of Object.entries(obj)) {
        if (k === 'effect' || k === 'mods' || k === 'bypass' || k === 'params') continue;
        const p = def.params.find((x) => x.name === k && x.type !== 'cv');
        if (!p) continue;
        vals[k] = paramFromRaw(p, v);
      }
    };
    applyObj(raw);
    if (raw.params && typeof raw.params === 'object') applyObj(raw.params);
    ass.values = vals;
    ass.mods = {};
    ass._modsRaw = undefined;
    ass._appliedRaw = raw;
  }
  if (rawChanged || ass._modsRaw !== raw.mods) {
    const mods = {};
    if (raw.mods && typeof raw.mods === 'object') {
      for (const [k, m] of Object.entries(raw.mods)) {
        if (!m || typeof m !== 'object') continue;
        if (!def.params.find((x) => x.name === k && x.type !== 'cv' && x.type !== 'switch')) continue;
        mods[k] = normalizeMod(m);
        (ass._modOpen ||= new Set()).add(k);
      }
    }
    ass.mods = mods;
    ass._modsRaw = raw.mods;
  }
}

function applyRawToAllTrackAssignments() {
  if (!schema) return;
  for (const ass of assignments.values()) {
    if (ass.source === 'track' && ass.trackRaw) applyRawToAss(ass, ass.trackRaw);
  }
}

// Track SFX spec: one effect object per target, or an array for a chain:
//   sfx: {
//     master: [{ effect: 'glitch', ... }, { effect: 'shimmer', ... }],
//     'keys.voice': { effect: 'monsoon', mode: 0, ... },
//   }
function flattenTrackSpecs(specs) {
  const out = [];
  for (const [target, val] of Object.entries(specs || {})) {
    if (!val) continue;
    const list = Array.isArray(val) ? val : [val];
    list.forEach((raw, order) => {
      if (!raw || typeof raw !== 'object') return;
      const effect = typeof raw.effect === 'string' ? raw.effect : 'clouds';
      if (!EFFECTS.includes(effect)) return;
      out.push({ target, order, raw, effect, key: slotIdFor(target, order) });
    });
  }
  return out;
}

function applyTrackSpecs() {
  const specs = flattenTrackSpecs(trackSfxRaw);
  const wanted = new Set(specs.map((s) => s.key));
  const affected = new Set(specs.map((s) => s.target));
  applyingTrack = true;
  try {
    for (const [key, ass] of [...assignments]) {
      if (ass.source === 'track' && !wanted.has(key)) {
        affected.add(ass.target);
        clearMods(ass);
        removeSfx(key);
      }
    }
    for (const { target, order, raw, effect, key } of specs) {
      const share = typeof raw.share === 'string' && raw.share ? raw.share : null;
      let ass = assignments.get(key);
      if (!ass) {
        ass = {
          key, target, order, effect,
          orbit: orbitForTarget(target),
          bypass: false, values: {}, label: targetLabel(target), source: 'track', mods: {},
        };
        assignments.set(key, ass);
      } else {
        if (ass.effect !== effect) {
          clearMods(ass);
          for (const [k, a] of [...assignments]) {
            if (a.shareKey === key) { assignments.delete(k); affected.add(a.target); }
          }
          const inst = instances.get(key);
          if (inst) {
            safe(() => inst.api.node.disconnect());
            safe(() => inst.api.dispose());
            instances.delete(key);
          }
          ass.effect = effect;
          ass.values = {};
          ass._appliedRaw = null;
          ass.mods = {};
          ass._modsRaw = undefined;
        }
        ass.source = 'track';
        ass.target = target;
        ass.order = order;
        ass.orbit = orbitForTarget(target);
      }
      if (share) {
        // Shared slot: feeds the owner's DSP node, has no instance of its own.
        if (ass.shareKey !== share) clearMods(ass);
        ass.shareKey = share;
        ass.values = {};
        ass.mods = {};
        ass._appliedRaw = null;
        ass._modsRaw = undefined;
        ass.bypass = !!raw.bypass;
        ass.trackRaw = raw;
        const inst = instances.get(key);
        if (inst) {
          safe(() => inst.api.node.disconnect());
          safe(() => inst.api.dispose());
          instances.delete(key);
        }
        continue;
      }
      if (ass.shareKey) {
        delete ass.shareKey;
        ass.values = {};
        ass._appliedRaw = null;
      }
      ass.bypass = !!raw.bypass;
      ass.trackRaw = raw;
      applyRawToAss(ass, raw);
      const inst = instances.get(key);
      if (inst?.api && inst.ctx === chain?.ctx) {
        applyValues(ass, inst.api);
        applyMods(ass);
        routeTarget(target);
      } else if (chain?.ctx) {
        void ensureModuleFor(key);
      }
    }
    for (const target of affected) { applyChainOrder(target); routeTarget(target); }
  } finally {
    applyingTrack = false;
  }
}

// Track declares: const UI = { sfx: { master: { effect:'monsoon', ... } or [effect1, effect2], 'keys.voice': {...} } }
export function syncTrackSfx(ui) {
  trackSfxRaw = (ui && typeof ui.sfx === 'object' && ui.sfx) || {};
  applyTrackSpecs();
  listDirty = true;
  refreshSfxUi();
}

// ── Persistence: the current SFX state is written back into the track's
// `const UI = { sfx: ... }` so the track file is the single storage for
// export / sharing. Slot ids are derived from array order (target, target.2…),
// so keys are renumbered whenever a target's chain changes.

function renumberTarget(target) {
  const slots = slotsOfTarget(target);
  if (!slots.length) return;
  const remap = new Map();
  slots.forEach((ass, i) => {
    ass.order = i;
    const key = slotIdFor(target, i);
    if (key !== ass.key) remap.set(ass.key, key);
  });
  if (!remap.size) return;
  const rebuild = (map) => {
    const entries = [...map.entries()].map(([k, v]) => [remap.get(k) || k, v]);
    map.clear();
    for (const [k, v] of entries) map.set(k, v);
  };
  rebuild(assignments);
  rebuild(instances);
  rebuild(loadingModules);
  for (const [k, ass] of assignments) {
    ass.key = k;
    if (ass.shareKey && remap.has(ass.shareKey)) ass.shareKey = remap.get(ass.shareKey);
  }
  if (popupKey && remap.has(popupKey)) popupKey = remap.get(popupKey);
}

const roundSfxNum = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Number(n.toFixed(5));
};

function serializeSfxSlot(ass) {
  const raw = { effect: ass.effect };
  if (ass.shareKey) raw.share = ass.shareKey;
  const def = schema?.[ass.effect];
  const values = ass.values || {};
  if (def) {
    for (const p of def.params) {
      if (p.type === 'cv') continue;
      const v = values[p.name];
      if (v == null) continue;
      const dv = p.default;
      const same = typeof v === 'number' && typeof dv === 'number'
        ? Math.abs(v - dv) <= 1e-6
        : v === dv;
      if (same) continue;
      raw[p.name] = p.type === 'switch' ? Math.round(Number(v)) : roundSfxNum(v);
    }
  } else if (ass.trackRaw && typeof ass.trackRaw === 'object') {
    // Manifest not loaded yet: keep the track's own params verbatim.
    for (const [k, v] of Object.entries(ass.trackRaw)) {
      if (k === 'effect' || k === 'mods' || k === 'bypass' || k === 'share' || k === 'params') continue;
      raw[k] = v;
    }
    if (ass.trackRaw.params && typeof ass.trackRaw.params === 'object') {
      for (const [k, v] of Object.entries(ass.trackRaw.params)) if (!(k in raw)) raw[k] = v;
    }
  }
  if (ass.bypass) raw.bypass = true;
  const mods = {};
  for (const [k, m] of Object.entries(ass.mods || {})) {
    if (!m) continue;
    const nm = normalizeMod(m);
    const o = { wave: nm.wave, mode: nm.mode, rate: roundSfxNum(nm.rate) };
    if (nm.amode === 'to') {
      o.amode = 'to';
      if (nm.to != null) o.to = roundSfxNum(nm.to);
    } else if (nm.amode === 'mul') {
      o.amode = 'mul';
      o.factor = roundSfxNum(nm.factor);
    } else {
      o.depth = roundSfxNum(nm.depth);
    }
    if (nm.bypass) o.bypass = true;
    mods[k] = o;
  }
  if (Object.keys(mods).length) raw.mods = mods;
  return raw;
}

export function serializeTrackSfx() {
  const specs = {};
  const targets = [];
  for (const ass of assignments.values()) if (!targets.includes(ass.target)) targets.push(ass.target);
  for (const target of targets) {
    const slots = slotsOfTarget(target);
    if (!slots.length) continue;
    const list = slots.map(serializeSfxSlot);
    specs[target] = list.length === 1 ? list[0] : list;
  }
  return specs;
}

function flushPersist() {
  if (!persistFn || applyingTrack) return;
  if (persistTimer) { clearTimeout(persistTimer); persistTimer = 0; }
  for (const target of new Set([...assignments.values()].map((a) => a.target))) {
    const own = slotsOfTarget(target).filter((a) => !a.shareKey);
    if (own.length > 1) chainOrder.set(target, own.map((a) => a.effect));
  }
  const specs = serializeTrackSfx();
  trackSfxRaw = specs;
  try { persistFn(specs); } catch (e) { console.warn('[sfx] persist failed', e); }
}

function schedulePersist(immediate = false) {
  if (!persistFn || applyingTrack) return;
  if (immediate) { flushPersist(); return; }
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => { persistTimer = 0; flushPersist(); }, 350);
}

function autoValueLocal(points, pos, step = false) {
  let prev = null;
  for (const [at, v] of points) {
    if (pos < at) {
      if (!prev) return null;
      if (step) return prev[1];
      const [pa, pv] = prev;
      const t = at === pa ? 0 : (pos - pa) / (at - pa);
      return pv + (v - pv) * t;
    }
    if (pos === at) return v;
    prev = [at, v];
  }
  return prev ? prev[1] : null;
}

// AUTOMATION paths `sfx.<target>.<param>` (target may contain dots). pos = cycles/bar; null = restore base.
export function applySfxAutomationAt(pos) {
  const entries = getAutomationFn ? getAutomationFn() : null;
  if (!Array.isArray(entries) || !entries.length) return;
  for (const a of entries) {
    if (!a || typeof a.path !== 'string' || !a.path.startsWith('sfx.')) continue;
    const rest = a.path.slice(4);
    const dot = rest.lastIndexOf('.');
    if (dot <= 0) continue;
    const key = rest.slice(0, dot);
    const pname = rest.slice(dot + 1);
    const ass = assignments.get(key);
    if (!ass) continue;
    const def = schema?.[ass.effect];
    if (!def) continue;
    const p = def.params.find((x) => x.name === pname && x.type !== 'cv');
    if (!p) continue;
    let v = pos != null && !a.off ? autoValueLocal(a.points, pos, a.step) : null;
    if (v == null) v = ass.values[pname] ?? p.default;
    v = paramClamp(p, v);
    const inst = instances.get(key);
    if (!inst?.api || inst.ctx !== chain?.ctx) continue;
    const ap = inst.api.param(pname);
    if (!ap) continue;
    const t = inst.ctx.currentTime;
    try {
      ap.cancelScheduledValues(t);
      ap.setValueAtTime(ap.value, t);
      ap.linearRampToValueAtTime(v, t + 0.16);
    } catch {
      safe(() => inst.api.set(pname, v));
    }
  }
}

function sysBanner(text) {
  const el = $('sfxStatus');
  if (el) el.textContent = text || '';
}

async function activate(target, effect) {
  if (!EFFECTS.includes(effect)) return;
  const slots = slotsOfTarget(target);
  if (slots.some((a) => a.effect === effect)) return;
  const linked = slots.find((a) => a.shareKey);
  let order;
  if (linked) {
    // Own effects run before a shared tail (the shared node's output belongs to
    // its owner, so it has to be the last hop of this target).
    const ownMax = slots.filter((a) => a !== linked).reduce((m, a) => Math.max(m, a.order), -1);
    order = ownMax + 1;
    linked.order = Math.max(linked.order, order + 1);
  } else {
    order = slots.length ? Math.max(...slots.map((a) => a.order)) + 1 : 0;
  }
  let key = slotIdFor(target, order);
  for (let n = order + 2; assignments.has(key); n++) key = `${target}.${n}`;
  const ass = {
    key,
    target,
    order,
    effect,
    orbit: orbitForTarget(target),
    bypass: false,
    values: defaultsFor(effect),
    label: targetLabel(target),
    source: 'manual',
  };
  assignments.set(key, ass);
  renumberTarget(target);
  schedulePersist(true);
  listDirty = true;
  refreshSfxUi();
  sysBanner('starting audio…');
  try {
    const c = bridgeRef?.ensureAudio ? await bridgeRef.ensureAudio() : chain;
    if (c && c !== chain) chain = c;
    if (chain?.ctx && !chain.controller) chain.controller = waRef?.getSuperdoughAudioController?.();
    if (chain?.controller) {
      controller = chain.controller;
      patchController(controller);
    }
    await ensureModuleFor(key);
    routeAllTargets();
    sysBanner('');
  } catch (e) {
    sysBanner('audio error: ' + e.message);
    console.warn('[sfx] activate failed', e);
  }
}

// Connect `target` to an existing effect instance instead of creating a second
// WASM node. The linked slot has no instance of its own: it feeds the owner's
// node input and follows the owner's downstream chain.
function linkSfx(target, ownerKey) {
  if (isMaster(target)) return;
  const owner = assignments.get(ownerKey);
  if (!owner || owner.shareKey) return;
  for (const [k, a] of [...assignments]) {
    if (a.target === target && a.shareKey) {
      assignments.delete(k);
      if (popupKey === k) closeSfxPopup();
    }
  }
  const slots = slotsOfTarget(target);
  if (slots.some((a) => a.effect === owner.effect)) return;
  const order = slots.length ? Math.max(...slots.map((a) => a.order)) + 1 : 0;
  let key = slotIdFor(target, order);
  for (let n = order + 2; assignments.has(key); n++) key = `${target}.${n}`;
  const ass = {
    key,
    target,
    order,
    effect: owner.effect,
    shareKey: owner.key,
    orbit: orbitForTarget(target),
    bypass: false,
    values: owner.values,
    label: targetLabel(target),
    source: 'manual',
  };
  assignments.set(key, ass);
  renumberTarget(target);
  schedulePersist(true);
  listDirty = true;
  sysBanner('starting audio…');
  void ensureModuleFor(owner.key).then(() => {
    routeAllTargets();
    sysBanner('');
  }).catch((e) => {
    sysBanner('audio error: ' + e.message);
    console.warn('[sfx] link failed', e);
  });
  refreshSfxUi();
}

function removeSfx(key) {
  const ass = assignments.get(key);
  if (!ass) return;
  if (ass.shareKey) {
    const target = ass.target;
    assignments.delete(key);
    if (popupKey === key) closeSfxPopup();
    renumberTarget(target);
    routeAllTargets();
    listDirty = true;
    refreshSfxUi();
    schedulePersist(true);
    return;
  }
  const target = ass.target || (key === 'master' ? 'master' : key);
  const touched = new Set([target]);
  // Unlink targets that shared this instance; they lose the effect with it.
  for (const [k, a] of [...assignments]) {
    if (a.shareKey !== key) continue;
    assignments.delete(k);
    touched.add(a.target);
    if (popupKey === k) closeSfxPopup();
  }
  clearMods(ass);
  assignments.delete(key);
  const inst = instances.get(key);
  if (inst) {
    safe(() => inst.api.node.disconnect());
    safe(() => inst.api.dispose());
    instances.delete(key);
  }
  if (popupKey === key) closeSfxPopup();
  for (const t of touched) renumberTarget(t);
  routeAllTargets();
  const remain = slotsOfTarget(target).length > 0;
  if (!remain && !isMaster(target)) {
    const orbit = orbitByTarget.get(target);
    if (orbit != null) { orbitByTarget.delete(target); orbitOwners.delete(orbit); }
  }
  listDirty = true;
  refreshSfxUi();
  schedulePersist(true);
}

function rerenderControls(key) {
  const inline = document.querySelector(`.sfx-ctl[data-key="${CSS.escape(key)}"]`);
  if (inline) buildControls(key, inline);
  if (popupKey === key) {
    const body = $('sfxPopupBody');
    if (body) buildControls(key, body);
  }
}

function buildModRow(key, ass, p, spec) {
  const wrap = document.createElement('div');
  wrap.className = 'sfx-mod-row';
  const lbl = document.createElement('span');
  lbl.className = 'sfx-mod-lbl';
  lbl.textContent = 'mod';
  const byp = document.createElement('input');
  byp.type = 'checkbox';
  byp.className = 'sfx-mod-byp';
  byp.checked = !!spec.bypass;
  byp.title = 'bypass: keep the modulation but do not apply it';
  byp.addEventListener('change', () => upd({ bypass: byp.checked }));
  const wave = document.createElement('select');
  for (const [val, text] of [['sine', 'sine'], ['tri', 'tri'], ['saw', 'saw'], ['square', 'sq'], ['random', 'rnd']]) {
    const o = document.createElement('option');
    o.value = val; o.textContent = text; wave.append(o);
  }
  wave.value = spec.wave;
  const mode = document.createElement('select');
  for (const [val, text] of [['bars', 'bars'], ['hz', 'Hz']]) {
    const o = document.createElement('option');
    o.value = val; o.textContent = text; mode.append(o);
  }
  mode.value = spec.mode;
  const rate = document.createElement('input');
  rate.type = 'number'; rate.step = '0.1'; rate.min = '0.05'; rate.value = String(spec.rate);
  rate.className = 'sfx-mod-num'; rate.title = 'mod rate (bars or Hz)';
  const amode = document.createElement('select');  for (const [val, text] of [['around', '±'], ['to', '→'], ['mul', '×']]) {
    const o = document.createElement('option');
    o.value = val; o.textContent = text; amode.append(o);
  }
  amode.value = spec.amode;
  amode.title = 'modulation shape: ± around the value · → from the value to a target · × multiply the value';
  const amount = document.createElement('input');
  amount.type = 'number';
  amount.className = 'sfx-mod-num';
  const paintAmount = () => {
    const cur = normalizeMod(ass.mods?.[p.name] || spec);
    if (cur.amode === 'to') {
      amount.min = String(p.min); amount.max = String(p.max); amount.step = 'any';
      amount.value = String(cur.to ?? p.default);
      amount.title = 'target value: the LFO goes from the current value to this one';
    } else if (cur.amode === 'mul') {
      amount.min = '0.1'; amount.max = '4'; amount.step = '0.05';
      amount.value = String(cur.factor);
      amount.title = 'multiplier: the LFO goes from 1x to this factor of the current value';
    } else {
      amount.min = '0'; amount.max = '1'; amount.step = '0.05';
      amount.value = String(cur.depth);
      amount.title = '± depth as a fraction of the parameter range around the current value';
    }
  };
  paintAmount();
  const range = document.createElement('span');
  range.className = 'sfx-mod-range';
  range.dataset.key = key; range.dataset.pname = p.name;
  const rm = document.createElement('button');
  rm.type = 'button'; rm.textContent = '×'; rm.className = 'sfx-mod-off'; rm.title = 'remove modulation';
  const upd = (patch) => {
    const cur = ass.mods?.[p.name] || spec;
    ass.mods ||= {};
    ass.mods[p.name] = normalizeMod({ ...cur, ...patch });
    applyMods(ass);
    schedulePersist();
    paintModRange(range);
    const next = ass.mods[p.name];
    const btn = wrap.previousElementSibling?.querySelector?.('.sfx-mod-btn');
    if (btn) {
      btn.classList.toggle('on', !next.bypass);
      btn.classList.toggle('bypass', !!next.bypass);
    }
  };
  wave.addEventListener('change', () => upd({ wave: wave.value }));
  mode.addEventListener('change', () => upd({ mode: mode.value }));
  rate.addEventListener('change', () => upd({ rate: Number(rate.value) }));
  amode.addEventListener('change', () => { upd({ amode: amode.value }); paintAmount(); });
  amount.addEventListener('change', () => {
    const cur = normalizeMod(ass.mods?.[p.name] || spec);
    const v = Number(amount.value);
    if (!Number.isFinite(v)) return;
    if (cur.amode === 'to') upd({ to: v });
    else if (cur.amode === 'mul') upd({ factor: v });
    else upd({ depth: v });
  });
  rm.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (ass.mods) delete ass.mods[p.name];
    (ass._modOpen ||= new Set()).delete(p.name);
    applyMods(ass);
    rerenderControls(key);
    schedulePersist(true);
  });
  wrap.append(lbl, byp, wave, mode, rate, amode, amount, range, rm);
  paintModRange(range);
  return wrap;
}

function buildControls(key, host) {
  const ass = assignments.get(key);
  const def = schema?.[ass?.effect];
  const prevViz = sfxVizByHost.get(host);
  if (prevViz) { prevViz.destroy(); sfxVizByHost.delete(host); }
  host.innerHTML = '';
  host.dataset.key = key;
  if (!ass || !def) { host.textContent = 'loading…'; return; }
  const makeViz = SFX_VIZ[ass.effect];
  if (makeViz) {
    const viz = makeViz({
      controls: () => ass.values,
      getNow: () => globalThis.strudelMirror?.repl?.scheduler?.now?.() ?? 0,
      isPlaying: () => true,
    });
    host.appendChild(viz.el);
    sfxVizByHost.set(host, viz);
  }
  const groups = new Map();
  for (const p of def.params) {
    if (p.type === 'cv') continue;
    const g = p.group || 'Main';
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(p);
  }
  for (const [gname, ps] of groups) {
    const fs = document.createElement('fieldset');
    fs.className = 'sfx-group';
    const leg = document.createElement('legend');
    leg.textContent = gname;
    fs.append(leg);
    for (const p of ps) {
      const isKnob = p.type !== 'switch';
      const row = document.createElement('div');
      row.className = 'sfx-row' + (isKnob ? ' has-mod' : '');
      const lab = document.createElement('label');
      lab.textContent = p.label || p.name;
      lab.title = p.hint ? `${p.name} — ${p.hint}` : p.name;
      const tempoBpm = isKnob && def.tempo && def.tempo.bpm === p.name ? tempoTarget(ass, def) : null;
      const cur = paramClamp(p, tempoBpm && tempoBpm.source === 'track' ? tempoBpm.value : (ass.values[p.name] ?? p.default));
      const out = document.createElement('output');
      let input;
      if (p.type === 'switch') {
        input = document.createElement('select');
        (p.options || []).forEach((optLabel, i) => {
          const opt = document.createElement('option');
          opt.value = String(i);
          opt.textContent = optLabel;
          input.append(opt);
        });
        input.value = String(cur);
        out.textContent = '';
        input.addEventListener('change', () => setParam(key, p.name, paramClamp(p, +input.value)));
      } else {
        input = document.createElement('input');
        input.type = 'range';
        input.min = '0'; input.max = '1000'; input.step = '1';
        input.value = String(valueToMap(p, cur));
        out.textContent = fmt(p, cur);
        input.addEventListener('input', () => {
          const v = mapToValue(p, +input.value);
          out.textContent = fmt(p, v);
          setParam(key, p.name, v);
        });
        if (tempoBpm && tempoBpm.source === 'track') {
          input.disabled = true;
          input.title = 'follows the track tempo';
        }
      }
      if (isKnob) {
        const mod = ass.mods?.[p.name];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sfx-mod-btn' + (mod ? (mod.bypass ? ' bypass' : ' on') : '');
        btn.textContent = mod ? '∿' : 'M';
        btn.title = mod
          ? `mod: ${mod.wave}, ${mod.mode === 'hz' ? mod.rate + ' Hz' : mod.rate + ' bars'}, ${mod.amode === 'to' ? `to ${mod.to}` : mod.amode === 'mul' ? `x${mod.factor}` : `depth ${mod.depth}`}${mod.bypass ? ' (bypassed)' : ''}`
          : 'add LFO modulation';
        btn.addEventListener('click', (e) => {
          e.preventDefault(); e.stopPropagation();
          ass.mods ||= {};
          ass._modOpen ||= new Set();
          if (ass.mods[p.name]) {
            delete ass.mods[p.name];
            ass._modOpen.delete(p.name);
          } else {
            ass.mods[p.name] = normalizeMod({ wave: 'sine', mode: 'bars', rate: 4, depth: 0.25 });
            ass._modOpen.add(p.name);
          }
          applyMods(ass);
          rerenderControls(key);
        });
        row.append(lab, input, out, btn);
      } else {
        row.append(lab, input, out);
      }
      fs.append(row);
      if (isKnob && ass.mods?.[p.name] && ass._modOpen?.has(p.name)) {
        fs.append(buildModRow(key, ass, p, normalizeMod(ass.mods[p.name])));
      }
    }
    host.append(fs);
  }
}

const isAssBypassed = (a) => !!(a.bypass || ownerOfAss(a)?.bypass);

function chainTitle(target) {
  return slotsOfTarget(target).map((a) => {
    const t = schema?.[a.effect]?.title || a.effect;
    return isAssBypassed(a) ? `${t} (bypass)` : t;
  }).join(' + ');
}

function syncBadges() {
  for (const btn of document.querySelectorAll('.sfx-btn[data-sfx-key]')) {
    const key = btn.dataset.sfxKey;
    const slots = slotsOfTarget(key);
    btn.classList.toggle('on', slots.some((a) => !isAssBypassed(a)));
    btn.title = slots.length ? `SFX: ${chainTitle(key)}` : 'add a WASM SFX';
  }
  const mb = $('sfxMasterBtn');
  if (mb) {
    const slots = slotsOfTarget('master');
    mb.classList.toggle('on', slots.some((a) => !isAssBypassed(a)));
    mb.title = slots.length ? `Master SFX: ${chainTitle('master')}` : 'add a WASM SFX to the master';
  }
  for (const b of document.querySelectorAll('.sfx-badge[data-sfx-key]')) {
    const key = b.dataset.sfxKey;
    const slots = slotsOfTarget(key);
    b.hidden = !slots.length;
    b.textContent = slots.length ? `FX: ${chainTitle(key)}` : '';
  }
  const mbBadge = $('sfxMasterBadge');
  if (mbBadge) {
    const slots = slotsOfTarget('master');
    mbBadge.hidden = !slots.length;
    mbBadge.textContent = slots.length ? `FX: ${chainTitle('master')}` : '';
  }
}

function decorateInstrumentButtons() {
  for (const row of document.querySelectorAll('details.inst[data-inst]')) {
    const key = row.dataset.inst;
    const summary = row.querySelector(':scope > summary');
    if (!summary) continue;
    if (!summary.querySelector('.sfx-btn[data-sfx-key="' + CSS.escape(key) + '"]')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sfx-btn';
      btn.dataset.sfxKey = key;
      btn.textContent = 'SFX';
      btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openSfxMenu(btn, key); });
      summary.appendChild(btn);
      const badge = document.createElement('span');
      badge.className = 'sfx-badge';
      badge.dataset.sfxKey = key;
      badge.hidden = true;
      summary.appendChild(badge);
    }
  }
}

function moveSlot(key, dir) {
  const ass = assignments.get(key);
  if (!ass || ass.shareKey) return;
  const own = slotsOfTarget(ass.target).filter((a) => !a.shareKey);
  moveSlotTo(key, own.indexOf(ass) + dir);
}

function moveSlotTo(key, toIdx) {
  const ass = assignments.get(key);
  if (!ass || ass.shareKey) return;
  const all = slotsOfTarget(ass.target);
  const own = all.filter((a) => !a.shareKey);
  const from = own.indexOf(ass);
  if (from < 0 || toIdx < 0 || toIdx >= own.length || toIdx === from) return;
  const [moved] = own.splice(from, 1);
  own.splice(toIdx, 0, moved);
  own.forEach((a, i) => { a.order = i; });
  const linked = all.find((a) => a.shareKey);
  if (linked) linked.order = own.length;
  chainOrder.set(ass.target, own.map((a) => a.effect));
  renumberTarget(ass.target);
  routeAllTargets();
  listDirty = true;
  refreshSfxUi();
  schedulePersist(true);
}

// Re-apply the manual order after a track re-eval reset the orders.
function applyChainOrder(target) {
  const pref = chainOrder.get(target);
  if (!pref?.length) return;
  const all = slotsOfTarget(target);
  const own = all.filter((a) => !a.shareKey);
  if (own.length < 2) return;
  const rank = new Map(pref.map((e, i) => [e, i]));
  own.sort((a, b) => (rank.has(a.effect) ? rank.get(a.effect) : 1e6)
    - (rank.has(b.effect) ? rank.get(b.effect) : 1e6) || a.order - b.order);
  own.forEach((a, i) => { a.order = i; });
  const linked = all.find((a) => a.shareKey);
  if (linked) linked.order = own.length;
}

function renderSfxList() {
  const panel = $('sfxPanel');
  const list = $('sfxList');
  if (!panel || !list) return;
  const any = assignments.size > 0;
  panel.hidden = !any;
  if (!any) { list.innerHTML = ''; return; }
  list.innerHTML = '';
  const targets = [];
  for (const a of assignments.values()) if (!targets.includes(a.target)) targets.push(a.target);
  for (const target of targets) {
    const slots = slotsOfTarget(target);
    slots.forEach((ass, idx) => {
      const key = ass.key;
      const item = document.createElement('details');
      item.className = 'sfx-item';
      item.dataset.sfxKey = key;
      item.open = true;
      const sum = document.createElement('summary');
      const nm = document.createElement('span');
      nm.className = 'sfx-nm';
      const prefix = slots.length > 1 ? `${idx + 1}. ` : '';
      const owner = ownerOfAss(ass);
      const sharedNote = ass.shareKey && owner ? ` · shared with ${targetLabel(owner.target)}` : '';
      nm.textContent = `${prefix}${schema?.[ass.effect]?.title || ass.effect} → ${targetLabel(target)}${sharedNote}`;
      const bypassLab = document.createElement('label');
      bypassLab.className = 'sfx-bypass';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!ass.bypass;
      cb.addEventListener('change', (e) => {
        e.stopPropagation();
        ass.bypass = cb.checked;
        routeAllTargets();
        syncBadges();
        schedulePersist(true);
      });
      cb.addEventListener('click', (e) => e.stopPropagation());
      bypassLab.append(cb, document.createTextNode('bypass'));
      const move = (text, dir, title) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'sfx-pop sfx-move';
        b.textContent = text;
        b.title = title;
        b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); moveSlot(key, dir); });
        return b;
      };
      const pop = document.createElement('button');
      pop.type = 'button';
      pop.className = 'sfx-pop';
      pop.textContent = '↗';
      pop.title = ass.shareKey ? 'open shared controls' : 'open in a popup';
      pop.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openSfxPopup(ass.shareKey || key);
      });
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'sfx-del';
      del.textContent = '×';
      del.title = ass.shareKey ? 'disconnect from shared SFX' : 'remove SFX';
      del.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!ass.shareKey) {
          const title = schema?.[ass.effect]?.title || ass.effect;
          const gone = await confirmAction({
            title: 'Remove SFX?',
            text: `Remove ${title} from ${targetLabel(target)}?`,
            ok: 'Remove',
          });
          if (!gone) return;
        }
        removeSfx(key);
      });
      sum.append(nm, bypassLab);
      // Drag the summary to reorder the chain (the order drives the routing).
      sum.draggable = !ass.shareKey;
      sum.addEventListener('dragstart', (e) => {
        if (ass.shareKey) return;
        e.dataTransfer?.setData('text/plain', key);
        if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
        item.classList.add('dragging');
      });
      sum.addEventListener('dragend', () => item.classList.remove('dragging'));
      sum.addEventListener('dragover', (e) => {
        if (ass.shareKey) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        item.classList.add('drop-target');
      });
      sum.addEventListener('dragleave', () => item.classList.remove('drop-target'));
      sum.addEventListener('drop', (e) => {
        e.preventDefault();
        item.classList.remove('drop-target');
        const fromKey = e.dataTransfer?.getData('text/plain');
        if (!fromKey || fromKey === key) return;
        const src = assignments.get(fromKey);
        if (!src || src.target !== ass.target) return;
        const own = slotsOfTarget(ass.target).filter((a) => !a.shareKey);
        moveSlotTo(fromKey, own.indexOf(ass));
      });
      const ownSlots = slots.filter((a) => !a.shareKey);
      const ownIdx = ownSlots.indexOf(ass);
      if (!ass.shareKey && ownSlots.length > 1) {
        if (ownIdx > 0) sum.append(move('↑', -1, 'move earlier in chain'));
        if (ownIdx < ownSlots.length - 1) sum.append(move('↓', 1, 'move later in chain'));
      }
      sum.append(pop, del);
      const ctl = document.createElement('div');
      ctl.className = 'sfx-ctl';
      if (ass.shareKey) {
        const note = document.createElement('div');
        note.className = 'sfx-shared-note';
        note.textContent = owner
          ? `Shared instance — controls live on ${targetLabel(owner.target)} (open ↗ there).`
          : 'Shared instance — waiting for the owning slot.';
        ctl.appendChild(note);
      } else {
        buildControls(key, ctl);
      }
      item.append(sum, ctl);
      list.append(item);
    });
  }
}

export function refreshSfxUi() {
  if (!waRef) return;
  decorateInstrumentButtons();
  if (listDirty) { listDirty = false; renderSfxList(); }
  const panel = $('sfxPanel');
  if (panel) panel.hidden = assignments.size === 0;
  syncBadges();
}

function closeMenu() {
  const menu = $('sfxMenu');
  if (menu) menu.hidden = true;
  menuFor = null;
}

function closeSharePopup() {
  const ov = $('sfxSharePopup');
  if (ov) ov.hidden = true;
}

function openSharePopup(target, effect, chosen, existing) {
  const ov = $('sfxSharePopup');
  const title = $('sfxShareTitle');
  const text = $('sfxShareText');
  const actions = $('sfxShareActions');
  if (!ov || !title || !text || !actions) return;
  const titleStr = schema?.[effect]?.title || effect;
  const ownerLabel = targetLabel(chosen.target);
  const more = existing.length > 1 ? ` (and ${existing.length - 1} more cop${existing.length > 2 ? 'ies' : 'y'})` : '';
  const linkedOnTarget = target !== 'master' ? slotsOfTarget(target).find((a) => a.shareKey) : null;
  title.textContent = `${titleStr} already exists`;
  text.innerHTML = '';
  const addText = (chunk) => {
    if (typeof chunk === 'string') text.append(document.createTextNode(chunk));
    else text.append(chunk);
  };
  const strong = (t) => { const b = document.createElement('b'); b.textContent = t; return b; };
  const addBtn = (label, fn, primary = false) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sfx-share-btn' + (primary ? ' primary' : '');
    b.textContent = label;
    b.addEventListener('click', () => { closeSharePopup(); fn(); });
    actions.append(b);
  };
  actions.innerHTML = '';
  if (target === 'master') {
    addText('An instance of ');
    addText(strong(titleStr));
    addText(' already exists on ');
    addText(strong(ownerLabel));
    addText(`${more}. A master effect cannot share an instrument instance — create a second copy for the master chain.`);
    addBtn('Create a second copy', () => { void activate(target, effect); }, true);
    addBtn('Cancel', () => {});
  } else if (chosen.target === 'master') {
    addText(strong(titleStr));
    addText(' already exists on ');
    addText(strong('Master'));
    addText(`${more} and processes every instrument. Use the existing master effect, or add a second copy on this instrument.`);
    addBtn('Use existing master SFX', () => {}, true);
    addBtn('Create a second copy', () => { void activate(target, effect); });
    addBtn('Cancel', () => {});
  } else {
    addText(strong(titleStr));
    addText(' already exists on ');
    addText(strong(ownerLabel));
    addText(`${more}. Connect this instrument to the same instance (one DSP node, no extra CPU), or create a second copy.`);
    if (linkedOnTarget && linkedOnTarget.effect !== effect) {
      const oldTitle = schema?.[linkedOnTarget.effect]?.title || linkedOnTarget.effect;
      addText(` Connecting replaces the current shared ${oldTitle} link on this instrument.`);
    }
    addBtn('Connect to existing (shared)', () => { linkSfx(target, chosen.key); }, true);
    addBtn('Create a second copy', () => { void activate(target, effect); });
    addBtn('Cancel', () => {});
  }
  ov.hidden = false;
}

function chooseEffect(target, effect) {
  const existing = [...assignments.values()].filter((a) => !a.shareKey && a.effect === effect && a.target !== target);
  if (!existing.length) { void activate(target, effect); return; }
  let chosen = existing[0];
  if (target !== 'master') chosen = existing.find((a) => a.target !== 'master') || existing[0];
  openSharePopup(target, effect, chosen, existing);
}

function openSfxMenu(anchor, key) {
  menuFor = key;
  const menu = $('sfxMenu');
  if (!menu) return;
  menu.innerHTML = '';
  menu.hidden = false;
  menu.style.left = '0px'; menu.style.top = '0px';
  ensureLoader().then(() => {
    if (menuFor !== key) return;
    menu.innerHTML = '';
    const head = document.createElement('div');
    head.className = 'sfx-menu-head';
    head.textContent = 'WASM effects';
    menu.append(head);
    const targetSlots = slotsOfTarget(key);
    const used = new Set(targetSlots.map((a) => a.effect));
    for (const [groupTitle, names] of EFFECT_GROUPS) {
      const gh = document.createElement('div');
      gh.className = 'sfx-menu-head sfx-menu-group';
      gh.textContent = groupTitle;
      menu.append(gh);
      for (const name of names) {
        const def = schema?.[name];
        if (!def) continue;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'sfx-menu-item';
        const present = used.has(name);
        const linked = present && targetSlots.some((a) => a.effect === name && a.shareKey);
        b.textContent = `${present ? '✓ ' : '+ '}${def.title || name}`;
        b.title = present ? (linked ? 'already in this chain (shared instance)' : 'already in this chain') : (def.description || '');
        b.addEventListener('click', () => {
          closeMenu();
          if (!present) chooseEffect(key, name);
        });
        menu.append(b);
      }
    }
    const rect = anchor.getBoundingClientRect();
    const w = menu.offsetWidth || 180;
    const left = Math.min(window.innerWidth - w - 8, Math.max(8, rect.left));
    const top = Math.min(window.innerHeight - (menu.offsetHeight || 80) - 8, rect.bottom + 4);
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
  }).catch((e) => {
    console.warn('[sfx] menu load failed', e);
  });
}

function closeSfxPopup() {
  const ov = $('sfxPopup');
  if (ov) ov.hidden = true;
  popupKey = null;
  listDirty = true;
  refreshSfxUi();
}

function openSfxPopup(key) {
  const ov = $('sfxPopup');
  const body = $('sfxPopupBody');
  const title = $('sfxPopupTitle');
  if (!ov || !body || !title) return;
  const ass = assignments.get(key);
  if (!ass) return;
  popupKey = key;
  title.textContent = `${schema?.[ass.effect]?.title || ass.effect} → ${targetLabel(ass.target)}`;
  buildControls(key, body);
  ov.hidden = false;
}

function ensureShell() {
  if (sfxUiBuilt) return;
  sfxUiBuilt = true;
  const masterBtn = $('sfxMasterBtn');
  if (masterBtn) masterBtn.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    openSfxMenu(masterBtn, 'master');
  });

  // Draggable SFX height: the mixer column is a flex column, so #mixlist
  // (flex: 1) shrinks and grows in step with this panel.
  const sfxPanel = $('sfxPanel');
  const grip = $('sfxResize');
  if (sfxPanel && grip) {
    const KEY = 'strudex:sfxHeight';
    const bounds = () => {
      const col = sfxPanel.parentElement;
      const colH = col?.clientHeight || window.innerHeight;
      const mix = document.getElementById('mixlist');
      let others = 0;
      if (col) {
        for (const c of col.children) {
          if (c === sfxPanel || c === mix) continue;
          others += c.getBoundingClientRect().height;
        }
      }
      return { min: 64, max: Math.max(96, colH - others - 80) };
    };
    const setH = (h) => {
      const { min, max } = bounds();
      const v = clamp(h, min, max);
      sfxPanel.style.maxHeight = 'none';
      sfxPanel.style.height = v + 'px';
      return v;
    };
    const saved = Number(localStorage.getItem(KEY));
    if (saved > 0) setH(saved);
    window.addEventListener('resize', () => {
      if (sfxPanel.style.height) setH(parseFloat(sfxPanel.style.height));
    });
    grip.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const startY = e.clientY;
      const startH = sfxPanel.getBoundingClientRect().height;
      grip.classList.add('dragging');
      try { grip.setPointerCapture?.(e.pointerId); } catch {}
      const move = (ev) => setH(startH - (ev.clientY - startY));
      const up = () => {
        grip.classList.remove('dragging');
        grip.removeEventListener('pointermove', move);
        grip.removeEventListener('pointerup', up);
        grip.removeEventListener('pointercancel', up);
        try { localStorage.setItem(KEY, String(Math.round(sfxPanel.getBoundingClientRect().height))); } catch {}
      };
      grip.addEventListener('pointermove', move);
      grip.addEventListener('pointerup', up);
      grip.addEventListener('pointercancel', up);
    });
  }
  let menu = $('sfxMenu');
  if (!menu) {
    menu = document.createElement('div');
    menu.id = 'sfxMenu';
    menu.className = 'sfx-menu';
    menu.hidden = true;
    document.body.appendChild(menu);
  }
  let popup = $('sfxPopup');
  if (!popup) {
    popup = document.createElement('div');
    popup.id = 'sfxPopup';
    popup.hidden = true;
    popup.innerHTML = `<div class="sfx-pop-box" role="dialog" aria-modal="true"><div class="sfx-pop-head"><span id="sfxPopupTitle"></span>${closeButtonHTML({ id: 'sfxPopupClose', label: 'close' })}</div><div id="sfxPopupBody" class="sfx-pop-body"></div></div>`;
    document.body.appendChild(popup);
  }
  let sharePopup = $('sfxSharePopup');
  if (!sharePopup) {
    sharePopup = document.createElement('div');
    sharePopup.id = 'sfxSharePopup';
    sharePopup.hidden = true;
    sharePopup.innerHTML = '<div class="sfx-share-box" role="dialog" aria-modal="true"><div class="sfx-share-title" id="sfxShareTitle"></div><div class="sfx-share-text" id="sfxShareText"></div><div class="sfx-share-actions" id="sfxShareActions"></div></div>';
    document.body.appendChild(sharePopup);
  }
  $('sfxPopupClose')?.addEventListener('click', closeSfxPopup);
  popup.addEventListener('click', (e) => { if (e.target === popup) closeSfxPopup(); });
  sharePopup.addEventListener('click', (e) => { if (e.target === sharePopup) closeSharePopup(); });
  document.addEventListener('click', (e) => {
    const menu = $('sfxMenu');
    if (!menu || menu.hidden) return;
    if (menu.contains(e.target) || (e.target.closest?.('.sfx-btn'))) return;
    closeMenu();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const share = $('sfxSharePopup');
    if (share && !share.hidden) { closeSharePopup(); return; }
    const menu = $('sfxMenu');
    if (menu && !menu.hidden) { closeMenu(); return; }
    const popup = $('sfxPopup');
    if (popup && !popup.hidden) closeSfxPopup();
  });
}

export function initWasmSfx({ wa, core, bridge, getAutomation, writeSfx }) {
  waRef = wa;
  coreRef = core;
  bridgeRef = bridge;
  getAutomationFn = typeof getAutomation === 'function' ? getAutomation : null;
  persistFn = typeof writeSfx === 'function' ? writeSfx : null;
  ensureShell();
  refreshSfxUi();
  ensureLoader().then(() => refreshSfxUi()).catch((e) => {
    sysBanner('loader error: ' + e.message);
    console.warn('[sfx] loader failed', e);
  });
}
