import { S, phBarCount, phEdits, phIsDrums, phScanDoc, phWinSize, phWinStartMax } from './state.js'
import { $ } from '/web/dom.js'
import { claimEditor } from '/web/editor-dock.js'
import { GEN_KINDS, GEN_LABELS } from '/web/phrase-gen.js'
import { resample as phResample } from '/web/phrase-parse.js'
import { closeButtonHTML } from '/web/ui-kit.js'


export function ensurePhrasePop() {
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
    previewBox.checked = S.phPreviewOn;
    previewBox.addEventListener('change', () => {
      S.phPreviewOn = previewBox.checked;
      try { localStorage.setItem('strudex:phrasePreview', S.phPreviewOn ? '1' : '0'); } catch {}
    });
  }
  const chordBox = $('phChord');
  if (chordBox) {
    chordBox.checked = S.phChordMode && S.fn.phChordAllowed();
    chordBox.addEventListener('change', () => {
      if (!S.fn.phChordAllowed()) { chordBox.checked = false; S.phChordMode = false; }
      else S.phChordMode = chordBox.checked;
      S.fn.phSyncChordBox();
      S.fn.phSetStatus(S.phChordMode ? 'chord mode — click cells to add/remove chord notes' : 'chord mode off');
    });
  }
  const lenSel = $('phLen');
  if (lenSel) {
    const has = [...lenSel.options].some((o) => Number(o.value) === S.phNoteLen);
    if (!has) S.phNoteLen = 1;
    lenSel.value = String(S.phNoteLen);
    lenSel.addEventListener('change', () => {
      S.phNoteLen = Math.max(1, Math.min(8, Number(lenSel.value) || 1));
      try { localStorage.setItem('strudex:phraseLen', String(S.phNoteLen)); } catch {}
    });
  }
  $('phBody').addEventListener('click', (e) => {
    const head = e.target.closest?.('.ph-barhead');
    if (head) {
      const b = Number(head.dataset.bar);
      if (Number.isFinite(b)) {
        S.phActiveBar = b;
        S.fn.phUpdateBarTools();
      }
      return;
    }
    if (e.target.closest?.('.ph-vol')) return; // mini-mixer knob, not sample picker
    const drumKey = e.target.closest?.('.drum-key');
    if (drumKey && drumKey.dataset.drumInst) {
      S.fn.openDrumPicker(drumKey);
      return;
    }
    const btn = e.target.closest?.('.ph-cell');
    if (!btn) return;
    if (e.detail !== 0) return; // mouse clicks are handled by pointerdown drag
    if (btn.classList.contains('drum-cell')) {
      S.fn.phDrumActivate(btn, e);
      return;
    }
    const bar = Number(btn.dataset.bar);
    const step = Number(btn.dataset.step);
    const midi = Number(btn.dataset.midi);
    if (Number.isFinite(bar) && Number.isFinite(step) && Number.isFinite(midi)) {
      if (S.phChordMode) S.fn.phChordToggle(bar, step, midi);
      else S.fn.phToggleStep(bar, step, midi);
    }
  });
  $('phBody').addEventListener('pointerdown', S.fn.phPointerDown);
  $('phBarClear').addEventListener('click', S.fn.phBarClear);
  $('phBarCopy').addEventListener('click', S.fn.phBarCopy);
  $('phBarPaste').addEventListener('click', S.fn.phBarPaste);
  $('phBarDup').addEventListener('click', S.fn.phBarDup);
  $('phUndo').addEventListener('click', S.fn.phUndo);
  $('phRedo').addEventListener('click', S.fn.phRedo);
  const genSel = $('phGenKind');
  if (genSel) {
    for (const kind of GEN_KINDS) {
      const opt = document.createElement('option');
      opt.value = kind;
      opt.textContent = GEN_LABELS[kind];
      genSel.append(opt);
    }
  }
  $('phGenMake').addEventListener('click', S.fn.phGenMake);
  $('phGenAB').addEventListener('click', S.fn.phGenAB);
  document.addEventListener('keydown', (e) => {
    if (!el.classList.contains('open')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      S.fn.closeDrumPicker();
      closePhraseEditor();
      return;
    }
    if (!(e.metaKey || e.ctrlKey)) return;
    if (e.target.closest?.('input, select, textarea')) return;
    const key = e.key.toLowerCase();
    if (key === 'z') {
      e.preventDefault();
      if (e.shiftKey) S.fn.phRedo();
      else S.fn.phUndo();
    } else if (key === 'y') {
      e.preventDefault();
      S.fn.phRedo();
    }
  });
  $('phBarsPrev').addEventListener('click', () => {
    S.phWinStart = Math.max(0, S.phWinStart - phWinSize());
    S.fn.phRenderGrid();
    S.fn.phCenterScroll();
  });
  $('phBarsNext').addEventListener('click', () => {
    S.phWinStart = Math.min(phWinStartMax(), S.phWinStart + phWinSize());
    S.fn.phRenderGrid();
    S.fn.phCenterScroll();
  });
  $('phName').addEventListener('change', () => {
    S.fn.phLoad($('phName').value);
  });
  $('phFilter').addEventListener('input', () => S.fn.phRebuildSelect());
  $('phModes').addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-ph-mode]');
    if (b && !b.disabled) S.fn.phSetMode(b.dataset.phMode);
  });
  $('phSteps').addEventListener('change', () => {
    if (!S.phSel) return;
    const value = $('phSteps').value;
    if (phIsDrums()) {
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
      return;
    }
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
  });
  $('phDrumBars')?.addEventListener('change', () => {
    if (!S.phSel || !phIsDrums() || !S.phDrum) return;
    const raw = Math.round(Number($('phDrumBars').value));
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
  });
  $('phApply').addEventListener('click', S.fn.phApply);
  $('phClose').addEventListener('click', closePhraseEditor);
  $('phOctDown').addEventListener('click', () => S.fn.phViewShift(-1));
  $('phOctUp').addEventListener('click', () => S.fn.phViewShift(1));
  $('phDrumGen')?.addEventListener('click', S.fn.phDrumGenerateRandom);
  el.querySelector('.ph-head')?.addEventListener('pointerdown', (e) => {
    if (e.target.closest?.('button, input, select, label, a')) return;
    S.fn.phWinDragStart(e, 'move');
  });
  el.querySelectorAll('.ph-resize').forEach((g) => {
    g.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      S.fn.phWinDragStart(e, g.dataset.resize || 'se');
    });
  });
  window.addEventListener('resize', S.fn.phPlace);
  return el;
}

