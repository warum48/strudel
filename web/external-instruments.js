// External complex instruments: import a complex-instrument JS module from
// pasted code, a URL or a local .js file. The source is stored in this browser
// and re-registered on boot; Apply adds it to ADD COMPLEX INSTRUMENT.
//
// Module contract (same shape as web/<name>.js):
//   export const INSTRUMENT = { call, title, group, inst } // optional
//   export function make<Name>({ core, mini }) { ... return helper }
// The returned helper exposes `.params = [{ key, def, min, max, step }, ...]`.

import { $ } from './dom.js';
import { confirmAction } from './ui-kit.js';

export const EXTERNAL_KEY = 'strudex:external-instruments';

const IDENT_RE = /^[A-Za-z_$][\w$]*$/;
const SEG_RE = /^[A-Za-z0-9_$-]+$/;
const RESERVED = new Set([
  'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger', 'default', 'delete', 'do',
  'else', 'enum', 'export', 'extends', 'false', 'finally', 'for', 'function', 'if', 'import', 'in',
  'instanceof', 'let', 'new', 'null', 'return', 'static', 'super', 'switch', 'this', 'throw', 'true',
  'try', 'typeof', 'var', 'void', 'while', 'with', 'yield', 'await',
]);

export function isValidCallName(name) {
  return typeof name === 'string' && IDENT_RE.test(name) && !RESERVED.has(name);
}

const isPathBase = (v) => typeof v === 'string' && /^[a-z][a-z0-9+.-]*:/i.test(v);

function resolveSpecifier(spec, baseUrl) {
  const pseudo = 'https://strudel.local';
  const base = !baseUrl
    ? `${pseudo}/web/`
    : isPathBase(baseUrl)
      ? baseUrl
      : `${pseudo}${String(baseUrl).startsWith('/') ? '' : '/'}${baseUrl}`;
  let u;
  try {
    u = new URL(spec, base);
  } catch {
    return spec;
  }
  if (!baseUrl || !isPathBase(baseUrl)) return u.pathname + u.search + u.hash;
  return u.href;
}

