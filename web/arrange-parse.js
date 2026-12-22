// Read-only parser for "vanilla Strudel" tracks that describe their form with
// arrange([bars, pattern], ...) instead of our declarative TIMELINE.
//
// It does not execute the track. It reads top-level let/const/var declarations,
// resolves simple aliases and stack(...) membership, and turns arrange() into
// the same timeline shape the panel already draws: { at, length, name, values }.
// Instruments are named after their variables (bd, hats8, sec2, peak, ...).
//
// Anything outside that simple subset is skipped and reported in `warnings`.

const SPECIAL = new Set(['stack', 's', 'sound', 'note', 'n', 'm', 'silence', 'nothing']);

function skipString(code, i) {
  const q = code[i];
  i++;
  while (i < code.length) {
    if (code[i] === '\\') {
      i += 2;
      continue;
    }
    if (code[i] === q) return i + 1;
    i++;
  }
  return i;
}

// Replace comments with spaces but keep strings and newlines intact, so all
// offsets and line scans stay meaningful.
export function maskComments(src) {
  let out = '';
  let i = 0;
  while (i < src.length) {
    if (src[i] === '/' && src[i + 1] === '/') {
      out += '  ';
      i += 2;
      while (i < src.length && src[i] !== '\n') {
        out += ' ';
        i++;
      }
      continue;
    }
    if (src[i] === '/' && src[i + 1] === '*') {
      out += '  ';
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
        out += src[i] === '\n' ? '\n' : ' ';
        i++;
      }
      if (i < src.length) {
        out += '  ';
        i += 2;
      }
      continue;
    }
    if (src[i] === '"' || src[i] === "'" || src[i] === '`') {
      const end = skipString(src, i);
      out += src.slice(i, end);
      i = end;
      continue;
    }
    out += src[i];
    i++;
  }
  return out;
}

function lineDepthDelta(line) {
  let depth = 0;
  let i = 0;
  while (i < line.length) {
    const c = line[i];
    if (c === '"' || c === "'" || c === '`') {
      i = skipString(line, i);
      continue;
    }
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth--;
    i++;
  }
  return depth;
}

function scanDeclarations(code) {
  const lines = code.split('\n');
  const decls = new Map();
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const m = /^\s*(?:let|const|var)\s+([A-Za-z_$][\w$]*)\s*=\s*([\s\S]*)$/.exec(line);
    if (!m) {
      i++;
      continue;
    }
    const name = m[1];
    const rhsLines = [m[2]];
    let depth = lineDepthDelta(line);
    i++;
    while (i < lines.length) {
      const next = lines[i];
      const startsNew = /^\s*(?:let|const|var|arrange)\b/.test(next) || /^\s*\$:/.test(next);
      if (depth <= 0 && startsNew) break;
      rhsLines.push(next);
      depth += lineDepthDelta(next);
      i++;
      if (depth <= 0 && /;\s*$/.test(next)) break;
    }
    let rhs = rhsLines.join('\n').trim().replace(/;\s*$/, '').trim();
    if (rhs) decls.set(name, rhs);
  }
  return decls;
}

function findMatching(code, open, openChar, closeChar) {
  let depth = 0;
  let i = open;
  while (i < code.length) {
    const c = code[i];
    if (c === '"' || c === "'" || c === '`') {
      i = skipString(code, i);
      continue;
    }
    if (c === openChar) depth++;
    else if (c === closeChar) {
      depth--;
      if (depth === 0) return i;
    }
    i++;
  }
  return -1;
}

// Find the arrangement that represents the track's form. Files may contain
// top-level helper arrangements (`const FILL = arrange(...)`, arrow `arc`), so
// prefer the one that maps FORM into sections, then a statement-level arrange,
// and only then fall back to the first candidate.
function linePrefix(code, i) {
  const start = code.lastIndexOf('\n', i - 1) + 1;
  return code.slice(start, i);
}

