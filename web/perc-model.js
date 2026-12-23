// Pure PERC manifest + activity model (no DOM, no Strudel imports).
// Used by the Symphony panel and Node tests.

function skipString(src, i, q) {
  i++;
  while (i < src.length) {
    if (src[i] === '\\') { i += 2; continue; }
    if (src[i] === q) return i + 1;
    i++;
  }
  return i;
}

export function findConstRange(src, name) {
  const re = new RegExp(`(?:^|\\n)\\s*(?:const|let|var)\\s+${name}\\s*=\\s*`);
  const m = re.exec(src || '');
  if (!m) return null;
  let i = m.index + m[0].length;
  while (i < src.length && /\s/.test(src[i])) i++;
  if (src[i] !== '{' && src[i] !== '[') return null;
  const openCh = src[i];
  const closeCh = openCh === '{' ? '}' : ']';
  let depth = 0;
  let line = false;
  let block = false;
  for (let j = i; j < src.length;) {
    const c = src[j];
    if (line) { if (c === '\n') line = false; j++; continue; }
    if (block) { if (c === '*' && src[j + 1] === '/') { block = false; j += 2; } else j++; continue; }
    if (c === '/' && src[j + 1] === '/') { line = true; j += 2; continue; }
    if (c === '/' && src[j + 1] === '*') { block = true; j += 2; continue; }
    if (c === "'" || c === '"' || c === '`') { j = skipString(src, j, c); continue; }
    if (c === openCh) depth++;
    else if (c === closeCh) {
      depth--;
      if (depth === 0) {
        return { start: m.index, valueStart: i, end: j + 1, text: src.slice(m.index, j + 1), valueText: src.slice(i, j + 1) };
      }
    }
    j++;
  }
  return null;
}

const cap = (s) => String(s || '').slice(0, 1).toUpperCase() + String(s || '').slice(1);