// Rewrite relative import/export specifiers in a module so it can be imported
// from a blob: URL. A URL base resolves against that file; pasted code and local
// files resolve against the studio's /web/ directory (where the built-in helpers
// live). Comments and ordinary strings are skipped.
export function rewriteModuleImports(source, { baseUrl } = {}) {
  const src = String(source);
  const n = src.length;
  const isImportString = (pos) => {
    const pre = src.slice(Math.max(0, pos - 200), pos);
    return /(?:^|[^\w$])(?:from|import)\s*\(\s*$/.test(pre)
      || /(?:^|[^\w$])(?:from|import)\s+$/.test(pre);
  };
  let out = '';
  let i = 0;
  while (i < n) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') {
      const e = src.indexOf('\n', i);
      const end = e < 0 ? n : e + 1;
      out += src.slice(i, end);
      i = end;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      const e = src.indexOf('*/', i + 2);
      const end = e < 0 ? n : e + 2;
      out += src.slice(i, end);
      i = end;
      continue;
    }
    if (c === "'" || c === '"') {
      let j = i + 1;
      while (j < n) {
        if (src[j] === '\\') { j += 2; continue; }
        if (src[j] === c) break;
        j++;
      }
      const end = Math.min(n, j + 1);
      const content = src.slice(i + 1, j);
      if (content.startsWith('.') && isImportString(i)) {
        out += c + resolveSpecifier(content, baseUrl) + c;
      } else {
        out += src.slice(i, end);
      }
      i = end;
      continue;
    }
    if (c === '`') {
      let j = i + 1;
      while (j < n) {
        if (src[j] === '\\') { j += 2; continue; }
        if (src[j] === '`') break;
        j++;
      }
      const end = Math.min(n, j + 1);
      out += src.slice(i, end);
      i = end;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

// Dynamic import of module source. Browser: blob: URL; Node (tests): data: URL,
// because Node's ESM loader does not implement blob: imports.
export async function loadModuleSource(source, { baseUrl } = {}) {
  const code = rewriteModuleImports(source, { baseUrl });
  const useBlob = typeof document !== 'undefined' && typeof URL?.createObjectURL === 'function'
    && typeof Blob === 'function';
  let url;
  if (useBlob) {
    url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
  } else {
    const bytes = new TextEncoder().encode(code);
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    url = `data:text/javascript;base64,${btoa(bin)}`;
  }
  try {
    return await import(url);
  } finally {
    if (url.startsWith('blob:')) URL.revokeObjectURL(url);
  }
}

const lowerFirst = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);

function humanize(call) {
  return String(call)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function camelFromHint(hint) {
  const base = String(hint || '')
    .split(/[\\/]/)
    .pop()
    .replace(/\?.*$/, '')
    .replace(/\.[A-Za-z0-9]+$/, '');
  const parts = base.split(/[^A-Za-z0-9_$]+/).filter(Boolean);
  if (!parts.length) return '';
  const joined = parts[0] + parts.slice(1).map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('');
  return IDENT_RE.test(joined) ? joined : '';
}

const GENERIC_FN_NAMES = new Set(['', 'default', 'anonymous', 'fn', 'func', 'helper', 'factory', 'instrument', 'result', 'out']);

export function resolveExternalInstrument(ns, { core, mini, wa, nameHint = '' } = {}) {
  const mod = ns && typeof ns === 'object' ? ns : {};
  const meta = mod.INSTRUMENT && typeof mod.INSTRUMENT === 'object' ? mod.INSTRUMENT : {};
  const fns = Object.entries(mod).filter(([k, v]) => k !== 'INSTRUMENT' && typeof v === 'function');
  if (!fns.length) throw new Error('external module must export a make* factory function');

  const priority = [];
  const seen = new Set();
  const add = (list) => {
    for (const item of list) {
      if (seen.has(item[0])) continue;
      seen.add(item[0]);
      priority.push(item);
    }
  };
  if (typeof meta.export === 'string') add(fns.filter(([k]) => k === meta.export));
  add(fns.filter(([k]) => /^(?:make|create|build)(?=[A-Z_])/.test(k)));
  add(fns.filter(([k]) => /^(?:make|create|build)$/.test(k)));
  add(fns.filter(([k]) => k === 'default'));
  add(fns);

  const paramExports = Object.entries(mod)
    .filter(([k, v]) => /_PARAMS$/i.test(k) && Array.isArray(v) && v.length);

  const fallbackParams = (exportKey) => {
    const suffix = exportKey.replace(/^(?:make|create|build)/i, '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    const match = paramExports.find(([k]) => k.replace(/_PARAMS$/i, '').replace(/[^A-Za-z0-9]/g, '').toUpperCase() === suffix);
    return match || (paramExports.length === 1 ? paramExports[0] : null);
  };

  let fn = null;
  let exportKey = '';
  for (const [key, factory] of priority) {
    let result;
    try {
      result = factory({ core, mini, wa });
    } catch {
      continue;
    }
    if (typeof result !== 'function') continue;
    let params = Array.isArray(result.params) ? result.params : null;
    if (!params?.length) {
      const fallback = fallbackParams(key);
      if (fallback) {
        params = fallback[1];
        result.params = params;
      }
    }
    if (!Array.isArray(params) || !params.length) continue;
    fn = result;
    exportKey = key;
    break;
  }
  if (!fn) throw new Error('external module must export a make* factory returning a helper with .params');

  const rawParams = fn.params;
  const params = [];
  const paramKeys = new Set();
  for (const p of rawParams) {
    if (!p || typeof p !== 'object' || typeof p.key !== 'string' || !IDENT_RE.test(p.key)) continue;
    if (paramKeys.has(p.key)) continue;
    paramKeys.add(p.key);
    params.push(p);
  }
  if (!params.length) throw new Error('external instrument .params needs at least one slider with a valid key');

  const own = (obj, key) => (Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : undefined);

  let call = '';
  const ownCall = own(fn, 'call');
  if (meta.call || (typeof ownCall === 'string' && ownCall)) call = String(meta.call || ownCall);
  else if (exportKey && exportKey !== 'default') {
    const stripped = exportKey.replace(/^(?:make|create|build)(?=[A-Z_])/, '');
    const candidate = lowerFirst(stripped);
    if (isValidCallName(candidate)) call = candidate;
  }
  if (!call && exportKey === 'default' && !GENERIC_FN_NAMES.has(fn.name)) {
    if (isValidCallName(fn.name)) call = fn.name;
  }
  if (!call) call = camelFromHint(nameHint);
  if (!call && !GENERIC_FN_NAMES.has(fn.name) && isValidCallName(fn.name)) call = fn.name;
  if (!call) call = 'instrument';
  if (!isValidCallName(call)) throw new Error(`invalid instrument call name "${call}" — use a valid JS identifier`);

  const groupRaw = String(meta.group ?? own(fn, 'group') ?? call);
  const instRaw = String(meta.inst ?? own(fn, 'inst') ?? 'main');
  const group = SEG_RE.test(groupRaw) ? groupRaw : call;
  const inst = SEG_RE.test(instRaw) ? instRaw : 'main';
  const titleRaw = meta.title ?? mod.TITLE ?? own(fn, 'title');
  const title = typeof titleRaw === 'string' && titleRaw.trim() ? titleRaw.trim() : humanize(call);

  return { fn, call, title, group, inst, params, meta, exportKey };
}

const numOr = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);

export function buildExternalInstrumentBlock({ params, call, group, inst }) {
  const lines = [`$: ${call}({`, `  label: '${group}.${inst}',`];
  for (const p of params || []) {
    const def = numOr(p.def ?? p.default, 0);
    const min = numOr(p.min, Math.min(0, def));
    const max = numOr(p.max, Math.max(1, def));
    const step = Math.abs(numOr(p.step, 0.01)) || 0.01;
    lines.push(`  ${p.key}: slider(${def}, ${min}, ${max}, ${step}),`);
  }
  lines.push('})');
  return lines.join('\n');
}

export function normalizeExternalUrl(raw, baseHref = 'https://strudel.local/') {
  const s = String(raw || '').trim();
  const u = new URL(s, baseHref);
  if (/^github\.com$/i.test(u.hostname)) {
    const parts = u.pathname.split('/').filter(Boolean);
    if (parts.length >= 5 && parts[2] === 'blob') {
      const [user, repo, , ...rest] = parts;
      return `https://raw.githubusercontent.com/${user}/${repo}/${rest.join('/')}`;
    }
  }
  return u.href;
}

function readEntries() {
  try {
    const raw = JSON.parse(localStorage.getItem(EXTERNAL_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter((e) => e && typeof e === 'object' && typeof e.code === 'string'
      && typeof e.call === 'string' && isValidCallName(e.call));
  } catch {
    return [];
  }
}

function persistEntries(list) {
  localStorage.setItem(EXTERNAL_KEY, JSON.stringify(list));
}

const sourceLabel = (e) => (e.source === 'url' ? 'URL' : e.source === 'file' ? 'file' : 'code');

function isSingleUrl(text) {
  if (!text || /\s/.test(text)) return false;
  return /^(?:https?:\/\/|\/|\.\.?\/)\S+$/i.test(text);
}

const baseNameOf = (url) => {
  try {
    const u = new URL(url);
    return u.pathname.split('/').filter(Boolean).pop() || 'instrument.js';
  } catch {
    return String(url).split('/').pop() || 'instrument.js';
  }
};

async function fetchSource(url) {
  let res;
  try {
    res = await fetch(url);
  } catch (err) {
    throw new Error(`could not fetch URL (the server must allow CORS): ${err.message}`);
  }
  if (!res.ok) throw new Error(`could not fetch URL: HTTP ${res.status}`);
  const text = await res.text();
  if (!text.trim()) throw new Error('URL returned an empty file');
  return text;
}

export function initExternalInstruments({ core, mini, wa, register, unregister }) {
  let entries = readEntries();
  let failed = new Set();
  let busy = false;
  let fileHint = '';

  const codeEl = $('extInstCode');
  const urlEl = $('extInstUrl');
  const fileEl = $('extInstFile');
  const fileBtn = $('extInstFileBtn');
  const applyBtn = $('extInstApply');
  const clearBtn = $('extInstClear');
  const statusEl = $('extInstStatus');
  const listEl = $('extInstList');

  const say = (text, err = false) => {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.classList.toggle('err', !!err);
  };

  function renderList() {
    if (!listEl) return;
    listEl.replaceChildren();
    if (!entries.length) {
      const empty = document.createElement('div');
      empty.className = 'am-empty';
      empty.textContent = 'no external instruments imported';
      listEl.appendChild(empty);
      return;
    }
    for (const entry of [...entries].reverse()) {
      const row = document.createElement('div');
      row.className = 'ext-row';
      row.dataset.call = entry.call;
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'ext-open am-track';
      const label = document.createElement('span');
      label.textContent = entry.title || entry.call;
      const small = document.createElement('small');
      small.textContent = `${entry.call} · ${sourceLabel(entry)}${failed.has(entry.call) ? ' · failed' : ''}`;
      if (failed.has(entry.call)) small.classList.add('err');
      open.append(label, small);
      open.addEventListener('click', () => {
        if (codeEl) codeEl.value = entry.code;
        if (urlEl) urlEl.value = '';
        fileHint = entry.sourceName || '';
        say(`editing ${entry.title || entry.call} — press Apply to update`);
      });
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'ext-del';
      del.textContent = '×';
      del.title = `remove ${entry.title || entry.call}`;
      del.setAttribute('aria-label', `remove ${entry.title || entry.call}`);
      del.addEventListener('click', async () => {
        const ok = await confirmAction({
          title: 'Remove external instrument?',
          text: `Remove ${entry.title || entry.call}? Tracks using ${entry.call}(...) will stop evaluating until you remove that block.`,
          ok: 'Remove',
        });
        if (!ok) return;
        const next = entries.filter((e) => e.call !== entry.call);
        try {
          persistEntries(next);
        } catch (err) {
          say(`could not update browser storage: ${err.message}`, true);
          return;
        }
        entries = next;
        failed.delete(entry.call);
        unregister?.(entry.call);
        renderList();
        say(`removed ${entry.title || entry.call}`);
      });
      row.append(open, del);
      listEl.appendChild(row);
    }
  }

  async function applySource(source, { baseUrl = '', sourceKind = 'code', sourceName = '', url = '' } = {}) {
    const ns = await loadModuleSource(source, { baseUrl: baseUrl || undefined });
    const inst = resolveExternalInstrument(ns, { core, mini, wa, nameHint: sourceName });
    const prev = entries.find((e) => e.call === inst.call) || null;
    await register(inst);
    const entry = {
      call: inst.call,
      title: inst.title,
      group: inst.group,
      inst: inst.inst,
      code: source,
      url,
      baseUrl,
      source: sourceKind,
      sourceName,
      at: Date.now(),
    };
    const next = [...entries.filter((e) => e.call !== inst.call), entry];
    try {
      persistEntries(next);
    } catch (err) {
      if (!prev) {
        try { unregister?.(inst.call); } catch {}
      }
      throw new Error(`could not save in this browser: ${err.message}`);
    }
    entries = next;
    failed.delete(inst.call);
    renderList();
    return { entry, updated: !!prev };
  }

  async function applyFromUi() {
    if (busy) return;
    busy = true;
    if (applyBtn) applyBtn.disabled = true;
    try {
      const urlRaw = urlEl?.value.trim() || '';
      let code = codeEl?.value.trim() || '';
      let sourceKind = fileHint ? 'file' : 'code';
      let sourceName = fileHint;
      let baseUrl = '';
      let url = '';
      if (urlRaw) {
        url = normalizeExternalUrl(urlRaw, location.href);
        code = await fetchSource(url);
        sourceKind = 'url';
        sourceName = baseNameOf(url);
        baseUrl = url;
      } else if (isSingleUrl(code)) {
        url = normalizeExternalUrl(code, location.href);
        code = await fetchSource(url);
        sourceKind = 'url';
        sourceName = baseNameOf(url);
        baseUrl = url;
      } else if (!code) {
        throw new Error('paste module code or enter a .js URL');
      }
      const { entry, updated } = await applySource(code, { baseUrl, sourceKind, sourceName, url });
      if (urlEl) urlEl.value = '';
      if (codeEl) codeEl.value = '';
      fileHint = '';
      say(`${updated ? 'updated' : 'added'} ${entry.title} (${entry.call}) — available in ADD COMPLEX INSTRUMENT`);
    } catch (err) {
      console.warn('[external instruments]', err);
      say(err?.message || String(err), true);
    } finally {
      busy = false;
      if (applyBtn) applyBtn.disabled = false;
    }
  }

  applyBtn?.addEventListener('click', () => { void applyFromUi(); });
  clearBtn?.addEventListener('click', () => {
    if (codeEl) codeEl.value = '';
    if (urlEl) urlEl.value = '';
    fileHint = '';
    say('');
  });
  fileBtn?.addEventListener('click', () => fileEl?.click());
  fileEl?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      if (urlEl) urlEl.value = '';
      if (codeEl) codeEl.value = text;
      fileHint = file.name;
      say(`loaded ${file.name} — press Apply`);
    } catch (err) {
      say(`could not read file: ${err.message}`, true);
    }
  });
  codeEl?.addEventListener('input', () => {
    // Editing a loaded file keeps its name hint; pasting over it starts fresh.
    if (fileHint && !codeEl.value.trim()) fileHint = '';
  });

  async function loadStored() {
    for (const entry of entries) {
      try {
        const ns = await loadModuleSource(entry.code, { baseUrl: entry.baseUrl || undefined });
        const inst = resolveExternalInstrument(ns, { core, mini, wa, nameHint: entry.sourceName || '' });
        await register(inst);
        entry.call = inst.call;
        entry.title = inst.title;
        entry.group = inst.group;
        entry.inst = inst.inst;
      } catch (err) {
        console.warn(`[external instruments] failed to load ${entry.call || entry.title}:`, err);
        failed.add(entry.call || entry.title);
      }
    }
    renderList();
    return entries.length - failed.size;
  }

  renderList();
  return {
    ready: Promise.resolve(),
    loadStored,
    applySource,
    list: () => entries.map((e) => ({ ...e })),
  };
}
