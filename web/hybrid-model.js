// Hybrid native tracks: AI-authored Strudel tracks with an optional declarative
// layer (FORM + VOICES + SOUNDS) plus a panel-managed RIG overlay region.
//
// The native code stays the source of truth and keeps arbitrary synth/sample
// chains. The panel edits only:
//   - const FORM (section metadata, values, per-section cells/mods)
//   - const VOICES (voice manifest: inst/group/label/gate + optional sound/pattern/engine)
//   - const AUTOMATION anchors (only when section rename/remove needs it)
//   - the generated `RIG overlay` region (overlay oscillators/modules/patterns)
import {
  RIG_PRESETS,
  presetParams,
  defaultParams,
  jsLiteral,
  effectivePattern,
  oscLanes,
  laneCellKey,
  oscVoiceLimit,
  barsForVoice,
  toneOwnerOf,
  moduleLane,
  autoMapFor,
} from './rig-model.js';
import { parseArrangeTrack } from './arrange-parse.js';
import { parseVoicesManifest, formatVoices } from './voice-manifest.js';
import {
  DRUM_CELL_KEY,
  DRUM_GROUP,
  DRUM_PARAM_DEFS,
  defaultDrumKit,
  normalizeDrums,
  scanDrumPhrases,
  formatDrumPhrase,
  DRUM_HELPER_LINES,
  starterDrumBars,
  emptyDrumBars,
  normalizeDrumPatternBars,
  effectiveDrumPattern as drumEffectivePattern,
  compileDrumLanes,
  syncKitParamsFromSource,
  addDrums,
  removeDrums,
  setDrumCell,
  setDrumsDefaultPattern,
  addDrumPattern,
  duplicateDrumPattern,
  removeDrumPattern,
  setDrumInstrumentSound,
  setDrumInstrumentBank,
} from './drum-model.js';
export {
  addDrums,
  removeDrums,
  setDrumCell,
  setDrumsDefaultPattern,
  addDrumPattern,
  duplicateDrumPattern,
  removeDrumPattern,
  setDrumInstrumentSound,
  setDrumInstrumentBank,
} from './drum-model.js';

// `q` is not exported from rig-model; keep the exact same single-quote rule.
const q = (s) => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n') + "'";
const num = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return '0';
  return String(Math.round(n * 1e6) / 1e6);
};
const jsKey = (k) => (/^[A-Za-z_$][\w$]*$/.test(String(k)) ? String(k) : q(k));
const clone = (x) => JSON.parse(JSON.stringify(x));
const clampVoices = (v) => Math.max(1, Math.min(16, Math.round(Number(v) || 1)));
const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);

const OVERLAY_BEGIN = '// ── RIG overlay (panel-managed) ─────────────────────────────────';
const OVERLAY_END = '// ── end RIG overlay ─────────────────────────────────────────────';

function skipString(src, i, quote) {
  i++;
  while (i < src.length) {
    if (src[i] === '\\') { i += 2; continue; }
    if (quote === '`' && src[i] === '$' && src[i + 1] === '{') {
      i += 2;
      let depth = 1;
      while (i < src.length && depth > 0) {
        if (src[i] === '{') depth++;
        else if (src[i] === '}') depth--;
        i++;
      }
      continue;
    }
    if (src[i] === quote) return i + 1;
    i++;
  }
  return i;
}

function balancedEnd(src, open, openCh = src[open]) {
  const closeCh = openCh === '{' ? '}' : openCh === '[' ? ']' : openCh === '(' ? ')' : '';
  if (!closeCh) return -1;
  let depth = 0;
  let lineComment = false;
  let blockComment = false;
  for (let i = open; i < src.length;) {
    if (lineComment) { if (src[i] === '\n') lineComment = false; i++; continue; }
    if (blockComment) { if (src[i] === '*' && src[i + 1] === '/') { blockComment = false; i += 2; } else i++; continue; }
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { lineComment = true; i += 2; continue; }
    if (c === '/' && src[i + 1] === '*') { blockComment = true; i += 2; continue; }
    if (c === "'" || c === '"' || c === '`') { i = skipString(src, i, c); continue; }
    if (c === openCh) depth++;
    else if (c === closeCh) {
      depth--;
      if (depth === 0) return i + 1;
    }
    i++;
  }
  return -1;
}

function findConstLiteral(src, name, openCh) {
  const re = new RegExp(`(?:^|\\n)\\s*(?:const|let|var)\\s+${name}\\s*=\\s*`);
  const m = re.exec(src);
  if (!m) return null;
  let start = m.index + m[0].length;
  while (start < src.length && /\s/.test(src[start])) start++;
  if (src[start] !== openCh) return null;
  const end = balancedEnd(src, start, openCh);
  if (end < 0) return null;
  return { start, end, text: src.slice(start, end) };
}

function evalLiteral(text, name) {
  return Function(`"use strict"; return (${text});`)();
}


// ── object / instrument-leaf scanning ────────────────────────────

function skipJsSpace(src, i, end) {
  while (i < end) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < end && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? end : e + 2; continue; }
    break;
  }
  return i;
}

function objectEntriesRanges(src, open) {
  const end = balancedEnd(src, open, '{');
  if (end < 0) return null;
  const out = [];
  let i = open + 1;
  const limit = end - 1;
  while (i < limit) {
    i = skipJsSpace(src, i, limit);
    while (i < limit && src[i] === ',') i = skipJsSpace(src, i + 1, limit);
    if (i >= limit) break;
    let key;
    if (src[i] === "'" || src[i] === '"' || src[i] === '`') {
      const se = skipString(src, i, src[i]);
      try { key = String(evalLiteral(src.slice(i, se), 'key')); } catch { key = src.slice(i + 1, se - 1); }
      i = se;
    } else if (/[A-Za-z_$]/.test(src[i])) {
      let j = i;
      while (j < limit && /[\w$]/.test(src[j])) j++;
      key = src.slice(i, j);
      i = j;
    } else {
      // computed/other member: skip one value
      let depth = 0;
      while (i < limit) {
        const ch = src[i];
        if (ch === "'" || ch === '"' || ch === '`') { i = skipString(src, i, ch); continue; }
        if (ch === '(' || ch === '[' || ch === '{') depth++;
        else if (ch === ')' || ch === ']' || ch === '}') depth = Math.max(0, depth - 1);
        else if (ch === ',' && depth === 0) break;
        i++;
      }
      continue;
    }
    i = skipJsSpace(src, i, limit);
    if (src[i] !== ':') {
      // skip to next top-level comma
      let depth = 0;
      while (i < limit) {
        const ch = src[i];
        if (ch === "'" || ch === '"' || ch === '`') { i = skipString(src, i, ch); continue; }
        if (ch === '(' || ch === '[' || ch === '{') depth++;
        else if (ch === ')' || ch === ']' || ch === '}') depth = Math.max(0, depth - 1);
        else if (ch === ',' && depth === 0) break;
        i++;
      }
      continue;
    }
    i = skipJsSpace(src, i + 1, limit);
    const valueStart = i;
    let depth = 0;
    while (i < limit) {
      const ch = src[i];
      if (ch === "'" || ch === '"' || ch === '`') { i = skipString(src, i, ch); continue; }
      if (ch === '/' && src[i + 1] === '/') { while (i < limit && src[i] !== '\n') i++; continue; }
      if (ch === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? limit : e + 2; continue; }
      if (ch === '(' || ch === '[' || ch === '{') depth++;
      else if (ch === ')' || ch === ']' || ch === '}') depth = Math.max(0, depth - 1);
      else if (ch === ',' && depth === 0) break;
      i++;
    }
    let valueEnd = i;
    while (valueEnd > valueStart && /\s/.test(src[valueEnd - 1])) valueEnd--;
    out.push({ key, valueStart, valueEnd, raw: src.slice(valueStart, valueEnd) });
  }
  return out;
}

