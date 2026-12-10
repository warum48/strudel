// Phrase editor: piano-roll for the plain note phrases a track declares.
// Extracted from panel.js. initPhraseEditor({ getMirror, status }) wires the
// toolbar button and the popup; all edits go into the document via CodeMirror.

import { $, clamp } from '/web/dom.js';
import {
  noteMidi as phNoteMidi,
  midiLabel as phMidiLabel,
  composeBar as phComposeBar,
  barTokens as phBarTokens,
  scanPhrases as phScanPhrases,
  barStepsFor,
  resample as phResample,
  resampleForGrid,
} from '/web/phrase-parse.js';
let getMirror = () => null;
let onStatus = () => {};

// ── PHRASE EDITOR: piano-roll for note phrases ──────────────────
// Reads every `const NAME = phrase([...])` / `solos([...])` from the document,
// draws one bar as a monophonic piano roll and writes the edited bar back into
// that string literal. Nothing is auto-evaluated: Apply only edits the code.
const PH_GROUP_DEFS = [
  { id: 'riff', title: 'Riff lead', re: /^ACID/ },
  { id: 'echo', title: 'Pulse echo', re: /^MEL/ },
  { id: 'bass', title: 'Bass', re: /^BASS/ },
  { id: 'stab', title: 'Stabs', re: /^STAB/ },
  { id: 'pad', title: 'Pad', re: /^PAD/ },
  { id: 'solo', title: 'Solo', re: /^SOLO/ },
];
const PH_GROUP_OTHER = { id: 'other', title: 'Other' };
const PH_BLACK = new Set([1, 3, 6, 8, 10]);
const PH_STORE_KEY = 'strudex:phraseSel';
const PH_VIEW_SPAN = 36; // three octaves are always visible
const PH_CELL_MIN = 14; // width-fit floor — past this the body scrolls
const PH_KEY_MIN = 30; // key column floor; leftover width goes to the keys
const PH_WIN_BARS = 4; // bars rendered at once; pages for longer phrases

let phList = [];
let phSel = null;
let phGrid = 'auto'; // 'auto' keeps each bar's own steps; a number re-grids
let phBarSteps = [];
let phWorkingBars = [];
let phWinStart = 0;
let phKey = '';
let phAnchor = null;
let phViewBase = 48; // lowest MIDI note of the visible three-octave window
const phEdits = new Map();

const phGroupOf = (name) => PH_GROUP_DEFS.find((g) => g.re.test(name)) || PH_GROUP_OTHER;
const phGridKey = () => (phGrid === 'auto' ? 'auto' : String(phGrid));
const phBarCount = () => (phSel ? phSel.bars.length : 0);
const phWinSize = () => Math.min(PH_WIN_BARS, phBarCount());
const phWinStartMax = () => Math.max(0, phBarCount() - phWinSize());
const phWinIndices = () => {
  const total = phBarCount();
  if (!total) return [];
  const start = Math.min(Math.max(0, phWinStart), phWinStartMax());
  const size = Math.min(phWinSize(), total - start);
  return Array.from({ length: size }, (_, i) => start + i);
};
const phVisibleSteps = () => phWinIndices().reduce((n, b) => n + (phBarSteps[b] || 1), 0);
const phStepsText = () => {
  const set = [...new Set(phBarSteps)];
  if (!set.length) return 'no bars';
  if (set.length === 1) return `${set[0]} steps/bar`;
  if (phBarSteps.length <= 8) return `${phBarSteps.join('/')} steps`;
  return `mixed ${Math.min(...set)}–${Math.max(...set)} steps`;
};

function phSetStatus(text, err = false) {
  const el = $('phStatus');
  if (!el) return;
  el.textContent = text || '';
  el.classList.toggle('err', !!err);
}

function phEnsureWorking() {
  if (!phSel) { phWorkingBars = []; phBarSteps = []; phKey = ''; return; }
  phKey = `${phSel.name}#${phGridKey()}`;
  const want = phSel.tokens.map((t) => barStepsFor(t, phGrid));
  const saved = phEdits.get(phKey);
  if (saved && saved.length === phSel.bars.length && saved.every((b, i) => b.length === want[i])) {
    phWorkingBars = saved.map((b) => b.slice());
    phBarSteps = want;
    return;
  }
  phBarSteps = want;
  phWorkingBars = phSel.tokens.map((t) => resampleForGrid(t, phGrid));
}

