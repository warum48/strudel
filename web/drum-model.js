// Pure model for the editable drum machine used by hybrid/RIG tracks.
// No DOM and no Strudel imports: Node tests and the browser panel share it.
//
// A drum pattern is a `const DP1 = drumPhrase({ kick: ['x ~ ...'], ... })`
// constant. Bars are step strings (16 steps by default); each token is:
//   ~ rest · x hit · X accent · o ghost

import { hash5 } from './pure.js';

export const DRUM_CELL_KEY = 'drums';
export const DRUM_GROUP = 'drumKit';
export const DRUM_MAX_STEPS = 64;
export const DRUM_STARTER_STEPS = 16;
export const DRUM_VEL_MIN = 0.05;
export const DRUM_VEL_MAX = 1.5;

export const DRUM_PARAM_DEFS = [
  { key: 'vol', label: 'vol', def: 0.5, min: 0, max: 2, step: 0.01 },
  { key: 'cut', label: 'cut', def: 8000, min: 50, max: 12000, step: 10 },
  { key: 'decay', label: 'decay', def: 0.18, min: 0.01, max: 2, step: 0.01 },
  { key: 'pan', label: 'pan', def: 0.5, min: 0, max: 1, step: 0.01 },
];

export const DRUM_BANKS = [
  'RolandTR909', 'RolandTR808', 'LinnDrum', 'LinnLM1', 'OberheimDMX',
  'SimmonsSDS5', 'RolandTR707', 'KorgDDM110', 'RolandTR606',
];

export const DRUM_SOUNDS = ['bd', 'sd', 'hh', 'oh', 'cp', 'rim', 'lt', 'mt', 'ht', 'rd', 'cr'];

const DEFAULT_KIT = {
  kick: { name: 'Kick', sound: 'bd', bank: 'RolandTR909', vol: 0.55, cut: 6000, decay: 0.22, pan: 0.5 },
  snare: { name: 'Snare', sound: 'sd', bank: 'RolandTR909', vol: 0.38, cut: 9000, decay: 0.16, pan: 0.5 },
  hat: { name: 'Hat', sound: 'hh', bank: 'RolandTR909', vol: 0.22, cut: 11000, decay: 0.06, pan: 0.56 },
  clap: { name: 'Clap', sound: 'cp', bank: 'RolandTR909', vol: 0.3, cut: 8000, decay: 0.14, pan: 0.5 },
  tom: { name: 'Tom', sound: 'lt', bank: 'RolandTR909', vol: 0.32, cut: 5000, decay: 0.25, pan: 0.46 },
  perc: { name: 'Perc', sound: 'rim', bank: 'RolandTR909', vol: 0.25, cut: 9000, decay: 0.08, pan: 0.6 },
};

const DEFAULT_KIT_ORDER = Object.keys(DEFAULT_KIT);
const VALID_TOKENS = new Set(['~', 'x', 'X', 'o']);
// A hit token is a base (`x` normal, `X` accent, `o` ghost) optionally
// followed by an explicit per-hit volume, e.g. `x0.72` (Korg Gadget style).
const DRUM_TOKEN_RE = /^(?:~|[xXo](?:\d*\.?\d+)?)$/;
const DRUM_BASE_VEL = { x: 1, X: 1.3, o: 0.45 };

const cap = (s) => String(s || '').slice(0, 1).toUpperCase() + String(s || '').slice(1);
const clampNum = (v, min, max, fallback) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
};

function clone(x) {
  return JSON.parse(JSON.stringify(x));
}

function rangesFor() {
  return Object.fromEntries(DRUM_PARAM_DEFS.map((d) => [d.key, [d.min, d.max, d.step]]));
}

function defaultParamsFor(kitDef) {
  const params = {};
  for (const def of DRUM_PARAM_DEFS) {
    const raw = kitDef && Object.prototype.hasOwnProperty.call(kitDef, def.key)
      ? kitDef[def.key]
      : def.def;
    params[def.key] = clampNum(raw, def.min, def.max, def.def);
  }
  return params;
}

export function defaultDrumKit() {
  const out = {};
  for (const id of DEFAULT_KIT_ORDER) {
    const d = DEFAULT_KIT[id];
    out[id] = {
      name: d.name,
      sound: d.sound,
      bank: d.bank,
      params: defaultParamsFor(d),
      ranges: rangesFor(),
    };
  }
  return out;
}

export function drumInstrumentLabel(id, name) {
  if (name) return String(name);
  const d = DEFAULT_KIT[id];
  return d ? d.name : cap(id);
}

export function normalizeDrumInstrument(raw, id) {
  if (!id || !/^[A-Za-z_$][\w$]*$/.test(id)) return null;
  const def = DEFAULT_KIT[id] || {};
  const obj = raw && typeof raw === 'object' ? raw : {};
  const sound = typeof obj.sound === 'string' && obj.sound.trim() ? obj.sound.trim() : (def.sound || 'bd');
  const bank = typeof obj.bank === 'string' ? obj.bank.trim() : (def.bank || '');
  const params = {};
  const rawParams = obj.params && typeof obj.params === 'object' ? obj.params : {};
  for (const defp of DRUM_PARAM_DEFS) {
    const base = Object.prototype.hasOwnProperty.call(def, defp.key) ? def[defp.key] : defp.def;
    const val = Object.prototype.hasOwnProperty.call(rawParams, defp.key)
      ? rawParams[defp.key]
      : (Object.prototype.hasOwnProperty.call(obj, defp.key) ? obj[defp.key] : base);
    params[defp.key] = clampNum(val, defp.min, defp.max, defp.def);
  }
  return {
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : drumInstrumentLabel(id),
    sound,
    bank,
    params,
    ranges: rangesFor(),
  };
}

