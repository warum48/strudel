// Tension arc analyzer: run a track through the real Strudel engine in Node and
// print per-bar Activation / Instability plus a phase guess. Design:
// docs/tension-arc.en.md.
//
//   npm run arc -- tracks/darkwave/02-neon-requiem-v3.js
//   npm run arc -- tracks/... --beats
//   npm run arc -- tracks/... --json
//   npm run arc -- tracks/... --from 32 --to 56 --every 2
//
// Activation  = density, energy, brightness, low weight, layers, novelty.
// Instability = novelty, harmonic roughness, opening motion, riser/build lanes.
// The scalar T (0.6 A + 0.4 I) is only for the sparkline; read A and I.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { wrapLabeled } from './strudel-env.mjs';
import { panelHelpers } from './panel-helpers.mjs';
import { loudVolumes } from './loud.mjs';
import { publishTrackHarmony } from '../web/harmony-bus.js';
import {
  midiOf,
  parseTimeline,
  sectionAt,
  smooth,
  axisScore,
  energyNovelty,
  detectPhases,
  sectionAverages,
  spark,
  buildArcSvg,
  stripConductBlock,
  arcSourceHash,
  formatConductBlock,
  upsertArcCode,
  ARC_HELPERS,
  W_ACT,
  W_INST,
} from './arc-lib.mjs';

const LOW_S = new Set(['bd', 'kick', 'sub', 'bass', 'upright', 'baritone', 'drone', 'rumble']);
const EPS = 0.001;

const num = (x, t, fallback = 1) => {
  if (typeof x === 'number') return Number.isFinite(x) ? x : fallback;
  if (x && typeof x.queryArc === 'function') {
    try {
      return x.queryArc(t, t + 1e-6)[0]?.value ?? fallback;
    } catch {
      return fallback;
    }
  }
  const n = Number(x);
  return Number.isFinite(n) ? n : fallback;
};
const baseSample = (s) => (Array.isArray(s) ? s[0] : s ?? '').toString().split(':')[0];
const maxOf = (rows, pick) => Math.max(...rows.map(pick), 1e-9);
const nrm = (v, max) => (max > 1e-9 ? Math.max(0, Math.min(1, v / max)) : 0);
const fmt = (x, n = 2) => Number(x).toFixed(n);

// Loading @strudel/core prints a banner (and sometimes a window warning) at
// import time. Silence console around the dynamic imports so --json is clean;
// restore it before the track itself runs.
async function loadSource(original, filename, rawVols) {
  const saved = { log: console.log, warn: console.warn, error: console.error };
  console.log = console.warn = console.error = () => {};
  let core, mini, tonal;
  try {
    [core, mini, tonal] = await Promise.all([
      import('@strudel/core'),
      import('@strudel/mini'),
      import('@strudel/tonal'),
      import('./viz-stub.mjs'),
    ]);
  } finally {
    console.log = saved.log;
    console.warn = saved.warn;
    console.error = saved.error;
  }
  mini.miniAllStrings();
  const helpers = panelHelpers(core, mini);
  const src = rawVols ? original : loudVolumes(original);
  const { code, labels } = wrapLabeled(src);
  const pats = [];
  const ctx = {
    ...core,
    ...mini,
    ...tonal,
    ...helpers,
    P: (p) => {
      pats.push(p);
      return p;
    },
    slider: (v) => core.signal(() => v),
    setcpm: () => {},
    setcps: () => {},
    console,
  };
  publishTrackHarmony({ core, mini, src: original });
  vm.createContext(ctx);
  vm.runInContext(code, ctx, { filename });
  return { original, pats, labels };
}

async function load(file, rawVols) {
  return loadSource(fs.readFileSync(file, 'utf8'), path.basename(file), rawVols);
}

