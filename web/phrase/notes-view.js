import { PH_BLACK, PH_VIEW_SPAN, S, phIsDrums, phStepsText, phWinIndices, phWinStartMax } from './state.js';
import { $ } from '/web/dom.js';
import { midiLabel as phMidiLabel } from '/web/phrase-parse.js';

export function phRenderVoiceBadge() {
  const el = $('phVoice');
  if (!el) return;
  if (phIsDrums()) {
    el.hidden = true;
    el.textContent = '';
    el.title = '';
    el.className = 'ph-voice';
    return;
  }
  if (!S.phVoice || !S.phSel) {
    el.hidden = true;
    el.textContent = '';
    el.title = '';
    el.className = 'ph-voice';
  } else {
    const i = S.fn.phActiveIndex();
    const layers = i >= 0 ? S.fn.phLayersOf(i).length : 0;
    const cap = S.fn.phLayerCap();
    const over = layers > cap;
    const name = S.phVoice.name ? ` · ${S.phVoice.name}` : '';
    el.hidden = false;
    el.className = 'ph-voice ' + S.phVoice.polyphony + (over ? ' over' : '');
    el.textContent = S.phVoice.polyphony === 'mono'
      ? `MONO${name}${over ? ' · 1 layer plays' : ''}`
      : `POLY ${cap}${name}${over ? ` · ${cap}/${layers} layers play` : ''}`;
    el.title = over
      ? `${S.phVoice.name || 'This voice'} plays only ${cap} of ${layers} layers in bar ${i + 1}; extra layers stay for voices sharing this pattern.`
      : S.phVoice.polyphony === 'mono'
        ? `${S.phVoice.name || 'voice'} is monophonic — chords collapse to the first layer on playback`
        : `${S.phVoice.name || 'voice'} can play up to ${cap} simultaneous notes`;
  }
  S.fn.phSyncChordBox();
}

export function phRenderLayerTools() {
  const wrap = $('phLayers');
  if (!wrap) return;
  if (phIsDrums()) { wrap.replaceChildren(); return; }
  const i = S.fn.phActiveIndex();
  if (i < 0) { wrap.replaceChildren(); return; }
  const list = S.fn.phLayersOf(i);
  const cap = S.fn.phLayerCap();
  const caption = document.createElement('span');
  caption.className = 'ph-layers-cap';
  caption.textContent = 'layers';
  const btns = list.map((layer, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'L' + (idx + 1);
    b.className = idx === 0 ? 'on layer-1' : `layer-${Math.min(idx + 1, 4)}`;
    b.title = idx === 0 ? 'active layer' : `switch to layer ${idx + 1} (old active becomes a ghost)`;
    if (idx > 0) b.addEventListener('click', () => S.fn.phSetLayer(idx));
    return b;
  });
  const add = document.createElement('button');
  add.type = 'button';
  add.textContent = '+ layer';
  add.title = cap === 1
    ? 'mono voice: one layer only'
    : cap === Infinity ? 'add a new empty layer and paint it' : `add a new layer (max ${cap})`;
  add.disabled = S.fn.phLockedBar(i) || list.length >= cap;
  add.addEventListener('click', S.fn.phLayerAdd);
  const drop = document.createElement('button');
  drop.type = 'button';
  drop.textContent = '− layer';
  drop.title = 'remove the active layer and return to the previous one';
  drop.disabled = list.length < 2;
  drop.addEventListener('click', S.fn.phLayerDrop);
  wrap.replaceChildren(caption, ...btns, add, drop);
}

export function phSetStatus(text, err = false) {
  const el = $('phStatus');
  if (!el) return;
  el.textContent = text || '';
  el.classList.toggle('err', !!err);
}

