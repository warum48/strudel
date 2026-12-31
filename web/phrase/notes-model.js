import { S, phBarCount, phIsDrums } from './state.js'
import { $ } from '/web/dom.js'
import { midiLabel as phMidiLabel, noteMidi as phNoteMidi, serializeTokens as phSerializeTokens } from '/web/phrase-parse.js'


export const phLayersOf = (i) => [S.phWorkingBars[i] || [], ...(S.phExtraView[i] || [])];

export const phSignature = (layers) => layers.map((t) => phSerializeTokens(t)).sort().join(' | ');

export function phLayerCap() {
  if (!S.phVoice) return Infinity;
  if (S.phVoice.polyphony === 'mono') return 1;
  return Math.max(1, Math.min(16, Number(S.phVoice.voices) || 1));
}

export function phSetLayer(k) {
  const i = S.fn.phActiveIndex();
  if (i < 0 || k <= 0) return;
  const list = phLayersOf(i);
  if (k >= list.length) return;
  S.phWorkingBars[i] = list[k];
  S.phExtraView[i] = [list[0], ...list.slice(1).filter((_, j) => j !== k - 1)];
  S.fn.phSaveWorking();
  S.fn.phSaveDraft();
  S.fn.phRenderGrid();
  S.fn.phCenterScroll();
  S.fn.phSetStatus(`switched to layer ${k + 1}`);
}

export function phLayerAdd() {
  const i = S.fn.phActiveIndex();
  if (i < 0 || S.fn.phLockedBar(i)) return;
  const cap = phLayerCap();
  const count = phLayersOf(i).length;
  if (count >= cap) {
    S.fn.phSetStatus(
      S.phVoice?.polyphony === 'mono'
        ? 'mono voice — only one layer is allowed'
        : `voice cap reached — max ${cap} layers`,
      true,
    );
    return;
  }
  S.fn.phPushUndo();
  const oldActive = S.phWorkingBars[i];
  S.phWorkingBars[i] = new Array(S.phBarSteps[i] || 1).fill('~');
  S.phExtraView[i] = [oldActive, ...(S.phExtraView[i] || [])];
  S.fn.phSaveWorking();
  S.fn.phSaveDraft();
  S.fn.phRenderGrid();
  S.fn.phSetStatus(`layer ${count + 1} added — painting the new layer`);
}

export function phLayerDrop() {
  const i = S.fn.phActiveIndex();
  const extras = S.phExtraView[i];
  if (i < 0 || !extras?.length) return;
  S.fn.phPushUndo();
  S.phWorkingBars[i] = extras[0];
  S.phExtraView[i] = extras.slice(1);
  S.fn.phSaveWorking();
  S.fn.phSaveDraft();
  S.fn.phRenderGrid();
  S.fn.phSetStatus('layer removed');
}

export function phChordAllowed() {
  return !phIsDrums() && phLayerCap() >= 2;
}

export function phSyncChordBox() {
  const box = $('phChord');
  if (!phChordAllowed()) S.phChordMode = false;
  if (box) {
    box.checked = S.phChordMode;
    box.disabled = !phChordAllowed();
    box.title = phChordAllowed()
      ? 'chord mode: click cells to add/remove notes in a chord; Shift-click also works in normal mode'
      : 'mono voice — chords are off';
  }
  $('phrasePop')?.classList.toggle('chord-mode', S.phChordMode && phChordAllowed());
  $('phBody')?.classList.toggle('chord-mode', S.phChordMode && phChordAllowed());
}

export function phNoteOwner(bar, step) {
  if (!bar || step < 0 || step >= bar.length) return null;
  let start = step;
  while (start > 0 && bar[start] === '-') start--;
  const tok = bar[start];
  if (!tok || tok === '~' || tok === '-') return null;
  const midi = phNoteMidi(tok);
  if (midi === null) return null;
  let end = start + 1;
  while (end < bar.length && bar[end] === '-') end++;
  return { start, end, midi, len: end - start };
}

export function phPaintColumn(barIndex, step) {
  const body = $('phBody');
  const bar = S.phWorkingBars[barIndex];
  if (!body || !bar) return;
  const own = phNoteOwner(bar, step);
  const hold = bar[step] === '-';
  for (const btn of body.querySelectorAll(`.ph-cell[data-bar="${barIndex}"][data-step="${step}"]`)) {
    const midi = Number(btn.dataset.midi);
    const on = !!own && own.start === step && own.midi === midi;
    const held = !!own && hold && own.midi === midi;
    btn.classList.toggle('on', on);
    btn.classList.toggle('hold', held);
    const note = phMidiLabel(midi);
    btn.setAttribute(
      'aria-label',
      `${on || held ? 'clear' : 'place'} ${note} on bar ${barIndex + 1} step ${step + 1}${held ? ' (held)' : ''}`,
    );
  }
}