export function normalizeDrums(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const rawInst = raw.instruments && typeof raw.instruments === 'object' ? raw.instruments : null;
  if (!rawInst) return null;
  const instruments = {};
  for (const [id, val] of Object.entries(rawInst)) {
    const inst = normalizeDrumInstrument(val, id);
    if (inst) instruments[id] = inst;
  }
  if (!Object.keys(instruments).length) return null;
  const id = typeof raw.id === 'string' && /^[A-Za-z_$][\w$]*$/.test(raw.id) ? raw.id : DRUM_CELL_KEY;
  const defaultPattern = typeof raw.defaultPattern === 'string' && /^[A-Za-z_$][\w$]*$/.test(raw.defaultPattern)
    ? raw.defaultPattern
    : null;
  return {
    id,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Drum Machine',
    defaultPattern,
    instruments,
  };
}

export function drumBarTokens(text) {
  const raw = String(text || '').trim();
  if (!raw) return [];
  return raw.split(/\s+/).filter(Boolean).map((t) => (DRUM_TOKEN_RE.test(t) ? t : '~'));
}

export function drumTokensText(tokens) {
  return (tokens || []).map((t) => (DRUM_TOKEN_RE.test(t) ? t : '~')).join(' ');
}

export function drumTokenBase(tok) {
  const s = String(tok ?? '');
  if (s === '~' || !/^[xXo]/.test(s)) return '~';
  return s[0];
}

export function drumTokenVelocity(tok) {
  const s = String(tok ?? '');
  if (s === '~' || !DRUM_TOKEN_RE.test(s)) return 0;
  const base = s[0];
  if (s.length === 1) return DRUM_BASE_VEL[base];
  const n = Number(s.slice(1));
  return Number.isFinite(n) && n > 0 ? Math.min(DRUM_VEL_MAX, n) : DRUM_BASE_VEL[base];
}

// Build a hit token for a base type and a per-hit velocity (0.05..1.5).
// Default base velocities collapse back to the short tokens x / X / o.
export function drumTokenWithVelocity(tok, vel) {
  const base = drumTokenBase(tok) === '~' ? 'x' : drumTokenBase(tok);
  const n = Number(vel);
  const v = Math.min(DRUM_VEL_MAX, Math.max(DRUM_VEL_MIN, Number.isFinite(n) ? n : 1));
  const q = Math.round(v * 20) / 20;
  if (base === 'x' && q === 1) return 'x';
  if (base === 'X' && q === 1.3) return 'X';
  if (base === 'o' && q === 0.45) return 'o';
  return base + String(Math.round(q * 100) / 100);
}

export function drumNextToken(tok, shift = false) {
  const base = drumTokenBase(tok);
  if (!shift) return base === '~' ? 'x' : '~';
  if (base === '~') return 'X';
  if (base === 'x') return 'X';
  if (base === 'X') return 'o';
  return 'x';
}

export function emptyDrumBars(kitIds, barCount = 1, steps = DRUM_STARTER_STEPS) {
  const bars = Math.max(1, Math.round(Number(barCount) || 1));
  const n = Math.max(1, Math.min(DRUM_MAX_STEPS, Math.round(Number(steps) || DRUM_STARTER_STEPS)));
  const rest = new Array(n).fill('~').join(' ');
  const out = {};
  for (const id of kitIds || []) out[id] = new Array(bars).fill(rest);
  return out;
}

const STARTER_PATTERNS = {
  kick: 'x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~',
  snare: '~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~',
  hat: 'x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~',
  clap: '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  tom: '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  perc: '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~',
};

export function starterDrumBars(kitIds, steps = DRUM_STARTER_STEPS) {
  const ids = kitIds && kitIds.length ? kitIds : DEFAULT_KIT_ORDER;
  const n = Math.max(1, Math.min(DRUM_MAX_STEPS, Math.round(Number(steps) || DRUM_STARTER_STEPS)));
  const out = {};
  for (const id of ids) {
    const base = STARTER_PATTERNS[id] || STARTER_PATTERNS.perc;
    const toks = drumBarTokens(base);
    const row = [];
    for (let s = 0; s < n; s++) {
      // 16-step starters map straight to 16; other grids resample by index.
      const idx = n === toks.length ? s : Math.floor((s * toks.length) / n);
      row.push(toks[idx] || '~');
    }
    out[id] = [row.join(' ')];
  }
  return out;
}

export function normalizeDrumPatternBars(raw, kitIds, barCountIn = null, stepsIn = null) {
  const ids = kitIds && kitIds.length ? kitIds : Object.keys(raw || {});
  const rows = {};
  let maxBars = 1;
  let maxSteps = DRUM_STARTER_STEPS;
  for (const id of ids) {
    const val = raw?.[id];
    const arr = Array.isArray(val) ? val : (typeof val === 'string' ? [val] : []);
    rows[id] = arr.map((b) => (Array.isArray(b) ? drumBarTokens(b.join(' ')) : drumBarTokens(b)));
    maxBars = Math.max(maxBars, rows[id].length);
    for (const toks of rows[id]) maxSteps = Math.max(maxSteps, toks.length);
  }
  const bars = Math.max(1, Math.round(Number(barCountIn) || maxBars));
  const steps = Math.max(1, Math.min(DRUM_MAX_STEPS, Math.round(Number(stepsIn) || maxSteps)));
  const out = {};
  for (const id of ids) {
    const src = rows[id] || [];
    const list = [];
    for (let b = 0; b < bars; b++) {
      const toks = (src[b] || []).slice(0, steps);
      while (toks.length < steps) toks.push('~');
      list.push(toks.join(' '));
    }
    out[id] = list;
  }
  return out;
}

// ── source scanner (comments/strings aware) ───────────────────────

