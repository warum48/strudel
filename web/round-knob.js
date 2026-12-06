// Minimal circular knob for an existing <input type="range">.
// The input stays the source of truth: the knob writes input.value and fires
// `input`, so panel handlers, widget sync and the track code keep working.
//
// Usage:
//   import { attachRoundKnob } from '/web/round-knob.js'
//   const rk = attachRoundKnob(input, { format: (v) => v.toFixed(2) })
//   row.append(label, rk.el, output)
//   rk.sync() // after changing input.value from outside

import { clamp, clamp01 } from '/web/dom.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const R = 14;
const CIRC = 2 * Math.PI * R;
const SWEEP = 0.75; // 270° usable arc
const ARC = CIRC * SWEEP;

function svgNode(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function kind(input) {
  const n = Number(input.value);
  if (Number.isFinite(n)) return n;
  return Number(input.min) || 0;
}

function setValue(input, value) {
  const min = Number(input.min) || 0;
  const max = Number(input.max) || 1;
  const step = Number(input.step) || 0;
  let v = clamp(value, min, max);
  if (step > 0) v = Math.round(v / step) * step;
  input.value = String(v);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

export function attachRoundKnob(input, opts = {}) {
  const format = opts.format || ((v) => String(v));
  const wrap = document.createElement('span');
  wrap.className = 'rk';
  wrap.tabIndex = -1;

  const svg = svgNode('svg', { viewBox: '0 0 40 40', 'aria-hidden': 'true' });
  const track = svgNode('circle', {
    class: 'rk-arc-track',
    cx: 20,
    cy: 20,
    r: R,
    transform: 'rotate(135 20 20)',
    'stroke-dasharray': `${ARC} ${CIRC}`,
  });
  const valueArc = svgNode('circle', {
    class: 'rk-arc-val',
    cx: 20,
    cy: 20,
    r: R,
    transform: 'rotate(135 20 20)',
    'stroke-dasharray': `0 ${CIRC}`,
  });
  svg.append(track, valueArc);

  const readout = document.createElement('span');
  readout.className = 'rk-val';

  input.classList.add('rk-native');
  wrap.append(svg, readout);
  input.parentNode?.insertBefore(wrap, input);
  wrap.appendChild(input);

  const sync = () => {
    const min = Number(input.min) || 0;
    const max = Number(input.max) || 1;
    const f = max === min ? 0 : clamp01((kind(input) - min) / (max - min));
    valueArc.setAttribute('stroke-dasharray', `${ARC * f} ${CIRC}`);
    readout.textContent = format(kind(input));
    wrap.title = opts.title ? `${opts.title}: ${format(kind(input))}` : format(kind(input));
  };

  input.addEventListener('input', sync);
  sync();

  let drag = null;
  const sensitivity = () => {
    const min = Number(input.min) || 0;
    const max = Number(input.max) || 1;
    return (max - min) / 180;
  };

  wrap.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    wrap.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, y: e.clientY, value: kind(input) };
  });

  wrap.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    e.preventDefault();
    const scale = e.shiftKey ? 0.1 : 1;
    setValue(input, drag.value + (drag.y - e.clientY) * sensitivity() * scale);
  });

  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    try { wrap.releasePointerCapture(e.pointerId); } catch {}
  };
  wrap.addEventListener('pointerup', end);
  wrap.addEventListener('pointercancel', end);

  wrap.addEventListener('wheel', (e) => {
    e.preventDefault();
    const min = Number(input.min) || 0;
    const max = Number(input.max) || 1;
    const step = Number(input.step) || (max - min) / 100;
    setValue(input, kind(input) + (e.deltaY < 0 ? step : -step) * (e.shiftKey ? 10 : 1));
  }, { passive: false });

  return { el: wrap, sync, input };
}
