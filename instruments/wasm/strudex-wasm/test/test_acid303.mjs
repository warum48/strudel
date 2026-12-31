// DSP checks for acid303.wasm: bounded, no NaN, sane level, slide glides, note_off releases.
import fs from 'node:fs';
import { MANIFEST } from '../js/manifest.mjs';
const bytes = fs.readFileSync(new URL('../dist/acid303.wasm', import.meta.url));
const mod = new WebAssembly.Module(bytes);
const SR = 48000;
let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failed++; };
function make(over = {}) {
  const ex = new WebAssembly.Instance(mod, {}).exports;
  if (ex._initialize) ex._initialize();
  ex.init(SR);
  for (const p of MANIFEST.acid303.params) ex.set_param(p.id, over[p.name] ?? p.default);
  return ex;
}
function run(ex, sec) {
  const out = [];
  for (let left = Math.round(sec * SR); left > 0; left -= 128) {
    ex.process(128);
    out.push(...new Float32Array(ex.memory.buffer, ex.out_ptr(0), 128));
  }
  return out;
}
const peak = (a) => a.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
const rms = (a) => Math.sqrt(a.reduce((m, x) => m + x * x, 0) / a.length);
const db = (x) => (20 * Math.log10(x + 1e-12)).toFixed(1);
for (const [name, over] of [['default', {}], ['extreme', { res: 1, drive: 1, env: 1, accent: 1, sub: 1, beef: 1, width: 1, level: 1.5, cut: 12000 }], ['closed', { cut: 50, env: 0, res: 1 }], ['clean', { drive: 0, res: 0.2 }]]) {
  for (const note of [24, 36, 60]) {
    const ex = make(over);
    ex.note_on(note, 1);
    const a = run(ex, 0.6);
    check(a.every(Number.isFinite) && peak(a) <= 1 && peak(a) > 0.01, `${name} n${note} peak ${db(peak(a))} rms ${db(rms(a))}`);
    ex.note_off();
    run(ex, 1);
    check(peak(run(ex, 0.1)) < 0.01, `${name} n${note} releases`);
  }
}
// slide: pitch is still between the two notes shortly after a slid note_on
const ex = make({ slide: 0.2, sub: 0, beef: 0, res: 0, drive: 0, width: 0, env: 0, cut: 3000 });
ex.note_on(36, 0.5);
run(ex, 0.3);
ex.note_on(48, -0.5);
const zc = (a) => a.reduce((c, x, i) => c + (i && a[i - 1] < 0 && x >= 0 ? 1 : 0), 0) / (a.length / SR);
run(ex, 0.01);
const early = zc(run(ex, 0.06));
run(ex, 0.6);
const late = zc(run(ex, 0.3));
check(early < late * 0.92 && late > 115 && late < 145, `slide glides: ${early.toFixed(0)} Hz -> ${late.toFixed(0)} Hz`);
const t0 = process.hrtime.bigint();
const bx = make(); bx.note_on(36, 1); run(bx, 2.9);
console.log(`cpu: ${(Number(process.hrtime.bigint() - t0) / 1e9 / 2.9 * 100).toFixed(2)}% of realtime`);
process.exit(failed ? 1 : 0);
