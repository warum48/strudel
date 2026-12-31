// Phrase editor facade: panel.js / rig-ui.js use initPhraseEditor,
// openPhraseByName and scanPhrases. Internals live in web/phrase/*.
import { S, phScanDoc } from './phrase/state.js';
import './phrase/bind.js';
import { $ } from '/web/dom.js';
import { registerEditor } from '/web/editor-dock.js';
import { scanPhrases as phScanPhrases } from '/web/phrase-parse.js';

export function initPhraseEditor(deps = {}) {
  if (typeof deps.getMirror === 'function') S.getMirror = deps.getMirror;
  if (typeof deps.status === 'function') S.onStatus = deps.status;
  if (typeof deps.getTrack === 'function') S.getTrack = deps.getTrack;
  if (typeof deps.mini === 'function') S.getMini = deps.mini;
  if (typeof deps.isPlaying === 'function') S.getPlaying = deps.isPlaying;
  if (typeof deps.getBpm === 'function') S.getBpm = deps.getBpm;
  if (typeof deps.refreshRig === 'function') S.refreshRig = deps.refreshRig;
  if (typeof deps.getVol === 'function') S.phGetVol = deps.getVol;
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
