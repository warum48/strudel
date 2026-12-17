// Per-instrument and master SFX with WASM effects from instruments/wasm/strudex-wasm.
// Clouds / Parasites Monsoon / Glitch Master record and process their input live.
//
// Routing:
//   master  : panel masterChain maps sources into preEq; SFX inserts the effect
//             between preEq and eqIn (EAX chain), so every source is affected.
//   instrument: haps of that instrument get their `.orbit` rewritten (in
//             panel.js -> meteredOutput) to a private orbit; the orbit's output
//             node is tapped into this effect instance before the master bus.
import { $ } from '/web/dom.js';

const LOADER_URL = '/instruments/wasm/strudex-wasm/dist/strudex-dsp.js';
const EFFECTS = ['clouds', 'monsoon', 'glitch', 'superverb', 'shimmer'];

let waRef = null;
let coreRef = null;
let bridgeRef = null;
let loader = null;
let schema = null;
let chain = null;
let controller = null;
let ctxSeen = null;

const assignments = new Map(); // key ('master' | 'group.inst') -> { key, effect, orbit, bypass, values, label }
const instances = new Map(); // key -> { api, ctx }
const orbitOwners = new Map(); // orbit -> key
let nextOrbit = 40;
let menuFor = null;
let popupKey = null;
let listDirty = true;
let sfxUiBuilt = false;
let getAutomationFn = null;
let trackSfxRaw = {};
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
  let rate = Number(m?.rate);
  if (!Number.isFinite(rate) || rate <= 0) rate = mode === 'hz' ? 0.2 : 4;
  let depth = Number(m?.depth);
  if (!Number.isFinite(depth)) depth = 0.25;
  depth = Math.max(0, Math.min(1, depth));
  return { wave, mode, rate, depth };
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
  const row = document.querySelector(`#tonelist details.inst[data-inst="${CSS.escape(key)}"]`);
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
    const gain = ctx.createGain();
    gain.gain.value = spec.depth * (p.max - p.min) * 0.5;
    let src = null;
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
      ass._modAudio.set(pname, { src, gain });
    } catch {
      safe(() => src?.disconnect());
      safe(() => gain.disconnect());
    }
  }
}

function allocOrbit(key) {
  const o = nextOrbit++;
  orbitOwners.set(o, key);
  return o;
}

function routeMaster() {
  if (!chain) return;
  const ass = assignments.get('master');
  const inst = instances.get('master');
  const active = !!(ass && !ass.bypass && inst?.api && inst.ctx === chain.ctx);
  safe(() => chain.preEq.disconnect());
  safe(() => inst?.api.node.disconnect());
  if (active) {
    chain.preEq.connect(inst.api.node);
    inst.api.node.connect(chain.eqIn);
  } else {
    chain.preEq.connect(chain.eqIn);
  }
}

