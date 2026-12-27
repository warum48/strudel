// Floating TONE windows for instrument sections.
//
// The panel hands us the real `details.inst` node; we move that node into a
// fixed-position window. Nothing is cloned, so its sliders, listeners and grain
// visualizer stay the single source of truth. "fix back" moves it home; the
// panel's own begin/end hooks let open windows survive a full TONE re-render.
//
// Geometry and per-instrument knobs/grain preferences are stored per track in
// sessionStorage. TODO(ui): persist the same settings with saved/exported tracks.

import { clamp } from '/web/dom.js';

const OPEN_CLASS = 'flyout-node';
const Z_BASE = 800; // stay below the intro overlay (z-index 1000)
// 998 keeps every TONE window under the phrase editor (999), which shares
// this band and is meant to sit on top of instrument windows when opened.
const Z_MAX = 998;

let z = Z_BASE;
let scope = 'untitled';
const states = new Map(); // key -> live flyout state
const nodes = new Map(); // key -> { node, label, ... } from the latest render
const prefsCache = new Map(); // key -> { toneStyle?, roundKnobs?, grainViz? }
const TONE_STYLE_ORDER = ['sliders', 'flat', '3d'];
const TONE_STYLE_LABEL = { sliders: 'sliders', flat: 'flat', '3d': '3d' };

const controlTarget = (el) => !!el?.closest?.('button, input, select, textarea, a');

const storageKey = (key, part) =>
  `strudex:flyout:${encodeURIComponent(scope)}:${encodeURIComponent(key)}:${part}`;

function loadPart(key, part) {
  try {
    const raw = sessionStorage.getItem(storageKey(key, part));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function savePart(key, part, data) {
  try {
    sessionStorage.setItem(storageKey(key, part), JSON.stringify(data));
  } catch {}
}

export function setFlyoutScope(next) {
  const value = String(next || 'untitled').replace(/^\/+/, '');
  if (value === scope) return false;
  scope = value;
  prefsCache.clear();
  return true;
}

export function getFlyoutPrefs(key) {
  if (!prefsCache.has(key)) {
    const saved = loadPart(key, 'prefs');
    prefsCache.set(key, saved && typeof saved === 'object' ? saved : null);
  }
  return prefsCache.get(key) || undefined;
}

function setPrefs(key, patch) {
  const next = { ...(getFlyoutPrefs(key) || {}), ...patch };
  prefsCache.set(key, next);
  savePart(key, 'prefs', next);
}

function initialWidth() {
  const tone = document.getElementById('tone');
  const width = Math.round(tone?.getBoundingClientRect().width || 344);
  return Math.min(Math.max(width, 240), window.innerWidth - 8);
}

function applySize(state, win) {
  if (state.w) win.style.width = `${state.w}px`;
  if (state.h) win.style.height = `${state.h}px`;
}

function saveGeo(state) {
  savePart(state.key, 'geo', {
    x: state.x,
    y: state.y,
    w: state.w,
    h: state.h,
    collapsed: state.collapsed,
    open: true,
  });
}

function renormalize() {
  const live = [...states.values()].sort((a, b) => a.z - b.z);
  let n = Z_BASE;
  for (const state of live) {
    state.z = ++n;
    if (state.win) state.win.style.zIndex = String(state.z);
    if (state.chip) state.chip.style.zIndex = String(state.z);
  }
  z = n;
}

function nextZ() {
  if (z >= Z_MAX) renormalize();
  return ++z;
}

function raise(state) {
  if (!state) return;
  state.z = nextZ();
  if (state.win) state.win.style.zIndex = String(state.z);
  if (state.chip) state.chip.style.zIndex = String(state.z);
}

function place(state, el) {
  const w = el.offsetWidth || 360;
  const h = el.offsetHeight || 120;
  let x = state.x;
  let y = state.y;
  if (x == null || y == null) {
    const d = state.cascade || 0;
    x = (window.innerWidth - w) / 2 + d;
    y = (window.innerHeight - h) / 2 + d;
  }
  x = clamp(x, 4, Math.max(4, window.innerWidth - w - 4));
  y = clamp(y, 4, Math.max(4, window.innerHeight - h - 4));
  state.x = x;
  state.y = y;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
}

function smallButton(cls, text, title) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls;
  b.textContent = text;
  if (title) b.title = title;
  return b;
}

function makeDraggable(state, el, handle) {
  handle.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || controlTarget(e.target)) return;
    e.preventDefault();
    raise(state);
    const rect = el.getBoundingClientRect();
    const dx = e.clientX - rect.left;
    const dy = e.clientY - rect.top;
    const move = (ev) => {
      state.x = clamp(ev.clientX - dx, 2, Math.max(2, window.innerWidth - el.offsetWidth - 2));
      state.y = clamp(ev.clientY - dy, 2, Math.max(2, window.innerHeight - el.offsetHeight - 2));
      el.style.left = `${state.x}px`;
      el.style.top = `${state.y}px`;
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      saveGeo(state);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  });
}

