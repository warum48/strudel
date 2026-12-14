// Pure scanner for the panel's Pattern library. No DOM, no Strudel imports:
// takes the track source and returns the named patterns already defined in it.
//
//   const MEL = m('<a3 c4 e4>')        -> { expr: 'MEL', kind: 'melody' }
//   const grooves = { kick: [m('x ~ x ~')] }
//                                     -> { expr: 'grooves.kick[0]', kind: 'rhythm' }
//   const lfo = sine.slow(4).range(...) -> { expr: 'lfo', kind: 'signal' }
//
// The library is an index: it never stores pattern data. Edits go back to the
// original `const`.

const META = new Set([
  'UI',
  'instruments',
  'FORM',
  'SCENES',
  'AUTOMATION',
  'TIMELINE',
  'samples',
  'SECTION_START',
  'TL_TOTAL',
  'SCENE_DEFAULTS',
  'GROOVES',
]);

const PATTERN_CALL = /^(m|phrase|note|n|s|sound)\s*\(/;
const SIGNAL_CALL = /^(sine|saw|perlin|signal|lfnoise|run|lfo)\b/;
const GENERATIVE_CALL = /^(rand|choose|wchoose|irand|sometimesBy|degrade|sometimes)\b/;

function skipSpace(src, i) {
  while (i < src.length && /\s/.test(src[i])) i++;
  return i;
}

// End of a balanced (, [, or { group starting at `i`.
function balancedEnd(src, i) {
  const open = src[i];
  const close = open === '(' ? ')' : open === '[' ? ']' : '}';
  let depth = 0;
  let quote = null;
  for (; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === '\\') {
        i++;
        continue;
      }
      if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      quote = c;
      continue;
    }
    if (c === '/' && src[i + 1] === '/') {
      const e = src.indexOf('\n', i);
      i = e < 0 ? src.length : e;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      const e = src.indexOf('*/', i + 2);
      i = e < 0 ? src.length : e + 1;
      continue;
    }
    if (c === open) depth++;
    else if (c === close) {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return src.length;
}

// End of a plain value at top level: `;`, newline or `}`.
function valueEnd(src, i) {
  let depth = 0;
  let quote = null;
  for (; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === '\\') {
        i++;
        continue;
      }
      if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      quote = c;
      continue;
    }
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') {
      if (depth === 0) return i;
      depth--;
    } else if (depth === 0 && (c === ';' || c === '\n')) return i;
  }
  return src.length;
}

function splitTopLevel(body, sep = ',') {
  const out = [];
  let start = 0;
  let depth = 0;
  let quote = null;
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      quote = c;
      continue;
    }
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth--;
    else if (c === sep && depth === 0) {
      out.push(body.slice(start, i).trim());
      start = i + 1;
    }
  }
  const last = body.slice(start).trim();
  if (last) out.push(last);
  return out;
}