function codeMask(src) {
  const mask = new Array(src.length).fill(true);
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    const d = src[i + 1];
    if (c === '/' && d === '/') {
      while (i < src.length && src[i] !== '\n') { mask[i] = false; i++; }
    } else if (c === '/' && d === '*') {
      mask[i] = false; mask[i + 1] = false; i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) { mask[i] = false; i++; }
      if (i < src.length) { mask[i] = false; mask[i + 1] = false; i += 2; }
    } else if (c === "'" || c === '"' || c === '`') {
      const q = c;
      i++;
      while (i < src.length) {
        if (src[i] === '\\') { mask[i] = false; if (i + 1 < src.length) mask[i + 1] = false; i += 2; continue; }
        if (src[i] === q) { i++; break; }
        mask[i] = false; i++;
      }
    } else i++;
  }
  return mask;
}

function matchBracket(src, open, mask, openCh, closeCh) {
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (!mask[i]) continue;
    if (src[i] === openCh) depth++;
    else if (src[i] === closeCh) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function readStringAt(src, i) {
  const q = src[i];
  if (q !== "'" && q !== '"' && q !== '`') return null;
  let j = i + 1;
  let value = '';
  while (j < src.length) {
    const c = src[j];
    if (c === '\\') {
      const n = src[j + 1] ?? '';
      value += n === 'n' ? '\n' : n === 't' ? '\t' : n;
      j += 2;
      continue;
    }
    if (c === q) return { start: i, end: j + 1, value, quote: q };
    value += c;
    j++;
  }
  return null;
}

function stringsInRange(src, from, to, mask) {
  const out = [];
  let i = from;
  while (i < to) {
    if (mask[i] && (src[i] === "'" || src[i] === '"' || src[i] === '`')) {
      const s = readStringAt(src, i);
      if (!s) break;
      out.push(s);
      i = s.end;
    } else i++;
  }
  return out;
}

function skipWs(src, i, mask) {
  while (i < src.length && (!mask[i] || /\s/.test(src[i]))) i++;
  return i;
}

export function scanDrumPhrases(src) {
  const list = [];
  if (!src) return list;
  const mask = codeMask(src);
  const re = /(?:^|\n)[ \t]*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*drumPhrase\s*\(\s*\{/g;
  let m;
  while ((m = re.exec(src))) {
    const nameIdx = m.index + m[0].indexOf(m[1]);
    if (!mask[nameIdx]) continue;
    const objOpen = m.index + m[0].length - 1;
    const objClose = matchBracket(src, objOpen, mask, '{', '}');
    if (objClose < 0) continue;
    const kwAt = m[0].search(/\b(?:const|let|var)\b/);
    const constStart = m.index + (kwAt >= 0 ? kwAt : 0);
    let constEnd = objClose + 1;
    while (constEnd < src.length && /\s/.test(src[constEnd])) constEnd++;
    if (src[constEnd] === ')') constEnd++;
    const rows = {};
    const ids = [];
    let i = objOpen + 1;
    while (i < objClose) {
      i = skipWs(src, i, mask);
      while (i < objClose && src[i] === ',') i = skipWs(src, i + 1, mask);
      if (i >= objClose) break;
      if (!/[A-Za-z_$]/.test(src[i])) break;
      let j = i;
      while (j < objClose && /[\w$]/.test(src[j])) j++;
      const inst = src.slice(i, j);
      i = skipWs(src, j, mask);
      if (src[i] !== ':') break;
      i = skipWs(src, i + 1, mask);
      let literals = [];
      if (src[i] === '[') {
        const arrClose = matchBracket(src, i, mask, '[', ']');
        if (arrClose < 0) break;
        literals = stringsInRange(src, i + 1, arrClose, mask);
        i = arrClose + 1;
      } else if (mask[i] && (src[i] === "'" || src[i] === '"' || src[i] === '`')) {
        const s = readStringAt(src, i);
        if (s) { literals = [s]; i = s.end; }
      }
      if (literals.length) {
        const bars = literals.map((lit) => ({
          value: lit.value.trim(),
          tokens: drumBarTokens(lit.value),
          start: lit.start,
          end: lit.end,
          quote: lit.quote || "'",
        }));
        rows[inst] = { label: drumInstrumentLabel(inst), bars };
        ids.push(inst);
      }
      // advance to next comma at object depth
      while (i < objClose) {
        if (mask[i] && src[i] === ',') { i++; break; }
        if (mask[i] && src[i] === '{') {
          const e = matchBracket(src, i, mask, '{', '}');
          i = e < 0 ? objClose : e + 1;
        } else if (mask[i] && src[i] === '[') {
          const e = matchBracket(src, i, mask, '[', ']');
          i = e < 0 ? objClose : e + 1;
        } else i++;
      }
    }
    if (!ids.length) continue;
    let barCount = 1;
    let steps = 1;
    for (const id of ids) {
      barCount = Math.max(barCount, rows[id].bars.length);
      for (const b of rows[id].bars) steps = Math.max(steps, b.tokens.length);
    }
    const sourceKey = ids.map((id) => rows[id].bars.map((b) => b.value).join('\u0001')).join('\u0000');
    list.push({
      name: m[1],
      kind: 'drums',
      ids,
      rows,
      barCount,
      steps,
      sourceKey,
      start: constStart,
      end: constEnd,
      unsupported: false,
      reason: '',
    });
  }
  return list;
}

export function formatDrumPhrase(id, barsByInst, kitOrder = null) {
  const keys = [];
  for (const k of kitOrder || []) if (barsByInst && barsByInst[k]) keys.push(k);
  for (const k of Object.keys(barsByInst || {})) if (!keys.includes(k)) keys.push(k);
  const q = (s) => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n') + "'";
  const lines = [`const ${id} = drumPhrase({`];
  for (const inst of keys) {
    const bars = Array.isArray(barsByInst[inst]) ? barsByInst[inst] : [barsByInst[inst]];
    lines.push(`  ${inst}: [`);
    for (const bar of bars) lines.push(`    ${q(bar && bar.length ? bar : '~')},`);
    lines.push('  ],');
  }
  lines.push('})');
  return lines.join('\n');
}

export const DRUM_HELPER_LINES = [
  'const drumPhrase = (rows) => rows',
  "const drumHits = (bars) => m('<' + bars.map((bar) => '[' + bar.split(/\\s+/).filter(Boolean).map((t) => (t === '~' ? '~' : 'x')).join(' ') + ']').join(' ') + '>')",
  "const drumVelocity = (bars) => m('<' + bars.map((bar) => '[' + bar.split(/\\s+/).filter(Boolean).map((t) => (t === '~' ? '0' : t === 'X' ? '1.3' : t === 'o' ? '0.45' : t === 'x' ? '1' : /^[xXo]\\d*\\.?\\d+$/.test(t) ? t.slice(1) : '1')).join(' ') + ']').join(' ') + '>')",
];

export function effectiveDrumPattern(drums, sec) {
  if (!drums) return null;
  const key = drums.id || DRUM_CELL_KEY;
  const cells = sec?.cells;
  if (cells && Object.prototype.hasOwnProperty.call(cells, key)) {
    const val = cells[key];
    if (val === null) return null;
    if (typeof val === 'string') return val;
  }
  return drums.defaultPattern || null;
}

function q(s) {
  return "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n') + "'";
}

function drumRowHasHits(bars) {
  if (!Array.isArray(bars)) return false;
  return bars.some((bar) => drumBarTokens(bar).some((t) => t !== '~'));
}

function drumLaneText(inst, block, pid, drums, kitVar) {
  const kitInst = drums.instruments?.[inst] || {};
  const sound = kitInst.sound || 'bd';
  const bank = kitInst.bank || '';
  const params = `${kitVar}.${inst}`;
  const chain = [`s(${q(sound)})`];
  if (bank) chain.push(`.bank(${q(bank)})`);
  chain.push(`.struct(drumHits(${pid}.${inst}))`);
  chain.push(`.velocity(drumVelocity(${pid}.${inst}))`);
  chain.push(`.lpf(${params}.cut)`);
  chain.push(`.release(${params}.decay)`);
  chain.push(`.pan(${params}.pan)`);
  chain.push(`.gain(${params}.vol)`);
  chain.push(`.label(${q(`${DRUM_GROUP}.${inst}`)})`);
  return chain.join('');
}

export function compileDrumLanes({ form, drums, patterns, kitVar = DRUM_GROUP }) {
  if (!drums || !drums.instruments) return [];
  const lanes = [];
  const kitIds = Object.keys(drums.instruments);
  for (const inst of kitIds) {
    const spans = [];
    for (const sec of form || []) {
      const pidRaw = effectiveDrumPattern(drums, sec);
      const bars = pidRaw && patterns?.[pidRaw]?.bars?.[inst];
      const pid = pidRaw && drumRowHasHits(bars) ? pidRaw : null;
      const width = Math.max(1, Math.round(Number(sec.bars) || 1));
      const last = spans[spans.length - 1];
      if (last && last.pid === pid) last.bars += width;
      else spans.push({ bars: width, pid });
    }
    if (!spans.some((s) => s.pid)) continue;
    const active = spans.filter((s) => s.pid);
    if (spans.length === 1 && active.length === 1) {
      lanes.push(`$: ${drumLaneText(inst, active[0].bars, active[0].pid, drums, kitVar)}`);
    } else {
      const lines = ['$: arrange('];
      for (const sp of spans) {
        if (!sp.pid) lines.push(`  [${sp.bars}, silence],`);
        else lines.push(`  [${sp.bars}, ${drumLaneText(inst, sp.bars, sp.pid, drums, kitVar)}],`);
      }
      lines.push(')');
      lanes.push(lines.join('\n'));
    }
  }
  return lanes;
}

export { VALID_TOKENS };

// ── model-level edits (shared by hybrid and pure RIG models) ──────

function modelDrumPatterns(model) {
  return model?.drumPatterns && typeof model.drumPatterns === 'object' ? model.drumPatterns : null;
}

function nextDrumId(model) {
  const taken = new Set([
    ...Object.keys(model?.drumPatterns || {}),
    ...Object.keys(model?.nativePatterns || {}),
    ...Object.keys(model?.patterns || {}),
  ]);
  let i = 1;
  while (taken.has(`DP${i}`)) i++;
  return `DP${i}`;
}

export function addDrums(model) {
  if (!model) return null;
  if (model.drums) return model.drums.id || DRUM_CELL_KEY;
  const instruments = defaultDrumKit();
  model.drums = {
    id: DRUM_CELL_KEY,
    name: 'Drum Machine',
    defaultPattern: null,
    instruments,
  };
  const kitIds = Object.keys(instruments);
  const id = nextDrumId(model);
  model.drumPatterns = {
    ...(model.drumPatterns || {}),
    [id]: { bars: normalizeDrumPatternBars(starterDrumBars(kitIds), kitIds) },
  };
  model.drums.defaultPattern = id;
  return model.drums.id;
}

export function removeDrums(model) {
  if (!model?.drums) return false;
  const key = model.drums.id || DRUM_CELL_KEY;
  for (const sec of model.form || []) {
    if (sec.cells && Object.prototype.hasOwnProperty.call(sec.cells, key)) delete sec.cells[key];
  }
  model.drums = null;
  model.drumPatterns = {};
  return true;
}

export function setDrumCell(model, secIndex, value) {
  if (!model?.drums) return false;
  const sec = model.form?.[secIndex];
  if (!sec) return false;
  const key = model.drums.id || DRUM_CELL_KEY;
  if (value === undefined) {
    if (sec.cells) delete sec.cells[key];
    return true;
  }
  if (value === null) {
    if (!sec.cells) sec.cells = {};
    sec.cells[key] = null;
    return true;
  }
  if (typeof value !== 'string' || !model.drumPatterns?.[value]) return false;
  if (!sec.cells) sec.cells = {};
  sec.cells[key] = value;
  return true;
}

export function setDrumsDefaultPattern(model, id) {
  if (!model?.drums) return false;
  if (id !== null && (typeof id !== 'string' || !model.drumPatterns?.[id])) return false;
  model.drums.defaultPattern = id;
  return true;
}

export function addDrumPattern(model, opts = {}) {
  if (!model?.drums) return null;
  const kitIds = Object.keys(model.drums.instruments || {});
  const taken = new Set([
    ...Object.keys(model.drumPatterns || {}),
    ...Object.keys(model.nativePatterns || {}),
    ...Object.keys(model.patterns || {}),
  ]);
  let id = typeof opts.id === 'string' && /^[A-Za-z_$][\w$]*$/.test(opts.id) && !taken.has(opts.id)
    ? opts.id
    : null;
  if (!id) {
    let i = 1;
    while (taken.has(`DP${i}`)) i++;
    id = `DP${i}`;
  }
  const src = opts.from && model.drumPatterns?.[opts.from];
  const raw = src ? src.bars : (opts.empty ? emptyDrumBars(kitIds) : starterDrumBars(kitIds));
  model.drumPatterns = model.drumPatterns || {};
  model.drumPatterns[id] = {
    bars: normalizeDrumPatternBars(raw, kitIds, opts.bars, opts.steps),
  };
  if (!model.drums.defaultPattern) model.drums.defaultPattern = id;
  return id;
}

export function duplicateDrumPattern(model, id) {
  if (!model?.drums || !model.drumPatterns?.[id]) return null;
  return addDrumPattern(model, { from: id });
}

export function removeDrumPattern(model, id) {
  if (!model?.drums || !model.drumPatterns?.[id]) return false;
  if (model.drums.defaultPattern === id) return false;
  const key = model.drums.id || DRUM_CELL_KEY;
  for (const sec of model.form || []) {
    if (sec.cells && sec.cells[key] === id) return false;
  }
  delete model.drumPatterns[id];
  return true;
}

export function setDrumInstrumentSound(model, instId, sound) {
  const inst = model?.drums?.instruments?.[instId];
  if (!inst) return false;
  if (typeof sound !== 'string' || !sound.trim()) return false;
  inst.sound = sound.trim();
  return true;
}

export function setDrumInstrumentBank(model, instId, bank) {
  const inst = model?.drums?.instruments?.[instId];
  if (!inst) return false;
  if (typeof bank !== 'string') return false;
  inst.bank = bank.trim();
  return true;
}

// Re-read TONE slider values from a generated instrument block
// (`const instruments = { drumKit: {...} }` or rigOverlayInstruments.drumKit).
// Kit instruments sit at 4-space indent with params at 6 spaces.
export function syncKitParamsFromSource(src, groupName, drums) {
  if (!src || !drums?.instruments) return false;
  const re = new RegExp(`${groupName}: \\{`);
  const m = re.exec(src);
  if (!m) return false;
  const open = src.indexOf('{', m.index + m[0].length - 1);
  if (open < 0) return false;
  // local brace match
  let depth = 0;
  let end = -1;
  let quote = null;
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === '\\') { i++; continue; }
      if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) { end = i; break; }
    }
  }
  if (end < 0) return false;
  const body = src.slice(open + 1, end);
  const instRe = /^    ([A-Za-z_$][\w$]*): \{\n([\s\S]*?)^    \},$/gm;
  let im;
  let changed = false;
  while ((im = instRe.exec(body))) {
    const inst = drums.instruments[im[1]];
    if (!inst) continue;
    const sm = /^      ([A-Za-z_$][\w$]*): slider\(\s*(-?(?:\d+\.?\d*|\.\d+))/gm;
    let x;
    while ((x = sm.exec(im[2]))) {
      const def = DRUM_PARAM_DEFS.find((d) => d.key === x[1]);
      if (!def) continue;
      const val = Number(x[2]);
      if (!Number.isFinite(val)) continue;
      inst.params[x[1]] = Math.min(def.max, Math.max(def.min, val));
      changed = true;
    }
  }
  return changed;
}

