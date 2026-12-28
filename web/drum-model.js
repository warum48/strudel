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

// Banks that exist in the prebaked tidal-drum-machines map. Every entry here
// is a real `bank` value (`s('bd').bank('RolandTR909')` -> RolandTR909_bd).
export const DRUM_BANKS = [
  'RolandTR909', 'RolandTR808', 'RolandTR707', 'RolandTR727', 'RolandTR606',
  'RolandTR626', 'RolandTR505', 'RolandR8', 'RolandMT32', 'RolandD70',
  'RolandD110', 'RolandCompurhythm8000', 'RolandCompurhythm1000',
  'RolandCompurhythm78', 'RolandS50', 'RolandJD990', 'RolandMC303',
  'LinnDrum', 'LinnLM1', 'LinnLM2', 'Linn9000',
  'OberheimDMX', 'AkaiXR10', 'AkaiMPC60', 'AkaiLinn',
  'AlesisHR16', 'AlesisSR16', 'BossDR550', 'BossDR220', 'BossDR110', 'BossDR55',
  'CasioRZ1', 'EmuSP12', 'EmuDrumulator', 'KorgDDM110', 'KorgM1', 'KorgT3',
  'KorgKR55', 'KorgKRZ', 'YamahaRY30', 'YamahaRX5', 'YamahaRX21', 'YamahaRM50',
  'YamahaTG33', 'SimmonsSDS5', 'SimmonsSDS400', 'SakataDPM48', 'XdrumLM8953',
  'MFB512', 'SequentialCircuitsDrumtracks', 'DoepferMS404', 'SoundmastersR88',
];

// One-shot drum sounds available across the banks (see DRUM_VARIANTS for
// which bank actually carries which sound).
export const DRUM_SOUNDS = [
  'bd', 'sd', 'hh', 'oh', 'cp', 'rim', 'lt', 'mt', 'ht', 'rd', 'cr',
  'cb', 'sh', 'tb', 'perc',
];

// 16-lane kit: full acoustic kit (kick, snare, hats, toms, ride, crash) plus
// machine/percussion voices (clap, rim, cowbell, shaker, tambourine, conga,
// agogo). Defaults are TR-909 for the kit and the classic machines for perc.
const DEFAULT_KIT = {
  kick: { name: 'Kick', sound: 'bd', bank: 'RolandTR909', vol: 0.55, cut: 6000, decay: 0.22, pan: 0.5 },
  snare: { name: 'Snare', sound: 'sd', bank: 'RolandTR909', vol: 0.38, cut: 9000, decay: 0.16, pan: 0.5 },
  hat: { name: 'Hat', sound: 'hh', bank: 'RolandTR909', vol: 0.22, cut: 11000, decay: 0.06, pan: 0.56 },
  openhat: { name: 'Open Hat', sound: 'oh', bank: 'RolandTR909', vol: 0.24, cut: 10000, decay: 0.28, pan: 0.56 },
  rim: { name: 'Rim', sound: 'rim', bank: 'RolandTR909', vol: 0.28, cut: 8000, decay: 0.07, pan: 0.44 },
  clap: { name: 'Clap', sound: 'cp', bank: 'RolandTR909', vol: 0.3, cut: 8000, decay: 0.14, pan: 0.5 },
  lowtom: { name: 'Low Tom', sound: 'lt', bank: 'RolandTR909', vol: 0.32, cut: 5000, decay: 0.25, pan: 0.42 },
  midtom: { name: 'Mid Tom', sound: 'mt', bank: 'RolandTR909', vol: 0.3, cut: 5500, decay: 0.22, pan: 0.5 },
  hightom: { name: 'High Tom', sound: 'ht', bank: 'RolandTR909', vol: 0.28, cut: 6000, decay: 0.2, pan: 0.58 },
  ride: { name: 'Ride', sound: 'rd', bank: 'RolandTR909', vol: 0.2, cut: 11000, decay: 0.35, pan: 0.62 },
  crash: { name: 'Crash', sound: 'cr', bank: 'RolandTR909', vol: 0.24, cut: 11000, decay: 0.7, pan: 0.4 },
  cowbell: { name: 'Cowbell', sound: 'cb', bank: 'RolandTR808', vol: 0.22, cut: 8000, decay: 0.12, pan: 0.58 },
  shaker: { name: 'Shaker', sound: 'sh', bank: 'RolandTR626', vol: 0.18, cut: 11000, decay: 0.05, pan: 0.64 },
  tambourine: { name: 'Tambourine', sound: 'tb', bank: 'LinnDrum', vol: 0.18, cut: 11000, decay: 0.08, pan: 0.36 },
  conga: { name: 'Conga', sound: 'perc', bank: 'LinnDrum', vol: 0.26, cut: 7000, decay: 0.14, pan: 0.4 },
  agogo: { name: 'Agogo', sound: 'perc', bank: 'RolandTR727', vol: 0.2, cut: 8000, decay: 0.12, pan: 0.66 },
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
  openhat: '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  rim: '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  lowtom: '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  midtom: '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  hightom: '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  ride: '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  crash: '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  cowbell: '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  shaker: '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  tambourine: '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
  conga: '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~',
  agogo: '~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
};

