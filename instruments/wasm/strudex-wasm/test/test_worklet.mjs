// Exercises the AudioWorklet glue in Node with a mocked AudioWorkletGlobalScope.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist');
let ok = true;
const check = (name, cond, info = '') => { console.log((cond ? 'PASS ' : 'FAIL ') + name, info); ok = ok && !!cond; };

const registry = {};
const ctx = {
  sampleRate: 48000, currentFrame: 0, currentTime: 0,
  AudioWorkletProcessor: class { constructor() { this.port = { onmessage: null, posted: [], postMessage(m) { this.posted.push(m); } }; } },
  registerProcessor: (n, c) => { registry[n] = c; },
  WebAssembly, console, Float32Array, Math,
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(dist, 'strudex-dsp-worklet.js'), 'utf8'), ctx);
const manifest = JSON.parse(fs.readFileSync(path.join(dist, 'manifest.json'), 'utf8'));
check('processors registered', ['strudex-akkord', 'strudex-braids', 'strudex-buchla259', 'strudex-clouds', 'strudex-dubecho', 'strudex-morph'].every((n) => registry[n]), Object.keys(registry).join(','));

const mods = {};
for (const n of Object.keys(manifest)) mods[n] = await WebAssembly.compile(fs.readFileSync(path.join(dist, n + '.wasm')));

// manifest <-> wasm consistency
for (const [n, def] of Object.entries(manifest)) {
  const inst = new WebAssembly.Instance(mods[n], { env: { abort() {} } });
  if (inst.exports._initialize) inst.exports._initialize();
  const ids = def.params.filter((p) => p.rate === 'k').map((p) => p.id);
  const pc = typeof inst.exports.param_count === 'function' ? inst.exports.param_count() : ids.length;
  const uniq = new Set(ids).size === ids.length && ids.every((i) => i >= 0 && i < pc);
  const names = def.params.map((p) => p.name);
  const defsOk = def.params.every((p) => p.default >= p.min && p.default <= p.max);
  check(`${n}: manifest ids unique and < param_count (${pc}), covers all ${pc}`, uniq && new Set(ids).size === pc, `${ids.length} k-rate params`);
  check(`${n}: unique names, defaults inside ranges`, new Set(names).size === names.length && defsOk);
  const D = registry['strudex-' + n].parameterDescriptors;
  check(`${n}: parameterDescriptors well-formed`, D.length === def.params.length && D.every((d) => d.minValue <= d.defaultValue && d.defaultValue <= d.maxValue));
}

function make(name) {
  const P = new registry['strudex-' + name]({ processorOptions: { module: mods[name] } });
  const defs = manifest[name].params;
  const state = {};
  for (const p of defs) state[p.name] = p.default;
  let frame = 0;
  return {
    P, state,
    run(blocks, { input = null, cv = {} } = {}) {
      const out = [new Float32Array(blocks * 128), new Float32Array(blocks * 128)];
      for (let b = 0; b < blocks; b++) {
        const outputs = [[new Float32Array(128), new Float32Array(128)]];
        const parameters = {};
        for (const p of defs) {
          if (p.rate === 'a') parameters[p.name] = cv[p.name] ? cv[p.name].slice(b * 128, b * 128 + 128) : new Float32Array([0]);
          else parameters[p.name] = new Float32Array([state[p.name]]);
        }
        let inputs = [[]];
        if (input) inputs = [input.map((ch) => ch.slice(b * 128, b * 128 + 128))];
        ctx.currentFrame = frame;
        const alive = P.process(inputs, outputs, parameters);
        if (!alive) return null;
        out[0].set(outputs[0][0], b * 128); out[1].set(outputs[0][1], b * 128);
        frame += 128;
      }
      return out;
    },
    msg(m) { P.port.onmessage({ data: m }); },
    get frame() { return frame; },
  };
}
const rms = (a, s = 0, e = a.length) => { let t = 0; for (let i = s; i < e; i++) t += a[i] * a[i]; return Math.sqrt(t / (e - s)); };

