// Pure voice/ensemble activity model (no DOM, no Strudel imports).
// Reads the VOICES manifest shape from voice-manifest.js.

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
