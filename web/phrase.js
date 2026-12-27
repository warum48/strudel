// Phrase editor: piano-roll for the plain note phrases a track declares.
// Extracted from panel.js. initPhraseEditor({ getMirror, status }) wires the
// toolbar button and the popup; all edits go into the document via CodeMirror.

import { $, clamp } from '/web/dom.js';
import { closeButtonHTML } from '/web/ui-kit.js';
import { registerEditor, claimEditor } from '/web/editor-dock.js';
import { attachRoundKnob } from '/web/round-knob.js';
import {
  noteMidi as phNoteMidi,
  midiLabel as phMidiLabel,
  composeBar as phComposeBar,
  barTokens as phBarTokens,
  serializeTokens as phSerializeTokens,
  scanPhrases as phScanPhrases,
  barStepsFor,
  resample as phResample,
  resampleForGrid,
  layersFromEvents,
} from '/web/phrase-parse.js';
import { GEN_KINDS, GEN_LABELS, generateBar } from '/web/phrase-gen.js';
import {
  scanDrumPhrases,
  drumBarTokens,
  drumTokensText,
  drumNextToken,
  drumInstrumentLabel,
  formatDrumPhrase,
  drumTokenBase,
  drumTokenVelocity,
  drumTokenWithVelocity,
  drumVariantsFor,
  generateDrumsForBpm,
  DRUM_VEL_MAX,
} from '/web/drum-model.js';
import { parseRig, compileRig } from '/web/rig-model.js';
import {
  parseHybrid,
  writeHybrid,
  setDrumInstrumentSound,
  setDrumInstrumentBank,
} from '/web/hybrid-model.js';
let phGetVol = () => null;
let getMirror = () => null;
let getTrack = () => '';
let getBpm = () => 0;
let refreshRig = () => {};
// Mini parser: the panel passes the namespace member when it is callable;
// otherwise the eval scope's global `m` (same parser) is used.
let getMini = () => (typeof globalThis.m === 'function' ? globalThis.m : null);
let getPlaying = () => true;
let phPlayRaf = 0;
let phPlayKey = '';
let onStatus = () => {};

// ── PHRASE EDITOR: piano-roll for note phrases ──────────────────
// Reads every `const NAME = phrase([...])` / `solos([...])` from the document,
// draws one bar as a monophonic piano roll and writes the edited bar back into
// that string literal. Nothing is auto-evaluated: Apply only edits the code.
const PH_DRUM_GROUP = { id: 'drums', title: 'Drums' };
const PH_GROUP_DEFS = [
  { id: 'drums', title: 'Drums' },
  { id: 'riff', title: 'Riff lead', re: /^ACID/ },
  { id: 'echo', title: 'Pulse echo', re: /^MEL/ },
  { id: 'bass', title: 'Bass', re: /^BASS/ },
  { id: 'stab', title: 'Stabs', re: /^STAB/ },
  { id: 'pad', title: 'Pad', re: /^PAD/ },
  { id: 'solo', title: 'Solo', re: /^SOLO/ },
];
const PH_GROUP_OTHER = { id: 'other', title: 'Other' };
const PH_BLACK = new Set([1, 3, 6, 8, 10]);
const PH_STORE_KEY = 'strudex:phraseSel';
const PH_DRAFT_KEY = 'strudex:phraseDrafts';
const PH_GEO_KEY = 'strudex:phraseGeo';
const PH_MIN_W = 320;
const PH_MIN_H = 200;
const PH_VIEW_SPAN = 36; // three octaves are always visible
const PH_CELL_MIN = 6; // width-fit floor — past this the body scrolls
const PH_KEY_MIN = 30; // key column floor; leftover width goes to the keys
const PH_DRUM_CELL_MIN = 6; // drum cells shrink down to a sliver before scrolling
const PH_DRUM_ROW_MIN = 12; // drum row height floor (16 lanes fit the window)
const PH_DRUM_ROW_MAX = 28; // comfortable drum row height when there is room
const PH_DRUM_ROW_DEFAULT = 24; // row height the default drum window height targets
const PH_DRUM_CHROME_H = 176; // header + hint + footer + padding + gaps
const PH_WIN_BARS = 4; // bars rendered at once; pages for longer phrases

let phList = [];
let phSel = null;
// Which kind the editor shows: note phrases or the drum-machine grid. The
// toggle in the header filters the select, so reopening never silently lands
// on a drum phrase when the user wants notes (and the other way round).
let phMode = 'notes';
const phLastByKind = { notes: '', drums: '' };
try {
  if (localStorage.getItem('strudex:phraseMode') === 'drums') phMode = 'drums';
} catch {}
let phGrid = 'auto'; // 'auto' keeps each bar's own steps; a number re-grids
let phBarSteps = [];
let phWorkingBars = [];
// Extra layers of rich bars (nested groups, chords): displayed as ghosts, the
// base layer stays editable. Written back only through Apply when supported.
let phExtraView = [];
let phWinStart = 0;
let phActiveBar = 0;
let phClipboard = null;
let phUndoStack = [];
let phRedoStack = [];
let phDrag = null;
let phPreviewOn = true;
let phNoteLen = 1;
try {
  const savedLen = Number(localStorage.getItem('strudex:phraseLen'));
  if (savedLen >= 1 && savedLen <= 8) phNoteLen = savedLen;
} catch {}
let phLastPreview = 0;
let phPreviewAc = null;
try { phPreviewOn = localStorage.getItem('strudex:phrasePreview') !== '0'; } catch {}
let phKey = '';
let phAnchor = null;
let phVoice = null; // { name, polyphony: 'mono'|'poly', voices } when opened from a RIG oscillator
let phChordMode = false; // chord clicks: add/remove notes at a step without replacing
let phViewBase = 48; // lowest MIDI note of the visible three-octave window
const phEdits = new Map();
// Generator A/B pair for the active bar: generate fills the current side, A/B
// flips between the two without losing either.
let phGenPair = { bar: -1, side: 'A', A: null, B: null };
// Drum machine mode: one step grid per drumPhrase constant.
let phDrum = null; // { ids, labels, rows: {inst: [tokens[]]}, orig, sourceKey }
let phDrumDrag = null;
let phDrumPicker = null;
// Floating window geometry (detached from #root; defaults to bottom-right).
let phGeo = null;
let phWinDrag = null;

const phGroupOf = (name, kind) => (kind === 'drums'
  ? PH_DRUM_GROUP
  : (PH_GROUP_DEFS.find((g) => g.re && g.re.test(name)) || PH_GROUP_OTHER));
const phIsDrums = () => phSel?.kind === 'drums';
const phScanDoc = (src) => [...phScanPhrases(src, getMini()), ...scanDrumPhrases(src)];
const phGridKey = () => (phGrid === 'auto' ? 'auto' : String(phGrid));
const phBarCount = () => {
  if (!phSel) return 0;
  if (phIsDrums()) {
    const first = phDrum?.ids?.[0];
    return phDrum?.rows?.[first]?.length || phSel.barCount || 0;
  }
  return phSel.bars.length;
};
const phCloneDrumRows = (rows) => Object.fromEntries(Object.entries(rows || {}).map(([id, bars]) => [id, bars.map((b) => b.slice())]));
const phWinSize = () => Math.min(PH_WIN_BARS, phBarCount());
const phWinStartMax = () => Math.max(0, phBarCount() - phWinSize());
const phWinIndices = () => {
  const total = phBarCount();
  if (!total) return [];
  const start = Math.min(Math.max(0, phWinStart), phWinStartMax());
  const size = Math.min(phWinSize(), total - start);
  return Array.from({ length: size }, (_, i) => start + i);
};
const phVisibleSteps = () => phWinIndices().reduce((n, b) => n + (phBarSteps[b] || 1), 0);
const phStepsText = () => {
  const set = [...new Set(phBarSteps)];
  if (!set.length) return 'no bars';
  if (set.length === 1) return `${set[0]} steps/bar`;
  if (phBarSteps.length <= 8) return `${phBarSteps.join('/')} steps`;
  return `mixed ${Math.min(...set)}–${Math.max(...set)} steps`;
};

function phSaveWorking() {
  if (phIsDrums()) return;
  if (phKey) phEdits.set(phKey, phWorkingBars.map((b) => b.slice()));
}

function phSourceKey() {
  if (!phSel) return '';
  if (phIsDrums()) return phSel.sourceKey || '';
  return phSel.bars.join('\u0000');
}

// A bar is a list of layers: the active one (phWorkingBars) is edited by the
// roll, the others (phExtraView) are shown as ghosts and can be promoted with
// the L buttons. Layers are serialized as a chord `[l0, l1, ...]`.
const phLayersOf = (i) => [phWorkingBars[i] || [], ...(phExtraView[i] || [])];
const phSignature = (layers) => layers.map((t) => phSerializeTokens(t)).sort().join(' | ');

function phOrigLayers(i) {
  if (!phSel) return null;
  if (phSel.tokens[i] !== null) return [phSel.tokens[i] || []];
  const ev = phSel.events?.[i];
  if (!ev) return null;
  return layersFromEvents(ev, phBarSteps[i] || 16);
}

// Canonical text of the original bar, or null when it cannot round-trip
// (fractional mini-notation positions, non-note tokens).
function phOrigSignature(i) {
  const layers = phOrigLayers(i);
  return layers ? phSignature(layers) : null;
}

const phLockedBar = (i) => (phIsDrums() ? false : phOrigSignature(i) === null);
const phCanApply = () => !!phSel && (phIsDrums()
  || (phWorkingBars.length === phSel.bars.length
    && phSel.bars.every((_, i) => phOrigSignature(i) !== null)));

function phDirtyBars() {
  if (!phSel) return [];
  if (phIsDrums()) {
    if (!phDrum) return [];
    const out = [];
    const total = phDrum.ids.length ? (phDrum.rows[phDrum.ids[0]]?.length || 0) : 0;
    for (let b = 0; b < total; b++) {
      let dirty = false;
      for (const id of phDrum.ids) {
        if (JSON.stringify(phDrum.rows[id]?.[b] || []) !== JSON.stringify(phDrum.orig[id]?.[b] || [])) {
          dirty = true;
          break;
        }
      }
      if (dirty) out.push(b);
    }
    return out;
  }
  const out = [];
  for (let i = 0; i < phSel.bars.length; i++) {
    const orig = phOrigSignature(i);
    if (orig === null) continue; // not round-trippable: read-only
    if (orig !== phSignature(phLayersOf(i))) out.push(i);
  }
  return out;
}

function phTrackKey() {
  try {
    return getTrack() || 'untitled';
  } catch {
    return 'untitled';
  }
}