export function openPhraseEditor(btn, pickName = '', voice = null) {
  if (!claimEditor('phrase')) return;
  const el = ensurePhrasePop();
  S.phAnchor = btn || null;
  S.phVoice = S.fn.normalizePhVoice(voice);
  const src = S.getMirror()?.editor?.state?.doc?.toString?.() ?? '';
  S.phList = src ? phScanDoc(src) : [];
  el.classList.add('open');
  btn?.classList.add('on');
  S.fn.phSetStatus('');
  if (!S.phList.length) {
    $('phName').innerHTML = '';
    $('phHint').textContent = '';
    S.phSel = null;
    S.phDrum = null;
    S.phWorkingBars = [];
    S.fn.phRenderGrid();
    S.fn.phSetStatus('nothing to edit in this track', true);
  } else {
    const pick = pickName ? S.phList.find((p) => p.name === pickName) : null;
    if (pick) {
      S.phMode = S.fn.phModeOf(pick);
      try { localStorage.setItem('strudex:phraseMode', S.phMode); } catch {}
    }
    S.fn.phRebuildSelect();
    if (pickName && S.phList.some((p) => p.name === pickName)) {
      const sel = $('phName');
      if (sel) sel.value = pickName;
      S.fn.phLoad(pickName);
    }
  }
  S.fn.phSyncModes();
  S.fn.phRenderVoiceBadge();
  S.fn.phPlace();
  if (!S.phPlayRaf) S.phPlayRaf = requestAnimationFrame(S.fn.phTick);
  $('phName')?.focus();
}

export function closePhraseEditor() {
  const el = $('phrasePop');
  if (!el) return true;
  const dirty = S.fn.phDirtyBars().length;
  if (dirty) {
    const saved = S.fn.phSaveDraft();
    const msg = saved
      ? `Close with ${dirty} changed bar${dirty === 1 ? '' : 's'}? They are kept as a draft.`
      : `Draft could not be saved. Close and lose ${dirty} changed bar${dirty === 1 ? '' : 's'}?`;
    if (!window.confirm(msg)) return false;
  }
  S.fn.phCancelDrag();
  S.fn.closeDrumPicker();
  if (S.phPlayRaf) cancelAnimationFrame(S.phPlayRaf);
  S.phPlayRaf = 0;
  S.phPlayKey = '';
  el.classList.remove('open');
  S.phAnchor?.classList.remove('on');
  return true;
}

// Playhead over the step grid: the scheduler's cycle position mapped to the
// playing bar of the phrase (phrase alternates one bar per cycle) and step.

export function bindPhraseEditor() {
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
