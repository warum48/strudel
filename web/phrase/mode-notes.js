// Notes mode: piano-roll phrase editing. Owns the notes-specific behavior;
// cross-module calls go through S.fn.
import { S, phEdits, phGridKey } from './state.js';
import { $ } from '/web/dom.js';
import { barStepsFor, layersFromEvents, noteMidi as phNoteMidi, resample as phResample, resampleForGrid } from '/web/phrase-parse.js';

export const NOTES_MODE = {
  id: 'notes',
  title: 'Notes',
  isDrumGrid: false,
  // Empty slot for bass lanes under the grid: [{ id, title, render(rowEl, bar), edit(step, value) }].
  // Bass lanes themselves are not implemented yet; the shell grows with them.
  lanes: [],
  matches: (p) => p.kind !== 'drums',

  meta(p) {
    const bars = p.bars.length;
    const lengths = p.tokens.map((t) => (t ? t.length : 0));
    const set = [...new Set(lengths)];
    const steps = set.length === 1
      ? `${set[0]} steps/bar`
      : `${lengths.join('/')} steps`;
    return `${bars} bar${bars === 1 ? '' : 's'} · ${steps}${p.reason ? ` · ${p.reason}` : ''}`;
  },

  barCount: () => S.phSel?.bars.length || 0,
  sourceKey: () => (S.phSel ? S.phSel.bars.join('\u0000') : ''),

  saveWorking() {
    if (S.phKey) phEdits.set(S.phKey, S.phWorkingBars.map((b) => b.slice()));
  },

  isLocked(i) {
    return S.fn.phOrigSignature(i) === null;
  },

  canApply() {
    return !!S.phSel
      && S.phWorkingBars.length === S.phSel.bars.length
      && S.phSel.bars.every((_, i) => S.fn.phOrigSignature(i) !== null);
  },

  dirtyBars() {
    if (!S.phSel) return [];
    const out = [];
    for (let i = 0; i < S.phSel.bars.length; i++) {
      const orig = S.fn.phOrigSignature(i);
      if (orig === null) continue; // not round-trippable: read-only
      if (orig !== S.fn.phSignature(S.fn.phLayersOf(i))) out.push(i);
    }
    return out;
  },

  readDraft(draft) {
    if (!draft || draft.kind === 'drums' || !Array.isArray(draft.bars) || !Array.isArray(draft.steps)) return null;
    if (draft.source !== this.sourceKey()) return null;
    if (draft.bars.length !== S.phSel.bars.length || draft.steps.length !== S.phSel.bars.length) return null;
    if (draft.bars.some((b, i) => !Array.isArray(b) || b.length !== draft.steps[i])) return null;
    if (draft.extra !== undefined) {
      if (!Array.isArray(draft.extra) || draft.extra.length !== S.phSel.bars.length) return null;
      if (draft.extra.some((layers, i) => !Array.isArray(layers)
        || layers.some((l) => !Array.isArray(l) || l.length !== draft.steps[i]))) return null;
    }
    const grid = draft.grid === 'auto' ? 'auto' : Number(draft.grid);
    if (grid !== 'auto' && !(grid > 0)) return null;
    return { ...draft, grid, extra: draft.extra || [] };
  },

  draftPayload() {
    return {
      grid: S.phGrid,
      bars: S.phWorkingBars.map((b) => b.slice()),
      extra: S.phExtraView.map((layers) => layers.map((l) => l.slice())),
      steps: S.phBarSteps.slice(),
      source: this.sourceKey(),
      at: Date.now(),
    };
  },

  snapshot() {
    return {
      bars: S.phWorkingBars.map((b) => b.slice()),
      extra: S.phExtraView.map((layers) => layers.map((l) => l.slice())),
      steps: S.phBarSteps.slice(),
    };
  },

  restore(snap, label = 'undo') {
    S.phWorkingBars = snap.bars.map((b) => b.slice());
    S.phExtraView = (snap.extra || []).map((layers) => layers.map((l) => l.slice()));
    S.phBarSteps = snap.steps.slice();
    S.fn.phSaveWorking();
    S.fn.phSaveDraft();
    S.fn.phRenderGrid();
    S.fn.phCenterScroll();
    S.fn.phSetStatus(S.fn.phDirtyBars().length ? `${label} — unsaved` : label);
  },

  pasteAvailable() {
    return !!(S.phClipboard && S.phClipboard.kind !== 'drums');
  },

  ensureWorking() {
    S.phDrum = null;
    S.phKey = `${S.phSel.name}#${phGridKey()}`;
    const supported = S.phSel.tokens.every((t) => t !== null);
    const want = S.phSel.tokens.map((t) => {
      if (t !== null) return barStepsFor(t, S.phGrid);
      // barEvents() always queries rich bars on a 16-step grid (its default
      // `steps = 16`). Deriving `want` from the last event's end ignores trailing
      // rests (13 instead of 16), which truncates layers and makes Apply write
      // weight-13 mini-notation; on rescan m() stretches 13 units over the whole
      // cycle -> fractional positions -> layersFromEvents returns null -> grid
      // disappears with "mini-notation accents". Keep rich bars on 16 steps.
      return 16;
    });
    const saved = phEdits.get(S.phKey);
    if (supported && saved && saved.length === S.phSel.bars.length && saved.every((b, i) => b.length === want[i])) {
      S.phWorkingBars = saved.map((b) => b.slice());
      S.phExtraView = S.phWorkingBars.map(() => []);
      S.phBarSteps = want;
      return;
    }
    S.phBarSteps = want;
    S.phWorkingBars = [];
    S.phExtraView = [];
    for (let i = 0; i < S.phSel.bars.length; i++) {
      if (S.phSel.tokens[i] !== null) {
        S.phWorkingBars.push(resampleForGrid(S.phSel.tokens[i], S.phGrid));
        S.phExtraView.push([]);
        continue;
      }
      const layers = S.phSel.events?.[i] ? layersFromEvents(S.phSel.events[i], want[i]) : null;
      S.phWorkingBars.push(layers?.[0] ? layers[0].slice() : new Array(want[i]).fill('~'));
      S.phExtraView.push(layers ? layers.slice(1) : []);
    }
  },

  load(name, prevName) {
    const draft = S.fn.phReadDraft(name);
    if (draft) {
      S.phGrid = draft.grid;
      S.phWorkingBars = draft.bars.map((b) => b.slice());
      S.phExtraView = draft.extra.map((layers) => layers.map((l) => l.slice()));
      S.phBarSteps = draft.steps.slice();
      S.phKey = `${S.phSel.name}#${phGridKey()}`;
      S.fn.phSaveWorking();
      const draftSel = $('phSteps');
      if (draftSel) draftSel.value = String(draft.grid);
      if (S.fn.phDirtyBars().length) {
        S.fn.phResetHistory();
        if (S.phSel.name !== prevName) S.fn.phFitView();
        S.fn.phRenderGrid();
        S.fn.phCenterScroll();
        S.fn.phSetStatus('draft restored — unsaved');
        return true;
      }
      S.fn.phRemoveDraft(name);
    }
    S.phGrid = 'auto';
    const stepsSel = $('phSteps');
    if (stepsSel) stepsSel.value = 'auto';
    S.fn.phEnsureWorking();
    S.fn.phResetHistory();
    if (S.phSel.name !== prevName) S.fn.phFitView();
    S.fn.phRenderGrid();
    S.fn.phCenterScroll();
    return false;
  },

  clearBar(i) {
    S.fn.phPushUndo();
    S.phWorkingBars[i] = new Array(S.phBarSteps[i] || 1).fill('~');
    S.phExtraView[i] = [];
    S.fn.phSaveWorking();
    S.fn.phSaveDraft();
    S.fn.phRenderGrid();
    S.fn.phSetStatus('bar cleared — Apply to code');
  },

  copyBar(i) {
    S.phClipboard = S.fn.phLayersOf(i).map((t) => t.slice());
    S.fn.phSetStatus(`bar ${i + 1} copied`);
    S.fn.phUpdateBarTools();
  },

  pasteBar(i) {
    if (S.phClipboard.kind === 'drums') return;
    S.fn.phPushUndo();
    const pasteSteps = S.phBarSteps[i] || 1;
    S.phWorkingBars[i] = phResample(S.phClipboard[0] || [], pasteSteps);
    S.phExtraView[i] = S.phClipboard.slice(1).map((t) => phResample(t, pasteSteps));
    S.fn.phSaveWorking();
    S.fn.phSaveDraft();
    S.fn.phRenderGrid();
    S.fn.phSetStatus(`bar ${i + 1} pasted — Apply to code`);
  },

  dupBar(i) {
    S.fn.phPushUndo();
    const dupSteps = S.phBarSteps[i + 1] || 1;
    S.phWorkingBars[i + 1] = phResample(S.phWorkingBars[i] || [], dupSteps);
    S.phExtraView[i + 1] = (S.phExtraView[i] || []).map((t) => phResample(t, dupSteps));
    S.phActiveBar = i + 1;
    S.fn.phSaveWorking();
    S.fn.phSaveDraft();
    S.fn.phRenderGrid();
    S.fn.phSetStatus(`bar ${i + 1} duplicated to ${i + 2} — Apply to code`);
  },

  chordAllowed() {
    return S.fn.phLayerCap() >= 2;
  },

  phraseRange() {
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
  },

  defaultHeight(height) {
    return height;
  },

  renderVoiceBadge() {
    const el = $('phVoice');
    if (!el) return;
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
  },

  renderLayerTools() {
    const wrap = $('phLayers');
    if (!wrap) return;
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
  },

  setGrid(value) {
    if (value === 'auto') {
      S.phGrid = 'auto';
      S.fn.phEnsureWorking();
      S.fn.phSetStatus('auto grid restored');
    } else {
      const n = Number(value) || 16;
      S.phGrid = n;
      const saved = phEdits.get(`${S.phSel.name}#${n}`);
      if (saved && saved.length === S.phSel.bars.length && saved.every((b) => b.length === n)) {
        S.phWorkingBars = saved.map((b) => b.slice());
      } else {
        S.phWorkingBars = S.phWorkingBars.map((b) => phResample(b, n));
      }
      // Extra layers must follow the grid too, whichever branch restored the base.
      S.phExtraView = S.phExtraView.map((layers) => layers.map((b) => phResample(b, n)));
      S.phBarSteps = S.phWorkingBars.map((b) => b.length || n);
      S.phKey = `${S.phSel.name}#${n}`;
      phEdits.set(S.phKey, S.phWorkingBars.map((b) => b.slice()));
      S.fn.phSetStatus(`re-grid ${n} — Apply to code`);
    }
    S.fn.phResetHistory();
    S.fn.phSaveDraft();
    S.fn.phRenderGrid();
    S.fn.phCenterScroll();
  },

  setBarCount() {},

  apply: () => S.fn.phApplyNotes(),
  random: null,
};
