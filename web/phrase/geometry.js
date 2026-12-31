import { PH_CELL_MIN, PH_DRUM_CELL_MIN, PH_DRUM_CHROME_H, PH_DRUM_ROW_DEFAULT, PH_DRUM_ROW_MAX, PH_DRUM_ROW_MIN, PH_GEO_KEY, PH_KEY_MIN, PH_MIN_H, PH_MIN_W, PH_VIEW_SPAN, S, phIsDrums, phVisibleSteps } from './state.js'
import { $, clamp } from '/web/dom.js'
import { drumInstrumentLabel } from '/web/drum-model.js'
import { noteMidi as phNoteMidi } from '/web/phrase-parse.js'


export function phPhraseRange() {
  if (phIsDrums()) return null;
  const set = new Set();
  if (S.phSel) {
    for (const toks of S.phSel.tokens) {
      for (const t of toks || []) {
        const midi = phNoteMidi(t);
        if (midi !== null) set.add(midi);
      }
    }
  }
  for (const bar of S.phWorkingBars) {
    for (const t of bar) {
      const midi = phNoteMidi(t);
      if (midi !== null) set.add(midi);
    }
  }
  for (const layers of S.phExtraView) {
    for (const bar of layers) {
      for (const t of bar) {
        const midi = phNoteMidi(t);
        if (midi !== null) set.add(midi);
      }
    }
  }
  if (!set.size) return null;
  return { lo: Math.min(...set), hi: Math.max(...set) };
}

// Keep the window at a fixed three octaves so the popup never changes height,
// and centre it on the phrase's own range so its notes stay in view.

export function phFitView() {
  const r = phPhraseRange();
  if (!r) return;
  const mid = (r.lo + r.hi) / 2;
  const base = Math.round(mid - (PH_VIEW_SPAN - 1) / 2);
  S.phViewBase = clamp(base, 0, 120 - PH_VIEW_SPAN);
}

export function phPitchRows() {
  const rows = [];
  for (let midi = S.phViewBase + PH_VIEW_SPAN - 1; midi >= S.phViewBase; midi--) rows.push(midi);
  return rows;
}

export function phViewShift(dir) {
  S.phViewBase = clamp(S.phViewBase + dir * 12, 0, 120 - PH_VIEW_SPAN);
  S.fn.phRenderGrid();
}

export function phLoadGeo() {
  try {
    const raw = JSON.parse(localStorage.getItem(PH_GEO_KEY) || 'null');
    if (raw && [raw.left, raw.top, raw.width, raw.height].every((n) => Number.isFinite(Number(n)))) {
      return { left: Number(raw.left), top: Number(raw.top), width: Number(raw.width), height: Number(raw.height) };
    }
  } catch {}
  return null;
}

export function phSaveGeo() {
  if (!S.phGeo) return;
  try { localStorage.setItem(PH_GEO_KEY, JSON.stringify(S.phGeo)); } catch {}
}

export function phDefaultGeo() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = 8;
  let width = Math.round(vw * 0.66);
  const rr = $('right')?.getBoundingClientRect?.();
  if (rr && rr.width >= 240) width = Math.round(rr.width);
  width = Math.max(PH_MIN_W, Math.min(vw - margin * 2, width));
  let height = Math.round((vh * 2) / 3);
  if (S.phSel && phIsDrums()) {
    // 16-lane kit: open tall enough that the whole grid fits without a
    // vertical scrollbar; phPlace() shrinks rows further if the window is small.
    const lanes = S.phDrum?.ids?.length || 16;
    height = Math.max(height, lanes * PH_DRUM_ROW_DEFAULT + PH_DRUM_CHROME_H);
  }
  height = Math.max(PH_MIN_H, Math.min(vh - margin * 2, height));
  return {
    left: Math.max(margin, vw - width - margin),
    top: Math.max(margin, vh - height - margin),
    width,
    height,
  };
}

// Fit the grid to the body: cells/key column shrink horizontally (down to a
// sliver) and drum rows shrink vertically so neither scrollbar appears unless
// the window is truly too small to hold anything.

export function phFitGrid(el, body, table, isDrums, steps) {
  const innerW = Math.max(0, body.clientWidth - 1);
  let keyW;
  let cell;
  if (isDrums) {
    // Label-sized key column, then cells share whatever is left; the key
    // column absorbs the remainder so the table fills the body exactly.
    let longest = 0;
    for (const id of S.phDrum?.ids || []) {
      longest = Math.max(longest, String(S.phDrum.labels?.[id] || drumInstrumentLabel(id)).length);
    }
    const want = Math.min(150, Math.max(96, Math.ceil(longest * 5.9) + 62));
    const maxKey = Math.max(PH_KEY_MIN, Math.min(want, innerW - steps * PH_DRUM_CELL_MIN));
    keyW = Math.max(PH_KEY_MIN, Math.min(maxKey, innerW * 0.42));
    cell = Math.max(PH_DRUM_CELL_MIN, (innerW - keyW) / steps);
    if (keyW + steps * cell < innerW) keyW = innerW - steps * cell;
  } else {
    // Fit by width first, then plug the rest with the key column. Fractional px
    // keeps cell lines smooth on resize (no even-pixel snapping / jumping).
    cell = Math.max(PH_CELL_MIN, (innerW - PH_KEY_MIN) / steps);
    keyW = Math.max(PH_KEY_MIN, innerW - steps * cell);
  }
  el.style.setProperty('--ph-cell', `${cell}px`);
  el.style.setProperty('--ph-key-w', `${keyW}px`);
  if (table) table.style.width = `${keyW + steps * cell}px`;

  if (!isDrums || !table) return;
  const rows = table.querySelectorAll('tbody tr').length;
  if (!rows) return;
  const theadH = table.querySelector('thead')?.offsetHeight || 38;
  const innerH = Math.max(0, body.clientHeight - 1);
  const rowH = Math.max(
    PH_DRUM_ROW_MIN,
    Math.min(PH_DRUM_ROW_MAX, (innerH - theadH) / rows),
  );
  el.style.setProperty('--ph-drum-row-h', `${rowH}px`);
}

