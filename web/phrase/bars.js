import { S, phBarCount, phWinSize, phWinStartMax } from './state.js'
import { $ } from '/web/dom.js'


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
  const pasteAvailable = S.fn.curMode().pasteAvailable();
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
  S.fn.curMode().clearBar(i);
}

// ── generator ──────────────────────────────────────────────────────────
// Generate a bar with the pure helpers in phrase-gen.js, then run it through
// the normal draft pipeline: undo, working bars, draft, grid, Apply to code.

export function phBarCopy() {
  const i = phActiveIndex();
  if (i < 0 || S.fn.phLockedBar(i)) return;
  S.fn.curMode().copyBar(i);
}

export function phBarPaste() {
  const i = phActiveIndex();
  if (i < 0 || !S.phClipboard || S.fn.phLockedBar(i)) return;
  S.fn.curMode().pasteBar(i);
}

export function phBarDup() {
  const i = phActiveIndex();
  if (i < 0 || i + 1 >= phBarCount() || S.fn.phLockedBar(i) || S.fn.phLockedBar(i + 1)) return;
  S.fn.curMode().dupBar(i);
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
