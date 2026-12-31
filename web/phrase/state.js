// Shared mutable state for the phrase editor (single object, no scattered lets).
import { scanDrumPhrases } from '/web/drum-model.js';
import { scanPhrases as phScanPhrases } from '/web/phrase-parse.js';

export const S = {
  fn: {}, // cross-module function registry, populated by bind.js
  phGetVol: () => null,
  getMirror: () => null,
  getTrack: () => '',
  getBpm: () => 0,
  refreshRig: () => {},
  getMini: () => (typeof globalThis.m === 'function' ? globalThis.m : null),
  getPlaying: () => true,
  phPlayRaf: 0,
  phPlayKey: '',
  onStatus: () => {},
  phList: [],
  phSel: null,
  phMode: 'notes',
  phGrid: 'auto',
  phBarSteps: [],
  phWorkingBars: [],
  phExtraView: [],
  phWinStart: 0,
  phActiveBar: 0,
  phClipboard: null,
  phUndoStack: [],
  phRedoStack: [],
  phDrag: null,
  phPreviewOn: true,
  phNoteLen: 1,
  phLastPreview: 0,
  phPreviewAc: null,
  phKey: '',
  phAnchor: null,
  phVoice: null,
  phChordMode: false,
  phViewBase: 48,
  phGenPair: { bar: -1, side: 'A', A: null, B: null },
  phDrum: null,
  phDrumDrag: null,
  phDrumPicker: null,
  phGeo: null,
  phWinDrag: null,
}

try {
  if (localStorage.getItem('strudex:phraseMode') === 'drums') S.phMode = 'drums';
} catch {}

try {
  const savedLen = Number(localStorage.getItem('strudex:phraseLen'));
  if (savedLen >= 1 && savedLen <= 8) S.phNoteLen = savedLen;
} catch {}

try { S.phPreviewOn = localStorage.getItem('strudex:phrasePreview') !== '0'; } catch {}


export const PH_DRUM_GROUP = { id: 'drums', title: 'Drums' };

export const PH_GROUP_DEFS = [
  { id: 'drums', title: 'Drums' },
  { id: 'riff', title: 'Riff lead', re: /^ACID/ },
  { id: 'echo', title: 'Pulse echo', re: /^MEL/ },
  { id: 'bass', title: 'Bass', re: /^BASS/ },
  { id: 'stab', title: 'Stabs', re: /^STAB/ },
  { id: 'pad', title: 'Pad', re: /^PAD/ },
  { id: 'solo', title: 'Solo', re: /^SOLO/ },
];

export const PH_GROUP_OTHER = { id: 'other', title: 'Other' };

export const PH_BLACK = new Set([1, 3, 6, 8, 10]);

export const PH_STORE_KEY = 'strudex:phraseSel';

export const PH_DRAFT_KEY = 'strudex:phraseDrafts';

export const PH_GEO_KEY = 'strudex:phraseGeo';

export const PH_MIN_W = 320;

export const PH_MIN_H = 200;

export const PH_VIEW_SPAN = 36; // three octaves are always visible

export const PH_CELL_MIN = 6; // width-fit floor — past this the body scrolls

export const PH_KEY_MIN = 30; // key column floor; leftover width goes to the keys

export const PH_DRUM_CELL_MIN = 6; // drum cells shrink down to a sliver before scrolling

export const PH_DRUM_ROW_MIN = 12; // drum row height floor (16 lanes fit the window)

export const PH_DRUM_ROW_MAX = 28; // comfortable drum row height when there is room

export const PH_DRUM_ROW_DEFAULT = 24; // row height the default drum window height targets

export const PH_DRUM_CHROME_H = 176; // header + hint + footer + padding + gaps

export const PH_WIN_BARS = 4; // bars rendered at once; pages for longer phrases

export const phLastByKind = { notes: '', drums: '' };

export const phEdits = new Map();
// Generator A/B pair for the active bar: generate fills the current side, A/B
// flips between the two without losing either.


export const phGroupOf = (name, kind) => (kind === 'drums'
  ? PH_DRUM_GROUP
  : (PH_GROUP_DEFS.find((g) => g.re && g.re.test(name)) || PH_GROUP_OTHER));

export const phIsDrums = () => S.phSel?.kind === 'drums';

export const phScanDoc = (src) => [...phScanPhrases(src, S.getMini()), ...scanDrumPhrases(src)];

export const phGridKey = () => (S.phGrid === 'auto' ? 'auto' : String(S.phGrid));

export const phBarCount = () => {
  if (!S.phSel) return 0;
  if (phIsDrums()) {
    const first = S.phDrum?.ids?.[0];
    return S.phDrum?.rows?.[first]?.length || S.phSel.barCount || 0;
  }
  return S.phSel.bars.length;
};

export const phCloneDrumRows = (rows) => Object.fromEntries(Object.entries(rows || {}).map(([id, bars]) => [id, bars.map((b) => b.slice())]));

export const phWinSize = () => Math.min(PH_WIN_BARS, phBarCount());

export const phWinStartMax = () => Math.max(0, phBarCount() - phWinSize());

export const phWinIndices = () => {
  const total = phBarCount();
  if (!total) return [];
  const start = Math.min(Math.max(0, S.phWinStart), phWinStartMax());
  const size = Math.min(phWinSize(), total - start);
  return Array.from({ length: size }, (_, i) => start + i);
};

export const phVisibleSteps = () => phWinIndices().reduce((n, b) => n + (S.phBarSteps[b] || 1), 0);

export const phStepsText = () => {
  const set = [...new Set(S.phBarSteps)];
  if (!set.length) return 'no bars';
  if (set.length === 1) return `${set[0]} steps/bar`;
  if (S.phBarSteps.length <= 8) return `${S.phBarSteps.join('/')} steps`;
  return `mixed ${Math.min(...set)}–${Math.max(...set)} steps`;
};
