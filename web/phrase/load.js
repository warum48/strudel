import { PH_GROUP_DEFS, PH_STORE_KEY, S, phBarCount, phGroupOf, phLastByKind } from './state.js'
import { $ } from '/web/dom.js'


export function phEnsureDrumWorking() {
  if (!S.phSel || S.phSel.kind !== 'drums') { S.phDrum = null; return; }
  const barCount = Math.max(1, S.phSel.barCount || 1);
  const steps = Math.max(1, Math.min(64, S.phSel.steps || 16));
  S.phBarSteps = new Array(barCount).fill(steps);
  const rows = {};
  const orig = {};
  const labels = {};
  for (const id of S.phSel.ids || []) {
    labels[id] = S.phSel.rows?.[id]?.label || drumInstrumentLabel(id);
    orig[id] = Array.from({ length: barCount }, (_, b) => {
      const toks = (S.phSel.rows?.[id]?.bars?.[b]?.tokens || []).slice(0, steps);
      while (toks.length < steps) toks.push('~');
      return toks;
    });
    rows[id] = orig[id].map((t) => t.slice());
  }
  S.phDrum = { ids: (S.phSel.ids || []).slice(), labels, rows, orig };
  S.phWorkingBars = [];
  S.phExtraView = [];
  S.phKey = `${S.phSel.name}#drums`;
}

export function phEnsureWorking() {
  if (!S.phSel) { S.phWorkingBars = []; S.phExtraView = []; S.phBarSteps = []; S.phKey = ''; S.phDrum = null; return; }
  S.fn.curMode().ensureWorking();
}

export function phLoad(name) {
  const prevName = S.phSel?.name;
  S.phSel = S.phList.find((p) => p.name === name) || S.phSel;
  if (!S.phSel) { S.phWorkingBars = []; S.phBarSteps = []; S.phDrum = null; S.fn.phRenderGrid(); return; }
  phLastByKind[S.phSel.kind === 'drums' ? 'drums' : 'notes'] = S.phSel.name;
  try { localStorage.setItem(PH_STORE_KEY, S.phSel.name); } catch {}
  S.phWinStart = 0;
  S.phActiveBar = 0;
  S.phClipboard = null;
  S.phGenPair = { bar: -1, side: 'A', A: null, B: null };
  S.fn.curMode().load(name, prevName);
}

export function phPhraseMeta(p) {
  return S.fn.modeFor(p).meta(p);
}

export function phModeOf(p) {
  return S.fn.modeFor(p).id;
}

export function phSyncModes() {
  const wrap = $('phModes');
  if (!wrap) return;
  const has = {
    notes: S.phList.some((p) => phModeOf(p) === 'notes'),
    drums: S.phList.some((p) => phModeOf(p) === 'drums'),
  };
  wrap.querySelectorAll('[data-ph-mode]').forEach((b) => {
    const mode = b.dataset.phMode;
    b.classList.toggle('on', mode === S.phMode);
    b.disabled = !has[mode];
    b.title = has[mode] ? `show ${mode}` : `no ${mode} in this track`;
  });
}

export function phSetMode(mode) {
  const next = mode === 'drums' ? 'drums' : 'notes';
  if (next === S.phMode) return;
  S.phMode = next;
  try { localStorage.setItem('strudex:phraseMode', S.phMode); } catch {}
  phRebuildSelect();
  phSyncModes();
  S.fn.phRenderVoiceBadge();
}

export function phRebuildSelect() {
  const sel = $('phName');
  if (!sel) return;
  phSyncModes();
  const query = String($('phFilter')?.value || '').trim().toLowerCase();
  const matches = (p) => !query
    || p.name.toLowerCase().includes(query)
    || (p.reason || '').toLowerCase().includes(query);
  let items = S.phList.filter((p) => matches(p) && phModeOf(p) === S.phMode);
  if (!items.length && !query) {
    const other = S.phMode === 'drums' ? 'notes' : 'drums';
    if (S.phList.some((p) => phModeOf(p) === other)) {
      S.phMode = other;
      try { localStorage.setItem('strudex:phraseMode', S.phMode); } catch {}
      phSyncModes();
      items = S.phList.filter((p) => phModeOf(p) === other);
    }
  }
  sel.innerHTML = '';
  if (!items.length) {
    const o = document.createElement('option');
    o.textContent = S.phList.length ? `no ${S.phMode} phrases` : 'no phrases';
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
  if (S.phSel && items.some((p) => p.name === S.phSel.name)) {
    sel.value = S.phSel.name;
    return;
  }
  let want = phLastByKind[S.phMode];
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

export function normalizePhVoice(voice) {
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

export function phTick() {
  if (!$('phrasePop')?.classList.contains('open')) { S.phPlayRaf = 0; return; }
  S.phPlayRaf = requestAnimationFrame(phTick);
  const total = phBarCount();
  if (!total || !S.getPlaying()) {
    if (S.phPlayKey) {
      S.phPlayKey = '';
      for (const cell of document.querySelectorAll('#phBody .ph-play')) cell.classList.remove('ph-play');
    }
    return;
  }
  const now = Number(S.getMirror()?.repl?.scheduler?.now?.() ?? 0);
  const bar = ((Math.floor(now) % total) + total) % total;
  const steps = S.phBarSteps[bar] || 1;
  const step = Math.min(steps - 1, Math.floor((now - Math.floor(now)) * steps));
  const key = `${bar}:${step}`;
  if (key === S.phPlayKey) return;
  S.phPlayKey = key;
  for (const cell of document.querySelectorAll('#phBody .ph-play')) cell.classList.remove('ph-play');
  for (const cell of document.querySelectorAll(`#phBody [data-bar="${bar}"][data-step="${step}"]`)) {
    cell.classList.add('ph-play');
  }
}