export function starterDrumBars(kitIds, steps = DRUM_STARTER_STEPS) {
  const ids = kitIds && kitIds.length ? kitIds : DEFAULT_KIT_ORDER;
  const n = Math.max(1, Math.min(DRUM_MAX_STEPS, Math.round(Number(steps) || DRUM_STARTER_STEPS)));
  const out = {};
  for (const id of ids) {
    const base = STARTER_PATTERNS[id] || new Array(16).fill('~').join(' ');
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

function drumLaneText(inst, block, pid, drums, kitVar, masterVar = 'maindrum.machine.vol') {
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
  chain.push(`.gain(${params}.vol.mul(${masterVar}))`);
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

// ── drum sound variants (real sample/bank combos) ──────────────────
// Clicking a drum name in the phrase editor opens this list. The kit's
// `sound` / `bank` live in the RIG/HYBRID drum model and compile into
// `s('bd').bank('RolandTR909')`. Each entry below is a bank+sound pair that
// actually exists in tidal-drum-machines (prebaked in panel.js).

const BANK_LABELS = {
  OberheimDMX: 'DMX',
  LinnDrum: 'LinnDrum',
  LinnLM1: 'LM-1',
  LinnLM2: 'LM-2',
  Linn9000: '9000',
  SequentialCircuitsDrumtracks: 'Drumtraks',
  RolandCompurhythm1000: 'CR-1000',
  RolandCompurhythm8000: 'CR-8000',
  RolandCompurhythm78: 'CR-78',
  SimmonsSDS5: 'SDS5',
  SimmonsSDS400: 'SDS-400',
  KorgDDM110: 'DDM-110',
  XdrumLM8953: 'LM8953',
  DoepferMS404: 'MS-404',
  SoundmastersR88: 'R-88',
  MFB512: 'MFB-512',
  SakataDPM48: 'DPM-48',
  YamahaRY30: 'RY30',
  YamahaRX5: 'RX5',
  YamahaRX21: 'RX21',
  YamahaRM50: 'RM50',
  YamahaTG33: 'TG33',
};

export function drumBankLabel(bank) {
  const b = String(bank || '').trim();
  if (!b) return 'dirt';
  if (BANK_LABELS[b]) return BANK_LABELS[b];
  return b.replace(/^(Roland|Boss|Yamaha|Alesis|Akai|Korg|Casio|Emu|Linn|Xdrum|Sakata)/, '') || b;
}

const VARIANT_META = {
  kick: { label: 'Kick', sound: 'bd' },
  snare: { label: 'Snare', sound: 'sd' },
  hat: { label: 'Hat', sound: 'hh' },
  openhat: { label: 'Open Hat', sound: 'oh' },
  rim: { label: 'Rim', sound: 'rim' },
  clap: { label: 'Clap', sound: 'cp' },
  lowtom: { label: 'Low Tom', sound: 'lt' },
  midtom: { label: 'Mid Tom', sound: 'mt' },
  hightom: { label: 'High Tom', sound: 'ht' },
  ride: { label: 'Ride', sound: 'rd' },
  crash: { label: 'Crash', sound: 'cr' },
  cowbell: { label: 'Cowbell', sound: 'cb' },
  shaker: { label: 'Shaker', sound: 'sh' },
  tambourine: { label: 'Tambourine', sound: 'tb' },
  conga: { label: 'Conga', sound: 'perc' },
  agogo: { label: 'Agogo', sound: 'perc' },
};

// Bank order per lane: first entries are the most iconic versions, so the
// default (first) variant is what the row's default sound already is.
const VARIANT_BANKS = {
  kick: [
    'RolandTR909', 'RolandTR808', 'RolandTR707', 'RolandTR606', 'RolandTR626',
    'LinnDrum', 'LinnLM1', 'OberheimDMX', 'AkaiXR10', 'EmuSP12', 'BossDR550',
    'KorgDDM110', 'SimmonsSDS5', 'RolandR8', 'YamahaRY30', 'AlesisSR16',
  ],
  snare: [
    'RolandTR909', 'RolandTR808', 'RolandTR707', 'RolandTR606', 'RolandTR626',
    'LinnDrum', 'LinnLM2', 'OberheimDMX', 'AkaiXR10', 'EmuSP12', 'BossDR550',
    'KorgDDM110', 'RolandR8', 'YamahaRY30', 'SimmonsSDS5', 'AlesisHR16',
  ],
  hat: [
    'RolandTR909', 'RolandTR808', 'RolandTR707', 'RolandTR606', 'RolandTR626',
    'LinnDrum', 'LinnLM1', 'OberheimDMX', 'AkaiXR10', 'BossDR550', 'KorgDDM110',
    'RolandR8', 'YamahaRY30', 'CasioRZ1',
  ],
  openhat: [
    'RolandTR909', 'RolandTR808', 'RolandTR707', 'RolandTR606', 'RolandTR626',
    'LinnDrum', 'LinnLM1', 'OberheimDMX', 'AkaiXR10', 'BossDR550', 'KorgDDM110',
    'RolandR8', 'YamahaRY30',
  ],
  rim: [
    'RolandTR909', 'RolandTR808', 'RolandTR707', 'RolandTR626', 'LinnDrum',
    'OberheimDMX', 'AkaiXR10', 'BossDR550', 'KorgDDM110', 'RolandR8',
    'YamahaRY30', 'AlesisSR16', 'CasioRZ1',
  ],
  clap: [
    'RolandTR909', 'RolandTR808', 'RolandTR707', 'RolandTR626', 'LinnDrum',
    'OberheimDMX', 'AkaiXR10', 'EmuSP12', 'BossDR550', 'KorgDDM110', 'RolandR8',
    'YamahaRY30', 'RolandMT32',
  ],
  lowtom: [
    'RolandTR909', 'RolandTR808', 'RolandTR707', 'RolandTR606', 'RolandTR626',
    'LinnDrum', 'LinnLM1', 'OberheimDMX', 'AkaiXR10', 'BossDR550', 'KorgDDM110',
    'RolandR8', 'YamahaRY30', 'SimmonsSDS5',
  ],
  midtom: [
    'RolandTR909', 'RolandTR808', 'RolandTR707', 'RolandTR626', 'LinnDrum',
    'OberheimDMX', 'AkaiXR10', 'BossDR550', 'RolandR8', 'YamahaRY30',
    'SimmonsSDS5', 'RolandTR505', 'CasioRZ1',
  ],
  hightom: [
    'RolandTR909', 'RolandTR808', 'RolandTR707', 'RolandTR606', 'RolandTR626',
    'LinnDrum', 'LinnLM1', 'OberheimDMX', 'AkaiXR10', 'BossDR550', 'KorgDDM110',
    'RolandR8', 'YamahaRY30', 'SimmonsSDS5',
  ],
  ride: [
    'RolandTR909', 'RolandTR626', 'LinnDrum', 'LinnLM2',
    'OberheimDMX', 'AkaiXR10', 'BossDR550', 'RolandR8', 'YamahaRY30',
    'RolandTR505', 'CasioRZ1',
  ],
  crash: [
    'RolandTR909', 'RolandTR808', 'RolandTR707', 'RolandTR626', 'LinnDrum',
    'LinnLM2', 'OberheimDMX', 'AkaiXR10', 'BossDR550', 'RolandR8', 'YamahaRY30',
    'RolandTR606', 'CasioRZ1',
  ],
  cowbell: [
    'RolandTR808', 'RolandTR707', 'RolandTR626', 'LinnDrum', 'LinnLM1',
    'AkaiXR10', 'BossDR550', 'RolandR8', 'YamahaRY30', 'KorgM1', 'CasioRZ1',
    'EmuSP12', 'RolandTR505',
  ],
  shaker: [
    'RolandTR626', 'AlesisSR16', 'KorgM1', 'KorgT3', 'LinnLM1', 'LinnLM2',
    'YamahaRX5', 'YamahaTG33', 'RolandMC303', 'RolandTR808', 'RolandTR727',
    'LinnDrum', 'OberheimDMX', 'AkaiXR10', 'RolandR8', 'YamahaRY30',
  ],
  tambourine: [
    'LinnDrum', 'LinnLM1', 'LinnLM2', 'OberheimDMX', 'RolandTR707',
    'RolandTR626', 'AkaiXR10', 'BossDR550', 'RolandR8', 'YamahaRY30', 'KorgM1',
    'RolandMT32', 'Linn9000', 'YamahaRX5', 'AlesisSR16',
  ],
  conga: [
    'LinnDrum', 'Linn9000', 'KorgM1', 'RolandTR505',
    'RolandCompurhythm1000', 'RolandCompurhythm78',
  ],
  agogo: [
    'RolandTR727', 'BossDR550', 'RolandTR626', 'AkaiXR10', 'AlesisHR16',
    'RolandMT32', 'RolandS50', 'SakataDPM48', 'RolandJD990',
  ],
};

export const DRUM_VARIANTS = Object.fromEntries(
  Object.entries(VARIANT_META).map(([id, meta]) => [
    id,
    VARIANT_BANKS[id].map((bank) => ({
      label: `${meta.label} ${drumBankLabel(bank)}`,
      sound: meta.sound,
      bank,
    })),
  ]),
);

export function drumVariantsFor(instId) {
  if (DRUM_VARIANTS[instId]) return DRUM_VARIANTS[instId];
  const def = DEFAULT_KIT[instId];
  const sound = def?.sound || 'bd';
  const banks = DRUM_BANKS.filter((bank) => (VARIANT_BANKS[kickSoundLane(sound)] || []).includes(bank));
  const list = (banks.length ? banks : DRUM_BANKS).slice(0, 6);
  return list.map((bank) => ({ label: `${drumBankLabel(bank)} ${sound}`, sound, bank }));
}

function kickSoundLane(sound) {
  const hit = Object.entries(VARIANT_META).find(([, m]) => m.sound === sound);
  return hit ? hit[0] : 'kick';
}

// ── BPM-driven random groove generator ─────────────────────────────
// Guesses a style from the track tempo and writes a 16-step groove that
// carries per-hit velocities (Korg Gadget style blocks). Styles are sparse:
// only the lanes characteristic for the style get hits, the rest stay rests.

export const DRUM_STYLES = [
  { id: 'ambient', label: 'ambient', min: 0, max: 69 },
  { id: 'downtempo', label: 'downtempo', min: 70, max: 94 },
  { id: 'hiphop', label: 'hip-hop', min: 95, max: 112 },
  { id: 'house', label: 'house', min: 113, max: 124 },
  { id: 'techno', label: 'techno', min: 125, max: 134 },
  { id: 'trance', label: 'trance', min: 135, max: 142 },
  { id: 'dubstep', label: 'dubstep / half-time', min: 143, max: 152 },
  { id: 'breakbeat', label: 'breakbeat', min: 153, max: 159 },
  { id: 'dnb', label: 'drum & bass / jungle', min: 160, max: 182 },
  { id: 'gabber', label: 'gabber / hardcore', min: 183, max: 9999 },
  // Denser styles without a BPM band of their own: pick them explicitly
  // with generateDrumsForBpm(bpm, { style: 'jazz' | 'idm' }).
  { id: 'jazz', label: 'jazz / fusion', manual: true },
  { id: 'idm', label: 'IDM / glitch', manual: true },
];

export function drumStyleForBpm(bpm) {
  const n = Number(bpm);
  const v = Number.isFinite(n) && n > 0 ? n : 120;
  return DRUM_STYLES.find((s) => !s.manual && v >= s.min && v <= s.max) || DRUM_STYLES[3];
}

const empty16 = () => new Array(16).fill('~');
const putHit = (arr, idx, vel) => {
  if (idx < 0 || idx >= arr.length || !(vel > 0)) return;
  arr[idx] = drumTokenWithVelocity('x', vel);
};
const rnd = (seed, salt, bar, i) => hash5(seed, salt, bar, i, 16);
const vary = (base, seed, salt, bar, i, amt = 0.12) => base + (rnd(seed, salt, bar, i) - 0.5) * 2 * amt;

function styleAmbient(seed, bar) {
  const kick = empty16(); const hat = empty16(); const ride = empty16();
  const shaker = empty16(); const conga = empty16(); const crash = empty16();
  putHit(kick, 0, 0.85);
  if (rnd(seed, 1, bar, 8) > 0.35) putHit(kick, 8, 0.65);
  if (rnd(seed, 1, bar, 11) > 0.6) putHit(kick, 11, 0.5);
  putHit(ride, 4, 0.3);
  putHit(ride, 12, 0.26);
  if (rnd(seed, 2, bar, 10) > 0.55) putHit(ride, 10, 0.2);
  putHit(hat, 2, 0.3);
  putHit(hat, 6, vary(0.26, seed, 2, bar, 6, 0.06));
  putHit(hat, 14, 0.26);
  if (rnd(seed, 3, bar, 13) > 0.5) putHit(shaker, 13, 0.16);
  putHit(conga, 4, 0.3);
  putHit(conga, 12, 0.24);
  if (rnd(seed, 4, bar, 7) > 0.5) putHit(conga, 7, 0.22);
  if (bar === 0) putHit(crash, 0, 0.35);
  return { kick, hat, ride, shaker, conga, crash };
}

function styleDowntempo(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const openhat = empty16(); const shaker = empty16(); const conga = empty16();
  putHit(kick, 0, vary(1.05, seed, 1, bar, 0, 0.08));
  putHit(kick, rnd(seed, 1, bar, 6) > 0.5 ? 6 : 7, 0.95);
  putHit(kick, 10, vary(0.9, seed, 1, bar, 10, 0.08));
  if (rnd(seed, 1, bar, 3) > 0.55) putHit(kick, 3, 0.75);
  putHit(snare, 4, 1.1);
  putHit(snare, 12, 1.15);
  putHit(snare, rnd(seed, 2, bar, 7) > 0.5 ? 7 : 15, 0.4);
  if (rnd(seed, 2, bar, 9) > 0.65) putHit(snare, 9, 0.3);
  for (let s = 0; s < 16; s += 2) putHit(hat, s, vary(s % 4 === 0 ? 0.62 : 0.45, seed, 3, bar, s, 0.08));
  if (rnd(seed, 4, bar, 6) > 0.55) putHit(openhat, 6, 0.32);
  if (rnd(seed, 4, bar, 14) > 0.55) putHit(openhat, 14, 0.3);
  putHit(shaker, 3, 0.3);
  if (rnd(seed, 5, bar, 11) > 0.4) putHit(shaker, 11, 0.28);
  putHit(conga, 4, 0.42);
  if (rnd(seed, 6, bar, 11) > 0.45) putHit(conga, 11, 0.38);
  return { kick, snare, hat, openhat, shaker, conga };
}

function styleHiphop(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const clap = empty16(); const shaker = empty16();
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
  for (const s of [3, 7, 11, 15]) if (rnd(seed, 4, bar, s) > 0.6) putHit(hat, s, 0.3);
  putHit(clap, 12, 0.5);
  putHit(shaker, 2, 0.32);
  if (rnd(seed, 5, bar, 7) > 0.5) putHit(shaker, 7, 0.36);
  if (rnd(seed, 5, bar, 15) > 0.6) putHit(shaker, 15, 0.3);
  return { kick, snare, hat, clap, shaker };
}

function styleHouse(seed, bar) {
  const kick = empty16(); const clap = empty16(); const hat = empty16();
  const openhat = empty16(); const shaker = empty16(); const conga = empty16();
  for (let s = 0; s < 16; s += 4) putHit(kick, s, s % 8 === 0 ? 1.15 : 1.05);
  putHit(clap, 4, 1.05);
  putHit(clap, 12, 1.1);
  for (let s = 0; s < 16; s++) {
    if (s % 4 === 2) putHit(hat, s, vary(0.6, seed, 3, bar, s, 0.06));
    else if (s % 4 === 0) putHit(hat, s, vary(0.28, seed, 3, bar, s, 0.06));
    else putHit(hat, s, vary(0.2, seed, 4, bar, s, 0.08));
  }
  for (const s of [2, 6, 10, 14]) putHit(openhat, s, vary(0.5, seed, 5, bar, s, 0.06));
  for (const s of [1, 5, 9, 13]) if (rnd(seed, 6, bar, s) > 0.4) putHit(shaker, s, 0.28);
  for (const s of [3, 11]) if (rnd(seed, 7, bar, s) > 0.45) putHit(conga, s, 0.4);
  return { kick, clap, hat, openhat, shaker, conga };
}

function styleTechno(seed, bar) {
  const kick = empty16(); const clap = empty16(); const hat = empty16();
  const openhat = empty16(); const conga = empty16(); const rim = empty16();
  for (let s = 0; s < 16; s += 4) putHit(kick, s, s % 8 === 0 ? 1.25 : 1.15);
  if (rnd(seed, 1, bar, 14) > 0.65) putHit(kick, 14, 0.75);
  putHit(clap, 4, 1.05);
  putHit(clap, 12, 1.1);
  for (let s = 0; s < 16; s++) {
    if (s % 4 === 2) putHit(hat, s, vary(0.55, seed, 3, bar, s, 0.06));
    else if (s % 4 === 0) putHit(hat, s, vary(0.3, seed, 3, bar, s, 0.05));
    else if (rnd(seed, 4, bar, s) > 0.35) putHit(hat, s, vary(0.26, seed, 4, bar, s, 0.1));
  }
  for (const s of [2, 6, 10, 14]) if (rnd(seed, 5, bar, s) > 0.35) putHit(openhat, s, vary(0.48, seed, 5, bar, s, 0.06));
  const percMode = rnd(seed, 6, bar, 0) > 0.5;
  for (const s of percMode ? [3, 7, 11, 15] : [2, 10]) {
    if (rnd(seed, 7, bar, s) > 0.3) putHit(conga, s, vary(0.38, seed, 7, bar, s, 0.08));
  }
  if (rnd(seed, 8, bar, 7) > 0.55) putHit(rim, 7, 0.4);
  if (rnd(seed, 8, bar, 13) > 0.6) putHit(rim, 13, 0.34);
  return { kick, clap, hat, openhat, conga, rim };
}

function styleTrance(seed, bar) {
  const kick = empty16(); const clap = empty16(); const openhat = empty16();
  const hat = empty16(); const shaker = empty16(); const crash = empty16();
  for (let s = 0; s < 16; s += 4) putHit(kick, s, 1.2);
  putHit(clap, 4, 1.05);
  putHit(clap, 12, 1.1);
  for (const s of [2, 6, 10, 14]) putHit(openhat, s, vary(0.55, seed, 2, bar, s, 0.05));
  for (let s = 0; s < 16; s++) {
    if (s % 4 === 2) putHit(hat, s, vary(0.42, seed, 3, bar, s, 0.05));
    else putHit(hat, s, vary(0.28, seed, 3, bar, s, 0.06));
  }
  for (let s = 0; s < 16; s++) putHit(shaker, s, vary(s % 2 === 0 ? 0.3 : 0.2, seed, 4, bar, s, 0.05));
  if (bar === 0) putHit(crash, 0, 0.6);
  return { kick, clap, openhat, hat, shaker, crash };
}

function styleDubstep(seed, bar) {
  const kick = empty16(); const snare = empty16(); const clap = empty16();
  const hat = empty16(); const rim = empty16();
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
  putHit(rim, 3, 0.45);
  if (rnd(seed, 5, bar, 11) > 0.4) putHit(rim, 11, 0.4);
  if (rnd(seed, 5, bar, 7) > 0.5) putHit(rim, 7, 0.35);
  return { kick, snare, clap, hat, rim };
}

function styleBreakbeat(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const openhat = empty16(); const tambourine = empty16(); const conga = empty16(); const crash = empty16();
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
  if (rnd(seed, 4, bar, 6) > 0.5) putHit(openhat, 6, 0.5);
  if (rnd(seed, 4, bar, 14) > 0.5) putHit(openhat, 14, 0.48);
  for (const s of [2, 6, 10, 14]) if (rnd(seed, 5, bar, s) > 0.35) putHit(tambourine, s, 0.3);
  putHit(conga, 3, 0.4);
  putHit(conga, 11, 0.45);
  if (bar === 0) putHit(crash, 0, 0.55);
  return { kick, snare, hat, openhat, tambourine, conga, crash };
}

function styleDnb(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const ride = empty16(); const rim = empty16(); const crash = empty16();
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
  if (rnd(seed, 5, bar, 2) > 0.45) putHit(ride, 2, 0.32);
  if (rnd(seed, 5, bar, 10) > 0.45) putHit(ride, 10, 0.32);
  putHit(rim, 3, 0.4);
  putHit(rim, 6, 0.35);
  if (rnd(seed, 7, bar, 11) > 0.5) putHit(rim, 11, 0.4);
  if (bar === 0) putHit(crash, 0, 0.5);
  return { kick, snare, hat, ride, rim, crash };
}

function styleGabber(seed, bar) {
  const kick = empty16(); const snare = empty16(); const clap = empty16();
  const hat = empty16(); const crash = empty16();
  for (let s = 0; s < 16; s += 4) putHit(kick, s, 1.4);
  putHit(snare, 4, 1.15);
  putHit(snare, 12, 1.2);
  putHit(clap, 12, 0.7);
  for (let s = 0; s < 16; s++) {
    if (s % 4 === 2) putHit(hat, s, vary(0.55, seed, 3, bar, s, 0.05));
    else if (s % 2 === 0) putHit(hat, s, vary(0.35, seed, 3, bar, s, 0.05));
    else if (rnd(seed, 4, bar, s) > 0.5) putHit(hat, s, vary(0.28, seed, 4, bar, s, 0.08));
  }
  if (bar === 0) putHit(crash, 0, 0.6);
  return { kick, snare, clap, hat, crash };
}

// Denser styles: swing comping on the full kit / glitchy spread over 11 lanes.
function styleJazz(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const ride = empty16(); const rim = empty16(); const lowtom = empty16();
  const midtom = empty16(); const hightom = empty16(); const crash = empty16(); const conga = empty16();
  putHit(kick, 0, 0.55);
  putHit(kick, 8, 0.45);
  if (rnd(seed, 1, bar, 10) > 0.6) putHit(kick, 10, 0.4);
  putHit(hat, 4, 0.5);
  putHit(hat, 12, 0.55);
  for (const s of [0, 4, 8, 12]) putHit(ride, s, vary(0.6, seed, 2, bar, s, 0.06));
  for (const s of [6, 14]) putHit(ride, s, vary(0.42, seed, 2, bar, s, 0.08));
  if (rnd(seed, 3, bar, 2) > 0.5) putHit(ride, 2, 0.3);
  for (let s = 0; s < 16; s++) {
    if (rnd(seed, 4, bar, s) > 0.78) putHit(snare, s, vary(0.28, seed, 4, bar, s, 0.08));
  }
  putHit(snare, 4, vary(0.7, seed, 5, bar, 4, 0.15));
  if (rnd(seed, 5, bar, 12) > 0.45) putHit(snare, 12, vary(0.85, seed, 5, bar, 12, 0.15));
  if (rnd(seed, 6, bar, 3) > 0.4) putHit(rim, 3, 0.4);
  if (rnd(seed, 6, bar, 11) > 0.4) putHit(rim, 11, 0.42);
  if (rnd(seed, 7, bar, 13) > 0.5) putHit(lowtom, 13, 0.5);
  if (rnd(seed, 7, bar, 14) > 0.45) putHit(midtom, 14, 0.52);
  if (rnd(seed, 7, bar, 15) > 0.4) putHit(hightom, 15, 0.5);
  if (rnd(seed, 8, bar, 6) > 0.6) putHit(conga, 6, 0.3);
  if (bar === 0) putHit(crash, 0, 0.45);
  return { kick, snare, hat, ride, rim, lowtom, midtom, hightom, crash, conga };
}

function styleIdm(seed, bar) {
  const kick = empty16(); const snare = empty16(); const hat = empty16();
  const openhat = empty16(); const rim = empty16(); const clap = empty16();
  const lowtom = empty16(); const midtom = empty16(); const hightom = empty16();
  const shaker = empty16(); const crash = empty16();
  putHit(kick, 0, 1.05);
  putHit(snare, 4, 0.95);
  putHit(snare, 12, 1.05);
  for (let s = 0; s < 16; s++) {
    if (rnd(seed, 1, bar, s) > 0.72) putHit(kick, s, vary(0.85, seed, 1, bar, s, 0.2));
    if (rnd(seed, 2, bar, s) > 0.8) putHit(snare, s, vary(0.7, seed, 2, bar, s, 0.25));
    if (rnd(seed, 3, bar, s) > 0.55) putHit(hat, s, vary(0.34, seed, 3, bar, s, 0.1));
    if (rnd(seed, 4, bar, s) > 0.84) putHit(openhat, s, vary(0.4, seed, 4, bar, s, 0.08));
    if (rnd(seed, 5, bar, s) > 0.82) putHit(rim, s, vary(0.42, seed, 5, bar, s, 0.1));
    if (rnd(seed, 6, bar, s) > 0.88) putHit(clap, s, vary(0.55, seed, 6, bar, s, 0.1));
    if (rnd(seed, 7, bar, s) > 0.9) putHit(shaker, s, 0.26);
    if (rnd(seed, 8, bar, s) > 0.85) putHit(lowtom, s, vary(0.5, seed, 8, bar, s, 0.1));
    if (rnd(seed, 9, bar, s) > 0.87) putHit(midtom, s, vary(0.48, seed, 9, bar, s, 0.1));
    if (rnd(seed, 10, bar, s) > 0.89) putHit(hightom, s, vary(0.45, seed, 10, bar, s, 0.1));
  }
  if (bar === 0) putHit(crash, 0, 0.45);
  return { kick, snare, hat, openhat, rim, clap, lowtom, midtom, hightom, shaker, crash };
}

const STYLE_GEN = {
  ambient: styleAmbient,
  downtempo: styleDowntempo,
  hiphop: styleHiphop,
  house: styleHouse,
  techno: styleTechno,
  trance: styleTrance,
  dubstep: styleDubstep,
  breakbeat: styleBreakbeat,
  dnb: styleDnb,
  gabber: styleGabber,
  jazz: styleJazz,
  idm: styleIdm,
};

// Last-bar fill: only touches lanes the style already uses (toms if present,
// snare if present), so sparse styles stay sparse.
function addFill(rows, seed, bar) {
  if (!rows) return;
  const toms = ['lowtom', 'midtom', 'hightom'].filter((k) => rows[k]);
  toms.forEach((k, i) => {
    const step = 12 + Math.min(3, i);
    putHit(rows[k], step, 0.55 + rnd(seed, 90 + i, bar, step) * 0.25);
  });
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

// Older kits used `tom` / `perc` lane ids; map them onto the new lanes so
// "random" still fills something for tracks created before the 16-lane kit.
const LEGACY_LANE = { tom: 'lowtom', perc: 'conga' };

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
      const lane = src[id] ? id : LEGACY_LANE[id];
      const arr = (lane && src[lane]) || empty16();
      rows[id].push(resampleDrumTokens(arr, steps));
    }
  }
  const active = kitIds.filter((id) => rows[id].some((bar) => bar.some((t) => t !== '~')));
  return {
    bpm: Number.isFinite(bpmNum) && bpmNum > 0 ? bpmNum : null,
    style: { id: style.id, label: style.label },
    seed,
    steps,
    active,
    bars: rows,
  };
}
