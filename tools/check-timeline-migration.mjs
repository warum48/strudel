// Compare an old absolute TIMELINE/AUTOMATION file with its migrated pair.
// Usage: node tools/check-timeline-migration.mjs old.js new.js [old2.js new2.js ...]
//
// Checks that section names, durations, total bars and every resolved automation
// point are identical (anchors are allowed to differ in representation only).

import fs from 'node:fs';

const args = process.argv.slice(2);
if (args.length < 2 || args.length % 2) {
  console.error('usage: node tools/check-timeline-migration.mjs old.js new.js [...]');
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

function literalAfter(src, re) {
  const m = re.exec(src);
  if (!m) return null;
  const start = m.index + m[0].length;
  if (src[start] !== '[') return null;
  const end = matching(src, start, '[', ']');
  if (end < 0) return null;
  return src.slice(start, end + 1);
}

function parse(text) {
  try {
    const v = Function('"use strict"; return (' + text + ')')();
    return Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}

function readParts(file) {
  const src = fs.readFileSync(file, 'utf8');
  const timeline = parse(literalAfter(src, /const\s+TIMELINE\s*=\s*/));
  const automation = parse(literalAfter(src, /const\s+AUTOMATION\s*=\s*/));
  if (!timeline) throw new Error(`${file}: no TIMELINE`);
  return { src, timeline, automation: automation || [] };
}

function oldShape(timeline) {
  let at = 0;
  return timeline.map((s) => {
    const length = Number(s.len ?? s.length ?? s.bars);
    const start = Number.isFinite(Number(s.at)) ? Number(s.at) : at;
    at = start + length;
    return { at: start, length, name: String(s.name || 'section') };
  });
}

function newShape(timeline) {
  let at = 0;
  return timeline.map((s) => {
    const length = Number(s.bars ?? s.len ?? s.length);
    const start = at;
    at += length;
    return { at: start, length, name: String(s.name || 'section') };
  });
}

function starts(sections) {
  const out = new Map();
  let at = 0;
  for (const s of sections) {
    out.set(s.name, at);
    at += s.length;
  }
  return out;
}

function resolvePoints(points, startOf) {
  return points.map((p) => {
    if (Array.isArray(p) && typeof p[0] === 'string') {
      const at = startOf.get(p[0]);
      if (at == null) return [NaN, Number(p[2])];
      return [at + Number(p[1]), Number(p[2])];
    }
    return [Number(p[0]), Number(p[1])];
  });
}

let bad = 0;
for (let i = 0; i < args.length; i += 2) {
  const oldFile = args[i];
  const newFile = args[i + 1];
  try {
    const oldParts = readParts(oldFile);
    const newParts = readParts(newFile);
    const oldSections = oldShape(oldParts.timeline);
    const newSections = newShape(newParts.timeline);
    const oldTotal = oldSections.reduce((n, s) => n + s.length, 0);
    const newTotal = newSections.reduce((n, s) => n + s.length, 0);
    const oldMap = starts(oldSections);
    const newMap = starts(newSections);
    const issues = [];

    if (oldTotal !== newTotal) issues.push(`total ${oldTotal} → ${newTotal}`);
    if (oldSections.length !== newSections.length) {
      issues.push(`sections ${oldSections.length} → ${newSections.length}`);
    }
    for (let j = 0; j < Math.min(oldSections.length, newSections.length); j++) {
      const a = oldSections[j];
      const b = newSections[j];
      if (a.name !== b.name) issues.push(`section ${j} name ${a.name} → ${b.name}`);
      if (a.length !== b.length) issues.push(`section ${j} bars ${a.length} → ${b.length}`);
    }

    const oldAutos = oldParts.automation;
    const newAutos = newParts.automation;
    if (oldAutos.length !== newAutos.length) {
      issues.push(`automation lanes ${oldAutos.length} → ${newAutos.length}`);
    }
    for (let j = 0; j < Math.min(oldAutos.length, newAutos.length); j++) {
      const a = oldAutos[j];
      const b = newAutos[j];
      if (a.path !== b.path) issues.push(`lane ${j} path ${a.path} → ${b.path}`);
      const ap = resolvePoints(a.points || [], oldMap);
      const bp = resolvePoints(b.points || [], newMap);
      if (JSON.stringify(ap) !== JSON.stringify(bp)) {
        issues.push(`lane ${j} (${a.path}) points differ`);
      }
    }

    if (issues.length) {
      bad++;
      console.log(`FAIL ${oldFile} ↔ ${newFile}`);
      for (const issue of issues.slice(0, 12)) console.log(`  - ${issue}`);
    } else {
      console.log(`OK   ${oldFile} ↔ ${newFile}`);
    }
  } catch (e) {
    bad++;
    console.log(`FAIL ${oldFile} ↔ ${newFile}: ${e.message}`);
  }
}

process.exit(bad ? 1 : 0);
