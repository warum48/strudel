// Per-instrument and master SFX with WASM effects from tracks/synthesis/strudex-wasm.
// Clouds records its input and processes it live (grains / WSOLA / loop / spectral).
//
// Routing:
//   master  : panel masterChain maps sources into preEq; SFX inserts Clouds
//             between preEq and eqIn (EAX chain), so every source is affected.
//   instrument: haps of that instrument get their `.orbit` rewritten (in
//             panel.js -> meteredOutput) to a private orbit; the orbit's output
//             node is tapped into this Clouds instance before the master bus.
import { $ } from '/web/dom.js';

const LOADER_URL = '/tracks/synthesis/strudex-wasm/dist/strudex-dsp.js';
const EFFECTS = ['clouds', 'monsoon'];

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
const patchedControllers = new WeakSet();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const safe = (fn) => { try { fn(); } catch {} };

async function ensureLoader() {
  if (loader) return loader;
  loader = await import(LOADER_URL);
  schema = loader.SCHEMA;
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
  const inst = instances.get(key);
  if (inst?.api) safe(() => inst.api.set(pname, value));
}

function applyValues(ass, api) {
  const def = schema?.[ass.effect];
  if (!def) return;
  for (const p of def.params) {
    if (p.type === 'cv') continue;
    safe(() => api.set(p.name, paramClamp(p, ass.values[p.name] ?? p.default)));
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
  if (existing && existing.ctx === ctx) { applyValues(ass, existing.api); return existing; }
  if (existing) safe(() => existing.api.dispose());
  try {
    const api = await ensureLoader().then((l) => l.createModule(ctx, ass.effect));
    if (chain?.ctx !== ctx || !assignments.has(key)) { safe(() => api.dispose()); return null; }
    const inst = { api, ctx };
    instances.set(key, inst);
    applyValues(ass, api);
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

function buildControls(key, host) {
  const ass = assignments.get(key);
  const def = schema?.[ass?.effect];
  host.innerHTML = '';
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
      const row = document.createElement('div');
      row.className = 'sfx-row';
      const lab = document.createElement('label');
      lab.textContent = p.label || p.name;
      lab.title = p.hint ? `${p.name} — ${p.hint}` : p.name;
      const cur = paramClamp(p, ass.values[p.name] ?? p.default);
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
      }
      row.append(lab, input, out);
      fs.append(row);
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

export function initWasmSfx({ wa, core, bridge }) {
  waRef = wa;
  coreRef = core;
  bridgeRef = bridge;
  ensureShell();
  refreshSfxUi();
  ensureLoader().then(() => refreshSfxUi()).catch((e) => {
    sysBanner('loader error: ' + e.message);
    console.warn('[sfx] loader failed', e);
  });
}