// One bar of symbolic features. Frame-accurate onsets come from queryArc; the
// hap controls are already resolved (cut automation lands in `cutoff`).
function readBar(pats, bar) {
  let ev = 0;
  let energy = 0;
  let low = 0;
  let bright = 0;
  let cutW = 0;
  let riser = 0;
  const laneEnergy = new Map();
  const slots = new Map(); // 1/16 slot -> Map(pitchClass -> gain)

  pats.forEach((p, lane) => {
    for (const h of p.queryArc(bar, bar + 1)) {
      if (!h.hasOnset()) continue;
      const v = h.value;
      if (!v || typeof v !== 'object') continue;
      const t = Number(h.whole.begin);
      const gain = num(v.gain, t);
      if (!(gain > EPS)) continue;
      ev++;
      energy += gain;
      laneEnergy.set(lane, (laneEnergy.get(lane) ?? 0) + gain);
      const base = baseSample(v.s);
      const notes = Array.isArray(v.note) ? v.note : [v.note];
      const mids = notes.map(midiOf).filter((x) => x != null);
      if (LOW_S.has(base) || mids.some((m) => m < 52)) low += gain;
      const cut = num(v.cutoff ?? v.hcutoff ?? v.cut ?? v.lpf, t, 0);
      if (Number.isFinite(cut) && cut > 50) {
        bright += gain * Math.log2(cut / 50);
        cutW += gain;
      }
      const label = String(v.label ?? '');
      if (/(^|[._])(riser|build|sweep)/i.test(label) || /^(riser|build)/i.test(base)) riser += gain;
      if (mids.length) {
        const slot = Math.max(0, Math.min(15, Math.floor((t - bar) * 16)));
        let map = slots.get(slot);
        if (!map) slots.set(slot, (map = new Map()));
        for (const m of mids) {
          const pc = ((m % 12) + 12) % 12;
          map.set(pc, Math.max(map.get(pc) ?? 0, gain));
        }
      }
    }
  });

  // Harmonic roughness: simultaneous pitch classes, octave-folded. Minor
  // second / major seventh weigh most, tritone next; other intervals are free.
  let harmony = 0;
  for (const map of slots.values()) {
    const pcs = [...map.entries()];
    for (let i = 0; i < pcs.length; i++) {
      for (let j = i + 1; j < pcs.length; j++) {
        const d = Math.abs(pcs[i][0] - pcs[j][0]);
        const ic = Math.min(d, 12 - d);
        const w = ic === 1 ? 1 : ic === 6 ? 0.8 : ic === 2 ? 0.35 : 0;
        if (w) harmony += w * Math.sqrt(pcs[i][1] * pcs[j][1]);
      }
    }
  }

  const layers = laneEnergy.size;
  const cut = cutW ? bright / cutW : null;
  return { ev, energy, low, bright, cut, riser, harmony, layers, laneEnergy };
}

function buildRows(pats, sections, total) {
  const raw = [];
  const energyMaps = [];
  for (let bar = 0; bar < total; bar++) {
    const r = readBar(pats, bar);
    const sec = sectionAt(sections, bar);
    raw.push({
      bar,
      section: sec ? sec.name : '—',
      ev: r.ev,
      energy: r.energy,
      low: r.low,
      bright: r.bright,
      cut: r.cut,
      riser: r.riser,
      harmony: r.harmony,
      layers: r.layers,
    });
    energyMaps.push(r.laneEnergy);
  }

  const maxEnergy = maxOf(raw, (r) => r.energy);
  const maxEv = maxOf(raw, (r) => r.ev);
  const maxLow = maxOf(raw, (r) => r.low);
  const maxBright = maxOf(raw, (r) => r.bright);
  const maxHarm = maxOf(raw, (r) => r.harmony);
  const maxRiser = maxOf(raw, (r) => r.riser);
  const maxLayers = maxOf(raw, (r) => r.layers);

  // Novelty needs the previous lane set and the bar's absolute energy change;
  // motion is the upward step of the weighted mean cutoff. Both are raw here,
  // then normalized against the track maximum.
  for (let i = 0; i < raw.length; i++) {
    raw[i].novelty = i
      ? energyNovelty(energyMaps[i - 1], energyMaps[i], maxEnergy)
      : 0;
    raw[i].motion =
      i && raw[i].cut != null && raw[i - 1].cut != null
        ? Math.max(0, raw[i].cut - raw[i - 1].cut)
        : 0;
  }
  const maxNovelty = maxOf(raw, (r) => r.novelty);
  const maxMotion = maxOf(raw, (r) => r.motion);

  return raw.map((r) => {
    const features = {
      energy: nrm(r.energy, maxEnergy),
      density: nrm(r.ev, maxEv),
      brightness: nrm(r.bright, maxBright),
      low: nrm(r.low, maxLow),
      layers: nrm(r.layers, maxLayers),
      novelty: nrm(r.novelty, maxNovelty),
      harmony: nrm(r.harmony, maxHarm),
      motion: nrm(r.motion, maxMotion),
      riser: nrm(r.riser, maxRiser),
    };
    const A = axisScore(features, W_ACT);
    const I = axisScore(features, W_INST);
    return {
      bar: r.bar,
      section: r.section,
      A,
      I,
      T: 0.6 * A + 0.4 * I,
      novelty: features.novelty,
      features,
      raw: {
        ev: r.ev,
        energy: r.energy,
        low: r.low,
        bright: r.bright,
        cut: r.cut,
        harmony: r.harmony,
        novelty: r.novelty,
        motion: r.motion,
        riser: r.riser,
        layers: r.layers,
      },
    };
  });
}

