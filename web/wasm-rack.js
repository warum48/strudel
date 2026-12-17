// Panel-only WASM DSP rack: Clouds (live master effect), Braids and Buchla 259
// (monophonic synths) loaded from /instruments/wasm/strudex-wasm/dist/.
// The UI is generated from dist/manifest.json; this file only wires audio
// routing, parameter controls and note keys.
import { $ } from '/web/dom.js';

const LOADER_URL = '/instruments/wasm/strudex-wasm/dist/strudex-dsp.js';
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const KEYS = Array.from({ length: 13 }, (_, i) => 48 + i); // C3..C4
const SYNTHS = ['braids', 'buchla259'];

let bridge = null;
const state = {
  loader: null,
  schema: null,
  ctx: null,
  chain: null,
  modules: {},
  bus: null,
  cloudsOn: false,
  loading: false,
  loadingCtx: null,
  want: false,
  values: {},
  controls: {}, // module -> param -> { el, p, read }
};
let held = null; // { mod, note, btn, pointerId }

const noteName = (n) => `${NOTE_NAMES[n % 12]}${Math.floor(n / 12) - 1}`;

function setStatus(text, err = false) {
  const el = $('wrStatus');
  if (!el) return;
  el.textContent = text;
  el.style.color = err ? 'var(--bad)' : '';
}

function safe(fn) {
  try { fn(); } catch {}
}

async function ensureLoader() {
  if (state.loader) return state.loader;
  state.loader = await import(LOADER_URL);
  state.schema = state.loader.SCHEMA;
  buildUI();
  return state.loader;
}

function mapToValue(p, x) {
  const r = x / 1000;
  let v = p.scale === 'log'
    ? p.min * Math.pow(p.max / p.min, r)
    : p.min + r * (p.max - p.min);
  if (p.step && p.step >= 1) v = Math.round(v);
  else if (p.step) v = Math.round(v / p.step) * p.step;
  return Math.min(p.max, Math.max(p.min, v));
}

function valueToMap(p, v) {
  if (p.scale === 'log') return Math.log(v / p.min) / Math.log(p.max / p.min) * 1000;
  return (v - p.min) / (p.max - p.min) * 1000;
}

function fmt(p, v) {
  const digits = Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2;
  return (p.step >= 1 ? v.toFixed(0) : v.toFixed(digits)) + (p.unit ? ' ' + p.unit : '');
}

function setParamValue(name, p, v) {
  state.values[name][p.name] = v;
  const mod = state.modules[name];
  if (mod) {
    try { mod.set(p.name, v); } catch {}
  }
}

function buildParamControl(name, p) {
  const row = document.createElement('div');
  row.className = 'wr-row';
  const lab = document.createElement('label');
  lab.textContent = p.label || p.name;
  lab.title = p.hint ? `${p.name} — ${p.hint}` : p.name;
  let input, out;
  if (p.type === 'switch') {
    input = document.createElement('select');
    (p.options || []).forEach((label, i) => {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = label;
      input.appendChild(opt);
    });
    input.value = String(Math.round(p.default));
    const def = p.default;
    out = document.createElement('output');
    out.textContent = '';
    input.addEventListener('change', () => setParamValue(name, p, Number(input.value)));
    row.append(lab, input, out);
    state.values[name][p.name] = Number(def);
  } else if (p.type === 'cv') {
    input = document.createElement('span');
    input.textContent = 'CV';
    input.title = 'audio-rate CV input (AudioParam)';
    out = document.createElement('output');
    row.append(lab, input, out);
  } else {
    input = document.createElement('input');
    input.type = 'range';
    input.min = '0';
    input.max = '1000';
    input.step = '1';
    input.value = String(valueToMap(p, p.default));
    out = document.createElement('output');
    out.textContent = fmt(p, p.default);
    input.addEventListener('input', () => {
      const v = mapToValue(p, Number(input.value));
      out.textContent = fmt(p, v);
      setParamValue(name, p, v);
    });
    state.values[name][p.name] = p.default;
    row.append(lab, input, out);
  }
  state.controls[name][p.name] = { el: input, p, out };
  return row;
}

function buildUI() {
  const root = $('wrMods');
  if (!root || root.dataset.built === '1' || !state.schema) return;
  root.dataset.built = '1';
  root.innerHTML = '';
  for (const [name, def] of Object.entries(state.schema)) {
    if (!SYNTHS.includes(name)) continue; // effects live in the SFX panel
    state.values[name] = {};
    state.controls[name] = {};
    const card = document.createElement('div');
    card.className = 'wr-card';
    card.dataset.mod = name;
    const h = document.createElement('h3');
    h.textContent = def.title || name;
    const desc = document.createElement('p');
    desc.className = 'wr-desc';
    desc.textContent = def.description || '';
    card.append(h, desc);

    const actions = document.createElement('div');
    actions.className = 'wr-actions';
    if (SYNTHS.includes(name)) {
      const hint = document.createElement('span');
      hint.className = 'wr-stat';
      hint.textContent = 'mono synth: hold keys in the bar above';
      actions.appendChild(hint);
    }
    if (actions.childNodes.length) card.appendChild(actions);

    const groups = new Map();
    for (const p of def.params) {
      const g = p.group || 'Main';
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(p);
    }
    for (const [gname, ps] of groups) {
      const fs = document.createElement('fieldset');
      fs.className = 'wr-group';
      const leg = document.createElement('legend');
      leg.textContent = gname;
      fs.appendChild(leg);
      for (const p of ps) fs.appendChild(buildParamControl(name, p));
      card.appendChild(fs);
    }
    const meter = document.createElement('div');
    meter.className = 'wr-meter';
    meter.dataset.meter = name;
    card.appendChild(meter);
    root.appendChild(card);
  }
}

