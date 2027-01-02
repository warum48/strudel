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

let knobSeq = 0;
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

// Fluted 4.9 knob path (incoming/fluted-knob-v5.html), 7 notches.
const fkPath = (notches = 7) => {
  let d = '';
  for (let i = 0; i < 360; i += 2) {
    const a = i * Math.PI / 180, r = 49 - 5.5 * Math.pow((1 - Math.cos(notches * a)) / 2, 1.15);
    d += (i ? 'L' : 'M') + (50 + r * Math.sin(a)).toFixed(2) + ' ' + (50 - r * Math.cos(a)).toFixed(2);
  }
  return d + 'Z';
};
const FK_D = fkPath();
const grad = (id, n, stops, box = [18,14,82,86]) =>
  `<linearGradient id="${id}${n}" gradientUnits="userSpaceOnUse" x1="${box[0]}" y1="${box[1]}" x2="${box[2]}" y2="${box[3]}">` +
  stops.map(([o,c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('') + `</linearGradient>`;
const spinFluted = (wrap, a) => {
  wrap.querySelectorAll('.fk .r').forEach((g) => g.setAttribute('transform', `rotate(${a} 50 50)`));
  wrap.querySelectorAll('.fk linearGradient[id$="f"],.fk linearGradient[id$="e"]')
    .forEach((l) => l.setAttribute('gradientTransform', `rotate(${-a} 50 50)`));
};
const spinPointer = (wrap, a) => {
  const g = wrap.querySelector('.pk-body g');
  if (g) g.setAttribute('transform', `rotate(${a} 50 50)`);
  wrap.querySelectorAll('.pk-body linearGradient')
    .forEach((l) => l.setAttribute('gradientTransform', `rotate(${-a} 50 50)`));
};

// 3d control designs. Each supplies its own DOM markup + wrapper class, `sweep`,
// and either `cap` (rotating element) or `spin(wrap, angle)` for multi-part dials.
// `__ID__` is replaced with a unique gradient prefix per knob instance.
const DESIGNS = {
  volumetric: {
    cls: '', sweep: 270, spin: spinFluted,
    // continuous knob: fluted 4.9 v5 + original white dial ticks
    html: `<svg viewBox="0 0 70 70" aria-hidden="true">${TICKS_3D}</svg>` +
      `<span class="fk"><svg viewBox="0 0 100 100" aria-hidden="true"><defs>` +
      grad('__ID__','f',[[0,'#2a2a30'],[.35,'#0c0c0e'],[1,'#040405']]) +
      grad('__ID__','e',[[0,'#6e6e76'],[.3,'#2c2c32'],[.6,'#000'],[.85,'#141418'],[1,'#303036']]) +
      grad('__ID__','s',[[0,'#6e6e76'],[.3,'#2c2c32'],[.6,'#08080a'],[1,'#1c1c20']]) +
      `</defs><circle cx="51.3" cy="54.4" r="50.6" fill="#08080a" stroke="url(#__ID__s)" stroke-width="1"/>` +
      `<circle cx="51.2" cy="54.2" r="49.3" fill="none" stroke="#000" stroke-width="1.2"/>` +
      `<g transform="translate(1.2 4)"><path class="r" d="${FK_D}" fill="#000" stroke="#29292e" stroke-width=".7"/></g>` +
      `<g class="r"><path d="${FK_D}" fill="url(#__ID__f)" stroke="url(#__ID__e)" stroke-width="1.4"/>` +
      `<circle cx="50" cy="11.5" r="3" fill="#f4f4f0"/></g>` +
      `<circle cx="50" cy="50" r="35.5" fill="none" stroke="url(#__ID__s)" stroke-width=".7"/></svg>` +
      `<i class="fk-cap"></i></span>`,
  },
  stepped: {
    cls: 'rk-stepped', sweep: 270, spin: spinPointer,
    // stepped switch: pointer knob 4.9, no ticks
    html: `<span class="pk"><i class="pk-skirt"></i>` +
      `<svg class="pk-body" viewBox="0 0 100 100" aria-hidden="true"><defs>` +
      grad('__ID__','f',[[0,'#131316'],[1,'#131316']],[28,24,72,76]) +
      grad('__ID__','c',[[0,'#a2a2ab'],[.4,'#36363c'],[.65,'#050506'],[1,'#36363c']],[28,24,72,76]) +
      grad('__ID__','e',[[0,'#55555e'],[.35,'#1c1c20'],[.65,'#000'],[1,'#222227']],[28,24,72,76]) +
      `</defs><g><path d="M48 1.5H52L54.15 22.31A28 28 0 1 1 45.85 22.31Z" fill="url(#__ID__f)" stroke="url(#__ID__e)" stroke-width=".8" stroke-linejoin="round"/>` +
      `<path d="M54.15 22.31A28 28 0 1 1 45.85 22.31" fill="none" stroke="url(#__ID__c)" stroke-width="1"/>` +
      `<path d="M48 1.5H52L54.15 22.31A28 28 0 0 0 45.85 22.31Z" fill="#fff" opacity=".04"/>` +
      `<path d="M45.85 22.31A28 28 0 0 1 54.15 22.31" fill="none" stroke="#44444b" stroke-width=".5"/>` +
      `<rect x="49" y="2.4" width="2" height="35" rx="1" fill="#f4f4ef"/></g></svg>` +
      `<i class="pk-cap"></i></span>`,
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
    wrap.innerHTML = design.html.replaceAll('__ID__', 'rk' + (++knobSeq));
    cap = design.cap ? wrap.querySelector(design.cap) : null;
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
    if (is3d) {
      const a = (f * sweep - sweep / 2).toFixed(2);
      if (design.spin) design.spin(wrap, a);
      else if (cap) cap.style.transform = `rotate(${a}deg)`;
    } else valueArc.setAttribute('stroke-dasharray', `${ARC * f} ${CIRC}`);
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