function findInstrumentLeaf(src, path) {
  if (!Array.isArray(path) || !path.length) return null;
  const inst = findConstLiteral(src, 'instruments', '{');
  if (!inst) return null;
  let open = inst.start;
  for (let pi = 0; pi < path.length; pi++) {
    const entries = objectEntriesRanges(src, open);
    if (!entries) return null;
    const ent = entries.find((e) => e.key === path[pi]);
    if (!ent) return null;
    if (src[ent.valueStart] !== '{') return null;
    if (pi === path.length - 1) return { open: ent.valueStart, end: balancedEnd(src, ent.valueStart, '{') };
    open = ent.valueStart;
  }
  return null;
}

function parseInstrumentLeaf(src, leaf) {
  const entries = objectEntriesRanges(src, leaf.open) || [];
  const params = {};
  const extras = [];
  let name = '';
  for (const e of entries) {
    const raw = e.raw.trim();
    if (e.key === 'name') {
      try { name = String(evalLiteral(raw, 'name')); } catch { name = raw.replace(/^['"]|['"]$/g, ''); }
      continue;
    }
    const m = /^slider\(\s*(-?(?:\d+\.?\d*|\.\d+))\s*,\s*(-?(?:\d+\.?\d*|\.\d+))\s*,\s*(-?(?:\d+\.?\d*|\.\d+))\s*,\s*(-?(?:\d+\.?\d*|\.\d+))\s*\)$/.exec(raw);
    if (m) params[e.key] = { value: Number(m[1]), min: Number(m[2]), max: Number(m[3]), step: Number(m[4]) };
    else extras.push({ key: e.key, raw });
  }
  return { name, params, extras };
}

function normalizeSoundParams(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [sound, params] of Object.entries(raw)) {
    if (!params || typeof params !== 'object') continue;
    const defs = {};
    for (const [key, spec] of Object.entries(params)) {
      if (!/^[A-Za-z_$][\w$]*$/.test(key)) continue;
      let def, min, max, step;
      if (Array.isArray(spec) && spec.length >= 4) {
        [def, min, max, step] = spec.slice(0, 4).map(Number);
      } else if (spec && typeof spec === 'object') {
        def = Number(spec.def ?? spec.value);
        min = Number(spec.min);
        max = Number(spec.max);
        step = Number(spec.step);
      }
      if (![def, min, max, step].every(Number.isFinite) || step <= 0 || min > max) continue;
      def = Math.min(max, Math.max(min, def));
      defs[key] = { def, min, max, step };
    }
    if (Object.keys(defs).length) out[sound] = defs;
  }
  return out;
}

function derivedNativeSections(src) {
  const tlLit = findConstLiteral(src, 'TIMELINE', '[');
  if (tlLit) {
    try {
      const arr = evalLiteral(tlLit.text, 'TIMELINE');
      if (Array.isArray(arr) && arr.length) {
        return arr.map((raw, i) => {
          const bars = Math.max(1, Math.round(Number(raw?.bars ?? raw?.len ?? raw?.length) || 8));
          const values = {};
          if (raw && raw.values && typeof raw.values === 'object') {
            for (const [k, v] of Object.entries(raw.values)) {
              if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') values[k] = v;
            }
          }
          return { name: String(raw?.name || `SEC ${i + 1}`), bars, values, cells: {} };
        });
      }
    } catch {}
  }
  try {
    const info = parseArrangeTrack(src);
    if (info?.timeline?.length) {
      return info.timeline.map((s) => {
        const values = {};
        if (s.values && typeof s.values === 'object') {
          for (const [k, v] of Object.entries(s.values)) {
            if (typeof v === 'number' || typeof v === 'boolean') values[k] = typeof v === 'boolean' ? (v ? 1 : 0) : v;
          }
        }
        return { name: String(s.name || 'section'), bars: Math.max(1, Math.round(Number(s.length) || 8)), values, cells: {} };
      });
    }
  } catch {}
  return null;
}

function findOverlayRegion(src) {
  const a = src.indexOf(OVERLAY_BEGIN);
  if (a < 0) return null;
  const b = src.indexOf(OVERLAY_END, a);
  if (b < 0) return null;
  return { start: a, end: b + OVERLAY_END.length };
}

function extractPhraseBars(src, kinds) {
  const out = {};
  const re = new RegExp(`\\b(?:const|let|var)\\s+([A-Za-z_$][\\w$]*)\\s*=\\s*(?:${kinds.join('|')})\\s*\\(\\s*\\[`, 'g');
  let m;
  while ((m = re.exec(src))) {
    const open = src.indexOf('[', m.index + m[0].length - 1);
    if (open < 0) continue;
    const end = balancedEnd(src, open, '[');
    if (end < 0) continue;
    try {
      const arr = evalLiteral(src.slice(open, end), `bars ${m[1]}`);
      if (Array.isArray(arr)) out[m[1]] = arr.map((x) => String(x));
    } catch {}
  }
  return out;
}

function parseSoundsManifest(src) {
  const lit = findConstLiteral(src, 'SOUNDS', '{');
  if (!lit) return { names: [], params: {} };
  let raw;
  try { raw = evalLiteral(lit.text, 'SOUNDS'); } catch { return { names: [], params: {} }; }
  if (!raw || typeof raw !== 'object') return { names: [], params: {} };
  const names = [];
  const params = {};
  for (const [name, entry] of Object.entries(raw)) {
    if (!/^[A-Za-z_$][\w$]*$/.test(name)) continue;
    names.push(name);
    const spec = entry && typeof entry === 'object' && entry.params ? entry.params : null;
    if (!spec) continue;
    const defs = normalizeSoundParams({ [name]: spec })[name];
    if (defs) params[name] = defs;
  }
  return { names, params };
}

function parseNativeAutomation(src) {
  const lit = findConstLiteral(src, 'AUTOMATION', '[');
  if (!lit) return null;
  try {
    const arr = evalLiteral(lit.text, 'AUTOMATION');
    return Array.isArray(arr) ? arr : null;
  } catch {
    return null;
  }
}

function normalizeSection(raw, index) {
  const values = {};
  if (raw && raw.values && typeof raw.values === 'object') {
    for (const [k, v] of Object.entries(raw.values)) {
      if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') values[k] = v;
    }
  }
  const cells = {};
  if (raw && raw.cells && typeof raw.cells === 'object') {
    for (const [k, v] of Object.entries(raw.cells)) {
      if (v === null || typeof v === 'string' || typeof v === 'boolean' || typeof v === 'number') cells[k] = v;
    }
  }
  const sec = {
    name: String(raw?.name || `SEC ${index + 1}`),
    bars: Math.max(1, Math.round(Number(raw?.bars) || 8)),
    values,
    cells,
  };
  if (raw && raw.mods && typeof raw.mods === 'object') {
    const mods = {};
    for (const [mid, ov] of Object.entries(raw.mods)) {
      if (!ov || typeof ov !== 'object') continue;
      const clean = {};
      for (const [p, v] of Object.entries(ov)) {
        if (v === null) clean[p] = null;
        else if (Number.isFinite(Number(v))) clean[p] = Number(v);
      }
      if (Object.keys(clean).length) mods[mid] = clean;
    }
    if (Object.keys(mods).length) sec.mods = mods;
  }
  return sec;
}

function normalizeOscillator(raw, fallbackId = 'osc1') {
  if (!raw || typeof raw !== 'object') return null;
  const id = /^[A-Za-z_$][\w$]*$/.test(String(raw.id || '')) ? String(raw.id) : fallbackId;
  const preset = RIG_PRESETS[raw.preset] ? raw.preset : 'acid';
  const params = { ...defaultParams(preset) };
  if (raw.params && typeof raw.params === 'object') {
    for (const [k, v] of Object.entries(raw.params)) if (Number.isFinite(Number(v))) params[k] = Number(v);
  }
  const defPoly = RIG_PRESETS[preset].polyphony === 'mono' ? 'mono' : 'poly';
  const polyphony = raw.polyphony === 'mono' || raw.polyphony === 'poly' ? raw.polyphony : defPoly;
  const voices = polyphony === 'mono' ? 1 : clampVoices(raw.voices ?? RIG_PRESETS[preset].voices ?? 4);
  const rawLanes = Array.isArray(raw.lanes) && raw.lanes.length ? raw.lanes : [{ id: 'l1', defaultPattern: raw.defaultPattern }];
  const lanes = rawLanes.map((l, i) => ({ id: String(l?.id || `l${i + 1}`), defaultPattern: l?.defaultPattern ?? null }));
  return {
    id,
    name: String(raw.name || id),
    preset,
    defaultPattern: lanes[0].defaultPattern ?? null,
    lanes,
    link: typeof raw.link === 'string' ? raw.link : '',
    polyphony,
    voices,
    params,
  };
}

function normalizeModule(raw) {
  if (!raw || typeof raw !== 'object' || !raw.call) return null;
  const id = /^[A-Za-z_$][\w$]*$/.test(String(raw.id || '')) ? String(raw.id) : 'mod1';
  const params = {};
  const ranges = {};
  for (const [k, v] of Object.entries(raw.params && typeof raw.params === 'object' ? raw.params : {})) {
    if (!/^[A-Za-z_$][\w$]*$/.test(k)) continue;
    params[k] = Number.isFinite(Number(v)) ? Number(v) : 0;
    const r = Array.isArray(raw.ranges?.[k]) ? raw.ranges[k] : [0, 1, 0.01];
    ranges[k] = [Number(r[0]) || 0, Number(r[1]) || 1, Number(r[2]) || 0.01];
  }
  return {
    id,
    call: String(raw.call),
    name: String(raw.name || raw.call),
    label: String(raw.label || ''),
    params,
    ranges,
  };
}

function cleanPoints(points) {
  const out = [];
  for (const p of Array.isArray(points) ? points : []) {
    if (!Array.isArray(p) || p.length < 2) continue;
    const bar = Number(p[0]);
    const val = Number(p[1]);
    if (!Number.isFinite(bar) || !Number.isFinite(val)) continue;
    out.push([Math.max(0, bar), val]);
  }
  out.sort((a, b) => a[0] - b[0]);
  return out;
}

function parseOverlay(src, region) {
  const out = { patternPrefix: 'RP', oscillators: [], patterns: {}, modules: [], automation: [], cells: null, mods: null, drums: null, drumPatterns: {} };
  if (!region) return out;
  const text = src.slice(region.start, region.end);
  const lit = findConstLiteral(text, 'RIG_OVERLAY', '{');
  let raw = null;
  if (lit) {
    try { raw = evalLiteral(lit.text, 'RIG_OVERLAY'); } catch { raw = null; }
  }
  if (raw && typeof raw === 'object') {
    if (typeof raw.patternPrefix === 'string' && /^[A-Za-z_$][\w$]*$/.test(raw.patternPrefix)) out.patternPrefix = raw.patternPrefix;
    const pats = raw.patterns && typeof raw.patterns === 'object' ? raw.patterns : {};
    const bars = extractPhraseBars(text, ['rigOverlayPhrase']);
    // Metadata bars are authoritative only for names; notes come from the source.
    for (const [id, meta] of Object.entries(pats)) {
      if (!/^[A-Za-z_$][\w$]*$/.test(id)) continue;
      out.patterns[id] = { name: String(meta?.name || id), bars: bars[id] || ['~'] };
    }
    for (const o of Array.isArray(raw.oscillators) ? raw.oscillators : []) {
      const osc = normalizeOscillator(o);
      if (osc) out.oscillators.push(osc);
    }
    // Re-read oscillator slider values from the generated instrument block so
    // edits made in the TONE panel are not lost on the next write.
    const instStart = text.indexOf('const rigOverlayInstruments =');
    if (instStart >= 0) {
      const block = text.slice(instStart);
      const re = /^    ([A-Za-z_$][\w$]*): \{\n([\s\S]*?)^    \},$/gm;
      let m;
      while ((m = re.exec(block))) {
        const osc = out.oscillators.find((o) => o.id === m[1]);
        if (!osc) continue;
        const pre = osc.preset || 'acid';
        const defs = new Map(presetParams(pre).map((d) => [d.key, d]));
        const sm = /^      ([A-Za-z_$][\w$]*): slider\(\s*(-?(?:\d+\.?\d*|\.\d+))/gm;
        let x;
        while ((x = sm.exec(m[2]))) {
          if (defs.has(x[1])) osc.params[x[1]] = Number(x[2]);
        }
      }
    }
    for (const m of Array.isArray(raw.modules) ? raw.modules : []) {
      const mod = normalizeModule(m);
      if (mod) out.modules.push(mod);
    }
    // Re-read base module slider values from generated helper calls.
    const counters = new Map();
    const callRe = /\$:\s*([A-Za-z_$][\w$]*)\(\{/g;
    let cm;
    while ((cm = callRe.exec(text))) {
      const call = cm[1];
      const idx = counters.get(call) || 0;
      counters.set(call, idx + 1);
      const mod = out.modules.filter((m) => m.call === call)[idx];
      if (!mod) continue;
      const open = text.indexOf('{', cm.index + cm[0].length - 1);
      const end = balancedEnd(text, open, '{');
      if (end < 0) continue;
      const body = text.slice(open + 1, end - 1);
      for (const line of body.split('\n')) {
        const pm = /^\s*([A-Za-z_$][\w$]*)\s*:\s*([\s\S]+?),?\s*$/.exec(line);
        if (!pm || !has(mod.params, pm[1])) continue;
        const sv = /slider\(\s*(-?(?:\d+\.?\d*|\.\d+))/.exec(pm[2]);
        if (sv) mod.params[pm[1]] = Number(sv[1]);
      }
    }
    if (raw.drums) {
      out.drums = normalizeDrums(raw.drums);
    }
    if (raw.cells && typeof raw.cells === 'object') {
      const cells = {};
      for (const [secName, map] of Object.entries(raw.cells)) {
        if (map && typeof map === 'object') cells[secName] = clone(map);
      }
      if (Object.keys(cells).length) out.cells = cells;
    }
    if (raw.mods && typeof raw.mods === 'object') {
      const mods = {};
      for (const [secName, map] of Object.entries(raw.mods)) {
        if (map && typeof map === 'object') mods[secName] = clone(map);
      }
      if (Object.keys(mods).length) out.mods = mods;
    }
    for (const lane of Array.isArray(raw.automation) ? raw.automation : []) {
      if (!lane || typeof lane.target !== 'string') continue;
      const target = lane.target;
      const valid = out.oscillators.some((o) => target.startsWith(`${o.id}.`))
        || out.modules.some((m) => target.startsWith(`${m.id}.`));
      if (!valid) continue;
      if (out.automation.some((l) => l.target === target)) continue;
      out.automation.push({
        target,
        points: cleanPoints(lane.points),
        step: !!lane.step,
        off: !!lane.off,
      });
    }
  }
  // Drum kit slider values live in the generated rigOverlayInstruments.drumKit
  // block; sync them back so TONE edits survive the next write.
  if (out.drums) {
    syncKitParamsFromSource(text, DRUM_GROUP, out.drums);
    const kitIds = Object.keys(out.drums.instruments || {});
    for (const entry of scanDrumPhrases(text)) {
      if (!/^[A-Za-z_$][\w$]*$/.test(entry.name)) continue;
      const rawBars = {};
      for (const inst of entry.ids) {
        rawBars[inst] = entry.rows[inst].bars.map((b) => b.value);
      }
      out.drumPatterns[entry.name] = {
        bars: normalizeDrumPatternBars(rawBars, kitIds.length ? kitIds : entry.ids, entry.barCount, entry.steps),
      };
    }
  }
  return out;
}

export function parseHybrid(src) {
  if (!src || /const\s+RIG\s*=/.test(src)) return null;
  const formLit = findConstLiteral(src, 'FORM', '[');
  let form;
  let overlayOnly = false;
  if (formLit) {
    let rawForm;
    try { rawForm = evalLiteral(formLit.text, 'FORM'); } catch { return null; }
    if (!Array.isArray(rawForm) || !rawForm.length) return null;
    form = rawForm.map((s, i) => normalizeSection(s, i));
    if (!form.every((s) => s.name && Number.isFinite(s.bars))) return null;
  } else {
    form = derivedNativeSections(src);
    if (!form || !form.length) return null;
    overlayOnly = true;
  }

  const overlayRange = findOverlayRegion(src);
  let nativeSrc = src;
  if (overlayRange) nativeSrc = src.slice(0, overlayRange.start) + src.slice(overlayRange.end);

  const voicesManifest = overlayOnly ? null : parseVoicesManifest(nativeSrc);
  const voices = voicesManifest ? voicesManifest.voices : [];
  const parts = {};
  for (const v of voices) {
    if (!v.sound && !v.pattern) continue;
    parts[v.id] = v;
  }

  const nativePatterns = {};
  const bars = extractPhraseBars(nativeSrc, ['phrase', 'solos']);
  for (const [id, b] of Object.entries(bars)) nativePatterns[id] = { bars: b };
  const { names: sounds, params: soundParams } = parseSoundsManifest(src);
  const partInstruments = {};
  for (const [partId, part] of Object.entries(parts)) {
    if (!part.inst) continue;
    const path = String(part.inst).split('.').filter(Boolean);
    const leaf = findInstrumentLeaf(src, path);
    if (!leaf) continue;
    partInstruments[partId] = { path, ...parseInstrumentLeaf(src, leaf) };
  }
  for (const [partId, info] of Object.entries(partInstruments)) {
    if (info.name && !voicesManifest?.explicit?.[partId]?.name && parts[partId]) parts[partId].name = info.name;
  }
  const overlay = parseOverlay(src, overlayRange);
  if (overlayOnly) {
    for (const sec of form) {
      if (overlay.cells?.[sec.name] && typeof overlay.cells[sec.name] === 'object') sec.cells = clone(overlay.cells[sec.name]);
      if (overlay.mods?.[sec.name] && typeof overlay.mods[sec.name] === 'object') sec.mods = clone(overlay.mods[sec.name]);
    }
  }
  const nativeAutomation = parseNativeAutomation(src);
  return {
    hybrid: true,
    overlayOnly,
    form,
    parts,
    voices,
    voiceGroups: voicesManifest?.groups || [],
    voiceExplicit: voicesManifest?.explicit || {},
    sounds,
    soundParams,
    partInstruments,
    instrumentDirty: false,
    nativePatterns,
    nativeAutomation,
    nativeAutomationDirty: false,
    patternPrefix: overlay.patternPrefix,
    oscillators: overlay.oscillators,
    patterns: overlay.patterns,
    modules: overlay.modules,
    automation: overlay.automation,
    drums: overlay.drums,
    drumPatterns: overlay.drumPatterns || {},
    mainDrummer: (() => {
      const m = /name:\s*'Main Drummer',\s*vol:\s*slider\(\s*([-\d.]+)/.exec(String(src || ''));
      const v = m ? Number(m[1]) : NaN;
      return Number.isFinite(v) && v >= 0 && v <= 1.5 ? v : 1;
    })(),
  };
}

// ── native part editing ──────────────────────────────────────────

export function nativePatternNames(model) {
  return Object.keys(model?.nativePatterns || {});
}

export function effectivePartPattern(model, sec, partId) {
  const part = model?.parts?.[partId];
  if (!part) return null;
  const cells = sec?.cells || {};
  const raw = has(cells, partId) ? cells[partId] : part.pattern;
  if (raw == null || raw === false) return null;
  return typeof raw === 'string' ? raw : null;
}

export function effectivePartPresent(model, sec, partId) {
  const part = model?.parts?.[partId];
  if (!part) return false;
  const cells = sec?.cells || {};
  const raw = has(cells, partId) ? cells[partId] : part.pattern;
  return raw != null && raw !== false;
}

export function setPartCell(model, secIndex, partId, value) {
  const sec = model?.form?.[secIndex];
  if (!sec || !model?.parts?.[partId]) return false;
  if (!sec.cells) sec.cells = {};
  if (value === undefined || value === '') { delete sec.cells[partId]; return true; }
  if (value === null) { sec.cells[partId] = null; return true; }
  if (typeof value === 'string') {
    if (!model.nativePatterns?.[value] && !model.patterns?.[value]) return false;
    sec.cells[partId] = value;
    return true;
  }
  return false;
}

export function setPartDefaultPattern(model, partId, patternId) {
  const part = model?.parts?.[partId];
  if (!part) return false;
  if (patternId === null || patternId === '') { part.pattern = null; return true; }
  if (typeof patternId !== 'string' || (!model.nativePatterns?.[patternId] && !model.patterns?.[patternId])) return false;
  part.pattern = patternId;
  return true;
}

export function setPartSound(model, partId, soundId) {
  const part = model?.parts?.[partId];
  if (!part) return false;
  if (typeof soundId !== 'string' || !soundId) return false;
  if (Array.isArray(model.sounds) && model.sounds.length && !model.sounds.includes(soundId)) return false;
  part.sound = soundId;
  const manifest = model.soundParams?.[soundId];
  const inst = model.partInstruments?.[partId];
  if (manifest && inst) {
    const prev = inst.params || {};
    const next = {};
    for (const [key, spec] of Object.entries(manifest)) {
      const old = prev[key];
      let value = spec.def;
      // Keep the voice's mix level across sound swaps; timbre knobs reset to
      // the new template's defaults so the new sound is actually heard.
      if (key === 'vol' && old && Number.isFinite(Number(old.value))) {
        value = Math.min(spec.max, Math.max(spec.min, Number(old.value)));
      }
      next[key] = { value, min: spec.min, max: spec.max, step: spec.step };
    }
    inst.params = next;
    model.instrumentDirty = true;
  }
  return true;
}

// ── editable drum machine (overlay-managed kit + drumPhrase patterns) ──

export function effectiveDrumPattern(model, sec) {
  return drumEffectivePattern(model?.drums, sec);
}

// Native lanes not represented by an editable voice/overlay voice/module.
export function codeOnlyRows(model) {
  if (!model?.hybrid) return [];
  const editable = new Set();
  for (const id of Object.keys(model.parts || {})) editable.add(id);
  if (model.drums?.id) editable.add(model.drums.id);
  for (const osc of model.oscillators || []) {
    editable.add(osc.id);
    for (const lane of oscLanes(osc)) editable.add(laneCellKey(osc.id, lane.id));
  }
  for (const mod of model.modules || []) editable.add(mod.id);
  const out = [];
  const seen = new Set();
  for (const sec of model.form || []) {
    for (const key of Object.keys(sec.values || {})) {
      if (editable.has(key) || seen.has(key)) continue;
      seen.add(key);
      out.push({ id: `code:${key}`, key, name: key, badge: 'code' });
    }
  }
  return out;
}

// ── native section editing (FORM is the single source of truth) ──

function updateAnchorNames(automation, fromName, toName) {
  const changed = [];
  for (const lane of Array.isArray(automation) ? automation : []) {
    if (!lane || !Array.isArray(lane.points)) continue;
    for (const p of lane.points) {
      if (Array.isArray(p) && p.length >= 3 && p[0] === fromName) {
        p[0] = toName;
        changed.push(lane);
      }
    }
  }
  return changed;
}

function removeAnchoredPoints(automation, names) {
  const set = new Set(Array.isArray(names) ? names : [names]);
  for (const lane of Array.isArray(automation) ? automation : []) {
    if (!lane || !Array.isArray(lane.points)) continue;
    lane.points = lane.points.filter((p) => !(Array.isArray(p) && p.length >= 3 && set.has(p[0])));
  }
}

function shiftAbsolutePoints(automation, fromBar, delta) {
  for (const lane of Array.isArray(automation) ? automation : []) {
    if (!lane || !Array.isArray(lane.points)) continue;
    for (const p of lane.points) {
      if (!Array.isArray(p) || p.length < 2 || typeof p[0] === 'string') continue;
      const bar = Number(p[0]);
      if (bar >= fromBar) p[0] = Math.max(0, bar + delta);
    }
  }
}

function syncNativeAutomation(model, fn) {
  if (!model.nativeAutomation) return false;
  fn(model.nativeAutomation);
  model.nativeAutomationDirty = true;
  return true;
}

export function addHybridSection(model, afterIndex = null) {
  const at = Number.isInteger(afterIndex) && afterIndex >= 0 && afterIndex < model.form.length
    ? afterIndex
    : model.form.length - 1;
  const prev = model.form[at] || null;
  let n = model.form.length + 1;
  const names = new Set(model.form.map((s) => s.name));
  while (names.has(`SEC ${n}`)) n++;
  const insertAt = at + 1;
  model.form.splice(insertAt, 0, {
    name: `SEC ${n}`,
    bars: prev ? Math.max(1, Number(prev.bars) || 8) : 8,
    values: prev ? clone(prev.values || {}) : {},
    cells: prev ? clone(prev.cells || {}) : {},
    ...(prev?.mods && Object.keys(prev.mods).length ? { mods: clone(prev.mods) } : {}),
  });
  return insertAt;
}

export function splitHybridSection(model, index) {
  const sec = model.form[index];
  if (!sec) return -1;
  const bars = Math.max(1, Math.round(Number(sec.bars) || 1));
  if (bars < 2) return -1;
  const left = Math.floor(bars / 2);
  const right = bars - left;
  const next = {
    name: `${sec.name} 2`,
    bars: right,
    values: clone(sec.values || {}),
    cells: clone(sec.cells || {}),
    ...(sec.mods && Object.keys(sec.mods).length ? { mods: clone(sec.mods) } : {}),
  };
  sec.bars = left;
  model.form.splice(index + 1, 0, next);
  return index + 1;
}

export function removeHybridSection(model, index) {
  if (!Array.isArray(model.form) || model.form.length <= 1) return false;
  if (index < 0 || index >= model.form.length) return false;
  const removed = model.form[index];
  const removedBars = Math.max(1, Math.round(Number(removed.bars) || 1));
  const at = model.form.slice(0, index).reduce((n, s) => n + Math.max(1, Math.round(Number(s.bars) || 1)), 0);
  model.form.splice(index, 1);
  syncNativeAutomation(model, (au) => {
    removeAnchoredPoints(au, removed.name);
    shiftAbsolutePoints(au, at + removedBars, -removedBars);
  });
  // Overlay automation is bar-based: pull later points left by the removed span.
  for (const lane of model.automation || []) {
    lane.points = lane.points.map(([bar, v]) => [
      bar >= at + removedBars ? Math.max(0, bar - removedBars) : Math.min(bar, at),
      v,
    ]);
  }
  return true;
}

function secStart(model, index) {
  let at = 0;
  for (let i = 0; i < index && i < model.form.length; i++) at += Math.max(1, Math.round(Number(model.form[i].bars) || 1));
  return at;
}

export function setHybridSectionMeta(model, index, meta = {}) {
  const sec = model.form?.[index];
  if (!sec) return false;
  if (meta.name !== undefined) {
    const next = String(meta.name).trim();
    if (!next) return false;
    const old = sec.name;
    if (next !== old) {
      sec.name = next;
      syncNativeAutomation(model, (au) => updateAnchorNames(au, old, next));
    }
  }
  if (meta.bars !== undefined) {
    const bars = Math.round(Number(meta.bars));
    if (Number.isFinite(bars) && bars >= 1) sec.bars = bars;
  }
  return true;
}

export function moveHybridSection(model, index, delta) {
  const to = index + delta;
  if (!model.form || to < 0 || to >= model.form.length) return false;
  const [sec] = model.form.splice(index, 1);
  model.form.splice(to, 0, sec);
  return true;
}

// ── formatting ───────────────────────────────────────────────────

function fmtInline(value) {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'string') return q(value);
  if (typeof value === 'number') return num(value);
  if (typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return `[${value.map(fmtInline).join(', ')}]`;
  if (typeof value === 'object') {
    const entries = Object.entries(value).filter(([, v]) => v !== undefined);
    if (!entries.length) return '{}';
    return `{ ${entries.map(([k, v]) => `${jsKey(k)}: ${fmtInline(v)}`).join(', ')} }`;
  }
  return q(String(value));
}

function formatForm(form) {
  const lines = ['['];
  for (const sec of form) {
    const bits = [`name: ${q(sec.name)}`, `bars: ${num(sec.bars)}`, `values: ${fmtInline(sec.values || {})}`];
    if (sec.cells && Object.keys(sec.cells).length) bits.push(`cells: ${fmtInline(sec.cells)}`);
    if (sec.mods && Object.keys(sec.mods).length) bits.push(`mods: ${fmtInline(sec.mods)}`);
    lines.push(`  { ${bits.join(', ')} },`);
  }
  lines.push(']');
  return lines.join('\n');
}

function formatAutomation(lanes, keyName = 'path') {
  if (!Array.isArray(lanes) || !lanes.length) return '[]';
  const lines = ['['];
  for (const lane of lanes) {
    const pts = Array.isArray(lane.points) ? lane.points : [];
    const ptx = pts.map((p) => `[${p.map(fmtInline).join(', ')}]`).join(', ');
    const bits = [`${keyName}: ${q(lane[keyName] || lane.path || lane.target)}`, `points: [${ptx}]`];
    if (lane.off) bits.push('off: true');
    if (lane.step) bits.push('step: true');
    lines.push(`  { ${bits.join(', ')} },`);
  }
  lines.push(']');
  return lines.join('\n');
}

function formatSourcesUsed(model) {
  const out = new Map();
  for (const osc of model.oscillators || []) {
    const p = RIG_PRESETS[osc.preset];
    if (!p?.sources) continue;
    for (const [name, src] of Object.entries(p.sources)) out.set(name, src);
  }
  return out;
}

function formatHelpersUsed(model) {
  const out = new Map();
  for (const osc of model.oscillators || []) {
    const p = RIG_PRESETS[osc.preset];
    if (!p?.helpers) continue;
    for (const [name, src] of Object.entries(p.helpers)) out.set(name, src);
  }
  return out;
}

// ── overlay compiler ─────────────────────────────────────────────

function overlayPresetChain(presetKey, ownerId, patternVar) {
  const preset = RIG_PRESETS[presetKey] || RIG_PRESETS.acid;
  return preset.chain(`rigOverlay.${ownerId}`, patternVar);
}

function escapeRe(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function wrapOverlayParams(line, osc, autoExprs, ownerId) {
  const preset = RIG_PRESETS[osc.preset] || RIG_PRESETS.acid;
  const inst = `rigOverlay.${ownerId}`;
  let out = line;
  for (const def of preset.params) {
    const token = `${inst}.${def.key}`;
    if (!out.includes(token)) continue;
    const target = `${ownerId}.${def.key}`;
    const base = autoExprs.has(target) ? `${token}.mul(RIG_AUTO[${q(target)}])` : token;
    const re = new RegExp(`${escapeRe(token)}(?![A-Za-z0-9_$])`, 'g');
    out = out.replace(re, () => `rigLive(${q(target)}, ${base})`);
  }
  return out;
}

function overlayLaneText(patternVar, osc, autoExprs, ownerId) {
  const chain = overlayPresetChain(osc.preset, ownerId, patternVar).map((c) => wrapOverlayParams(c, osc, autoExprs, ownerId));
  const lines = [`note(${patternVar})`, ...chain.map((c) => `  ${c}`), `  .label(${q(`rig.${ownerId}`)})`];
  return lines.join('\n');
}

function overlaySpans(model, osc, lane) {
  const spans = [];
  for (const sec of model.form || []) {
    const pat = effectivePattern(model, sec, osc, lane);
    const bars = Math.max(1, Math.round(Number(sec.bars) || 1));
    const last = spans[spans.length - 1];
    if (last && last.pat === pat) last.bars += bars;
    else spans.push({ bars, pat });
  }
  return spans;
}

function indentLines(text, pad) {
  return text.split('\n').map((line, i) => (i === 0 ? line : `${pad}${line}`)).join('\n');
}

const hasOverlay = (model) => !!(model.oscillators?.length || model.modules?.length || model.patterns?.length || model.automation?.length || model.drums);

function compileOverlayRegion(model) {
  if (!hasOverlay(model)) return '';
  const out = [];
  out.push(OVERLAY_BEGIN);
  out.push('// Generated by the FORM panel — edits here are rewritten from RIG_OVERLAY.');
  const meta = {
    patternPrefix: model.patternPrefix || 'RP',
    oscillators: (model.oscillators || []).map((o) => ({
      id: o.id,
      name: o.name,
      preset: o.preset,
      defaultPattern: oscLanes(o)[0]?.defaultPattern ?? null,
      lanes: oscLanes(o).map((l) => ({ id: l.id, defaultPattern: l.defaultPattern })),
      link: toneOwnerOf(model, o) === o ? '' : toneOwnerOf(model, o).id,
      polyphony: oscVoiceLimit(o).polyphony,
      voices: oscVoiceLimit(o).voices,
      params: { ...o.params },
    })),
    patterns: Object.fromEntries(
      Object.entries(model.patterns || {}).map(([id, p]) => [id, { name: p.name }]),
    ),
    modules: (model.modules || []).map((m) => ({
      id: m.id,
      call: m.call,
      name: m.name,
      label: m.label,
      params: { ...m.params },
      ranges: m.ranges,
    })),
    automation: (model.automation || []).map((l) => ({
      target: l.target,
      points: l.points.map((p) => [p[0], p[1]]),
      step: !!l.step,
      off: !!l.off,
    })),
  };
  if (model.drums) {
    meta.drums = {
      id: model.drums.id || DRUM_CELL_KEY,
      name: model.drums.name || 'Drum Machine',
      defaultPattern: model.drums.defaultPattern || null,
      instruments: Object.fromEntries(Object.entries(model.drums.instruments || {}).map(([id, inst]) => [id, {
        name: inst.name || id,
        sound: inst.sound || 'bd',
        bank: inst.bank || '',
        params: { ...(inst.params || {}) },
      }])),
    };
  }
  if (model.overlayOnly) {
    const cells = {};
    const mods = {};
    for (const sec of model.form || []) {
      if (sec.cells && Object.keys(sec.cells).length) cells[sec.name] = { ...sec.cells };
      if (sec.mods && Object.keys(sec.mods).length) mods[sec.name] = clone(sec.mods);
    }
    if (Object.keys(cells).length) meta.cells = cells;
    if (Object.keys(mods).length) meta.mods = mods;
  }
  out.push(`const RIG_OVERLAY = ${jsLiteral(meta)}`);
  out.push('');
  const usedSources = formatSourcesUsed(model);
  if (usedSources.size) {
    out.push('// worklet voice sources');
    for (const [name, src] of usedSources) out.push(`const ${name} = ${q(src)};`);
    out.push('');
  }
  const usedHelpers = formatHelpersUsed(model);
  if (usedHelpers.size) {
    out.push('// worklet voice helpers (pure pattern functions)');
    for (const [name, src] of usedHelpers) out.push(`const ${name} = ${src};`);
    out.push('');
  }
  const pids = Object.keys(model.patterns || {});
  if (pids.length) {
    out.push("const rigOverlayPhrase = (bars) => m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')");
    for (const id of pids) {
      const bars = model.patterns[id]?.bars || ['~'];
      out.push(`const ${id} = rigOverlayPhrase([`);
      for (const bar of bars) out.push(`  ${q(bar)},`);
      out.push('])');
    }
    out.push('');
  }
  if (model.drums) {
    const kitIds = Object.keys(model.drums.instruments || {});
    for (const line of DRUM_HELPER_LINES) out.push(line);
    for (const [id, pat] of Object.entries(model.drumPatterns || {})) {
      const bars = normalizeDrumPatternBars(pat.bars, kitIds);
      out.push(formatDrumPhrase(id, bars));
    }
    out.push('');
  }
  const autoExprs = autoMapFor(model);
  // Voice-limited copies for mono / voice cap overlay voices.
  const voicePhrases = new Map();
  const extraPhrases = [];
  for (const osc of model.oscillators || []) {
    const used = new Set();
    const lanes = oscVoiceLimit(osc).polyphony === 'mono' ? oscLanes(osc).slice(0, 1) : oscLanes(osc);
    for (const lane of lanes) {
      for (const sec of model.form || []) {
        const pid = effectivePattern(model, sec, osc, lane);
        if (pid) used.add(pid);
      }
    }
    for (const pid of used) {
      const bars = model.patterns[pid]?.bars || ['~'];
      const limited = barsForVoice(bars, osc);
      if (limited.some((b, i) => b !== bars[i])) {
        const varName = `${pid}__${osc.id}`;
        voicePhrases.set(`${osc.id}:${pid}`, varName);
        extraPhrases.push({ varName, bars: limited });
      }
    }
  }
  if (extraPhrases.length) {
    out.push('// overlay voice-limited copies (mono / voice cap)');
    for (const extra of extraPhrases) {
      out.push(`const ${extra.varName} = rigOverlayPhrase([`);
      for (const bar of extra.bars) out.push(`  ${q(bar)},`);
      out.push('])');
    }
    out.push('');
  }
  const oscs = model.oscillators || [];
  if (oscs.length || model.drums) {
    out.push('const rigOverlayInstruments = {');
    if (oscs.length) {
      out.push('  rig: {');
      out.push("    name: 'Oscillators',");
      for (const osc of oscs) {
        if (toneOwnerOf(model, osc) !== osc) continue;
        const presetKey = RIG_PRESETS[osc.preset] ? osc.preset : 'acid';
        out.push(`    ${osc.id}: {`);
        out.push(`      name: ${q(osc.name)},`);
        for (const def of presetParams(presetKey)) {
          const val = Number.isFinite(Number(osc.params?.[def.key])) ? Number(osc.params[def.key]) : def.def;
          out.push(`      ${def.key}: slider(${num(val)}, ${num(def.min)}, ${num(def.max)}, ${num(def.step)}),`);
        }
        out.push('    },');
      }
      out.push('  },');
    }
    if (model.drums) {
      out.push(`  ${DRUM_GROUP}: {`);
      out.push(`    name: ${q(model.drums.name || 'Drum Machine')},`);
      for (const [instId, inst] of Object.entries(model.drums.instruments || {})) {
        out.push(`    ${instId}: {`);
        out.push(`      name: ${q(inst.name || instId)},`);
        for (const def of DRUM_PARAM_DEFS) {
          const val = Number.isFinite(Number(inst.params?.[def.key])) ? Number(inst.params[def.key]) : def.def;
          out.push(`      ${def.key}: slider(${num(val)}, ${num(def.min)}, ${num(def.max)}, ${num(def.step)}),`);
        }
        out.push('    },');
      }
      out.push('  },');
      out.push('  maindrum: {');
      out.push("    name: 'Main Drummer',");
      out.push('    machine: {');
      out.push("      name: 'Main Drummer',");
      out.push(`      vol: slider(${num(model.mainDrummer ?? 1)}, 0, 1.5, 0.01),`);
      out.push('    },');
      out.push('  },');
    }
    out.push('}');
    if (oscs.length) out.push('const rigOverlay = rigOverlayInstruments.rig');
    if (model.drums) out.push(`const { ${DRUM_GROUP}, maindrum } = rigOverlayInstruments`);
    out.push('');
  }
  if ((model.oscillators || []).some((o) => RIG_PRESETS[o.preset]?.panelOnly)) {
    out.push('// panel-only voice preset: sound requires the STRUDEX panel runtime');
  }
  out.push('// live override hook + automation for overlay lanes');
  out.push('const rigLive = (target, pat) => pat.fmap((v) => {');
  out.push('  const live = globalThis.__rigLive');
  out.push('  const o = live ? live[target] : undefined');
  out.push('  return o === undefined ? v : o');
  out.push('})');
  if (autoExprs.size) {
    out.push('const RIG_AUTO = {');
    for (const [target, expr] of autoExprs) out.push(`  ${q(target)}: ${expr},`);
    out.push('}');
  }
  out.push('');
  const patVar = (pid, oscId) => voicePhrases.get(`${oscId}:${pid}`) || pid;
  let laneCount = 0;
  for (const osc of oscs) {
    const preset = RIG_PRESETS[osc.preset] ? osc.preset : 'acid';
    const owner = toneOwnerOf(model, osc);
    const oscCopy = { ...osc, preset };
    const lanes = oscVoiceLimit(osc).polyphony === 'mono' ? oscLanes(osc).slice(0, 1) : oscLanes(osc);
    for (const lane of lanes) {
      const spans = overlaySpans(model, oscCopy, lane);
      if (!spans.some((s) => s.pat)) continue;
      laneCount++;
      if (spans.length === 1) {
        out.push(`$: ${overlayLaneText(patVar(spans[0].pat, osc.id), oscCopy, autoExprs, owner.id)}`);
      } else {
        out.push('$: arrange(');
        for (const sp of spans) {
          if (!sp.pat) out.push(`  [${sp.bars}, silence],`);
          else {
            const lt = indentLines(overlayLaneText(patVar(sp.pat, osc.id), oscCopy, autoExprs, owner.id), '  ');
            out.push(`  [${sp.bars}, ${lt}],`);
          }
        }
        out.push(')');
      }
      out.push('');
    }
  }
  if (model.drums) {
    for (const lane of compileDrumLanes({
      form: model.form,
      drums: model.drums,
      patterns: model.drumPatterns || {},
      kitVar: DRUM_GROUP,
    })) {
      laneCount++;
      out.push(lane);
      out.push('');
    }
  }
  for (const mod of model.modules || []) {
    laneCount++;
    out.push(moduleLane(model, mod, autoExprs));
    out.push('');
  }
  if (!laneCount) out.push('// no active overlay lanes');
  out.push(OVERLAY_END);
  return out.join('\n');
}

// ── write back ───────────────────────────────────────────────────

export function writeHybrid(src, model) {
  if (!model) return src;
  const edits = [];
  if (!model.overlayOnly) {
    const formLit = findConstLiteral(src, 'FORM', '[');
    if (formLit) edits.push({ start: formLit.start, end: formLit.end, text: formatForm(model.form) });
    const voicesLit = findConstLiteral(src, 'VOICES', '{');
    if (voicesLit && Array.isArray(model.voices) && model.voices.length) {
      edits.push({
        start: voicesLit.start,
        end: voicesLit.end,
        text: formatVoices({ groups: model.voiceGroups, voices: model.voices, explicit: model.voiceExplicit }),
      });
    }
    if (model.nativeAutomationDirty && model.nativeAutomation) {
      const auLit = findConstLiteral(src, 'AUTOMATION', '[');
      if (auLit) edits.push({ start: auLit.start, end: auLit.end, text: formatAutomation(model.nativeAutomation, 'path') });
    }
  }
  if (model.instrumentDirty) {
    for (const inst of Object.values(model.partInstruments || {})) {
      if (!inst?.path?.length) continue;
      const leaf = findInstrumentLeaf(src, inst.path);
      if (!leaf) continue;
      const fields = [];
      if (inst.name) fields.push(`name: ${q(inst.name)}`);
      for (const [key, spec] of Object.entries(inst.params || {})) {
        fields.push(`${jsKey(key)}: slider(${num(spec.value)}, ${num(spec.min)}, ${num(spec.max)}, ${num(spec.step)})`);
      }
      for (const ex of inst.extras || []) fields.push(`${jsKey(ex.key)}: ${ex.raw}`);
      edits.push({ start: leaf.open, end: leaf.end, text: `{ ${fields.join(', ')} }` });
    }
  }
  edits.sort((a, b) => b.start - a.start);
  let out = src;
  for (const e of edits) out = out.slice(0, e.start) + e.text + out.slice(e.end);
  const region = compileOverlayRegion(model);
  const existing = findOverlayRegion(out);
  if (existing) {
    if (region) out = out.slice(0, existing.start) + region + out.slice(existing.end);
    else out = (out.slice(0, existing.start).replace(/\n{3,}$/, '\n\n') + out.slice(existing.end).replace(/^\n+/, '')).replace(/\n+$/, '\n');
  } else if (region) {
    out = out.replace(/\s+$/, '') + '\n\n' + region + '\n';
  }
  return out;
}

export { OVERLAY_BEGIN, OVERLAY_END };
