// Track harmony analyzer: evaluate a track through the real Strudel engine in
// Node, collect pitched note events per bar and infer key + chord segments for
// the Harmony Bus.
//
//   npm run harmony -- --write tracks/_selected
//   npm run harmony -- --check tracks/_selected
//   npm run harmony -- tracks/foo.js --json
//
// The result is a normal `const HARMONY = { ... }` object at the bottom of the
// track (no comment markers): stock strudel.cc ignores it, the panel and Node
// checkers read it before the track runs. See docs/HARMONY.en.md.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { makeContext, execute, walk } from './harness.mjs';
import { loudVolumes } from './loud.mjs';
import { wrapLabeled } from './strudel-env.mjs';
import { midiOf, parseTimeline } from './arc-lib.mjs';
import { analyzeHistogram, bestModeForRoot } from '../web/key-detect.js';
import {
  mod12,
  stepsForMode,
  parseTrackHarmony,
  stripTrackHarmony,
  upsertTrackHarmony,
  harmonySourceHash,
  isTrackHarmonyStale,
} from '../web/harmony-bus.js';

const PERC_RE = /^(bd|sd|hh|oh|cp|rim|ride|crash|tom|shaker|perc|kick|snare|hat|clap|clave|conga|bongo|tabla|darbuka|drum|amen|apache|amencutup|breaks|crackle|vinyl|white|pink|brown|noise)/;

export const CHORD_TEMPLATES = [
  { quality: 'maj', intervals: [0, 4, 7], bonus: 0.02 },
  { quality: 'm', intervals: [0, 3, 7], bonus: 0.02 },
  { quality: 'maj7', intervals: [0, 4, 7, 11], bonus: 0.015 },
  { quality: 'm7', intervals: [0, 3, 7, 10], bonus: 0.015 },
  { quality: 'maj9', intervals: [0, 4, 7, 11, 14], bonus: 0.01 },
  { quality: 'm9', intervals: [0, 3, 7, 10, 14], bonus: 0.01 },
  { quality: '9', intervals: [0, 4, 7, 10, 14], bonus: 0 },
  { quality: '7', intervals: [0, 4, 7, 10], bonus: 0.005 },
  { quality: 'm7b5', intervals: [0, 3, 6, 10], bonus: 0 },
  { quality: 'dim', intervals: [0, 3, 6], bonus: 0 },
  { quality: 'sus4', intervals: [0, 5, 7], bonus: 0 },
  { quality: 'sus2', intervals: [0, 2, 7], bonus: 0 },
  { quality: '6', intervals: [0, 4, 7, 9], bonus: 0 },
  { quality: 'm6', intervals: [0, 3, 7, 9], bonus: 0 },
  { quality: '5', intervals: [0, 7], bonus: -0.04 },
];

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const EPS = 1e-6;

function baseSample(s) {
  const v = Array.isArray(s) ? s[0] : s;
  return String(v ?? '').split(':')[0].toLowerCase();
}

function noteMidis(v) {
  const out = [];
  const notes = Array.isArray(v.note) ? v.note : [v.note];
  for (const n of notes) {
    if (n == null) continue;
    const m = midiOf(n);
    if (m != null && Number.isFinite(m)) out.push(m);
  }
  if (!out.length && v.freq != null) {
    const f = Number(v.freq);
    if (Number.isFinite(f) && f > 0) out.push(69 + 12 * Math.log2(f / 440));
  }
  return out;
}

// Collect pitched note weights for one bar from evaluated patterns.
export function readBarHarmony(pats, bar) {
  const hist = new Array(12).fill(0);
  const bass = new Array(12).fill(0);
  let total = 0;
  let lowTotal = 0;
  for (const p of pats) {
    for (const h of p.queryArc(bar, bar + 1)) {
      const v = h.value;
      if (!v || typeof v !== 'object') continue;
      const base = baseSample(v.s);
      if (base && PERC_RE.test(base)) continue;
      const midis = noteMidis(v);
      if (!midis.length) continue;
      const gRaw = Number(v.gain);
      const g = Number.isFinite(gRaw) && gRaw > 0 ? Math.min(2, gRaw) : 0.2;
      // Count sustained notes in every bar they sound in, not only on their
      // onset bar (pads with slow()/sustain span several bars).
      const overlap = Math.min(bar + 1, Number(h.whole.end)) - Math.max(bar, Number(h.whole.begin));
      if (!(overlap > 1e-6)) continue;
      const dur = Math.max(0.02, Number(h.whole.end) - Number(h.whole.begin));
      const w = g * Math.min(1.5, Math.max(0.15, Math.sqrt(dur) * 2)) * Math.min(1, overlap);
      for (const m of midis) {
        const pc = mod12(Math.round(m));
        hist[pc] += w;
        total += w;
        if (m <= 55) {
          const bw = w * (1 + (55 - m) / 24);
          bass[pc] += bw;
          lowTotal += bw;
        }
      }
    }
  }
  return { hist, bass, total, lowTotal };
}

