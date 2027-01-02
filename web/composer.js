// COMPOSER — top-pinned harmony map of the modules present in the track.
// Design language and hover bubble are shared with the rest of the studio:
// backdrop / head follow #appMenu, the × comes from ui-kit.js, and every node
// uses the SAME bindParamTip / .param-tip as instrument parameter labels.
//
// Bus-centered layout: SOURCES · LEAD -> [ Harmony.state | Jazz.state ] ->
// FOLLOWERS. Hovering any node lights its whole path through the bus, so a
// leader's readers are visible on demand without a permanent all-to-all web.

import { closeButton } from '/web/ui-kit.js';
import { formatBusLine } from '/web/composer-model.js';
import { KEY_ROOTS, KEY_MODE_OPTIONS, keyLabel } from '/web/session-key.js';

const NS = 'http://www.w3.org/2000/svg';
const DEPTH_COLOR = {
  chord: '#b3d80d', // lime — full chord / pcs
  root: '#e3a857',  // warm — chord root only
  key: '#7fb4ff',   // blue — key + scale only
  feel: '#9aa394',  // grey — feel only, no pitch
};

let els = null;
let bindTip = null;
let hideTip = null;
let getGraph = null;
let getKeyInfo = null;
let onKeyChange = null;
let isOpen = () => false;
let lastSig = '';
let hotGroup = null;

function nodeCard(node, kind) {
  const card = document.createElement('div');
  card.className = `cp-node cp-${kind}`;
  card.dataset.group = node.group;
  const title = document.createElement('span');
  title.className = 'cp-node-title';
  title.textContent = node.title;
  card.appendChild(title);
  const tag = document.createElement('span');
  tag.className = 'cp-node-tag';
  tag.textContent = kind === 'source'
    ? (node.role === 'standby' || node.effective === 'standby' ? 'AUTO' : 'LEAD')
    : kind === 'follow' ? (node.depth ? node.depth.toUpperCase() : 'FOLLOW')
      : node.role === 'free' ? 'FREE' : 'SOUND';
  card.appendChild(tag);
  // One-in-one reuse of the parameter tooltip: same bubble, same delay,
  // same positioning, same hide-on-scroll/click.
  const k = { label: node.title, path: [node.group] };
  bindTip(card, k, node.hint);
  return card;
}

function structuralSig(graph) {
  return graph.nodes.map((n) => `${n.group}:${n.role}:${n.effective}:${n.bus}:${n.outBus}:${n.depth}`).join('|')
    + '#' + graph.buses.map((b) => `${b.name}:${b.active}:${b.fallback}`).join('|')
    + '#' + graph.edges.map((e) => `${e.kind}:${e.from}>${e.to}:${e.depth}:${e.fallback ? 1 : 0}`).join('|');
}

// Live bus strip: update text in place so the bus cards stay stable for arrow
// geometry and hover tooltips.
function paintBuses(graph) {
  const { hub } = els;
  for (const b of graph.buses || []) {
    let item = hub.querySelector(`.cp-bus[data-bus="${b.name}"]`);
    if (!item) {
      item = document.createElement('div');
      item.className = 'cp-bus';
      item.dataset.bus = b.name;
      const cap = document.createElement('span');
      cap.className = 'cp-bus-name';
      cap.textContent = `${b.name}.state`;
      const val = document.createElement('span');
      val.className = 'cp-bus-val';
      item.append(cap, val);
      bindTip(item, { label: `${b.name} bus`, path: [b.name] }, {
        title: `${b.name}.state`,
        desc: b.name === 'Harmony'
          ? 'Key, scale and chord published by Harmony-bus leaders. Generic followers read it with readActiveHarmony, which falls back to a leading Jazz Pad when no Harmony leader is present.'
          : 'Key, chord and feel (mood / density / swing / half) published by Jazz Pad. Jazz Bass, Solo and Drummer read it. A Jazz Pad in Auto/Follow forwards the incoming Harmony chord here with leader:false.',
        tip: 'Live value on the right is formatted from the current bus state. "no leader" means nobody is publishing.',
      });
      hub.appendChild(item);
    }
    item.classList.toggle('active', !!b.active);
    item.classList.toggle('fallback', !!b.fallback);
    const line = formatBusLine(b.state);
    const val = item.querySelector('.cp-bus-val');
    val.className = 'cp-bus-val' + (line ? '' : ' idle');
    val.textContent = line
      ? (b.fallback ? `← Jazz · ${line}` : line)
      : 'no leader';
  }
}

