// Saved tracks: a browser-local list, the same idea as strudel.cc's
// PatternsTab but stored in one localStorage key instead of nanostores.
import { $ } from '/web/dom.js';

const KEY = 'strudex:saved-tracks';

let entries = [];
let selectedId = '';

function readAll() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries));
  } catch (err) {
    throw new Error(`localStorage is full or blocked: ${err.message}`);
  }
}

const uid = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

function headerLineOf(code) {
  for (const raw of String(code).split('\n').slice(0, 12)) {
    const line = raw.replace(/^\/\/\s?/, '').trim();
    // Skip blank lines and box-drawing rules (`// ═══════`).
    if (!line || !/[A-Za-z0-9\u0400-\u04FF]/.test(line) || /^[═=\-*_~#\s]+$/.test(line)) continue;
    return line;
  }
  return '';
}
function titleOf(code, fallback = 'untitled') {
  const line = headerLineOf(code);
  const parts = line.split('·').map((v) => v.trim()).filter(Boolean);
  const hasStrudel = parts.some((v) => /^strudel/i.test(v));
  // Production: STYLE · TITLE → parts[1]. Ambient: TITLE · STYLE · Strudel → parts[0].
  const title = hasStrudel ? parts[0] : parts[1] ?? parts[0];
  return (title || line || fallback).slice(0, 90);
}

const stamp = (entry) => {
  const d = new Date(entry.at || Date.now());
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString();
};

function selected() {
  return entries.find((e) => e.id === selectedId) ?? null;
}

function render() {
  const list = $('savedList');
  if (!list) return;
  list.replaceChildren();
  const q = ($('savedSearch')?.value ?? '').trim().toLowerCase();
  const visible = entries.filter((e) => !q || `${e.title} ${e.code}`.toLowerCase().includes(q));
  if (!visible.length) {
    const empty = document.createElement('div');
    empty.className = 'am-empty';
    empty.textContent = entries.length ? 'no matching tracks' : 'no saved tracks yet - press SAVE';
    list.appendChild(empty);
    return;
  }
  for (const entry of [...visible].reverse()) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'am-track' + (entry.id === selectedId ? ' on' : '');
    row.dataset.id = entry.id;
    const label = document.createElement('span');
    label.textContent = entry.title || 'unnamed';
    const when = document.createElement('small');
    when.textContent = stamp(entry);
    row.append(label, when);
    list.appendChild(row);
  }
}

function say(bridge, text, err) {
  const note = $('savedStatus');
  if (note) note.textContent = text;
  bridge?.status?.(text, err);
}

export function initSavedTracks(bridge) {
  entries = readAll();
  render();

  $('savedSearch')?.addEventListener('input', render);

  $('savedList')?.addEventListener('click', async (e) => {
    const row = e.target.closest('.am-track');
    if (!row) return;
    const entry = entries.find((x) => x.id === row.dataset.id);
    if (!entry) return;
    selectedId = entry.id;
    render();
    try {
      await bridge.setCode(entry.code, entry.title);
      say(bridge, `loaded: ${entry.title}`);
    } catch (err) {
      say(bridge, `could not load track: ${err.message}`, true);
    }
  });

  $('savedSave')?.addEventListener('click', () => {
    const code = bridge?.getCode?.() ?? '';
    if (!code.trim()) {
      say(bridge, 'nothing to save - load a track first', true);
      return;
    }
    const title = ($('savedTitle')?.value ?? '').trim() || titleOf(code, bridge?.getTrack?.() ?? 'untitled');
    const entry = { id: uid(), title, code, at: Date.now() };
    // TODO(ui): also store flyout geometry + per-instrument TONE prefs with the entry.
    entries.push(entry);
    selectedId = entry.id;
    try {
      persist();
      render();
      if ($('savedTitle')) $('savedTitle').value = '';
      say(bridge, `saved: ${title}`);
    } catch (err) {
      entries.pop();
      selectedId = '';
      say(bridge, err.message, true);
    }
  });

  $('savedDup')?.addEventListener('click', () => {
    const src = selected();
    if (!src) return say(bridge, 'select a track first', true);
    const copy = { ...src, id: uid(), title: `${src.title} copy`, at: Date.now() };
    entries.push(copy);
    selectedId = copy.id;
    persist();
    render();
    say(bridge, `duplicated: ${copy.title}`);
  });

  $('savedDelete')?.addEventListener('click', () => {
    const src = selected();
    if (!src) return say(bridge, 'select a track first', true);
    entries = entries.filter((e) => e.id !== src.id);
    selectedId = '';
    persist();
    render();
    say(bridge, `deleted: ${src.title}`);
  });

  $('savedClear')?.addEventListener('click', () => {
    if (!entries.length) return;
    if (!confirm(`Delete all ${entries.length} saved tracks?`)) return;
    entries = [];
    selectedId = '';
    persist();
    render();
    say(bridge, 'all saved tracks deleted');
  });

  $('savedExport')?.addEventListener('click', () => {
    if (!entries.length) return say(bridge, 'nothing to export', true);
    const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `strudex_tracks_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    say(bridge, `exported ${entries.length} track(s)`);
  });

  $('savedImport')?.addEventListener('click', () => $('savedFile')?.click());
  $('savedFile')?.addEventListener('change', async (e) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = '';
    if (!files.length) return;
    let added = 0;
    for (const file of files) {
      const text = await file.text();
      if (file.type === 'application/json' || /\.json$/i.test(file.name)) {
        let parsed;
        try { parsed = JSON.parse(text); } catch { continue; }
        const incoming = Array.isArray(parsed) ? parsed : Object.values(parsed ?? {});
        for (const item of incoming) {
          if (!item || typeof item.code !== 'string') continue;
          entries.push({
            id: uid(),
            title: item.title || titleOf(item.code, file.name),
            code: item.code,
            at: Number(item.at) || Date.now(),
          });
          added++;
        }
      } else {
        entries.push({ id: uid(), title: titleOf(text, file.name), code: text, at: Date.now() });
        added++;
      }
    }
    persist();
    render();
    say(bridge, `imported ${added} track(s)`);
  });
}