// ── drum sound variants (test list: 3 per default kit row) ─────────
// Clicking a drum name in the phrase editor opens this list. The kit's
// `sound` / `bank` live in the RIG/HYBRID drum model and compile into
// `s('bd').bank('RolandTR909')`; the list is intentionally small for now and
// will be expanded later (plus code-defined drums).

export const DRUM_VARIANTS = {
  kick: [
    { label: 'Kick 909', sound: 'bd', bank: 'RolandTR909' },
    { label: 'Kick 808', sound: 'bd', bank: 'RolandTR808' },
    { label: 'Kick Linn', sound: 'bd', bank: 'LinnDrum' },
  ],
  snare: [
    { label: 'Snare 909', sound: 'sd', bank: 'RolandTR909' },
    { label: 'Snare 808', sound: 'sd', bank: 'RolandTR808' },
    { label: 'Snare DMX', sound: 'sd', bank: 'OberheimDMX' },
  ],
  hat: [
    { label: 'Hat 909', sound: 'hh', bank: 'RolandTR909' },
    { label: 'Hat 808', sound: 'hh', bank: 'RolandTR808' },
    { label: 'Hat 606', sound: 'hh', bank: 'RolandTR606' },
  ],
  clap: [
    { label: 'Clap 909', sound: 'cp', bank: 'RolandTR909' },
    { label: 'Clap 808', sound: 'cp', bank: 'RolandTR808' },
    { label: 'Clap 707', sound: 'cp', bank: 'RolandTR707' },
  ],
  tom: [
    { label: 'Tom 909', sound: 'lt', bank: 'RolandTR909' },
    { label: 'Tom 808', sound: 'lt', bank: 'RolandTR808' },
    { label: 'Tom DMX', sound: 'lt', bank: 'OberheimDMX' },
  ],
  perc: [
    { label: 'Rim 909', sound: 'rim', bank: 'RolandTR909' },
    { label: 'Rim 808', sound: 'rim', bank: 'RolandTR808' },
    { label: 'Rim 707', sound: 'rim', bank: 'RolandTR707' },
  ],
};

