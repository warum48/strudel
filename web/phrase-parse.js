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
  const m = /^([a-g])([bs#]?)(-?\d+)$/.exec(String(tok).toLowerCase());
  if (!m) return null;
  let pc = PH_PC[m[1]];
  if (m[2] === 's' || m[2] === '#') pc = (pc + 1) % 12;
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

// ── rich bar model ───────────────────────────────────────────────────────
// Bars can hold nested groups, subdivisions, weights and chords. When the
// real mini-notation parser is passed in (dependency injection keeps this
// module pure and Node-testable), each onset becomes an event on the bar's
// own timeline; polyphony is split into layers. Without a parser the simple
// monophonic token grammar is used.
const round6 = (x) => Math.round(x * 1e6) / 1e6;

export function assignLayers(events) {
  const sorted = events.slice().sort((a, b) => a.begin - b.begin || a.end - b.end);
  const lastEnd = [];
  for (const ev of sorted) {
    let layer = 0;
    while (layer < lastEnd.length && lastEnd[layer] > ev.begin + 1e-9) layer++;
    if (layer === lastEnd.length) lastEnd.push(ev.end);
    else lastEnd[layer] = ev.end;
    ev.layer = layer;
  }
  return events;
}

export function barEvents(text, m, steps = 16) {
  const { inner } = unwrapBar(text);
  if (!inner) return [];
  if (typeof m !== 'function') {
    const toks = barTokens(text);
    if (!toks) return null;
    const out = [];
    for (let i = 0; i < toks.length; i++) {
      const tok = toks[i];
      if (tok === '~' || tok === '-') continue;
      let end = i + 1;
      while (end < toks.length && toks[end] === '-') end++;
      out.push({ begin: i, end, value: tok, midi: noteMidi(tok), layer: 0 });
    }
    return out;
  }
  let haps;
  try {
    haps = m(inner).queryArc(0, 1);
  } catch {
    return null;
  }
  const out = [];
  for (const h of haps) {
    if (!h.hasOnset()) continue;
    const raw = h.value?.note ?? h.value;
    const value = typeof raw === 'string' ? raw.trim() : String(raw ?? '');
    const midi = noteMidi(value);
    if (midi === null) continue;
    const begin = round6(Number(h.whole.begin.valueOf()) * steps);
    const end = round6(Number(h.whole.end.valueOf()) * steps);
    if (!(end > begin)) continue;
    out.push({ begin, end, value, midi, layer: 0 });
  }
  return assignLayers(out);
}

// Layered token view of a rich bar: one token array per layer, at a fixed
// integer step resolution. Returns null when the events do not sit on it.
export function layersFromEvents(events, steps = 16) {
  const layers = [];
  for (const ev of events || []) {
    const b = Math.round(ev.begin);
    const e = Math.round(ev.end);
    if (Math.abs(ev.begin - b) > 1e-6 || Math.abs(ev.end - e) > 1e-6) return null;
    if (b < 0 || e > steps || b >= e) return null;
    if (!layers[ev.layer]) layers[ev.layer] = new Array(steps).fill('~');
    layers[ev.layer][b] = ev.value;
    for (let i = b + 1; i < e; i++) layers[ev.layer][i] = '-';
  }
  return layers.filter(Boolean);
}

// Canonical serialization of a layered bar: each layer becomes a token line
// with sustains and rest weights, layers are joined as a chord.
export function serializeLayers(events, steps = 16) {
  const layers = layersFromEvents(events, steps);
  if (!layers) return null;
  const parts = layers.map((t) => serializeTokens(t));
  if (!parts.length) return '';
  return parts.length === 1 ? parts[0] : `[${parts.join(', ')}]`;
}

// Marks which characters are real code: comments and string contents are
// false, the opening and closing quotes themselves stay true. Lets the
// scanner ignore `phrase(...)` written in comments or help strings.
export function codeMask(src) {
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
    } else if (c === '"' || c === "'" || c === '`') {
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

function arrayEnd(src, start, mask) {
  let depth = 0;
  for (let i = start; i < src.length; i++) {
    if (mask && !mask[i]) continue;
    if (src[i] === '[') depth++;
    else if (src[i] === ']') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function stringLiterals(src, from, to, mask) {
  const out = [];
  let i = from;
  while (i <= to) {
    const c = src[i];
    if ((!mask || mask[i]) && (c === '"' || c === "'" || c === '`')) {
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

export function scanPhrases(src, parser) {
  const list = [];
  const re = /const\s+([A-Za-z_$][\w$]*)\s*=\s*(phrase|solos|rigOverlayPhrase)\s*\(\s*\[/g;
  const mask = codeMask(src);
  let m;
  while ((m = re.exec(src))) {
    if (!mask[m.index]) continue; // commented out or inside a string
    const arrStart = m.index + m[0].length - 1;
    const arrEnd = arrayEnd(src, arrStart, mask);
    if (arrEnd < 0) continue;
    const strings = stringLiterals(src, arrStart + 1, arrEnd - 1, mask);
    if (!strings.length) continue;
    const bars = strings.map((s) => s.value.trim());
    const tokens = bars.map(barTokens);
    // Rich event model (nested groups, subdivisions, chords) when the real
    // mini parser is available. The monophonic piano roll still edits only the
    // simple token bars; rich bars are shown read-only until the roll learns
    // layers.
    const events = bars.map((b) => barEvents(b, parser));
    const reason = bars
      .map((b, i) => (tokens[i] === null ? `bar ${i + 1}: ${barReason(b)}` : null))
      .find(Boolean) || '';
    list.push({
      name: m[1],
      kind: m[2] === 'solos' ? 'solos' : 'phrase',
      bars,
      strings,
      tokens,
      events,
      playable: events.every((e) => e !== null),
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
