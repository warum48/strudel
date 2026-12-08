// Pure helpers for tools/arc.mjs: no Strudel, no I/O, no audio.
// Kept separate so the math and the timeline parsing can be unit-tested.

export const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

// "d3" / "f#2" / "bb4" / 60 -> MIDI number, or null.
export function midiOf(note) {
  if (typeof note === 'number' && Number.isFinite(note)) return note;
  if (typeof note !== 'string') return null;
  const m = note.trim().toLowerCase().match(/^([a-g])([#b]?)(-?\d+)?$/);
  if (!m) return null;
  let pc = PC[m[1]];
  if (m[2] === '#') pc++;
  if (m[2] === 'b') pc--;
  return (Number(m[3] ?? 4) + 1) * 12 + pc;
}

// TIMELINE in either the current `{ bars, name }` form or the old
// `{ at, len, name }` form. Returns sections in play order and the total bars.
export function parseTimeline(src) {
  const barsRe = /\{\s*bars:\s*(\d+),\s+name:\s*['"]([^'"]+)['"]/g;
  const atRe = /\{\s*at:\s*(\d+),\s*len:\s*(\d+),\s*name:\s*['"]([^'"]+)['"]/g;
  let sections = [...src.matchAll(barsRe)].map((m) => ({
    bars: Number(m[1]),
    name: m[2],
  }));
  if (sections.length) {
    let at = 0;
    sections = sections.map((s) => {
      const out = { at, len: s.bars, name: s.name };
      at += s.bars;
      return out;
    });
  } else {
    sections = [...src.matchAll(atRe)].map((m) => ({
      at: Number(m[1]),
      len: Number(m[2]),
      name: m[3],
    }));
  }
  sections.sort((a, b) => a.at - b.at);
  const total = sections.reduce((n, s) => Math.max(n, s.at + s.len), 0);
  return { sections, total };
}

export function sectionAt(sections, bar) {
  return sections.find((s) => bar >= s.at && bar < s.at + s.len) ?? null;
}

// Centered moving average; window is the number of bars, clamped at the edges.
export function smooth(values, window = 3) {
  if (window <= 1 || values.length <= 1) return values.slice();
  const half = Math.floor(window / 2);
  return values.map((_, i) => {
    let sum = 0;
    let n = 0;
    for (let j = i - half; j <= i + half; j++) {
      if (j < 0 || j >= values.length) continue;
      sum += values[j];
      n++;
    }
    return n ? sum / n : 0;
  });
}

// Weights are deliberately explicit and tunable: the scalar is a visual aid,
// the two axes are the actual output.
export const W_ACT = {
  energy: 0.30,
  density: 0.20,
  brightness: 0.16,
  low: 0.14,
  layers: 0.10,
  novelty: 0.10,
};
export const W_INST = {
  novelty: 0.35,
  harmony: 0.25,
  motion: 0.20,
  riser: 0.20,
};

// How much the per-lane energy moved since the previous bar: an L1 distance
// over lane energies, not a count of toggled lanes. A quiet layer switching on
// barely registers; a loud section change registers strongly.
export function energyNovelty(prev = new Map(), cur = new Map(), maxEnergy = 1) {
  const keys = new Set([...prev.keys(), ...cur.keys()]);
  let delta = 0;
  for (const k of keys) delta += Math.abs((cur.get(k) ?? 0) - (prev.get(k) ?? 0));
  return maxEnergy > 1e-9 ? delta / maxEnergy : 0;
}

export function axisScore(features, weights) {
  let sum = 0;
  for (const [key, w] of Object.entries(weights)) sum += (features[key] ?? 0) * w;
  return sum;
}

// Heuristic phase markers on top of smoothed axes. Conservative on purpose:
// a wrong DROP is worse than a missing one. A per-kind cooldown stops a long
// plateau from producing a marker on every bar.
export function detectPhases(rows, { smoothWindow = 3, cooldown = 4 } = {}) {
  const A = rows.map((r) => r.A ?? 0);
  const I = rows.map((r) => r.I ?? 0);
  const sA = smooth(A, smoothWindow);
  const sI = smooth(I, smoothWindow);
  const last = { DROP: -Infinity, BUILD: -Infinity, RELAX: -Infinity };
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const dA = i ? A[i] - A[i - 1] : 0;
    const dI = i >= 2 ? sI[i] - sI[i - 2] : 0;
    const dAs = i >= 2 ? sA[i] - sA[i - 2] : 0;
    let kind = null;
    if ((rows[i].novelty ?? 0) >= 0.6 && dA >= 0.15) kind = 'DROP';
    else if (dI >= 0.10 && sI[i] >= 0.35 && dAs >= -0.05) kind = 'BUILD';
    else if (i >= 2 && -dAs >= 0.12) kind = 'RELAX';
    if (kind && i - last[kind] >= cooldown) {
      last[kind] = i;
      out.push({
        bar: rows[i].bar,
        kind,
        A: A[i],
        I: I[i],
        novelty: rows[i].novelty ?? 0,
        dA,
        dI,
      });
    }
  }
  return out;
}

export function sectionAverages(rows) {
  const out = [];
  for (const r of rows) {
    let s = out.find((x) => x.name === r.section && x.end === r.bar);
    if (!s) {
      s = { name: r.section, start: r.bar, end: r.bar + 1, A: 0, I: 0, n: 0 };
      out.push(s);
    }
    s.A += r.A ?? 0;
    s.I += r.I ?? 0;
    s.n++;
    s.end = r.bar + 1;
  }
  return out.map((s) => ({ ...s, A: s.A / s.n, I: s.I / s.n }));
}

export const SPARK = ' ▁▂▃▄▅▆▇█';
export function spark(x) {
  const v = Math.max(0, Math.min(0.999, Number(x) || 0));
  if (v <= 0.001) return ' ';
  return SPARK[Math.max(1, Math.round(v * 8))] ?? ' ';
}

const xmlEsc = (s) =>
  String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]),
  );

// Self-contained dark SVG so the CLI can show the arc in a browser. The panel
// strip planned in docs/tension-arc.en.md should reuse the same geometry:
// section bands across the full width, A/I lines, phase markers on the curves.
export function buildArcSvg({
  rows,
  sections = [],
  phases = [],
  title = '',
  subtitle = '',
  smoothWindow = 3,
  width = 1200,
  height = 380,
  compact = false,
} = {}) {
  if (!rows?.length) return '<svg xmlns="http://www.w3.org/2000/svg"></svg>';
  const C = {
    bg: '#0f1319',
    panel: '#151b23',
    grid: '#232c37',
    text: '#c7d0da',
    muted: '#7e8794',
    A: '#5ec8f2',
    I: '#ff8a5c',
    BUILD: '#ffd166',
    DROP: '#ff5d5d',
    RELAX: '#6fb3ff',
  };
  const left = compact ? 6 : 46;
  const right = compact ? 6 : 18;
  const top = compact ? 30 : 58;
  const bottom = compact ? 20 : 34;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const total = Math.max(1, rows.length);
  const xEdge = (bar) => left + (Math.max(0, Math.min(total, bar)) / total) * plotW;
  const xCenter = (bar) => left + ((bar + 0.5) / total) * plotW;
  const y = (v) => top + (1 - Math.max(0, Math.min(1, v))) * plotH;

  const A = smooth(rows.map((r) => r.A ?? 0), smoothWindow);
  const I = smooth(rows.map((r) => r.I ?? 0), smoothWindow);
  const rawA = rows.map((r) => r.A ?? 0);
  const rawI = rows.map((r) => r.I ?? 0);

  const out = [];
  out.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif">`,
  );
  out.push(`<rect width="${width}" height="${height}" fill="${C.bg}"/>`);
  out.push(`<rect x="${left}" y="${top}" width="${plotW}" height="${plotH}" fill="${C.panel}"/>`);

  // section bands + labels
  sections.forEach((s, i) => {
    const x1 = xEdge(s.at);
    const x2 = xEdge(s.at + s.len);
    if (x2 <= x1) return;
    if (i % 2 === 0) {
      out.push(
        `<rect x="${x1.toFixed(1)}" y="${top}" width="${(x2 - x1).toFixed(1)}" height="${plotH}" fill="rgba(255,255,255,0.028)"/>`,
      );
    }
    out.push(
      `<line x1="${x2.toFixed(1)}" y1="${top}" x2="${x2.toFixed(1)}" y2="${top + plotH}" stroke="${C.grid}" stroke-width="1"/>`,
    );
    // The panel strip sits right under the timeline, which already names the
    // sections; repeating them here only collides with phase markers.
    if (compact) return;
    const bandW = x2 - x1;
    if (bandW < 52) {
      // narrow bands: lay the name down the band instead of colliding with the
      // next section's label
      if (bandW >= 14) {
        out.push(
          `<text transform="translate(${(x1 + bandW / 2).toFixed(1)},${top + 4}) rotate(90)" fill="${C.muted}" font-size="8" letter-spacing="0.2">${xmlEsc(s.name)}</text>`,
        );
      }
      return;
    }
    const maxChars = Math.max(3, Math.floor((bandW - 20) / 5.2));
    const label = s.name.length > maxChars ? s.name.slice(0, maxChars - 1) + '…' : s.name;
    out.push(
      `<text x="${(x1 + 4).toFixed(1)}" y="${top + (compact ? 11 : 13)}" fill="${C.muted}" font-size="9" letter-spacing="0.3">${xmlEsc(label)}</text>`,
    );
  });

  // horizontal grid + 0..1 labels
  for (const v of [0, 0.25, 0.5, 0.75, 1]) {
    const yy = y(v).toFixed(1);
    out.push(
      `<line x1="${left}" y1="${yy}" x2="${left + plotW}" y2="${yy}" stroke="${C.grid}" stroke-width="1" stroke-dasharray="${v === 0 || v === 1 ? '0' : '2 4'}"/>`,
    );
    if (!compact) {
      out.push(
        `<text x="${left - 8}" y="${(Number(yy) + 3).toFixed(1)}" fill="${C.muted}" font-size="9" text-anchor="end">${v.toFixed(2).replace(/0$/, '')}</text>`,
      );
    }
  }

  // vertical bar ticks
  const step = total <= 32 ? 4 : total <= 64 ? 8 : total <= 128 ? 16 : 16;
  const ticks = [];
  for (let b = 0; b <= total; b += step) ticks.push(b);
  if (ticks.at(-1) !== total) ticks.push(total);
  for (const b of ticks) {
    const xx = xCenter(Math.min(b, total - 1)).toFixed(1);
    out.push(
      `<line x1="${xx}" y1="${top + plotH}" x2="${xx}" y2="${top + plotH + 4}" stroke="${C.muted}" stroke-width="1"/>`,
    );
    out.push(
      `<text x="${xx}" y="${height - 12}" fill="${C.muted}" font-size="9" text-anchor="middle">${b}</text>`,
    );
  }

  const line = (arr, color, w, op) =>
    `<polyline fill="none" stroke="${color}" stroke-width="${w}" stroke-opacity="${op}" stroke-linejoin="round" stroke-linecap="round" points="${arr
      .map((v, i) => `${xCenter(rows[i].bar).toFixed(1)},${y(v).toFixed(1)}`)
      .join(' ')}"/>`;
  out.push(line(rawA, C.A, 1, 0.22));
  out.push(line(rawI, C.I, 1, 0.22));
  out.push(line(A, C.A, 2.2, 0.95));
  out.push(line(I, C.I, 2.2, 0.95));

  // phase markers sit on the curve they describe
  for (const p of phases) {
    const x = xCenter(p.bar).toFixed(1);
    const yy = y(p.kind === 'BUILD' ? p.I : p.A).toFixed(1);
    const color = C[p.kind] ?? C.muted;
    out.push(
      `<line x1="${x}" y1="${top}" x2="${x}" y2="${top + plotH}" stroke="${color}" stroke-width="1" stroke-opacity="0.28" stroke-dasharray="3 5"/>`,
    );
    out.push(
      `<circle cx="${x}" cy="${yy}" r="4.5" fill="${color}" stroke="${C.bg}" stroke-width="1.5"><title>${xmlEsc(
        `${p.kind} bar ${p.bar}`,
      )}</title></circle>`,
    );
    const above = Number(yy) - 8;
    const labelY = above < top + 36 ? Number(yy) + 15 : above;
    out.push(
      `<text x="${x}" y="${labelY.toFixed(1)}" fill="${color}" font-size="8" text-anchor="middle">${p.kind}</text>`,
    );
  }

  // header + legend
  if (!compact) {
    out.push(
      `<text x="${left}" y="24" fill="${C.text}" font-size="14" font-weight="600">${xmlEsc(title)}</text>`,
    );
    if (subtitle) {
      out.push(`<text x="${left}" y="41" fill="${C.muted}" font-size="10">${xmlEsc(subtitle)}</text>`);
    }
  }
  const lx = width - right - (compact ? 150 : 168);
  const ly = compact ? 12 : 20;
  out.push(`<line x1="${lx}" y1="${ly}" x2="${lx + 22}" y2="${ly}" stroke="${C.A}" stroke-width="2.2"/>`);
  out.push(`<text x="${lx + 28}" y="${ly + 3}" fill="${C.muted}" font-size="${compact ? 9 : 10}">A activation</text>`);
  out.push(`<line x1="${lx}" y1="${ly + 16}" x2="${lx + 22}" y2="${ly + 16}" stroke="${C.I}" stroke-width="2.2"/>`);
  out.push(`<text x="${lx + 28}" y="${ly + 19}" fill="${C.muted}" font-size="${compact ? 9 : 10}">I instability</text>`);
  out.push('</svg>');
  return out.join('\n');
}