function phLoad(name) {
  const prevName = phSel?.name;
  phSel = phList.find((p) => p.name === name) || phSel;
  if (!phSel) { phWorkingBars = []; phBarSteps = []; phRenderGrid(); return; }
  try { localStorage.setItem(PH_STORE_KEY, phSel.name); } catch {}
  phGrid = 'auto';
  phWinStart = 0;
  const stepsSel = $('phSteps');
  if (stepsSel) stepsSel.value = 'auto';
  phEnsureWorking();
  if (phSel.name !== prevName) phFitView();
  phRenderGrid();
  phCenterScroll();
}

function phRebuildSelect() {
  const sel = $('phName');
  if (!sel) return;
  const groups = new Map();
  for (const p of phList) {
    const g = phGroupOf(p.name);
    if (!groups.has(g.id)) groups.set(g.id, { g, items: [] });
    groups.get(g.id).items.push(p);
  }
  sel.innerHTML = '';
  const groupOrder = new Map(PH_GROUP_DEFS.map((g, i) => [g.id, i]));
  const ordered = [...groups.values()].sort(
    (a, b) => (groupOrder.get(a.g.id) ?? 99) - (groupOrder.get(b.g.id) ?? 99),
  );
  for (const { g, items } of ordered) {
    const og = document.createElement('optgroup');
    og.label = g.title;
    for (const p of items) {
      const o = document.createElement('option');
      o.value = p.name;
      o.textContent = p.unsupported ? `${p.name} (unsupported)` : p.name;
      o.disabled = p.unsupported;
      og.appendChild(o);
    }
    sel.appendChild(og);
  }
  let want = '';
  try { want = localStorage.getItem(PH_STORE_KEY) || ''; } catch {}
  const pick = phList.find((p) => p.name === want && !p.unsupported)
    || phList.find((p) => !p.unsupported && phGroupOf(p.name).id === 'riff')
    || phList.find((p) => !p.unsupported)
    || phList[0];
  if (pick) {
    sel.value = pick.name;
    phLoad(pick.name);
  }
}

function phPhraseRange() {
  const set = new Set();
  if (phSel) {
    for (const toks of phSel.tokens) {
      for (const t of toks || []) {
        const midi = phNoteMidi(t);
        if (midi !== null) set.add(midi);
      }
    }
  }
  for (const bar of phWorkingBars) {
    for (const t of bar) {
      const midi = phNoteMidi(t);
      if (midi !== null) set.add(midi);
    }
  }
  if (!set.size) return null;
  return { lo: Math.min(...set), hi: Math.max(...set) };
}

// Keep the window at a fixed three octaves so the popup never changes height,
// and centre it on the phrase's own range so its notes stay in view.
function phFitView() {
  const r = phPhraseRange();
  if (!r) return;
  const mid = (r.lo + r.hi) / 2;
  const base = Math.round(mid - (PH_VIEW_SPAN - 1) / 2);
  phViewBase = clamp(base, 0, 120 - PH_VIEW_SPAN);
}

function phPitchRows() {
  const rows = [];
  for (let midi = phViewBase + PH_VIEW_SPAN - 1; midi >= phViewBase; midi--) rows.push(midi);
  return rows;
}

function phViewShift(dir) {
  phViewBase = clamp(phViewBase + dir * 12, 0, 120 - PH_VIEW_SPAN);
  phRenderGrid();
}

function phToggleStep(barIndex, step, midi) {
  const bar = phWorkingBars[barIndex];
  if (!bar || step >= bar.length) return;
  const cur = bar[step];
  const curMidi = cur && cur !== '~' ? phNoteMidi(cur) : null;
  const placing = curMidi !== midi;
  bar[step] = placing ? phMidiLabel(midi) : '~';
  if (phKey) phEdits.set(phKey, phWorkingBars.map((b) => b.slice()));
  // Update only this bar+step column: never rebuild the table on a click.
  const body = $('phBody');
  if (body) {
    for (const btn of body.querySelectorAll(`.ph-cell[data-bar="${barIndex}"][data-step="${step}"]`)) {
      const on = placing && Number(btn.dataset.midi) === midi;
      btn.classList.toggle('on', on);
      const note = phMidiLabel(Number(btn.dataset.midi));
      btn.setAttribute(
        'aria-label',
        `${on ? 'clear' : 'place'} ${note} on bar ${barIndex + 1} step ${step + 1}`,
      );
    }
  }
  phSetStatus('unsaved — Apply to code');
}

function phUpdatePager() {
  const pager = $('phPages');
  if (!pager) return;
  const total = phBarCount();
  const size = phWinSize();
  pager.hidden = total <= size;
  const start = Math.min(Math.max(0, phWinStart), phWinStartMax());
  const end = Math.min(start + size, total);
  const label = $('phBarsLabel');
  if (label) label.textContent = total ? `${start + 1}–${end} / ${total}` : '';
  const prev = $('phBarsPrev');
  const next = $('phBarsNext');
  if (prev) prev.disabled = start <= 0;
  if (next) next.disabled = start >= phWinStartMax();
}