// braids: sample-accurate noteOn inside a block
{
  const b = make('braids');
  b.state.model = 1; b.state.sustain = 0.9; b.state.attack = 0.0005;
  b.msg({ type: 'noteOn', note: 60, vel: 1, time: 64 / 48000 });   // frame 64 of block 0
  const o = b.run(8);
  const first = o[0].findIndex((x) => Math.abs(x) > 1e-4);
  check('braids: noteOn lands on the exact frame (64)', first >= 64 && first <= 70, `first audible sample ${first}`);
  check('braids: output is stereo-identical and audible', rms(o[0], 512, 1024) > 0.05 && o[0][700] === o[1][700], `rms ${rms(o[0], 512, 1024).toFixed(3)}`);
  b.msg({ type: 'noteOff', time: b.frame / 48000 });
  b.state.release = 0.02;
  const o2 = b.run(40);
  check('braids: noteOff releases to silence', rms(o2[0], 4000, 5120) < 1e-4 && rms(o2[0], 0, 100) > 0.01);
  // CV input (a-rate) changes timbre like the knob does
  const mk = (cvTimbre) => { const x = make('braids'); x.state.model = 1; x.state.timbre = 0; x.msg({ type: 'noteOn', note: 57, vel: 1 }); const cv = cvTimbre == null ? {} : { cv_timbre: new Float32Array(128 * 40).fill(cvTimbre) }; return x.run(40, { cv }); };
  const a = mk(null), c = mk(0.9);
  let diff = 0; for (let i = 2000; i < 4000; i++) diff += Math.abs(a[0][i] - c[0][i]);
  check('braids: a-rate cv_timbre input modulates the oscillator', diff > 10, `sum abs diff ${diff.toFixed(1)}`);
  // param changes take effect
  const q = make('braids'); q.state.model = 8; q.msg({ type: 'noteOn', note: 57, vel: 1 }); const f1 = q.run(20);
  q.state.model = 0; const f2 = q.run(20);
  check('braids: switching the model changes the waveform', Math.abs(rms(f1[0], 1500, 2500) - rms(f2[0], 1500, 2500)) > 0.005 || f1[0][2000] !== f2[0][2000]);
}

// clouds: stereo + mono input, trigger, freeze
{
  const sine = (f, n) => Float32Array.from({ length: n }, (_, i) => 0.5 * Math.sin(2 * Math.PI * f * i / 48000));
  const c = make('clouds');
  c.state.blend = 1; c.state.density = 0.9; c.state.reverb = 0; c.state.position = 0.2;
  const n = 48000 * 1;
  const st = sine(440, n);
  const o = c.run(n / 128, { input: [st, st] });
  check('clouds: stereo input is granulated (audible wet)', rms(o[0], 24000, 40000) > 0.05 && rms(o[1], 24000, 40000) > 0.05, `rms ${rms(o[0], 24000, 40000).toFixed(3)}`);
  const m = make('clouds'); m.state.blend = 1; m.state.density = 0.9; m.state.reverb = 0; m.state.position = 0.2;
  const om = m.run(n / 128, { input: [st] });
  check('clouds: mono input feeds both channels', rms(om[1], 24000, 40000) > 0.05, `R rms ${rms(om[1], 24000, 40000).toFixed(3)}`);
  const d = make('clouds'); d.state.blend = 1; d.state.density = 0.5; d.state.reverb = 0;
  d.run(200, { input: [st, st] }); const before = d.P.ex.active_grains();
  d.msg({ type: 'trigger' }); d.run(1, { input: [st, st] }); const after = d.P.ex.active_grains();
  check('clouds: trigger message spawns a grain while density is at noon', before === 0 && after >= 1, `${before} -> ${after}`);
  const z = make('clouds'); z.state.blend = 1; z.state.density = 0.9; z.state.reverb = 0; z.state.size = 0.3;
  z.run(400, { input: [st, st] }); z.state.freeze = 1;
  const hi = sine(1500, n); const of = z.run(n / 128, { input: [hi, hi] });
  // zero crossing rate as a quick frequency estimate
  let zc = 0; for (let i = 24001; i < 40000; i++) if ((of[0][i - 1] < 0) !== (of[0][i] < 0)) zc++;
  const fz = zc / 2 / (16000 / 48000);
  check('clouds: freeze via AudioParam keeps the old 440 Hz material', fz > 300 && fz < 700 && rms(of[0], 24000, 40000) > 0.03, `~${fz.toFixed(0)} Hz`);
}

