import { S } from './state.js';
import { $ } from '/web/dom.js';
import { drumTokenBase, drumTokenVelocity } from '/web/drum-model.js';

export function phPreviewNote(midi) {
  if (!S.phPreviewOn || !Number.isFinite(midi)) return;
  const now = performance.now();
  if (now - S.phLastPreview < 50) return;
  S.phLastPreview = now;
  let ac = null;
  try { ac = window.getAudioContext?.() || null; } catch {}
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!S.phPreviewAc) S.phPreviewAc = new AC();
    ac = S.phPreviewAc;
  }
  if (!ac || ac.state === 'closed') return;
  if (ac.state === 'suspended') {
    try { ac.resume?.().catch?.(() => {}); } catch {}
  }
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.07, t + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + 0.16);
}

export function phToggleStep(barIndex, step, midi) {
  const bar = S.phWorkingBars[barIndex];
  if (!bar || step >= bar.length || S.fn.phLockedBar(barIndex)) return;
  const own = S.fn.phNoteOwner(bar, step);
  const clearing = !!own && own.midi === midi;
  S.phActiveBar = barIndex;
  S.fn.phPushUndo();
  const changed = clearing
    ? S.fn.phClearNoteAt(barIndex, step)
    : S.fn.phPlaceNote(barIndex, step, midi, S.phNoteLen);
  if (!changed) {
    S.phUndoStack.pop();
    S.fn.phUpdateBarTools();
    return;
  }
  if (!clearing) phPreviewNote(midi);
  S.fn.phSaveWorking();
  S.fn.phSaveDraft();
  S.fn.phSetStatus('unsaved — Apply to code');
  S.fn.phUpdateBarTools();
}

export function phDragApply(barIndex, step, midi, len = 1) {
  if (!S.phDrag) return;
  const key = `${barIndex}:${step}`;
  if (S.phDrag.seen.has(key)) return;
  S.phDrag.seen.add(key);
  const changed = S.phDrag.mode === 'erase'
    ? S.fn.phClearNoteAt(barIndex, step)
    : S.fn.phPlaceNote(barIndex, step, midi, len);
  if (!changed) return;
  S.phDrag.changed = true;
  if (S.phDrag.mode !== 'erase') phPreviewNote(midi);
  S.fn.phSetStatus('unsaved — Apply to code');
}

export function phPointerDown(e) {
  if (e.button !== 0) return;
  const btn = e.target.closest?.('.ph-cell');
  if (!btn) return;
  if (btn.classList.contains('drum-cell')) {
    const data = S.fn.phDrumCellData(btn);
    if (!data || !S.phDrum) return;
    e.preventDefault();
    const shift = e.shiftKey || e.metaKey || e.ctrlKey || e.altKey;
    if (shift) {
      S.fn.phDrumActivate(btn, e);
      return;
    }
    const cur = S.fn.phDrumTokenAt(data.inst, data.bar, data.step);
    // Drag the top edge of a hit block down/up to change its volume.
    if (drumTokenBase(cur) !== '~' && S.fn.phDrumNearBlockTop(btn, cur, e.clientY)) {
      S.phActiveBar = data.bar;
      S.fn.phPushUndo();
      S.phDrumDrag = {
        mode: 'velocity',
        inst: data.inst, bar: data.bar, step: data.step,
        startY: e.clientY,
        startVel: drumTokenVelocity(cur),
        cellH: Math.max(1, btn.getBoundingClientRect().height),
        base: cur,
        seen: new Set(),
        changed: false,
      };
      btn.classList.add('vel-drag');
      window.addEventListener('pointermove', phPointerMove);
      window.addEventListener('pointerup', phPointerUp, { once: true });
      return;
    }
    const paint = cur === '~' ? 'x' : '~';
    S.phActiveBar = data.bar;
    S.fn.phPushUndo();
    if (!S.fn.phDrumSetToken(data.inst, data.bar, data.step, paint)) {
      S.phUndoStack.pop();
      return;
    }
    S.fn.phDrumSyncBtn(btn, paint);
    S.phDrumDrag = { mode: paint, seen: new Set([`${data.inst}:${data.bar}:${data.step}`]), changed: true };
    S.fn.phSaveDraft();
    S.fn.phSetStatus('unsaved — Apply to code');
    S.fn.phUpdateBarTools();
    window.addEventListener('pointermove', phPointerMove);
    window.addEventListener('pointerup', phPointerUp, { once: true });
    return;
  }
  const barIndex = Number(btn.dataset.bar);
  const step = Number(btn.dataset.step);
  const midi = Number(btn.dataset.midi);
  if (![barIndex, step, midi].every(Number.isFinite)) return;
  if (S.fn.phLockedBar(barIndex)) return;
  e.preventDefault();
  if (S.phChordMode || e.shiftKey || e.metaKey || e.ctrlKey) {
    S.fn.phChordToggle(barIndex, step, midi);
    return;
  }
  const own = S.fn.phNoteOwner(S.phWorkingBars[barIndex] || [], step);
  S.phActiveBar = barIndex;
  S.fn.phPushUndo();
  S.phDrag = { mode: own && own.midi === midi ? 'erase' : 'draw', seen: new Set(), changed: false };
  // The first cell honours the `len` selector; dragging then draws single steps.
  phDragApply(barIndex, step, midi, S.phNoteLen);
  window.addEventListener('pointermove', phPointerMove);
  window.addEventListener('pointerup', phPointerUp, { once: true });
}

export function phPointerMove(e) {
  if (S.phDrumDrag) { S.fn.phDrumDragMove(e); return; }
  if (!S.phDrag) return;
  const el = document.elementFromPoint(e.clientX, e.clientY);
  const btn = el?.closest?.('.ph-cell');
  if (!btn) return;
  const barIndex = Number(btn.dataset.bar);
  const step = Number(btn.dataset.step);
  const midi = Number(btn.dataset.midi);
  if ([barIndex, step, midi].every(Number.isFinite)) phDragApply(barIndex, step, midi, 1);
}

export function phPointerUp() {
  if (S.phDrumDrag) { S.fn.phDrumDragUp(); return; }
  if (!S.phDrag) return;
  window.removeEventListener('pointermove', phPointerMove);
  const changed = S.phDrag.changed;
  S.phDrag = null;
  if (changed) S.fn.phSaveWorking();
  else S.phUndoStack.pop();
  S.fn.phSaveDraft();
  S.fn.phUpdateBarTools();
}

export function phCancelDrag() {
  if (S.phDrumDrag) {
    window.removeEventListener('pointermove', phPointerMove);
    window.removeEventListener('pointerup', phPointerUp);
    S.phDrumDrag = null;
  }
  if (!S.phDrag) return;
  window.removeEventListener('pointermove', phPointerMove);
  window.removeEventListener('pointerup', phPointerUp);
  S.phDrag = null;
}