function phReadDraftStore() {
  try {
    return JSON.parse(localStorage.getItem(PH_DRAFT_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

function phWriteDraftStore(store) {
  try {
    localStorage.setItem(PH_DRAFT_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

function phReadDraft(name) {
  if (!phSel) return null;
  const store = phReadDraftStore();
  const draft = store[phTrackKey()]?.[name];
  if (phIsDrums()) {
    if (!draft || draft.kind !== 'drums' || draft.source !== phSourceKey()) return null;
    if (!Array.isArray(draft.steps) || !draft.steps.length) return null;
    if (!draft.rows || typeof draft.rows !== 'object') return null;
    for (const id of phSel.ids) {
      const bars = draft.rows[id];
      if (!Array.isArray(bars) || bars.length !== draft.steps.length) return null;
      for (let b = 0; b < bars.length; b++) {
        if (!Array.isArray(bars[b]) || bars[b].length !== draft.steps[b]) return null;
      }
    }
    return draft;
  }
  if (!draft || draft.kind === 'drums' || !Array.isArray(draft.bars) || !Array.isArray(draft.steps)) return null;
  if (draft.source !== phSourceKey()) return null;
  if (draft.bars.length !== phSel.bars.length || draft.steps.length !== phSel.bars.length) return null;
  if (draft.bars.some((b, i) => !Array.isArray(b) || b.length !== draft.steps[i])) return null;
  if (draft.extra !== undefined) {
    if (!Array.isArray(draft.extra) || draft.extra.length !== phSel.bars.length) return null;
    if (draft.extra.some((layers, i) => !Array.isArray(layers)
      || layers.some((l) => !Array.isArray(l) || l.length !== draft.steps[i]))) return null;
  }
  const grid = draft.grid === 'auto' ? 'auto' : Number(draft.grid);
  if (grid !== 'auto' && !(grid > 0)) return null;
  return { ...draft, grid, extra: draft.extra || [] };
}

function phSaveDraft() {
  if (!phSel) return true;
  const track = phTrackKey();
  const store = phReadDraftStore();
  if (!store[track]) store[track] = {};
  const dirty = phDirtyBars();
  if (!dirty.length) {
    delete store[track][phSel.name];
  } else if (phIsDrums()) {
    store[track][phSel.name] = {
      kind: 'drums',
      rows: phCloneDrumRows(phDrum?.rows || {}),
      steps: phBarSteps.slice(),
      source: phSourceKey(),
      at: Date.now(),
    };
  } else {
    store[track][phSel.name] = {
      grid: phGrid,
      bars: phWorkingBars.map((b) => b.slice()),
      extra: phExtraView.map((layers) => layers.map((l) => l.slice())),
      steps: phBarSteps.slice(),
      source: phSourceKey(),
      at: Date.now(),
    };
  }
  if (!Object.keys(store[track]).length) delete store[track];
  return phWriteDraftStore(store);
}

function phRemoveDraft(name = phSel?.name) {
  if (!name) return;
  const track = phTrackKey();
  const store = phReadDraftStore();
  if (!store[track]?.[name]) return;
  delete store[track][name];
  if (!Object.keys(store[track]).length) delete store[track];
  phWriteDraftStore(store);
}

function phResetHistory() {
  phUndoStack = [];
  phRedoStack = [];
  phUpdateBarTools();
}

function phSnapshot() {
  if (phIsDrums()) {
    return {
      drums: true,
      rows: phCloneDrumRows(phDrum?.rows || {}),
      steps: phBarSteps.slice(),
    };
  }
  return {
    bars: phWorkingBars.map((b) => b.slice()),
    extra: phExtraView.map((layers) => layers.map((l) => l.slice())),
    steps: phBarSteps.slice(),
  };
}

function phPushUndo() {
  phUndoStack.push(phSnapshot());
  if (phUndoStack.length > 50) phUndoStack.shift();
  phRedoStack = [];
  phUpdateBarTools();
}

function phRestoreSnapshot(snap, label = 'undo') {
  if (snap?.drums && phDrum) {
    phDrum.rows = phCloneDrumRows(snap.rows);
    phBarSteps = snap.steps.slice();
    phSaveDraft();
    phRenderGrid();
    phSetStatus(phDirtyBars().length ? `${label} — unsaved` : label);
    return;
  }
  phWorkingBars = snap.bars.map((b) => b.slice());
  phExtraView = (snap.extra || []).map((layers) => layers.map((l) => l.slice()));
  phBarSteps = snap.steps.slice();
  phSaveWorking();
  phSaveDraft();
  phRenderGrid();
  phCenterScroll();
  phSetStatus(phDirtyBars().length ? `${label} — unsaved` : label);
}

function phUndo() {
  if (!phUndoStack.length) return;
  phRedoStack.push(phSnapshot());
  phRestoreSnapshot(phUndoStack.pop(), 'undo');
  phUpdateBarTools();
}

function phRedo() {
  if (!phRedoStack.length) return;
  phUndoStack.push(phSnapshot());
  phRestoreSnapshot(phRedoStack.pop(), 'redo');
  phUpdateBarTools();
}

function phUpdateBarTools() {
  const total = phBarCount();
  const active = total ? Math.min(Math.max(0, phActiveBar), total - 1) : 0;
  const dirty = new Set(phDirtyBars());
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
  const locked = total ? phLockedBar(active) : false;
  const pasteAvailable = phIsDrums()
    ? phClipboard?.kind === 'drums'
    : (phClipboard && phClipboard.kind !== 'drums');
  set('phBarClear', !total || locked);
  set('phBarCopy', !total || locked);
  set('phBarPaste', !pasteAvailable || !total || locked);
  set('phBarDup', !total || active + 1 >= total || locked);
  const gen = $('phGenMake');
  if (gen) gen.disabled = locked;
  set('phUndo', !phUndoStack.length);
  set('phRedo', !phRedoStack.length);
  phRenderLayerTools();
  phRenderVoiceBadge();
}

// ── layers ─────────────────────────────────────────────────────────────
// The active layer is the one the roll edits for the active bar; the others
// are ghosts. L buttons switch the active bar's edit layer, + adds a new empty
// layer and starts painting it (old layers stay as ghosts), − removes the
// active layer and returns to the previous one. Voices from a RIG oscillator
// cap how many layers play.
function phLayerCap() {
  if (!phVoice) return Infinity;
  if (phVoice.polyphony === 'mono') return 1;
  return Math.max(1, Math.min(16, Number(phVoice.voices) || 1));
}

function phSetLayer(k) {
  const i = phActiveIndex();
  if (i < 0 || k <= 0) return;
  const list = phLayersOf(i);
  if (k >= list.length) return;
  phWorkingBars[i] = list[k];
  phExtraView[i] = [list[0], ...list.slice(1).filter((_, j) => j !== k - 1)];
  phSaveWorking();
  phSaveDraft();
  phRenderGrid();
  phCenterScroll();
  phSetStatus(`switched to layer ${k + 1}`);
}

function phLayerAdd() {
  const i = phActiveIndex();
  if (i < 0 || phLockedBar(i)) return;
  const cap = phLayerCap();
  const count = phLayersOf(i).length;
  if (count >= cap) {
    phSetStatus(
      phVoice?.polyphony === 'mono'
        ? 'mono voice — only one layer is allowed'
        : `voice cap reached — max ${cap} layers`,
      true,
    );
    return;
  }
  phPushUndo();
  const oldActive = phWorkingBars[i];
  phWorkingBars[i] = new Array(phBarSteps[i] || 1).fill('~');
  phExtraView[i] = [oldActive, ...(phExtraView[i] || [])];
  phSaveWorking();
  phSaveDraft();
  phRenderGrid();
  phSetStatus(`layer ${count + 1} added — painting the new layer`);
}

function phLayerDrop() {
  const i = phActiveIndex();
  const extras = phExtraView[i];
  if (i < 0 || !extras?.length) return;
  phPushUndo();
  phWorkingBars[i] = extras[0];
  phExtraView[i] = extras.slice(1);
  phSaveWorking();
  phSaveDraft();
  phRenderGrid();
  phSetStatus('layer removed');
}

function phRenderVoiceBadge() {
  const el = $('phVoice');
  if (!el) return;
  if (phIsDrums()) {
    el.hidden = true;
    el.textContent = '';
    el.title = '';
    el.className = 'ph-voice';
    return;
  }
  if (!phVoice || !phSel) {
    el.hidden = true;
    el.textContent = '';
    el.title = '';
    el.className = 'ph-voice';
  } else {
    const i = phActiveIndex();
    const layers = i >= 0 ? phLayersOf(i).length : 0;
    const cap = phLayerCap();
    const over = layers > cap;
    const name = phVoice.name ? ` · ${phVoice.name}` : '';
    el.hidden = false;
    el.className = 'ph-voice ' + phVoice.polyphony + (over ? ' over' : '');
    el.textContent = phVoice.polyphony === 'mono'
      ? `MONO${name}${over ? ' · 1 layer plays' : ''}`
      : `POLY ${cap}${name}${over ? ` · ${cap}/${layers} layers play` : ''}`;
    el.title = over
      ? `${phVoice.name || 'This voice'} plays only ${cap} of ${layers} layers in bar ${i + 1}; extra layers stay for voices sharing this pattern.`
      : phVoice.polyphony === 'mono'
        ? `${phVoice.name || 'voice'} is monophonic — chords collapse to the first layer on playback`
        : `${phVoice.name || 'voice'} can play up to ${cap} simultaneous notes`;
  }
  phSyncChordBox();
}

function phChordAllowed() {
  return !phIsDrums() && phLayerCap() >= 2;
}

function phSyncChordBox() {
  const box = $('phChord');
  if (!phChordAllowed()) phChordMode = false;
  if (box) {
    box.checked = phChordMode;
    box.disabled = !phChordAllowed();
    box.title = phChordAllowed()
      ? 'chord mode: click cells to add/remove notes in a chord; Shift-click also works in normal mode'
      : 'mono voice — chords are off';
  }
  $('phrasePop')?.classList.toggle('chord-mode', phChordMode && phChordAllowed());
  $('phBody')?.classList.toggle('chord-mode', phChordMode && phChordAllowed());
}

function phRenderLayerTools() {
  const wrap = $('phLayers');
  if (!wrap) return;
  if (phIsDrums()) { wrap.replaceChildren(); return; }
  const i = phActiveIndex();
  if (i < 0) { wrap.replaceChildren(); return; }
  const list = phLayersOf(i);
  const cap = phLayerCap();
  const caption = document.createElement('span');
  caption.className = 'ph-layers-cap';
  caption.textContent = 'layers';
  const btns = list.map((layer, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'L' + (idx + 1);
    b.className = idx === 0 ? 'on layer-1' : `layer-${Math.min(idx + 1, 4)}`;
    b.title = idx === 0 ? 'active layer' : `switch to layer ${idx + 1} (old active becomes a ghost)`;
    if (idx > 0) b.addEventListener('click', () => phSetLayer(idx));
    return b;
  });
  const add = document.createElement('button');
  add.type = 'button';
  add.textContent = '+ layer';
  add.title = cap === 1
    ? 'mono voice: one layer only'
    : cap === Infinity ? 'add a new empty layer and paint it' : `add a new layer (max ${cap})`;
  add.disabled = phLockedBar(i) || list.length >= cap;
  add.addEventListener('click', phLayerAdd);
  const drop = document.createElement('button');
  drop.type = 'button';
  drop.textContent = '− layer';
  drop.title = 'remove the active layer and return to the previous one';
  drop.disabled = list.length < 2;
  drop.addEventListener('click', phLayerDrop);
  wrap.replaceChildren(caption, ...btns, add, drop);
}

function phNoteOwner(bar, step) {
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

function phPaintColumn(barIndex, step) {
  const body = $('phBody');
  const bar = phWorkingBars[barIndex];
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

function phPaintRange(barIndex, from, to) {
  const bar = phWorkingBars[barIndex];
  if (!bar) return;
  for (let s = Math.max(0, from); s < Math.min(to, bar.length); s++) phPaintColumn(barIndex, s);
}

function phClearNoteAt(barIndex, step) {
  const bar = phWorkingBars[barIndex];
  const own = phNoteOwner(bar, step);
  if (!own) return false;
  for (let i = own.start; i < own.end; i++) bar[i] = '~';
  phPaintRange(barIndex, own.start, own.end);
  return true;
}

function phPlaceNoteInBar(bar, step, midi, len) {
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

function phPlaceNote(barIndex, step, midi, len) {
  const bar = phWorkingBars[barIndex];
  if (!phPlaceNoteInBar(bar, step, midi, len)) return false;
  phPaintRange(barIndex, step, Math.min(bar.length, step + Math.max(1, len)));
  return true;
}

// Direct chord editing: click/shift-click toggles this pitch at this step
// across the bar's layers. Existing note → removed; empty pitch → added to a
// free layer or (under the voice cap) a new layer. Mono voices refuse chords.
function phChordToggle(barIndex, step, midi) {
  const total = phBarCount();
  if (!total || barIndex < 0 || barIndex >= total || phLockedBar(barIndex)) return false;
  const cap = phLayerCap();
  if (cap < 2) {
    phSetStatus(phVoice?.polyphony === 'mono' ? 'mono voice — chords are off' : 'voice cap — only one note', true);
    return false;
  }
  const layers = phLayersOf(barIndex);
  const hit = layers.findIndex((layer) => {
    const own = phNoteOwner(layer, step);
    return own && own.midi === midi;
  });
  phActiveBar = barIndex;
  if (hit >= 0) {
    phPushUndo();
    const own = phNoteOwner(layers[hit], step);
    for (let j = own.start; j < own.end; j++) layers[hit][j] = '~';
    // Removing the last note of a chord layer prunes it so no empty ghost
    // layer stays behind (and undo still restores the snapshot).
    if (layers[hit].every((t) => t === '~' || t === '-')) {
      if (hit > 0) {
        phExtraView[barIndex].splice(hit - 1, 1);
      } else if (layers.length > 1) {
        phWorkingBars[barIndex] = phExtraView[barIndex].shift();
      }
    }
    phSaveWorking();
    phSaveDraft();
    phRenderGrid();
    phSetStatus(`chord note ${phMidiLabel(midi)} removed — Apply to code`);
    return true;
  }
  let target = layers.findIndex((layer) => !phNoteOwner(layer, step));
  if (target < 0) {
    if (layers.length >= cap) {
      phSetStatus(`voice cap reached — max ${cap} notes at a step`, true);
      return false;
    }
    const fresh = new Array(phBarSteps[barIndex] || 1).fill('~');
    if (!phExtraView[barIndex]) phExtraView[barIndex] = [];
    phExtraView[barIndex].push(fresh);
    layers.push(fresh);
    target = layers.length - 1;
  }
  phPushUndo();
  phPlaceNoteInBar(layers[target], step, midi, phNoteLen);
  phPreviewNote(midi);
  phSaveWorking();
  phSaveDraft();
  phRenderGrid();
  phSetStatus(`chord note ${phMidiLabel(midi)} added${layers.length > 1 ? ` (${layers.length} layers)` : ''} — Apply to code`);
  return true;
}

function phSetStatus(text, err = false) {
  const el = $('phStatus');
  if (!el) return;
  el.textContent = text || '';
  el.classList.toggle('err', !!err);
}

function phEnsureDrumWorking() {
  if (!phSel || phSel.kind !== 'drums') { phDrum = null; return; }
  const barCount = Math.max(1, phSel.barCount || 1);
  const steps = Math.max(1, Math.min(64, phSel.steps || 16));
  phBarSteps = new Array(barCount).fill(steps);
  const rows = {};
  const orig = {};
  const labels = {};
  for (const id of phSel.ids || []) {
    labels[id] = phSel.rows?.[id]?.label || drumInstrumentLabel(id);
    orig[id] = Array.from({ length: barCount }, (_, b) => {
      const toks = (phSel.rows?.[id]?.bars?.[b]?.tokens || []).slice(0, steps);
      while (toks.length < steps) toks.push('~');
      return toks;
    });
    rows[id] = orig[id].map((t) => t.slice());
  }
  phDrum = { ids: (phSel.ids || []).slice(), labels, rows, orig };
  phWorkingBars = [];
  phExtraView = [];
  phKey = `${phSel.name}#drums`;
}

function phEnsureWorking() {
  if (!phSel) { phWorkingBars = []; phExtraView = []; phBarSteps = []; phKey = ''; phDrum = null; return; }
  if (phSel.kind === 'drums') {
    phEnsureDrumWorking();
    return;
  }
  phDrum = null;
  phKey = `${phSel.name}#${phGridKey()}`;
  const supported = phSel.tokens.every((t) => t !== null);
  const want = phSel.tokens.map((t, i) => {
    if (t !== null) return barStepsFor(t, phGrid);
    // barEvents() always queries rich bars on a 16-step grid (its default
    // `steps = 16`). Deriving `want` from the last event's end ignores trailing
    // rests (13 instead of 16), which truncates layers and makes Apply write
    // weight-13 mini-notation; on rescan m() stretches 13 units over the whole
    // cycle -> fractional positions -> layersFromEvents returns null -> grid
    // disappears with "mini-notation accents". Keep rich bars on 16 steps.
    return 16;
  });
  const saved = phEdits.get(phKey);
  if (supported && saved && saved.length === phSel.bars.length && saved.every((b, i) => b.length === want[i])) {
    phWorkingBars = saved.map((b) => b.slice());
    phExtraView = phWorkingBars.map(() => []);
    phBarSteps = want;
    return;
  }
  phBarSteps = want;
  phWorkingBars = [];
  phExtraView = [];
  for (let i = 0; i < phSel.bars.length; i++) {
    if (phSel.tokens[i] !== null) {
      phWorkingBars.push(resampleForGrid(phSel.tokens[i], phGrid));
      phExtraView.push([]);
      continue;
    }
    const layers = phSel.events?.[i] ? layersFromEvents(phSel.events[i], want[i]) : null;
    phWorkingBars.push(layers?.[0] ? layers[0].slice() : new Array(want[i]).fill('~'));
    phExtraView.push(layers ? layers.slice(1) : []);
  }
}

function phLoad(name) {
  const prevName = phSel?.name;
  phSel = phList.find((p) => p.name === name) || phSel;
  if (!phSel) { phWorkingBars = []; phBarSteps = []; phDrum = null; phRenderGrid(); return; }
  phLastByKind[phSel.kind === 'drums' ? 'drums' : 'notes'] = phSel.name;
  try { localStorage.setItem(PH_STORE_KEY, phSel.name); } catch {}
  phWinStart = 0;
  phActiveBar = 0;
  phClipboard = null;
  phGenPair = { bar: -1, side: 'A', A: null, B: null };
  if (phSel.kind === 'drums') {
    phDrum = null;
    phChordMode = false;
    const drumDraft = phReadDraft(name);
    phEnsureDrumWorking();
    if (drumDraft && phDrum) {
      phBarSteps = drumDraft.steps.slice();
      phDrum.rows = {};
      for (const id of phDrum.ids) {
        const src = drumDraft.rows[id];
        phDrum.rows[id] = Array.from({ length: drumDraft.steps.length }, (_, b) => (
          Array.isArray(src?.[b]) ? src[b].slice() : new Array(phBarSteps[b] || 16).fill('~')
        ));
      }
      if (phDirtyBars().length) {
        phResetHistory();
        phRenderGrid();
        phSetStatus('draft restored — unsaved');
        return;
      }
      phRemoveDraft(name);
    }
    phGrid = 'auto';
    const drumSteps = $('phSteps');
    if (drumSteps) drumSteps.value = 'auto';
    phResetHistory();
    phRenderGrid();
    return;
  }
  const draft = phReadDraft(name);
  if (draft) {
    phGrid = draft.grid;
    phWorkingBars = draft.bars.map((b) => b.slice());
    phExtraView = draft.extra.map((layers) => layers.map((l) => l.slice()));
    phBarSteps = draft.steps.slice();
    phKey = `${phSel.name}#${phGridKey()}`;
    phSaveWorking();
    const draftSel = $('phSteps');
    if (draftSel) draftSel.value = String(draft.grid);
    if (phDirtyBars().length) {
      phResetHistory();
      if (phSel.name !== prevName) phFitView();
      phRenderGrid();
      phCenterScroll();
      phSetStatus('draft restored — unsaved');
      return;
    }
    phRemoveDraft(name);
  }
  phGrid = 'auto';
  const stepsSel = $('phSteps');
  if (stepsSel) stepsSel.value = 'auto';
  phEnsureWorking();
  phResetHistory();
  if (phSel.name !== prevName) phFitView();
  phRenderGrid();
  phCenterScroll();
}

function phPhraseMeta(p) {
  if (p.kind === 'drums') {
    const steps = Math.max(1, p.steps || 16);
    return `${p.barCount} bar${p.barCount === 1 ? '' : 's'} · ${steps} steps/bar · drum machine`;
  }
  const bars = p.bars.length;
  const lengths = p.tokens.map((t) => (t ? t.length : 0));
  const set = [...new Set(lengths)];
  const steps = set.length === 1
    ? `${set[0]} steps/bar`
    : `${lengths.join('/')} steps`;
  return `${bars} bar${bars === 1 ? '' : 's'} · ${steps}${p.reason ? ` · ${p.reason}` : ''}`;
}

function phModeOf(p) {
  return p.kind === 'drums' ? 'drums' : 'notes';
}

function phSyncModes() {
  const wrap = $('phModes');
  if (!wrap) return;
  const has = {
    notes: phList.some((p) => phModeOf(p) === 'notes'),
    drums: phList.some((p) => phModeOf(p) === 'drums'),
  };
  wrap.querySelectorAll('[data-ph-mode]').forEach((b) => {
    const mode = b.dataset.phMode;
    b.classList.toggle('on', mode === phMode);
    b.disabled = !has[mode];
    b.title = has[mode] ? `show ${mode}` : `no ${mode} in this track`;
  });
}

function phSetMode(mode) {
  const next = mode === 'drums' ? 'drums' : 'notes';
  if (next === phMode) return;
  phMode = next;
  try { localStorage.setItem('strudex:phraseMode', phMode); } catch {}
  phRebuildSelect();
  phSyncModes();
  phRenderVoiceBadge();
}

function phRebuildSelect() {
  const sel = $('phName');
  if (!sel) return;
  phSyncModes();
  const query = String($('phFilter')?.value || '').trim().toLowerCase();
  const matches = (p) => !query
    || p.name.toLowerCase().includes(query)
    || (p.reason || '').toLowerCase().includes(query);
  let items = phList.filter((p) => matches(p) && phModeOf(p) === phMode);
  if (!items.length && !query) {
    const other = phMode === 'drums' ? 'notes' : 'drums';
    if (phList.some((p) => phModeOf(p) === other)) {
      phMode = other;
      try { localStorage.setItem('strudex:phraseMode', phMode); } catch {}
      phSyncModes();
      items = phList.filter((p) => phModeOf(p) === other);
    }
  }
  sel.innerHTML = '';
  if (!items.length) {
    const o = document.createElement('option');
    o.textContent = phList.length ? `no ${phMode} phrases` : 'no phrases';
    o.disabled = true;
    sel.appendChild(o);
    return;
  }
  const groups = new Map();
  for (const p of items) {
    const g = phGroupOf(p.name, p.kind);
    if (!groups.has(g.id)) groups.set(g.id, { g, items: [] });
    groups.get(g.id).items.push(p);
  }
  const groupOrder = new Map(PH_GROUP_DEFS.map((g, i) => [g.id, i]));
  const ordered = [...groups.values()].sort(
    (a, b) => (groupOrder.get(a.g.id) ?? 99) - (groupOrder.get(b.g.id) ?? 99),
  );
  for (const { g, items: groupItems } of ordered) {
    const og = document.createElement('optgroup');
    og.label = g.title;
    for (const p of groupItems) {
      const o = document.createElement('option');
      o.value = p.name;
      if (p.kind === 'drums') {
        o.textContent = `${p.name} · ${p.barCount}b drums`;
        o.title = phPhraseMeta(p);
      } else {
        o.textContent = p.unsupported
          ? `${p.name} · ${p.bars.length}b (${p.playable ? 'layered' : 'unsupported'})`
          : `${p.name} · ${p.bars.length}b`;
        o.title = phPhraseMeta(p);
        o.disabled = p.unsupported && !p.playable;
      }
      og.appendChild(o);
    }
    sel.appendChild(og);
  }
  if (phSel && items.some((p) => p.name === phSel.name)) {
    sel.value = phSel.name;
    return;
  }
  let want = phLastByKind[phMode];
  if (!want) {
    try { want = localStorage.getItem(PH_STORE_KEY) || ''; } catch {}
  }
  const ok = (p) => p.kind === 'drums' || !p.unsupported || p.playable;
  const pick = items.find((p) => p.name === want && ok(p))
    || items.find((p) => ok(p) && phGroupOf(p.name, p.kind).id === 'riff')
    || items.find(ok)
    || items[0];
  if (pick) {
    sel.value = pick.name;
    phLoad(pick.name);
  }
}

function phPhraseRange() {
  if (phIsDrums()) return null;
  const set = new Set();
  if (phSel) {
    for (const toks of phSel.tokens) {
      for (const t of toks || []) {
        const midi = phNoteMidi(t);
        if (midi !== null) set.add(midi);
      }
    }
  }
  for (const bar of phWorkingBars) {
    for (const t of bar) {
      const midi = phNoteMidi(t);
      if (midi !== null) set.add(midi);
    }
  }
  for (const layers of phExtraView) {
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
function phFitView() {
  const r = phPhraseRange();
  if (!r) return;
  const mid = (r.lo + r.hi) / 2;
  const base = Math.round(mid - (PH_VIEW_SPAN - 1) / 2);
  phViewBase = clamp(base, 0, 120 - PH_VIEW_SPAN);
}

function phPitchRows() {
  const rows = [];
  for (let midi = phViewBase + PH_VIEW_SPAN - 1; midi >= phViewBase; midi--) rows.push(midi);
  return rows;
}

function phViewShift(dir) {
  phViewBase = clamp(phViewBase + dir * 12, 0, 120 - PH_VIEW_SPAN);
  phRenderGrid();
}

function phPreviewNote(midi) {
  if (!phPreviewOn || !Number.isFinite(midi)) return;
  const now = performance.now();
  if (now - phLastPreview < 50) return;
  phLastPreview = now;
  let ac = null;
  try { ac = window.getAudioContext?.() || null; } catch {}
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!phPreviewAc) phPreviewAc = new AC();
    ac = phPreviewAc;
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

function phToggleStep(barIndex, step, midi) {
  const bar = phWorkingBars[barIndex];
  if (!bar || step >= bar.length || phLockedBar(barIndex)) return;
  const own = phNoteOwner(bar, step);
  const clearing = !!own && own.midi === midi;
  phActiveBar = barIndex;
  phPushUndo();
  const changed = clearing
    ? phClearNoteAt(barIndex, step)
    : phPlaceNote(barIndex, step, midi, phNoteLen);
  if (!changed) {
    phUndoStack.pop();
    phUpdateBarTools();
    return;
  }
  if (!clearing) phPreviewNote(midi);
  phSaveWorking();
  phSaveDraft();
  phSetStatus('unsaved — Apply to code');
  phUpdateBarTools();
}

function phDragApply(barIndex, step, midi, len = 1) {
  if (!phDrag) return;
  const key = `${barIndex}:${step}`;
  if (phDrag.seen.has(key)) return;
  phDrag.seen.add(key);
  const changed = phDrag.mode === 'erase'
    ? phClearNoteAt(barIndex, step)
    : phPlaceNote(barIndex, step, midi, len);
  if (!changed) return;
  phDrag.changed = true;
  if (phDrag.mode !== 'erase') phPreviewNote(midi);
  phSetStatus('unsaved — Apply to code');
}

function phDrumCellData(btn) {
  const inst = btn?.dataset?.drumInst;
  const bar = Number(btn?.dataset?.bar);
  const step = Number(btn?.dataset?.step);
  if (!inst || !Number.isFinite(bar) || !Number.isFinite(step)) return null;
  return { inst, bar, step };
}

function phDrumTokenAt(inst, bar, step) {
  return phDrum?.rows?.[inst]?.[bar]?.[step] ?? '~';
}

function phDrumSetToken(inst, bar, step, token) {
  const row = phDrum?.rows?.[inst]?.[bar];
  if (!row || step < 0 || step >= row.length) return false;
  row[step] = token;
  return true;
}

function phDrumTokenClass(tok) {
  const base = drumTokenBase(tok);
  if (base === 'x') return ' on';
  if (base === 'X') return ' accent';
  if (base === 'o') return ' drum-ghost';
  return '';
}

function phDrumSyncBtn(btn, tok) {
  if (!btn) return;
  const base = drumTokenBase(tok);
  const vel = drumTokenVelocity(tok);
  btn.className = 'ph-cell drum-cell' + phDrumTokenClass(tok);
  btn.dataset.token = tok;
  let fill = btn.querySelector('.drum-fill');
  if (base === '~') {
    if (fill) fill.style.height = '0%';
  } else {
    if (!fill) {
      fill = document.createElement('span');
      fill.className = 'drum-fill';
      btn.appendChild(fill);
    }
    const pct = Math.max(0, Math.min(100, (vel / DRUM_VEL_MAX) * 100));
    fill.style.height = `${pct.toFixed(1)}%`;
  }
  const data = phDrumCellData(btn);
  if (!data) return;
  const label = phDrum?.labels?.[data.inst] || data.inst;
  const state = base === '~' ? 'empty' : base === 'X' ? 'accent' : base === 'o' ? 'ghost' : 'hit';
  const velTxt = base === '~' ? '' : ` · vol ${vel.toFixed(2)}`;
  btn.title = `${label} · bar ${data.bar + 1} step ${data.step + 1} · ${state}${velTxt} — click toggle · shift-click accent/ghost · drag top edge for volume`;
  btn.setAttribute('aria-label', `${state} ${label} bar ${data.bar + 1} step ${data.step + 1}${velTxt}`);
}

// True when the pointer is on the top edge of the coloured hit block — the
// grab zone for the Korg-Gadget style volume drag.
function phDrumNearBlockTop(btn, tok, clientY) {
  const r = btn?.getBoundingClientRect?.();
  if (!r || !r.height) return false;
  const frac = Math.max(0, Math.min(1, drumTokenVelocity(tok) / DRUM_VEL_MAX));
  const blockTop = r.bottom - r.height * frac;
  const grab = Math.max(4, Math.min(8, r.height * 0.3));
  return clientY >= blockTop - 4 && clientY <= blockTop + grab;
}

function phDrumActivate(btn, e) {
  if (!phDrum || !phSel) return;
  const data = phDrumCellData(btn);
  if (!data) return;
  e?.preventDefault?.();
  const shift = !!(e?.shiftKey || e?.metaKey || e?.ctrlKey || e?.altKey);
  const cur = phDrumTokenAt(data.inst, data.bar, data.step);
  const next = drumNextToken(cur, shift);
  phActiveBar = data.bar;
  phPushUndo();
  if (!phDrumSetToken(data.inst, data.bar, data.step, next)) {
    phUndoStack.pop();
    return;
  }
  phSaveDraft();
  phDrumSyncBtn(btn, next);
  phSetStatus('unsaved — Apply to code');
  phUpdateBarTools();
}

function phDrumDragMove(e) {
  if (!phDrumDrag) return;
  if (phDrumDrag.mode === 'velocity') {
    const d = phDrumDrag;
    const dy = e.clientY - d.startY;
    const nextVel = d.startVel - (dy / d.cellH) * DRUM_VEL_MAX;
    const tok = drumTokenWithVelocity(d.base, nextVel);
    if (tok === phDrumTokenAt(d.inst, d.bar, d.step)) return;
    if (!phDrumSetToken(d.inst, d.bar, d.step, tok)) return;
    d.changed = true;
    const btn = document.querySelector(
      `#phBody .drum-cell[data-drum-inst="${d.inst}"][data-bar="${d.bar}"][data-step="${d.step}"]`,
    );
    phDrumSyncBtn(btn, tok);
    phSaveDraft();
    phSetStatus(`vel ${drumTokenVelocity(tok).toFixed(2)} — Apply to code`);
    return;
  }
  const el = document.elementFromPoint(e.clientX, e.clientY);
  const btn = el?.closest?.('.drum-cell');
  if (!btn) return;
  const data = phDrumCellData(btn);
  if (!data) return;
  const key = `${data.inst}:${data.bar}:${data.step}`;
  if (phDrumDrag.seen.has(key)) return;
  phDrumDrag.seen.add(key);
  if (!phDrumSetToken(data.inst, data.bar, data.step, phDrumDrag.mode)) return;
  phDrumDrag.changed = true;
  phDrumSyncBtn(btn, phDrumDrag.mode);
  phSaveDraft();
  phSetStatus('unsaved — Apply to code');
}

function phDrumDragUp() {
  if (!phDrumDrag) return;
  window.removeEventListener('pointermove', phPointerMove);
  const changed = phDrumDrag.changed;
  for (const cell of document.querySelectorAll('#phBody .drum-cell.vel-drag')) cell.classList.remove('vel-drag');
  phDrumDrag = null;
  if (changed) phSaveDraft();
  else phUndoStack.pop();
  phUpdateBarTools();
}

function phPointerDown(e) {
  if (e.button !== 0) return;
  const btn = e.target.closest?.('.ph-cell');
  if (!btn) return;
  if (btn.classList.contains('drum-cell')) {
    const data = phDrumCellData(btn);
    if (!data || !phDrum) return;
    e.preventDefault();
    const shift = e.shiftKey || e.metaKey || e.ctrlKey || e.altKey;
    if (shift) {
      phDrumActivate(btn, e);
      return;
    }
    const cur = phDrumTokenAt(data.inst, data.bar, data.step);
    // Drag the top edge of a hit block down/up to change its volume.
    if (drumTokenBase(cur) !== '~' && phDrumNearBlockTop(btn, cur, e.clientY)) {
      phActiveBar = data.bar;
      phPushUndo();
      phDrumDrag = {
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
    phActiveBar = data.bar;
    phPushUndo();
    if (!phDrumSetToken(data.inst, data.bar, data.step, paint)) {
      phUndoStack.pop();
      return;
    }
    phDrumSyncBtn(btn, paint);
    phDrumDrag = { mode: paint, seen: new Set([`${data.inst}:${data.bar}:${data.step}`]), changed: true };
    phSaveDraft();
    phSetStatus('unsaved — Apply to code');
    phUpdateBarTools();
    window.addEventListener('pointermove', phPointerMove);
    window.addEventListener('pointerup', phPointerUp, { once: true });
    return;
  }
  const barIndex = Number(btn.dataset.bar);
  const step = Number(btn.dataset.step);
  const midi = Number(btn.dataset.midi);
  if (![barIndex, step, midi].every(Number.isFinite)) return;
  if (phLockedBar(barIndex)) return;
  e.preventDefault();
  if (phChordMode || e.shiftKey || e.metaKey || e.ctrlKey) {
    phChordToggle(barIndex, step, midi);
    return;
  }
  const own = phNoteOwner(phWorkingBars[barIndex] || [], step);
  phActiveBar = barIndex;
  phPushUndo();
  phDrag = { mode: own && own.midi === midi ? 'erase' : 'draw', seen: new Set(), changed: false };
  // The first cell honours the `len` selector; dragging then draws single steps.
  phDragApply(barIndex, step, midi, phNoteLen);
  window.addEventListener('pointermove', phPointerMove);
  window.addEventListener('pointerup', phPointerUp, { once: true });
}

function phPointerMove(e) {
  if (phDrumDrag) { phDrumDragMove(e); return; }
  if (!phDrag) return;
  const el = document.elementFromPoint(e.clientX, e.clientY);
  const btn = el?.closest?.('.ph-cell');
  if (!btn) return;
  const barIndex = Number(btn.dataset.bar);
  const step = Number(btn.dataset.step);
  const midi = Number(btn.dataset.midi);
  if ([barIndex, step, midi].every(Number.isFinite)) phDragApply(barIndex, step, midi, 1);
}

function phPointerUp() {
  if (phDrumDrag) { phDrumDragUp(); return; }
  if (!phDrag) return;
  window.removeEventListener('pointermove', phPointerMove);
  const changed = phDrag.changed;
  phDrag = null;
  if (changed) phSaveWorking();
  else phUndoStack.pop();
  phSaveDraft();
  phUpdateBarTools();
}

function phCancelDrag() {
  if (phDrumDrag) {
    window.removeEventListener('pointermove', phPointerMove);
    window.removeEventListener('pointerup', phPointerUp);
    phDrumDrag = null;
  }
  if (!phDrag) return;
  window.removeEventListener('pointermove', phPointerMove);
  window.removeEventListener('pointerup', phPointerUp);
  phDrag = null;
}

function phActiveIndex() {
  const total = phBarCount();
  return total ? Math.min(Math.max(0, phActiveBar), total - 1) : -1;
}

function phBarClear() {
  const i = phActiveIndex();
  if (i < 0 || phLockedBar(i)) return;
  if (phIsDrums()) {
    if (!phDrum) return;
    phPushUndo();
    for (const id of phDrum.ids) {
      phDrum.rows[id][i] = new Array(phBarSteps[i] || 1).fill('~');
    }
    phSaveDraft();
    phRenderGrid();
    phSetStatus(`bar ${i + 1} cleared — Apply to code`);
    return;
  }
  phPushUndo();
  phWorkingBars[i] = new Array(phBarSteps[i] || 1).fill('~');
  phExtraView[i] = [];
  phSaveWorking();
  phSaveDraft();
  phRenderGrid();
  phSetStatus('bar cleared — Apply to code');
}

// ── generator ──────────────────────────────────────────────────────────
// Generate a bar with the pure helpers in phrase-gen.js, then run it through
// the normal draft pipeline: undo, working bars, draft, grid, Apply to code.
function phGenOpts() {
  return {
    steps: Math.max(1, Math.min(64, Number($('phGenSteps')?.value) || 16)),
    hits: Math.max(0, Math.min(32, Number($('phGenHits')?.value) || 0)),
    seed: Math.max(0, Number($('phGenSeed')?.value) || 0),
    rotate: 0,
  };
}

// The pattern is generated at the target bar's own length. A bar shorter than
// four steps cannot hold a pattern: generating there used to replace the whole
// bar with a single note (and "all bars" wiped the phrase), so it is refused.
const PH_GEN_MIN = 4;
const phGenAt = (kind, opts, barIndex) => {
  const steps = phBarSteps[barIndex] || opts.steps;
  if (steps < PH_GEN_MIN) return null;
  return generateBar(kind, { ...opts, steps });
};

function phGenCommit(label) {
  phSaveWorking();
  phSaveDraft();
  phRenderGrid();
  phSetStatus(`${label} — Apply to code`);
  const info = $('phGenInfo');
  const all = !!$('phGenAll')?.checked;
  if (info) info.textContent = `${label} · seed ${phGenOpts().seed}${all ? ' · all bars' : ''}`;
}

function phGenMake() {
  const i = phActiveIndex();
  if (i < 0) return;
  const kind = $('phGenKind')?.value || 'euclid';
  const opts = phGenOpts();
  if (opts.hits < 1) { phSetStatus('hits is 0 — nothing generated', true); return; }
  const all = !!$('phGenAll')?.checked;
  if (!all && phLockedBar(i)) { phSetStatus('layered bar is read-only', true); return; }
  if (phGenPair.bar !== i) phGenPair = { bar: i, side: 'A', A: null, B: null };
  const targets = all
    ? Array.from({ length: phBarCount() }, (_, b) => b).filter((b) => !phLockedBar(b))
    : [i];
  const results = targets.map((b) => [b, phGenAt(kind, opts, b)]).filter(([, t]) => t);
  if (!results.length) {
    phSetStatus(`nothing generated — bars are too short (min ${PH_GEN_MIN} steps)`, true);
    return;
  }
  const skipped = targets.length - results.length;
  phPushUndo();
  for (const [b, tokens] of results) {
    if (all) {
      phWorkingBars[b] = tokens;
    } else {
      phGenPair[phGenPair.side] = tokens;
      phWorkingBars[i] = tokens;
    }
  }
  const label = `${GEN_LABELS[kind] || kind} ${all ? 'all' : phGenPair.side}`
    + (all ? ` · ${results.length} bar${results.length === 1 ? '' : 's'}${skipped ? ` (${skipped} skipped)` : ''}` : '');
  phGenCommit(label);
}

function phGenAB() {
  const i = phActiveIndex();
  if (i < 0 || phLockedBar(i)) return;
  const kind = $('phGenKind')?.value || 'euclid';
  const opts = phGenOpts();
  if (opts.hits < 1) { phSetStatus('hits is 0 — nothing generated', true); return; }
  if (phGenPair.bar !== i) {
    const a = phGenAt(kind, opts, i);
    const b = phGenAt(kind, { ...opts, seed: opts.seed + 1 }, i);
    if (!a || !b) { phSetStatus(`nothing generated — bar is shorter than ${PH_GEN_MIN} steps`, true); return; }
    phGenPair = { bar: i, side: 'A', A: a, B: b };
  }
  const other = phGenPair.side === 'A' ? 'B' : 'A';
  phGenPair.side = other;
  phPushUndo();
  phWorkingBars[i] = phGenPair[other];
  phGenCommit(`variant ${other}`);
}

function phBarCopy() {
  const i = phActiveIndex();
  if (i < 0 || phLockedBar(i)) return;
  if (phIsDrums()) {
    if (!phDrum) return;
    const rows = {};
    for (const id of phDrum.ids) rows[id] = (phDrum.rows[id]?.[i] || []).slice();
    phClipboard = { kind: 'drums', rows, steps: phBarSteps[i] || 16 };
    phSetStatus(`bar ${i + 1} copied`);
    phUpdateBarTools();
    return;
  }
  phClipboard = phLayersOf(i).map((t) => t.slice());
  phSetStatus(`bar ${i + 1} copied`);
  phUpdateBarTools();
}

function phBarPaste() {
  const i = phActiveIndex();
  if (i < 0 || !phClipboard || phLockedBar(i)) return;
  if (phIsDrums()) {
    if (!phDrum || phClipboard.kind !== 'drums') return;
    phPushUndo();
    const pasteSteps = phBarSteps[i] || 1;
    for (const id of phDrum.ids) {
      const src = phClipboard.rows?.[id] || new Array(phClipboard.steps || 16).fill('~');
      phDrum.rows[id][i] = phResample(src, pasteSteps);
    }
    phSaveDraft();
    phRenderGrid();
    phSetStatus(`bar ${i + 1} pasted — Apply to code`);
    return;
  }
  if (phClipboard.kind === 'drums') return;
  phPushUndo();
  const pasteSteps = phBarSteps[i] || 1;
  phWorkingBars[i] = phResample(phClipboard[0] || [], pasteSteps);
  phExtraView[i] = phClipboard.slice(1).map((t) => phResample(t, pasteSteps));
  phSaveWorking();
  phSaveDraft();
  phRenderGrid();
  phSetStatus(`bar ${i + 1} pasted — Apply to code`);
}

function phBarDup() {
  const i = phActiveIndex();
  if (i < 0 || i + 1 >= phBarCount() || phLockedBar(i) || phLockedBar(i + 1)) return;
  if (phIsDrums()) {
    if (!phDrum) return;
    phPushUndo();
    for (const id of phDrum.ids) {
      phDrum.rows[id][i + 1] = (phDrum.rows[id]?.[i] || []).slice();
    }
    phActiveBar = i + 1;
    phSaveDraft();
    phRenderGrid();
    phSetStatus(`bar ${i + 1} duplicated to ${i + 2} — Apply to code`);
    return;
  }
  phPushUndo();
  const dupSteps = phBarSteps[i + 1] || 1;
  phWorkingBars[i + 1] = phResample(phWorkingBars[i] || [], dupSteps);
  phExtraView[i + 1] = (phExtraView[i] || []).map((t) => phResample(t, dupSteps));
  phActiveBar = i + 1;
  phSaveWorking();
  phSaveDraft();
  phRenderGrid();
  phSetStatus(`bar ${i + 1} duplicated to ${i + 2} — Apply to code`);
}

function phUpdatePager() {
  const pager = $('phPages');
  if (!pager) return;
  const total = phBarCount();
  const size = phWinSize();
  pager.hidden = total <= size;
  const start = Math.min(Math.max(0, phWinStart), phWinStartMax());
  const end = Math.min(start + size, total);
  const label = $('phBarsLabel');
  if (label) label.textContent = total ? `${start + 1}–${end} / ${total}` : '';
  const prev = $('phBarsPrev');
  const next = $('phBarsNext');
  if (prev) prev.disabled = start <= 0;
  if (next) next.disabled = start >= phWinStartMax();
}

function phRenderDrumGrid() {
  const body = $('phBody');
  if (!body) return;
  if (!phDrum) phEnsureDrumWorking();
  if (!phDrum) return;
  const keptScroll = body.scrollTop;
  const octWrap = document.querySelector('#phrasePop .ph-oct');
  if (octWrap) octWrap.hidden = true;
  phWinStart = Math.min(Math.max(0, phWinStart), phWinStartMax());
  const vis = phWinIndices();
  if (vis.length && !vis.includes(phActiveBar)) phActiveBar = vis[0];
  const table = document.createElement('table');
  table.className = 'ph ph-drum';
  const thead = document.createElement('thead');

  const barRow = document.createElement('tr');
  barRow.className = 'ph-bars';
  const corner = document.createElement('th');
  corner.className = 'ph-corner';
  corner.rowSpan = 2;
  corner.textContent = 'drum';
  barRow.appendChild(corner);
  for (const b of vis) {
    const th = document.createElement('th');
    th.className = 'ph-barhead';
    th.colSpan = phBarSteps[b] || 1;
    th.dataset.bar = String(b);
    th.title = `select bar ${b + 1}`;
    th.textContent = String(b + 1);
    barRow.appendChild(th);
  }
  thead.appendChild(barRow);

  const stepRow = document.createElement('tr');
  stepRow.className = 'ph-steps';
  for (const b of vis) {
    const steps = phBarSteps[b] || 1;
    for (let s = 0; s < steps; s++) {
      const th = document.createElement('th');
      th.className = 'ph-step'
        + (s === 0 ? ' ph-bar' : '')
        + (s % 4 === 0 ? ' ph-4' : '');
      th.textContent = String(s + 1);
      stepRow.appendChild(th);
    }
  }
  thead.appendChild(stepRow);
  table.appendChild(thead);

  const tb = document.createElement('tbody');
  for (const id of phDrum.ids) {
    const tr = document.createElement('tr');
    const key = document.createElement('td');
    key.className = 'ph-key drum-key';
    key.dataset.drumInst = id;
    const keyName = document.createElement('span');
    keyName.className = 'drum-key-name';
    keyName.textContent = phDrum.labels[id] || drumInstrumentLabel(id);
    const keyCaret = document.createElement('span');
    keyCaret.className = 'drum-key-caret';
    keyCaret.textContent = '▾';
    const vol = phGetVol(id);
    if (vol) {
      key.classList.add('has-vol');
      const holder = document.createElement('span');
      holder.className = 'ph-vol';
      for (const name of ['pointerdown', 'click', 'wheel', 'dblclick']) {
        holder.addEventListener(name, (e) => e.stopPropagation());
      }
      const inp = document.createElement('input');
      inp.type = 'range';
      inp.min = vol.min;
      inp.max = vol.max;
      inp.step = vol.step || 0.01;
      inp.value = vol.value;
      inp.addEventListener('input', () => vol.set(Number(inp.value)));
      const rk = attachRoundKnob(inp, {
        style: 'flat',
        defValue: vol.value,
        format: (v) => Number(v).toFixed(2),
        title: `${phDrum.labels[id] || drumInstrumentLabel(id)} volume`,
      });
      holder.appendChild(rk.el);
      key.append(keyName, keyCaret, holder);
    } else key.append(keyName, keyCaret);
    key.title = `${id} — click to switch drum sound`;
    tr.appendChild(key);
    for (const b of vis) {
      const steps = phBarSteps[b] || 1;
      const row = phDrum.rows[id]?.[b] || [];
      for (let s = 0; s < steps; s++) {
        const td = document.createElement('td');
        td.className = 'ph-slot'
          + (s === 0 ? ' ph-bar' : '')
          + (s % 4 === 0 ? ' ph-4' : '');
        const tok = row[s] || '~';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ph-cell drum-cell' + phDrumTokenClass(tok);
        btn.dataset.bar = String(b);
        btn.dataset.step = String(s);
        btn.dataset.drumInst = id;
        btn.dataset.token = tok;
        const fill = document.createElement('span');
        fill.className = 'drum-fill';
        btn.appendChild(fill);
        phDrumSyncBtn(btn, tok);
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
  const barsInput = $('phDrumBars');
  if (barsInput && document.activeElement !== barsInput) barsInput.value = String(phBarCount());
  $('phHint').textContent = `${phSel.name} · drum machine · ${phDrum.ids.length} instruments · ${phBarCount()} bar${phBarCount() === 1 ? '' : 's'} · ${phStepsText()} · click hit · shift-click accent/ghost · drag top edge for volume · click drum name to switch sound`;
  $('phApply').disabled = false;
  phPlace();
  phUpdatePager();
  phUpdateBarTools();
}

function phRenderGrid() {
  const body = $('phBody');
  if (!body) return;
  const pop = $('phrasePop');
  pop?.classList.toggle('drum-mode', !!phSel && phIsDrums());
  if (phSel && phIsDrums()) {
    phRenderDrumGrid();
    return;
  }
  const keptScroll = body.scrollTop;
  const keptLeft = body.scrollLeft;
  const octWrap = document.querySelector('#phrasePop .ph-oct');
  if (!phSel) {
    if (octWrap) octWrap.hidden = true;
    const pages = $('phPages');
    if (pages) pages.hidden = true;
    body.innerHTML = '<div class="ph-empty">no phrase constants found in this track</div>';
    $('phApply').disabled = true;
    return;
  }
  if (!phWorkingBars.length || phWorkingBars.length !== phSel.bars.length) phEnsureWorking();
  const layered = phSel.tokens.some((t) => t === null);
  const hasAnything = phSel.tokens.some((t) => t !== null) || phExtraView.some((x) => x.length);
  if (!hasAnything) {
    if (octWrap) octWrap.hidden = true;
    const pages = $('phPages');
    if (pages) pages.hidden = true;
    body.innerHTML = '';
    const empty = document.createElement('div');
    empty.className = 'ph-empty';
    empty.textContent = phSel.reason
      ? `piano editing is off — ${phSel.reason}`
      : 'this phrase uses mini-notation accents or non-note tokens — piano editing is off for it';
    body.appendChild(empty);
    $('phApply').disabled = true;
    $('phHint').textContent = phSel.name;
    return;
  }
  if (octWrap) octWrap.hidden = false;
  phWinStart = Math.min(Math.max(0, phWinStart), phWinStartMax());
  const vis = phWinIndices();
  if (vis.length && !vis.includes(phActiveBar)) phActiveBar = vis[0];
  const rows = phPitchRows();
  const bars = phSel.bars.length;
  const table = document.createElement('table');
  table.className = 'ph';
  const thead = document.createElement('thead');

  const barRow = document.createElement('tr');
  barRow.className = 'ph-bars';
  const corner = document.createElement('th');
  corner.className = 'ph-corner';
  corner.rowSpan = 2;
  corner.textContent = 'bar';
  barRow.appendChild(corner);
  for (const b of vis) {
    const th = document.createElement('th');
    th.className = 'ph-barhead';
    th.colSpan = phBarSteps[b] || 1;
    th.dataset.bar = String(b);
    th.title = `select bar ${b + 1}`;
    th.textContent = String(b + 1);
    barRow.appendChild(th);
  }
  thead.appendChild(barRow);

  const stepRow = document.createElement('tr');
  stepRow.className = 'ph-steps';
  for (const b of vis) {
    const steps = phBarSteps[b] || 1;
    for (let s = 0; s < steps; s++) {
      const th = document.createElement('th');
      th.className = 'ph-step'
        + (s === 0 ? ' ph-bar' : '')
        + (s % 4 === 0 ? ' ph-4' : '');
      th.textContent = String(s + 1);
      stepRow.appendChild(th);
    }
  }
  thead.appendChild(stepRow);
  table.appendChild(thead);

  const tb = document.createElement('tbody');
  const owners = new Map();
  for (const b of vis) {
    const bar = phWorkingBars[b] || [];
    owners.set(b, bar.map((_, s) => phNoteOwner(bar, s)));
  }
  for (const midi of rows) {
    const pc = ((midi % 12) + 12) % 12;
    const tr = document.createElement('tr');
    const key = document.createElement('td');
    key.className = 'ph-key ' + (PH_BLACK.has(pc) ? 'black' : 'white') + (pc === 0 ? ' ph-c' : '');
    key.textContent = phMidiLabel(midi);
    tr.appendChild(key);
    for (const b of vis) {
      const bar = phWorkingBars[b] || [];
      const steps = phBarSteps[b] || 1;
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
        const cap = phLayerCap();
        for (let li = 0; li < (phExtraView[b] || []).length; li++) {
          const layer = phExtraView[b][li];
          const g = phNoteOwner(layer, s);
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
        const locked = phLockedBar(b);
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
          + (phChordAllowed() ? ' · shift-click (or chord mode): toggle chord note' : '');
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
  $('phHint').textContent = `${phSel.name} · ${bars} bar${bars === 1 ? '' : 's'} · ${phStepsText()}${layered ? ' · layered' : ''}`;
  const range = phPhraseRange();
  const outside = !!range && (range.lo < phViewBase || range.hi > phViewBase + PH_VIEW_SPAN - 1);
  const oct = $('phRange');
  if (oct) {
    oct.textContent = `${phMidiLabel(phViewBase)}–${phMidiLabel(phViewBase + PH_VIEW_SPAN - 1)}`;
    oct.classList.toggle('off-screen', outside);
    oct.title = outside ? 'some notes are outside the visible three octaves — use oct − / +' : '';
  }
  $('phApply').disabled = !phCanApply();
  phPlace();
  phUpdatePager();
  phUpdateBarTools();
}

// The phrase/drum window floats free of #root. Default geometry: width of the
// code mirror column when visible, 2/3 of the viewport height, pinned to the
// bottom-right corner. The user can drag it by the header and resize it from
// the top-left / bottom-right grips; geometry persists in localStorage.
function phLoadGeo() {
  try {
    const raw = JSON.parse(localStorage.getItem(PH_GEO_KEY) || 'null');
    if (raw && [raw.left, raw.top, raw.width, raw.height].every((n) => Number.isFinite(Number(n)))) {
      return { left: Number(raw.left), top: Number(raw.top), width: Number(raw.width), height: Number(raw.height) };
    }
  } catch {}
  return null;
}

function phSaveGeo() {
  if (!phGeo) return;
  try { localStorage.setItem(PH_GEO_KEY, JSON.stringify(phGeo)); } catch {}
}

function phDefaultGeo() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = 8;
  let width = Math.round(vw * 0.66);
  const rr = $('right')?.getBoundingClientRect?.();
  if (rr && rr.width >= 240) width = Math.round(rr.width);
  width = Math.max(PH_MIN_W, Math.min(vw - margin * 2, width));
  let height = Math.round((vh * 2) / 3);
  if (phSel && phIsDrums()) {
    // 16-lane kit: open tall enough that the whole grid fits without a
    // vertical scrollbar; phPlace() shrinks rows further if the window is small.
    const lanes = phDrum?.ids?.length || 16;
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
function phFitGrid(el, body, table, isDrums, steps) {
  const innerW = Math.max(0, body.clientWidth - 1);
  let keyW;
  let cell;
  if (isDrums) {
    // Label-sized key column, then cells share whatever is left; the key
    // column absorbs the remainder so the table fills the body exactly.
    let longest = 0;
    for (const id of phDrum?.ids || []) {
      longest = Math.max(longest, String(phDrum.labels?.[id] || drumInstrumentLabel(id)).length);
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

function phPlace() {
  const el = $('phrasePop');
  if (!el || !el.classList.contains('open')) return;
  if (!phGeo) phGeo = phLoadGeo() || phDefaultGeo();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const minW = Math.min(PH_MIN_W, vw - 8);
  const minH = Math.min(PH_MIN_H, vh - 8);
  const width = Math.max(minW, Math.min(vw - 8, Math.round(phGeo.width)));
  const height = Math.max(minH, Math.min(vh - 8, Math.round(phGeo.height)));
  const left = Math.max(4, Math.min(vw - Math.min(120, width), Math.round(phGeo.left)));
  const top = Math.max(4, Math.min(vh - 40, Math.round(phGeo.top)));
  phGeo = { left, top, width, height };
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
  el.style.width = `${width}px`;
  el.style.height = `${height}px`;

  const body = $('phBody');
  if (!body) return;
  const steps = Math.max(1, phVisibleSteps());
  const isDrums = !!phSel && phIsDrums();
  const table = body.querySelector('table.ph');
  phFitGrid(el, body, table, isDrums, steps);
}

function phWinDragStart(e, mode) {
  const el = $('phrasePop');
  if (!el || e.button !== 0) return;
  closeDrumPicker();
  const r = el.getBoundingClientRect();
  phWinDrag = { mode, startX: e.clientX, startY: e.clientY, left: r.left, top: r.top, width: r.width, height: r.height };
  el.classList.add('ph-dragging');
  e.preventDefault();
  window.addEventListener('pointermove', phWinDragMove);
  window.addEventListener('pointerup', phWinDragEnd, { once: true });
}

function phWinDragMove(e) {
  if (!phWinDrag) return;
  const d = phWinDrag;
  const dx = e.clientX - d.startX;
  const dy = e.clientY - d.startY;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (d.mode === 'move') {
    phGeo = {
      left: Math.max(4, Math.min(vw - 80, d.left + dx)),
      top: Math.max(4, Math.min(vh - 40, d.top + dy)),
      width: d.width,
      height: d.height,
    };
  } else if (d.mode === 'se') {
    phGeo = {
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
    phGeo = { left: right - width, top: bottom - height, width, height };
  }
  phPlace();
}

function phWinDragEnd() {
  if (!phWinDrag) return;
  phWinDrag = null;
  window.removeEventListener('pointermove', phWinDragMove);
  $('phrasePop')?.classList.remove('ph-dragging');
  phSaveGeo();
}

// The three-octave grid is taller than the editor area, so bring the phrase's
// own rows into the visible part of the scrollable body after a render.
function phCenterScroll() {
  const body = $('phBody');
  const r = phPhraseRange();
  if (!body || !r) return;
  const cell = parseFloat(getComputedStyle(body).getPropertyValue('--ph-cell')) || 18;
  const rowH = parseFloat(getComputedStyle(body).getPropertyValue('--ph-row-h')) || 16;
  const mid = (r.lo + r.hi) / 2;
  const row = PH_VIEW_SPAN - 1 - (mid - phViewBase);
  const headH = 18 + rowH; // bar-head row + step-head row
  body.scrollTop = Math.max(0, headH + (row + 0.5) * rowH - body.clientHeight / 2);
}

// Writes the working drum rows into the document's drumPhrase constant (no
// evaluate). Shared by Apply and by the drum sound picker, which must flush
// unsaved pattern edits before recompiling the RIG/HYBRID model.
function phWriteDrumsToEditor() {
  const editor = getMirror()?.editor;
  if (!editor || !phSel || !phDrum) return { ok: false, changed: false, reason: 'no editor' };
  const src = editor.state.doc.toString();
  const info = scanDrumPhrases(src).find((p) => p.name === phSel.name);
  if (!info || !Number.isFinite(info.start) || !Number.isFinite(info.end)) {
    return { ok: false, changed: false, reason: 'moved' };
  }
  const dirty = phDirtyBars();
  if (!dirty.length) return { ok: true, changed: false, reason: '' };
  const bars = {};
  for (const id of phDrum.ids) {
    bars[id] = (phDrum.rows[id] || []).map((tokens) => drumTokensText(tokens).trim());
  }
  const nextConst = formatDrumPhrase(info.name, bars, phDrum.ids);
  const name = phSel.name;
  editor.dispatch({ changes: { from: info.start, to: info.end, insert: nextConst } });
  for (const k of [...phEdits.keys()]) if (k.startsWith(name + '#')) phEdits.delete(k);
  phList = phScanDoc(editor.state.doc.toString());
  phSel = phList.find((p) => p.name === name) || phSel;
  phRemoveDraft(name);
  phGrid = 'auto';
  const stepsSel = $('phSteps');
  if (stepsSel) stepsSel.value = 'auto';
  return { ok: true, changed: true, reason: '' };
}

async function phApplyDrums() {
  if (!getMirror()?.editor || !phSel || !phDrum) return;
  const res = phWriteDrumsToEditor();
  if (!res.ok) {
    phSetStatus(res.reason === 'moved' ? 'drum pattern moved in code — reopen the editor' : 'nothing to apply', true);
    return;
  }
  if (!res.changed) {
    phSetStatus('no changes');
    return;
  }
  phWinStart = 0;
  phActiveBar = 0;
  phDrum = null;
  phEnsureWorking();
  phResetHistory();
  phRenderGrid();
  phSetStatus('applied — code updated');
  onStatus('phrase applied');
  try {
    await getMirror().evaluate();
  } catch (e) {
    phSetStatus(e?.message || 'eval failed', true);
    onStatus(e?.message || 'eval failed', true);
  }
}

// ── drum sound picker: click a drum name to pick a kit variant ──────
function closeDrumPicker() {
  if (!phDrumPicker) return;
  phDrumPicker.remove();
  phDrumPicker = null;
  document.removeEventListener('pointerdown', phDrumPickerOutside, true);
  window.removeEventListener('resize', closeDrumPicker);
}

function phDrumPickerOutside(e) {
  if (phDrumPicker && !phDrumPicker.contains(e.target)) closeDrumPicker();
}

function phDrumKitModel(src) {
  if (!src) return null;
  try { return parseRig(src) || parseHybrid(src); } catch { return null; }
}

function phDrumCurrentVariant(instId) {
  const src = getMirror()?.editor?.state?.doc?.toString?.() ?? '';
  const inst = phDrumKitModel(src)?.drums?.instruments?.[instId];
  if (!inst) return null;
  return { sound: inst.sound || 'bd', bank: inst.bank || '' };
}

function openDrumPicker(keyEl) {
  closeDrumPicker();
  if (!phSel || !phDrum || !keyEl) return;
  const instId = keyEl.dataset.drumInst;
  if (!instId) return;
  const cur = phDrumCurrentVariant(instId);
  if (!cur) {
    phSetStatus('drum sound switching needs a RIG drum kit — use FORM → + DRUMS', true);
    return;
  }
  const menu = document.createElement('div');
  menu.className = 'drum-variants';
  const title = document.createElement('div');
  title.className = 'dv-title';
  title.textContent = `${phDrum.labels[instId] || instId} · sound`;
  menu.appendChild(title);
  for (const v of drumVariantsFor(instId)) {
    const b = document.createElement('button');
    b.type = 'button';
    if (v.sound === cur.sound && (v.bank || '') === (cur.bank || '')) b.classList.add('on');
    const name = document.createElement('span');
    name.textContent = v.label;
    const meta = document.createElement('span');
    meta.className = 'dv-meta';
    meta.textContent = [v.sound, v.bank].filter(Boolean).join(' · ');
    b.append(name, meta);
    b.addEventListener('click', () => phPickDrumVariant(instId, v));
    menu.appendChild(b);
  }
  document.body.appendChild(menu);
  phDrumPicker = menu;
  const r = keyEl.getBoundingClientRect();
  const w = menu.offsetWidth || 200;
  const h = menu.offsetHeight || 140;
  const left = Math.max(6, Math.min(window.innerWidth - w - 6, r.left));
  const top = r.bottom + 4 + h > window.innerHeight - 6 ? Math.max(6, r.top - h - 4) : r.bottom + 4;
  menu.style.left = `${Math.round(left)}px`;
  menu.style.top = `${Math.round(top)}px`;
  document.addEventListener('pointerdown', phDrumPickerOutside, true);
  window.addEventListener('resize', closeDrumPicker);
}

async function phPickDrumVariant(instId, variant) {
  closeDrumPicker();
  const mirror = getMirror();
  const ed = mirror?.editor;
  if (!ed || !phSel || !phDrum) return;
  // Flush unsaved drum edits first so the model recompile keeps them.
  if (phDirtyBars().length) {
    const res = phWriteDrumsToEditor();
    if (!res.ok) {
      phSetStatus(res.reason === 'moved' ? 'drum pattern moved in code — reopen the editor' : 'nothing to apply', true);
      return;
    }
  }
  const src = ed.state.doc.toString();
  const model = phDrumKitModel(src);
  const inst = model?.drums?.instruments?.[instId];
  if (!inst) {
    phSetStatus('drum sound switching needs a RIG drum kit — use FORM → + DRUMS', true);
    return;
  }
  if (inst.sound === variant.sound && (inst.bank || '') === (variant.bank || '')) {
    phSetStatus(`${instId}: already ${variant.label}`);
    return;
  }
  setDrumInstrumentSound(model, instId, variant.sound);
  setDrumInstrumentBank(model, instId, variant.bank || '');
  const next = model.hybrid ? writeHybrid(src, model) : compileRig(model, { source: src });
  if (next === src) return;
  const name = phSel.name;
  ed.dispatch({ changes: { from: 0, to: src.length, insert: next } });
  phList = phScanDoc(next);
  phSel = phList.find((p) => p.name === name) || phList.find((p) => p.kind === 'drums') || null;
  phDrum = null;
  phEnsureWorking();
  phResetHistory();
  phRenderGrid();
  phSetStatus(`${instId}: ${variant.label} — applied`);
  refreshRig();
  try {
    await mirror.evaluate();
    onStatus(`${instId}: ${variant.label}`);
  } catch (e) {
    phSetStatus(e?.message || 'eval failed', true);
    onStatus(e?.message || 'eval failed', true);
  }
}

// ── generate random: infer a style from the track BPM ───────────────
function phBpmFromSource(src) {
  const lines = String(src || '').split('\n').filter((l) => !/^\s*\/\//.test(l));
  for (const line of lines) {
    const m = /(?:const|let|var)\s+BPM\s*=\s*(\d+(?:\.\d+)?)/.exec(line);
    if (m) return Number(m[1]);
  }
  const numExpr = (expr) => {
    const s = String(expr || '').trim();
    if (!/^[\d\s+\-*/().]+$/.test(s)) return 0;
    try { return Number(Function(`"use strict"; return (${s});`)()); } catch { return 0; }
  };
  for (const line of lines) {
    const cps = /\bsetcps\(\s*([^)]+)\)/.exec(line);
    if (cps) {
      const v = numExpr(cps[1]);
      if (v > 0) return v * 240;
    }
    const cpm = /\bsetcpm\(\s*([^)]+)\)/.exec(line);
    if (cpm) {
      const v = numExpr(cpm[1]);
      if (v > 0) return v * 4;
    }
  }
  return 0;
}

function phDrumGenerateRandom() {
  if (!phSel || !phIsDrums() || !phDrum) return;
  const src = getMirror()?.editor?.state?.doc?.toString?.() ?? '';
  let bpm = 0;
  try { bpm = Number(getBpm()) || 0; } catch {}
  if (!(bpm > 0)) bpm = phBpmFromSource(src);
  const fallback = !(bpm > 0);
  if (fallback) bpm = 120;
  const steps = Math.max(4, Math.min(64, phBarSteps[0] || 16));
  const bars = Math.max(1, Math.min(8, phBarCount()));
  const seed = Math.floor(Math.random() * 90000) + 1;
  const out = generateDrumsForBpm(bpm, { kitIds: phDrum.ids, steps, bars, seed });
  phPushUndo();
  phDrum.rows = {};
  for (const id of phDrum.ids) {
    phDrum.rows[id] = (out.bars[id] || []).map((bar) => bar.slice());
  }
  phBarSteps = Array.from({ length: bars }, () => steps);
  phActiveBar = 0;
  phSaveDraft();
  phRenderGrid();
  const bpmTxt = Math.round(bpm * 10) / 10;
  phSetStatus(`random ${out.style.label} · ${bpmTxt} BPM${fallback ? ' (no BPM in code — used 120)' : ''} · ${out.active.length} lanes · seed ${seed} — Apply to code`);
}

async function phApply() {
  if (!getMirror()?.editor || !phSel || !phCanApply()) return;
  if (phIsDrums()) return phApplyDrums();
  const src = getMirror().editor.state.doc.toString();
  const info = phScanPhrases(src, getMini()).find((p) => p.name === phSel.name);
  if (!info || !info.strings.length) {
    phSetStatus('phrase moved in code — reopen the editor', true);
    return;
  }
  const changes = [];
  const n = Math.min(info.bars.length, phWorkingBars.length);
  for (let i = 0; i < n; i++) {
    // Canonical: layers sorted, so promoting a layer does not rewrite the bar.
    const layers = phLayersOf(i).map((t) => phSerializeTokens(t)).sort();
    const inner = layers.length <= 1 ? (layers[0] || '') : `[${layers.join(', ')}]`;
    // Multi-layer bars already carry their own `[ ... ]` wrapper; composing
    // onto an original wrapped bar (e.g. '[g3,bb3,d4]') would double-wrap it
    // into '[[...]]'. For a single layer, preserve the original outer wrapper.
    const text = layers.length <= 1 ? phComposeBar(info.bars[i], inner) : inner;
    if (text === info.bars[i]) continue;
    const s = info.strings[i];
    if (!s) continue;
    const q = s.quote || "'";
    changes.push({
      from: s.start + 1,
      to: s.end - 1,
      insert: text.replace(/\\/g, '\\\\').split(q).join('\\' + q),
    });
  }
  if (!changes.length) {
    phSetStatus('no changes');
    return;
  }
  const name = phSel.name;
  for (const ch of changes.sort((a, b) => b.from - a.from)) {
    getMirror().editor.dispatch({ changes: ch });
  }
  for (const k of [...phEdits.keys()]) if (k.startsWith(name + '#')) phEdits.delete(k);
  phList = phScanDoc(getMirror().editor.state.doc.toString());
  phSel = phList.find((p) => p.name === name) || phSel;
  phRemoveDraft(name);
  phGrid = 'auto';
  phWinStart = 0;
  phActiveBar = 0;
  const stepsSel = $('phSteps');
  if (stepsSel) stepsSel.value = 'auto';
  phEnsureWorking();
  phResetHistory();
  phRenderGrid();
  phSetStatus('applied — code updated');
  onStatus('phrase applied');
  try {
    await getMirror().evaluate();
  } catch (e) {
    phSetStatus(e?.message || 'eval failed', true);
    onStatus(e?.message || 'eval failed', true);
  }
}

function ensurePhrasePop() {
  let el = $('phrasePop');
  if (el) return el;
  el = document.createElement('div');
  el.id = 'phrasePop';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'phrase editor');
  el.innerHTML = `
    <div class="ph-head">
      <span class="ph-modes" id="phModes" role="group" aria-label="phrase kind">
        <button type="button" data-ph-mode="notes">notes</button>
        <button type="button" data-ph-mode="drums">drums</button>
      </span>
      <label>phrase <select id="phName"></select></label>
      <input id="phFilter" class="ph-filter" type="search" placeholder="filter" aria-label="filter phrases" />
      <label>steps <select id="phSteps"><option value="auto" selected>auto</option><option value="4">4</option><option value="8">8</option><option value="12">12</option><option value="16">16</option></select></label>
      <label id="phDrumBarsLabel" title="drum pattern length in bars">bars <input id="phDrumBars" type="number" min="1" max="8" step="1" value="1" /></label>
      <button type="button" id="phDrumGen" title="generate a random groove from the track BPM">random</button>
      <label id="phLenLabel">len <select id="phLen"><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="6">6</option><option value="8">8</option></select></label>
      <label class="ph-prev" id="phPreviewLabel"><input type="checkbox" id="phPreview" /> preview</label>
      <label class="ph-prev ph-chord-label" id="phChordLabel"><input type="checkbox" id="phChord" /> chord</label>
      <span class="ph-voice" id="phVoice" hidden></span>
      <span class="ph-pages" id="phPages" hidden>
        <button type="button" id="phBarsPrev" title="previous bars">‹</button>
        <span id="phBarsLabel"></span>
        <button type="button" id="phBarsNext" title="next bars">›</button>
      </span>
      <span class="ph-hint" id="phHint"></span>
      ${closeButtonHTML({ id: 'phClose', label: 'close phrase editor' })}
    </div>
    <div class="ph-gen" id="phGen">
      <label>gen <select id="phGenKind"></select></label>
      <label>steps <input id="phGenSteps" type="number" min="1" max="64" value="16" /></label>
      <label>hits <input id="phGenHits" type="number" min="0" max="32" value="5" /></label>
      <label>seed <input id="phGenSeed" type="number" min="0" max="999" value="7" /></label>
      <label class="ph-prev"><input type="checkbox" id="phGenAll" /> all bars</label>
      <button type="button" id="phGenMake" title="generate into this bar">generate</button>
      <button type="button" id="phGenAB" title="switch between two generated variants">A/B</button>
      <span class="ph-hint" id="phGenInfo"></span>
    </div>
    <div class="ph-body" id="phBody"></div>
    <div class="ph-foot">
      <span class="ph-oct">
        <button type="button" id="phOctDown" title="octave down">−</button>
        <span id="phRange"></span>
        <button type="button" id="phOctUp" title="octave up">+</button>
      </span>
      <span class="ph-bartools">
        <span id="phBarSelLabel">bar 1</span>
        <span id="phDirtyCount"></span>
        <button type="button" id="phBarClear" title="clear this bar">clear</button>
        <button type="button" id="phBarCopy" title="copy this bar">copy</button>
        <button type="button" id="phBarPaste" title="paste into this bar">paste</button>
        <button type="button" id="phBarDup" title="duplicate to the next bar">dup</button>
        <button type="button" id="phUndo" title="undo">undo</button>
        <button type="button" id="phRedo" title="redo">redo</button>
      </span>
      <span class="ph-layers" id="phLayers"></span>
      <span class="ph-status" id="phStatus"></span>
      <button type="button" class="save" id="phApply" title="apply to code">Apply</button>
    </div>
    <span class="ph-resize nw" data-resize="nw" title="resize"></span>
    <span class="ph-resize se" data-resize="se" title="resize"></span>`;
  document.body.appendChild(el);
  const previewBox = $('phPreview');
  if (previewBox) {
    previewBox.checked = phPreviewOn;
    previewBox.addEventListener('change', () => {
      phPreviewOn = previewBox.checked;
      try { localStorage.setItem('strudex:phrasePreview', phPreviewOn ? '1' : '0'); } catch {}
    });
  }
  const chordBox = $('phChord');
  if (chordBox) {
    chordBox.checked = phChordMode && phChordAllowed();
    chordBox.addEventListener('change', () => {
      if (!phChordAllowed()) { chordBox.checked = false; phChordMode = false; }
      else phChordMode = chordBox.checked;
      phSyncChordBox();
      phSetStatus(phChordMode ? 'chord mode — click cells to add/remove chord notes' : 'chord mode off');
    });
  }
  const lenSel = $('phLen');
  if (lenSel) {
    const has = [...lenSel.options].some((o) => Number(o.value) === phNoteLen);
    if (!has) phNoteLen = 1;
    lenSel.value = String(phNoteLen);
    lenSel.addEventListener('change', () => {
      phNoteLen = Math.max(1, Math.min(8, Number(lenSel.value) || 1));
      try { localStorage.setItem('strudex:phraseLen', String(phNoteLen)); } catch {}
    });
  }
  $('phBody').addEventListener('click', (e) => {
    const head = e.target.closest?.('.ph-barhead');
    if (head) {
      const b = Number(head.dataset.bar);
      if (Number.isFinite(b)) {
        phActiveBar = b;
        phUpdateBarTools();
      }
      return;
    }
    if (e.target.closest?.('.ph-vol')) return; // mini-mixer knob, not sample picker
    const drumKey = e.target.closest?.('.drum-key');
    if (drumKey && drumKey.dataset.drumInst) {
      openDrumPicker(drumKey);
      return;
    }
    const btn = e.target.closest?.('.ph-cell');
    if (!btn) return;
    if (e.detail !== 0) return; // mouse clicks are handled by pointerdown drag
    if (btn.classList.contains('drum-cell')) {
      phDrumActivate(btn, e);
      return;
    }
    const bar = Number(btn.dataset.bar);
    const step = Number(btn.dataset.step);
    const midi = Number(btn.dataset.midi);
    if (Number.isFinite(bar) && Number.isFinite(step) && Number.isFinite(midi)) {
      if (phChordMode) phChordToggle(bar, step, midi);
      else phToggleStep(bar, step, midi);
    }
  });
  $('phBody').addEventListener('pointerdown', phPointerDown);
  $('phBarClear').addEventListener('click', phBarClear);
  $('phBarCopy').addEventListener('click', phBarCopy);
  $('phBarPaste').addEventListener('click', phBarPaste);
  $('phBarDup').addEventListener('click', phBarDup);
  $('phUndo').addEventListener('click', phUndo);
  $('phRedo').addEventListener('click', phRedo);
  const genSel = $('phGenKind');
  if (genSel) {
    for (const kind of GEN_KINDS) {
      const opt = document.createElement('option');
      opt.value = kind;
      opt.textContent = GEN_LABELS[kind];
      genSel.append(opt);
    }
  }
  $('phGenMake').addEventListener('click', phGenMake);
  $('phGenAB').addEventListener('click', phGenAB);
  document.addEventListener('keydown', (e) => {
    if (!el.classList.contains('open')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeDrumPicker();
      closePhraseEditor();
      return;
    }
    if (!(e.metaKey || e.ctrlKey)) return;
    if (e.target.closest?.('input, select, textarea')) return;
    const key = e.key.toLowerCase();
    if (key === 'z') {
      e.preventDefault();
      if (e.shiftKey) phRedo();
      else phUndo();
    } else if (key === 'y') {
      e.preventDefault();
      phRedo();
    }
  });
  $('phBarsPrev').addEventListener('click', () => {
    phWinStart = Math.max(0, phWinStart - phWinSize());
    phRenderGrid();
    phCenterScroll();
  });
  $('phBarsNext').addEventListener('click', () => {
    phWinStart = Math.min(phWinStartMax(), phWinStart + phWinSize());
    phRenderGrid();
    phCenterScroll();
  });
  $('phName').addEventListener('change', () => {
    phLoad($('phName').value);
  });
  $('phFilter').addEventListener('input', () => phRebuildSelect());
  $('phModes').addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-ph-mode]');
    if (b && !b.disabled) phSetMode(b.dataset.phMode);
  });
  $('phSteps').addEventListener('change', () => {
    if (!phSel) return;
    const value = $('phSteps').value;
    if (phIsDrums()) {
      if (!phDrum) return;
      if (value === 'auto') {
        phGrid = 'auto';
        phEnsureDrumWorking();
        phSetStatus('auto grid restored');
      } else {
        const n = Math.max(1, Math.min(64, Number(value) || 16));
        phDrum.rows = Object.fromEntries(Object.entries(phDrum.rows).map(([id, bars]) => [
          id, bars.map((b) => phResample(b, n)),
        ]));
        phBarSteps = phBarSteps.map(() => n);
        phSetStatus(`re-grid ${n} — Apply to code`);
      }
      phResetHistory();
      phSaveDraft();
      phRenderGrid();
      return;
    }
    if (value === 'auto') {
      phGrid = 'auto';
      phEnsureWorking();
      phSetStatus('auto grid restored');
    } else {
      const n = Number(value) || 16;
      phGrid = n;
      const saved = phEdits.get(`${phSel.name}#${n}`);
      if (saved && saved.length === phSel.bars.length && saved.every((b) => b.length === n)) {
        phWorkingBars = saved.map((b) => b.slice());
      } else {
        phWorkingBars = phWorkingBars.map((b) => phResample(b, n));
      }
      // Extra layers must follow the grid too, whichever branch restored the base.
      phExtraView = phExtraView.map((layers) => layers.map((b) => phResample(b, n)));
      phBarSteps = phWorkingBars.map((b) => b.length || n);
      phKey = `${phSel.name}#${n}`;
      phEdits.set(phKey, phWorkingBars.map((b) => b.slice()));
      phSetStatus(`re-grid ${n} — Apply to code`);
    }
    phResetHistory();
    phSaveDraft();
    phRenderGrid();
    phCenterScroll();
  });
  $('phDrumBars')?.addEventListener('change', () => {
    if (!phSel || !phIsDrums() || !phDrum) return;
    const raw = Math.round(Number($('phDrumBars').value));
    const n = Math.max(1, Math.min(8, Number.isFinite(raw) ? raw : phBarCount()));
    if (n === phBarCount()) { $('phDrumBars').value = String(n); return; }
    phPushUndo();
    const oldSteps = phBarSteps.slice();
    const fillSteps = oldSteps[oldSteps.length - 1] || 16;
    for (const id of phDrum.ids) {
      const bars = phDrum.rows[id];
      while (bars.length < n) bars.push(new Array(fillSteps).fill('~'));
      while (bars.length > n) bars.pop();
    }
    phBarSteps = Array.from({ length: n }, (_, i) => oldSteps[i] || fillSteps);
    phActiveBar = Math.max(0, Math.min(phActiveBar, n - 1));
    phSaveDraft();
    phRenderGrid();
    phSetStatus(`drum pattern now ${n} bar${n === 1 ? '' : 's'} — Apply to code`);
  });
  $('phApply').addEventListener('click', phApply);
  $('phClose').addEventListener('click', closePhraseEditor);
  $('phOctDown').addEventListener('click', () => phViewShift(-1));
  $('phOctUp').addEventListener('click', () => phViewShift(1));
  $('phDrumGen')?.addEventListener('click', phDrumGenerateRandom);
  el.querySelector('.ph-head')?.addEventListener('pointerdown', (e) => {
    if (e.target.closest?.('button, input, select, label, a')) return;
    phWinDragStart(e, 'move');
  });
  el.querySelectorAll('.ph-resize').forEach((g) => {
    g.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      phWinDragStart(e, g.dataset.resize || 'se');
    });
  });
  window.addEventListener('resize', phPlace);
  return el;
}

function normalizePhVoice(voice) {
  if (!voice || typeof voice !== 'object') return null;
  const polyphony = voice.polyphony === 'mono' ? 'mono' : 'poly';
  return {
    name: String(voice.name || 'voice'),
    polyphony,
    voices: polyphony === 'mono'
      ? 1
      : Math.max(1, Math.min(16, Math.round(Number(voice.voices) || 1))),
  };
}

function openPhraseEditor(btn, pickName = '', voice = null) {
  if (!claimEditor('phrase')) return;
  const el = ensurePhrasePop();
  phAnchor = btn || null;
  phVoice = normalizePhVoice(voice);
  const src = getMirror()?.editor?.state?.doc?.toString?.() ?? '';
  phList = src ? phScanDoc(src) : [];
  el.classList.add('open');
  btn?.classList.add('on');
  phSetStatus('');
  if (!phList.length) {
    $('phName').innerHTML = '';
    $('phHint').textContent = '';
    phSel = null;
    phDrum = null;
    phWorkingBars = [];
    phRenderGrid();
    phSetStatus('nothing to edit in this track', true);
  } else {
    const pick = pickName ? phList.find((p) => p.name === pickName) : null;
    if (pick) {
      phMode = phModeOf(pick);
      try { localStorage.setItem('strudex:phraseMode', phMode); } catch {}
    }
    phRebuildSelect();
    if (pickName && phList.some((p) => p.name === pickName)) {
      const sel = $('phName');
      if (sel) sel.value = pickName;
      phLoad(pickName);
    }
  }
  phSyncModes();
  phRenderVoiceBadge();
  phPlace();
  if (!phPlayRaf) phPlayRaf = requestAnimationFrame(phTick);
  $('phName')?.focus();
}

function closePhraseEditor() {
  const el = $('phrasePop');
  if (!el) return true;
  const dirty = phDirtyBars().length;
  if (dirty) {
    const saved = phSaveDraft();
    const msg = saved
      ? `Close with ${dirty} changed bar${dirty === 1 ? '' : 's'}? They are kept as a draft.`
      : `Draft could not be saved. Close and lose ${dirty} changed bar${dirty === 1 ? '' : 's'}?`;
    if (!window.confirm(msg)) return false;
  }
  phCancelDrag();
  closeDrumPicker();
  if (phPlayRaf) cancelAnimationFrame(phPlayRaf);
  phPlayRaf = 0;
  phPlayKey = '';
  el.classList.remove('open');
  phAnchor?.classList.remove('on');
  return true;
}

// Playhead over the step grid: the scheduler's cycle position mapped to the
// playing bar of the phrase (phrase alternates one bar per cycle) and step.
function phTick() {
  if (!$('phrasePop')?.classList.contains('open')) { phPlayRaf = 0; return; }
  phPlayRaf = requestAnimationFrame(phTick);
  const total = phBarCount();
  if (!total || !getPlaying()) {
    if (phPlayKey) {
      phPlayKey = '';
      for (const cell of document.querySelectorAll('#phBody .ph-play')) cell.classList.remove('ph-play');
    }
    return;
  }
  const now = Number(getMirror()?.repl?.scheduler?.now?.() ?? 0);
  const bar = ((Math.floor(now) % total) + total) % total;
  const steps = phBarSteps[bar] || 1;
  const step = Math.min(steps - 1, Math.floor((now - Math.floor(now)) * steps));
  const key = `${bar}:${step}`;
  if (key === phPlayKey) return;
  phPlayKey = key;
  for (const cell of document.querySelectorAll('#phBody .ph-play')) cell.classList.remove('ph-play');
  for (const cell of document.querySelectorAll(`#phBody [data-bar="${bar}"][data-step="${step}"]`)) {
    cell.classList.add('ph-play');
  }
}

function bindPhraseEditor() {
  const btn = $('phraseBtn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    if ($('phrasePop')?.classList.contains('open')) {
      closePhraseEditor();
      return;
    }
    openPhraseEditor(btn);
  });
}


export function initPhraseEditor(deps = {}) {
  if (typeof deps.getMirror === 'function') getMirror = deps.getMirror;
  if (typeof deps.status === 'function') onStatus = deps.status;
  if (typeof deps.getTrack === 'function') getTrack = deps.getTrack;
  if (typeof deps.mini === 'function') getMini = deps.mini;
  if (typeof deps.isPlaying === 'function') getPlaying = deps.isPlaying;
  if (typeof deps.getBpm === 'function') getBpm = deps.getBpm;
  if (typeof deps.refreshRig === 'function') refreshRig = deps.refreshRig;
  if (typeof deps.getVol === 'function') phGetVol = deps.getVol;
  registerEditor('phrase', {
    isOpen: () => !!$('phrasePop')?.classList.contains('open'),
    close: () => closePhraseEditor(),
  });
  bindPhraseEditor();
}

export function openPhraseByName(name, opts = {}) {
  const voice = opts.voice || null;
  if (!$('phrasePop')?.classList.contains('open')) {
    openPhraseEditor($('phraseBtn'), String(name || ''), voice);
  } else {
    phVoice = normalizePhVoice(voice);
    if (name) {
      const src = getMirror()?.editor?.state?.doc?.toString?.() ?? '';
      if (src && !phList.some((p) => p.name === name)) {
        phList = phScanDoc(src);
        phRebuildSelect();
      }
      const sel = $('phName');
      if (sel) sel.value = name;
      phLoad(name);
    }
    phRenderVoiceBadge();
    phUpdateBarTools();
  }
}

// Reused by the section popup to resolve "which phrase is playing here".
export { phScanPhrases as scanPhrases };