export function parsePercManifest(src) {
  const range = findConstRange(src, 'PERC');
  if (!range) return null;
  let raw;
  try {
    raw = Function(`"use strict"; return (${range.valueText});`)();
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object' || !raw.voices || typeof raw.voices !== 'object') return null;
  const rawGroups = raw.groups && typeof raw.groups === 'object' ? raw.groups : {};
  const groups = new Map();
  const ensureGroup = (id) => {
    if (!groups.has(id)) {
      const g = rawGroups[id];
      groups.set(id, {
        id,
        name: g && typeof g === 'object' && g.name ? String(g.name) : cap(id),
        color: g && typeof g === 'object' && g.color ? String(g.color) : '',
      });
    }
    return groups.get(id);
  };
  for (const [id, g] of Object.entries(rawGroups)) {
    ensureGroup(id);
    if (g && typeof g === 'object' && g.name) groups.get(id).name = String(g.name);
    if (g && typeof g === 'object' && g.color) groups.get(id).color = String(g.color);
  }
  const list = [];
  const byId = new Map();
  const byLabel = new Map();
  for (const [id, v] of Object.entries(raw.voices)) {
    if (!/^[A-Za-z_$][\w$]*$/.test(id) || !v || typeof v !== 'object') continue;
    const group = typeof v.group === 'string' && v.group ? v.group : 'perc';
    ensureGroup(group);
    const inst = typeof v.inst === 'string' && v.inst ? v.inst : '';
    const label = typeof v.label === 'string' && v.label ? v.label : (inst || id);
    const cycle = Number.isFinite(Number(v.cycle)) && Number(v.cycle) > 0 ? Number(v.cycle) : null;
    const voice = {
      id,
      name: typeof v.name === 'string' && v.name ? v.name : cap(id),
      group,
      inst,
      gate: typeof v.gate === 'string' && v.gate ? v.gate : null,
      label,
      engine: typeof v.engine === 'string' && v.engine ? v.engine : null,
      cycle,
      role: typeof v.role === 'string' ? v.role : '',
      desc: typeof v.desc === 'string' ? v.desc : '',
      color: typeof v.color === 'string' ? v.color : '',
    };
    list.push(voice);
    byId.set(id, voice);
    byLabel.set(label, voice);
  }
  if (!list.length) return null;
  const groupList = [...groups.values()];
  return { groups: groupList, groupById: groups, voices: list, byId, byLabel };
}

export function voiceKnobs(knobs, voice) {
  if (!voice?.inst) return [];
  const prefix = `${voice.inst}.`;
  return (knobs || [])
    .filter((k) => typeof k?.path === 'string' && k.path.startsWith(prefix))
    .map((k) => ({ ...k, key: k.path.slice(prefix.length) }));
}

export function findVoiceCodeLine(src, voice) {
  if (!src || !voice) return 1;
  const lines = String(src).split('\n');
  const find = (needle) => {
    if (!needle) return -1;
    for (let i = 0; i < lines.length; i++) if (lines[i].includes(needle)) return i + 1;
    return -1;
  };
  let line = -1;
  if (voice.engine) line = find(`${voice.engine}(`);
  if (line < 0 && voice.label) line = find(`'${voice.label}'`);
  if (line < 0 && voice.label) line = find(`"${voice.label}"`);
  if (line < 0 && voice.inst) line = find(voice.inst);
  return line > 0 ? line : 1;
}

export function normalizeTimeline(timeline) {
  const raw = Array.isArray(timeline) ? timeline : [];
  let at = 0;
  const out = [];
  for (const s of raw) {
    if (!s) continue;
    const len = Math.max(1, Math.round(Number(s.length ?? s.bars ?? s.len ?? 8) || 8));
    const start = Number.isFinite(Number(s.at)) ? Math.max(0, Math.round(Number(s.at))) : at;
    out.push({
      at: start,
      length: len,
      name: String(s.name || `SEC ${out.length + 1}`),
      values: s.values && typeof s.values === 'object' ? s.values : {},
    });
    at = start + len;
  }
  return out;
}

// Query the evaluated track pattern once per section and bucket onsets by
// voice label / bar. The returned model is cached by perc-ui.js.
export function collectVoiceEvents(manifest, timeline, queryRange) {
  const sections = normalizeTimeline(timeline);
  if (!manifest || !sections.length || typeof queryRange !== 'function') return null;
  const totalBars = Math.max(...sections.map((s) => s.at + s.length));
  const voices = {};
  for (const v of manifest.voices) {
    voices[v.id] = Array.from({ length: totalBars }, () => ({ count: 0, events: [] }));
  }
  const totals = {};
  let totalEvents = 0;
  for (const sec of sections) {
    let haps;
    try {
      haps = queryRange(sec.at, sec.at + sec.length) || [];
    } catch {
      return null;
    }
    for (const h of haps) {
      if (!h) continue;
      if (typeof h.hasOnset === 'function' && !h.hasOnset()) continue;
      const label = String(h.value?.label || '');
      if (!label) continue;
      const voice = manifest.byLabel.get(label);
      if (!voice) continue;
      const begin = Number(h.whole?.begin?.valueOf?.() ?? h.whole?.begin ?? NaN);
      if (!Number.isFinite(begin)) continue;
      const bar = Math.floor(begin + 1e-6);
      if (bar < 0 || bar >= totalBars) continue;
      if (bar < sec.at || bar >= sec.at + sec.length) continue;
      const pos = Math.min(1, Math.max(0, begin - bar));
      const vel = Number(h.value?.velocity ?? 1);
      const gain = Number(h.value?.gain ?? 1);
      const cell = voices[voice.id][bar];
      cell.count++;
      if (cell.events.length < 64) {
        cell.events.push({
          pos,
          vel: Number.isFinite(vel) ? vel : 1,
          gain: Number.isFinite(gain) ? gain : 1,
          s: String(h.value?.s || ''),
        });
      }
      totals[voice.id] = (totals[voice.id] || 0) + 1;
      totalEvents++;
    }
  }
  return { totalBars, sections, voices, totals, totalEvents };
}

export function sectionIndexForBar(model, bar) {
  const sections = model?.sections || model || [];
  for (let i = 0; i < sections.length; i++) {
    const s = sections[i];
    if (bar >= s.at && bar < s.at + s.length) return i;
  }
  return sections.length ? sections.length - 1 : -1;
}

export function busiestSection(model, manifest) {
  const sections = model?.sections || [];
  if (!sections.length) return -1;
  let best = 0;
  let bestScore = -Infinity;
  for (let i = 0; i < sections.length; i++) {
    const sec = sections[i];
    let events = 0;
    let active = 0;
    for (const v of manifest?.voices || []) {
      const gateV = v.gate ? sec.values?.[v.gate] : undefined;
      if (gateV === undefined || Number(gateV) > 0) active++;
      const bars = model?.voices?.[v.id] || [];
      for (let b = sec.at; b < sec.at + sec.length; b++) events += bars[b]?.count || 0;
    }
    const score = events / Math.max(1, sec.length) + active * 0.001;
    if (score > bestScore) { bestScore = score; best = i; }
  }
  return best;
}

export function sectionEventsTotal(model, voiceId, sec) {
  const bars = model?.voices?.[voiceId] || [];
  let n = 0;
  for (let b = sec.at; b < sec.at + sec.length; b++) n += bars[b]?.count || 0;
  return n;
}