function rectOf(el, boxRect) {
  const r = el.getBoundingClientRect();
  return {
    left: r.left - boxRect.left, right: r.right - boxRect.left,
    top: r.top - boxRect.top, bottom: r.bottom - boxRect.top,
    cx: (r.left + r.right) / 2 - boxRect.left,
    width: r.width,
  };
}

function drawArrows(graph) {
  const { box } = els;
  box.querySelectorAll('.cp-arrows').forEach((n) => n.remove());
  const w = box.clientWidth || 800;
  const h = box.clientHeight || 260;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'cp-arrows');
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.setAttribute('width', String(w));
  svg.setAttribute('height', String(h));
  const b = box.getBoundingClientRect();
  const nodePos = new Map();
  for (const el of box.querySelectorAll('.cp-node')) nodePos.set(el.dataset.group, rectOf(el, b));
  const busPos = new Map();
  for (const el of box.querySelectorAll('.cp-bus')) busPos.set(el.dataset.bus, rectOf(el, b));

  const defs = document.createElementNS(NS, 'defs');
  for (const [depth, color] of Object.entries(DEPTH_COLOR)) {
    const m = document.createElementNS(NS, 'marker');
    m.setAttribute('id', `cp-head-${depth}`);
    m.setAttribute('viewBox', '0 0 8 8');
    m.setAttribute('refX', '7'); m.setAttribute('refY', '4');
    m.setAttribute('markerWidth', '6'); m.setAttribute('markerHeight', '6');
    m.setAttribute('orient', 'auto-start-reverse');
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', 'M 0 0 L 8 4 L 0 8 z');
    p.setAttribute('fill', color);
    m.appendChild(p);
    defs.appendChild(m);
  }
  svg.appendChild(defs);

  // Distribute endpoints along each bus edge so converging lines fan out.
  const count = new Map();
  for (const e of graph.edges) {
    const k = e.kind === 'publish' ? `${e.to}:top` : e.kind === 'read' ? `${e.from}:bottom` : '';
    if (k) count.set(k, (count.get(k) || 0) + 1);
  }
  const used = new Map();
  const frac = (bus, side) => {
    const k = `${bus}:${side}`;
    const i = used.get(k) || 0;
    used.set(k, i + 1);
    return (i + 0.5) / (count.get(k) || 1);
  };

  for (const e of graph.edges) {
    let d, color, depth = e.depth || 'key';
    if (e.kind === 'bridge') {
      const a = busPos.get(e.from), c = busPos.get(e.to);
      if (!a || !c) continue;
      const x1 = a.right, y1 = a.cy ?? (a.top + a.bottom) / 2;
      const x2 = c.left - 4, y2 = c.cy ?? (c.top + c.bottom) / 2;
      const dx = Math.max(18, (x2 - x1) * 0.5);
      d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
      depth = 'chord';
    } else if (e.kind === 'publish') {
      const a = nodePos.get(e.from), c = busPos.get(e.to);
      if (!a || !c) continue;
      const x1 = a.cx, y1 = a.bottom;
      const x2 = c.left + c.width * frac(e.to, 'top'), y2 = c.top - 4;
      const dy = Math.max(12, (y2 - y1) * 0.55);
      d = `M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`;
      depth = 'chord';
    } else {
      const a = busPos.get(e.from), c = nodePos.get(e.to);
      if (!a || !c) continue;
      const x1 = a.left + a.width * frac(e.from, 'bottom'), y1 = a.bottom;
      const x2 = c.cx, y2 = c.top - 4;
      const dy = Math.max(12, (y2 - y1) * 0.55);
      d = `M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`;
    }
    color = DEPTH_COLOR[depth] || DEPTH_COLOR.key;
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('class', 'cp-arrow' + (e.fallback || e.kind === 'bridge' ? ' cp-dashed' : ''));
    path.setAttribute('data-from', e.from);
    path.setAttribute('data-to', e.to);
    path.setAttribute('data-kind', e.kind);
    path.setAttribute('stroke', color);
    path.setAttribute('marker-end', `url(#cp-head-${depth in DEPTH_COLOR ? depth : 'key'})`);
    svg.appendChild(path);
  }
  box.appendChild(svg);
  if (hotGroup) applyHighlight(hotGroup);
}

