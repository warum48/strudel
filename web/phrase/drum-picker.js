import { S, phScanDoc } from './state.js'
import { $ } from '/web/dom.js'
import { drumVariantsFor } from '/web/drum-model.js'
import { parseHybrid, setDrumInstrumentBank, setDrumInstrumentSound, writeHybrid } from '/web/hybrid-model.js'
import { compileRig, parseRig } from '/web/rig-model.js'


export function closeDrumPicker() {
  if (!S.phDrumPicker) return;
  S.phDrumPicker.remove();
  S.phDrumPicker = null;
  document.removeEventListener('pointerdown', phDrumPickerOutside, true);
  window.removeEventListener('resize', closeDrumPicker);
}

export function phDrumPickerOutside(e) {
  if (S.phDrumPicker && !S.phDrumPicker.contains(e.target)) closeDrumPicker();
}

export function phDrumKitModel(src) {
  if (!src) return null;
  try { return parseRig(src) || parseHybrid(src); } catch { return null; }
}

export function phDrumCurrentVariant(instId) {
  const src = S.getMirror()?.editor?.state?.doc?.toString?.() ?? '';
  const inst = phDrumKitModel(src)?.drums?.instruments?.[instId];
  if (!inst) return null;
  return { sound: inst.sound || 'bd', bank: inst.bank || '' };
}

export function openDrumPicker(keyEl) {
  closeDrumPicker();
  if (!S.phSel || !S.phDrum || !keyEl) return;
  const instId = keyEl.dataset.drumInst;
  if (!instId) return;
  const cur = phDrumCurrentVariant(instId);
  if (!cur) {
    S.fn.phSetStatus('drum sound switching needs a RIG drum kit — use FORM → + DRUMS', true);
    return;
  }
  const menu = document.createElement('div');
  menu.className = 'drum-variants';
  const title = document.createElement('div');
  title.className = 'dv-title';
  title.textContent = `${S.phDrum.labels[instId] || instId} · sound`;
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
  S.phDrumPicker = menu;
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
  const mirror = S.getMirror();
  const ed = mirror?.editor;
  if (!ed || !S.phSel || !S.phDrum) return;
  // Flush unsaved drum edits first so the model recompile keeps them.
  if (S.fn.phDirtyBars().length) {
    const res = S.fn.phWriteDrumsToEditor();
    if (!res.ok) {
      S.fn.phSetStatus(res.reason === 'moved' ? 'drum pattern moved in code — reopen the editor' : 'nothing to apply', true);
      return;
    }
  }
  const src = ed.state.doc.toString();
  const model = phDrumKitModel(src);
  const inst = model?.drums?.instruments?.[instId];
  if (!inst) {
    S.fn.phSetStatus('drum sound switching needs a RIG drum kit — use FORM → + DRUMS', true);
    return;
  }
  if (inst.sound === variant.sound && (inst.bank || '') === (variant.bank || '')) {
    S.fn.phSetStatus(`${instId}: already ${variant.label}`);
    return;
  }
  setDrumInstrumentSound(model, instId, variant.sound);
  setDrumInstrumentBank(model, instId, variant.bank || '');
  const next = model.hybrid ? writeHybrid(src, model) : compileRig(model, { source: src });
  if (next === src) return;
  const name = S.phSel.name;
  ed.dispatch({ changes: { from: 0, to: src.length, insert: next } });
  S.phList = phScanDoc(next);
  S.phSel = S.phList.find((p) => p.name === name) || S.phList.find((p) => p.kind === 'drums') || null;
  S.phDrum = null;
  S.fn.phEnsureWorking();
  S.fn.phResetHistory();
  S.fn.phRenderGrid();
  S.fn.phSetStatus(`${instId}: ${variant.label} — applied`);
  S.refreshRig();
  try {
    await mirror.evaluate();
    S.onStatus(`${instId}: ${variant.label}`);
  } catch (e) {
    S.fn.phSetStatus(e?.message || 'eval failed', true);
    S.onStatus(e?.message || 'eval failed', true);
  }
}

// ── generate random: infer a style from the track BPM ───────────────
