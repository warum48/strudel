// FORM panel: UI-first workflow for RIG tracks.
// Reads `const RIG` + phrase constants from the document, edits the model,
// compiles back to native Strudel and re-evaluates the track.
import { $ } from '/web/dom.js';
import {
  RIG_PRESETS,
  parseRig,
  compileRig,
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
import { openPhraseByName } from '/web/phrase.js';

let getMirror = () => null;
let onStatus = () => {};
let getModuleCatalog = () => [];
let model = null;
let selectedSec = 0;
let selectedModId = '';
let modFilter = '';
let presetMenuOpen = false;
let moduleMenuOpen = false;
let initDone = false;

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
  const fresh = parseRig(src);
  if (!fresh) return null;
  const result = mutator(fresh);
  const nextSrc = compileRig(fresh);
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
  const rect = anchor.getBoundingClientRect();
  const w = menu.offsetWidth || 260;
  const h = menu.offsetHeight || 260;
  menu.style.left = `${Math.max(8, Math.min(window.innerWidth - w - 8, rect.left))}px`;
  menu.style.top = `${Math.max(8, Math.min(window.innerHeight - h - 8, rect.bottom + 4))}px`;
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
  for (const preset of Object.values(RIG_PRESETS)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'rig-menu-item';
    b.dataset.preset = preset.key;
    const t = document.createElement('b');
    t.textContent = preset.label;
    const d = document.createElement('span');
    d.textContent = preset.desc;
    b.append(t, d);
    b.addEventListener('click', async () => {
      closePresetMenu();
      await commit((m) => addOscillator(m, preset.key), { msg: `added ${preset.label}` });
    });
    menu.appendChild(b);
  }
  menu.hidden = false;
  const rect = anchor.getBoundingClientRect();
  const w = menu.offsetWidth || 240;
  const h = menu.offsetHeight || 220;
  menu.style.left = `${Math.max(8, Math.min(window.innerWidth - w - 8, rect.left))}px`;
  menu.style.top = `${Math.max(8, Math.min(window.innerHeight - h - 8, rect.bottom + 4))}px`;
  presetMenuOpen = true;
}

function fillPatternSelect(sel, m, osc, currentValue, allowInherit, defaultPatternId = osc.defaultPattern) {
  sel.innerHTML = '';
  if (allowInherit) {
    const o = document.createElement('option');
    o.value = '';
    const def = defaultPatternId && m.patterns[defaultPatternId]
      ? `default · ${patternLabel(m, defaultPatternId)}`
      : 'default · —';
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
    o.textContent = `${id} · ${p.name}`;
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

function renderPatterns() {
  const wrap = $('rigPatterns');
  if (!wrap || !model) return;
  wrap.innerHTML = '';
  const label = document.createElement('span');
  label.className = 'rig-pats-cap';
  label.textContent = 'Patterns';
  wrap.appendChild(label);
  const pids = Object.keys(model.patterns || {});
  if (!pids.length) {
    const empty = document.createElement('span');
    empty.className = 'rig-empty';
    empty.textContent = 'no patterns — they appear when you add an oscillator';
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
    b.addEventListener('click', () => { selectedSec = i; render(); });
    th.appendChild(b);
    hr.appendChild(th);
  });
  thead.appendChild(hr);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  if (!model.oscillators.length && !(model.modules || []).length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = model.form.length + 1;
    td.className = 'rig-empty-cell';
    td.textContent = 'No oscillators or modules yet — press + OSCILLATOR or + MODULE to add one.';
    tr.appendChild(td);
    tbody.appendChild(tr);
  }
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
    lanesWrap.appendChild(addLaneBtn);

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
    polyRow.append(polySel, capLab, capInp);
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
          : `inherits default: ${lane.defaultPattern ? patternLabel(model, lane.defaultPattern) : '—'}`)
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

function render() {
  const panel = $('rigPanel');
  if (!panel) return;
  if (!model) {
    panel.hidden = true;
    document.documentElement.classList.remove('rig-track');
    const cap = document.querySelector('#timeline .tl-cap');
    if (cap && cap.dataset.orig) {
      cap.textContent = cap.dataset.orig;
      delete cap.dataset.orig;
    }
    return;
  }
  panel.hidden = false;
  document.documentElement.classList.add('rig-track');
  const cap = document.querySelector('#timeline .tl-cap');
  if (cap) {
    if (!cap.dataset.orig) cap.dataset.orig = cap.textContent;
    cap.textContent = 'Transport';
  }
  const totalBars = model.form.reduce((n, s) => n + (Number(s.bars) || 0), 0);
  const modCount = (model.modules || []).length;
  const info = $('rigInfo');
  if (info) {
    info.textContent = `${model.oscillators.length} osc${modCount ? ` · ${modCount} module${modCount === 1 ? '' : 's'}` : ''} · ${Object.keys(model.patterns).length} patterns · ${model.form.length} sections · ${totalBars} bars`;
  }
  selectedSec = Math.max(0, Math.min(selectedSec, model.form.length - 1));
  if (selectedModId && !(model.modules || []).some((m) => m.id === selectedModId)) selectedModId = '';
  renderSections();
  renderPatterns();
  renderMatrix();
  renderAutomationPanel();
  renderModuleSettings();
}

function refreshRigEditor() {
  if (!initDone) return;
  const src = sourceNow();
  const next = src ? parseRig(src) : null;
  model = next;
  if (model) {
    selectedSec = Math.max(0, Math.min(selectedSec, model.form.length - 1));
    if (selectedModId && !(model.modules || []).some((m) => m.id === selectedModId)) selectedModId = '';
  }
  render();
}

function initRigEditor(deps = {}) {
  if (typeof deps.getMirror === 'function') getMirror = deps.getMirror;
  if (typeof deps.status === 'function') onStatus = deps.status;
  if (typeof deps.getModuleCatalog === 'function') getModuleCatalog = deps.getModuleCatalog;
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
  document.addEventListener('pointerdown', (e) => {
    if (!presetMenuOpen && !moduleMenuOpen) return;
    if (e.target.closest?.('#rigPresetMenu, #rigAddOsc, #rigModuleMenu, #rigAddMod')) return;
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
  window.addEventListener('scroll', () => { closePresetMenu(); closeModuleMenu(); }, true);

  $('rigAddSec')?.addEventListener('click', async () => {
    let idx = -1;
    await commit((m) => { idx = addSection(m); }, { msg: 'section added' });
    if (idx >= 0) { selectedSec = idx; render(); }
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
    await commit((m) => setSectionMeta(m, selectedSec, { name: val }), { msg: 'section renamed' });
  });
  $('rigSecBars')?.addEventListener('change', async (e) => {
    const val = Number(e.target.value);
    await commit((m) => setSectionMeta(m, selectedSec, { bars: val }), { msg: 'section length changed' });
  });
  $('rigSecSplit')?.addEventListener('click', async () => {
    let idx = -1;
    await commit((m) => { idx = splitSection(m, selectedSec); }, { msg: 'section split' });
    if (idx >= 0) { selectedSec = idx; render(); }
  });
  $('rigSecDel')?.addEventListener('click', async () => {
    const at = selectedSec;
    await commit((m) => removeSection(m, at), { msg: 'section removed' });
    selectedSec = Math.max(0, Math.min(at, (model?.form.length || 1) - 1));
    render();
  });

  // The pattern menu is created lazily on the panel; not used by core cells
  // but kept for future context actions.
  refreshRigEditor();
}

export { initRigEditor, refreshRigEditor };