// buchla: gate + lpg
{
  const b = make('buchla259');
  b.state.lpg_mode = 3; b.state.timbre = 0.6; b.state.lpg_decay = 0.3;
  const silent = b.run(10);
  b.msg({ type: 'noteOn', note: 57, vel: 1, time: b.frame / 48000 });
  const on = b.run(60);
  b.msg({ type: 'noteOff', time: b.frame / 48000 });
  const off = b.run(250);
  check('buchla: silent before gate, sounds on noteOn, rings out after noteOff', rms(silent[0]) < 1e-5 && rms(on[0], 4000, 7000) > 0.1 && rms(off[0], 28000, 32000) < 0.02, `gate ${rms(on[0], 4000, 7000).toFixed(2)} tail ${rms(off[0], 28000, 32000).toFixed(4)}`);
  const e = make('buchla259'); e.state.lpg_mode = 0; e.state.mod_ext = 1; e.state.fm_index = 2; e.state.mod_ratio = 1;
  const modsrc = Float32Array.from({ length: 48000 }, (_, i) => Math.sin(2 * Math.PI * 100 * i / 48000));
  const oe = e.run(48000 / 128, { input: [modsrc, modsrc] });
  check('buchla: audio input reaches the external modulation path', rms(oe[0], 20000, 30000) > 0.1);
}

