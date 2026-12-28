// Circular knob for an existing <input type="range">.
// The input stays the source of truth: the knob writes input.value and fires
// `input`, so panel handlers, widget sync and the track code keep working.
//
// Two visual styles:
//   style: 'flat' (default) — thin arc + centred value (the original look)
//   style: '3d'             — volumetric metal knob + ticks + lever, after the
//                             "Волна-3" analog monosynth (styles/HTML + the
//                             pointer/wheel/keyboard rotation mechanism)
// Plus a `stepped` variant (for rotary switches like the Moog Model D range /
// waveform selectors): a wider fluted skirt, a smaller centre hub and a long
// white pointer that snaps to integer detents.
//
// `opts.design` selects a visual design for 3d mode (see DESIGNS below); skins
// in web/knob-skins.js map an instrument to a knob design + a switch design.
// The rotation/interaction mechanism is shared by every design.
//
// Usage:
//   import { attachRoundKnob } from '/web/round-knob.js'
//   const rk = attachRoundKnob(input, { format: (v) => v.toFixed(2), style: '3d',
//                                      defValue: 0.5, title: 'cutoff',
//                                      design: 'roland-tk' })
//   row.append(rk.el, lab, rk.readout)   // readout is separate in 3d style
//   rk.sync()                            // after changing input.value from outside

import { clamp, clamp01 } from '/web/dom.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const R = 14;
const CIRC = 2 * Math.PI * R;
const SWEEP = 0.75; // 270° usable arc
const ARC = CIRC * SWEEP;

// 11 static ticks over 270° (-135°..+135°), from the reference face plate.
const TICKS_3D = [...Array(11)].map((_, i) => {
  const a = (i * 27 - 135) * Math.PI / 180;
  const x = Math.sin(a), y = -Math.cos(a);
  return `<line x1="${(35 + x * 28).toFixed(2)}" y1="${(35 + y * 28).toFixed(2)}" x2="${(35 + x * (i % 5 ? 31 : 34)).toFixed(2)}" y2="${(35 + y * (i % 5 ? 31 : 34)).toFixed(2)}" stroke="#eeeae0" stroke-width="1.3"/>`;
}).join('');

// 3d control designs. Each supplies its own DOM markup + wrapper class, while
// `cap` names the rotating element and `sweep` is the usable arc in degrees.
// Additional designs (Buchla, CS-80 fader, DX7 membrane...) drop in here.
const DESIGNS = {
  volumetric: {
    cls: '', cap: '.cap', sweep: 270,
    html: `<svg viewBox="0 0 70 70" aria-hidden="true">${TICKS_3D}</svg><div class="body"><div class="cap"><i></i></div><div class="metal"></div></div>`,
  },
  stepped: {
    cls: 'rk-stepped', cap: '.hub', sweep: 270,
    html: `<svg viewBox="0 0 70 70" aria-hidden="true">${TICKS_3D}</svg><div class="body"><div class="skirt"></div><div class="hub"><i></i></div></div>`,
  },
  // Roland TB-303 chamfered knob (from incoming/roland-ok_strudex-synth-controls.html)
  'roland-tk': {
    cls: 'rk-roland rk-roland-tk', cap: '.tk i', sweep: 270,
    html: `<div class="tk"><i></i></div>`,
  },
  // Roland TB-303 bar-on-disc selector; spread narrows for 2-option switches
  'roland-sel': {
    cls: 'rk-roland rk-roland-sel', cap: '.sel i',
    sweep: (steps) => (steps > 2 ? 150 : 80),
    html: `<div class="sel"><i></i></div>`,
  },
};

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

function bounds(input) {
  const min = Number(input.min) || 0;
  const max = Number(input.max) || 1;
  const step = Number(input.step) || 0;
  return { min, max, step };
}

function decimals(step) {
  const s = String(step);
  const i = s.indexOf('.');
  return i < 0 ? 0 : Math.min(6, s.length - i - 1);
}

function quantize(v, { min, max, step }) {
  const c = clamp(v, min, max);
  if (step <= 0) return Number(c.toFixed(4));
  return Number((Math.round(c / step) * step).toFixed(decimals(step)));
}

function setValue(input, value) {
  const b = bounds(input);
  const v = quantize(value, b);
  input.value = String(v);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  return v;
}