export function phRenderGrid() {
  const body = $('phBody');
  if (!body) return;
  const pop = $('phrasePop');
  pop?.classList.toggle('drum-mode', !!S.phSel && phIsDrums());
  if (S.phSel && phIsDrums()) {
    S.fn.phRenderDrumGrid();
    return;
  }
  const keptScroll = body.scrollTop;
  const keptLeft = body.scrollLeft;
  const octWrap = document.querySelector('#phrasePop .ph-oct');
  if (!S.phSel) {
    if (octWrap) octWrap.hidden = true;
    const pages = $('phPages');
    if (pages) pages.hidden = true;
    body.innerHTML = '<div class="ph-empty">no phrase constants found in this track</div>';
    $('phApply').disabled = true;
    return;
  }
  if (!S.phWorkingBars.length || S.phWorkingBars.length !== S.phSel.bars.length) S.fn.phEnsureWorking();
  const layered = S.phSel.tokens.some((t) => t === null);
  const hasAnything = S.phSel.tokens.some((t) => t !== null) || S.phExtraView.some((x) => x.length);
  if (!hasAnything) {
    if (octWrap) octWrap.hidden = true;
    const pages = $('phPages');
    if (pages) pages.hidden = true;
    body.innerHTML = '';
    const empty = document.createElement('div');
    empty.className = 'ph-empty';
    empty.textContent = S.phSel.reason
      ? `piano editing is off — ${S.phSel.reason}`
      : 'this phrase uses mini-notation accents or non-note tokens — piano editing is off for it';
    body.appendChild(empty);
    $('phApply').disabled = true;
    $('phHint').textContent = S.phSel.name;
    return;
  }
  if (octWrap) octWrap.hidden = false;
  S.phWinStart = Math.min(Math.max(0, S.phWinStart), phWinStartMax());
  const vis = phWinIndices();
  if (vis.length && !vis.includes(S.phActiveBar)) S.phActiveBar = vis[0];
  const rows = S.fn.phPitchRows();
  const bars = S.phSel.bars.length;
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
    th.colSpan = S.phBarSteps[b] || 1;
    th.dataset.bar = String(b);
    th.title = `select bar ${b + 1}`;
    th.textContent = String(b + 1);
    barRow.appendChild(th);
  }
  thead.appendChild(barRow);

  const stepRow = document.createElement('tr');
  stepRow.className = 'ph-steps';
  for (const b of vis) {
    const steps = S.phBarSteps[b] || 1;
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
  const owners = new Map();
  for (const b of vis) {
    const bar = S.phWorkingBars[b] || [];
    owners.set(b, bar.map((_, s) => S.fn.phNoteOwner(bar, s)));
  }
  for (const midi of rows) {
    const pc = ((midi % 12) + 12) % 12;
    const tr = document.createElement('tr');
    const key = document.createElement('td');
    key.className = 'ph-key ' + (PH_BLACK.has(pc) ? 'black' : 'white') + (pc === 0 ? ' ph-c' : '');
    key.textContent = phMidiLabel(midi);
    tr.appendChild(key);
    for (const b of vis) {
      const bar = S.phWorkingBars[b] || [];
      const steps = S.phBarSteps[b] || 1;
      const ownRow = owners.get(b) || [];
      for (let s = 0; s < steps; s++) {
        const td = document.createElement('td');
        td.className = 'ph-slot'
          + (s === 0 ? ' ph-bar' : '')
          + (s % 4 === 0 ? ' ph-4' : '')
          + (pc === 0 ? ' ph-c' : '');
        const tok = bar[s];
        const own = ownRow[s];
        const on = !!own && own.start === s && own.midi === midi;
        const hold = !!own && tok === '-' && own.midi === midi;
        // Extra layers of a rich bar: drawn as ghosts, never editable.
        // Layer 2 is blue, layer 3 orange, layer 4+ purple; layers beyond the
        // opened voice's cap are dimmed so a mono/capped voice shows what plays.
        let ghost = false;
        let ghostHold = false;
        let ghostL = 0;
        const cap = S.fn.phLayerCap();
        for (let li = 0; li < (S.phExtraView[b] || []).length; li++) {
          const layer = S.phExtraView[b][li];
          const g = S.fn.phNoteOwner(layer, s);
          if (!g) continue;
          if (g.start === s && g.midi === midi) {
            ghost = true;
            if (!ghostL) ghostL = li + 2;
          }
          if (layer[s] === '-' && g.midi === midi) {
            ghostHold = true;
            if (!ghostL) ghostL = li + 2;
          }
        }
        const ghostOver = ghost && ghostL > cap;
        const ghostCls = Math.min(4, ghostL || 2);
        const locked = S.fn.phLockedBar(b);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ph-cell' + (on ? ' on' : '') + (hold ? ' hold' : '')
          + (ghost ? ` ghost ghost-l${ghostCls}` : '')
          + (ghostHold ? ` ghost-hold ghost-hold-l${ghostCls}` : '')
          + (ghostOver ? ' over-cap' : '')
          + (locked ? ' locked' : '');
        btn.dataset.bar = String(b);
        btn.dataset.step = String(s);
        btn.dataset.midi = String(midi);
        btn.title = `${phMidiLabel(midi)} · bar ${b + 1} step ${s + 1}`
          + (S.fn.phChordAllowed() ? ' · shift-click (or chord mode): toggle chord note' : '');
        btn.setAttribute(
          'aria-label',
          `${on || hold ? 'clear' : 'place'} ${phMidiLabel(midi)} on bar ${b + 1} step ${s + 1}${hold ? ' (held)' : ''}`,
        );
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
  body.scrollLeft = keptLeft;
  $('phHint').textContent = `${S.phSel.name} · ${bars} bar${bars === 1 ? '' : 's'} · ${phStepsText()}${layered ? ' · layered' : ''}`;
  const range = S.fn.phPhraseRange();
  const outside = !!range && (range.lo < S.phViewBase || range.hi > S.phViewBase + PH_VIEW_SPAN - 1);
  const oct = $('phRange');
  if (oct) {
    oct.textContent = `${phMidiLabel(S.phViewBase)}–${phMidiLabel(S.phViewBase + PH_VIEW_SPAN - 1)}`;
    oct.classList.toggle('off-screen', outside);
    oct.title = outside ? 'some notes are outside the visible three octaves — use oct − / +' : '';
  }
  $('phApply').disabled = !S.fn.phCanApply();
  S.fn.phPlace();
  S.fn.phUpdatePager();
  S.fn.phUpdateBarTools();
}