// Hovering a node lights its full path through the bus: source -> bus -> every
// reader of that bus (or, for a follower, its bus and every publisher on it).
function applyHighlight(group) {
  if (!els) return;
  const graph = lastGraph;
  const buses = new Set();
  if (group && graph) {
    for (const e of graph.edges) {
      if (e.from === group) buses.add(e.to);
      if (e.to === group) buses.add(e.from);
    }
    if (!buses.size && graph.buses?.some((b) => b.name === group)) buses.add(group);
  }
  const hotNode = new Set();
  if (group && graph) {
    for (const e of graph.edges) {
      const touches = group === e.from || group === e.to
        || buses.has(e.from) || buses.has(e.to);
      if (!touches) continue;
      hotNode.add(e.from);
      hotNode.add(e.to);
    }
  }
  for (const p of els.box.querySelectorAll('.cp-arrow')) {
    p.classList.toggle('hot', !!group && (p.dataset.from === group || p.dataset.to === group
      || buses.has(p.dataset.from) || buses.has(p.dataset.to)));
  }
  for (const n of els.box.querySelectorAll('.cp-node')) {
    n.classList.toggle('hot', !!group && hotNode.has(n.dataset.group));
  }
  for (const b of els.hub.querySelectorAll('.cp-bus')) {
    b.classList.toggle('hot', !!group && buses.has(b.dataset.bus));
  }
}

function highlight(group) {
  hotGroup = group || null;
  applyHighlight(hotGroup);
}

let lastGraph = null;

// Session key bar: the one place the tonality is set without touching code.
function paintKeyBar() {
  if (!els?.keyRoot) return;
  const info = (getKeyInfo && getKeyInfo()) || {};
  const eff = info.effective || null;
  els.keyRoot.value = String(eff ? ((Number(eff.root) % 12) + 12) % 12 : 0);
  els.keyMode.value = eff ? String(eff.mode || 'aeolian') : 'aeolian';
  els.keyAuto.classList.toggle('on', !info.explicit);
  els.keyAuto.setAttribute('aria-pressed', info.explicit ? 'false' : 'true');
  const parts = [];
  if (eff) parts.push(keyLabel(eff));
  if (info.source) parts.push(info.source);
  if (info.leader) parts.push(info.leader);
  els.keyNow.textContent = parts.length ? parts.join(' · ') : 'no key yet';
  els.keyNow.classList.toggle('idle', !eff);
}

function render(force = false) {
  if (!els || !isOpen()) return;
  const graph = getGraph();
  lastGraph = graph;
  paintBuses(graph); // live key/chord/leader — updates text only, never kills a tooltip
  paintKeyBar();
  const sig = structuralSig(graph);
  const rebuilt = force || sig !== lastSig;
  if (rebuilt) {
    lastSig = sig;
    hideTip?.();
    const { srcCol, folCol, sndCol, box, legend, empty } = els;
    srcCol.replaceChildren();
    folCol.replaceChildren();
    sndCol.replaceChildren();
    for (const n of graph.sources) srcCol.appendChild(nodeCard(n, 'source'));
    for (const n of graph.followers) folCol.appendChild(nodeCard(n, 'follow'));
    for (const n of graph.soundOnly) sndCol.appendChild(nodeCard(n, 'sound'));

    const hasNodes = graph.nodes.length > 0;
    empty.hidden = hasNodes;
    box.hidden = !hasNodes;
    legend.replaceChildren();
    for (const [depth, color] of Object.entries(DEPTH_COLOR)) {
      const chip = document.createElement('span');
      chip.className = 'cp-leg';
      const dot = document.createElement('i');
      dot.style.background = color;
      chip.append(dot, document.createTextNode(
        depth === 'chord' ? 'chord / pcs' : depth === 'root' ? 'root' : depth === 'key' ? 'key + scale' : 'feel only',
      ));
      legend.appendChild(chip);
    }
  }
  if (graph.nodes.length) drawArrows(graph);
}

export function refreshComposer(force = false) {
  render(force);
}