export function inferChord(hist, bass, total, lowTotal, key) {
  if (total <= EPS) return null;
  const steps = stepsForMode(key.mode);
  const scalePcs = new Set(steps.map((iv) => mod12(key.root + iv)));
  const bassTotal = lowTotal > EPS ? lowTotal : 0;
  let best = null;
  let second = null;
  for (let root = 0; root < 12; root++) {
    for (const tpl of CHORD_TEMPLATES) {
      const tones = tpl.intervals.map((iv) => mod12(root + iv));
      let inside = 0;
      let present = 0;
      for (const pc of tones) {
        if (hist[pc] > EPS) present++;
        inside += hist[pc];
      }
      const coverage = inside / total;
      const outside = 1 - coverage;
      const missing = tones.length - present;
      const bassBonus = bassTotal > EPS ? (bass[root] || 0) / bassTotal : 0;
      const rootWeight = hist[root] / total;
      const diatonic = tones.every((pc) => scalePcs.has(pc)) ? 1 : (scalePcs.has(root) ? 0.35 : 0);
      const score = coverage - 0.22 * outside
        + 0.08 * bassBonus
        + 0.04 * rootWeight
        + 0.05 * diatonic
        - 0.06 * missing
        + tpl.bonus;
      const cand = { root, quality: tpl.quality, intervals: tpl.intervals, tones, score, coverage, missing };
      if (!best || score > best.score) { second = best; best = cand; }
      else if (!second || score > second.score) second = cand;
    }
  }
  if (!best) return null;
  const margin = second ? clamp((best.score - second.score) * 4, 0, 1) : 0;
  const conf = clamp(best.coverage * 0.75 + margin * 0.25 - (best.missing ? 0.04 : 0), 0, 1);
  return {
    root: best.root,
    quality: best.quality,
    pcs: best.tones.slice().sort((a, b) => a - b),
    conf: Number(conf.toFixed(2)),
  };
}

// Merge adjacent bars with the same root/quality into segments.
export function buildSegments(barChords, key) {
  const steps = stepsForMode(key.mode);
  const scalePcs = steps.map((iv) => mod12(key.root + iv));
  const segs = [];
  let last = null;
  for (let bar = 0; bar < barChords.length; bar++) {
    const c = barChords[bar];
    if (!c) continue;
    if (last && last.root === c.root && last.quality === c.quality) {
      last.bars++;
      last.confSum += c.conf;
      last.confN++;
      last.conf = Number((last.confSum / last.confN).toFixed(2));
      continue;
    }
    last = {
      bar,
      bars: 1,
      root: c.root,
      quality: c.quality,
      pcs: c.pcs.slice(),
      scalePcs: scalePcs.slice(),
      conf: c.conf,
      confSum: c.conf,
      confN: 1,
    };
    segs.push(last);
  }
  return segs.map(({ confSum, confN, ...s }) => s);
}

export function analyzeHarmonyFromBars(barData, key, totalBars) {
  const empty = () => ({ hist: new Array(12).fill(0), bass: new Array(12).fill(0), total: 0, lowTotal: 0 });
  const barChords = new Array(totalBars).fill(null);
  let lastChord = null;
  for (let bar = 0; bar < totalBars; bar++) {
    const d = barData[bar] || empty();
    const c = inferChord(d.hist, d.bass, d.total, d.lowTotal, key);
    if (c) {
      barChords[bar] = c;
      lastChord = c;
    } else if (lastChord) {
      barChords[bar] = { ...lastChord, conf: Number((lastChord.conf * 0.5).toFixed(2)) };
    }
  }
  // Smooth isolated one-bar flickers: A B A -> A A A when B is not more sure.
  for (let bar = 1; bar < totalBars - 1; bar++) {
    const a = barChords[bar - 1];
    const b = barChords[bar];
    const c = barChords[bar + 1];
    if (!a || !b || !c) continue;
    if (a.root === c.root && a.quality === c.quality && (b.root !== a.root || b.quality !== a.quality)) {
      const sure = Math.max(a.conf || 0, c.conf || 0);
      if ((b.conf || 0) <= sure + 0.05) {
        barChords[bar] = { ...a, conf: Number(((a.conf + c.conf) / 2).toFixed(2)) };
      }
    }
  }
  // Leading empty bars borrow the first inferred chord.
  const first = barChords.find(Boolean);
  for (let bar = 0; bar < totalBars; bar++) {
    if (barChords[bar]) break;
    if (first) barChords[bar] = { ...first, conf: Number((first.conf * 0.5).toFixed(2)) };
  }
  const segments = buildSegments(barChords, key);
  if (!segments.length) return null;
  return {
    version: 1,
    key: { root: key.root, mode: key.mode },
    bars: totalBars,
    segments,
  };
}

