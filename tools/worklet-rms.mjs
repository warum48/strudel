// Offline loudness check for Kabel `.worklet()` tracks.
//
// Rebuilds the exact pipeline superdough uses per event — text-substitute
// `pat[i]`, `sFreq`, `sGate` — then compiles the graph with @kabelsalat/core
// and renders it through @kabelsalat/lib's AudioGraph (the same code that runs
// inside the browser worklet). Reports RMS/peak per model branch at a fixed
// note so unbalanced branches stand out.
//
//   npm run rms -- tracks/synthesis/plaits/strudel/plaits-engine.js
//   npm run rms -- tracks/synthesis/plaits/strudel/plaits-engine.js --models 0,10,12 --seconds 1
//
// The track must expose the Kabel source as `const <NAME>_SRC = [...].join('\n')`.
import fs from 'node:fs';
import { evaluate, n } from '@kabelsalat/core';
import * as lib from '@kabelsalat/lib';
import { AudioGraph } from '@kabelsalat/lib/src/audiograph.js';

// AudioWorkletGlobalScope provides this; Node needs the shim for qf/BiquadFilter.
globalThis.sampleRate = 48000;

const file = process.argv[2];
if (!file) {
  console.error('usage: node tools/worklet-rms.mjs <track.js> [--models a,b,c] [--seconds s] [--var NAME_SRC]');
  process.exit(1);
}
const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : fallback;
};

const MAX_MODEL = 23;
const seconds = Number(arg('--seconds', 0.8));
const warmup = 0.1;
const srcVar = arg('--var', null);
const modelsArg = arg('--models', null);
const models = (modelsArg ? modelsArg.split(',') : Array.from({ length: MAX_MODEL + 1 }, (_, i) => i))
  .map(Number)
  .filter((m) => Number.isInteger(m) && m >= 0 && m <= MAX_MODEL);

const raw = fs.readFileSync(file, 'utf8');
const name = srcVar ?? (raw.match(/const\s+(\w+_SRC)\s*=\s*\[/) ?? [])[1];
if (!name) {
  console.error(`no \`const <NAME>_SRC = [...]\` found in ${file}`);
  process.exit(1);
}
const expr = raw.match(new RegExp(`const\\s+${name}\\s*=\\s*(\\[[\\s\\S]*?\\]\\.join\\('\\\\n'\\))`));
if (!expr) {
  console.error(`could not parse ${name} as [...].join('\\n')`);
  process.exit(1);
}
const source = Function(`return ${expr[1]}`)();
if (typeof source !== 'string') {
  console.error(`${name} did not evaluate to a string`);
  process.exit(1);
}

const DEFAULTS = [0.5, 0.5, 0.5, 0, 0.3, 0.2];

function render(model) {
  const pat = [DEFAULTS[0], DEFAULTS[1], DEFAULTS[2], model, DEFAULTS[4], DEFAULTS[5]];
  const src = source
    .replace(/\bpat\[(\d+)\]/g, (_, i) => pat[i])
    .replaceAll('sFreq', 'FREQ')
    .replaceAll('sGate', 'GATE');
  const exit = evaluate(src, { ...lib, FREQ: 110, GATE: n(1) });
  const unit = exit.compile({ log: false });
  const graph = new AudioGraph(48000, () => {});
  const log = console.log;
  console.log = () => {};
  try {
    graph.parseMsg({ type: 'SPAWN_UNIT', unit, duration: seconds + 0.5 });
    const frames = Math.round(48000 * seconds);
    const from = Math.round(48000 * warmup);
    let sum = 0;
    let count = 0;
    let peak = 0;
    for (let i = 0; i < frames; i++) {
      const [l, r] = graph.genSample(0);
      if (i >= from) {
        sum += l * l + r * r;
        count += 2;
      }
      peak = Math.max(peak, Math.abs(l), Math.abs(r));
    }
    return { rms: Math.sqrt(sum / Math.max(count, 1)), peak };
  } finally {
    console.log = log;
  }
}

const rows = [];
for (const model of models) {
  const { rms, peak } = render(model);
  rows.push({ model, rms, peak });
}

const top = Math.max(...rows.map((r) => r.rms), 1e-9);
console.log(`\n${file} — ${name}, ${seconds.toFixed(2)}s @ 110 Hz\n`);
for (const r of rows) {
  const db = 20 * Math.log10(Math.max(r.rms, 1e-9));
  const bar = '█'.repeat(Math.max(1, Math.round((r.rms / top) * 24)));
  console.log(
    `  ${String(r.model).padStart(2)}  rms ${r.rms.toFixed(4)}  ${db.toFixed(1).padStart(6)} dB  ` +
      `peak ${r.peak.toFixed(3)}  ${bar}`,
  );
}
const quiet = rows.filter((r) => r.rms > 0 && r.rms < 0.01);
const silent = rows.filter((r) => r.rms === 0);
if (silent.length) console.log(`\n⚠ silent: ${silent.map((r) => r.model).join(', ')}`);
if (quiet.length) console.log(`⚠ quiet (<0.01 rms): ${quiet.map((r) => r.model).join(', ')}`);
