// Offline macro-response check for the Plaits-style Kabel engine.
//
// For every model branch it renders the worklet at H/T/M = 0.5 (baseline) and
// at 1.0 for one macro at a time, then compares the samples. A branch whose
// samples barely change has a dead knob — the exact bug a listening pass tends
// to miss on a quick click-through.
//
//   npm run macros -- tracks/synthesis/plaits/strudel/plaits-engine.js
//   npm run macros -- tracks/synthesis/plaits/strudel/plaits-engine.js --models 4,15
//
// Assumes the Plaits contract: pat = [harmonics, timbre, morph, model, decay,
// fold]. Uses the same Kabel pipeline and AudioGraph as the browser worklet.
import fs from 'node:fs';
import { evaluate, n } from '@kabelsalat/core';
import * as lib from '@kabelsalat/lib';
import { AudioGraph } from '@kabelsalat/lib/src/audiograph.js';

// AudioWorkletGlobalScope provides this; qf/BiquadFilter reads it in Node.
globalThis.sampleRate = 48000;

const file = process.argv[2];
if (!file) {
  console.error('usage: node tools/worklet-macros.mjs <track.js> [--models a,b] [--seconds s]');
  process.exit(1);
}
const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const seconds = Number(arg('--seconds', 0.2));
const modelsArg = arg('--models', null);
const models = (modelsArg ? modelsArg.split(',') : Array.from({ length: 24 }, (_, i) => i))
  .map(Number)
  .filter((m) => Number.isInteger(m) && m >= 0 && m <= 23);

const raw = fs.readFileSync(file, 'utf8');
const start = raw.indexOf('const PLAITS_SRC');
if (start < 0) {
  console.error(`no \`const PLAITS_SRC = [...]\` found in ${file}`);
  process.exit(1);
}
const endMarker = "].join('\\n')";
const block = raw.slice(start, raw.indexOf(endMarker, start) + endMarker.length);
const source = Function('return ' + block.slice(block.indexOf('['), block.indexOf('].join') + 1))().join('\n');

function render(pat) {
  const src = source
    .replace(/\bpat\[(\d+)\]/g, (_, i) => pat[i])
    .replaceAll('sFreq', 'FREQ')
    .replaceAll('sGate', 'GATE');
  const unit = evaluate(src, { ...lib, FREQ: 110, GATE: n(1) }).compile({ log: false });
  const graph = new AudioGraph(48000, () => {});
  const log = console.log;
  console.log = () => {};
  try {
    graph.parseMsg({ type: 'SPAWN_UNIT', unit, duration: seconds + 0.1 });
    const out = new Float32Array(Math.round(48000 * seconds));
    for (let i = 0; i < out.length; i++) out[i] = graph.genSample(0)[0];
    return out;
  } finally {
    console.log = log;
  }
}

function relativeDiff(a, b) {
  let peak = 0;
  let base = 0;
  for (let i = 0; i < a.length; i++) {
    peak = Math.max(peak, Math.abs(a[i] - b[i]));
    base = Math.max(base, Math.abs(a[i]));
  }
  return peak / (base || 1);
}

console.log(`\n${file} — macro response, ${seconds.toFixed(2)}s @ 110 Hz\n`);
let dead = 0;
for (const model of models) {
  const base = render([0.5, 0.5, 0.5, model, 0.3, 0.2]);
  const H = relativeDiff(base, render([1, 0.5, 0.5, model, 0.3, 0.2]));
  const T = relativeDiff(base, render([0.5, 1, 0.5, model, 0.3, 0.2]));
  const M = relativeDiff(base, render([0.5, 0.5, 1, model, 0.3, 0.2]));
  const bad = [H, T, M].some((d) => d < 0.05);
  if (bad) dead++;
  const f = (x) => x.toFixed(2).padStart(5);
  console.log(
    `  ${String(model).padStart(2)}  H ${f(H)}  T ${f(T)}  M ${f(M)}  ` +
      (bad ? '⚠ dead knob' : 'ok'),
  );
}
if (dead) {
  console.log(`\n⚠ ${dead} branch(es) with a macro below 0.05 relative change.`);
} else {
  console.log('\nall branches answer H/T/M');
}