function phRenderGrid() {
  const body = $('phBody');
  if (!body) return;
  const keptScroll = body.scrollTop;
  const octWrap = document.querySelector('#phrasePop .ph-oct');
  if (!phSel) {
    if (octWrap) octWrap.hidden = true;
    const pages = $('phPages');
    if (pages) pages.hidden = true;
    body.innerHTML = '<div class="ph-empty">no phrase constants found in this track</div>';
    $('phApply').disabled = true;
    return;
  }
  if (phSel.unsupported) {
    if (octWrap) octWrap.hidden = true;
    const pages = $('phPages');
    if (pages) pages.hidden = true;
    body.innerHTML = '<div class="ph-empty">this phrase uses mini-notation accents (* / , &lt;…&gt;) or non-note tokens — piano editing is off for it</div>';
    $('phApply').disabled = true;
    $('phHint').textContent = phSel.name;
    return;
  }
  if (octWrap) octWrap.hidden = false;
  if (!phWorkingBars.length || phWorkingBars.length !== phSel.bars.length) phEnsureWorking();
  phWinStart = Math.min(Math.max(0, phWinStart), phWinStartMax());
  const vis = phWinIndices();
  const rows = phPitchRows();
  const bars = phSel.bars.length;
  const table = document.createElement('table');
  table.className = 'ph';
  const thead = document.createElement('thead');

  const barRow = document.createElement('tr');
  barRow.className = 'ph-bars';
  const corner = document.createElement('th');
  corner.className = 'ph-corner';
  corner.rowSpan = 2;
  corner.textContent = 'bar';
  barRow.appendChild(corner);
  for (const b of vis) {
    const th = document.createElement('th');
    th.className = 'ph-barhead';
    th.colSpan = phBarSteps[b] || 1;
    th.textContent = String(b + 1);
    barRow.appendChild(th);
  }
  thead.appendChild(barRow);

  const stepRow = document.createElement('tr');
  stepRow.className = 'ph-steps';
  for (const b of vis) {
    const steps = phBarSteps[b] || 1;
    for (let s = 0; s < steps; s++) {
      const th = document.createElement('th');
      th.className = 'ph-step'
        + (s === 0 ? ' ph-bar' : '')
        + (s % 4 === 0 ? ' ph-4' : '');
      th.textContent = String(s + 1);
      stepRow.appendChild(th);
    }
  }
  thead.appendChild(stepRow);
  table.appendChild(thead);

  const tb = document.createElement('tbody');
  for (const midi of rows) {
    const pc = ((midi % 12) + 12) % 12;
    const tr = document.createElement('tr');
    const key = document.createElement('td');
    key.className = 'ph-key ' + (PH_BLACK.has(pc) ? 'black' : 'white') + (pc === 0 ? ' ph-c' : '');
    key.textContent = phMidiLabel(midi);
    tr.appendChild(key);
    for (const b of vis) {
      const bar = phWorkingBars[b] || [];
      const steps = phBarSteps[b] || 1;
      for (let s = 0; s < steps; s++) {
        const td = document.createElement('td');
        td.className = 'ph-slot'
          + (s === 0 ? ' ph-bar' : '')
          + (s % 4 === 0 ? ' ph-4' : '')
          + (pc === 0 ? ' ph-c' : '');
        const tok = bar[s];
        const on = !!tok && tok !== '~' && phNoteMidi(tok) === midi;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ph-cell' + (on ? ' on' : '');
        btn.dataset.bar = String(b);
        btn.dataset.step = String(s);
        btn.dataset.midi = String(midi);
        btn.title = `${phMidiLabel(midi)} · bar ${b + 1} step ${s + 1}`;
        btn.setAttribute('aria-label', `${on ? 'clear' : 'place'} ${phMidiLabel(midi)} on bar ${b + 1} step ${s + 1}`);
        td.appendChild(btn);
        tr.appendChild(td);
      }
    }
    tb.appendChild(tr);
  }
  table.appendChild(tb);
  body.innerHTML = '';
  body.appendChild(table);
  body.scrollTop = keptScroll;
  $('phHint').textContent = `${phSel.name} · ${bars} bar${bars === 1 ? '' : 's'} · ${phStepsText()}`;
  const range = phPhraseRange();
  const outside = !!range && (range.lo < phViewBase || range.hi > phViewBase + PH_VIEW_SPAN - 1);
  const oct = $('phRange');
  if (oct) {
    oct.textContent = `${phMidiLabel(phViewBase)}–${phMidiLabel(phViewBase + PH_VIEW_SPAN - 1)}`;
    oct.classList.toggle('off-screen', outside);
    oct.title = outside ? 'some notes are outside the visible three octaves — use oct − / +' : '';
  }
  $('phApply').disabled = false;
  phPlace();
  phUpdatePager();
}

