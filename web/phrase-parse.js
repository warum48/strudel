// Pure phrase parsing helpers (no DOM). Used by web/phrase.js and covered by
// tools/phrase-parse.test.mjs.
//
// A bar is a whitespace-separated token list (`~` or a note name), optionally
// wrapped in exactly one outer `[ … ]`. Inner brackets and mini-notation
// accents are not supported by the piano roll yet.

export const PH_ACCENT = /[*\/,<>(){}]/;
export const PH_PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export const PH_FLAT = ['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b'];

export function noteMidi(tok) {
  const m = /^([a-g])([bs]?)(-?\d+)$/.exec(String(tok).toLowerCase());
  if (!m) return null;
  let pc = PH_PC[m[1]];
  if (m[2] === 's') pc = (pc + 1) % 12;
  if (m[2] === 'b') pc = (pc + 11) % 12;
  return (Number(m[3]) + 1) * 12 + pc;
}

export function midiLabel(midi) {
  const pc = ((midi % 12) + 12) % 12;
  return PH_FLAT[pc] + (Math.floor(midi / 12) - 1);
}

export function unwrapBar(text) {
  const raw = String(text).trim();
  if (raw.startsWith('[') && raw.endsWith(']')) {
    const inner = raw.slice(1, -1).trim();
    if (!inner.includes('[') && !inner.includes(']')) return { inner, wrapped: true };
  }
  return { inner: raw, wrapped: false };
}

export function composeBar(original, innerText) {
  const { wrapped } = unwrapBar(original);
  return wrapped ? `[${innerText}]` : innerText;
}

export function barTokens(text) {
  const t = unwrapBar(text).inner;
  if (!t) return [];
  if (PH_ACCENT.test(t)) return null;
  const out = [];
  for (const raw of t.split(/\s+/)) {
    const m = /^(.+?)@(\d+)$/.exec(raw);
    const tok = m ? m[1] : raw;
    const weight = m ? Number(m[2]) : 1;
    if (weight < 1) return null;
    if (tok === '~') {
      for (let i = 0; i < weight; i++) out.push('~');
    } else if (noteMidi(tok) !== null) {
      out.push(tok);
      for (let i = 1; i < weight; i++) out.push('-');
    } else {
      return null;
    }
  }
  return out;
}

// Collapse per-step tokens back to mini-notation weights: a note followed by
// `-` sustains becomes `note@n`, a rest run becomes `~@n`.
export function serializeTokens(tokens) {
  const out = [];
  let i = 0;
  while (i < tokens.length) {
    const tok = tokens[i];
    if (tok === '-') { i++; continue; }
    if (tok === '~') {
      let j = i + 1;
      while (j < tokens.length && tokens[j] === '~') j++;
      const len = j - i;
      out.push(len > 1 ? `~@${len}` : '~');
      i = j;
      continue;
    }
    let j = i + 1;
    while (j < tokens.length && tokens[j] === '-') j++;
    const len = j - i;
    out.push(len > 1 ? `${tok}@${len}` : tok);
    i = j;
  }
  return out.join(' ');
}

function arrayEnd(src, start) {
  let depth = 0;
  let inStr = false;
  let quote = '';
  let esc = false;
  for (let i = start; i < src.length; i++) {
    const c = src[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === quote) inStr = false;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { inStr = true; quote = c; continue; }
    if (c === '[') depth++;
    else if (c === ']') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function stringLiterals(src, from, to) {
  const out = [];
  let i = from;
  while (i <= to) {
    const c = src[i];
    if (c === '"' || c === "'" || c === '`') {
      const q = c;
      let j = i + 1;
      let esc = false;
      let value = '';
      while (j < src.length) {
        const d = src[j];
        if (esc) { value += d; esc = false; }
        else if (d === '\\') esc = true;
        else if (d === q) break;
        else value += d;
        j++;
      }
      out.push({ start: i, end: j + 1, value, quote: q });
      i = j + 1;
    } else i++;
  }
  return out;
}

function barReason(text) {
  const { inner } = unwrapBar(text);
  if (PH_ACCENT.test(inner) || inner.includes('[') || inner.includes(']')) return 'mini-notation accents';
  const bad = inner.split(/\s+/).find((t) => t && t !== '~' && noteMidi(t) === null);
  return bad ? `non-note token "${bad}"` : 'unsupported bar';
}

export function scanPhrases(src) {
  const list = [];
  const re = /const\s+([A-Za-z_$][\w$]*)\s*=\s*(phrase|solos)\s*\(\s*\[/g;
  let m;
  while ((m = re.exec(src))) {
    const arrStart = m.index + m[0].length - 1;
    const arrEnd = arrayEnd(src, arrStart);
    if (arrEnd < 0) continue;
    const strings = stringLiterals(src, arrStart + 1, arrEnd - 1);
    if (!strings.length) continue;
    const bars = strings.map((s) => s.value.trim());
    const tokens = bars.map(barTokens);
    const reason = bars
      .map((b, i) => (tokens[i] === null ? `bar ${i + 1}: ${barReason(b)}` : null))
      .find(Boolean) || '';
    list.push({
      name: m[1],
      kind: m[2],
      bars,
      strings,
      tokens,
      unsupported: tokens.some((t) => t === null),
      reason,
    });
  }
  return list;
}

// Re-map a bar to the chosen grid: downsample keeps the first hit of each span,
// upsample places the original notes on the even steps and leaves the rest empty.
export function resample(tokens, steps) {
  const len = tokens ? tokens.length : 0;
  if (!len) return new Array(steps).fill('~');
  if (len === steps) return tokens.slice();
  const out = [];
  if (steps < len) {
    for (let i = 0; i < steps; i++) {
      const a = Math.floor((i * len) / steps);
      const b = Math.max(a + 1, Math.floor(((i + 1) * len) / steps));
      let pick = '~';
      for (let j = a; j < b; j++) {
        if (tokens[j] && tokens[j] !== '~' && tokens[j] !== '-') { pick = tokens[j]; break; }
      }
      out.push(pick);
    }
  } else {
    const f = steps / len;
    for (let i = 0; i < steps; i++) {
      const aligned = Number.isInteger(f) ? i % f === 0 : Math.abs(i - Math.round(i / f) * f) < 0.5;
      const tok = aligned ? tokens[Math.min(len - 1, Math.floor(i / f))] : '~';
      out.push(tok === '-' ? '~' : tok);
    }
  }
  return out;
}

// Grid model per bar. `grid` is 'auto' (keep each bar's own length) or a
// number (explicit re-grid). Empty bars get one cell so they stay clickable.
export function barStepsFor(tokens, grid) {
  if (grid === 'auto') return Math.max(1, tokens ? tokens.length : 0);
  return Number(grid) || 16;
}

export function resampleForGrid(tokens, grid) {
  if (grid !== 'auto') return resample(tokens, barStepsFor(tokens, grid));
  if (!tokens || !tokens.length) return ['~'];
  return tokens.slice();
}
