import { PH_BLACK, PH_VIEW_SPAN, S, phStepsText, phWinStartMax } from './state.js';
import { $ } from '/web/dom.js';
import { midiLabel as phMidiLabel } from '/web/phrase-parse.js';
import { buildGridHead } from './grid.js';

export function phRenderVoiceBadge() {
  S.fn.curMode().renderVoiceBadge();
}

export function phRenderLayerTools() {
  S.fn.curMode().renderLayerTools();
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
  pop?.classList.toggle('drum-mode', !!S.phSel && S.fn.curMode().isDrumGrid);
  if (S.phSel && S.fn.curMode().isDrumGrid) {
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
  const { thead, vis } = buildGridHead('bar');
  const rows = S.fn.phPitchRows();
  const bars = S.phSel.bars.length;
  const table = document.createElement('table');
  table.className = 'ph';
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