function updateTools(state, tools) {
  if (!tools) return;
  const { knobs, grain } = tools;
  const st = TONE_STYLE_LABEL[state.effectiveStyle] || (state.effectiveKnobs ? 'flat' : 'sliders');
  knobs.textContent = st;
  knobs.classList.toggle('on', st !== 'sliders');
  knobs.title = `this instrument: ${st} knobs (cycles sliders / flat / 3d, overrides the global style)`;
  grain.hidden = !state.hasGrain;
  grain.classList.toggle('on', !!state.effectiveGrain);
  grain.title = state.hasGrain
    ? (state.effectiveGrain ? 'hide grain visualization' : 'show grain visualization')
    : '';
}

function makeWindow(state) {
  const win = document.createElement('div');
  win.className = 'flyout-window';
  win.dataset.flyoutKey = state.key;
  win.style.zIndex = String(state.z);
  applySize(state, win);

  const bar = document.createElement('div');
  bar.className = 'flyout-bar';
  const title = document.createElement('span');
  title.className = 'flyout-title';
  title.textContent = state.label;
  const min = smallButton('flyout-min', '–', 'collapse to a floating button');
  const fix = smallButton('flyout-fix', 'fix back', 'return this instrument to the TONE stack');
  bar.append(title, min, fix);

  const tools = document.createElement('div');
  tools.className = 'flyout-tools';
  const knobsBtn = smallButton('flyout-opt', 'sliders', 'cycle sliders / flat knobs / 3d knobs for this instrument');
  const grainBtn = smallButton('flyout-opt', 'grain', 'toggle grain visualization for this instrument');
  const sizeBtn = smallButton('flyout-opt', 'reset size', 'reset custom size and fit the window to its sliders');
  tools.append(knobsBtn, grainBtn, sizeBtn);
  const toolRefs = { knobs: knobsBtn, grain: grainBtn };

  const body = document.createElement('div');
  body.className = 'flyout-body';
  const grip = document.createElement('div');
  grip.className = 'flyout-resize';
  grip.title = 'resize';
  win.append(bar, tools, body, grip);
  document.body.appendChild(win);

  updateTools(state, toolRefs);

  min.addEventListener('click', (e) => { e.stopPropagation(); collapse(state); });
  fix.addEventListener('click', (e) => { e.stopPropagation(); restore(state); });
  knobsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const cur = state.effectiveStyle || (state.effectiveKnobs ? 'flat' : 'sliders');
    const next = TONE_STYLE_ORDER[(TONE_STYLE_ORDER.indexOf(cur) + 1) % TONE_STYLE_ORDER.length];
    setPrefs(state.key, { toneStyle: next, roundKnobs: undefined });
    state.requestRender?.();
  });
  grainBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setPrefs(state.key, { grainViz: !state.effectiveGrain });
    state.requestRender?.();
  });
  sizeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    resetSize(state);
  });
  win.addEventListener('pointerdown', () => raise(state), true);
  makeDraggable(state, win, bar);

  grip.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    raise(state);
    const startW = win.offsetWidth;
    const startH = win.offsetHeight;
    const sx = e.clientX;
    const sy = e.clientY;
    const move = (ev) => {
      const w = clamp(startW + ev.clientX - sx, 240, window.innerWidth - 8);
      const h = clamp(startH + ev.clientY - sy, 120, window.innerHeight - 8);
      state.w = w;
      state.h = h;
      win.style.width = `${w}px`;
      win.style.height = `${h}px`;
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      saveGeo(state);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  });

  return { win, body, tools: toolRefs };
}

function makeChip(state) {
  const chip = document.createElement('div');
  chip.className = 'flyout-chip';
  chip.style.zIndex = String(state.z);
  chip.title = 'floating settings — drag to move, ▸ to expand';
  const name = document.createElement('span');
  name.className = 'flyout-chip-name';
  name.textContent = state.label;
  const expand = smallButton('flyout-expand', '▸', 'expand');
  chip.append(name, expand);
  document.body.appendChild(chip);

  chip.addEventListener('pointerdown', () => raise(state), true);
  makeDraggable(state, chip, chip);
  expand.addEventListener('click', (e) => { e.stopPropagation(); expandState(state); });
  return chip;
}

function collapse(state) {
  state.collapsed = true;
  if (state.win) state.win.style.display = 'none';
  if (state.chip) {
    state.chip.hidden = false;
    place(state, state.chip);
  }
  saveGeo(state);
  raise(state);
}

function expandState(state) {
  state.collapsed = false;
  if (state.chip) state.chip.hidden = true;
  if (state.win) {
    state.win.style.display = 'flex';
    applySize(state, state.win);
    place(state, state.win);
  }
  saveGeo(state);
  pokeViz();
  raise(state);
}

function resetSize(state) {
  state.w = initialWidth();
  state.h = null;
  if (state.win) {
    state.win.style.width = `${state.w}px`;
    state.win.style.height = '';
    place(state, state.win);
  }
  saveGeo(state);
  pokeViz();
}