export function analyzeFile(file) {
  const original = fs.readFileSync(file, 'utf8');
  const stripped = stripTrackHarmony(original);
  const { code } = wrapLabeled(loudVolumes(stripped));
  const pats = [];
  const ctx = makeContext(pats);
  execute(ctx, code, file);
  const tl = parseTimeline(original);
  const totalBars = tl.total > 0 ? tl.total : 16;
  const barData = [];
  const agg = new Array(12).fill(0);
  const bassAgg = new Array(12).fill(0);
  for (let bar = 0; bar < totalBars; bar++) {
    const d = readBarHarmony(pats, bar);
    barData.push(d);
    for (let i = 0; i < 12; i++) {
      agg[i] += d.hist[i];
      bassAgg[i] += d.bass[i];
    }
  }
  let key = analyzeHistogram(agg);
  if (!key) return null;
  // Relative modes share the same pitch classes (F aeolian vs Ab mixolydian),
  // so disambiguate the tonic with the bass line when it has a clear root.
  let bassTop = 0;
  let bassSum = 0;
  for (let i = 0; i < 12; i++) {
    bassSum += bassAgg[i];
    if (bassAgg[i] > bassAgg[bassTop]) bassTop = i;
  }
  if (bassSum > 1e-6 && bassAgg[bassTop] / bassSum >= 0.15) {
    const oldScale = new Set(stepsForMode(key.mode).map((iv) => mod12(key.root + iv)));
    if (bassTop !== key.root && oldScale.has(bassTop)) {
      // Preserve the detected scale's pitch classes and re-root its mode on
      // the bass tonic (Ab mixolydian -> F phrygian, G dorian -> D aeolian).
      const modes = ['ionian', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian', 'locrian'];
      const same = modes.find((mode) => {
        const pcs = stepsForMode(mode).map((iv) => mod12(bassTop + iv));
        return pcs.length === oldScale.size && pcs.every((pc) => oldScale.has(pc));
      });
      key = same ? { root: bassTop, mode: same } : (bestModeForRoot(agg, bassTop) || key);
    }
  }
  let harmony = analyzeHarmonyFromBars(barData, key, totalBars);
  if (!harmony) return null;
  // A borrowed chord (Bb in A minor) can look like a different mode. Keep the
  // mode that covers the inferred chord tones best; ties keep the current mode.
  const modes = ['ionian', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian', 'locrian'];
  const coverage = (mode) => {
    const scalePcs = new Set(stepsForMode(mode).map((iv) => mod12(key.root + iv)));
    let score = 0;
    for (const seg of harmony.segments) {
      const hit = seg.pcs.filter((pc) => scalePcs.has(pc)).length;
      score += (hit / Math.max(1, seg.pcs.length)) * seg.bars;
    }
    return score;
  };
  let bestMode = key.mode;
  let bestModeScore = coverage(bestMode);
  for (const mode of modes) {
    const score = coverage(mode);
    if (score > bestModeScore + 1e-6) { bestModeScore = score; bestMode = mode; }
  }
  if (bestMode !== key.mode) {
    key = { root: key.root, mode: bestMode };
    harmony = analyzeHarmonyFromBars(barData, key, totalBars);
  }
  harmony.hash = harmonySourceHash(stripped);
  return { harmony, key, bars: totalBars, pats: pats.length };
}

const PC_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const fmtChord = (s) => `${PC_NAMES[s.root] || s.root}${s.quality || ''}`;

function listFiles(args) {
  const out = [];
  for (const a of args) {
    const p = path.resolve(a);
    if (!fs.existsSync(p)) continue;
    if (fs.statSync(p).isDirectory()) out.push(...walk(p));
    else if (p.endsWith('.js')) out.push(p);
  }
  return [...new Set(out)];
}

function main() {
  const argv = process.argv.slice(2);
  const flags = new Set(argv.filter((a) => a.startsWith('--')));
  const args = argv.filter((a) => !a.startsWith('--'));
  const write = flags.has('--write');
  const check = flags.has('--check');
  const json = flags.has('--json');
  const files = listFiles(args.length ? args : ['tracks/_selected']);
  if (!files.length) {
    console.error('No track files found.');
    process.exit(1);
  }
  let failed = false;
  for (const file of files) {
    const rel = path.relative(process.cwd(), file);
    if (check) {
      const src = fs.readFileSync(file, 'utf8');
      const existing = parseTrackHarmony(src);
      if (!existing) {
        console.log(`${rel}: MISSING const HARMONY`);
        failed = true;
        continue;
      }
      if (isTrackHarmonyStale(src, existing)) {
        console.log(`${rel}: STALE (source changed since scan)`);
        failed = true;
        continue;
      }
      console.log(`${rel}: ok`);
      continue;
    }
    let res;
    try {
      res = analyzeFile(file);
    } catch (e) {
      console.log(`${rel}: ERROR ${e.message}`);
      failed = true;
      continue;
    }
    if (!res) {
      console.log(`${rel}: no pitched harmony found (skipped)`);
      continue;
    }
    const { harmony } = res;
    if (json) {
      console.log(JSON.stringify({ file: rel, ...harmony }, null, 2));
      continue;
    }
    const head = harmony.segments.slice(0, 8).map(fmtChord).join(' ');
    console.log(`${rel}: ${PC_NAMES[harmony.key.root]} ${harmony.key.mode} · ${harmony.bars} bars · ${harmony.segments.length} segs · ${head}${harmony.segments.length > 8 ? ' …' : ''}`);
    if (write) {
      const src = fs.readFileSync(file, 'utf8');
      fs.writeFileSync(file, upsertTrackHarmony(src, harmony));
    }
  }
  if (failed) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