function kindOf(text) {
  if (GENERATIVE_CALL.test(text) || /\b(rand|choose|wchoose|irand|sometimesBy|degrade)\b/.test(text)) {
    return 'generative';
  }
  if (SIGNAL_CALL.test(text)) return 'signal';
  if (/[a-gA-G][#b]?\d/.test(text)) return 'melody';
  if (/(^|[\s[,(])[xXoO~.](?=[\s,\])=])/.test(text) || /\b[xXoO~]\b/.test(text)) return 'rhythm';
  if (PATTERN_CALL.test(text)) return 'pattern';
  return null;
}

function pushSource(out, name, expr, text, kind) {
  if (!kind) return;
  const clean = text.replace(/\s+/g, ' ').trim();
  out.push({ name, expr, kind, text: clean });
}

function collectValue(out, name, expr, value, source) {
  const v = value.trim();
  if (!v) return;
  if (v.startsWith('{')) {
    const end = balancedEnd(v, 0);
    const body = v.slice(1, end - 1);
    for (const entry of splitTopLevel(body)) {
      const colon = entry.indexOf(':');
      if (colon < 0) continue;
      const key = entry.slice(0, colon).trim().replace(/^['"]|['"]$/g, '');
      const val = entry.slice(colon + 1).trim();
      if (!key) continue;
      collectValue(out, name, `${expr}.${key}`, val, source);
    }
    return;
  }
  if (v.startsWith('[')) {
    const end = balancedEnd(v, 0);
    const body = v.slice(1, end - 1);
    splitTopLevel(body).forEach((item, index) => {
      collectValue(out, name, `${expr}[${index}]`, item, source);
    });
    return;
  }
  if (/^slider\s*\(/.test(v)) return;
  if (/^(function|\(|\/\/)/.test(v)) return;
  // A bare string may be mini-notation (`'~ x ~'`) or just data / a code
  // fragment inside a source array (`PLAITS_SRC`, `VOWELS`). Keep real
  // mini-notation; drop single chars ('o') and code (parens/`=`/`;`).
  if (/^['"`]/.test(v)) {
    const inner = v.slice(1, -1);
    if (inner.length <= 1 || /[(){};=]/.test(inner)) return;
  }
  const kind = kindOf(v);
  pushSource(out, name, expr, v, kind);
}

function maskComments(src) {
  const out = src.split('');
  let quote = null;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      quote = c;
      continue;
    }
    if (c === '/' && src[i + 1] === '/') {
      let j = i;
      while (j < src.length && src[j] !== '\n') {
        out[j] = ' ';
        j++;
      }
      i = j - 1;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      let j = i;
      while (j < src.length && !(src[j] === '*' && src[j + 1] === '/')) {
        if (src[j] !== '\n') out[j] = ' ';
        j++;
      }
      if (j < src.length) {
        out[j] = ' ';
        out[j + 1] = ' ';
        i = j + 1;
      } else {
        i = src.length;
      }
      continue;
    }
  }
  return out.join('');
}

function declarations(src, masked) {
  const out = [];
  const re = /(?:^|\n)[ \t]*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*/g;
  let m;
  while ((m = re.exec(masked))) {
    const name = m[1];
    const start = skipSpace(src, re.lastIndex);
    if (start >= src.length) continue;
    const end =
      src[start] === '{' || src[start] === '[' || src[start] === '('
        ? balancedEnd(src, start)
        : valueEnd(src, start);
    out.push({ name, start, end });
  }
  return out;
}

export function scanPatternSources(src) {
  const out = [];
  const seen = new Set();
  const masked = maskComments(src);
  const re = /(?:^|\n)[ \t]*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*/g;
  let m;
  while ((m = re.exec(masked))) {
    const name = m[1];
    if (META.has(name)) continue;
    let i = skipSpace(src, re.lastIndex);
    if (i >= src.length) continue;
    let end;
    if (src[i] === '{' || src[i] === '[' || src[i] === '(') {
      end = balancedEnd(src, i);
    } else {
      end = valueEnd(src, i);
    }
    const value = src.slice(i, end);
    collectValue(out, name, name, value, src);
  }
  const unique = [];
  for (const s of out) {
    const key = `${s.kind}|${s.expr}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(s);
  }
  return unique.sort((a, b) => a.kind.localeCompare(b.kind) || a.expr.localeCompare(b.expr));
}

function plainStringArg(text) {
  const open = text.indexOf('(');
  const close = text.lastIndexOf(')');
  if (open < 0 || close <= open) return false;
  const arg = text.slice(open + 1, close).trim();
  const quote = arg[0];
  if (quote !== "'" && quote !== '"') return false;
  let i = 1;
  for (; i < arg.length; i++) {
    if (arg[i] === '\\') {
      i++;
      continue;
    }
    if (arg[i] === quote) break;
  }
  return i < arg.length && arg.slice(i + 1).trim() === '';
}

function normalizeText(text) {
  return text.replace(/\s+/g, ' ').trim();
}

// Inline `m(...)` calls that are not already the value of a `const`.
// Identical texts are grouped so one `const` can serve every occurrence.
export function scanInlinePatterns(src) {
  const masked = maskComments(src);
  const consts = declarations(src, masked);
  const found = [];
  let i = 0;
  let quote = null;
  while (i < masked.length) {
    const c = masked[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      i++;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      quote = c;
      i++;
      continue;
    }
    if (c === 'm' && (i === 0 || !/[\w$.]/.test(masked[i - 1]))) {
      let j = i + 1;
      while (j < masked.length && /\s/.test(masked[j])) j++;
      if (masked[j] === '(') {
        const close = balancedEnd(src, j);
        if (close > j) {
          const from = i;
          const to = close;
          const insideConst = consts.some((d) => from >= d.start && to <= d.end);
          const text = src.slice(from, to);
          if (!insideConst && plainStringArg(text)) {
            let entry = found.find((f) => f.text === text);
            if (!entry) {
              entry = { text, kind: kindOf(text) || 'pattern', ranges: [] };
              found.push(entry);
            }
            entry.ranges.push({ from, to });
          }
          i = to;
          continue;
        }
      }
    }
    i++;
  }
  // If the same pattern already exists as a named source (const, grooves.x[i]),
  // reuse that expression instead of creating a duplicate const.
  const byText = new Map();
  for (const source of scanPatternSources(src)) {
    const key = normalizeText(source.text);
    if (!byText.has(key)) byText.set(key, source.expr);
  }
  for (const entry of found) {
    const reused = byText.get(normalizeText(entry.text));
    if (reused) entry.reuse = reused;
  }

  const used = new Set(consts.map((d) => d.name));
  const counts = {};
  for (const entry of found) {
    const base =
      entry.kind === 'pattern'
        ? 'pat'
        : entry.kind === 'generative'
          ? 'gen'
          : entry.kind === 'signal'
            ? 'sig'
            : entry.kind;
    let n = (counts[base] || 0) + 1;
    let name = `${base}${n}`;
    while (used.has(name)) {
      n += 1;
      name = `${base}${n}`;
    }
    counts[base] = n;
    used.add(name);
    entry.name = name;
  }
  return found;
}
