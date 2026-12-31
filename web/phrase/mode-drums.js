// Drums mode: drum-machine phrase editing. Owns the drums-specific behavior;
// cross-module calls go through S.fn.
import { PH_DRUM_CHROME_H, PH_DRUM_ROW_DEFAULT, S, phBarCount, phCloneDrumRows } from './state.js';
import { $ } from '/web/dom.js';
import { resample as phResample } from '/web/phrase-parse.js';

export const DRUMS_MODE = {
  id: 'drums',
  title: 'Drums',
  isDrumGrid: true,
  lanes: [],
  matches: (p) => p.kind === 'drums',

  meta(p) {
    const steps = Math.max(1, p.steps || 16);
    return `${p.barCount} bar${p.barCount === 1 ? '' : 's'} · ${steps} steps/bar · drum machine`;
  },

  barCount() {
    const first = S.phDrum?.ids?.[0];
    return S.phDrum?.rows?.[first]?.length || S.phSel?.barCount || 0;
  },
  sourceKey: () => (S.phSel ? S.phSel.sourceKey || '' : ''),

  saveWorking() {},

  isLocked: () => false,
  canApply: () => !!S.phSel,

  dirtyBars() {
    if (!S.phSel) return [];
    if (!S.phDrum) return [];
    const out = [];
    const total = S.phDrum.ids.length ? (S.phDrum.rows[S.phDrum.ids[0]]?.length || 0) : 0;
    for (let b = 0; b < total; b++) {
      let dirty = false;
      for (const id of S.phDrum.ids) {
        if (JSON.stringify(S.phDrum.rows[id]?.[b] || []) !== JSON.stringify(S.phDrum.orig[id]?.[b] || [])) {
          dirty = true;
          break;
        }
      }
      if (dirty) out.push(b);
    }
    return out;
  },

  readDraft(draft) {
    if (!draft || draft.kind !== 'drums' || draft.source !== this.sourceKey()) return null;
    if (!Array.isArray(draft.steps) || !draft.steps.length) return null;
    if (!draft.rows || typeof draft.rows !== 'object') return null;
    for (const id of S.phSel.ids) {
      const bars = draft.rows[id];
      if (!Array.isArray(bars) || bars.length !== draft.steps.length) return null;
      for (let b = 0; b < bars.length; b++) {
        if (!Array.isArray(bars[b]) || bars[b].length !== draft.steps[b]) return null;
      }
    }
    return draft;
  },

  draftPayload() {
    return {
      kind: 'drums',
      rows: phCloneDrumRows(S.phDrum?.rows || {}),
      steps: S.phBarSteps.slice(),
      source: this.sourceKey(),
      at: Date.now(),
    };
  },

  snapshot() {
    return {
      drums: true,
      rows: phCloneDrumRows(S.phDrum?.rows || {}),
      steps: S.phBarSteps.slice(),
    };
  },

  restore(snap, label = 'undo') {
    S.phDrum.rows = phCloneDrumRows(snap.rows);
    S.phBarSteps = snap.steps.slice();
    S.fn.phSaveDraft();
    S.fn.phRenderGrid();
    S.fn.phSetStatus(S.fn.phDirtyBars().length ? `${label} — unsaved` : label);
  },

  pasteAvailable() {
    return S.phClipboard?.kind === 'drums';
  },

  ensureWorking() {
    S.fn.phEnsureDrumWorking();
  },

  load(name, prevName) {
    S.phDrum = null;
    S.phChordMode = false;
    const drumDraft = S.fn.phReadDraft(name);
    S.fn.phEnsureDrumWorking();
    if (drumDraft && S.phDrum) {
      S.phBarSteps = drumDraft.steps.slice();
      S.phDrum.rows = {};
      for (const id of S.phDrum.ids) {
        const src = drumDraft.rows[id];
        S.phDrum.rows[id] = Array.from({ length: drumDraft.steps.length }, (_, b) => (
          Array.isArray(src?.[b]) ? src[b].slice() : new Array(S.phBarSteps[b] || 16).fill('~')
        ));
      }
      if (S.fn.phDirtyBars().length) {
        S.fn.phResetHistory();
        S.fn.phRenderGrid();
        S.fn.phSetStatus('draft restored — unsaved');
        return true;
      }
      S.fn.phRemoveDraft(name);
    }
    S.phGrid = 'auto';
    const drumSteps = $('phSteps');
    if (drumSteps) drumSteps.value = 'auto';
    S.fn.phResetHistory();
    S.fn.phRenderGrid();
    return false;
  },

  clearBar(i) {
    if (!S.phDrum) return;
    S.fn.phPushUndo();
    for (const id of S.phDrum.ids) {
      S.phDrum.rows[id][i] = new Array(S.phBarSteps[i] || 1).fill('~');
    }
    S.fn.phSaveDraft();
    S.fn.phRenderGrid();
    S.fn.phSetStatus(`bar ${i + 1} cleared — Apply to code`);
  },

  copyBar(i) {
    if (!S.phDrum) return;
    const rows = {};
    for (const id of S.phDrum.ids) rows[id] = (S.phDrum.rows[id]?.[i] || []).slice();
    S.phClipboard = { kind: 'drums', rows, steps: S.phBarSteps[i] || 16 };
    S.fn.phSetStatus(`bar ${i + 1} copied`);
    S.fn.phUpdateBarTools();
  },

  pasteBar(i) {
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
  },

  dupBar(i) {
    if (!S.phDrum) return;
    S.fn.phPushUndo();
    for (const id of S.phDrum.ids) {
      S.phDrum.rows[id][i + 1] = (S.phDrum.rows[id]?.[i] || []).slice();
    }
    S.phActiveBar = i + 1;
    S.fn.phSaveDraft();
    S.fn.phRenderGrid();
    S.fn.phSetStatus(`bar ${i + 1} duplicated to ${i + 2} — Apply to code`);
  },

  chordAllowed: () => false,
  phraseRange: () => null,

  defaultHeight(height) {
    // 16-lane kit: open tall enough that the whole grid fits without a
    // vertical scrollbar; phPlace() shrinks rows further if the window is small.
    const lanes = S.phDrum?.ids?.length || 16;
    return Math.max(height, lanes * PH_DRUM_ROW_DEFAULT + PH_DRUM_CHROME_H);
  },

  renderVoiceBadge() {
    const el = $('phVoice');
    if (!el) return;
    el.hidden = true;
    el.textContent = '';
    el.title = '';
    el.className = 'ph-voice';
  },

  renderLayerTools() {
    const wrap = $('phLayers');
    if (wrap) wrap.replaceChildren();
  },

  setGrid(value) {
    if (!S.phDrum) return;
    if (value === 'auto') {
      S.phGrid = 'auto';
      S.fn.phEnsureDrumWorking();
      S.fn.phSetStatus('auto grid restored');
    } else {
      const n = Math.max(1, Math.min(64, Number(value) || 16));
      S.phDrum.rows = Object.fromEntries(Object.entries(S.phDrum.rows).map(([id, bars]) => [
        id, bars.map((b) => phResample(b, n)),
      ]));
      S.phBarSteps = S.phBarSteps.map(() => n);
      S.fn.phSetStatus(`re-grid ${n} — Apply to code`);
    }
    S.fn.phResetHistory();
    S.fn.phSaveDraft();
    S.fn.phRenderGrid();
  },

  setBarCount(raw) {
    if (!S.phSel || !S.phDrum) return;
    const n = Math.max(1, Math.min(8, Number.isFinite(raw) ? raw : phBarCount()));
    if (n === phBarCount()) { $('phDrumBars').value = String(n); return; }
    S.fn.phPushUndo();
    const oldSteps = S.phBarSteps.slice();
    const fillSteps = oldSteps[oldSteps.length - 1] || 16;
    for (const id of S.phDrum.ids) {
      const bars = S.phDrum.rows[id];
      while (bars.length < n) bars.push(new Array(fillSteps).fill('~'));
      while (bars.length > n) bars.pop();
    }
    S.phBarSteps = Array.from({ length: n }, (_, i) => oldSteps[i] || fillSteps);
    S.phActiveBar = Math.max(0, Math.min(S.phActiveBar, n - 1));
    S.fn.phSaveDraft();
    S.fn.phRenderGrid();
    S.fn.phSetStatus(`drum pattern now ${n} bar${n === 1 ? '' : 's'} — Apply to code`);
  },

  apply: () => S.fn.phApplyDrums(),
  random: () => S.fn.phDrumGenerateRandom(),
};