export function drumVariantsFor(instId) {
  if (DRUM_VARIANTS[instId]) return DRUM_VARIANTS[instId];
  const def = DEFAULT_KIT[instId];
  const sound = def?.sound || 'bd';
  return DRUM_BANKS.slice(0, 3).map((bank) => ({ label: `${sound} · ${bank}`, sound, bank }));
}

// ── BPM-driven random groove generator ─────────────────────────────
// Guesses a style from the track tempo and fills every kit row with a
// 16-step groove that carries per-hit velocities (Korg Gadget style blocks).

export const DRUM_STYLES = [
  { id: 'ambient', label: 'ambient', min: 0, max: 69 },
  { id: 'downtempo', label: 'downtempo', min: 70, max: 99 },
  { id: 'hiphop', label: 'hip-hop', min: 100, max: 116 },
  { id: 'house', label: 'house', min: 117, max: 129 },
  { id: 'techno', label: 'techno', min: 130, max: 139 },
  { id: 'dubstep', label: 'dubstep / half-time', min: 140, max: 152 },
  { id: 'breakbeat', label: 'breakbeat', min: 153, max: 159 },
  { id: 'dnb', label: 'drum & bass / jungle', min: 160, max: 182 },
  { id: 'gabber', label: 'gabber / hardcore', min: 183, max: 9999 },
];

