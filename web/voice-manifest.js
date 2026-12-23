// Pure VOICES manifest model: one list for editable parts + code-only voices.
//
//   const VOICES = {
//     groups: { drums: { name: 'Kit', color: '#d4ff3f' } },
//     voices: {
//       kick:  { inst: 'drums.kick' },
//       ghost: { inst: 'drums.ghost', engine: 'ghostWood' },
//       sub:   { inst: 'low.sub', sound: 'sub_sine', pattern: 'P_SUB_A' },
//     },
//   }
//
// Defaults: group from inst prefix, label = inst, gate = voice id, name from
// instrument labels (or capped id). Only exceptions are written in the track.

const cap = (s) => String(s || '').slice(0, 1).toUpperCase() + String(s || '').slice(1);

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
        return {
          start: m.index,
          valueStart: i,
          end: j + 1,
          text: src.slice(m.index, j + 1),
          valueText: src.slice(i, j + 1),
        };
      }
    }
    j++;
  }
  return null;
}

export function voiceGroupOfInst(inst) {
  return String(inst || '').split('.')[0] || 'misc';
}

export function parseVoicesManifest(src, opts = {}) {
  const range = findConstRange(src, 'VOICES');
  if (!range) return null;
  let raw;
  try {
    raw = Function(`"use strict"; return (${range.valueText});`)();
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const rawVoices = raw.voices;
  if (!rawVoices || typeof rawVoices !== 'object' || Array.isArray(rawVoices)) return null;
  const rawGroups = raw.groups && typeof raw.groups === 'object' && !Array.isArray(raw.groups)
    ? raw.groups : {};
  const labels = opts.labels && typeof opts.labels === 'object' ? opts.labels : {};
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
  for (const [id, g] of Object.entries(rawGroups)) ensureGroup(id);

  const voices = [];
  const byId = new Map();
  const byLabel = new Map();
  const explicit = {};
  for (const [id, vRaw] of Object.entries(rawVoices)) {
    if (!/^[A-Za-z_$][\w$]*$/.test(id)) continue;
    let v = vRaw;
    if (typeof v === 'string') v = { inst: v };
    if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
    const inst = typeof v.inst === 'string' ? v.inst.trim() : '';
    if (!inst) continue;
    const group = typeof v.group === 'string' && v.group ? v.group : voiceGroupOfInst(inst);
    ensureGroup(group);
    const label = typeof v.label === 'string' && v.label ? v.label : inst;
    const gate = typeof v.gate === 'string' && v.gate ? v.gate : id;
    const sound = typeof v.sound === 'string' && v.sound ? v.sound : null;
    const pattern = typeof v.pattern === 'string' && v.pattern ? v.pattern : null;
    const engine = typeof v.engine === 'string' && v.engine ? v.engine : null;
    const cycle = Number.isFinite(Number(v.cycle)) && Number(v.cycle) > 0 ? Number(v.cycle) : null;
    const name = typeof v.name === 'string' && v.name
      ? v.name
      : (labels[inst] || cap(id));
    const voice = {
      id,
      name,
      group,
      inst,
      label,
      gate,
      sound,
      pattern,
      engine,
      cycle,
      role: typeof v.role === 'string' ? v.role : '',
      desc: typeof v.desc === 'string' ? v.desc : '',
      color: typeof v.color === 'string' ? v.color : '',
    };
    voices.push(voice);
    byId.set(id, voice);
    byLabel.set(label, voice);
    explicit[id] = {
      group: Object.prototype.hasOwnProperty.call(v, 'group'),
      name: Object.prototype.hasOwnProperty.call(v, 'name'),
      label: Object.prototype.hasOwnProperty.call(v, 'label'),
      gate: Object.prototype.hasOwnProperty.call(v, 'gate'),
    };
  }
  if (!voices.length) return null;
  return {
    groups: [...groups.values()],
    groupById: groups,
    voices,
    byId,
    byLabel,
    explicit,
  };
}

const q = (s) => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n') + "'";
const num = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return '0';
  return String(Math.round(n * 1e6) / 1e6);
};

function voiceFields(v, ex = {}) {
  const fields = [`inst: ${q(v.inst)}`];
  const instGroup = voiceGroupOfInst(v.inst);
  if (ex.group || (v.group && v.group !== instGroup)) fields.push(`group: ${q(v.group)}`);
  if (ex.name) fields.push(`name: ${q(v.name)}`);
  if (ex.label || (v.label && v.label !== v.inst)) fields.push(`label: ${q(v.label)}`);
  if (ex.gate || (v.gate && v.gate !== v.id)) fields.push(`gate: ${q(v.gate)}`);
  if (v.sound) fields.push(`sound: ${q(v.sound)}`);
  if (v.pattern) fields.push(`pattern: ${q(v.pattern)}`);
  if (v.engine) fields.push(`engine: ${q(v.engine)}`);
  if (v.cycle != null) fields.push(`cycle: ${num(v.cycle)}`);
  if (v.role) fields.push(`role: ${q(v.role)}`);
  if (v.desc) fields.push(`desc: ${q(v.desc)}`);
  if (v.color) fields.push(`color: ${q(v.color)}`);
  return fields;
}

export function formatVoices(model) {
  const groups = Array.isArray(model?.groups) ? model.groups : [];
  const voices = Array.isArray(model?.voices) ? model.voices : [];
  const explicit = model?.explicit || {};
  const lines = ['{'];
  if (groups.length) {
    lines.push('  groups: {');
    for (const g of groups) {
      const bits = [];
      if (g.name) bits.push(`name: ${q(g.name)}`);
      if (g.color) bits.push(`color: ${q(g.color)}`);
      lines.push(`    ${g.id}: { ${bits.join(', ')} },`);
    }
    lines.push('  },');
  }
  lines.push('  voices: {');
  for (const v of voices) {
    lines.push(`    ${v.id}: { ${voiceFields(v, explicit[v.id]).join(', ')} },`);
  }
  lines.push('  },');
  lines.push('}');
  return lines.join('\n');
}

export function validateVoicesManifest(manifest, ctx = {}) {
  const issues = [];
  if (!manifest) return ['no VOICES manifest'];
  const instSet = ctx.instruments instanceof Set ? ctx.instruments : new Set(ctx.instruments || []);
  const soundSet = ctx.sounds instanceof Set ? ctx.sounds : new Set(ctx.sounds || []);
  const gateSet = ctx.gates instanceof Set ? ctx.gates : new Set(ctx.gates || []);
  const patternSet = ctx.patterns instanceof Set ? ctx.patterns : new Set(ctx.patterns || []);
  for (const v of manifest.voices || []) {
    if (instSet.size && v.inst && !instSet.has(v.inst)) {
      issues.push(`${v.id}: instrument "${v.inst}" not found`);
    }
    if (gateSet.size && v.gate && !gateSet.has(v.gate)) {
      issues.push(`${v.id}: gate "${v.gate}" not in FORM.values`);
    }
    if (v.sound && soundSet.size && !soundSet.has(v.sound)) {
      issues.push(`${v.id}: sound "${v.sound}" not in SOUNDS`);
    }
    if (v.pattern && patternSet.size && !patternSet.has(v.pattern)) {
      issues.push(`${v.id}: pattern "${v.pattern}" not found`);
    }
  }
  return issues;
}
