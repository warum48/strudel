// FORM panel: UI-first workflow for RIG tracks.
// Reads `const RIG` + phrase constants from the document, edits the model,
// compiles back to native Strudel and re-evaluates the track.
import { $ } from '/web/dom.js';
import { closeButtonHTML, confirmAction } from '/web/ui-kit.js';
import {
  RIG_PRESETS,
  parseRig,
  compileRig,
  addPattern,
  addOscillator,
  removeOscillator,
  addSection,
  splitSection,
  removeSection,
  setSectionMeta,
  setDefaultPattern,
  setCell,
  setLaneDefaultPattern,
  setLaneCell,
  addLane,
  removeLane,
  oscLanes,
  laneCellKey,
  toneOwnerOf,
  setOscToneLink,
  effectivePattern,
  duplicatePattern,
  renamePattern,
  removePattern,
  addModule,
  removeModule,
  setModulePresence,
  setModuleParam,
  setModuleOverride,
  effectiveModuleParam,
  effectiveModulePresence,
  setOscPolyphony,
  setOscVoices,
  addAutomation,
  removeAutomation,
  setAutomationPoints,
  setAutomationFlag,
  rigParamTargets,
} from '/web/rig-model.js';
import {
  parseHybrid,
  writeHybrid,
  setPartCell,
  setPartDefaultPattern,
  setPartSound,
  effectivePartPattern,
  effectivePartPresent,
  addHybridSection,
  splitHybridSection,
  removeHybridSection,
  setHybridSectionMeta,
  moveHybridSection,
  codeOnlyRows,
  addDrums,
  removeDrums,
  setDrumCell,
  setDrumsDefaultPattern,
  addDrumPattern,
  duplicateDrumPattern,
  removeDrumPattern,
  effectiveDrumPattern,
  setDrumInstrumentSound,
  setDrumInstrumentBank,
} from '/web/hybrid-model.js';
import {
  DRUM_GROUP,
  DRUM_BANKS,
  DRUM_SOUNDS,
  drumInstrumentLabel,
} from '/web/drum-model.js';
import { openPhraseByName } from '/web/phrase.js';

let getMirror = () => null;
let onStatus = () => {};
let getModuleCatalog = () => [];
let setTimelineSelection = () => {};
let getSelectedTimeline = () => 0;
let model = null;
let selectedSec = 0;
let selectedModId = '';
let modFilter = '';
let presetMenuOpen = false;
let moduleMenuOpen = false;
let initDone = false;
let selectedVoiceKey = '';
let hybridPop = null;
let hybridPopOpen = false;
let hybridPopIndex = -1;

const REST_VALUE = '__rest__';
const NEW_VALUE = '__new__';

function sourceNow() {
  return getMirror()?.editor?.state?.doc?.toString?.() ?? '';
}

function setStatus(text, err = false) {
  onStatus(text, err);
}

function patternLabel(m, id) {
  const p = m.patterns?.[id];
  return p ? `${id} · ${p.name}` : id;
}

async function commit(mutator, opts = {}) {
  const mirror = getMirror();
  if (!mirror?.editor) return null;
  const src = sourceNow();
  const fresh = parseRig(src) || parseHybrid(src);
  if (!fresh) return null;
  const result = mutator(fresh);
  const nextSrc = fresh.hybrid ? writeHybrid(src, fresh) : compileRig(fresh, { source: src });
  model = fresh;
  if (nextSrc === src) {
    if (opts.msg) setStatus(opts.msg, !!opts.err);
    render();
    return result;
  }
  mirror.editor.dispatch({ changes: { from: 0, to: src.length, insert: nextSrc } });
  await new Promise((r) => setTimeout(r, 0));
  try {
    await mirror.evaluate();
  } catch (err) {
    setStatus(err?.message || 'evaluation failed', true);
    render();
    return result;
  }
  const evalError = mirror.repl?.state?.evalError;
  if (evalError) setStatus(evalError.message, true);
  else if (opts.msg) setStatus(opts.msg, !!opts.err);
  render();
  return result;
}

function newPatternForOsc(m, osc, lane) {
  const preset = RIG_PRESETS[osc.preset] || RIG_PRESETS.acid;
  const baseId = lane?.defaultPattern || osc.defaultPattern;
  const prev = m.patterns[baseId] || m.patterns[osc.defaultPattern];
  const bars = prev ? prev.bars.slice() : preset.starter.slice();
  return addPattern(m, 'New pattern', bars);
}

function closePresetMenu() {
  const menu = $('rigPresetMenu');
  if (menu) menu.hidden = true;
  presetMenuOpen = false;
}

function closeModuleMenu() {
  const menu = $('rigModuleMenu');
  if (menu) menu.hidden = true;
  moduleMenuOpen = false;
}

function catalogTitle(call) {
  return getModuleCatalog().find((c) => c.call === call)?.title || call;
}

function placeRigMenu(menu, anchor) {
  const margin = 8;
  const rect = anchor.getBoundingClientRect();
  const w = menu.offsetWidth || 240;
  const h = menu.offsetHeight || 220;
  const left = Math.max(margin, Math.min(window.innerWidth - w - margin, rect.left));
  let top = rect.bottom + 4;
  if (top + h > window.innerHeight - margin) {
    const above = rect.top - 4 - h;
    top = above >= margin ? above : Math.max(margin, window.innerHeight - h - margin);
  }
  menu.style.left = `${Math.round(left)}px`;
  menu.style.top = `${Math.round(top)}px`;
}

function openModuleMenu(anchor) {
  const menu = $('rigModuleMenu');
  if (!menu || !anchor) return;
  const catalog = getModuleCatalog();
  menu.innerHTML = '';
  const head = document.createElement('div');
  head.className = 'rig-menu-head';
  head.textContent = 'Add complex module';
  menu.appendChild(head);
  if (!catalog.length) {
    const empty = document.createElement('div');
    empty.className = 'rig-menu-empty';
    empty.textContent = 'no complex modules available';
    menu.appendChild(empty);
  }
  for (const spec of catalog) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'rig-menu-item';
    b.dataset.call = spec.call;
    const t = document.createElement('b');
    t.textContent = spec.title;
    const d = document.createElement('span');
    d.textContent = `${spec.call}({ … }) · ${spec.params.length} params · ${spec.label}`;
    b.append(t, d);
    b.addEventListener('click', async () => {
      closeModuleMenu();
      let mod = null;
      await commit((m) => { mod = addModule(m, spec); }, { msg: `added ${spec.title}` });
      if (mod) {
        selectedModId = mod.id;
        modFilter = '';
        render();
      }
    });
    menu.appendChild(b);
  }
  menu.hidden = false;
  placeRigMenu(menu, anchor);
  moduleMenuOpen = true;
}

function openPresetMenu(anchor) {
  const menu = $('rigPresetMenu');
  if (!menu || !anchor) return;
  menu.innerHTML = '';
  const head = document.createElement('div');
  head.className = 'rig-menu-head';
  head.textContent = 'Add oscillator';
  menu.appendChild(head);
  const groupTitles = {
    native: 'Native · stock Strudel',
    worklet: 'Kabel worklets · stock .worklet()',
    wasm: 'STRUDEX WASM · panel only',
  };
  const groups = new Map();
  for (const preset of Object.values(RIG_PRESETS)) {
    const g = preset.group || 'native';
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(preset);
  }
  for (const [g, list] of groups) {
    const gh = document.createElement('div');
    gh.className = 'rig-menu-head rig-menu-group';
    gh.textContent = groupTitles[g] || g;
    menu.appendChild(gh);
    for (const preset of list) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rig-menu-item';
      b.dataset.preset = preset.key;
      const t = document.createElement('b');
      t.textContent = preset.label;
      const d = document.createElement('span');
      d.textContent = preset.desc;
      const badge = document.createElement('em');
      badge.className = `rig-preset-badge ${preset.badge || 'stock'}`;
      badge.textContent = preset.panelOnly ? 'panel' : (preset.badge === 'worklet' ? 'worklet' : 'stock');
      b.append(t, badge, d);
      b.addEventListener('click', async () => {
        closePresetMenu();
        await commit((m) => addOscillator(m, preset.key), { msg: `added ${preset.label}` });
      });
      menu.appendChild(b);
    }
  }
  menu.hidden = false;
  placeRigMenu(menu, anchor);
  presetMenuOpen = true;
}

function fillPatternSelect(sel, m, osc, currentValue, allowInherit, defaultPatternId = osc.defaultPattern) {
  sel.innerHTML = '';
  if (allowInherit) {
    const o = document.createElement('option');
    o.value = '';
    const def = defaultPatternId && m.patterns[defaultPatternId]
      ? `inherit · ${patternLabel(m, defaultPatternId)}`
      : 'inherit · —';
    o.textContent = def;
    sel.appendChild(o);
  }
  const rest = document.createElement('option');
  rest.value = REST_VALUE;
  rest.textContent = '— rest';
  sel.appendChild(rest);
  for (const [id, p] of Object.entries(m.patterns || {})) {
    const o = document.createElement('option');
    o.value = id;
    o.textContent = allowInherit ? `override · ${id} · ${p.name}` : `${id} · ${p.name}`;
    sel.appendChild(o);
  }
  const neu = document.createElement('option');
  neu.value = NEW_VALUE;
  neu.textContent = '+ new pattern…';
  sel.appendChild(neu);
  sel.value = currentValue;
}

function voiceCtx(osc) {
  return {
    voice: {
      name: osc.name,
      polyphony: osc.polyphony === 'mono' ? 'mono' : 'poly',
      voices: osc.voices,
    },
  };
}

function renderSections() {
  const strip = $('rigSections');
  if (!strip || !model) return;
  strip.innerHTML = '';
  model.form.forEach((sec, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'rig-sec' + (i === selectedSec ? ' sel' : '');
    b.dataset.sec = String(i);
    const nm = document.createElement('b');
    nm.textContent = sec.name;
    const mt = document.createElement('span');
    mt.textContent = `${sec.bars}b`;
    b.append(nm, mt);
    b.title = `short for: ${sec.name} · ${sec.bars} bars`;
    b.addEventListener('click', () => {
      selectedSec = i;
      setTimelineSelection(i);
      render();
    });
    strip.appendChild(b);
  });
  const nameInp = $('rigSecName');
  const barsInp = $('rigSecBars');
  const sec = model.form[selectedSec];
  if (nameInp) {
    if (document.activeElement !== nameInp) nameInp.value = sec ? sec.name : '';
    nameInp.disabled = !sec;
  }
  if (barsInp) {
    if (document.activeElement !== barsInp) barsInp.value = sec ? String(sec.bars) : '';
    barsInp.disabled = !sec;
  }
  const splitBtn = $('rigSecSplit');
  if (splitBtn) splitBtn.disabled = !sec || Number(sec.bars) < 2;
  const delBtn = $('rigSecDel');
  if (delBtn) delBtn.disabled = model.form.length <= 1;
}

function drumPatternBars(m, id) {
  const bars = m?.drumPatterns?.[id]?.bars;
  if (!bars) return 1;
  const first = Object.values(bars)[0];
  return Array.isArray(first) && first.length ? first.length : 1;
}

function drumPatternLabel(m, id) {
  return id ? `${id} · ${drumPatternBars(m, id)}b` : '—';
}