function updateMeter(name, meter) {
  const el = document.querySelector(`.wr-meter[data-meter="${name}"]`);
  if (!el) return;
  const parts = [];
  const keys = name === 'clouds' ? ['grains'] : name === 'braids' ? ['env'] : name === 'buchla259' ? ['lpg'] : [];
  for (const k of keys) {
    if (meter[k] == null) continue;
    parts.push(k === 'grains' ? `grains ${meter.grains}` : `${k} ${Number(meter[k]).toFixed(2)}`);
  }
  el.textContent = parts.join('  ·  ');
}

function applyRouting() {
  const c = state.chain;
  if (!c || !state.bus) return;
  safe(() => state.bus.disconnect());
  try { state.bus.connect(c.preEq || c.eqIn); } catch {}
}

async function loadModules(chain) {
  if (state.loading && state.loadingCtx === chain.ctx) return;
  state.loading = true;
  state.loadingCtx = chain.ctx;
  setStatus('loading WASM modules…');
  try {
    await ensureLoader();
    const ctx = chain.ctx;
    const bus = new GainNode(ctx, { gain: 1 });
    const mods = {};
    for (const name of SYNTHS) {
      mods[name] = await state.loader.createModule(ctx, name);
    }
    if (state.chain?.ctx !== ctx) {
      for (const m of Object.values(mods)) safe(() => m.dispose());
      return;
    }
    state.ctx = ctx;
    state.bus = bus;
    state.modules = mods;
    for (const [name, mod] of Object.entries(mods)) {
      mod.onmeter = (meter) => updateMeter(name, meter);
      if (SYNTHS.includes(name)) {
        safe(() => mod.node.connect(bus));
      }
      // apply values the user set while the module was loading
      const vals = state.values[name] || {};
      for (const [param, v] of Object.entries(vals)) {
        if (state.schema[name].params.find((p) => p.name === param && p.type !== 'cv')) {
          safe(() => mod.set(param, v));
        }
      }
    }
    applyRouting();
    setStatus('audio: ready · WASM loaded');
  } catch (e) {
    state.error = String(e?.message || e);
    setStatus(`WASM error: ${state.error}`, true);
  } finally {
    state.loading = false;
  }
}

export function bindWasmAudio(chain) {
  if (!chain || !chain.ctx) return;
  const sameCtx = state.chain && state.chain.ctx === chain.ctx;
  state.chain = chain;
  if (!sameCtx && state.modules && Object.keys(state.modules).length) {
    for (const m of Object.values(state.modules)) safe(() => m.dispose?.());
    state.modules = {};
    state.bus = null;
  }
  if (sameCtx && Object.keys(state.modules).length) {
    applyRouting();
    return;
  }
  if (state.want) loadModules(chain);
}

function releaseHeld() {
  if (!held) return;
  const { mod, note, btn } = held;
  held = null;
  if (btn) btn.classList.remove('down');
  if (mod) {
    const target = mod.name || mod;
    const m = typeof target === 'string' ? state.modules[target] : mod;
    if (m) safe(() => m.noteOff(state.ctx ? state.ctx.currentTime + 0.01 : undefined));
  }
}

function noteOn(note, btn, pointerId) {
  if (held) releaseHeld();
  const target = $('wrTarget')?.value || 'braids';
  const mod = state.modules[target];
  if (!mod || !state.ctx) {
    setStatus('press "Start audio" first', true);
    return;
  }
  try { mod.noteOn(note, 1, state.ctx.currentTime + 0.005); } catch (e) {
    setStatus(`note error: ${e.message}`, true);
    return;
  }
  held = { mod, note, btn, pointerId };
  btn.classList.add('down');
}

function buildKeys() {
  const root = $('wrKeys');
  if (!root) return;
  root.innerHTML = '';
  for (const note of KEYS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = noteName(note);
    b.title = `${noteName(note)} (${note}) — hold to play; release to gate off`;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { b.setPointerCapture?.(e.pointerId); } catch {}
      noteOn(note, b, e.pointerId);
    });
    const up = (e) => {
      if (held && held.btn === b) releaseHeld();
    };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('lostpointercapture', up);
    root.appendChild(b);
  }
}

export function initWasmRack(studioBridge) {
  bridge = studioBridge;
  const root = $('wasmRack');
  if (!root) return;
  buildKeys();
  const start = $('wrAudio');
  start?.addEventListener('click', async () => {
    state.want = true;
    setStatus('starting audio…');
    try {
      const chain = await bridge.ensureAudio?.();
      if (chain) bindWasmAudio(chain);
    } catch (e) {
      setStatus(`audio error: ${e.message}`, true);
    }
  });
  $('wrTarget')?.addEventListener('change', () => releaseHeld());
  window.addEventListener('pointerup', () => { if (held) releaseHeld(); });
  window.addEventListener('blur', () => { if (held) releaseHeld(); });
  // Build the manifest-driven UI right away (no wasm fetched until Start).
  ensureLoader().then(() => {
    if (!Object.keys(state.modules).length) setStatus('audio: off · press "Start audio"');
  }).catch((e) => setStatus(`loader error: ${e.message}`, true));
  document.querySelectorAll('[data-menu-tab="dsp"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.want || Object.keys(state.modules).length) return;
      state.want = true;
      setStatus('starting audio…');
      Promise.resolve(bridge.ensureAudio?.()).then((chain) => {
        if (chain) bindWasmAudio(chain);
      }).catch((e) => setStatus(`audio error: ${e.message}`, true));
    });
  });
}