export function drumStyleForBpm(bpm) {
  const n = Number(bpm);
  const v = Number.isFinite(n) && n > 0 ? n : 120;
  return DRUM_STYLES.find((s) => v >= s.min && v <= s.max) || DRUM_STYLES[3];
}

const empty16 = () => new Array(16).fill('~');
const putHit = (arr, idx, vel) => {
  if (idx < 0 || idx >= arr.length || !(vel > 0)) return;
  arr[idx] = drumTokenWithVelocity('x', vel);
};
const rnd = (seed, salt, bar, i) => hash5(seed, salt, bar, i, 16);
const vary = (base, seed, salt, bar, i, amt = 0.12) => base + (rnd(seed, salt, bar, i) - 0.5) * 2 * amt;

function styleAmbient(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const clap = empty16(); const tom = empty16(); const perc = empty16();
  putHit(kick, 0, 0.85);
  if (rnd(seed, 1, bar, 8) > 0.35) putHit(kick, 8, 0.65);
  if (rnd(seed, 1, bar, 11) > 0.6) putHit(kick, 11, 0.5);
  putHit(hat, 2, 0.32);
  putHit(hat, 6, vary(0.28, seed, 2, bar, 6, 0.06));
  putHit(hat, 10, 0.34);
  putHit(hat, 14, 0.28);
  if (rnd(seed, 3, bar, 13) > 0.5) putHit(hat, 13, 0.18);
  putHit(perc, 4, 0.3);
  putHit(perc, 12, 0.26);
  if (rnd(seed, 4, bar, 7) > 0.5) putHit(perc, 7, 0.22);
  if (rnd(seed, 5, bar, 8) > 0.55) putHit(snare, 8, 0.32);
  if (rnd(seed, 6, bar, 15) > 0.6) putHit(tom, 15, 0.3);
  return { kick, snare, hat, clap, tom, perc };
}

function styleDowntempo(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const clap = empty16(); const tom = empty16(); const perc = empty16();
  putHit(kick, 0, vary(1.05, seed, 1, bar, 0, 0.08));
  putHit(kick, rnd(seed, 1, bar, 6) > 0.5 ? 6 : 7, 0.95);
  putHit(kick, 10, vary(0.9, seed, 1, bar, 10, 0.08));
  if (rnd(seed, 1, bar, 3) > 0.55) putHit(kick, 3, 0.75);
  putHit(snare, 4, 1.1);
  putHit(snare, 12, 1.15);
  putHit(snare, rnd(seed, 2, bar, 7) > 0.5 ? 7 : 15, 0.4);
  if (rnd(seed, 2, bar, 9) > 0.65) putHit(snare, 9, 0.3);
  for (let s = 0; s < 16; s += 2) {
    putHit(hat, s, vary(s % 4 === 0 ? 0.62 : 0.45, seed, 3, bar, s, 0.08));
  }
  for (const s of [3, 7, 11, 15]) {
    if (rnd(seed, 4, bar, s) > 0.7) putHit(hat, s, 0.28);
  }
  if (rnd(seed, 5, bar, 12) > 0.45) putHit(clap, 12, 0.5);
  putHit(perc, 3, 0.45);
  if (rnd(seed, 6, bar, 11) > 0.4) putHit(perc, 11, 0.4);
  return { kick, snare, hat, clap, tom, perc };
}