function renderDrumPatternChips(wrap) {
  const ids = Object.keys(model?.drumPatterns || {});
  for (const id of ids) {
    const bars = drumPatternBars(model, id);
    const chip = document.createElement('span');
    chip.className = 'rig-pat rig-pat-native rig-pat-drum';
    chip.dataset.pattern = id;
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'rig-pat-main';
    edit.title = 'edit drum steps in the drum grid';
    edit.textContent = `▦ ${id} · drums · ${bars} bar${bars === 1 ? '' : 's'}`;
    edit.addEventListener('click', () => openPhraseByName(id));
    const dup = document.createElement('button');
    dup.type = 'button';
    dup.className = 'rig-pat-tool';
    dup.title = 'duplicate drum pattern';
    dup.textContent = '⧉';
    dup.addEventListener('click', async () => {
      let created = null;
      await commit((m) => { created = duplicateDrumPattern(m, id); }, { msg: `duplicated ${id}` });
      if (created) openPhraseByName(created);
    });
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'rig-pat-tool rig-pat-del';
    del.title = 'delete drum pattern (only if unused)';
    del.textContent = '×';
    del.addEventListener('click', async () => {
      if (!(await confirmAction({ title: 'Delete drum pattern?', text: `Delete ${id}? It can only be removed when unused.`, ok: 'Delete' }))) return;
      let removed = false;
      await commit((m) => { removed = removeDrumPattern(m, id); },
        removed ? { msg: `removed ${id}` } : { msg: `${id} is in use — clear it first`, err: true });
    });
    chip.append(edit, dup, del);
    wrap.appendChild(chip);
  }
}

function renderDrumsRow(tbody) {
  if (!model?.drums) return;
  const drums = model.drums;
  const key = drums.id || 'drums';
  const tr = document.createElement('tr');
  tr.dataset.drums = key;
  tr.className = 'rig-drums-row';
  const th = document.createElement('th');
  th.className = 'rig-osc rig-drums-card' + (selectedVoiceKey === 'drums:drums' ? ' sel' : '');
  th.title = `drum machine · ${Object.keys(drums.instruments || {}).length} kit instruments`;
  const top = document.createElement('div');
  top.className = 'rig-osc-top';
  const nameInp = document.createElement('input');
  nameInp.type = 'text';
  nameInp.className = 'rig-osc-name';
  nameInp.value = drums.name || 'Drum Machine';
  nameInp.title = 'drum machine name';
  nameInp.maxLength = 28;
  nameInp.addEventListener('change', async () => {
    const next = nameInp.value.trim();
    if (!next) { nameInp.value = drums.name || 'Drum Machine'; return; }
    await commit((m) => { if (m.drums) m.drums.name = next; }, { msg: 'drum machine renamed' });
  });
  const badge = document.createElement('span');
  badge.className = 'rig-osc-preset';
  badge.textContent = 'drums';
  const rm = document.createElement('button');
  rm.type = 'button';
  rm.className = 'rig-osc-del';
  rm.title = 'remove drum machine';
  rm.textContent = '×';
  rm.addEventListener('click', async () => {
    if (!(await confirmAction({ title: 'Remove drum machine?', text: 'The drum machine and its patterns will be removed from this track.', ok: 'Remove' }))) return;
    await commit((m) => removeDrums(m), { msg: 'drum machine removed' });
    render();
  });
  top.append(nameInp, badge, rm);
  const defRow = document.createElement('div');
  defRow.className = 'rig-osc-default';
  const defSel = document.createElement('select');
  defSel.className = 'rig-def-sel';
  defSel.title = 'default drum pattern (used where a section cell inherits)';
  const noneOpt = document.createElement('option');
  noneOpt.value = '';
  noneOpt.textContent = '— no default';
  defSel.appendChild(noneOpt);
  for (const id of Object.keys(model.drumPatterns || {})) {
    const o = document.createElement('option');
    o.value = id;
    o.textContent = drumPatternLabel(model, id);
    defSel.appendChild(o);
  }
  const newDef = document.createElement('option');
  newDef.value = NEW_VALUE;
  newDef.textContent = '+ new pattern…';
  defSel.appendChild(newDef);
  defSel.value = drums.defaultPattern || '';
  defSel.addEventListener('change', async () => {
    const val = defSel.value;
    if (val === NEW_VALUE) {
      let created = null;
      await commit((m) => {
        created = addDrumPattern(m, { from: m.drums?.defaultPattern || null });
        if (created) setDrumsDefaultPattern(m, created);
      }, { msg: 'new drum pattern' });
      if (created) openPhraseByName(created);
      return;
    }
    await commit((m) => setDrumsDefaultPattern(m, val || null), {
      msg: val ? `default drum pattern ${val}` : 'no default drum pattern',
    });
  });
  const defEdit = document.createElement('button');
  defEdit.type = 'button';
  defEdit.className = 'rig-mini-btn';
  defEdit.textContent = '▦';
  defEdit.title = 'edit default drum pattern in the step grid';
  defEdit.disabled = !drums.defaultPattern;
  defEdit.addEventListener('click', () => { if (drums.defaultPattern) openPhraseByName(drums.defaultPattern); });
  defRow.append(defSel, defEdit);
  th.append(top, defRow);
  th.addEventListener('click', (e) => {
    if (e.target.closest('select,button,input')) return;
    selectVoice('drums:drums', `drumKit.${Object.keys(drums.instruments || {})[0] || ''}`);
  });
  tr.appendChild(th);

  for (let si = 0; si < model.form.length; si++) {
    const sec = model.form[si];
    const td = document.createElement('td');
    td.className = 'rig-cell' + (si === selectedSec ? ' sel' : '');
    const hasOverride = sec.cells && Object.prototype.hasOwnProperty.call(sec.cells, key);
    const raw = hasOverride ? sec.cells[key] : '';
    const value = raw === null ? REST_VALUE : (raw || '');
    const effective = effectiveDrumPattern(model, sec);
    const wrap = document.createElement('div');
    wrap.className = 'rig-cell-wrap';
    const sel = document.createElement('select');
    sel.className = 'rig-cell-sel';
    const defOpt = document.createElement('option');
    defOpt.value = '';
    defOpt.textContent = drums.defaultPattern ? `inherit · ${drums.defaultPattern}` : 'inherit · —';
    sel.appendChild(defOpt);
    const restOpt = document.createElement('option');
    restOpt.value = REST_VALUE;
    restOpt.textContent = '— rest';
    sel.appendChild(restOpt);
    for (const id of Object.keys(model.drumPatterns || {})) {
      const o = document.createElement('option');
      o.value = id;
      o.textContent = `override · ${drumPatternLabel(model, id)}`;
      sel.appendChild(o);
    }
    if (value && value !== REST_VALUE && ![...sel.options].some((o) => o.value === value)) {
      const o = document.createElement('option');
      o.value = value;
      o.textContent = `override · ${value}`;
      sel.appendChild(o);
    }
    const newOpt = document.createElement('option');
    newOpt.value = NEW_VALUE;
    newOpt.textContent = '+ new pattern…';
    sel.appendChild(newOpt);
    sel.value = value;
    if (value === '') sel.classList.add('inherit');
    if (value === REST_VALUE) sel.classList.add('rest');
    if (hasOverride && value !== REST_VALUE) sel.classList.add('override');
    sel.title = hasOverride
      ? (raw === null ? 'rest in this section' : `override: ${raw}`)
      : `inherits: ${drums.defaultPattern || '—'}`;
    sel.addEventListener('change', async () => {
      if (sel.value === NEW_VALUE) {
        let created = null;
        await commit((m) => {
          created = addDrumPattern(m, { from: effectiveDrumPattern(m, sec) || m.drums?.defaultPattern || null });
          if (created) setDrumCell(m, si, created);
        }, { msg: 'new drum pattern in section' });
        if (created) openPhraseByName(created);
        return;
      }
      const next = sel.value === '' ? undefined : (sel.value === REST_VALUE ? null : sel.value);
      await commit((m) => setDrumCell(m, si, next), {
        msg: next === null ? `rest in ${sec.name}` : (next === undefined ? 'inherits default' : `drum pattern set in ${sec.name}`),
      });
    });
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'rig-cell-edit rig-mini-btn';
    edit.title = 'edit drum pattern in the step grid';
    edit.textContent = '▦';
    edit.disabled = !effective;
    edit.addEventListener('click', () => { if (effective) openPhraseByName(effective); });
    wrap.append(sel, edit);
    td.appendChild(wrap);
    tr.appendChild(td);
  }
  tbody.appendChild(tr);
}

function renderPatterns() {
  const wrap = $('rigPatterns');
  if (!wrap || !model) return;
  wrap.innerHTML = '';
  const label = document.createElement('span');
  label.className = 'rig-pats-cap';
  label.textContent = 'Patterns';
  wrap.appendChild(label);
  const pids = Object.keys(model.patterns || {});
  const drumPids = Object.keys(model.drumPatterns || {});
  if (drumPids.length) renderDrumPatternChips(wrap);
  if (model.hybrid) {
    for (const id of Object.keys(model.nativePatterns || {})) {
      const p = model.nativePatterns[id];
      const chip = document.createElement('span');
      chip.className = 'rig-pat rig-pat-native';
      chip.dataset.pattern = id;
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'rig-pat-main';
      edit.title = 'edit native phrase notes in the piano roll';
      edit.textContent = `${id} · ${p.bars.length} bar${p.bars.length === 1 ? '' : 's'}`;
      edit.addEventListener('click', () => openPhraseByName(id));
      chip.appendChild(edit);
      wrap.appendChild(chip);
    }
  }
  if (!pids.length && !drumPids.length && !(model.hybrid && Object.keys(model.nativePatterns || {}).length)) {
    const empty = document.createElement('span');
    empty.className = 'rig-empty';
    empty.textContent = model.hybrid
      ? 'no phrases yet — they appear when you add an oscillator'
      : 'no patterns — they appear when you add an oscillator';
    wrap.appendChild(empty);
    return;
  }
  for (const id of pids) {
    const p = model.patterns[id];
    const chip = document.createElement('span');
    chip.className = 'rig-pat';
    chip.dataset.pattern = id;
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'rig-pat-main';
    edit.title = 'edit notes in the piano roll';
    edit.textContent = `${id} · ${p.name} · ${p.bars.length} bar${p.bars.length === 1 ? '' : 's'}`;
    edit.addEventListener('click', () => openPhraseByName(id));
    const dup = document.createElement('button');
    dup.type = 'button';
    dup.className = 'rig-pat-tool';
    dup.title = 'duplicate pattern';
    dup.textContent = '⧉';
    dup.addEventListener('click', async () => {
      let created = null;
      await commit((m) => { created = duplicatePattern(m, id); }, { msg: `duplicated ${id}` });
      if (created) openPhraseByName(created);
    });
    const ren = document.createElement('button');
    ren.type = 'button';
    ren.className = 'rig-pat-tool';
    ren.title = 'rename pattern';
    ren.textContent = '✎';
    ren.addEventListener('click', async () => {
      const next = window.prompt('Pattern name', p.name);
      if (next == null) return;
      await commit((m) => renamePattern(m, id, next), { msg: `renamed ${id}` });
    });
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'rig-pat-tool rig-pat-del';
    del.title = 'delete pattern (only if unused)';
    del.textContent = '×';
    del.addEventListener('click', async () => {
      if (!(await confirmAction({ title: 'Delete pattern?', text: `Delete ${id}? It can only be removed when unused.`, ok: 'Delete' }))) return;
      let removed = false;
      await commit((m) => { removed = removePattern(m, id); },
        removed ? { msg: `removed ${id}` } : { msg: `${id} is in use — clear it first`, err: true });
    });
    chip.append(edit, dup, ren, del);
    wrap.appendChild(chip);
  }
}

