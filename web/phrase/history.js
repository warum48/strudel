import { S, phCloneDrumRows, phIsDrums } from './state.js'
import { $ } from '/web/dom.js'


export function phResetHistory() {
  S.phUndoStack = [];
  S.phRedoStack = [];
  S.fn.phUpdateBarTools();
}

export function phSnapshot() {
  if (phIsDrums()) {
    return {
      drums: true,
      rows: phCloneDrumRows(S.phDrum?.rows || {}),
      steps: S.phBarSteps.slice(),
    };
  }
  return {
    bars: S.phWorkingBars.map((b) => b.slice()),
    extra: S.phExtraView.map((layers) => layers.map((l) => l.slice())),
    steps: S.phBarSteps.slice(),
  };
}

export function phPushUndo() {
  S.phUndoStack.push(phSnapshot());
  if (S.phUndoStack.length > 50) S.phUndoStack.shift();
  S.phRedoStack = [];
  S.fn.phUpdateBarTools();
}

export function phRestoreSnapshot(snap, label = 'undo') {
  if (snap?.drums && S.phDrum) {
    S.phDrum.rows = phCloneDrumRows(snap.rows);
    S.phBarSteps = snap.steps.slice();
    S.fn.phSaveDraft();
    S.fn.phRenderGrid();
    S.fn.phSetStatus(S.fn.phDirtyBars().length ? `${label} — unsaved` : label);
    return;
  }
  S.phWorkingBars = snap.bars.map((b) => b.slice());
  S.phExtraView = (snap.extra || []).map((layers) => layers.map((l) => l.slice()));
  S.phBarSteps = snap.steps.slice();
  S.fn.phSaveWorking();
  S.fn.phSaveDraft();
  S.fn.phRenderGrid();
  S.fn.phCenterScroll();
  S.fn.phSetStatus(S.fn.phDirtyBars().length ? `${label} — unsaved` : label);
}

export function phUndo() {
  if (!S.phUndoStack.length) return;
  S.phRedoStack.push(phSnapshot());
  phRestoreSnapshot(S.phUndoStack.pop(), 'undo');
  S.fn.phUpdateBarTools();
}

export function phRedo() {
  if (!S.phRedoStack.length) return;
  S.phUndoStack.push(phSnapshot());
  phRestoreSnapshot(S.phRedoStack.pop(), 'redo');
  S.fn.phUpdateBarTools();
}
