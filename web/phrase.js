// Phrase editor facade: panel.js / rig-ui.js use initPhraseEditor,
// openPhraseByName and scanPhrases. Internals live in web/phrase/*.
// The facade is the only place that binds the editor to the generator brain.
import { S, phBarCount, phScanDoc } from './phrase/state.js';
import './phrase/bind.js';
import { initGenPanel, genPanelHTML, GEN_KINDS, GEN_LABELS } from '/web/gen/gen-panel.js';
import { phBpmFromSource } from '/web/gen/drum-gen.js';
import { $ } from '/web/dom.js';
import { registerEditor } from '/web/editor-dock.js';
import { scanPhrases as phScanPhrases } from '/web/phrase-parse.js';

// The two methods the editor gives the generator brain.
function getContext() {
  const mode = S.fn.curMode().id;
  const src = S.getMirror()?.editor?.state?.doc?.toString?.() ?? '';
  let bpm = 0;
  try { bpm = Number(S.getBpm()) || 0; } catch {}
  if (!(bpm > 0)) bpm = phBpmFromSource(src);
  const bars = phBarCount();
  return {
    mode,
    bar: S.fn.phActiveIndex(),
    bars,
    steps: S.phBarSteps.slice(),
    kitIds: S.phDrum?.ids?.slice() || [],
    bpm,
    locked: Array.from({ length: bars }, (_, i) => S.fn.phLockedBar(i)),
    src,
  };
}

function insertBars(items, status, err = false) {
  if (items.length) {
    const mode = S.fn.curMode().id;
    S.fn.phPushUndo();
    if (mode === 'drums') {
      if (S.phDrum) {
        for (const it of items) {
          for (const id of S.phDrum.ids) S.phDrum.rows[id][it.bar] = (it.lanes[id] || []).slice();
        }
        const first = S.phDrum.ids[0];
        const steps = items[0]?.lanes?.[first]?.length;
        if (steps) S.phBarSteps = items.map(() => steps);
        S.phActiveBar = 0;
      }
    } else {
      for (const it of items) S.phWorkingBars[it.bar] = it.tokens.slice();
    }
  }
  S.fn.phSaveWorking();
  S.fn.phSaveDraft();
  S.fn.phRenderGrid();
  S.fn.phSetStatus(status || '', !!err);
}

export function initPhraseEditor(deps = {}) {
  if (typeof deps.getMirror === 'function') S.getMirror = deps.getMirror;
  if (typeof deps.status === 'function') S.onStatus = deps.status;
  if (typeof deps.getTrack === 'function') S.getTrack = deps.getTrack;
  if (typeof deps.mini === 'function') S.getMini = deps.mini;
  if (typeof deps.isPlaying === 'function') S.getPlaying = deps.isPlaying;
  if (typeof deps.getBpm === 'function') S.getBpm = deps.getBpm;
  if (typeof deps.refreshRig === 'function') S.refreshRig = deps.refreshRig;
  if (typeof deps.getVol === 'function') S.phGetVol = deps.getVol;
  const gen = initGenPanel({ getContext, insertBars });
  S.fn.phGenMake = gen.make;
  S.fn.phGenAB = gen.ab;
  S.fn.phGenReset = gen.reset;
  S.fn.phDrumGenerateRandom = gen.random;
  S.genPanelHTML = genPanelHTML;
  S.genKinds = GEN_KINDS;
  S.genLabels = GEN_LABELS;
  registerEditor('phrase', {
    isOpen: () => !!$('phrasePop')?.classList.contains('open'),
    close: () => S.fn.closePhraseEditor(),
  });
  S.fn.bindPhraseEditor();
}

export function openPhraseByName(name, opts = {}) {
  const voice = opts.voice || null;
  if (!$('phrasePop')?.classList.contains('open')) {
    S.fn.openPhraseEditor($('phraseBtn'), String(name || ''), voice);
  } else {
    S.phVoice = S.fn.normalizePhVoice(voice);
    if (name) {
      const src = S.getMirror()?.editor?.state?.doc?.toString?.() ?? '';
      if (src && !S.phList.some((p) => p.name === name)) {
        S.phList = phScanDoc(src);
        S.fn.phRebuildSelect();
      }
      const sel = $('phName');
      if (sel) sel.value = name;
      S.fn.phLoad(name);
    }
    S.fn.phRenderVoiceBadge();
    S.fn.phUpdateBarTools();
  }
}

// Reused by the section popup to resolve "which phrase is playing here".
export { phScanPhrases as scanPhrases };