function styleHiphop(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const clap = empty16(); const tom = empty16(); const perc = empty16();
  putHit(kick, 0, 1.05);
  putHit(kick, 3, 0.85);
  putHit(kick, rnd(seed, 1, bar, 9) > 0.5 ? 9 : 10, 0.9);
  if (rnd(seed, 1, bar, 8) > 0.5) putHit(kick, 8, 0.8);
  if (rnd(seed, 1, bar, 6) > 0.6) putHit(kick, 6, 0.65);
  putHit(snare, 4, 1.15);
  putHit(snare, 12, 1.2);
  putHit(snare, rnd(seed, 2, bar, 15) > 0.4 ? 15 : 7, 0.42);
  if (rnd(seed, 2, bar, 9) > 0.65) putHit(snare, 9, 0.3);
  for (let s = 0; s < 16; s += 2) putHit(hat, s, vary(s % 4 === 0 ? 0.6 : 0.42, seed, 3, bar, s, 0.08));
  for (const s of [3, 7, 11, 15]) {
    if (rnd(seed, 4, bar, s) > 0.6) putHit(hat, s, 0.3);
  }
  putHit(clap, 12, 0.5);
  putHit(perc, 2, 0.4);
  if (rnd(seed, 5, bar, 7) > 0.5) putHit(perc, 7, 0.45);
  if (rnd(seed, 5, bar, 15) > 0.6) putHit(perc, 15, 0.35);
  return { kick, snare, hat, clap, tom, perc };
}

function styleHouse(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const clap = empty16(); const tom = empty16(); const perc = empty16();
  for (let s = 0; s < 16; s += 4) putHit(kick, s, s % 8 === 0 ? 1.15 : 1.05);
  putHit(clap, 4, 1.05);
  putHit(clap, 12, 1.1);
  if (rnd(seed, 2, bar, 15) > 0.6) putHit(snare, 15, 0.35);
  for (let s = 0; s < 16; s++) {
    if (s % 4 === 2) putHit(hat, s, vary(0.6, seed, 3, bar, s, 0.06));
    else if (s % 4 === 0) putHit(hat, s, vary(0.3, seed, 3, bar, s, 0.06));
    else putHit(hat, s, vary(0.24, seed, 4, bar, s, 0.08));
  }
  for (let s = 0; s < 16; s++) {
    const v = s % 4 === 2 ? 0.42 : (rnd(seed, 5, bar, s) > 0.45 ? 0.22 : 0);
    if (v > 0) putHit(perc, s, vary(v, seed, 6, bar, s, 0.05));
  }
  return { kick, snare, hat, clap, tom, perc };
}

function styleTechno(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const clap = empty16(); const tom = empty16(); const perc = empty16();
  for (let s = 0; s < 16; s += 4) putHit(kick, s, s % 8 === 0 ? 1.25 : 1.15);
  if (rnd(seed, 1, bar, 14) > 0.65) putHit(kick, 14, 0.75);
  putHit(clap, 4, 1.05);
  putHit(clap, 12, 1.1);
  putHit(snare, 12, 0.5);
  if (rnd(seed, 2, bar, 15) > 0.5) putHit(snare, 15, 0.35);
  for (let s = 0; s < 16; s++) {
    if (s % 4 === 2) putHit(hat, s, vary(0.55, seed, 3, bar, s, 0.06));
    else if (s % 4 === 0) putHit(hat, s, vary(0.3, seed, 3, bar, s, 0.05));
    else putHit(hat, s, vary(0.27, seed, 4, bar, s, 0.1));
  }
  const percMode = rnd(seed, 5, bar, 0) > 0.5;
  for (const s of percMode ? [2, 6, 10, 14] : [3, 7, 11, 15]) {
    if (percMode || rnd(seed, 6, bar, s) > 0.3) putHit(perc, s, vary(0.4, seed, 6, bar, s, 0.08));
  }
  return { kick, snare, hat, clap, tom, perc };
}

function styleDubstep(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const clap = empty16(); const tom = empty16(); const perc = empty16();
  putHit(kick, 0, 1.3);
  if (rnd(seed, 1, bar, 10) > 0.45) putHit(kick, 10, 0.95);
  if (rnd(seed, 1, bar, 14) > 0.8) putHit(kick, 14, 0.75);
  putHit(snare, 8, 1.25);
  putHit(clap, 8, 0.65);
  putHit(snare, rnd(seed, 2, bar, 11) > 0.5 ? 11 : 15, 0.35);
  if (rnd(seed, 2, bar, 14) > 0.6) putHit(snare, 14, 0.3);
  for (let s = 0; s < 16; s++) {
    if (s % 4 === 2) putHit(hat, s, vary(0.5, seed, 3, bar, s, 0.06));
    else if (s % 2 === 0) putHit(hat, s, vary(0.35, seed, 3, bar, s, 0.06));
    else if (rnd(seed, 4, bar, s) > 0.6) putHit(hat, s, 0.26);
  }
  putHit(perc, 3, 0.45);
  if (rnd(seed, 5, bar, 11) > 0.4) putHit(perc, 11, 0.4);
  if (rnd(seed, 5, bar, 7) > 0.5) putHit(perc, 7, 0.35);
  return { kick, snare, hat, clap, tom, perc };
}

function styleBreakbeat(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const clap = empty16(); const tom = empty16(); const perc = empty16();
  putHit(kick, 0, 1.1);
  putHit(kick, 2, 0.85);
  putHit(kick, 8, 1.0);
  putHit(kick, 10, 0.9);
  if (rnd(seed, 1, bar, 6) > 0.5) putHit(kick, 6, 0.7);
  putHit(snare, 4, 1.15);
  putHit(snare, 12, 1.2);
  putHit(snare, 7, 0.45);
  putHit(snare, 15, 0.4);
  if (rnd(seed, 2, bar, 9) > 0.5) putHit(snare, 9, 0.3);
  for (let s = 0; s < 16; s++) {
    if (s % 4 === 0) putHit(hat, s, vary(0.5, seed, 3, bar, s, 0.06));
    else if (s % 2 === 0) putHit(hat, s, vary(0.42, seed, 3, bar, s, 0.06));
    else putHit(hat, s, vary(0.28, seed, 4, bar, s, 0.08));
  }
  putHit(clap, 12, 0.6);
  putHit(perc, 3, 0.4);
  putHit(perc, 11, 0.45);
  if (rnd(seed, 5, bar, 14) > 0.4) putHit(perc, 14, 0.35);
  return { kick, snare, hat, clap, tom, perc };
}