// The popup covers #root exactly. Width is the priority: cells are sized from
// the available width and the leftover goes to the key column, so no black gap
// stays on the right. At the 14px cell / 30px key floors the body scrolls.
function phPlace() {
  const el = $('phrasePop');
  const root = $('root');
  if (!el || !root || !el.classList.contains('open')) return;
  const r = root.getBoundingClientRect();
  el.style.left = `${Math.round(r.left)}px`;
  el.style.top = `${Math.round(r.top)}px`;
  el.style.width = `${Math.round(r.width)}px`;
  el.style.height = `${Math.round(r.height)}px`;

  const body = $('phBody');
  if (!body) return;
  const steps = Math.max(1, phVisibleSteps());
  const innerW = Math.max(0, body.clientWidth - 2);
  // Fit by width first, then plug the rest with the key column.
  const cell = Math.max(PH_CELL_MIN, Math.floor((innerW - PH_KEY_MIN) / steps));
  const keyW = Math.max(PH_KEY_MIN, innerW - steps * cell);
  el.style.setProperty('--ph-cell', `${cell}px`);
  el.style.setProperty('--ph-key-w', `${keyW}px`);
}

// The three-octave grid is taller than the editor area, so bring the phrase's
// own rows into the visible part of the scrollable body after a render.
function phCenterScroll() {
  const body = $('phBody');
  const r = phPhraseRange();
  if (!body || !r) return;
  const cell = parseFloat(getComputedStyle(body).getPropertyValue('--ph-cell')) || 18;
  const mid = (r.lo + r.hi) / 2;
  const row = PH_VIEW_SPAN - 1 - (mid - phViewBase);
  const headH = 18 + cell; // bar-head row + step-head row
  body.scrollTop = Math.max(0, headH + (row + 0.5) * cell - body.clientHeight / 2);
}

async function phApply() {
  if (!getMirror()?.editor || !phSel || phSel.unsupported) return;
  const src = getMirror().editor.state.doc.toString();
  const info = phScanPhrases(src).find((p) => p.name === phSel.name);
  if (!info || !info.strings.length) {
    phSetStatus('phrase moved in code — reopen the editor', true);
    return;
  }
  const changes = [];
  const n = Math.min(info.bars.length, phWorkingBars.length);
  for (let i = 0; i < n; i++) {
    const text = phComposeBar(info.bars[i], phWorkingBars[i].join(' '));
    if (text === info.bars[i]) continue;
    const s = info.strings[i];
    if (!s) continue;
    const q = s.quote || "'";
    changes.push({
      from: s.start + 1,
      to: s.end - 1,
      insert: text.replace(/\\/g, '\\\\').split(q).join('\\' + q),
    });
  }
  if (!changes.length) {
    phSetStatus('no changes');
    return;
  }
  const name = phSel.name;
  for (const ch of changes.sort((a, b) => b.from - a.from)) {
    getMirror().editor.dispatch({ changes: ch });
  }
  for (const k of [...phEdits.keys()]) if (k.startsWith(name + '#')) phEdits.delete(k);
  phList = phScanPhrases(getMirror().editor.state.doc.toString());
  phSel = phList.find((p) => p.name === name) || phSel;
  phGrid = 'auto';
  phWinStart = 0;
  const stepsSel = $('phSteps');
  if (stepsSel) stepsSel.value = 'auto';
  phEnsureWorking();
  phRenderGrid();
  phSetStatus('applied — code updated');
  onStatus('phrase applied');
  try {
    await getMirror().evaluate();
  } catch (e) {
    phSetStatus(e?.message || 'eval failed', true);
    onStatus(e?.message || 'eval failed', true);
  }
}

