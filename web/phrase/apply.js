import { S, phBarCount, phEdits, phScanDoc } from './state.js'
import { $ } from '/web/dom.js'
import { drumTokensText, formatDrumPhrase, generateDrumsForBpm, scanDrumPhrases } from '/web/drum-model.js'
import { composeBar as phComposeBar, scanPhrases as phScanPhrases, serializeTokens as phSerializeTokens } from '/web/phrase-parse.js'


export function phWriteDrumsToEditor() {
  const editor = S.getMirror()?.editor;
  if (!editor || !S.phSel || !S.phDrum) return { ok: false, changed: false, reason: 'no editor' };
  const src = editor.state.doc.toString();
  const info = scanDrumPhrases(src).find((p) => p.name === S.phSel.name);
  if (!info || !Number.isFinite(info.start) || !Number.isFinite(info.end)) {
    return { ok: false, changed: false, reason: 'moved' };
  }
  const dirty = S.fn.phDirtyBars();
  if (!dirty.length) return { ok: true, changed: false, reason: '' };
  const bars = {};
  for (const id of S.phDrum.ids) {
    bars[id] = (S.phDrum.rows[id] || []).map((tokens) => drumTokensText(tokens).trim());
  }
  const nextConst = formatDrumPhrase(info.name, bars, S.phDrum.ids);
  const name = S.phSel.name;
  editor.dispatch({ changes: { from: info.start, to: info.end, insert: nextConst } });
  for (const k of [...phEdits.keys()]) if (k.startsWith(name + '#')) phEdits.delete(k);
  S.phList = phScanDoc(editor.state.doc.toString());
  S.phSel = S.phList.find((p) => p.name === name) || S.phSel;
  S.fn.phRemoveDraft(name);
  S.phGrid = 'auto';
  const stepsSel = $('phSteps');
  if (stepsSel) stepsSel.value = 'auto';
  return { ok: true, changed: true, reason: '' };
}

export async function phApplyDrums() {
  if (!S.getMirror()?.editor || !S.phSel || !S.phDrum) return;
  const res = phWriteDrumsToEditor();
  if (!res.ok) {
    S.fn.phSetStatus(res.reason === 'moved' ? 'drum pattern moved in code — reopen the editor' : 'nothing to apply', true);
    return;
  }
  if (!res.changed) {
    S.fn.phSetStatus('no changes');
    return;
  }
  S.phWinStart = 0;
  S.phActiveBar = 0;
  S.phDrum = null;
  S.fn.phEnsureWorking();
  S.fn.phResetHistory();
  S.fn.phRenderGrid();
  S.fn.phSetStatus('applied — code updated');
  S.onStatus('phrase applied');
  try {
    await S.getMirror().evaluate();
  } catch (e) {
    S.fn.phSetStatus(e?.message || 'eval failed', true);
    S.onStatus(e?.message || 'eval failed', true);
  }
}

// ── drum sound picker: click a drum name to pick a kit variant ──────

export function phBpmFromSource(src) {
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

export function phDrumGenerateRandom() {
  if (!S.phSel || !S.phDrum) return;
  const src = S.getMirror()?.editor?.state?.doc?.toString?.() ?? '';
  let bpm = 0;
  try { bpm = Number(S.getBpm()) || 0; } catch {}
  if (!(bpm > 0)) bpm = phBpmFromSource(src);
  const fallback = !(bpm > 0);
  if (fallback) bpm = 120;
  const steps = Math.max(4, Math.min(64, S.phBarSteps[0] || 16));
  const bars = Math.max(1, Math.min(8, phBarCount()));
  const seed = Math.floor(Math.random() * 90000) + 1;
  const out = generateDrumsForBpm(bpm, { kitIds: S.phDrum.ids, steps, bars, seed });
  S.fn.phPushUndo();
  S.phDrum.rows = {};
  for (const id of S.phDrum.ids) {
    S.phDrum.rows[id] = (out.bars[id] || []).map((bar) => bar.slice());
  }
  S.phBarSteps = Array.from({ length: bars }, () => steps);
  S.phActiveBar = 0;
  S.fn.phSaveDraft();
  S.fn.phRenderGrid();
  const bpmTxt = Math.round(bpm * 10) / 10;
  S.fn.phSetStatus(`random ${out.style.label} · ${bpmTxt} BPM${fallback ? ' (no BPM in code — used 120)' : ''} · ${out.active.length} lanes · seed ${seed} — Apply to code`);
}

export async function phApplyNotes() {
  if (!S.getMirror()?.editor || !S.phSel || !S.fn.phCanApply()) return;
  const src = S.getMirror().editor.state.doc.toString();
  const info = phScanPhrases(src, S.getMini()).find((p) => p.name === S.phSel.name);
  if (!info || !info.strings.length) {
    S.fn.phSetStatus('phrase moved in code — reopen the editor', true);
    return;
  }
  const changes = [];
  const n = Math.min(info.bars.length, S.phWorkingBars.length);
  for (let i = 0; i < n; i++) {
    // Canonical: layers sorted, so promoting a layer does not rewrite the bar.
    const layers = S.fn.phLayersOf(i).map((t) => phSerializeTokens(t)).sort();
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
    S.fn.phSetStatus('no changes');
    return;
  }
  const name = S.phSel.name;
  for (const ch of changes.sort((a, b) => b.from - a.from)) {
    S.getMirror().editor.dispatch({ changes: ch });
  }
  for (const k of [...phEdits.keys()]) if (k.startsWith(name + '#')) phEdits.delete(k);
  S.phList = phScanDoc(S.getMirror().editor.state.doc.toString());
  S.phSel = S.phList.find((p) => p.name === name) || S.phSel;
  S.fn.phRemoveDraft(name);
  S.phGrid = 'auto';
  S.phWinStart = 0;
  S.phActiveBar = 0;
  const stepsSel = $('phSteps');
  if (stepsSel) stepsSel.value = 'auto';
  S.fn.phEnsureWorking();
  S.fn.phResetHistory();
  S.fn.phRenderGrid();
  S.fn.phSetStatus('applied — code updated');
  S.onStatus('phrase applied');
  try {
    await S.getMirror().evaluate();
  } catch (e) {
    S.fn.phSetStatus(e?.message || 'eval failed', true);
    S.onStatus(e?.message || 'eval failed', true);
  }
}

// Shell entry point: dispatch Apply to the active mode.
export const phApply = () => S.fn.curMode().apply();
