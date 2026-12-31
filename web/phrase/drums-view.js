import { S, phBarCount, phStepsText, phWinIndices, phWinStartMax } from './state.js'
import { $ } from '/web/dom.js'
import { DRUM_VEL_MAX, drumInstrumentLabel, drumNextToken, drumTokenBase, drumTokenVelocity, drumTokenWithVelocity } from '/web/drum-model.js'
import { attachRoundKnob } from '/web/round-knob.js'


export function phDrumCellData(btn) {
  const inst = btn?.dataset?.drumInst;
  const bar = Number(btn?.dataset?.bar);
  const step = Number(btn?.dataset?.step);
  if (!inst || !Number.isFinite(bar) || !Number.isFinite(step)) return null;
  return { inst, bar, step };
}

export function phDrumTokenAt(inst, bar, step) {
  return S.phDrum?.rows?.[inst]?.[bar]?.[step] ?? '~';
}

export function phDrumSetToken(inst, bar, step, token) {
  const row = S.phDrum?.rows?.[inst]?.[bar];
  if (!row || step < 0 || step >= row.length) return false;
  row[step] = token;
  return true;
}

export function phDrumTokenClass(tok) {
  const base = drumTokenBase(tok);
  if (base === 'x') return ' on';
  if (base === 'X') return ' accent';
  if (base === 'o') return ' drum-ghost';
  return '';
}

export function phDrumSyncBtn(btn, tok) {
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
  const label = S.phDrum?.labels?.[data.inst] || data.inst;
  const state = base === '~' ? 'empty' : base === 'X' ? 'accent' : base === 'o' ? 'ghost' : 'hit';
  const velTxt = base === '~' ? '' : ` · vol ${vel.toFixed(2)}`;
  btn.title = `${label} · bar ${data.bar + 1} step ${data.step + 1} · ${state}${velTxt} — click toggle · shift-click accent/ghost · drag top edge for volume`;
  btn.setAttribute('aria-label', `${state} ${label} bar ${data.bar + 1} step ${data.step + 1}${velTxt}`);
}

// True when the pointer is on the top edge of the coloured hit block — the
// grab zone for the Korg-Gadget style volume drag.

export function phDrumNearBlockTop(btn, tok, clientY) {
  const r = btn?.getBoundingClientRect?.();
  if (!r || !r.height) return false;
  const frac = Math.max(0, Math.min(1, drumTokenVelocity(tok) / DRUM_VEL_MAX));
  const blockTop = r.bottom - r.height * frac;
  const grab = Math.max(4, Math.min(8, r.height * 0.3));
  return clientY >= blockTop - 4 && clientY <= blockTop + grab;
}

export function phDrumActivate(btn, e) {
  if (!S.phDrum || !S.phSel) return;
  const data = phDrumCellData(btn);
  if (!data) return;
  e?.preventDefault?.();
  const shift = !!(e?.shiftKey || e?.metaKey || e?.ctrlKey || e?.altKey);
  const cur = phDrumTokenAt(data.inst, data.bar, data.step);
  const next = drumNextToken(cur, shift);
  S.phActiveBar = data.bar;
  S.fn.phPushUndo();
  if (!phDrumSetToken(data.inst, data.bar, data.step, next)) {
    S.phUndoStack.pop();
    return;
  }
  S.fn.phSaveDraft();
  phDrumSyncBtn(btn, next);
  S.fn.phSetStatus('unsaved — Apply to code');
  S.fn.phUpdateBarTools();
}

export function phDrumDragMove(e) {
  if (!S.phDrumDrag) return;
  if (S.phDrumDrag.mode === 'velocity') {
    const d = S.phDrumDrag;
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
    S.fn.phSaveDraft();
    S.fn.phSetStatus(`vel ${drumTokenVelocity(tok).toFixed(2)} — Apply to code`);
    return;
  }
  const el = document.elementFromPoint(e.clientX, e.clientY);
  const btn = el?.closest?.('.drum-cell');
  if (!btn) return;
  const data = phDrumCellData(btn);
  if (!data) return;
  const key = `${data.inst}:${data.bar}:${data.step}`;
  if (S.phDrumDrag.seen.has(key)) return;
  S.phDrumDrag.seen.add(key);
  if (!phDrumSetToken(data.inst, data.bar, data.step, S.phDrumDrag.mode)) return;
  S.phDrumDrag.changed = true;
  phDrumSyncBtn(btn, S.phDrumDrag.mode);
  S.fn.phSaveDraft();
  S.fn.phSetStatus('unsaved — Apply to code');
}

export function phDrumDragUp() {
  if (!S.phDrumDrag) return;
  window.removeEventListener('pointermove', S.fn.phPointerMove);
  const changed = S.phDrumDrag.changed;
  for (const cell of document.querySelectorAll('#phBody .drum-cell.vel-drag')) cell.classList.remove('vel-drag');
  S.phDrumDrag = null;
  if (changed) S.fn.phSaveDraft();
  else S.phUndoStack.pop();
  S.fn.phUpdateBarTools();
}

export function phRenderDrumGrid() {
  const body = $('phBody');
  if (!body) return;
  if (!S.phDrum) S.fn.phEnsureDrumWorking();
  if (!S.phDrum) return;
  const keptScroll = body.scrollTop;
  const octWrap = document.querySelector('#phrasePop .ph-oct');
  if (octWrap) octWrap.hidden = true;
  S.phWinStart = Math.min(Math.max(0, S.phWinStart), phWinStartMax());
  const vis = phWinIndices();
  if (vis.length && !vis.includes(S.phActiveBar)) S.phActiveBar = vis[0];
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
    th.colSpan = S.phBarSteps[b] || 1;
    th.dataset.bar = String(b);
    th.title = `select bar ${b + 1}`;
    th.textContent = String(b + 1);
    barRow.appendChild(th);
  }
  thead.appendChild(barRow);

  const stepRow = document.createElement('tr');
  stepRow.className = 'ph-steps';
  for (const b of vis) {
    const steps = S.phBarSteps[b] || 1;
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
  for (const id of S.phDrum.ids) {
    const tr = document.createElement('tr');
    const key = document.createElement('td');
    key.className = 'ph-key drum-key';
    key.dataset.drumInst = id;
    const keyName = document.createElement('span');
    keyName.className = 'drum-key-name';
    keyName.textContent = S.phDrum.labels[id] || drumInstrumentLabel(id);
    const keyCaret = document.createElement('span');
    keyCaret.className = 'drum-key-caret';
    keyCaret.textContent = '▾';
    const vol = S.phGetVol(id);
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
        title: `${S.phDrum.labels[id] || drumInstrumentLabel(id)} volume`,
      });
      holder.appendChild(rk.el);
      key.append(keyName, keyCaret, holder);
    } else key.append(keyName, keyCaret);
    key.title = `${id} — click to switch drum sound`;
    tr.appendChild(key);
    for (const b of vis) {
      const steps = S.phBarSteps[b] || 1;
      const row = S.phDrum.rows[id]?.[b] || [];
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
  $('phHint').textContent = `${S.phSel.name} · drum machine · ${S.phDrum.ids.length} instruments · ${phBarCount()} bar${phBarCount() === 1 ? '' : 's'} · ${phStepsText()} · click hit · shift-click accent/ghost · drag top edge for volume · click drum name to switch sound`;
  $('phApply').disabled = false;
  S.fn.phPlace();
  S.fn.phUpdatePager();
  S.fn.phUpdateBarTools();
}