const pokeViz = () => {
  try { window.dispatchEvent(new Event('strudex:flyout-moved')); } catch {}
};

function moveIntoWindow(state, node) {
  node.classList.add(OPEN_CLASS);
  if (node.tagName === 'DETAILS') node.open = true;
  state.body.appendChild(node);
  pokeViz();
}

function restore(state) {
  const node = state.node;
  if (node) {
    node.classList.remove(OPEN_CLASS);
    if (node.tagName === 'DETAILS' && state.wasOpen !== undefined) node.open = state.wasOpen;
    if (state.ghost?.isConnected) {
      state.ghost.replaceWith(node);
    } else {
      document.querySelector('#tonelist')?.appendChild(node);
    }
    pokeViz();
  }
  savePart(state.key, 'geo', {
    x: state.x,
    y: state.y,
    w: state.w,
    h: state.h,
    collapsed: state.collapsed,
    open: false,
  });
  state.ghost?.remove();
  state.win?.remove();
  state.chip?.remove();
  states.delete(state.key);
}

function applyMeta(state, meta) {
  state.label = meta.label;
  state.hasGrain = !!meta.hasGrain;
  state.effectiveKnobs = !!meta.effectiveKnobs;
  state.effectiveStyle = meta.effectiveStyle || (state.effectiveKnobs ? 'flat' : 'sliders');
  state.effectiveGrain = !!meta.effectiveGrain;
  state.requestRender = meta.requestRender;
}

function buildLive(state) {
  const made = makeWindow(state);
  state.win = made.win;
  state.body = made.body;
  state.tools = made.tools;
  state.chip = makeChip(state);
  state.chip.hidden = true;
  moveIntoWindow(state, state.node);
  if (state.collapsed) {
    state.win.style.display = 'none';
    state.chip.hidden = false;
    place(state, state.chip);
  } else {
    place(state, state.win);
  }
  state.win.style.zIndex = String(state.z);
  state.chip.style.zIndex = String(state.z);
}

function open(meta) {
  const live = states.get(meta.key);
  if (live) {
    applyMeta(live, meta);
    live.label = meta.label;
    expandState(live);
    return;
  }
  const node = meta.node;
  if (!node) return;
  const geo = loadPart(meta.key, 'geo') || {};
  const ghost = document.createElement('span');
  ghost.className = 'flyout-ghost';
  ghost.hidden = true;
  node.parentElement?.insertBefore(ghost, node);
  const state = {
    key: meta.key,
    node,
    ghost,
    wasOpen: node.open,
    collapsed: !!geo.collapsed,
    x: geo.x ?? null,
    y: geo.y ?? null,
    w: geo.w ?? initialWidth(),
    h: geo.h ?? null,
    z: nextZ(),
    cascade: states.size * 48,
    win: null,
    body: null,
    tools: null,
    chip: null,
  };
  applyMeta(state, meta);
  states.set(state.key, state);
  buildLive(state);
  saveGeo(state);
  raise(state);
}

// Called by the panel for every instrument section it renders.
export function attachFlyoutControl(summary, meta) {
  const btn = smallButton('flyout-open', 'open ↗', 'open in flying window');
  btn.addEventListener('pointerdown', (e) => e.stopPropagation());
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    open(meta);
  });
  summary.appendChild(btn);
  nodes.set(meta.key, meta);
}

// Track load: discard windows; the TONE list is about to be rebuilt.
export function resetFlyouts() {
  for (const state of states.values()) {
    state.ghost?.remove();
    state.win?.remove();
    state.chip?.remove();
  }
  states.clear();
  nodes.clear();
}

// Panel re-render (round knobs, grain viz, scenes): keep the open set alive.
export function beginFlyoutRender() {
  for (const state of states.values()) {
    state.win?.remove();
    state.chip?.remove();
    state.win = null;
    state.chip = null;
    state.body = null;
    state.tools = null;
    state.node = null;
    state.ghost = null;
  }
  nodes.clear();
}

export function endFlyoutRender() {
  for (const [key, state] of [...states]) {
    const meta = nodes.get(key);
    if (!meta) {
      states.delete(key);
      continue;
    }
    applyMeta(state, meta);
    state.node = meta.node;
    const ghost = document.createElement('span');
    ghost.className = 'flyout-ghost';
    ghost.hidden = true;
    meta.node.parentElement?.insertBefore(ghost, meta.node);
    state.ghost = ghost;
    if (state.wasOpen === undefined) state.wasOpen = meta.node.open;
    buildLive(state);
  }
  // Remember which instruments were popped out for this track, even across reloads.
  for (const [key, meta] of nodes) {
    if (states.has(key)) continue;
    const geo = loadPart(key, 'geo');
    if (geo?.open) open(meta);
  }
}

export function collapseAllFlyouts() {
  for (const state of states.values()) {
    if (!state.collapsed) collapse(state);
  }
}

export function expandAllFlyouts() {
  for (const state of states.values()) {
    if (state.collapsed) expandState(state);
  }
}