export function initComposer({ getGraph: graphFn, bindParamTip, hideParamTip, openCheck, getKey, onKeyChange: keyCb }) {
  getGraph = graphFn;
  bindTip = bindParamTip;
  hideTip = hideParamTip;
  isOpen = openCheck || (() => !els?.root?.hidden);
  getKeyInfo = getKey || null;
  onKeyChange = keyCb || null;

  const btn = document.getElementById('composerBtn');
  if (!btn || els) return;

  const root = document.createElement('div');
  root.id = 'composer';
  root.hidden = true;
  root.className = 'cp-overlay';
  root.innerHTML = '<div class="cp-box"><div class="cp-head">'
    + '<span class="cp-title">COMPOSER</span>'
    + '<span class="cp-sub">harmony flow · who leads, who follows</span>'
    + '<span class="cp-spacer"></span></div>'
    + '<div class="cp-keybar">'
    + '<span class="cp-key-cap">Key</span>'
    + '<select class="cp-key-root" aria-label="session key root"></select>'
    + '<select class="cp-key-mode" aria-label="session key mode"></select>'
    + '<button type="button" class="cp-key-auto" aria-pressed="true" title="follow the leader / detected key">Auto</button>'
    + '<span class="cp-key-now idle"></span>'
    + '</div>'
    + '<div class="cp-empty" hidden>Add complex instruments to see their harmony connections.</div>'
    + '<div class="cp-diagram">'
    + '<div class="cp-tier"><div class="cp-col-head">SOURCES · LEAD</div><div class="cp-src"></div></div>'
    + '<div class="cp-tier"><div class="cp-bus-hub"></div></div>'
    + '<div class="cp-tier"><div class="cp-col-head">FOLLOWERS</div><div class="cp-fol"></div></div>'
    + '</div>'
    + '<div class="cp-sound-wrap"><div class="cp-col-head">SOUND ONLY · no harmony link</div><div class="cp-snd"></div></div>'
    + '<div class="cp-legend"></div></div>';
  document.body.appendChild(root);
  const head = root.querySelector('.cp-head');
  head.insertBefore(closeButton({ label: 'close composer', onClick: close }), root.querySelector('.cp-spacer'));

  const keyRoot = root.querySelector('.cp-key-root');
  const keyMode = root.querySelector('.cp-key-mode');
  const keyAuto = root.querySelector('.cp-key-auto');
  for (const name of KEY_ROOTS) {
    const o = document.createElement('option');
    o.value = String(KEY_ROOTS.indexOf(name));
    o.textContent = name;
    keyRoot.appendChild(o);
  }
  for (const mode of KEY_MODE_OPTIONS) {
    const o = document.createElement('option');
    o.value = mode;
    o.textContent = mode.replace(/-/g, ' ');
    keyMode.appendChild(o);
  }
  const fireKey = () => {
    if (!onKeyChange) return;
    onKeyChange({ root: Number(keyRoot.value) || 0, mode: keyMode.value });
  };
  keyRoot.addEventListener('change', fireKey);
  keyMode.addEventListener('change', fireKey);
  keyAuto.addEventListener('click', (e) => {
    e.preventDefault();
    onKeyChange?.(null);
  });

  els = {
    root,
    keyRoot,
    keyMode,
    keyAuto,
    keyNow: root.querySelector('.cp-key-now'),
    box: root.querySelector('.cp-diagram'),
    hub: root.querySelector('.cp-bus-hub'),
    empty: root.querySelector('.cp-empty'),
    srcCol: root.querySelector('.cp-src'),
    folCol: root.querySelector('.cp-fol'),
    sndCol: root.querySelector('.cp-snd'),
    legend: root.querySelector('.cp-legend'),
  };

  const open = () => {
    root.hidden = false;
    btn.classList.add('on');
    btn.setAttribute('aria-pressed', 'true');
    render(true);
  };
  function close() {
    if (root.hidden) return;
    root.hidden = true;
    btn.classList.remove('on');
    btn.setAttribute('aria-pressed', 'false');
    hideTip?.();
  }
  root.addEventListener('click', (e) => {
    if (e.target === root) close();
    const node = e.target.closest?.('.cp-node, .cp-bus');
    highlight(node ? (node.dataset.group || node.dataset.bus) : null);
  });
  root.addEventListener('pointerover', (e) => {
    const node = e.target.closest?.('.cp-node, .cp-bus');
    if (node) highlight(node.dataset.group || node.dataset.bus);
  });
  root.addEventListener('pointerout', (e) => {
    const node = e.target.closest?.('.cp-node, .cp-bus');
    if (node && !node.contains(e.relatedTarget)) highlight(null);
  });
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    if (root.hidden) open(); else close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !root.hidden) close();
  });
  window.addEventListener('resize', () => { if (!root.hidden) render(true); });
  return { open, close, render };
}