export function phPaintRange(barIndex, from, to) {
  const bar = S.phWorkingBars[barIndex];
  if (!bar) return;
  for (let s = Math.max(0, from); s < Math.min(to, bar.length); s++) phPaintColumn(barIndex, s);
}

export function phClearNoteAt(barIndex, step) {
  const bar = S.phWorkingBars[barIndex];
  const own = phNoteOwner(bar, step);
  if (!own) return false;
  for (let i = own.start; i < own.end; i++) bar[i] = '~';
  phPaintRange(barIndex, own.start, own.end);
  return true;
}

export function phPlaceNoteInBar(bar, step, midi, len) {
  if (!bar || step < 0 || step >= bar.length) return false;
  const size = Math.max(1, Math.min(len, bar.length - step));
  for (let s = step; s < step + size; s++) {
    const own = phNoteOwner(bar, s);
    if (own) {
      for (let i = own.start; i < own.end; i++) bar[i] = '~';
      s = Math.max(s, own.end - 1);
    }
  }
  bar[step] = phMidiLabel(midi);
  for (let i = 1; i < size; i++) bar[step + i] = '-';
  return true;
}

export function phPlaceNote(barIndex, step, midi, len) {
  const bar = S.phWorkingBars[barIndex];
  if (!phPlaceNoteInBar(bar, step, midi, len)) return false;
  phPaintRange(barIndex, step, Math.min(bar.length, step + Math.max(1, len)));
  return true;
}

// Direct chord editing: click/shift-click toggles this pitch at this step
// across the bar's layers. Existing note → removed; empty pitch → added to a
// free layer or (under the voice cap) a new layer. Mono voices refuse chords.

export function phChordToggle(barIndex, step, midi) {
  const total = phBarCount();
  if (!total || barIndex < 0 || barIndex >= total || S.fn.phLockedBar(barIndex)) return false;
  const cap = phLayerCap();
  if (cap < 2) {
    S.fn.phSetStatus(S.phVoice?.polyphony === 'mono' ? 'mono voice — chords are off' : 'voice cap — only one note', true);
    return false;
  }
  const layers = phLayersOf(barIndex);
  const hit = layers.findIndex((layer) => {
    const own = phNoteOwner(layer, step);
    return own && own.midi === midi;
  });
  S.phActiveBar = barIndex;
  if (hit >= 0) {
    S.fn.phPushUndo();
    const own = phNoteOwner(layers[hit], step);
    for (let j = own.start; j < own.end; j++) layers[hit][j] = '~';
    // Removing the last note of a chord layer prunes it so no empty ghost
    // layer stays behind (and undo still restores the snapshot).
    if (layers[hit].every((t) => t === '~' || t === '-')) {
      if (hit > 0) {
        S.phExtraView[barIndex].splice(hit - 1, 1);
      } else if (layers.length > 1) {
        S.phWorkingBars[barIndex] = S.phExtraView[barIndex].shift();
      }
    }
    S.fn.phSaveWorking();
    S.fn.phSaveDraft();
    S.fn.phRenderGrid();
    S.fn.phSetStatus(`chord note ${phMidiLabel(midi)} removed — Apply to code`);
    return true;
  }
  let target = layers.findIndex((layer) => !phNoteOwner(layer, step));
  if (target < 0) {
    if (layers.length >= cap) {
      S.fn.phSetStatus(`voice cap reached — max ${cap} notes at a step`, true);
      return false;
    }
    const fresh = new Array(S.phBarSteps[barIndex] || 1).fill('~');
    if (!S.phExtraView[barIndex]) S.phExtraView[barIndex] = [];
    S.phExtraView[barIndex].push(fresh);
    layers.push(fresh);
    target = layers.length - 1;
  }
  S.fn.phPushUndo();
  phPlaceNoteInBar(layers[target], step, midi, S.phNoteLen);
  S.fn.phPreviewNote(midi);
  S.fn.phSaveWorking();
  S.fn.phSaveDraft();
  S.fn.phRenderGrid();
  S.fn.phSetStatus(`chord note ${phMidiLabel(midi)} added${layers.length > 1 ? ` (${layers.length} layers)` : ''} — Apply to code`);
  return true;
}