function styleDnb(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const clap = empty16(); const tom = empty16(); const perc = empty16();
  putHit(kick, 0, 1.2);
  putHit(kick, 10, 1.05);
  if (rnd(seed, 1, bar, 6) > 0.5) putHit(kick, 6, 0.75);
  if (rnd(seed, 1, bar, 11) > 0.7) putHit(kick, 11, 0.7);
  if (rnd(seed, 1, bar, 2) > 0.8) putHit(kick, 2, 0.6);
  putHit(snare, 4, 1.25);
  putHit(snare, 12, 1.3);
  putHit(snare, 7, 0.42);
  putHit(snare, 15, 0.45);
  if (rnd(seed, 2, bar, 9) > 0.5) putHit(snare, 9, 0.3);
  if (rnd(seed, 2, bar, 13) > 0.7) putHit(snare, 13, 0.3);
  for (let s = 0; s < 16; s++) {
    if (s % 4 === 2) putHit(hat, s, vary(0.55, seed, 3, bar, s, 0.06));
    else if (s % 4 === 0) putHit(hat, s, vary(0.5, seed, 3, bar, s, 0.06));
    else if (s % 2 === 0) putHit(hat, s, vary(0.42, seed, 3, bar, s, 0.06));
    else putHit(hat, s, vary(0.25, seed, 4, bar, s, 0.1));
  }
  putHit(clap, 12, 0.55);
  putHit(perc, 3, 0.4);
  putHit(perc, 6, 0.35);
  putHit(perc, 11, 0.4);
  if (rnd(seed, 5, bar, 14) > 0.4) putHit(perc, 14, 0.35);
  return { kick, snare, hat, clap, tom, perc };
}

function styleGabber(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const clap = empty16(); const tom = empty16(); const perc = empty16();
  for (let s = 0; s < 16; s += 4) putHit(kick, s, 1.4);
  putHit(snare, 4, 1.15);
  putHit(snare, 12, 1.2);
  putHit(clap, 12, 0.7);
  for (let s = 0; s < 16; s++) {
    if (s % 4 === 2) putHit(hat, s, vary(0.55, seed, 3, bar, s, 0.05));
    else if (s % 2 === 0) putHit(hat, s, vary(0.35, seed, 3, bar, s, 0.05));
    else putHit(hat, s, vary(0.28, seed, 4, bar, s, 0.08));
  }
  for (let s = 0; s < 16; s++) {
    if (rnd(seed, 5, bar, s) > 0.55) putHit(perc, s, vary(0.32, seed, 6, bar, s, 0.06));
  }
  return { kick, snare, hat, clap, tom, perc };
}

const STYLE_GEN = {
  ambient: styleAmbient,
  downtempo: styleDowntempo,
  hiphop: styleHiphop,
  house: styleHouse,
  techno: styleTechno,
  dubstep: styleDubstep,
  breakbeat: styleBreakbeat,
  dnb: styleDnb,
  gabber: styleGabber,
};

function addFill(rows, seed, bar) {
  const tom = rows.tom || empty16();
  putHit(tom, 12, 0.65 + rnd(seed, 90, bar, 12) * 0.2);
  putHit(tom, 14, 0.8 + rnd(seed, 91, bar, 14) * 0.2);
  rows.tom = tom;
  if (rows.snare) {
    putHit(rows.snare, 13, 0.55);
    putHit(rows.snare, 15, 0.8);
  }
}

function resampleDrumTokens(tokens, steps) {
  const len = tokens.length;
  if (steps === len) return tokens.slice();
  const out = [];
  if (steps < len) {
    for (let i = 0; i < steps; i++) {
      const a = Math.floor((i * len) / steps);
      const b = Math.max(a + 1, Math.floor(((i + 1) * len) / steps));
      let pick = '~';
      for (let j = a; j < b; j++) if (tokens[j] && tokens[j] !== '~') { pick = tokens[j]; break; }
      out.push(pick);
    }
  } else {
    const f = steps / len;
    for (let i = 0; i < steps; i++) {
      const aligned = Number.isInteger(f) ? i % f === 0 : Math.abs(i - Math.round(i / f) * f) < 0.5;
      out.push(aligned ? tokens[Math.min(len - 1, Math.floor(i / f))] : '~');
    }
  }
  return out;
}

export function generateDrumsForBpm(bpm, opts = {}) {
  const bpmNum = Number(bpm);
  const style = (opts.style && DRUM_STYLES.find((s) => s.id === opts.style)) || drumStyleForBpm(bpmNum);
  const steps = Math.max(4, Math.min(DRUM_MAX_STEPS, Math.round(Number(opts.steps) || 16)));
  const barCount = Math.max(1, Math.min(8, Math.round(Number(opts.bars) || 1)));
  const seed = Math.max(1, Math.round(Number(opts.seed) || 1));
  const kitIds = Array.isArray(opts.kitIds) && opts.kitIds.length ? opts.kitIds : DEFAULT_KIT_ORDER;
  const gen = STYLE_GEN[style.id] || styleDowntempo;
  const rows = {};
  for (const id of kitIds) rows[id] = [];
  for (let b = 0; b < barCount; b++) {
    const src = gen(seed, b, barCount);
    if (barCount > 1 && b === barCount - 1) addFill(src, seed, b);
    for (const id of kitIds) {
      const arr = src[id] || empty16();
      rows[id].push(resampleDrumTokens(arr, steps));
    }
  }
  return {
    bpm: Number.isFinite(bpmNum) && bpmNum > 0 ? bpmNum : null,
    style: { id: style.id, label: style.label },
    seed,
    steps,
    bars: rows,
  };
}