export function phPlace() {
  const el = $('phrasePop');
  if (!el || !el.classList.contains('open')) return;
  if (!S.phGeo) S.phGeo = phLoadGeo() || phDefaultGeo();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const minW = Math.min(PH_MIN_W, vw - 8);
  const minH = Math.min(PH_MIN_H, vh - 8);
  const width = Math.max(minW, Math.min(vw - 8, Math.round(S.phGeo.width)));
  const height = Math.max(minH, Math.min(vh - 8, Math.round(S.phGeo.height)));
  const left = Math.max(4, Math.min(vw - Math.min(120, width), Math.round(S.phGeo.left)));
  const top = Math.max(4, Math.min(vh - 40, Math.round(S.phGeo.top)));
  S.phGeo = { left, top, width, height };
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
  el.style.width = `${width}px`;
  el.style.height = `${height}px`;

  const body = $('phBody');
  if (!body) return;
  const steps = Math.max(1, phVisibleSteps());
  const isDrums = !!S.phSel && phIsDrums();
  const table = body.querySelector('table.ph');
  phFitGrid(el, body, table, isDrums, steps);
}

export function phWinDragStart(e, mode) {
  const el = $('phrasePop');
  if (!el || e.button !== 0) return;
  S.fn.closeDrumPicker();
  const r = el.getBoundingClientRect();
  S.phWinDrag = { mode, startX: e.clientX, startY: e.clientY, left: r.left, top: r.top, width: r.width, height: r.height };
  el.classList.add('ph-dragging');
  e.preventDefault();
  window.addEventListener('pointermove', phWinDragMove);
  window.addEventListener('pointerup', phWinDragEnd, { once: true });
}

export function phWinDragMove(e) {
  if (!S.phWinDrag) return;
  const d = S.phWinDrag;
  const dx = e.clientX - d.startX;
  const dy = e.clientY - d.startY;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (d.mode === 'move') {
    S.phGeo = {
      left: Math.max(4, Math.min(vw - 80, d.left + dx)),
      top: Math.max(4, Math.min(vh - 40, d.top + dy)),
      width: d.width,
      height: d.height,
    };
  } else if (d.mode === 'se') {
    S.phGeo = {
      left: d.left,
      top: d.top,
      width: Math.max(PH_MIN_W, Math.min(vw - d.left - 4, d.width + dx)),
      height: Math.max(PH_MIN_H, Math.min(vh - d.top - 4, d.height + dy)),
    };
  } else if (d.mode === 'nw') {
    const right = d.left + d.width;
    const bottom = d.top + d.height;
    const width = Math.max(PH_MIN_W, Math.min(right - 4, d.width - dx));
    const height = Math.max(PH_MIN_H, Math.min(bottom - 4, d.height - dy));
    S.phGeo = { left: right - width, top: bottom - height, width, height };
  }
  phPlace();
}

export function phWinDragEnd() {
  if (!S.phWinDrag) return;
  S.phWinDrag = null;
  window.removeEventListener('pointermove', phWinDragMove);
  $('phrasePop')?.classList.remove('ph-dragging');
  phSaveGeo();
}

// The three-octave grid is taller than the editor area, so bring the phrase's
// own rows into the visible part of the scrollable body after a render.

export function phCenterScroll() {
  const body = $('phBody');
  const r = phPhraseRange();
  if (!body || !r) return;
  const cell = parseFloat(getComputedStyle(body).getPropertyValue('--ph-cell')) || 18;
  const rowH = parseFloat(getComputedStyle(body).getPropertyValue('--ph-row-h')) || 16;
  const mid = (r.lo + r.hi) / 2;
  const row = PH_VIEW_SPAN - 1 - (mid - S.phViewBase);
  const headH = 18 + rowH; // bar-head row + step-head row
  body.scrollTop = Math.max(0, headH + (row + 0.5) * rowH - body.clientHeight / 2);
}

// Writes the working drum rows into the document's drumPhrase constant (no
// evaluate). Shared by Apply and by the drum sound picker, which must flush
// unsaved pattern edits before recompiling the RIG/HYBRID model.