function routeOrbit(orbit) {
  if (orbit == null) return;
  const ctrl = controller || chain?.controller;
  if (!ctrl) return;
  const node = ctrl.nodes?.[orbit];
  const dest = ctrl.output?.destinationGain;
  if (!node || !dest) return;
  const key = orbitOwners.get(orbit);
  const ass = key ? assignments.get(key) : null;
  const inst = key ? instances.get(key) : null;
  const active = !!(ass && !ass.bypass && inst?.api && inst.ctx === chain?.ctx);
  safe(() => node.output.disconnect());
  if (active) {
    safe(() => inst.api.node.disconnect());
    node.output.connect(inst.api.node);
    inst.api.node.connect(dest);
  } else {
    if (inst?.api) safe(() => inst.api.node.disconnect());
    node.output.connect(dest);
  }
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

async function ensureModuleFor(key) {
  const ass = assignments.get(key);
  if (!ass) return;
  await ensureLoader();
  if (!chain?.ctx) return;
  const ctx = chain.ctx;
  const existing = instances.get(key);
  if (existing && existing.ctx === ctx) { applyValues(ass, existing.api); applyMods(ass); return existing; }
  if (existing) safe(() => existing.api.dispose());
  try {
    const api = await ensureLoader().then((l) => l.createModule(ctx, ass.effect));
    if (chain?.ctx !== ctx || !assignments.has(key)) { safe(() => api.dispose()); return null; }
    const inst = { api, ctx };
    instances.set(key, inst);
    applyValues(ass, api);
    applyMods(ass);
    if (key === 'master') routeMaster(); else routeOrbit(ass.orbit);
    return inst;
  } catch (e) {
    console.warn('[sfx] init failed', e);
    return null;
  }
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
  // keep the master route consistent with the new chain (bypass when no SFX)
  routeMaster();
  for (const ass of assignments.values()) {
    if (ass.key === 'master') void ensureModuleFor('master');
    else {
      routeOrbit(ass.orbit);
      void ensureModuleFor(ass.key);
    }
  }
}

export function sfxOrbitFor(ids) {
  if (!ids?.length) return null;
  for (const id of ids) {
    const ass = assignments.get(id);
    if (ass && EFFECTS.includes(ass.effect) && !ass.bypass) {
      if (ass.orbit == null) ass.orbit = allocOrbit(id);
      return ass.orbit;
    }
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

function applyTrackSpecs() {
  const specs = trackSfxRaw || {};
  const wanted = new Set(Object.keys(specs));
  for (const [key, ass] of [...assignments]) {
    if (ass.source === 'track' && !wanted.has(key)) {
      clearMods(ass);
      removeSfx(key);
    }
  }
  for (const [key, raw] of Object.entries(specs)) {
    if (!raw || typeof raw !== 'object') continue;
    const effect = typeof raw.effect === 'string' ? raw.effect : 'clouds';
    if (!EFFECTS.includes(effect)) continue;
    let ass = assignments.get(key);
    if (!ass) {
      ass = {
        key, effect,
        orbit: key === 'master' ? null : allocOrbit(key),
        bypass: false, values: {}, label: targetLabel(key), source: 'track', mods: {},
      };
      assignments.set(key, ass);
    } else {
      if (ass.effect !== effect) {
        clearMods(ass);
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
      if (key !== 'master' && ass.orbit == null) ass.orbit = allocOrbit(key);
      if (key === 'master' && ass.orbit != null) { orbitOwners.delete(ass.orbit); ass.orbit = null; }
    }
    ass.bypass = !!raw.bypass;
    ass.trackRaw = raw;
    applyRawToAss(ass, raw);
    const inst = instances.get(key);
    if (inst?.api && inst.ctx === chain?.ctx) {
      applyValues(ass, inst.api);
      applyMods(ass);
      if (key === 'master') routeMaster(); else routeOrbit(ass.orbit);
    } else if (chain?.ctx) {
      void ensureModuleFor(key);
    }
  }
}

// Track declares: const UI = { sfx: { master: { effect:'monsoon', mode:0, ... }, 'keys.voice': {...} } }
export function syncTrackSfx(ui) {
  trackSfxRaw = (ui && typeof ui.sfx === 'object' && ui.sfx) || {};
  applyTrackSpecs();
  listDirty = true;
  refreshSfxUi();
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

async function activate(key, effect) {
  if (assignments.has(key)) return;
  const label = targetLabel(key);
  const ass = {
    key,
    effect,
    orbit: key === 'master' ? null : allocOrbit(key),
    bypass: false,
    values: defaultsFor(effect),
    label,
  };
  assignments.set(key, ass);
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
    routeMaster();
    for (const a of assignments.values()) if (a.key !== 'master') routeOrbit(a.orbit);
    sysBanner('');
  } catch (e) {
    sysBanner('audio error: ' + e.message);
    console.warn('[sfx] activate failed', e);
  }
}

function removeSfx(key) {
  const ass = assignments.get(key);
  if (!ass) return;
  clearMods(ass);
  assignments.delete(key);
  if (key === 'master') {
    routeMaster();
  } else if (ass.orbit != null) {
    orbitOwners.delete(ass.orbit);
    routeOrbit(ass.orbit);
  }
  const inst = instances.get(key);
  if (inst) {
    safe(() => inst.api.node.disconnect());
    safe(() => inst.api.dispose());
    instances.delete(key);
  }
  if (popupKey === key) closeSfxPopup();
  listDirty = true;
  refreshSfxUi();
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
  const depth = document.createElement('input');
  depth.type = 'number'; depth.step = '0.05'; depth.min = '0'; depth.max = '1'; depth.value = String(spec.depth);
  depth.className = 'sfx-mod-num'; depth.title = 'mod depth (fraction of parameter range)';
  const rm = document.createElement('button');
  rm.type = 'button'; rm.textContent = '×'; rm.className = 'sfx-mod-off'; rm.title = 'remove modulation';
  const upd = (patch) => {
    const cur = ass.mods?.[p.name] || spec;
    ass.mods ||= {};
    ass.mods[p.name] = normalizeMod({ ...cur, ...patch });
    applyMods(ass);
    const btn = wrap.previousElementSibling?.querySelector?.('.sfx-mod-btn');
    if (btn) btn.classList.add('on');
  };
  wave.addEventListener('change', () => upd({ wave: wave.value }));
  mode.addEventListener('change', () => upd({ mode: mode.value }));
  rate.addEventListener('change', () => upd({ rate: Number(rate.value) }));
  depth.addEventListener('change', () => upd({ depth: Number(depth.value) }));
  rm.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (ass.mods) delete ass.mods[p.name];
    (ass._modOpen ||= new Set()).delete(p.name);
    applyMods(ass);
    rerenderControls(key);
  });
  wrap.append(lbl, wave, mode, rate, depth, rm);
  return wrap;
}

function buildControls(key, host) {
  const ass = assignments.get(key);
  const def = schema?.[ass?.effect];
  host.innerHTML = '';
  host.dataset.key = key;
  if (!ass || !def) { host.textContent = 'loading…'; return; }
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
        btn.className = 'sfx-mod-btn' + (mod ? ' on' : '');
        btn.textContent = mod ? '∿' : 'M';
        btn.title = mod
          ? `mod: ${mod.wave}, ${mod.mode === 'hz' ? mod.rate + ' Hz' : mod.rate + ' bars'}, depth ${mod.depth}`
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

function syncBadges() {
  for (const btn of document.querySelectorAll('.sfx-btn[data-sfx-key]')) {
    const key = btn.dataset.sfxKey;
    const ass = assignments.get(key);
    const active = !!ass && !ass.bypass;
    btn.classList.toggle('on', active);
    btn.title = ass ? `SFX: ${schema?.[ass.effect]?.title || ass.effect}${ass.bypass ? ' (bypass)' : ''}` : 'add a WASM SFX';
  }
  const mb = $('sfxMasterBtn');
  if (mb) {
    const ass = assignments.get('master');
    const active = !!ass && !ass.bypass;
    mb.classList.toggle('on', active);
    mb.title = ass ? `Master SFX: ${schema?.[ass.effect]?.title || ass.effect}${ass.bypass ? ' (bypass)' : ''}` : 'add a WASM SFX to the master';
  }
  for (const b of document.querySelectorAll('.sfx-badge[data-sfx-key]')) {
    const ass = assignments.get(b.dataset.sfxKey);
    const on = !!ass;
    b.hidden = !on;
    b.textContent = on ? `FX: ${schema?.[ass.effect]?.title || ass.effect}${ass.bypass ? ' (bypass)' : ''}` : '';
  }
  const mbBadge = $('sfxMasterBadge');
  if (mbBadge) {
    const ass = assignments.get('master');
    mbBadge.hidden = !ass;
    mbBadge.textContent = ass ? `FX: ${schema?.[ass.effect]?.title || ass.effect}${ass.bypass ? ' (bypass)' : ''}` : '';
  }
}

function decorateInstrumentButtons() {
  for (const row of document.querySelectorAll('#tonelist details.inst[data-inst]')) {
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

function renderSfxList() {
  const panel = $('sfxPanel');
  const list = $('sfxList');
  if (!panel || !list) return;
  const any = assignments.size > 0;
  panel.hidden = !any;
  if (!any) { list.innerHTML = ''; return; }
  list.innerHTML = '';
  for (const ass of assignments.values()) {
    const key = ass.key;
    const item = document.createElement('details');
    item.className = 'sfx-item';
    item.dataset.sfxKey = key;
    item.open = true;
    const sum = document.createElement('summary');
    const nm = document.createElement('span');
    nm.className = 'sfx-nm';
    nm.textContent = `${schema?.[ass.effect]?.title || ass.effect} → ${targetLabel(key)}`;
    const bypassLab = document.createElement('label');
    bypassLab.className = 'sfx-bypass';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !!ass.bypass;
    cb.addEventListener('change', (e) => {
      e.stopPropagation();
      ass.bypass = cb.checked;
      if (key === 'master') routeMaster(); else routeOrbit(ass.orbit);
      syncBadges();
    });
    cb.addEventListener('click', (e) => e.stopPropagation());
    bypassLab.append(cb, document.createTextNode('bypass'));
    const pop = document.createElement('button');
    pop.type = 'button';
    pop.className = 'sfx-pop';
    pop.textContent = '↗';
    pop.title = 'open in a popup';
    pop.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openSfxPopup(key); });
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'sfx-del';
    del.textContent = '×';
    del.title = 'remove SFX';
    del.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); removeSfx(key); });
    sum.append(nm, bypassLab, pop, del);
    const ctl = document.createElement('div');
    ctl.className = 'sfx-ctl';
    buildControls(key, ctl);
    item.append(sum, ctl);
    list.append(item);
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
    for (const name of EFFECTS) {
      const def = schema?.[name];
      if (!def) continue;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sfx-menu-item';
      const active = assignments.get(key)?.effect === name;
      b.textContent = `${active ? '✓ ' : ''}${def.title || name}`;
      b.title = def.description || '';
      b.addEventListener('click', () => {
        closeMenu();
        if (!active) activate(key, name);
      });
      menu.append(b);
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
  title.textContent = `${schema?.[ass.effect]?.title || ass.effect} → ${targetLabel(key)}`;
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
    popup.innerHTML = '<div class="sfx-pop-box" role="dialog" aria-modal="true"><div class="sfx-pop-head"><span id="sfxPopupTitle"></span><button type="button" id="sfxPopupClose" aria-label="close">×</button></div><div id="sfxPopupBody" class="sfx-pop-body"></div></div>';
    document.body.appendChild(popup);
  }
  $('sfxPopupClose')?.addEventListener('click', closeSfxPopup);
  popup.addEventListener('click', (e) => { if (e.target === popup) closeSfxPopup(); });
  document.addEventListener('click', (e) => {
    const menu = $('sfxMenu');
    if (!menu || menu.hidden) return;
    if (menu.contains(e.target) || (e.target.closest?.('.sfx-btn'))) return;
    closeMenu();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const menu = $('sfxMenu');
    if (menu && !menu.hidden) { closeMenu(); return; }
    const popup = $('sfxPopup');
    if (popup && !popup.hidden) closeSfxPopup();
  });
}

export function initWasmSfx({ wa, core, bridge, getAutomation }) {
  waRef = wa;
  coreRef = core;
  bridgeRef = bridge;
  getAutomationFn = typeof getAutomation === 'function' ? getAutomation : null;
  ensureShell();
  refreshSfxUi();
  ensureLoader().then(() => refreshSfxUi()).catch((e) => {
    sysBanner('loader error: ' + e.message);
    console.warn('[sfx] loader failed', e);
  });
}