// morph: gate + continuous morph of a note that is already sounding
{
  const b = make('morph');
  b.state.attack = 0.0005; b.state.decay = 0.2; b.state.sustain = 0.8; b.state.cutoff = 12000;
  const silent = b.run(10);
  b.msg({ type: 'noteOn', note: 57, vel: 1, time: b.frame / 48000 });
  const on = b.run(60);
  check('morph: silent before gate, sounds on noteOn', rms(silent[0]) < 1e-5 && rms(on[0], 4000, 7000) > 0.05, `gate rms ${rms(on[0], 4000, 7000).toFixed(3)}`);
  const before = b.run(30);
  b.state.x = 0.95; b.state.y = 0.1;
  const after = b.run(30);
  let diff = 0; for (let i = 1000; i < 3500; i++) diff += Math.abs(before[0][i] - after[0][i]);
  check('morph: x/y moves a note that is already sounding', diff > 5, `sum abs diff ${diff.toFixed(1)}`);
  b.state.bank = 2;
  const banked = b.run(30);
  let bdiff = 0; for (let i = 1000; i < 3500; i++) bdiff += Math.abs(after[0][i] - banked[0][i]);
  check('morph: bank switch moves a sounding note', bdiff > 5, `sum abs diff ${bdiff.toFixed(1)}`);
  b.msg({ type: 'noteOff', time: b.frame / 48000 });
  b.state.release = 0.02;
  const off = b.run(60);
  check('morph: noteOff releases to silence', rms(off[0], 5000, 7000) < 1e-4 && rms(off[0], 0, 100) > 0.01);
}
// glitch: AssemblyScript effect (setParam / static buffers)
{
  const g = make('glitch');
  g.state.kick = 1; g.state.mix = 1; g.state.amount = 0; g.state.out_gain = 1;
  const o = g.run(140);
  check('glitch: setParam path + synthetic kick renders', o && o[0].every(Number.isFinite) && rms(o[0], 3000, 12000) > 0.01, `rms ${rms(o[0], 3000, 12000).toFixed(3)}`);
  const h = make('glitch'); h.state.mix = 0; h.state.out_gain = 1;
  const x = Float32Array.from({ length: 128 * 10 }, (_, i) => 0.3 * Math.sin(2 * Math.PI * 220 * i / 48000));
  const oh = h.run(10, { input: [x, x] });
  check('glitch: stereo input passes, finite', oh && oh[0].every(Number.isFinite) && rms(oh[0], 200, 1000) > 0.02);
}
// reverb effects through the worklet glue
{
  const rng = (() => { let s = 12345; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1; })();
  const noiseL = Float32Array.from({ length: 48000 }, () => 0.1 * rng()), noiseR = Float32Array.from({ length: 48000 }, () => 0.1 * rng());
  for (const name of ['superverb', 'shimmer']) {
    const r = make(name);
    r.state.mix = 0;
    const dry = r.run(48000 / 128, { input: [noiseL, noiseR] });
    let maxd = 0; for (let i = 0; i < 48000 - 128; i++) maxd = Math.max(maxd, Math.abs(dry[0][i] - noiseL[i]));
    check(`${name}: mix 0 through the worklet is the dry signal`, maxd < 1e-4, `max diff ${maxd.toExponential(1)}`);
    const w = make(name); w.state.mix = 1;
    const wet = w.run(48000 / 128, { input: [noiseL, noiseR] });
    check(`${name}: wet signal is audible and finite`, rms(wet[0], 24000, 40000) > 0.02 && wet[0].every(Number.isFinite), `rms ${rms(wet[0], 24000, 40000).toFixed(3)}`);
    const a = make(name); a.state.mix = 1; a.state.mode = 0; const oa = a.run(48000 / 128, { input: [noiseL, noiseR] });
    const b = make(name); b.state.mix = 1; b.state.mode = 3; const ob = b.run(48000 / 128, { input: [noiseL, noiseR] });
    let diff = 0; for (let i = 24000; i < 40000; i++) diff += Math.abs(oa[0][i] - ob[0][i]);
    check(`${name}: model switch changes the sound`, diff > 20, `sum abs diff ${diff.toFixed(0)}`);
    const f = make(name); f.state.mix = 1; f.state.decay = 2;
    f.run(48000 / 128, { input: [noiseL, noiseR] }); f.state.freeze = 1;
    const of = f.run(3 * 48000 / 128);
    const e1 = rms(of[0], 48000, 96000), e2 = rms(of[0], 96000, 144000);
    check(`${name}: freeze AudioParam sustains the tail`, e1 > 0.005 && e2 > 0.6 * e1, `${e1.toFixed(4)} -> ${e2.toFixed(4)}`);
  }
}
// afterneath: smear reverb through the worklet glue
{
  let s = 54321; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  const nL = Float32Array.from({ length: 48000 }, () => 0.1 * rnd()), nR = Float32Array.from({ length: 48000 }, () => 0.1 * rnd());
  const r = make('afterneath'); r.state.mix = 0;
  const dry = r.run(48000 / 128, { input: [nL, nR] });
  let maxd = 0; for (let i = 0; i < 48000; i++) maxd = Math.max(maxd, Math.abs(dry[0][i] - nL[i]));
  check('afterneath: mix 0 through the worklet is the dry signal', maxd < 1e-4, `max diff ${maxd.toExponential(1)}`);
  const w = make('afterneath'); w.state.mix = 1;
  const wet = w.run(48000 / 128, { input: [nL, nR] });
  check('afterneath: wet signal is audible and finite', rms(wet[0], 24000, 40000) > 0.15 * rms(nL) && wet[0].every(Number.isFinite), `rms ${rms(wet[0], 24000, 40000).toFixed(3)}`);
  const a = make('afterneath'); a.state.mix = 1; a.state.mode = 0; const oa = a.run(48000 / 128, { input: [nL, nR] });
  const b = make('afterneath'); b.state.mix = 1; b.state.mode = 3; const ob = b.run(48000 / 128, { input: [nL, nR] });
  let diff = 0; for (let i = 24000; i < 40000; i++) diff += Math.abs(oa[0][i] - ob[0][i]);
  check('afterneath: mode switch changes the sound', diff > 20, `sum abs diff ${diff.toFixed(0)}`);
  const h = make('afterneath'); h.state.mix = 1; h.state.length = 1; h.state.drag = 1; h.state.reflect = 1; h.state.dampen = 0;
  const hot = h.run(48000 / 128, { input: [nL, nR] });
  check('afterneath: extreme settings stay bounded', hot[0].every(Number.isFinite) && Math.max(...hot[0].map(Math.abs)) <= 1.0001);
}
// shred: noise-first micro-glitch through the worklet glue
{
  let s = 98765; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  const nL = Float32Array.from({ length: 48000 }, () => 0.1 * rnd()), nR = Float32Array.from({ length: 48000 }, () => 0.1 * rnd());
  const r = make('shred'); r.state.mix = 0; r.state.out_gain = 1;
  const dry = r.run(48000 / 128, { input: [nL, nR] });
  let maxd = 0; for (let i = 0; i < 48000 - 128; i++) maxd = Math.max(maxd, Math.abs(dry[0][i] - nL[i]));
  check('shred: mix 0 through the worklet is the dry signal', maxd < 1e-4, `max diff ${maxd.toExponential(1)}`);
  const w = make('shred'); w.state.mix = 1;
  const wet = w.run(48000 / 128, { input: [nL, nR] });
  check('shred: wet signal is audible and finite', rms(wet[0], 24000, 40000) > 0.005 && wet[0].every(Number.isFinite), `rms ${rms(wet[0], 24000, 40000).toFixed(4)}`);
  const a = make('shred'); a.state.mix = 1; a.state.mode = 0; const oa = a.run(48000 / 128);
  const b = make('shred'); b.state.mix = 1; b.state.mode = 2; const ob = b.run(48000 / 128);
  let diff = 0; for (let i = 24000; i < 40000; i++) diff += Math.abs(oa[0][i] - ob[0][i]);
  check('shred: mode switch changes the sound', diff > 10, `sum abs diff ${diff.toFixed(0)}`);
  const h = make('shred'); h.state.mix = 1; h.state.density = 1; h.state.chaos = 1;
  h.state.crush = 1; h.state.feedback = 1; h.state.drive = 1; h.state.out_gain = 1.5;
  const hot = h.run(48000 / 128, { input: [nL, nR] });
  let peak = 0;
  for (let i = 0; i < hot[0].length; i++) peak = Math.max(peak, Math.abs(hot[0][i]));
  check('shred: extreme settings stay bounded', hot[0].every(Number.isFinite) && peak <= 1.0001, `peak ${peak.toFixed(4)}`);
}
// scar: digital fault engine through the worklet glue
{
  let s = 13579; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  const nL = Float32Array.from({ length: 48000 }, () => 0.1 * rnd()), nR = Float32Array.from({ length: 48000 }, () => 0.1 * rnd());
  const r = make('scar'); r.state.mix = 0; r.state.out_gain = 1;
  const dry = r.run(48000 / 128, { input: [nL, nR] });
  let maxd = 0; for (let i = 0; i < 48000 - 128; i++) maxd = Math.max(maxd, Math.abs(dry[0][i] - nL[i]));
  check('scar: mix 0 through the worklet is the dry signal', maxd < 1e-4, `max diff ${maxd.toExponential(1)}`);
  const w = make('scar'); w.state.mix = 1;
  const wet = w.run(48000 / 128, { input: [nL, nR] });
  check('scar: wet signal is audible and finite', rms(wet[0], 24000, 40000) > 0.005 && wet[0].every(Number.isFinite), `rms ${rms(wet[0], 24000, 40000).toFixed(4)}`);
  const a = make('scar'); a.state.mix = 1; a.state.palette = 0; const oa = a.run(48000 / 128);
  const b = make('scar'); b.state.mix = 1; b.state.palette = 1; const ob = b.run(48000 / 128);
  let diff = 0; for (let i = 24000; i < 40000; i++) diff += Math.abs(oa[0][i] - ob[0][i]);
  check('scar: palette switch changes the sound', diff > 10, `sum abs diff ${diff.toFixed(0)}`);
  const w0 = make('scar'); w0.state.mix = 1; w0.state.wave = 0; w0.state.length = 0.9; w0.state.rate = 0.4;
  const w1 = make('scar'); w1.state.mix = 1; w1.state.wave = 1; w1.state.length = 0.9; w1.state.rate = 0.4;
  const o0 = w0.run(48000 / 128), o1 = w1.run(48000 / 128);
  let wdiff = 0; for (let i = 0; i < 48000; i++) wdiff += Math.abs(o0[0][i] - o1[0][i]);
  check('scar: wave knob switches to sustained chunks', wdiff > 10, `sum abs diff ${wdiff.toFixed(0)}`);
  const s0 = make('scar'); s0.state.mix = 1; s0.state.lfo_shape = 0; s0.state.lfo_depth = 1;
  const s1 = make('scar'); s1.state.mix = 1; s1.state.lfo_shape = 1; s1.state.lfo_depth = 1;
  const os0 = s0.run(48000 / 128), os1 = s1.run(48000 / 128);
  let sdiff = 0; for (let i = 0; i < 48000; i++) sdiff += Math.abs(os0[0][i] - os1[0][i]);
  check('scar: stepped LFO differs from sine through the worklet', sdiff > 10, `sum abs diff ${sdiff.toFixed(0)}`);
  const h = make('scar'); h.state.mix = 1; h.state.rate = 1; h.state.length = 1; h.state.wave = 1;
  h.state.tear = 1; h.state.decim = 1; h.state.drop = 1; h.state.feedback = 1;
  h.state.drive = 1; h.state.density = 1; h.state.out_gain = 1.5;
  const hot = h.run(48000 / 128, { input: [nL, nR] });
  let peak = 0;
  for (let i = 0; i < hot[0].length; i++) peak = Math.max(peak, Math.abs(hot[0][i]));
  check('scar: extreme settings stay bounded', hot[0].every(Number.isFinite) && peak <= 1.0001, `peak ${peak.toFixed(4)}`);
}
// akkord: dub chord voice (one note in, whole chord out)
{
  const a = make('akkord');
  const silent = a.run(10);
  a.msg({ type: 'noteOn', note: 48, vel: 1, time: a.frame / 48000 });
  const on = a.run(60);
  check('akkord: silent before gate, chord sounds on noteOn', rms(silent[0]) < 1e-5 && rms(on[0], 4000, 7000) > 0.05, `gate rms ${rms(on[0], 4000, 7000).toFixed(3)}`);
  check('akkord: output is stereo (width detune) and finite', on[0].every(Number.isFinite) && on[0][5000] !== on[1][5000]);
  const c0 = make('akkord'); c0.state.chord = 0; c0.msg({ type: 'noteOn', note: 48, vel: 1 }); const o0 = c0.run(40);
  const c4 = make('akkord'); c4.state.chord = 4; c4.msg({ type: 'noteOn', note: 48, vel: 1 }); const o4 = c4.run(40);
  let cdiff = 0; for (let i = 1000; i < 4000; i++) cdiff += Math.abs(o0[0][i] - o4[0][i]);
  check('akkord: chord switch changes the harmony', cdiff > 10, `sum abs diff ${cdiff.toFixed(0)}`);
  a.msg({ type: 'noteOff', time: a.frame / 48000 });
  a.state.release = 0.02;
  const off = a.run(80);
  check('akkord: noteOff releases to silence', rms(off[0], 7000, 10000) < 1e-4 && rms(off[0], 0, 100) > 0.01);
}
// dubecho: tempo-synced echo through the worklet glue
{
  let s = 24680; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  const nL = Float32Array.from({ length: 48000 }, () => 0.1 * rnd()), nR = Float32Array.from({ length: 48000 }, () => 0.1 * rnd());
  const r = make('dubecho'); r.state.mix = 0;
  const dry = r.run(48000 / 128, { input: [nL, nR] });
  let maxd = 0; for (let i = 0; i < 48000; i++) maxd = Math.max(maxd, Math.abs(dry[0][i] - nL[i]));
  check('dubecho: mix 0 through the worklet is the dry signal', maxd < 1e-4, `max diff ${maxd.toExponential(1)}`);
  const w = make('dubecho'); w.state.mix = 0.8;
  const wet = w.run(48000 / 128, { input: [nL, nR] });
  let wdiff = 0; for (let i = 0; i < 48000; i++) wdiff += Math.abs(wet[0][i] - nL[i]);
  check('dubecho: echo tail is audible and finite', wdiff > 100 && wet[0].every(Number.isFinite), `sum abs diff ${wdiff.toFixed(0)}`);
  const t1 = make('dubecho'); t1.state.mix = 1; t1.state.time = 0; const o1 = t1.run(48000 / 128, { input: [nL, nR] });
  const t2 = make('dubecho'); t2.state.mix = 1; t2.state.time = 3; const o2 = t2.run(48000 / 128, { input: [nL, nR] });
  let tdiff = 0; for (let i = 4800; i < 48000; i++) tdiff += Math.abs(o1[0][i] - o2[0][i]);
  check('dubecho: time switch changes the echo length', tdiff > 20, `sum abs diff ${tdiff.toFixed(0)}`);
  const h = make('dubecho'); h.state.mix = 1.5; h.state.feedback = 1.15; h.state.drive = 1; h.state.wobble = 1;
  const hot = h.run(48000 / 128, { input: [nL, nR] });
  let peak = 0;
  for (let i = 0; i < hot[0].length; i++) peak = Math.max(peak, Math.abs(hot[0][i]));
  check('dubecho: extreme settings stay bounded', hot[0].every(Number.isFinite) && peak <= 1.0001, `peak ${peak.toFixed(4)}`);
}
// dispose
{ const b = make('braids'); b.msg({ type: 'dispose' }); check('dispose stops the processor', b.run(1) === null); }
console.log(ok ? 'ALL PASS' : 'SOME FAILED');
