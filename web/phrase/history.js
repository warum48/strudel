import { S } from './state.js'
import { $ } from '/web/dom.js'


export function phResetHistory() {
  S.phUndoStack = [];
  S.phRedoStack = [];
  S.fn.phUpdateBarTools();
}

export function phSnapshot() {
  return S.fn.curMode().snapshot();
}

export function phPushUndo() {
  S.phUndoStack.push(phSnapshot());
  if (S.phUndoStack.length > 50) S.phUndoStack.shift();
  S.phRedoStack = [];
  S.fn.phUpdateBarTools();
}

export function phRestoreSnapshot(snap, label = 'undo') {
  S.fn.curMode().restore(snap, label);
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