// Four quarter-note buckets inside a bar, for the --beats heat map.
function beatRow(pats, bar) {
  const ev = [0, 0, 0, 0];
  const en = [0, 0, 0, 0];
  const br = [0, 0, 0, 0];
  pats.forEach((p) => {
    for (const h of p.queryArc(bar, bar + 1)) {
      if (!h.hasOnset()) continue;
      const v = h.value;
      if (!v || typeof v !== 'object') continue;
      const t = Number(h.whole.begin);
      const q = Math.max(0, Math.min(3, Math.floor((t - bar) * 4)));
      const gain = num(v.gain, t);
      if (!(gain > EPS)) continue;
      ev[q]++;
      en[q] += gain;
      const cut = num(v.cutoff ?? v.hcutoff ?? v.cut ?? v.lpf, t, 0);
      if (Number.isFinite(cut) && cut > 50) br[q] += gain * Math.log2(cut / 50);
    }
  });
  const mEv = Math.max(...ev, 1);
  const mEn = Math.max(...en, 1e-9);
  const mBr = Math.max(...br, 1e-9);
  return {
    density: ev.map((n) => spark(n / mEv)).join(''),
    energy: en.map((n) => spark(n / mEn)).join(''),
    bright: br.map((n) => spark(n / mBr)).join(''),
  };
}