function findArrange(code) {
  const candidates = [];
  let depth = 0;
  let i = 0;
  while (i < code.length) {
    const c = code[i];
    if (c === '"' || c === "'" || c === '`') {
      i = skipString(code, i);
      continue;
    }
    if (c === '(' || c === '[' || c === '{') {
      depth++;
      i++;
      continue;
    }
    if (c === ')' || c === ']' || c === '}') {
      depth--;
      i++;
      continue;
    }
    if (
      depth === 0 &&
      code.startsWith('arrange', i) &&
      !/[\w$]/.test(code[i - 1] || '')
    ) {
      let j = i + 'arrange'.length;
      while (/\s/.test(code[j])) j++;
      if (code[j] === '(') {
        const close = findMatching(code, j, '(', ')');
        if (close > 0) {
          const prefix = linePrefix(code, i);
          candidates.push({
            open: j,
            close,
            inner: code.slice(j + 1, close),
            form: /\bFORM\b/.test(code.slice(j + 1, close)),
            statement: /^\s*(?:\$:\s*|P\(\s*|return\s+)?$/.test(prefix),
          });
        }
      }
    }
    i++;
  }
  if (!candidates.length) return null;
  return candidates.find((c) => c.form)
    || candidates.find((c) => c.statement)
    || candidates[0];
}

function splitTopLevel(text) {
  const parts = [];
  let start = 0;
  let depth = 0;
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (c === '"' || c === "'" || c === '`') {
      i = skipString(text, i);
      continue;
    }
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth--;
    else if (c === ',' && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
    i++;
  }
  parts.push(text.slice(start));
  return parts.map((s) => s.trim()).filter(Boolean);
}

function parsePair(text) {
  const t = text.trim();
  if (!t.startsWith('[')) return null;
  const close = findMatching(t, 0, '[', ']');
  if (close < 0) return null;
  const parts = splitTopLevel(t.slice(1, close));
  if (parts.length < 2) return null;
  return { duration: parts[0], expr: parts.slice(1).join(', ') };
}

function evalNumeric(expr) {
  const t = String(expr).trim();
  if (!/^[\d\s.+\-*/()]+$/.test(t)) return NaN;
  try {
    const v = Function('"use strict"; return (' + t + ')')();
    return Number(v);
  } catch {
    return NaN;
  }
}

function firstSample(text) {
  const m = /(?:^|\.)\s*(?:s|sound)\s*\(\s*(['"`])([^'"`]*)\1/.exec(text);
  if (!m) return null;
  const raw = m[2].replace(/[\[\]()]/g, ' ');
  const tokens = raw.split(/\s+/).filter(Boolean);
  const tok = tokens.find((x) => !/^[~-]+$/.test(x)) || tokens[0] || '';
  const name = tok.split(/[*!?:]/)[0].replace(/[^A-Za-z0-9_]/g, '');
  return name || null;
}

function resolveName(name, decls, seen = new Set()) {
  if (seen.has(name)) return [];
  const rhs = decls.get(name);
  if (rhs == null) return [{ name, sample: null }];
  const nextSeen = new Set(seen);
  nextSeen.add(name);
  const t = rhs.trim();
  if (/^stack\b/.test(t)) return resolveExpr(t, decls, nextSeen);
  const ident = /^([A-Za-z_$][\w$]*)$/.exec(t);
  if (ident) return resolveName(ident[1], decls, nextSeen);
  return [{ name, sample: firstSample(t) }];
}

function resolveExpr(expr, decls, seen = new Set()) {
  let t = String(expr).trim().replace(/;\s*$/, '').trim();
  if (!t) return [];
  if (t.startsWith('(') && findMatching(t, 0, '(', ')') === t.length - 1) {
    t = t.slice(1, -1).trim();
  }
  if (/^(?:silence|nothing)$/.test(t)) return [];
  if (/^stack\b/.test(t)) {
    const open = t.indexOf('(');
    const close = findMatching(t, open, '(', ')');
    if (close > 0) {
      const out = [];
      for (const arg of splitTopLevel(t.slice(open + 1, close))) {
        out.push(...resolveExpr(arg, decls, seen));
      }
      return out;
    }
  }
  const ident = /^([A-Za-z_$][\w$]*)$/.exec(t);
  if (ident) return resolveName(ident[1], decls, seen);
  const lead = /^([A-Za-z_$][\w$]*)\b/.exec(t);
  if (lead) {
    const name = lead[1];
    if (!SPECIAL.has(name) && decls.has(name)) return resolveName(name, decls, seen);
    if (name === 's' || name === 'sound') {
      const sample = firstSample(t);
      return sample ? [{ name: sample, sample }] : [];
    }
    if (name === 'note' || name === 'n' || name === 'm') {
      const sample = firstSample(t);
      return [{ name: sample || name, sample }];
    }
    if (!SPECIAL.has(name)) return [{ name, sample: firstSample(t) }];
  }
  const sample = firstSample(t);
  return sample ? [{ name: sample, sample }] : [];
}

function parseBpm(code) {
  const cpm = /setcpm\s*\(([^)]*)\)/.exec(code);
  if (cpm) {
    const v = evalNumeric(cpm[1]);
    if (Number.isFinite(v) && v > 0) return v * 4;
  }
  const cps = /setCps\s*\(([^)]*)\)/.exec(code);
  if (cps) {
    const v = evalNumeric(cps[1]);
    if (Number.isFinite(v) && v > 0) return v * 60 * 4;
  }
  const cycleCpm = /(?:let|const|var)\s+(?:cpm|Cpm|CPM)\s*=\s*([^;\n]+)/.exec(code);
  if (cycleCpm && /\.cpm\s*\(/.test(code)) {
    const v = evalNumeric(cycleCpm[1]);
    if (Number.isFinite(v) && v > 0) return v * 4;
  }
  return null;
}

function sectionName(expr, index) {
  const lead = /^([A-Za-z_$][\w$]*)/.exec(expr.trim());
  if (lead && !SPECIAL.has(lead[1])) return lead[1];
  return `SEC ${index + 1}`;
}


// A FORM-driven arranged track keeps one source of truth:
//   const FORM = [{ name, bars, values }, ...]
//   $: arrange(...FORM.map((s) => [s.bars, SCENES[s.name]]))
// The panel reads names/bars/values from FORM; no arrange pairs to parse.
function parseForm(decls) {
  const rhs = decls.get('FORM');
  if (!rhs) return null;
  const t = rhs.trim();
  if (!t.startsWith('[')) return null;
  const close = findMatching(t, 0, '[', ']');
  if (close < 0) return null;
  const out = [];
  for (const item of splitTopLevel(t.slice(1, close))) {
    const it = item.trim();
    if (!it.startsWith('{')) continue;
    const b = findMatching(it, 0, '{', '}');
    if (b < 0) continue;
    let name = null;
    let bars = NaN;
    const values = {};
    for (const prop of splitTopLevel(it.slice(1, b))) {
      let m = /^name\s*:\s*(['"`])([^'"`]*)\1/.exec(prop);
      if (m) name = m[2];
      m = /^bars\s*:\s*([\d\s.+\-*/()]+)/.exec(prop);
      if (m) bars = evalNumeric(m[1]);
      m = /^values\s*:\s*\{/.exec(prop);
      if (m) {
        const open = prop.indexOf('{');
        const end = findMatching(prop, open, '{', '}');
        if (end > 0) {
          for (const kv of splitTopLevel(prop.slice(open + 1, end))) {
            const vm = /^([A-Za-z_$][\w$]*)\s*:\s*([\d.]+)/.exec(kv);
            if (vm) values[vm[1]] = Number(vm[2]);
          }
        }
      }
    }
    if (name && Number.isFinite(bars) && bars > 0) out.push({ name, bars, values });
  }
  return out.length ? out : null;
}

export function parseArrangeTrack(src) {
  const code = maskComments(String(src || ''));
  const arrange = findArrange(code);
  if (!arrange) return null;
  const decls = scanDeclarations(code);
  const warnings = [];
  const sections = [];
  let at = 0;

  const form = parseForm(decls);
  if (form && /\bFORM\b/.test(arrange.inner)) {
    const names = [];
    const samples = new Map();
    for (const item of form) {
      for (const name of Object.keys(item.values)) {
        if (samples.has(name)) continue;
        names.push(name);
        samples.set(name, null);
      }
    }
    const timeline = [];
    let pos = 0;
    for (const item of form) {
      const values = {};
      for (const name of names) values[name] = (item.values[name] || 0) > 0 ? 1 : 0;
      timeline.push({ at: pos, length: item.bars, name: item.name, values });
      pos += item.bars;
    }
    return {
      kind: 'arrange',
      total: pos,
      timeline,
      instruments: names.map((name) => ({ name, sample: null })),
      bpm: parseBpm(code),
      warnings: [],
    };
  }

  for (const arg of splitTopLevel(arrange.inner)) {
    const pair = parsePair(arg);
    if (!pair) {
      warnings.push('skipped a non-[bars, pattern] arrange item');
      continue;
    }
    const length = evalNumeric(pair.duration);
    if (!Number.isFinite(length) || length <= 0) {
      warnings.push(`bad section duration: ${pair.duration}`);
      continue;
    }
    const expr = pair.expr.trim();
    sections.push({
      at,
      length,
      name: sectionName(expr, sections.length),
      expr,
      instruments: resolveExpr(expr, decls),
    });
    at += length;
  }

  if (!sections.length) return null;

  const names = [];
  const samples = new Map();
  for (const section of sections) {
    for (const inst of section.instruments) {
      if (!samples.has(inst.name)) {
        names.push(inst.name);
        samples.set(inst.name, inst.sample || null);
      }
    }
  }

  const timeline = sections.map((section) => {
    const present = new Set(section.instruments.map((x) => x.name));
    const values = {};
    for (const name of names) values[name] = present.has(name) ? 1 : 0;
    return {
      at: section.at,
      length: section.length,
      name: section.name,
      values,
    };
  });

  return {
    kind: 'arrange',
    total: at,
    timeline,
    instruments: names.map((name) => ({ name, sample: samples.get(name) })),
    bpm: parseBpm(code),
    warnings,
  };
}