function ensurePhrasePop() {
  let el = $('phrasePop');
  if (el) return el;
  el = document.createElement('div');
  el.id = 'phrasePop';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'phrase editor');
  el.innerHTML = `
    <div class="ph-head">
      <label>phrase <select id="phName"></select></label>
      <label>steps <select id="phSteps"><option value="auto" selected>auto</option><option value="4">4</option><option value="8">8</option><option value="12">12</option><option value="16">16</option></select></label>
      <span class="ph-pages" id="phPages" hidden>
        <button type="button" id="phBarsPrev" title="previous bars">‹</button>
        <span id="phBarsLabel"></span>
        <button type="button" id="phBarsNext" title="next bars">›</button>
      </span>
      <span class="ph-hint" id="phHint"></span>
    </div>
    <div class="ph-body" id="phBody"></div>
    <div class="ph-foot">
      <span class="ph-oct">
        <button type="button" id="phOctDown" title="octave down">−</button>
        <span id="phRange"></span>
        <button type="button" id="phOctUp" title="octave up">+</button>
      </span>
      <span class="ph-status" id="phStatus"></span>
      <button type="button" class="save" id="phApply" title="apply to code">Apply</button>
      <button type="button" id="phClose">Close</button>
    </div>`;
  document.body.appendChild(el);
  $('phBody').addEventListener('click', (e) => {
    const btn = e.target.closest?.('.ph-cell');
    if (!btn) return;
    const bar = Number(btn.dataset.bar);
    const step = Number(btn.dataset.step);
    const midi = Number(btn.dataset.midi);
    if (Number.isFinite(bar) && Number.isFinite(step) && Number.isFinite(midi)) {
      phToggleStep(bar, step, midi);
    }
  });
  $('phBarsPrev').addEventListener('click', () => {
    phWinStart = Math.max(0, phWinStart - phWinSize());
    phRenderGrid();
    phCenterScroll();
  });
  $('phBarsNext').addEventListener('click', () => {
    phWinStart = Math.min(phWinStartMax(), phWinStart + phWinSize());
    phRenderGrid();
    phCenterScroll();
  });
  $('phName').addEventListener('change', () => {
    phLoad($('phName').value);
  });
  $('phSteps').addEventListener('change', () => {
    if (!phSel) return;
    const value = $('phSteps').value;
    if (value === 'auto') {
      phGrid = 'auto';
      phEnsureWorking();
      phSetStatus('auto grid restored');
    } else {
      const n = Number(value) || 16;
      phGrid = n;
      const saved = phEdits.get(`${phSel.name}#${n}`);
      if (saved && saved.length === phSel.bars.length && saved.every((b) => b.length === n)) {
        phWorkingBars = saved.map((b) => b.slice());
      } else {
        phWorkingBars = phWorkingBars.map((b) => phResample(b, n));
      }
      phBarSteps = phWorkingBars.map((b) => b.length || n);
      phKey = `${phSel.name}#${n}`;
      phEdits.set(phKey, phWorkingBars.map((b) => b.slice()));
      phSetStatus(`re-grid ${n} — Apply to code`);
    }
    phRenderGrid();
    phCenterScroll();
  });
  $('phApply').addEventListener('click', phApply);
  $('phClose').addEventListener('click', closePhraseEditor);
  $('phOctDown').addEventListener('click', () => phViewShift(-1));
  $('phOctUp').addEventListener('click', () => phViewShift(1));
  window.addEventListener('resize', phPlace);
  return el;
}

function openPhraseEditor(btn) {
  const el = ensurePhrasePop();
  phAnchor = btn || null;
  const src = getMirror()?.editor?.state?.doc?.toString?.() ?? '';
  phList = src ? phScanPhrases(src) : [];
  el.classList.add('open');
  btn?.classList.add('on');
  phSetStatus('');
  if (!phList.length) {
    $('phName').innerHTML = '';
    $('phHint').textContent = '';
    phSel = null;
    phWorkingBars = [];
    phRenderGrid();
    phSetStatus('nothing to edit in this track', true);
  } else {
    phRebuildSelect();
  }
  // In the stacked layout #root can be scrolled out of view; bring it back so
  // the popup that covers it is actually visible.
  $('root')?.scrollIntoView({ block: 'nearest' });
  phPlace();
  $('phName')?.focus();
}

function closePhraseEditor() {
  const el = $('phrasePop');
  if (!el) return;
  el.classList.remove('open');
  phAnchor?.classList.remove('on');
}

function bindPhraseEditor() {
  const btn = $('phraseBtn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    if ($('phrasePop')?.classList.contains('open')) {
      closePhraseEditor();
      return;
    }
    openPhraseEditor(btn);
  });
}


export function initPhraseEditor(deps = {}) {
  if (typeof deps.getMirror === 'function') getMirror = deps.getMirror;
  if (typeof deps.status === 'function') onStatus = deps.status;
  bindPhraseEditor();
}

// Reused by the section popup to resolve "which phrase is playing here".
export { phScanPhrases as scanPhrases };
