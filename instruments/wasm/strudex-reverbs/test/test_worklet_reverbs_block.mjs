// Paste into test/test_worklet.mjs before the "// dispose" block (needs make(), check(), rms() from that file).
// It runs superverb and shimmer through the worklet glue: dry pass-through at mix 0, audible wet signal,
// model switch changes the sound, freeze AudioParam sustains the tail.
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
