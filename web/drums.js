import { $ } from '/web/dom.js';
import { closeButtonHTML } from '/web/ui-kit.js';
import { registerEditor, claimEditor } from '/web/editor-dock.js';
import { attachRoundKnob } from '/web/round-knob.js';
let getMirror = () => null;
let onStatus = () => {};
let getVol = () => null;

const DG_STEPS = 16;
const DG_CELL_MIN = 14;
const DG_KEY_MIN = 92;
const DG_PAT = /^(x|~|\.\d+|\d+(?:\.\d+)?)$/;
const DG_REP = /^(x|~|\.\d+|\d+(?:\.\d+)?)\*\d+$/;

let dgData = null;
let dgWorking = new Map();
let dgEdits = new Map();

function dgMatch(src, open, close, from) {
  let depth = 0;
  let inStr = false;
  let quote = '';
  let esc = false;
  for (let i = from; i < src.length; i++) {
    const c = src[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === quote) inStr = false;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { inStr = true; quote = c; continue; }
    if (c === open) depth++;
    else if (c === close) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function dgExpand(text, steps) {
  const out = [];
  for (const part of String(text).trim().split(/\s+/).filter(Boolean)) {
    const rep = DG_REP.exec(part);
    if (rep) {
      const n = Math.min(256, Number(part.slice(rep[0].lastIndexOf('*') + 1)));
      for (let i = 0; i < n; i++) out.push(rep[1]);
    } else out.push(part);
  }
  if (!out.length) return new Array(steps).fill('~');
  if (out.length === steps) return out;
  if (steps < out.length) {
    const res = [];
    for (let i = 0; i < steps; i++) {
      const a = Math.floor((i * out.length) / steps);
      const b = Math.max(a + 1, Math.floor(((i + 1) * out.length) / steps));
      let pick = '~';
      for (let j = a; j < b; j++) {
        if (out[j] !== '~') { pick = out[j]; break; }
      }
      res.push(pick);
    }
    return res;
  }
  const res = [];
  const f = steps / out.length;
  for (let i = 0; i < steps; i++) {
    const aligned = Number.isInteger(f) ? i % f === 0 : Math.abs(i - Math.round(i / f) * f) < 0.5;
    res.push(aligned ? out[Math.min(out.length - 1, Math.floor(i / f))] : '~');
  }
  return res;
}

function dgScan(src) {
  const m = /const\s+grooves\s*=\s*\{/.exec(src);
  if (!m) return null;
  const open = m.index + m[0].length - 1;
  const close = dgMatch(src, '{', '}', open);
  if (close < 0) return null;
  const body = src.slice(open + 1, close);
  const drums = [];
  const entry = /(^|[,{])\s*([A-Za-z_$][\w$]*)\s*:\s*\[/g;
  let d;
  while ((d = entry.exec(body))) {
    const arrOpen = open + 1 + d.index + d[0].length - 1;
    const arrClose = dgMatch(src, '[', ']', arrOpen);
    if (arrClose < 0) continue;
    const lit = /m\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1\s*\)/g;
    const bars = [];
    let l;
    while ((l = lit.exec(src.slice(arrOpen + 1, arrClose)))) {
      const abs = arrOpen + 1 + l.index;
      const q = l[1];
      const qPos = l[0].indexOf(q);
      const start = abs + qPos + 1;
      const value = l[2];
      const parts = value.trim().split(/\s+/).filter(Boolean);
      const supported = parts.every((t) => DG_PAT.test(t) || DG_REP.test(t));
      bars.push({
        start,
        end: start + value.length,
        quote: q,
        value,
        tokens: supported ? dgExpand(value, DG_STEPS) : null,
        supported,
      });
    }
    if (bars.length) drums.push({ name: d[2], bars });
  }
  return drums.length ? { drums } : null;
}

function dgSetStatus(text, err = false) {
  const el = $('dgStatus');
  if (!el) return;
  el.textContent = text || '';
  el.classList.toggle('err', !!err);
}

function dgKey(name) {
  const bars = dgData.drums.find((d) => d.name === name)?.bars.length || 0;
  return `${name}#${bars}`;
}

function dgEnsureWorking() {
  dgWorking = new Map();
  if (!dgData) return;
  for (const d of dgData.drums) {
    const key = dgKey(d.name);
    const saved = dgEdits.get(key);
    dgWorking.set(d.name, saved && saved.length === d.bars.length
      ? saved.map((b) => (b ? b.slice() : null))
      : d.bars.map((b) => (b.tokens ? b.tokens.slice() : null)));
  }
}

function dgMaxBars() {
  return dgData ? Math.max(...dgData.drums.map((d) => d.bars.length)) : 1;
}

function dgToggle(name, bar, step) {
  const bars = dgWorking.get(name);
  if (!bars || !bars[bar]) return;
  bars[bar][step] = bars[bar][step] === '~' ? 'x' : '~';
  dgEdits.set(dgKey(name), bars.map((b) => (b ? b.slice() : null)));
  dgRenderGrid();
  dgSetStatus('unsaved — Apply to code');
}

function dgRenderGrid() {
  const body = $('dgBody');
  if (!body) return;
  const kept = body.scrollTop;
  if (!dgData || !dgData.drums.length) {
    if (body) body.innerHTML = '<div class="dg-empty">no grooves object found in this track</div>';
    $('dgApply').disabled = true;
    return;
  }
  const bars = dgMaxBars();
  const table = document.createElement('table');
  table.className = 'dg';
  const thead = document.createElement('thead');

  const barRow = document.createElement('tr');
  const corner = document.createElement('th');
  corner.className = 'dg-corner';
  corner.rowSpan = 2;
  corner.textContent = 'drum';
  barRow.appendChild(corner);
  for (let b = 0; b < bars; b++) {
    const th = document.createElement('th');
    th.className = 'dg-barhead';
    th.colSpan = DG_STEPS;
    th.textContent = String(b + 1);
    barRow.appendChild(th);
  }
  thead.appendChild(barRow);

  const stepRow = document.createElement('tr');
  for (let b = 0; b < bars; b++) {
    for (let s = 0; s < DG_STEPS; s++) {
      const th = document.createElement('th');
      th.className = 'dg-step' + (s === 0 ? ' dg-bar' : '') + (s % 4 === 0 ? ' dg-4' : '');
      th.textContent = String(s + 1);
      stepRow.appendChild(th);
    }
  }
  thead.appendChild(stepRow);
  table.appendChild(thead);

  const tb = document.createElement('tbody');
  dgData.drums.forEach((drum, di) => {
    const tr = document.createElement('tr');
    const key = document.createElement('td');
    key.className = 'dg-key' + (di % 2 ? ' alt' : '');
    const vol = getVol(drum.id || drum.name);
    if (vol) {
      key.classList.add('has-vol');
      const name = document.createElement('span');
      name.className = 'dg-key-name';
      name.textContent = drum.name;
      const holder = document.createElement('span');
      holder.className = 'dg-vol';
      const inp = document.createElement('input');
      inp.type = 'range';
      inp.min = vol.min;
      inp.max = vol.max;
      inp.step = vol.step || 0.01;
      inp.value = vol.value;
      inp.addEventListener('input', () => vol.set(Number(inp.value)));
      const rk = attachRoundKnob(inp, {
        style: 'flat',
        defValue: vol.value,
        format: (v) => Number(v).toFixed(2),
        title: `${drum.name} volume`,
      });
      holder.appendChild(rk.el);
      key.append(name, holder);
    } else key.textContent = drum.name;
    tr.appendChild(key);
    const work = dgWorking.get(drum.name) || [];
    for (let b = 0; b < bars; b++) {
      const bar = work[b];
      for (let s = 0; s < DG_STEPS; s++) {
        const td = document.createElement('td');
        td.className = 'dg-slot' + (s === 0 ? ' dg-bar' : '') + (s % 4 === 0 ? ' dg-4' : '');
        const tok = bar ? bar[s] : null;
        const on = !!tok && tok !== '~';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dg-cell' + (on ? ' on' : '');
        btn.disabled = !bar;
        btn.title = `${drum.name} · bar ${b + 1} step ${s + 1}`;
        btn.setAttribute('aria-label', `${on ? 'clear' : 'place'} ${drum.name} on bar ${b + 1} step ${s + 1}`);
        btn.addEventListener('click', () => dgToggle(drum.name, b, s));
        td.appendChild(btn);
        tr.appendChild(td);
      }
    }
    tb.appendChild(tr);
  });
  table.appendChild(tb);
  body.innerHTML = '';
  body.appendChild(table);
  body.scrollTop = kept;
  $('dgHint').textContent = `${dgData.drums.length} drums · ${bars} bar${bars === 1 ? '' : 's'} · ${DG_STEPS} steps/bar`;
  $('dgApply').disabled = false;
  dgPlace();
}

function dgPlace() {
  const el = $('drumPop');
  const root = $('root');
  if (!el || !root || !el.classList.contains('open')) return;
  const r = root.getBoundingClientRect();
  el.style.left = `${Math.round(r.left)}px`;
  el.style.top = `${Math.round(r.top)}px`;
  el.style.width = `${Math.round(r.width)}px`;
  const body = $('dgBody');
  if (!body) return;
  const steps = dgMaxBars() * DG_STEPS;
  const innerW = Math.max(0, body.clientWidth - 2);
  const cell = Math.max(DG_CELL_MIN, (innerW - DG_KEY_MIN) / steps);
  const keyW = Math.max(DG_KEY_MIN, innerW - steps * cell);
  el.style.setProperty('--dg-cell', `${cell}px`);
  el.style.setProperty('--dg-key-w', `${keyW}px`);
  const head = el.querySelector('.dg-head');
  const foot = el.querySelector('.dg-foot');
  const need = 38 + (head?.offsetHeight || 0) + (body.scrollHeight || 0) + (foot?.offsetHeight || 0);
  el.style.height = `${Math.round(Math.min(r.height, need))}px`;
}

async function dgApplyChanges() {
  const editor = getMirror()?.editor;
  if (!editor || !dgData) return;
  const src = editor.state.doc.toString();
  const current = dgScan(src);
  if (!current) {
    dgSetStatus('grooves moved in code — reopen the editor', true);
    return;
  }
  const byName = new Map(current.drums.map((d) => [d.name, d]));
  const changes = [];
  for (const [name, bars] of dgWorking) {
    const drum = byName.get(name);
    if (!drum) continue;
    for (let i = 0; i < Math.min(bars.length, drum.bars.length); i++) {
      const lit = drum.bars[i];
      const text = bars[i] ? bars[i].join(' ') : '';
      if (!lit || !lit.tokens || text === lit.value) continue;
      changes.push({
        from: lit.start,
        to: lit.end,
        insert: text.replace(/\\/g, '\\\\').split(lit.quote).join('\\' + lit.quote),
      });
    }
  }
  if (!changes.length) {
    dgSetStatus('no changes');
    return;
  }
  for (const ch of changes.sort((a, b) => b.from - a.from)) editor.dispatch({ changes: ch });
  dgData = dgScan(editor.state.doc.toString());
  dgEdits.clear();
  dgEnsureWorking();
  dgRenderGrid();
  dgSetStatus('applied — code updated');
  onStatus('grooves applied');
  try {
    await getMirror().evaluate();
  } catch (e) {
    dgSetStatus(e?.message || 'eval failed', true);
    onStatus(e?.message || 'eval failed', true);
  }
}

function ensureDrumPop() {
  let el = $('drumPop');
  if (el) return el;
  el = document.createElement('div');
  el.id = 'drumPop';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'groove editor');
  el.innerHTML = `
    <div class="dg-head">
      <span class="dg-cap">grooves</span>
      <span class="dg-hint" id="dgHint"></span>
      ${closeButtonHTML({ id: 'dgClose', label: 'close groove editor' })}
    </div>
    <div class="dg-body" id="dgBody"></div>
    <div class="dg-foot">
      <span class="dg-status" id="dgStatus"></span>
      <button type="button" class="save" id="dgApply" title="apply to code">Apply</button>
    </div>`;
  document.body.appendChild(el);
  $('dgApply').addEventListener('click', dgApplyChanges);
  $('dgClose').addEventListener('click', closeDrumEditor);
  window.addEventListener('resize', dgPlace);
  return el;
}

function openDrumEditor(btn) {
  if (!claimEditor('grooves')) return;
  const el = ensureDrumPop();
  btn?.classList.add('on');
  const src = getMirror()?.editor?.state?.doc?.toString?.() ?? '';
  dgData = src ? dgScan(src) : null;
  dgEnsureWorking();
  el.classList.add('open');
  dgSetStatus('');
  dgRenderGrid();
  $('root')?.scrollIntoView({ block: 'nearest' });
  dgPlace();
}

function closeDrumEditor() {
  const el = $('drumPop');
  if (!el) return true;
  el.classList.remove('open');
  document.getElementById('drumBtn')?.classList.remove('on');
  return true;
}

function bindDrumEditor() {
  const btn = $('drumBtn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    if ($('drumPop')?.classList.contains('open')) {
      closeDrumEditor();
      return;
    }
    openDrumEditor(btn);
  });
}

export function initDrumEditor(deps = {}) {
  if (typeof deps.getMirror === 'function') getMirror = deps.getMirror;
  if (typeof deps.status === 'function') onStatus = deps.status;
  if (typeof deps.getVol === 'function') getVol = deps.getVol;
  registerEditor('grooves', {
    isOpen: () => !!$('drumPop')?.classList.contains('open'),
    close: () => closeDrumEditor(),
  });
  bindDrumEditor();
}