function parseArgs(argv) {
  const has = (f) => argv.includes(f);
  const numArg = (f, d) => {
    const i = argv.indexOf(f);
    return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('-') ? Number(argv[i + 1]) : d;
  };
  const file = argv.find((a) => !a.startsWith('-'));
  const svgIdx = argv.indexOf('--svg');
  const next = svgIdx >= 0 ? argv[svgIdx + 1] : null;
  const svgPath = svgIdx >= 0 && next && (next === '-' || (!next.startsWith('-') && next !== file)) ? next : null;
  return {
    file,
    beats: has('--beats'),
    json: has('--json'),
    svg: svgIdx >= 0,
    svgPath,
    bake: has('--bake'),
    write: has('--write'),
    rawVols: has('--raw-vols'),
    from: numArg('--from', 0),
    to: numArg('--to', Infinity),
    bars: numArg('--bars', 0),
    every: Math.max(1, numArg('--every', 1)),
    smooth: Math.max(1, numArg('--smooth', 3)),
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.file) {
    console.error('usage: npm run arc -- <track.js> [--beats] [--json] [--svg [path|-]] [--bake [--write]] [--raw-vols]');
    console.error('       [--from N] [--to N] [--bars N] [--every N] [--smooth N]');
    process.exit(1);
  }
  if (!fs.existsSync(opts.file)) {
    console.error(`нет файла: ${opts.file}`);
    process.exit(1);
  }

  const fileSource = fs.readFileSync(opts.file, 'utf8');
  const baseline = stripConductBlock(fileSource);
  const { original, pats, labels } = await loadSource(baseline, path.basename(opts.file), opts.rawVols);
  if (!pats.length) {
    console.error('в треке нет ни одной дорожки ($:)');
    process.exit(1);
  }
  const { sections, total: tlTotal } = parseTimeline(original);
  if (opts.bake && !sections.length) {
    console.error('bake needs a TIMELINE (loop tracks are not baked by default)');
    process.exit(1);
  }
  const total = tlTotal || opts.bars || 64;
  const rows = buildRows(pats, sections, total);
  const phases = detectPhases(rows, { smoothWindow: opts.smooth });
  const from = Math.max(0, opts.from);
  const to = Math.min(total - 1, Number.isFinite(opts.to) ? opts.to : total - 1);

  if (opts.bake) {
    const block = formatConductBlock(rows, arcSourceHash(baseline));
    if (opts.write) {
      const next = upsertArcCode(fileSource, block);
      fs.writeFileSync(opts.file, next);
      console.log(`BAKED ${opts.file}  (${total} bars, ${pats.length} lanes)`);
    } else {
      console.log('// paste before the first $: lane, or rerun with --write');
      console.log(ARC_HELPERS);
      console.log('');
      console.log(block);
    }
    return;
  }

  if (opts.json) {
    console.log(
      JSON.stringify(
        {
          file: opts.file,
          lanes: pats.length,
          bars: total,
          sections,
          weights: { activation: W_ACT, instability: W_INST },
          rows,
          phases,
        },
        null,
        2,
      ),
    );
    return;
  }

  const bpm = /setcpm\(\s*([0-9.]+)\s*\/\s*4\s*\)/.exec(original)?.[1];

  if (opts.svg) {
    const base = path.basename(opts.file, path.extname(opts.file));
    const out = opts.svgPath || path.join(os.tmpdir(), `arc-${base}.svg`);
    const svg = buildArcSvg({
      rows,
      sections,
      phases,
      title: path.basename(opts.file),
      subtitle: `lanes ${pats.length} · bars ${total}${bpm ? ` · ~${bpm} BPM` : ''} · smooth ${opts.smooth}${opts.rawVols ? ' · raw volumes' : ''}`,
      smoothWindow: opts.smooth,
    });
    if (out === '-') {
      process.stdout.write(svg + '\n');
    } else {
      fs.writeFileSync(out, svg);
      console.log(`SVG ${out}`);
    }
    return;
  }

  console.log(`FILE ${opts.file}`);
  console.log(`lanes ${pats.length}  bars ${total}${bpm ? `  ~${bpm} BPM` : ''}${opts.rawVols ? '  (raw volumes)' : ''}`);
  if (!sections.length) console.log('no TIMELINE: section column is blank; pass --bars N');
  console.log('');

  console.log('bar  section        ev   E   low   br  harm  nov    A     I  A~ I~');
  for (const r of rows) {
    if (r.bar < from || r.bar > to) continue;
    if ((r.bar - from) % opts.every !== 0 && r.bar !== to) continue;
    const f = r.features;
    console.log(
      String(r.bar).padStart(3) +
        '  ' +
        r.section.padEnd(12) +
        String(Math.round(f.density * 100)).padStart(4) +
        ' ' +
        fmt(f.energy).padStart(4) +
        ' ' +
        fmt(f.low).padStart(4) +
        ' ' +
        fmt(f.brightness).padStart(4) +
        ' ' +
        fmt(f.harmony).padStart(4) +
        ' ' +
        fmt(f.novelty).padStart(4) +
        '  ' +
        fmt(r.A).padStart(4) +
        '  ' +
        fmt(r.I).padStart(4) +
        '  ' +
        spark(r.A) +
        '  ' +
        spark(r.I),
    );
  }

  if (opts.beats) {
    console.log('\nper-beat (4 quarter-note buckets; density / energy / brightness)');
    console.log('bar  density   energy    bright');
    for (const r of rows) {
      if (r.bar < from || r.bar > to) continue;
      const b = beatRow(pats, r.bar);
      console.log(
        String(r.bar).padStart(3) + '  ' + b.density + '     ' + b.energy + '    ' + b.bright,
      );
    }
  }

  if (sections.length) {
    console.log('\nSECTIONS');
    for (const s of sectionAverages(rows)) {
      const t = 0.6 * s.A + 0.4 * s.I;
      console.log(
        `  ${s.name.padEnd(12)} ${String(s.start).padStart(3)}–${String(s.end).padStart(3)}  ` +
          `A ${fmt(s.A)}  I ${fmt(s.I)}  T ${fmt(t)}`,
      );
    }
  }

  if (phases.length) {
    console.log('\nPHASES (heuristic)');
    for (const p of phases) {
      const extra =
        p.kind === 'DROP'
          ? `ΔA +${fmt(p.dA)}  novelty ${fmt(p.novelty)}`
          : p.kind === 'BUILD'
            ? `ΔI +${fmt(p.dI)}  I ${fmt(p.I)}`
            : `A ${fmt(p.A)}`;
      console.log(`  bar ${String(p.bar).padStart(3)}  ${p.kind.padEnd(5)}  ${extra}`);
    }
  } else {
    console.log('\nPHASES: none (lower --smooth or extend the range)');
  }
}

export { load, loadSource, readBar, buildRows, beatRow, main };

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  main().catch((e) => {
    console.error(e?.stack || e);
    process.exit(2);
  });
}
