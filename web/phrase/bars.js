import { S, phBarCount, phIsDrums, phWinSize, phWinStartMax } from './state.js'
import { $ } from '/web/dom.js'
import { resample as phResample } from '/web/phrase-parse.js'


export function phUpdateBarTools() {
  const total = phBarCount();
  const active = total ? Math.min(Math.max(0, S.phActiveBar), total - 1) : 0;
  const dirty = new Set(S.fn.phDirtyBars());
  for (const th of document.querySelectorAll('#phBody .ph-barhead')) {
    const bar = Number(th.dataset.bar);
    th.classList.toggle('sel', bar === active);
    th.classList.toggle('dirty', dirty.has(bar));
  }
  const label = $('phBarSelLabel');
  if (label) label.textContent = total ? `bar ${active + 1}` : 'bar —';
  const count = $('phDirtyCount');
  if (count) {
    count.textContent = dirty.size ? `${dirty.size} changed` : '';
    count.title = dirty.size ? `bars ${[...dirty].map((i) => i + 1).join(', ')}` : '';
  }
  const set = (id, off) => {
    const el = $(id);
    if (el) el.disabled = !!off;
  };
  const locked = total ? S.fn.phLockedBar(active) : false;
  const pasteAvailable = phIsDrums()
    ? S.phClipboard?.kind === 'drums'
    : (S.phClipboard && S.phClipboard.kind !== 'drums');
  set('phBarClear', !total || locked);
  set('phBarCopy', !total || locked);
  set('phBarPaste', !pasteAvailable || !total || locked);
  set('phBarDup', !total || active + 1 >= total || locked);
  const gen = $('phGenMake');
  if (gen) gen.disabled = locked;
  set('phUndo', !S.phUndoStack.length);
  set('phRedo', !S.phRedoStack.length);
  S.fn.phRenderLayerTools();
  S.fn.phRenderVoiceBadge();
}

// ── layers ─────────────────────────────────────────────────────────────
// The active layer is the one the roll edits for the active bar; the others
// are ghosts. L buttons switch the active bar's edit layer, + adds a new empty
// layer and starts painting it (old layers stay as ghosts), − removes the
// active layer and returns to the previous one. Voices from a RIG oscillator
// cap how many layers play.

export function phActiveIndex() {
  const total = phBarCount();
  return total ? Math.min(Math.max(0, S.phActiveBar), total - 1) : -1;
}

export function phBarClear() {
  const i = phActiveIndex();
  if (i < 0 || S.fn.phLockedBar(i)) return;
  if (phIsDrums()) {
    if (!S.phDrum) return;
    S.fn.phPushUndo();
    for (const id of S.phDrum.ids) {
      S.phDrum.rows[id][i] = new Array(S.phBarSteps[i] || 1).fill('~');
    }
    S.fn.phSaveDraft();
    S.fn.phRenderGrid();
    S.fn.phSetStatus(`bar ${i + 1} cleared — Apply to code`);
    return;
  }
  S.fn.phPushUndo();
  S.phWorkingBars[i] = new Array(S.phBarSteps[i] || 1).fill('~');
  S.phExtraView[i] = [];
  S.fn.phSaveWorking();
  S.fn.phSaveDraft();
  S.fn.phRenderGrid();
  S.fn.phSetStatus('bar cleared — Apply to code');
}

// ── generator ──────────────────────────────────────────────────────────
// Generate a bar with the pure helpers in phrase-gen.js, then run it through
// the normal draft pipeline: undo, working bars, draft, grid, Apply to code.

export function phBarCopy() {
  const i = phActiveIndex();
  if (i < 0 || S.fn.phLockedBar(i)) return;
  if (phIsDrums()) {
    if (!S.phDrum) return;
    const rows = {};
    for (const id of S.phDrum.ids) rows[id] = (S.phDrum.rows[id]?.[i] || []).slice();
    S.phClipboard = { kind: 'drums', rows, steps: S.phBarSteps[i] || 16 };
    S.fn.phSetStatus(`bar ${i + 1} copied`);
    phUpdateBarTools();
    return;
  }
  S.phClipboard = S.fn.phLayersOf(i).map((t) => t.slice());
  S.fn.phSetStatus(`bar ${i + 1} copied`);
  phUpdateBarTools();
}

export function phBarPaste() {
  const i = phActiveIndex();
  if (i < 0 || !S.phClipboard || S.fn.phLockedBar(i)) return;
  if (phIsDrums()) {
    if (!S.phDrum || S.phClipboard.kind !== 'drums') return;
    S.fn.phPushUndo();
    const pasteSteps = S.phBarSteps[i] || 1;
    for (const id of S.phDrum.ids) {
      const src = S.phClipboard.rows?.[id] || new Array(S.phClipboard.steps || 16).fill('~');
      S.phDrum.rows[id][i] = phResample(src, pasteSteps);
    }
    S.fn.phSaveDraft();
    S.fn.phRenderGrid();
    S.fn.phSetStatus(`bar ${i + 1} pasted — Apply to code`);
    return;
  }
  if (S.phClipboard.kind === 'drums') return;
  S.fn.phPushUndo();
  const pasteSteps = S.phBarSteps[i] || 1;
  S.phWorkingBars[i] = phResample(S.phClipboard[0] || [], pasteSteps);
  S.phExtraView[i] = S.phClipboard.slice(1).map((t) => phResample(t, pasteSteps));
  S.fn.phSaveWorking();
  S.fn.phSaveDraft();
  S.fn.phRenderGrid();
  S.fn.phSetStatus(`bar ${i + 1} pasted — Apply to code`);
}

export function phBarDup() {
  const i = phActiveIndex();
  if (i < 0 || i + 1 >= phBarCount() || S.fn.phLockedBar(i) || S.fn.phLockedBar(i + 1)) return;
  if (phIsDrums()) {
    if (!S.phDrum) return;
    S.fn.phPushUndo();
    for (const id of S.phDrum.ids) {
      S.phDrum.rows[id][i + 1] = (S.phDrum.rows[id]?.[i] || []).slice();
    }
    S.phActiveBar = i + 1;
    S.fn.phSaveDraft();
    S.fn.phRenderGrid();
    S.fn.phSetStatus(`bar ${i + 1} duplicated to ${i + 2} — Apply to code`);
    return;
  }
  S.fn.phPushUndo();
  const dupSteps = S.phBarSteps[i + 1] || 1;
  S.phWorkingBars[i + 1] = phResample(S.phWorkingBars[i] || [], dupSteps);
  S.phExtraView[i + 1] = (S.phExtraView[i] || []).map((t) => phResample(t, dupSteps));
  S.phActiveBar = i + 1;
  S.fn.phSaveWorking();
  S.fn.phSaveDraft();
  S.fn.phRenderGrid();
  S.fn.phSetStatus(`bar ${i + 1} duplicated to ${i + 2} — Apply to code`);
}

export function phUpdatePager() {
  const pager = $('phPages');
  if (!pager) return;
  const total = phBarCount();
  const size = phWinSize();
  pager.hidden = total <= size;
  const start = Math.min(Math.max(0, S.phWinStart), phWinStartMax());
  const end = Math.min(start + size, total);
  const label = $('phBarsLabel');
  if (label) label.textContent = total ? `${start + 1}–${end} / ${total}` : '';
  const prev = $('phBarsPrev');
  const next = $('phBarsNext');
  if (prev) prev.disabled = start <= 0;
  if (next) next.disabled = start >= phWinStartMax();
}
