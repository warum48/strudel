// Migrate the old absolute TIMELINE form to the duration-based one:
//
//   { at: 8, len: 16, ... }        ->  { bars: 16, ... }
//   points: [[24, 1], [29, 2]]     ->  points: [['VERSE', 4, 1], ['VERSE', 9, 2]]
//
// The track's own helpers are updated too: TL_TOTAL becomes a sum of bars,
// tlCurve uses sec.bars, sectionAt walks cumulative bars, and AUTOMATION points
// are resolved through sectionStart() so they follow a section edit.
//
// Usage:
//   node tools/migrate-timeline.mjs <file...>          # dry run
//   node tools/migrate-timeline.mjs --write <file...>  # write
//
// Idempotent: already-migrated files are reported and left alone.

import fs from 'node:fs';

const args = process.argv.slice(2);
const write = args.includes('--write');
const files = args.filter((a) => a !== '--write');
if (!files.length) {
  console.error('usage: node tools/migrate-timeline.mjs [--write] <file...>');
  process.exit(1);
}

function skipString(src, i) {
  const q = src[i];
  i++;
  while (i < src.length) {
    if (src[i] === '\\') {
      i += 2;
      continue;
    }
    if (src[i] === q) return i + 1;
    i++;
  }
  return i;
}

function matching(src, open, openChar, closeChar) {
  let depth = 0;
  let i = open;
  while (i < src.length) {
    const c = src[i];
    if (c === '"' || c === "'" || c === '`') {
      i = skipString(src, i);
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

function literalAfter(src, marker) {
  const m = new RegExp(marker).exec(src);
  if (!m) return null;
  const start = m.index + m[0].length;
  if (src[start] !== '[') return null;
  const end = matching(src, start, '[', ']');
  if (end < 0) return null;
  return { markerStart: m.index, start, end: end + 1, text: src.slice(start, end + 1) };
}

function parseLiteral(text) {
  try {
    const arr = Function('"use strict"; return (' + text + ')')();
    return Array.isArray(arr) ? arr : null;
  } catch {
    return null;
  }
}

function num(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return String(n);
  if (Math.abs(v) >= 100) return String(Math.round(v));
  return String(Number(v.toFixed(4)));
}

function quote(s) {
  return "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
}

function oldSections(timeline) {
  let at = 0;
  return timeline.map((s) => {
    const length = Number(s.len ?? s.length ?? s.bars);
    const start = Number.isFinite(Number(s.at)) ? Number(s.at) : at;
    at = start + length;
    return { at: start, length, name: String(s.name || 'section') };
  });
}

function anchorPoint(bar, value, sections, total) {
  let at = 0;
  for (let i = 0; i < sections.length; i++) {
    const end = at + sections[i].length;
    if (bar >= at && bar < end) {
      return [sections[i].name, bar - at, value];
    }
    if (bar === end && i === sections.length - 1) {
      return [sections[i].name, sections[i].length, value];
    }
    at = end;
  }
  if (bar === total && sections.length) {
    const last = sections[sections.length - 1];
    return [last.name, last.length, value];
  }
  return [bar, value];
}

function formatTimeline(sections) {
  const lines = ['['];
  for (const s of sections) {
    const vals = Object.entries(s.values || {})
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');
    lines.push(
      `  { bars: ${num(s.len ?? s.length)}, name: ${quote(s.name)}, values: { ${vals} } },`,
    );
  }
  lines.push(']');
  return lines.join('\n');
}

function replaceFunction(src, name, replacement) {
  const re = new RegExp('const\\s+' + name + '\\s*=\\s*');
  const m = re.exec(src);
  if (!m) return null;
  const eq = src.indexOf('=', m.index);
  let open = src.indexOf('{', eq);
  if (open < 0) return null;
  const close = matching(src, open, '{', '}');
  if (close < 0) return null;
  return src.slice(0, m.index) + replacement + src.slice(close + 1);
}

function replaceLine(src, re, replacement) {
  return src.replace(re, replacement);
}

let changedCount = 0;
for (const file of files) {
  let src = fs.readFileSync(file, 'utf8');
  const timelineLit = literalAfter(src, 'const\\s+TIMELINE\\s*=\\s*');
  if (!timelineLit) {
    console.log(`${file}: no const TIMELINE — skipped`);
    continue;
  }
  const timeline = parseLiteral(timelineLit.text);
  if (!timeline) {
    console.log(`${file}: cannot parse TIMELINE — skipped`);
    continue;
  }
  const already = timeline.some((s) => s && s.bars != null && s.at == null && s.len == null);
  if (already) {
    console.log(`${file}: already migrated — skipped`);
    continue;
  }
  const sections = oldSections(timeline);
  const total = sections.reduce((n, s) => n + s.length, 0);

  src = src.slice(0, timelineLit.start) + formatTimeline(timeline) + src.slice(timelineLit.end);
  src = replaceLine(
    src,
    /const\s+TL_TOTAL\s*=\s*Math\.max\(\.\.\.TIMELINE\.map\(\(s\)\s*=>\s*s\.at\s*\+\s*s\.len\)\)/,
    'const TL_TOTAL = TIMELINE.reduce((n, s) => n + s.bars, 0)',
  );

  const tlCurve = `const tlCurve = (key) => {
  let last = 0
  const segs = []
  for (const sec of TIMELINE) {
    if (Object.prototype.hasOwnProperty.call(sec.values, key)) last = sec.values[key]
    if (sec.bars > 0) segs.push([sec.bars, pure(last)])
  }
  return arrange(...segs)
}`;
  const sectionAt = `const sectionAt = (bar) => {
  let at = 0
  for (let i = 0; i < TIMELINE.length; i++) {
    at += TIMELINE[i].bars
    if (bar < at) return i
  }
  return TIMELINE.length - 1
}`;
  const withTl = replaceFunction(src, 'tlCurve', tlCurve);
  if (!withTl) {
    console.log(`${file}: tlCurve not found — skipped`);
    continue;
  }
  src = withTl;
  const withSection = replaceFunction(src, 'sectionAt', sectionAt);
  if (!withSection) {
    console.log(`${file}: sectionAt not found — skipped`);
    continue;
  }
  src = withSection;

  // Helpers for relative AUTOMATION anchors.
  if (!/const\s+sectionStart\s*=/.test(src)) {
    const helpers = `const sectionStart = (name) => {
  let at = 0
  for (const s of TIMELINE) {
    if (s.name === name) return at
    at += s.bars
  }
  return TL_TOTAL
}
const autoPoints = (path) => {
  const pts = AUTOMATION.find((a) => a.path === path)?.points || []
  return pts.map((p) => p.length >= 3
    ? [sectionStart(p[0]) + Number(p[1]), Number(p[2])]
    : [Number(p[0]), Number(p[1])])
}`;
    const totalLine = /const\s+TL_TOTAL\s*=\s*TIMELINE\.reduce\([^\n]*\)/;
    const m = totalLine.exec(src);
    if (m) {
      src = src.slice(0, m.index + m[0].length) + '\n' + helpers + src.slice(m.index + m[0].length);
    }
  }

  src = src.replace(
    /const autoCurve = \(path\) => \{\n  const lane = AUTOMATION\.find\(\(a\) => a\.path === path\)\n  const pts = lane\?\.points \|\| \[\]/,
    'const autoCurve = (path) => {\n  const pts = autoPoints(path)',
  );
  src = src.replace(
    /const autoValueAt = \(path, bar\) => \{\n  const pts = AUTOMATION\.find\(\(a\) => a\.path === path\)\?\.points \|\| \[\]/,
    'const autoValueAt = (path, bar) => {\n  const pts = autoPoints(path)',
  );

  const autoLit = literalAfter(src, 'const\\s+AUTOMATION\\s*=\\s*');
  if (autoLit) {
    const lanes = parseLiteral(autoLit.text);
    if (Array.isArray(lanes)) {
      const ranges = [];
      const re = /points\s*:\s*\[/g;
      let pm;
      while ((pm = re.exec(autoLit.text))) {
        const start = pm.index + pm[0].length - 1;
        const end = matching(autoLit.text, start, '[', ']');
        if (end >= 0) ranges.push({ start, end: end + 1 });
      }
      const replacements = [];
      for (let i = 0; i < lanes.length && i < ranges.length; i++) {
        const lane = lanes[i];
        if (!Array.isArray(lane?.points)) continue;
        const pts = lane.points.map((p) => {
          if (Array.isArray(p) && typeof p[0] === 'string') return p;
          if (!Array.isArray(p) || p.length < 2) return p;
          return anchorPoint(Number(p[0]), p[1], sections, total);
        });
        const text = '[' + pts
          .map((p) => p.length >= 3
            ? `[${quote(p[0])}, ${num(p[1])}, ${num(p[2])}]`
            : `[${num(p[0])}, ${num(p[1])}]`)
          .join(', ') + ']';
        replacements.push({ ...ranges[i], text });
      }
      replacements.sort((a, b) => b.start - a.start);
      let inner = autoLit.text;
      for (const r of replacements) {
        inner = inner.slice(0, r.start) + r.text + inner.slice(r.end);
      }
      src = src.slice(0, autoLit.start) + inner + src.slice(autoLit.end);
    }
  }

  changedCount++;
  if (write) {
    fs.writeFileSync(file, src);
    console.log(`${file}: migrated`);
  } else {
    console.log(`${file}: would migrate`);
  }
}
console.log(`${write ? 'wrote' : 'would write'} ${changedCount} file(s)`);