export function attachRoundKnob(input, opts = {}) {
  const format = opts.format || ((v) => String(v));
  const style = opts.style === '3d' ? '3d' : 'flat';
  const is3d = style === '3d';
  const stepped = opts.stepped === true;
  const designId = opts.design || (stepped ? 'stepped' : 'volumetric');
  const design = DESIGNS[designId] || DESIGNS[stepped ? 'stepped' : 'volumetric'];
  const sweep = typeof design.sweep === 'function'
    ? design.sweep(Math.max(2, Number(opts.steps) || 2))
    : design.sweep;
  const defValue = Number.isFinite(Number(opts.defValue)) ? Number(opts.defValue) : kind(input);
  const { min, max, step } = bounds(input);

  const wrap = document.createElement('span');
  wrap.className = (is3d ? 'rk rk-3d' : 'rk') + (is3d && design.cls ? ' ' + design.cls : '');
  wrap.tabIndex = 0;
  wrap.setAttribute('role', 'slider');
  wrap.setAttribute('aria-valuemin', String(min));
  wrap.setAttribute('aria-valuemax', String(max));
  if (opts.title) wrap.setAttribute('aria-label', opts.title);

  let cap = null;
  let valueArc = null;
  if (is3d) {
    wrap.innerHTML = design.html;
    cap = wrap.querySelector(design.cap);
  } else {
    const svg = svgNode('svg', { viewBox: '0 0 40 40', 'aria-hidden': 'true' });
    const track = svgNode('circle', {
      class: 'rk-arc-track',
      cx: 20, cy: 20, r: R,
      transform: 'rotate(135 20 20)',
      'stroke-dasharray': `${ARC} ${CIRC}`,
    });
    valueArc = svgNode('circle', {
      class: 'rk-arc-val',
      cx: 20, cy: 20, r: R,
      transform: 'rotate(135 20 20)',
      'stroke-dasharray': `0 ${CIRC}`,
    });
    svg.append(track, valueArc);
    wrap.append(svg);
  }

  const readout = document.createElement('span');
  readout.className = is3d ? 'rk-val k3-val' : 'rk-val';

  input.classList.add('rk-native');
  input.parentNode?.insertBefore(wrap, input);
  wrap.appendChild(input);
  // In 3d style the readout lives outside the dial (below the label), so the
  // metal cap stays clean; makeRow places rk.readout after the label.
  if (!is3d) wrap.appendChild(readout);

  const sync = () => {
    const b = bounds(input);
    const v = kind(input);
    const f = b.max === b.min ? 0 : clamp01((v - b.min) / (b.max - b.min));
    if (is3d) cap.style.transform = `rotate(${(f * sweep - sweep / 2).toFixed(2)}deg)`;
    else valueArc.setAttribute('stroke-dasharray', `${ARC * f} ${CIRC}`);
    const text = format(v);
    readout.textContent = text;
    wrap.setAttribute('aria-valuenow', String(v));
    wrap.setAttribute('aria-valuetext', text);
    wrap.title = opts.title ? `${opts.title}: ${text}` : text;
  };

  input.addEventListener('input', sync);
  sync();

  // Rotation mechanism from the reference synth: a float `raw` accumulator
  // clamped on every set (quantization only for the displayed value) plus
  // incremental pointer deltas, a wheel stepper, arrow keys and dblclick reset.
  // This avoids the sticky feel of snapping to input.value each move.
  let raw = kind(input);
  let y = null;
  let armed = false; // wheel only edits an explicitly clicked/activated knob
  const span = () => Math.max(1e-9, bounds(input).max - bounds(input).min);
  const stepOf = () => {
    const b = bounds(input);
    return b.step > 0 ? b.step : span() / 50;
  };
  const set = (v) => {
    const b = bounds(input);
    raw = clamp(v, b.min, b.max);
    const q = quantize(raw, b);
    // sync reads input.value on the `input` event; keep raw at the float value
    // so sub-step drags keep accumulating instead of sticking.
    input.value = String(q);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    raw = clamp(v, b.min, b.max);
  };

  wrap.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    armed = true;
    y = e.clientY;
    raw = kind(input);
    wrap.setPointerCapture(e.pointerId);
    wrap.focus();
  });

  wrap.addEventListener('pointermove', (e) => {
    if (y === null) return;
    e.preventDefault();
    set(raw + (y - e.clientY) * span() / (e.shiftKey ? 900 : 160));
    y = e.clientY;
  });

  const end = (e) => {
    y = null;
    try { wrap.releasePointerCapture(e.pointerId); } catch {}
  };
  wrap.addEventListener('pointerup', end);
  wrap.addEventListener('pointercancel', end);
  wrap.addEventListener('lostpointercapture', () => { y = null; });
  // Disarm when the pointer leaves (after a drag ends) or focus moves away, so
  // a later plain hover-scroll over the knob never changes its value.
  wrap.addEventListener('pointerleave', () => { if (y === null) armed = false; });
  wrap.addEventListener('blur', () => { armed = false; });

  // Wheel stepper: only after the knob was clicked/activated. If not armed,
  // let the wheel bubble to the TONE panel so scrolling never breaks the sound.
  wrap.addEventListener('wheel', (e) => {
    if (!armed) return;
    e.preventDefault();
    const st = Math.max(stepOf(), span() / 50);
    set(raw - Math.sign(e.deltaY) * st * (e.shiftKey ? 10 : 1));
  }, { passive: false });

  wrap.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { armed = false; return; }
    const dir = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (dir) {
      e.preventDefault();
      armed = true;
      const st = Math.max(stepOf(), span() / 50);
      set(kind(input) + dir * st * (e.shiftKey ? 10 : 1));
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      armed = true;
      set(bounds(input)[e.key === 'Home' ? 'min' : 'max']);
    }
  });

  wrap.addEventListener('dblclick', () => set(defValue));

  return { el: wrap, sync, input, readout };
}