function renderMatrix() {
  const table = $('rigMatrix');
  if (!table || !model) return;
  table.innerHTML = '';
  const thead = document.createElement('thead');
  const hr = document.createElement('tr');
  const corner = document.createElement('th');
  corner.className = 'rig-corner';
  corner.textContent = 'oscillator';
  hr.appendChild(corner);
  model.form.forEach((sec, i) => {
    const th = document.createElement('th');
    th.className = 'rig-colhead' + (i === selectedSec ? ' on' : '');
    const b = document.createElement('button');
    b.type = 'button';
    b.title = `select section ${sec.name}`;
    const nm = document.createElement('b');
    nm.textContent = sec.name;
    const mt = document.createElement('span');
    mt.textContent = `${sec.bars} bars`;
    b.append(nm, mt);
    b.title = `select section ${sec.name}` + (model.hybrid ? ' (double-click: section editor)' : '');
    b.addEventListener('click', () => { selectSection(i, { openPopup: false }); });
    b.addEventListener('dblclick', (e) => {
      e.preventDefault();
      if (model.hybrid && !model.overlayOnly) openHybridSection(i);
    });
    th.appendChild(b);
    hr.appendChild(th);
  });
  thead.appendChild(hr);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  if (!model.oscillators.length && !(model.modules || []).length && !Object.keys(model.parts || {}).length && !model.drums) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = model.form.length + 1;
    td.className = 'rig-empty-cell';
    td.textContent = model.overlayOnly
      ? 'No overlay yet — press + in the TONE Voices strip to add an oscillator, or + MODULE above.'
      : 'No parts yet — add an oscillator from TONE (+), or + MODULE here.';
    tr.appendChild(td);
    tbody.appendChild(tr);
  }
  if (model.hybrid) {
    for (const [partId, part] of Object.entries(model.parts || {})) {
      const tr = document.createElement('tr');
      tr.dataset.part = partId;
      const th = document.createElement('th');
      th.className = 'rig-osc rig-part' + (selectedVoiceKey === `part:${partId}` ? ' sel' : '');
      th.title = `native part · ${part.inst || ''}`;
      const top = document.createElement('div');
      top.className = 'rig-osc-top';
      const nm = document.createElement('b');
      nm.className = 'rig-part-name';
      nm.textContent = part.name || partId;
      const badge = document.createElement('span');
      badge.className = 'rig-osc-preset';
      badge.textContent = 'native';
      const snd = document.createElement('span');
      snd.className = 'rig-part-sound';
      snd.textContent = part.sound || '';
      snd.title = `sound template: ${part.sound || '—'}`;
      top.append(nm, badge, snd);
      const defRow = document.createElement('div');
      defRow.className = 'rig-osc-default';
      const defSel = document.createElement('select');
      defSel.className = 'rig-def-sel';
      defSel.title = 'default pattern for this native part (used where a section cell inherits)';
      const emptyOpt = document.createElement('option');
      emptyOpt.value = '';
      emptyOpt.textContent = '— default rest';
      defSel.appendChild(emptyOpt);
      for (const pid of Object.keys(model.nativePatterns || {})) {
        const o = document.createElement('option');
        o.value = pid;
        o.textContent = `${pid} · ${model.nativePatterns[pid].bars.length}b`;
        defSel.appendChild(o);
      }
      if (part.pattern && !Object.prototype.hasOwnProperty.call(model.nativePatterns || {}, part.pattern)) {
        const o = document.createElement('option');
        o.value = part.pattern;
        o.textContent = part.pattern;
        defSel.appendChild(o);
      }
      defSel.value = part.pattern || '';
      defSel.addEventListener('change', async () => {
        const val = defSel.value || null;
        await commit((m) => setPartDefaultPattern(m, partId, val), { msg: `default pattern for ${part.name || partId}` });
      });
      const defEdit = document.createElement('button');
      defEdit.type = 'button';
      defEdit.className = 'rig-mini-btn';
      defEdit.textContent = '✎';
      defEdit.title = 'edit default pattern in the piano roll';
      defEdit.disabled = !part.pattern;
      defEdit.addEventListener('click', () => { if (part.pattern) openPhraseByName(part.pattern); });
      defRow.append(defSel, defEdit);
      th.append(top, defRow);
      th.addEventListener('click', (e) => {
        if (e.target.closest('select,button,input')) return;
        selectVoice(`part:${partId}`, part.inst);
      });
      tr.appendChild(th);
      for (let si = 0; si < model.form.length; si++) {
        const sec = model.form[si];
        const td = document.createElement('td');
        td.className = 'rig-cell' + (si === selectedSec ? ' sel' : '');
        const hasOverride = sec.cells && Object.prototype.hasOwnProperty.call(sec.cells, partId);
        const raw = hasOverride ? sec.cells[partId] : '';
        const value = raw === null ? REST_VALUE : (raw || '');
        const effective = effectivePartPattern(model, sec, partId);
        const wrap = document.createElement('div');
        wrap.className = 'rig-cell-wrap';
        const sel = document.createElement('select');
        sel.className = 'rig-cell-sel';
        const defOpt = document.createElement('option');
        defOpt.value = '';
        defOpt.textContent = part.pattern ? `inherit · ${part.pattern}` : 'inherit · —';
        sel.appendChild(defOpt);
        const restOpt = document.createElement('option');
        restOpt.value = REST_VALUE;
        restOpt.textContent = '— rest';
        sel.appendChild(restOpt);
        for (const pid of Object.keys(model.nativePatterns || {})) {
          const o = document.createElement('option');
          o.value = pid;
          o.textContent = `override · ${pid}`;
          sel.appendChild(o);
        }
        if (value && value !== REST_VALUE && ![...sel.options].some((o) => o.value === value)) {
          const o = document.createElement('option');
          o.value = value;
          o.textContent = `override · ${value}`;
          sel.appendChild(o);
        }
        sel.value = value;
        if (value === '') sel.classList.add('inherit');
        if (value === REST_VALUE) sel.classList.add('rest');
        if (hasOverride && value !== REST_VALUE) sel.classList.add('override');
        sel.title = hasOverride
          ? (raw === null ? 'rest in this section' : `override: ${raw}`)
          : `inherits: ${part.pattern || '—'}`;
        sel.addEventListener('change', async () => {
          let next;
          if (sel.value === '') next = undefined;
          else if (sel.value === REST_VALUE) next = null;
          else next = sel.value;
          await commit((m) => setPartCell(m, si, partId, next), {
            msg: next === null ? `rest in ${sec.name}` : (next === undefined ? 'inherits default' : `pattern set in ${sec.name}`),
          });
        });
        const edit = document.createElement('button');
        edit.type = 'button';
        edit.className = 'rig-cell-edit rig-mini-btn';
        edit.title = 'edit pattern in the piano roll';
        edit.textContent = '✎';
        edit.disabled = !effective;
        edit.addEventListener('click', () => { if (effective) openPhraseByName(effective); });
        wrap.append(sel, edit);
        td.appendChild(wrap);
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    renderDrumsRow(tbody);
    const locked = codeOnlyRows(model);
    for (const row of locked) {
      const tr = document.createElement('tr');
      tr.dataset.code = row.key;
      tr.className = 'rig-code-row';
      const th = document.createElement('th');
      th.className = 'rig-osc rig-code-card';
      th.title = `code-only lane/key "${row.key}" — declared in VOICES without pattern/sound; edit its code or native sliders`;
      const top = document.createElement('div');
      top.className = 'rig-osc-top';
      const lock = document.createElement('span');
      lock.className = 'rig-code-lock';
      lock.textContent = '🔒';
      const nm = document.createElement('b');
      nm.className = 'rig-part-name';
      nm.textContent = row.name;
      const badge = document.createElement('span');
      badge.className = 'rig-code-badge';
      badge.textContent = 'code';
      top.append(lock, nm, badge);
      th.appendChild(top);
      const sub = document.createElement('div');
      sub.className = 'rig-code-sub';
      sub.textContent = 'driven by native code / values';
      th.appendChild(sub);
      tr.appendChild(th);
      for (let si = 0; si < model.form.length; si++) {
        const td = document.createElement('td');
        td.className = 'rig-cell rig-code-cell' + (si === selectedSec ? ' sel' : '');
        td.textContent = '·';
        td.title = 'code-only — see the section values in the section popup or the code';
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
  }
  if (!model.hybrid) renderDrumsRow(tbody);
  for (const osc of model.oscillators) {
    const tr = document.createElement('tr');
    tr.dataset.osc = osc.id;
    const th = document.createElement('th');
    th.className = 'rig-osc';
    const top = document.createElement('div');
    top.className = 'rig-osc-top';
    const nameInp = document.createElement('input');
    nameInp.type = 'text';
    nameInp.className = 'rig-osc-name';
    nameInp.value = osc.name;
    nameInp.title = 'oscillator name';
    nameInp.maxLength = 28;
    nameInp.addEventListener('change', async () => {
      const next = nameInp.value.trim();
      if (!next) { nameInp.value = osc.name; return; }
      await commit((m) => {
        const o = m.oscillators.find((x) => x.id === osc.id);
        if (o) o.name = next;
      }, { msg: 'oscillator renamed' });
    });
    const badge = document.createElement('span');
    badge.className = 'rig-osc-preset';
    badge.textContent = (RIG_PRESETS[osc.preset] || RIG_PRESETS.acid).label;
    const rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'rig-osc-del';
    rm.title = 'remove oscillator';
    rm.textContent = '×';
    rm.addEventListener('click', async () => {
      if (!(await confirmAction({ title: 'Remove oscillator?', text: `Delete ${osc.name} (${osc.id}) and its lanes?`, ok: 'Remove' }))) return;
      await commit((m) => removeOscillator(m, osc.id), { msg: 'oscillator removed' });
    });
    top.append(nameInp, badge, rm);

    // shared TONE/mixer group link
    const toneRow = document.createElement('div');
    toneRow.className = 'rig-osc-tone';
    const toneLab = document.createElement('span');
    toneLab.className = 'rig-osc-cap-lab';
    toneLab.textContent = 'tone';
    const toneSel = document.createElement('select');
    toneSel.className = 'rig-osc-tone-sel';
    toneSel.title = 'share TONE/mixer with another voice of the same preset (voice group)';
    const ownOpt = document.createElement('option');
    ownOpt.value = '';
    ownOpt.textContent = 'own TONE';
    toneSel.appendChild(ownOpt);
    for (const other of model.oscillators || []) {
      if (other.id === osc.id || other.preset !== osc.preset || other.link) continue;
      if (toneOwnerOf(model, osc) === other) {
        const o = document.createElement('option');
        o.value = other.id;
        o.textContent = `→ ${other.name}`;
        toneSel.appendChild(o);
      } else if (!osc.link) {
        const o = document.createElement('option');
        o.value = other.id;
        o.textContent = `→ ${other.name}`;
        toneSel.appendChild(o);
      }
    }
    const ownerNow = toneOwnerOf(model, osc);
    toneSel.value = ownerNow === osc ? '' : ownerNow.id;
    toneSel.addEventListener('change', async () => {
      const val = toneSel.value;
      await commit((m) => setOscToneLink(m, osc.id, val), {
        msg: val ? `tone linked to ${val}` : 'own TONE',
      });
    });
    toneRow.append(toneLab, toneSel);

    // pattern lanes (multi-lane voice)
    const lanesWrap = document.createElement('div');
    lanesWrap.className = 'rig-lanes';
    const lanes = oscLanes(osc);
    const isMono = osc.polyphony === 'mono';
    lanes.forEach((lane, li) => {
      const laneRow = document.createElement('div');
      laneRow.className = 'rig-osc-default rig-lane-row' + (isMono && li > 0 ? ' lane-muted' : '');
      const tag = document.createElement('span');
      tag.className = 'rig-lane-tag';
      tag.textContent = `L${li + 1}`;
      tag.title = li === 0 ? 'main lane' : `lane ${li + 1}`;
      const defSel = document.createElement('select');
      defSel.className = 'rig-def-sel';
      defSel.title = `default pattern for lane ${li + 1}`;
      for (const [id, p] of Object.entries(model.patterns || {})) {
        const o = document.createElement('option');
        o.value = id;
        o.textContent = `${id} · ${p.name}`;
        defSel.appendChild(o);
      }
      const oNew = document.createElement('option');
      oNew.value = NEW_VALUE;
      oNew.textContent = '+ new pattern…';
      defSel.appendChild(oNew);
      defSel.value = lane.defaultPattern || '';
      defSel.addEventListener('change', async () => {
        const val = defSel.value;
        if (val === NEW_VALUE) {
          let created = null;
          await commit((m) => {
            const o = m.oscillators.find((x) => x.id === osc.id);
            if (!o) return;
            const l = oscLanes(o).find((x) => x.id === lane.id);
            if (!l) return;
            created = newPatternForOsc(m, o, l);
            setLaneDefaultPattern(m, osc.id, lane.id, created);
          }, { msg: 'new lane pattern' });
          if (created) openPhraseByName(created, voiceCtx(osc));
          return;
        }
        await commit((m) => setLaneDefaultPattern(m, osc.id, lane.id, val), {
          msg: `lane ${li + 1} default changed`,
        });
      });
      const defEdit = document.createElement('button');
      defEdit.type = 'button';
      defEdit.className = 'rig-mini-btn';
      defEdit.title = `edit lane ${li + 1} default pattern`;
      defEdit.textContent = '✎';
      defEdit.addEventListener('click', () => {
        if (lane.defaultPattern) openPhraseByName(lane.defaultPattern, voiceCtx(osc));
      });
      const laneRm = document.createElement('button');
      laneRm.type = 'button';
      laneRm.className = 'rig-mini-btn';
      laneRm.title = li === 0 ? 'main lane cannot be removed' : `remove lane ${li + 1}`;
      laneRm.textContent = '×';
      laneRm.disabled = li === 0;
      laneRm.addEventListener('click', async () => {
        if (!(await confirmAction({ title: 'Remove lane?', text: `Remove lane ${li + 1} from ${osc.name}?`, ok: 'Remove' }))) return;
        await commit((m) => removeLane(m, osc.id, lane.id), { msg: `lane ${li + 1} removed` });
      });
      laneRow.append(tag, defSel, defEdit, laneRm);
      lanesWrap.appendChild(laneRow);
    });
    const addLaneBtn = document.createElement('button');
    addLaneBtn.type = 'button';
    addLaneBtn.className = 'rig-mini-btn rig-lane-add';
    addLaneBtn.textContent = '+ lane';
    addLaneBtn.disabled = isMono || lanes.length >= 8;
    addLaneBtn.title = isMono
      ? 'mono voice — switch to poly to add lanes'
      : 'add an independent pattern lane to this voice (its own copied pattern)';
    addLaneBtn.addEventListener('click', async () => {
      let added = null;
      await commit((m) => { added = addLane(m, osc.id); }, { msg: 'lane added' });
      if (added?.defaultPattern) openPhraseByName(added.defaultPattern, voiceCtx(osc));
    });

    const polyRow = document.createElement('div');
    polyRow.className = 'rig-osc-poly';
    const polySel = document.createElement('select');
    polySel.className = 'rig-osc-mode';
    polySel.title = 'mono — one note at a time (chords collapse to the first layer) / poly — chords up to the voice cap';
    for (const mode of ['mono', 'poly']) {
      const o = document.createElement('option');
      o.value = mode;
      o.textContent = mode;
      polySel.appendChild(o);
    }
    polySel.value = isMono ? 'mono' : 'poly';
    polySel.addEventListener('change', async () => {
      const mode = polySel.value;
      await commit((m) => setOscPolyphony(m, osc.id, mode), {
        msg: `${osc.name}: ${mode}`,
      });
    });
    const capLab = document.createElement('span');
    capLab.className = 'rig-osc-cap-lab';
    capLab.textContent = 'voices';
    const capInp = document.createElement('input');
    capInp.type = 'number';
    capInp.min = '1';
    capInp.max = '16';
    capInp.step = '1';
    capInp.className = 'rig-osc-voices';
    capInp.value = String(isMono ? 1 : (osc.voices || 4));
    capInp.disabled = isMono;
    capInp.title = isMono ? 'mono voice — one note at a time' : 'max simultaneous notes per lane (voice cap)';
    capInp.addEventListener('change', async () => {
      const v = Number(capInp.value);
      if (!Number.isFinite(v)) { render(); return; }
      await commit((m) => setOscVoices(m, osc.id, v), {
        msg: `${osc.name}: ${Math.max(1, Math.min(16, Math.round(v)))} voices`,
      });
    });
    polyRow.append(polySel, capLab, capInp, addLaneBtn);
    th.append(top, toneRow, lanesWrap, polyRow);
    tr.appendChild(th);

    for (let si = 0; si < model.form.length; si++) {
      const sec = model.form[si];
      const td = document.createElement('td');
      td.className = 'rig-cell' + (si === selectedSec ? ' sel' : '');
      lanes.forEach((lane, li) => {
        const key = laneCellKey(osc.id, lane.id);
        const hasOverride = Object.prototype.hasOwnProperty.call(sec.cells || {}, key);
        const raw = hasOverride ? sec.cells[key] : '';
        const value = raw === null ? REST_VALUE : (raw || '');
        const effective = effectivePattern(model, sec, osc, lane);
        const wrap = document.createElement('div');
        wrap.className = 'rig-cell-wrap rig-lane-cell' + (isMono && li > 0 ? ' lane-muted' : '');
        if (lanes.length > 1) {
          const ltag = document.createElement('span');
          ltag.className = 'rig-lane-tag';
          ltag.textContent = `L${li + 1}`;
          wrap.appendChild(ltag);
        }
        const sel = document.createElement('select');
        sel.className = 'rig-cell-sel';
        fillPatternSelect(sel, model, osc, value, true, lane.defaultPattern);
        if (value === '') sel.classList.add('inherit');
        if (value === REST_VALUE) sel.classList.add('rest');
        if (hasOverride && value !== REST_VALUE) sel.classList.add('override');
        sel.title = (hasOverride
          ? (raw === null ? 'rest in this section' : `override: ${patternLabel(model, raw)}`)
          : `inherits: ${lane.defaultPattern ? patternLabel(model, lane.defaultPattern) : '—'}`)
          + (lanes.length > 1 ? ` · lane ${li + 1}` : '');
        sel.addEventListener('change', async () => {
          const val = sel.value;
          if (val === NEW_VALUE) {
            let created = null;
            await commit((m) => {
              const o = m.oscillators.find((x) => x.id === osc.id);
              if (!o) return;
              const l = oscLanes(o).find((x) => x.id === lane.id);
              if (!l) return;
              created = newPatternForOsc(m, o, l);
              setLaneCell(m, si, osc.id, lane.id, created);
            }, { msg: 'new pattern in section' });
            if (created) openPhraseByName(created, voiceCtx(osc));
            return;
          }
          let next;
          if (val === '') next = undefined;
          else if (val === REST_VALUE) next = null;
          else next = val;
          await commit((m) => setLaneCell(m, si, osc.id, lane.id, next), {
            msg: next === null ? `rest in ${sec.name}` : (next === undefined ? 'inherits default' : `pattern set in ${sec.name}`),
          });
        });
        const edit = document.createElement('button');
        edit.type = 'button';
        edit.className = 'rig-cell-edit rig-mini-btn';
        edit.title = 'edit pattern in the piano roll';
        edit.textContent = '✎';
        edit.disabled = !effective;
        edit.addEventListener('click', () => {
          if (effective) openPhraseByName(effective, voiceCtx(osc));
        });
        wrap.append(sel, edit);
        td.appendChild(wrap);
      });
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  for (const mod of model.modules || []) {
    const tr = document.createElement('tr');
    tr.dataset.mod = mod.id;
    tr.className = 'rig-mod-row';
    const th = document.createElement('th');
    th.className = 'rig-osc rig-mod-card' + (selectedModId === mod.id ? ' sel' : '');
    const top = document.createElement('div');
    top.className = 'rig-osc-top';
    const nameInp = document.createElement('input');
    nameInp.type = 'text';
    nameInp.className = 'rig-osc-name';
    nameInp.value = mod.name;
    nameInp.title = 'module name';
    nameInp.maxLength = 28;
    nameInp.addEventListener('change', async () => {
      const next = nameInp.value.trim();
      if (!next) { nameInp.value = mod.name; return; }
      await commit((m) => {
        const x = (m.modules || []).find((y) => y.id === mod.id);
        if (x) x.name = next;
      }, { msg: 'module renamed' });
    });
    const badge = document.createElement('span');
    badge.className = 'rig-osc-preset';
    badge.textContent = catalogTitle(mod.call);
    badge.title = `${mod.call}({ … })`;
    const rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'rig-osc-del';
    rm.title = 'remove module';
    rm.textContent = '×';
    rm.addEventListener('click', async () => {
      if (!(await confirmAction({ title: 'Remove module?', text: `Remove ${mod.name || mod.call} from this track?`, ok: 'Remove' }))) return;
      await commit((m) => removeModule(m, mod.id), { msg: 'module removed' });
      if (selectedModId === mod.id) selectedModId = '';
      render();
    });
    top.append(nameInp, badge, rm);
    const row = document.createElement('div');
    row.className = 'rig-osc-default';
    const cfg = document.createElement('button');
    cfg.type = 'button';
    cfg.className = 'rig-btn rig-mod-settings-btn' + (selectedModId === mod.id ? ' sel' : '');
    cfg.textContent = `params · ${Object.keys(mod.params || {}).length}`;
    cfg.title = 'open the per-section settings matrix for this module';
    cfg.addEventListener('click', () => {
      const next = selectedModId === mod.id ? '' : mod.id;
      if (next !== selectedModId) modFilter = '';
      selectedModId = next;
      render();
      if (selectedModId) $('rigModSettings')?.scrollIntoView({ block: 'nearest' });
    });
    row.append(cfg);
    th.append(top, row);
    tr.appendChild(th);

    for (let si = 0; si < model.form.length; si++) {
      const sec = model.form[si];
      const td = document.createElement('td');
      td.className = 'rig-cell rig-mod-cell' + (si === selectedSec ? ' sel' : '');
      const on = effectiveModulePresence(model, sec, mod.id);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rig-presence ' + (on ? 'play' : 'rest');
      b.textContent = on ? 'ON' : '—';
      b.title = on ? 'playing in this section — click to rest it' : 'rest in this section — click to play';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.addEventListener('click', async () => {
        await commit((m) => setModulePresence(m, si, mod.id, !on), {
          msg: on ? `module rests in ${sec.name}` : `module plays in ${sec.name}`,
        });
      });
      td.appendChild(b);
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
}

function paramDisplay(v, range) {
  const n = Number(v);
  if (!Number.isFinite(n)) return '0';
  const step = Math.abs(Number(range?.[2]) || 0);
  const decimals = step >= 1 ? 0 : Math.min(4, Math.max(0, Math.ceil(-Math.log10(step))));
  return String(Number(n.toFixed(decimals)));
}

function formTotalBars(m) {
  return Math.max(1, (m?.form || []).reduce((n, s) => n + Math.max(1, Math.round(Number(s.bars) || 0)), 0));
}

function renderAutomationPanel() {
  const box = $('rigAutoBox');
  if (!box) return;
  if (!model) {
    box.hidden = true;
    return;
  }
  const targets = rigParamTargets(model);
  if (!targets.length) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  const lanes = model.automation || [];
  const info = $('rigAutoInfo');
  if (info) info.textContent = lanes.length ? `${lanes.length} lane${lanes.length === 1 ? '' : 's'}` : 'no lanes';
  const labelOf = new Map(targets.map((t) => [t.target, t.label]));
  const used = new Set(lanes.map((l) => l.target));
  const sel = $('rigAutoTarget');
  const prevSel = sel?.value || '';
  if (sel) {
    sel.innerHTML = '';
    const groups = new Map();
    const nameOf = (t) => {
      if (t.kind === 'oscillator') return (model.oscillators || []).find((o) => o.id === t.id)?.name || t.id;
      return (model.modules || []).find((m) => m.id === t.id)?.name || t.id;
    };
    for (const t of targets) {
      if (used.has(t.target)) continue;
      const key = `${t.kind}:${t.id}`;
      if (!groups.has(key)) {
        const og = document.createElement('optgroup');
        og.label = `${t.kind === 'oscillator' ? 'Osc' : 'Module'} · ${nameOf(t)}`;
        groups.set(key, og);
        sel.appendChild(og);
      }
      const o = document.createElement('option');
      o.value = t.target;
      o.textContent = `${t.param} (${t.target})`;
      groups.get(key).appendChild(o);
    }
    const available = [...sel.options].some((o) => !o.disabled);
    if (!available) {
      const o = document.createElement('option');
      o.value = '';
      o.textContent = 'all parameters have lanes';
      o.disabled = true;
      sel.appendChild(o);
    } else if (prevSel && [...sel.options].some((o) => o.value === prevSel)) {
      sel.value = prevSel;
    }
  }
  const addBtn = $('rigAutoAdd');
  if (addBtn) addBtn.disabled = !sel || !sel.value;

  const root = $('rigAutoLanes');
  if (!root) return;
  root.innerHTML = '';
  if (!lanes.length) {
    const empty = document.createElement('div');
    empty.className = 'rig-auto-lanes-empty';
    empty.textContent = 'No automation yet — pick a parameter above and press + LANE.';
    root.appendChild(empty);
    return;
  }
  for (const lane of lanes) {
    const row = document.createElement('div');
    row.className = 'rig-auto-lane' + (lane.off ? ' off' : '');
    row.dataset.target = lane.target;
    const head = document.createElement('div');
    head.className = 'rig-auto-lane-head';
    const nm = document.createElement('b');
    nm.textContent = labelOf.get(lane.target) || lane.target;
    const tgt = document.createElement('span');
    tgt.className = 'rig-auto-tgt';
    tgt.textContent = `× ${lane.target}`;
    const mode = document.createElement('button');
    mode.type = 'button';
    mode.className = 'rig-btn';
    mode.textContent = lane.step ? 'step' : 'lin';
    mode.title = lane.step ? 'step/hold — click for linear interpolation' : 'linear — click for step/hold';
    mode.addEventListener('click', async () => {
      await commit((m) => setAutomationFlag(m, lane.target, 'step', !lane.step), {
        msg: `${labelOf.get(lane.target) || lane.target}: ${lane.step ? 'linear' : 'step'}`,
      });
    });
    const power = document.createElement('button');
    power.type = 'button';
    power.className = 'rig-btn';
    power.textContent = lane.off ? 'off' : 'on';
    power.title = lane.off ? 'automation off — click to enable' : 'automation on — click to disable';
    power.addEventListener('click', async () => {
      await commit((m) => setAutomationFlag(m, lane.target, 'off', !lane.off), {
        msg: `${labelOf.get(lane.target) || lane.target}: ${lane.off ? 'on' : 'off'}`,
      });
    });
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'rig-btn';
    del.textContent = '×';
    del.title = 'remove automation lane';
    del.addEventListener('click', async () => {
      if (!(await confirmAction({ title: 'Remove automation?', text: `Remove the automation lane for ${lane.target}?`, ok: 'Remove' }))) return;
      await commit((m) => removeAutomation(m, lane.target), { msg: `automation removed: ${lane.target}` });
    });
    head.append(nm, tgt, mode, power, del);
    row.appendChild(head);

    const pts = document.createElement('div');
    pts.className = 'rig-auto-pts';
    const updatePoints = async (next, msg) => {
      await commit((m) => setAutomationPoints(m, lane.target, next), { msg });
    };
    lane.points.forEach((pt, pi) => {
      const wrap = document.createElement('span');
      wrap.className = 'rig-auto-pt';
      const barInp = document.createElement('input');
      barInp.type = 'number';
      barInp.min = '0';
      barInp.step = '1';
      barInp.value = String(pt[0]);
      barInp.title = 'bar';
      barInp.setAttribute('aria-label', 'bar');
      barInp.addEventListener('change', () => {
        const v = Number(barInp.value);
        if (!Number.isFinite(v)) { render(); return; }
        const next = lane.points.map((p) => p.slice());
        next[pi][0] = v;
        updatePoints(next, `${lane.target}: bar ${v}`);
      });
      const valInp = document.createElement('input');
      valInp.type = 'number';
      valInp.step = 'any';
      valInp.className = 'rig-auto-val';
      valInp.value = String(pt[1]);
      valInp.title = 'multiplier';
      valInp.setAttribute('aria-label', 'multiplier');
      valInp.addEventListener('change', () => {
        const v = Number(valInp.value);
        if (!Number.isFinite(v)) { render(); return; }
        const next = lane.points.map((p) => p.slice());
        next[pi][1] = v;
        updatePoints(next, `${lane.target}: ×${v}`);
      });
      const delPt = document.createElement('button');
      delPt.type = 'button';
      delPt.textContent = '×';
      delPt.title = 'remove point';
      delPt.addEventListener('click', () => {
        const next = lane.points.map((p) => p.slice());
        next.splice(pi, 1);
        updatePoints(next, `${lane.target}: point removed`);
      });
      wrap.append(document.createTextNode('bar'), barInp, document.createTextNode('×'), valInp, delPt);
      pts.appendChild(wrap);
    });
    const addPt = document.createElement('button');
    addPt.type = 'button';
    addPt.className = 'rig-btn';
    addPt.textContent = '+ point';
    addPt.title = 'add an automation point';
    addPt.addEventListener('click', () => {
      const next = lane.points.map((p) => p.slice());
      const last = next[next.length - 1];
      const total = formTotalBars(model);
      const bar = last ? Math.min(total, Number(last[0]) + 1) : 0;
      const val = last ? Number(last[1]) : 1;
      next.push([bar, val]);
      updatePoints(next, `${lane.target}: point added`);
    });
    pts.appendChild(addPt);
    row.appendChild(pts);
    root.appendChild(row);
  }
}

function renderModuleSettings() {
  const box = $('rigModSettings');
  if (!box) return;
  const mod = (model?.modules || []).find((m) => m.id === selectedModId);
  if (!mod) {
    box.hidden = true;
    box.innerHTML = '';
    return;
  }
  box.hidden = false;
  box.innerHTML = '';
  const head = document.createElement('div');
  head.className = 'rig-ms-head';
  const title = document.createElement('b');
  title.textContent = `Settings · ${mod.name}`;
  const hint = document.createElement('span');
  hint.className = 'rig-ms-hint';
  hint.textContent = 'edit a section cell to override; carries right; × clears the override';
  const filter = document.createElement('input');
  filter.type = 'search';
  filter.className = 'rig-ms-filter';
  filter.placeholder = 'filter params';
  filter.value = modFilter;
  filter.setAttribute('aria-label', 'filter module parameters');
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'rig-btn';
  close.textContent = '×';
  close.title = 'close settings';
  close.addEventListener('click', () => { selectedModId = ''; render(); });
  head.append(title, hint, filter, close);
  box.appendChild(head);

  const wrap = document.createElement('div');
  wrap.className = 'rig-ms-wrap';
  const table = document.createElement('table');
  table.className = 'rig-ms';
  const thead = document.createElement('thead');
  const hr = document.createElement('tr');
  const pth = document.createElement('th');
  pth.textContent = 'param';
  pth.className = 'rig-ms-param';
  hr.appendChild(pth);
  const bth = document.createElement('th');
  bth.textContent = 'base';
  hr.appendChild(bth);
  model.form.forEach((sec) => {
    const th = document.createElement('th');
    th.textContent = `${sec.name} · ${sec.bars}b`;
    hr.appendChild(th);
  });
  thead.appendChild(hr);
  table.appendChild(thead);
  const tbody = document.createElement('tbody');
  const rows = [];
  for (const key of Object.keys(mod.params || {})) {
    const range = mod.ranges?.[key] || [0, 1, 0.01];
    const tr = document.createElement('tr');
    tr.dataset.param = key;
    const nameCell = document.createElement('th');
    nameCell.className = 'rig-ms-param';
    nameCell.textContent = key;
    tr.appendChild(nameCell);
    const baseCell = document.createElement('td');
    const baseInp = document.createElement('input');
    baseInp.type = 'number';
    baseInp.className = 'rig-ms-num';
    baseInp.step = String(range[2]);
    baseInp.value = paramDisplay(mod.params[key], range);
    baseInp.title = `base value for ${key}`;
    baseInp.addEventListener('change', async () => {
      const val = Number(baseInp.value);
      if (!Number.isFinite(val)) { render(); return; }
      await commit((m) => setModuleParam(m, mod.id, key, val), { msg: `${key}: base ${val}` });
    });
    baseCell.appendChild(baseInp);
    tr.appendChild(baseCell);
    model.form.forEach((sec, si) => {
      const td = document.createElement('td');
      const has = !!(sec.mods?.[mod.id] && Object.prototype.hasOwnProperty.call(sec.mods[mod.id], key));
      const eff = effectiveModuleParam(model, si, mod.id, key);
      const inp = document.createElement('input');
      inp.type = 'number';
      inp.className = 'rig-ms-num' + (has ? ' override' : ' inherited');
      inp.step = String(range[2]);
      inp.value = paramDisplay(eff, range);
      inp.title = has
        ? `override in ${sec.name} (${paramDisplay(eff, range)})`
        : `inherited (${paramDisplay(eff, range)}) — edit to override in ${sec.name}`;
      inp.addEventListener('change', async () => {
        const raw = inp.value.trim();
        if (raw === '') {
          await commit((m) => setModuleOverride(m, si, mod.id, key, undefined), { msg: `${key}: override cleared in ${sec.name}` });
          return;
        }
        const val = Number(raw);
        if (!Number.isFinite(val)) { render(); return; }
        await commit((m) => setModuleOverride(m, si, mod.id, key, val), { msg: `${key}: ${val} in ${sec.name}` });
      });
      td.appendChild(inp);
      if (has) {
        const clear = document.createElement('button');
        clear.type = 'button';
        clear.className = 'rig-ov-clear';
        clear.textContent = '×';
        clear.title = `clear override in ${sec.name}`;
        clear.addEventListener('click', async () => {
          await commit((m) => setModuleOverride(m, si, mod.id, key, undefined), { msg: `${key}: override cleared in ${sec.name}` });
        });
        td.appendChild(clear);
      }
      tr.appendChild(td);
    });
    if (modFilter && !key.toLowerCase().includes(modFilter.toLowerCase())) tr.hidden = true;
    rows.push(tr);
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  wrap.appendChild(table);
  box.appendChild(wrap);
  filter.addEventListener('input', () => {
    modFilter = filter.value;
    const q = modFilter.trim().toLowerCase();
    for (const tr of rows) tr.hidden = !!q && !tr.dataset.param.toLowerCase().includes(q);
  });
}

// ── hybrid native + overlay helpers ──────────────────────────────

function partPatternOptions(m) {
  return Object.keys(m.nativePatterns || {});
}

function sectionStartIn(m, idx) {
  let at = 0;
  for (let i = 0; i < idx && i < (m?.form || []).length; i++) at += Math.max(1, Number(m.form[i].bars) || 1);
  return at;
}

function selectSection(i, opts = {}) {
  if (!model?.form?.length) return;
  selectedSec = Math.max(0, Math.min(Number(i) || 0, model.form.length - 1));
  setTimelineSelection(selectedSec);
  if (opts.openPopup && model.hybrid && !model.overlayOnly) {
    hybridPopOpen = true;
    hybridPopIndex = selectedSec;
  } else if (hybridPopOpen) {
    hybridPopIndex = selectedSec;
  }
  render();
}

function selectVoice(key, inst) {
  selectedVoiceKey = String(key || '');
  render();
  if (inst) focusToneCard(inst);
}

function focusToneCard(inst) {
  if (!inst) return;
  const card = [...document.querySelectorAll('#tonelist .inst, #tonelist2 .inst, #tonelist3 .inst')]
    .find((el) => el.dataset.inst === inst);
  if (!card) return;
  const grp = card.closest('details.grp');
  if (grp) grp.open = true;
  card.open = true;
  card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function ensureHybridPop() {
  if (hybridPop) return hybridPop;
  hybridPop = document.createElement('div');
  hybridPop.id = 'hybridSectionPop';
  hybridPop.setAttribute('role', 'dialog');
  hybridPop.setAttribute('aria-label', 'section editor');
  hybridPop.innerHTML = `
    <div class="sp-head">
      <span class="sp-title" id="hybridSecTitle"></span>
      ${closeButtonHTML({ id: 'hybridPopClose', label: 'close section editor' })}
    </div>
    <div class="sp-body" id="hybridSecBody"></div>`;
  document.body.appendChild(hybridPop);
  hybridPop.querySelector('#hybridPopClose')?.addEventListener('click', closeHybridPop);
  document.addEventListener('pointerdown', (e) => {
    if (!hybridPop?.classList.contains('open')) return;
    if (e.target.closest?.('#hybridSectionPop, #timeline, #rigPanel')) return;
    closeHybridPop();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && hybridPop?.classList.contains('open')) {
      e.preventDefault();
      closeHybridPop();
    }
  });
  window.addEventListener('resize', positionHybridPop);
  window.addEventListener('scroll', positionHybridPop, true);
  $('timeline')?.addEventListener('toggle', (e) => {
    if (!e.target.open) closeHybridPop();
  });
  return hybridPop;
}

function closeHybridPop() {
  hybridPopOpen = false;
  hybridPop?.classList.remove('open');
}

function positionHybridPop() {
  if (!hybridPop?.classList.contains('open')) return;
  const target = document.querySelector('#tlSections .tl-block.sel')
    || document.querySelector('#rigMatrix .rig-colhead.on')
    || null;
  if (!target) return;
  const r = target.getBoundingClientRect();
  const w = hybridPop.offsetWidth || 380;
  const h = hybridPop.offsetHeight || 300;
  let left = Math.min(Math.max(8, r.left), window.innerWidth - w - 8);
  let top = r.bottom + 6;
  if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6);
  hybridPop.style.left = `${Math.round(left)}px`;
  hybridPop.style.top = `${Math.round(top)}px`;
}

function popRow(label, node) {
  const row = document.createElement('div');
  row.className = 'sp-row';
  const lab = document.createElement('label');
  lab.textContent = label;
  row.append(lab, node);
  return row;
}

function popSmallButton(text, title) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  if (title) b.title = title;
  return b;
}

function renderHybridPopup() {
  if (!hybridPopOpen || !model?.hybrid || model.overlayOnly) return;
  const pop = ensureHybridPop();
  const idx = Math.max(0, Math.min(hybridPopIndex >= 0 ? hybridPopIndex : selectedSec, model.form.length - 1));
  hybridPopIndex = idx;
  const sec = model.form[idx];
  if (!sec) { closeHybridPop(); return; }
  const start = sectionStartIn(model, idx);
  const title = pop.querySelector('#hybridSecTitle');
  if (title) title.textContent = `${sec.name} · bars ${start}–${start + sec.bars}`;
  const body = pop.querySelector('#hybridSecBody');
  if (!body) return;
  body.innerHTML = '';
  // meta: name, bars, order, actions
  const nameInp = document.createElement('input');
  nameInp.type = 'text';
  nameInp.value = sec.name;
  nameInp.maxLength = 28;
  nameInp.addEventListener('change', async () => {
    const val = nameInp.value.trim();
    if (!val) { nameInp.value = sec.name; return; }
    await commit((m) => setHybridSectionMeta(m, idx, { name: val }), { msg: `section renamed: ${val}` });
  });
  body.appendChild(popRow('name', nameInp));
  const barsInp = document.createElement('input');
  barsInp.type = 'number';
  barsInp.min = '1';
  barsInp.step = '1';
  barsInp.value = String(sec.bars);
  barsInp.addEventListener('change', async () => {
    const v = Math.round(Number(barsInp.value));
    if (!Number.isFinite(v) || v < 1) { barsInp.value = String(sec.bars); return; }
    await commit((m) => setHybridSectionMeta(m, idx, { bars: v }), { msg: `${sec.name}: ${v} bars` });
  });
  body.appendChild(popRow('bars', barsInp));

  const orderRow = document.createElement('div');
  orderRow.className = 'sp-row';
  const orderLab = document.createElement('label');
  orderLab.textContent = 'order';
  const up = popSmallButton('↑', 'move section earlier');
  const down = popSmallButton('↓', 'move section later');
  up.disabled = idx <= 0;
  down.disabled = idx >= model.form.length - 1;
  up.addEventListener('click', async () => {
    await commit((m) => moveHybridSection(m, idx, -1), { msg: `${sec.name} moved up` });
    hybridPopIndex = Math.max(0, idx - 1);
    selectedSec = hybridPopIndex;
    setTimelineSelection(selectedSec);
    render();
  });
  down.addEventListener('click', async () => {
    await commit((m) => moveHybridSection(m, idx, 1), { msg: `${sec.name} moved down` });
    hybridPopIndex = Math.min(model.form.length - 1, idx + 1);
    selectedSec = hybridPopIndex;
    setTimelineSelection(selectedSec);
    render();
  });
  const splitBtn = popSmallButton('split', 'split section in half (copies values/cells)');
  splitBtn.disabled = sec.bars < 2;
  splitBtn.addEventListener('click', async () => {
    let newIdx = idx;
    await commit((m) => { newIdx = splitHybridSection(m, idx); }, { msg: `${sec.name}: split` });
    if (newIdx >= 0) { hybridPopIndex = newIdx; selectedSec = newIdx; setTimelineSelection(newIdx); render(); }
  });
  const addBtn = popSmallButton('+ after', 'add a copy of this section after it');
  addBtn.addEventListener('click', async () => {
    let newIdx = idx;
    await commit((m) => { newIdx = addHybridSection(m, idx); }, { msg: 'section added' });
    if (newIdx >= 0) { hybridPopIndex = newIdx; selectedSec = newIdx; setTimelineSelection(newIdx); render(); }
  });
  const delBtn = popSmallButton('remove', 'remove this section');
  delBtn.className = 'sp-del';
  delBtn.disabled = model.form.length <= 1;
  delBtn.addEventListener('click', async () => {
    await commit((m) => removeHybridSection(m, idx), { msg: `${sec.name} removed` });
    selectedSec = Math.max(0, Math.min(idx, model.form.length - 1));
    setTimelineSelection(selectedSec);
    closeHybridPop();
    render();
  });
  orderRow.append(orderLab, up, down, splitBtn, addBtn);
  body.appendChild(orderRow);
  body.appendChild(delBtn);

  // pattern cells for editable native parts + overlay voices/modules
  const cellsHead = document.createElement('div');
  cellsHead.className = 'hsp-head';
  cellsHead.textContent = 'Patterns in this section';
  body.appendChild(cellsHead);
  const cellsWrap = document.createElement('div');
  cellsWrap.className = 'hsp-cells';
  for (const [partId, part] of Object.entries(model.parts || {})) {
    const row = document.createElement('div');
    row.className = 'hsp-cell-row';
    const lab = document.createElement('span');
    lab.className = 'hsp-cell-lab';
    lab.textContent = part.name || partId;
    const hasOverride = sec.cells && Object.prototype.hasOwnProperty.call(sec.cells, partId);
    const raw = hasOverride ? sec.cells[partId] : '';
    const value = raw === null ? REST_VALUE : (raw || '');
    const sel = document.createElement('select');
    const defOpt = document.createElement('option');
    defOpt.value = '';
    defOpt.textContent = part.pattern ? `inherit · ${part.pattern}` : 'inherit · —';
    sel.appendChild(defOpt);
    const restOpt = document.createElement('option');
    restOpt.value = REST_VALUE;
    restOpt.textContent = '— rest';
    sel.appendChild(restOpt);
    for (const pid of partPatternOptions(model)) {
      const o = document.createElement('option');
      o.value = pid;
      o.textContent = `override · ${pid}`;
      sel.appendChild(o);
    }
    sel.value = value;
    sel.addEventListener('change', async () => {
      let next;
      if (sel.value === '') next = undefined;
      else if (sel.value === REST_VALUE) next = null;
      else next = sel.value;
      await commit((m) => setPartCell(m, idx, partId, next), {
        msg: next === null ? `rest in ${sec.name}` : (next === undefined ? 'inherits default' : `pattern set in ${sec.name}`),
      });
    });
    const edit = popSmallButton('✎', 'edit pattern in the piano roll');
    edit.disabled = !effectivePartPattern(model, sec, partId);
    edit.addEventListener('click', () => {
      const effective = effectivePartPattern(model, sec, partId);
      if (effective) openPhraseByName(effective);
    });
    row.append(lab, sel, edit);
    cellsWrap.appendChild(row);
  }
  if (model.drums) {
    const drums = model.drums;
    const dkey = drums.id || 'drums';
    const row = document.createElement('div');
    row.className = 'hsp-cell-row';
    const lab = document.createElement('span');
    lab.className = 'hsp-cell-lab';
    lab.textContent = drums.name || 'Drum Machine';
    const hasOverride = sec.cells && Object.prototype.hasOwnProperty.call(sec.cells, dkey);
    const raw = hasOverride ? sec.cells[dkey] : '';
    const value = raw === null ? REST_VALUE : (raw || '');
    const sel = document.createElement('select');
    const defOpt = document.createElement('option');
    defOpt.value = '';
    defOpt.textContent = drums.defaultPattern ? `inherit · ${drums.defaultPattern}` : 'inherit · —';
    sel.appendChild(defOpt);
    const restOpt = document.createElement('option');
    restOpt.value = REST_VALUE;
    restOpt.textContent = '— rest';
    sel.appendChild(restOpt);
    for (const id of Object.keys(model.drumPatterns || {})) {
      const o = document.createElement('option');
      o.value = id;
      o.textContent = `override · ${drumPatternLabel(model, id)}`;
      sel.appendChild(o);
    }
    sel.value = value;
    sel.addEventListener('change', async () => {
      const next = sel.value === '' ? undefined : (sel.value === REST_VALUE ? null : sel.value);
      await commit((m) => setDrumCell(m, idx, next), {
        msg: next === null ? `rest in ${sec.name}` : (next === undefined ? 'inherits default' : `drum pattern set in ${sec.name}`),
      });
    });
    const effective = effectiveDrumPattern(model, sec);
    const edit = popSmallButton('▦', 'edit drum pattern in the step grid');
    edit.disabled = !effective;
    edit.addEventListener('click', () => { if (effective) openPhraseByName(effective); });
    row.append(lab, sel, edit);
    cellsWrap.appendChild(row);
  }
  for (const mod of model.modules || []) {
    const row = document.createElement('div');
    row.className = 'hsp-cell-row';
    const lab = document.createElement('span');
    lab.className = 'hsp-cell-lab';
    lab.textContent = mod.name;
    const on = effectiveModulePresence(model, sec, mod.id);
    const btn = popSmallButton(on ? 'ON' : '—', 'toggle module in this section');
    btn.className = 'hsp-presence' + (on ? ' on' : '');
    btn.addEventListener('click', async () => {
      await commit((m) => setModulePresence(m, idx, mod.id, !on), {
        msg: on ? `module rests in ${sec.name}` : `module plays in ${sec.name}`,
      });
    });
    row.append(lab, btn);
    cellsWrap.appendChild(row);
  }
  for (const osc of model.oscillators || []) {
    const lanes = oscLanes(osc);
    lanes.forEach((lane, li) => {
      const key = laneCellKey(osc.id, lane.id);
      const row = document.createElement('div');
      row.className = 'hsp-cell-row';
      const lab = document.createElement('span');
      lab.className = 'hsp-cell-lab';
      lab.textContent = `${osc.name}${lanes.length > 1 ? ` L${li + 1}` : ''}`;
      const hasOverride = sec.cells && Object.prototype.hasOwnProperty.call(sec.cells, key);
      const raw = hasOverride ? sec.cells[key] : '';
      const value = raw === null ? REST_VALUE : (raw || '');
      const sel = document.createElement('select');
      const defOpt = document.createElement('option');
      defOpt.value = '';
      defOpt.textContent = lane.defaultPattern ? `inherit · ${lane.defaultPattern}` : 'inherit · —';
      sel.appendChild(defOpt);
      const restOpt = document.createElement('option');
      restOpt.value = REST_VALUE;
      restOpt.textContent = '— rest';
      sel.appendChild(restOpt);
      for (const pid of Object.keys(model.patterns || {})) {
        const o = document.createElement('option');
        o.value = pid;
        o.textContent = `override · ${pid} · ${model.patterns[pid].name}`;
        sel.appendChild(o);
      }
      sel.value = value;
      sel.addEventListener('change', async () => {
        const val = sel.value;
        const next = val === '' ? undefined : (val === REST_VALUE ? null : val);
        await commit((m) => setLaneCell(m, idx, osc.id, lane.id, next), {
          msg: next === null ? `rest in ${sec.name}` : (next === undefined ? 'inherits default' : `pattern set in ${sec.name}`),
        });
      });
      const effective = effectivePattern(model, sec, osc, lane);
      const edit = popSmallButton('✎', 'edit pattern in the piano roll');
      edit.disabled = !effective;
      edit.addEventListener('click', () => { if (effective) openPhraseByName(effective, voiceCtx(osc)); });
      row.append(lab, sel, edit);
      cellsWrap.appendChild(row);
    });
  }
  if (cellsWrap.childElementCount) body.appendChild(cellsWrap);

  // native section values (gates / mix multipliers / switches)
  const valsHead = document.createElement('div');
  valsHead.className = 'hsp-head';
  valsHead.textContent = 'Native values';
  body.appendChild(valsHead);
  const valsWrap = document.createElement('div');
  valsWrap.className = 'sp-vals';
  for (const [key, raw] of Object.entries(sec.values || {})) {
    const row = document.createElement('div');
    row.className = 'sp-val';
    const lab = document.createElement('span');
    lab.textContent = `${key} ×`;
    lab.title = key;
    const inp = document.createElement('input');
    inp.type = 'number';
    inp.step = '0.01';
    inp.value = String(raw);
    inp.addEventListener('change', async () => {
      const v = Number(inp.value);
      if (!Number.isFinite(v)) { inp.value = String(raw); return; }
      await commit((m) => { m.form[idx].values[key] = v; }, { msg: `${key}: ${v} in ${sec.name}` });
    });
    const del = popSmallButton('×', 'remove value from this section');
    del.addEventListener('click', async () => {
      await commit((m) => { delete m.form[idx].values[key]; }, { msg: `${key} removed from ${sec.name}` });
    });
    row.append(lab, inp, del);
    valsWrap.appendChild(row);
  }
  const addRow = document.createElement('div');
  addRow.className = 'sp-add';
  const allKeys = new Set();
  for (const s of model.form) for (const k of Object.keys(s.values || {})) allKeys.add(k);
  for (const k of Object.keys(sec.values || {})) allKeys.add(k);
  const keySel = document.createElement('select');
  for (const k of allKeys) {
    const o = document.createElement('option');
    o.value = k;
    o.textContent = k;
    keySel.appendChild(o);
  }
  if (!allKeys.size) {
    const o = document.createElement('option');
    o.value = '';
    o.textContent = 'no native value keys';
    keySel.appendChild(o);
  }
  const valInp = document.createElement('input');
  valInp.type = 'number';
  valInp.step = '0.01';
  valInp.value = String(sec.values?.[keySel.value] ?? 1);
  keySel.addEventListener('change', () => { valInp.value = String(sec.values?.[keySel.value] ?? 1); });
  const addVal = popSmallButton('+', 'set this value in the section');
  addVal.addEventListener('click', async () => {
    const key = keySel.value;
    const v = Number(valInp.value);
    if (!key || !Number.isFinite(v)) return;
    await commit((m) => { m.form[idx].values[key] = v; }, { msg: `${key}: ${v} in ${sec.name}` });
  });
  addRow.append(keySel, valInp, addVal);
  valsWrap.appendChild(addRow);
  body.appendChild(valsWrap);

  pop.classList.add('open');
  requestAnimationFrame(positionHybridPop);
}

function openHybridSection(i) {
  if (!model?.hybrid || model.overlayOnly) return false;
  const idx = Math.max(0, Math.min(Number(i) || 0, model.form.length - 1));
  selectedSec = idx;
  hybridPopIndex = idx;
  hybridPopOpen = true;
  setTimelineSelection(idx);
  render();
  return true;
}

// ── Voices strip in TONE + hybrid sound-template rows ────────────

function renderVoiceStrip() {
  const strips = [...document.querySelectorAll('.voice-strip')];
  if (!strips.length) return;
  if (!model) {
    for (const s of strips) { s.hidden = true; s.innerHTML = ''; }
    return;
  }
  for (const strip of strips) {
    strip.hidden = false;
    strip.innerHTML = '';
    const cap = document.createElement('span');
    cap.className = 'voice-strip-cap';
    cap.textContent = 'Voices';
    strip.appendChild(cap);
    const entries = [];
    if (model.hybrid) {
      for (const [id, part] of Object.entries(model.parts || {})) {
        entries.push({
          key: `part:${id}`, label: part.name || id,
          badge: 'native', title: `${part.name || id} · ${part.inst || 'native'} · sound ${part.sound || '—'}`,
          inst: part.inst || '',
        });
      }
    }
    if (model.drums) {
      const firstInst = Object.keys(model.drums.instruments || {})[0] || '';
      entries.push({
        key: 'drums:drums',
        label: model.drums.name || 'Drum Machine',
        badge: 'drums',
        title: `${model.drums.name || 'Drum Machine'} · ${Object.keys(model.drums.instruments || {}).length} kit instruments · step-sequencer drum machine`,
        inst: firstInst ? `${DRUM_GROUP}.${firstInst}` : '',
      });
    }
    for (const osc of model.oscillators || []) {
      const preset = RIG_PRESETS[osc.preset] || RIG_PRESETS.acid;
      entries.push({
        key: `osc:${osc.id}`, label: osc.name,
        badge: preset.badge || 'native', title: `${osc.name} · ${preset.label}`,
        inst: `rig.${osc.id}`,
        panelOnly: !!preset.panelOnly,
      });
    }
    for (const mod of model.modules || []) {
      entries.push({ key: `mod:${mod.id}`, label: mod.name, badge: 'module', title: mod.name, inst: '' });
    }
    for (const ent of entries) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'voice-chip' + (selectedVoiceKey === ent.key ? ' sel' : '')
        + (ent.panelOnly ? ' panel-only' : '');
      b.dataset.voiceKey = ent.key;
      b.title = ent.title;
      const dot = document.createElement('i');
      dot.className = 'vc-dot';
      const nm = document.createElement('span');
      nm.className = 'vc-name';
      nm.textContent = ent.label;
      const bd = document.createElement('em');
      bd.className = `vc-badge ${ent.badge === 'panel' ? 'panel' : ''}`;
      bd.textContent = ent.badge;
      b.append(dot, nm, bd);
      b.addEventListener('click', () => selectVoice(ent.key, ent.inst));
      strip.appendChild(b);
    }
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'voice-add';
    add.textContent = '+';
    add.title = 'add oscillator';
    add.addEventListener('click', (e) => {
      e.preventDefault();
      closeModuleMenu();
      if (presetMenuOpen) { closePresetMenu(); return; }
      openPresetMenu(add);
    });
    strip.appendChild(add);
  }
}

function decorateHybridToneCards() {
  document.querySelectorAll('.hybrid-sound-row').forEach((el) => el.remove());
  if (!model?.hybrid || !Array.isArray(model.sounds) || !model.sounds.length) return;
  for (const [partId, part] of Object.entries(model.parts || {})) {
    if (!part.inst) continue;
    const card = [...document.querySelectorAll('#tonelist .inst, #tonelist2 .inst, #tonelist3 .inst')]
      .find((el) => el.dataset.inst === part.inst);
    if (!card) continue;
    const body = card.querySelector('.rows');
    if (!body) continue;
    const row = document.createElement('div');
    row.className = 'row is-select hybrid-sound-row';
    const lab = document.createElement('label');
    lab.textContent = 'sound';
    lab.title = 'sound template (SOUNDS) for this part — swaps the oscillator/voice, keeps pattern, cells, FX and mix';
    const sel = document.createElement('select');
    sel.className = 'param-select';
    sel.title = lab.title;
    for (const name of model.sounds) {
      const o = document.createElement('option');
      o.value = name;
      o.textContent = name;
      sel.appendChild(o);
    }
    if (part.sound && !model.sounds.includes(part.sound)) {
      const o = document.createElement('option');
      o.value = part.sound;
      o.textContent = part.sound;
      sel.appendChild(o);
    }
    sel.value = part.sound || model.sounds[0];
    sel.addEventListener('change', async () => {
      const val = sel.value;
      await commit((m) => setPartSound(m, partId, val), { msg: `${part.name || partId}: sound ${val}` });
    });
    row.append(lab, sel);
    body.prepend(row);
  }
}

function decorateDrumKitCards() {
  document.querySelectorAll('.drum-kit-row').forEach((el) => el.remove());
  if (!model?.drums) return;
  const kit = model.drums.instruments || {};
  for (const [instId, inst] of Object.entries(kit)) {
    const card = [...document.querySelectorAll('#tonelist .inst, #tonelist2 .inst, #tonelist3 .inst')]
      .find((el) => el.dataset.inst === `${DRUM_GROUP}.${instId}`);
    if (!card) continue;
    const body = card.querySelector('.rows');
    if (!body) continue;

    const soundRow = document.createElement('div');
    soundRow.className = 'row is-select hybrid-sound-row drum-kit-row';
    const soundLab = document.createElement('label');
    soundLab.textContent = 'sample';
    soundLab.title = 'drum sample name for this kit row';
    const soundSel = document.createElement('select');
    soundSel.className = 'param-select';
    soundSel.title = soundLab.title;
    const sounds = [...DRUM_SOUNDS];
    if (inst.sound && !sounds.includes(inst.sound)) sounds.push(inst.sound);
    for (const snd of sounds) {
      const o = document.createElement('option');
      o.value = snd;
      o.textContent = snd;
      soundSel.appendChild(o);
    }
    soundSel.value = inst.sound || sounds[0];
    soundSel.addEventListener('change', async () => {
      const val = soundSel.value;
      await commit((m) => setDrumInstrumentSound(m, instId, val), {
        msg: `${drumInstrumentLabel(instId, inst.name)}: sample ${val}`,
      });
    });
    soundRow.append(soundLab, soundSel);

    const bankRow = document.createElement('div');
    bankRow.className = 'row is-select hybrid-sound-row drum-kit-row';
    const bankLab = document.createElement('label');
    bankLab.textContent = 'bank';
    bankLab.title = 'drum machine bank (tidal-drum-machines name); empty = no bank';
    const bankSel = document.createElement('select');
    bankSel.className = 'param-select';
    bankSel.title = bankLab.title;
    const banks = ['', ...DRUM_BANKS];
    if (inst.bank && !banks.includes(inst.bank)) banks.push(inst.bank);
    for (const bank of banks) {
      const o = document.createElement('option');
      o.value = bank;
      o.textContent = bank || '— no bank';
      bankSel.appendChild(o);
    }
    bankSel.value = inst.bank || '';
    bankSel.addEventListener('change', async () => {
      const val = bankSel.value;
      await commit((m) => setDrumInstrumentBank(m, instId, val), {
        msg: `${drumInstrumentLabel(instId, inst.name)}: bank ${val || 'none'}`,
      });
    });
    bankRow.append(bankLab, bankSel);

    body.prepend(bankRow);
    body.prepend(soundRow);
  }
}

function render() {
  const panel = $('rigPanel');
  if (!panel) return;
  const cap = document.querySelector('#timeline .tl-cap');
  if (!model) {
    panel.hidden = true;
    panel.classList.remove('hybrid');
    document.documentElement.classList.remove('rig-track');
    document.querySelectorAll('.drum-kit-row').forEach((el) => el.remove());
    const addDrumsBtn = $('rigAddDrums');
    if (addDrumsBtn) addDrumsBtn.hidden = true;
    closeHybridPop();
    if (cap && cap.dataset.orig) {
      cap.textContent = cap.dataset.orig;
      delete cap.dataset.orig;
    }
    renderVoiceStrip();
    return;
  }
  const hybrid = !!model.hybrid;
  const overlayOnly = !!model.overlayOnly;
  panel.hidden = false;
  panel.classList.toggle('hybrid', hybrid);
  panel.classList.toggle('overlay-only', overlayOnly);
  if (hybrid) {
    document.documentElement.classList.remove('rig-track');
    if (cap && cap.dataset.orig) {
      cap.textContent = cap.dataset.orig;
      delete cap.dataset.orig;
    }
  } else {
    document.documentElement.classList.add('rig-track');
    if (cap) {
      if (!cap.dataset.orig) cap.dataset.orig = cap.textContent;
      cap.textContent = 'Transport';
    }
  }
  const addDrumsBtn = $('rigAddDrums');
  if (addDrumsBtn) addDrumsBtn.hidden = !!model.drums;
  const totalBars = model.form.reduce((n, s) => n + (Number(s.bars) || 0), 0);
  const modCount = (model.modules || []).length;
  const drumPats = Object.keys(model.drumPatterns || {}).length;
  const drumTag = model.drums ? ` · drums (${Object.keys(model.drums.instruments || {}).length})` : '';
  const info = $('rigInfo');
  if (info) {
    if (hybrid) {
      const partCount = Object.keys(model.parts || {}).length;
      const oscCount = (model.oscillators || []).length;
      const patCount = Object.keys(model.nativePatterns || {}).length + Object.keys(model.patterns || {}).length + drumPats;
      const ov = `${oscCount ? `${oscCount} overlay` : ''}${oscCount && modCount ? ' · ' : ''}${modCount ? `${modCount} module${modCount === 1 ? '' : 's'}` : ''}`;
      info.textContent = overlayOnly
        ? `overlay-only · ${ov || (model.drums ? 'drums' : 'empty')}${patCount ? ` · ${patCount} patterns` : ''} · ${model.form.length} sections · ${totalBars} bars`
        : `${partCount} parts${drumTag}${ov ? ` · ${ov}` : ''} · ${patCount} patterns · ${model.form.length} sections · ${totalBars} bars`;
    } else {
      info.textContent = `${model.oscillators.length} osc${drumTag}${modCount ? ` · ${modCount} module${modCount === 1 ? '' : 's'}` : ''} · ${Object.keys(model.patterns).length + drumPats} patterns · ${model.form.length} sections · ${totalBars} bars`;
    }
  }
  selectedSec = Math.max(0, Math.min(selectedSec, model.form.length - 1));
  if (selectedModId && !(model.modules || []).some((m) => m.id === selectedModId)) selectedModId = '';
  if (hybrid && !overlayOnly) {
    if (hybridPopOpen) renderHybridPopup();
  } else if (hybridPopOpen) {
    closeHybridPop();
  }
  if (!hybrid) renderSections();
  renderPatterns();
  renderMatrix();
  renderAutomationPanel();
  renderModuleSettings();
  renderVoiceStrip();
  decorateHybridToneCards();
  decorateDrumKitCards();
}

function refreshRigEditor() {
  if (!initDone) return;
  const src = sourceNow();
  const next = src ? (parseRig(src) || parseHybrid(src)) : null;
  model = next;
  if (model) {
    selectedSec = Math.max(0, Math.min(selectedSec, model.form.length - 1));
    if (model.hybrid) {
      const tl = Number(getSelectedTimeline());
      if (Number.isFinite(tl)) selectedSec = Math.max(0, Math.min(tl, model.form.length - 1));
      if (hybridPopOpen) hybridPopIndex = selectedSec;
    }
    if (selectedModId && !(model.modules || []).some((m) => m.id === selectedModId)) selectedModId = '';
  }
  render();
}

function initRigEditor(deps = {}) {
  if (typeof deps.getMirror === 'function') getMirror = deps.getMirror;
  if (typeof deps.status === 'function') onStatus = deps.status;
  if (typeof deps.getModuleCatalog === 'function') getModuleCatalog = deps.getModuleCatalog;
  if (typeof deps.setTimelineSelection === 'function') setTimelineSelection = deps.setTimelineSelection;
  if (typeof deps.getSelectedTimeline === 'function') getSelectedTimeline = deps.getSelectedTimeline;
  if (initDone) return;
  initDone = true;

  $('rigAddOsc')?.addEventListener('click', (e) => {
    e.preventDefault();
    closeModuleMenu();
    if (presetMenuOpen) { closePresetMenu(); return; }
    openPresetMenu($('rigAddOsc'));
  });
  $('rigAddMod')?.addEventListener('click', (e) => {
    e.preventDefault();
    closePresetMenu();
    if (moduleMenuOpen) { closeModuleMenu(); return; }
    openModuleMenu($('rigAddMod'));
  });
  $('rigAddDrums')?.addEventListener('click', async (e) => {
    e.preventDefault();
    closePresetMenu();
    closeModuleMenu();
    if (!model || model.drums) return;
    let created = null;
    await commit((m) => {
      addDrums(m);
      created = m.drums?.defaultPattern || null;
    }, { msg: 'drum machine added' });
    render();
    if (created) openPhraseByName(created);
  });
  document.addEventListener('pointerdown', (e) => {
    if (!presetMenuOpen && !moduleMenuOpen) return;
    if (e.target.closest?.('#rigPresetMenu, #rigAddOsc, #rigModuleMenu, #rigAddMod, #rigAddDrums')) return;
    closePresetMenu();
    closeModuleMenu();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closePresetMenu();
      closeModuleMenu();
    }
  });
  window.addEventListener('resize', () => { closePresetMenu(); closeModuleMenu(); });
  window.addEventListener('scroll', (e) => {
    // Scrolling inside an open picker must scroll the picker, not dismiss it.
    const t = e.target;
    if (t && typeof t.closest === 'function' && t.closest('.rig-menu')) return;
    closePresetMenu();
    closeModuleMenu();
  }, true);

  $('rigAddSec')?.addEventListener('click', async () => {
    let idx = -1;
    await commit((m) => { idx = m.hybrid ? addHybridSection(m, selectedSec) : addSection(m); }, { msg: 'section added' });
    if (idx >= 0) {
      selectedSec = idx;
      setTimelineSelection(idx);
      if (model?.hybrid && hybridPopOpen) hybridPopIndex = idx;
      render();
    }
  });
  $('rigAutoTarget')?.addEventListener('change', () => {
    const btn = $('rigAutoAdd');
    if (btn) btn.disabled = !$('rigAutoTarget')?.value;
  });
  $('rigAutoAdd')?.addEventListener('click', async () => {
    const target = $('rigAutoTarget')?.value;
    if (!target || !model) return;
    const total = formTotalBars(model);
    const mid = Math.max(1, Math.floor(total / 2));
    const label = rigParamTargets(model).find((t) => t.target === target)?.label || target;
    await commit((m) => addAutomation(m, target, [[0, 1], [mid, 2]]), {
      msg: `automation added: ${label}`,
    });
  });
  $('rigSecName')?.addEventListener('change', async (e) => {
    const val = e.target.value;
    await commit((m) => (m.hybrid ? setHybridSectionMeta(m, selectedSec, { name: val }) : setSectionMeta(m, selectedSec, { name: val })), { msg: 'section renamed' });
  });
  $('rigSecBars')?.addEventListener('change', async (e) => {
    const val = Number(e.target.value);
    await commit((m) => (m.hybrid ? setHybridSectionMeta(m, selectedSec, { bars: val }) : setSectionMeta(m, selectedSec, { bars: val })), { msg: 'section length changed' });
  });
  $('rigSecSplit')?.addEventListener('click', async () => {
    let idx = -1;
    await commit((m) => { idx = m.hybrid ? splitHybridSection(m, selectedSec) : splitSection(m, selectedSec); }, { msg: 'section split' });
    if (idx >= 0) { selectedSec = idx; setTimelineSelection(idx); render(); }
  });
  $('rigSecDel')?.addEventListener('click', async () => {
    const at = selectedSec;
    const name = model?.form?.[at]?.name || at + 1;
    if (!(await confirmAction({ title: 'Remove section?', text: `Remove section ${name}? Its content is dropped from the form.`, ok: 'Remove' }))) return;
    await commit((m) => (m.hybrid ? removeHybridSection(m, at) : removeSection(m, at)), { msg: 'section removed' });
    selectedSec = Math.max(0, Math.min(at, (model?.form.length || 1) - 1));
    setTimelineSelection(selectedSec);
    render();
  });

  // The pattern menu is created lazily on the panel; not used by core cells
  // but kept for future context actions.
  refreshRigEditor();
}

export { initRigEditor, refreshRigEditor, openHybridSection, selectSection };
