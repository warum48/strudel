// Floating TONE windows for instrument sections.
//
// The panel hands us the real `details.inst` node; we move that node into a
// fixed-position window. Nothing is cloned, so its sliders, listeners and grain
// visualizer stay the single source of truth. "fix back" moves it home; the
// panel's own begin/end hooks let open windows survive a full TONE re-render.

const OPEN_CLASS = 'flyout-node';
const Z_BASE = 9000;

let z = Z_BASE;
const states = new Map(); // key -> live flyout state
const nodes = new Map(); // key -> { node, label } from the latest render

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const controlTarget = (el) => !!el?.closest?.('button, input, select, textarea, a');

function raise(state) {
  if (!state) return;
  state.z = ++z;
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

function makeWindow(state) {
  const win = document.createElement('div');
  win.className = 'flyout-window';
  win.dataset.flyoutKey = state.key;
  win.style.zIndex = String(state.z);

  const bar = document.createElement('div');
  bar.className = 'flyout-bar';
  const title = document.createElement('span');
  title.className = 'flyout-title';
  title.textContent = state.label;
  const min = smallButton('flyout-min', '–', 'collapse to a floating button');
  const fix = smallButton('flyout-fix', 'fix back', 'return this instrument to the TONE stack');
  bar.append(title, min, fix);

  const body = document.createElement('div');
  body.className = 'flyout-body';
  win.append(bar, body);
  document.body.appendChild(win);

  min.addEventListener('click', (e) => { e.stopPropagation(); collapse(state); });
  fix.addEventListener('click', (e) => { e.stopPropagation(); restore(state); });
  win.addEventListener('pointerdown', () => raise(state), true);

  bar.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || controlTarget(e.target)) return;
    e.preventDefault();
    raise(state);
    const rect = win.getBoundingClientRect();
    const dx = e.clientX - rect.left;
    const dy = e.clientY - rect.top;
    const move = (ev) => {
      state.x = clamp(ev.clientX - dx, 4, Math.max(4, window.innerWidth - win.offsetWidth - 4));
      state.y = clamp(ev.clientY - dy, 4, Math.max(4, window.innerHeight - win.offsetHeight - 4));
      win.style.left = `${state.x}px`;
      win.style.top = `${state.y}px`;
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  });

  return { win, body };
}

function makeChip(state) {
  const chip = document.createElement('div');
  chip.className = 'flyout-chip';
  chip.style.zIndex = String(state.z);
  chip.title = 'floating settings — click to expand';
  const name = document.createElement('span');
  name.className = 'flyout-chip-name';
  name.textContent = state.label;
  const expand = smallButton('flyout-expand', '▸', 'expand');
  chip.append(name, expand);
  document.body.appendChild(chip);

  chip.addEventListener('pointerdown', () => raise(state), true);
  const open = (e) => { e.stopPropagation(); expandState(state); };
  name.addEventListener('click', open);
  chip.addEventListener('click', (e) => { if (!controlTarget(e.target)) open(e); });
  expand.addEventListener('click', open);
  return chip;
}

function collapse(state) {
  state.collapsed = true;
  if (state.win) state.win.style.display = 'none';
  if (state.chip) {
    state.chip.hidden = false;
    place(state, state.chip);
  }
  raise(state);
}

function expandState(state) {
  state.collapsed = false;
  if (state.chip) state.chip.hidden = true;
  if (state.win) {
    state.win.style.display = 'flex';
    place(state, state.win);
  }
  raise(state);
}

function moveIntoWindow(state, node) {
  node.classList.add(OPEN_CLASS);
  if (node.tagName === 'DETAILS') {
    node.open = true;
  }
  state.body.appendChild(node);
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
  }
  state.ghost?.remove();
  state.win?.remove();
  state.chip?.remove();
  states.delete(state.key);
}

function open(meta) {
  const live = states.get(meta.key);
  if (live) {
    live.label = meta.label;
    expandState(live);
    return;
  }
  const node = meta.node;
  if (!node) return;
  const ghost = document.createElement('span');
  ghost.className = 'flyout-ghost';
  ghost.hidden = true;
  node.parentElement?.insertBefore(ghost, node);
  const state = {
    key: meta.key,
    label: meta.label,
    node,
    ghost,
    wasOpen: node.open,
    collapsed: false,
    x: null,
    y: null,
    z: ++z,
    cascade: states.size * 48,
    win: null,
    body: null,
    chip: null,
  };
  const made = makeWindow(state);
  state.win = made.win;
  state.body = made.body;
  state.chip = makeChip(state);
  state.chip.hidden = true;
  moveIntoWindow(state, node);
  states.set(state.key, state);
  place(state, state.win);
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
  nodes.set(meta.key, { node: meta.node, label: meta.label });
}

// Track load: discard everything; the TONE list is about to be rebuilt.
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
    state.label = meta.label;
    state.node = meta.node;
    const ghost = document.createElement('span');
    ghost.className = 'flyout-ghost';
    ghost.hidden = true;
    meta.node.parentElement?.insertBefore(ghost, meta.node);
    state.ghost = ghost;
    if (state.wasOpen === undefined) state.wasOpen = meta.node.open;
    const made = makeWindow(state);
    state.win = made.win;
    state.body = made.body;
    state.chip = makeChip(state);
    state.chip.hidden = true;
    moveIntoWindow(state, meta.node);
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
}
