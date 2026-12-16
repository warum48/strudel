// Render a bar range of a track to WAV through the local panel and report the
// spectral balance. This is the only check that answers "does it actually
// SOUND like anything" — verify/gains/cpu all work on the pattern, not on audio.
//
//   npm run render -- tracks/ambient/05-endless-field.js 0 12
//   npm run render -- tracks/ambient/05-endless-field.js 60 12 /tmp/dense.wav
//
// How it works: boots tools/serve.mjs on a free port, opens the panel in
// headless Chromium, pastes the track into the editor, evaluates it, then calls
// the panel's own offline renderer (web/wav-render.js, the chunked port of the
// strudel.cc exporter) and measures the resulting buffer.
//
// Note: the exporter only accepts begin = 0 — getExportCheckpoints() drops every
// checkpoint pair that ends before `begin`, and with per-cycle cps haps the list
// collapses to a single point, which makes OfflineAudioContext throw
// "number of frames provided (0)". To measure a late section, render from 0.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = process.argv[2];
const begin = Number(process.argv[3] ?? 0);
const cycles = Number(process.argv[4] ?? 12);
const outWav = process.argv[5] ?? path.join('/tmp', `render-${path.basename(file, '.js')}-${begin}.wav`);
const PORT = 9400 + Math.floor(Math.random() * 90);
const CDP = 9500 + Math.floor(Math.random() * 90);

if (!file) {
  console.log('usage: npm run render -- <track.js> [beginCycle] [cycles] [out.wav]');
  process.exit(1);
}

const CHROMES = [
  process.env.CHROME,
  '/Users/vadimrumyantsev/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
].filter(Boolean);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── 1. server ────────────────────────────────────────────────────
const server = spawn(process.execPath, [path.join(ROOT, 'tools/serve.mjs'), String(PORT), '127.0.0.1'], {
  cwd: ROOT,
  stdio: 'ignore',
});
for (let i = 0; i < 40; i++) {
  try {
    const r = await fetch(`http://127.0.0.1:${PORT}/`);
    if (r.ok) break;
  } catch {}
  await sleep(150);
}

// ── 2. chromium ──────────────────────────────────────────────────
const bin = CHROMES.find((p) => fs.existsSync(p));
if (!bin) {
  console.log('✗ не нашёл браузер. Укажи путь: CHROME=/path/to/chrome npm run render');
  server.kill('SIGKILL');
  process.exit(1);
}
const downloadDir = fs.mkdtempSync('/tmp/strudel-render-');
const chrome = spawn(bin, [
  '--remote-debugging-port=' + CDP,
  '--user-data-dir=/tmp/chrome-prof-render',
  '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
  '--autoplay-policy=no-user-gesture-required', '--mute-audio',
  'about:blank',
], { stdio: 'ignore' });

let target = null;
for (let i = 0; i < 60 && !target; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${CDP}/json/list`)).json();
    target = list.find((t) => t.type === 'page');
  } catch {}
  if (!target) await sleep(250);
}
if (!target) {
  console.log('✗ chrome не поднялся');
  chrome.kill('SIGKILL');
  server.kill('SIGKILL');
  process.exit(1);
}

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0;
const waiting = new Map();
ws.onmessage = (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && waiting.has(msg.id)) {
    const { res, rej } = waiting.get(msg.id);
    waiting.delete(msg.id);
    msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result);
  }
};
const send = (method, params = {}) =>
  new Promise((res, rej) => {
    const id = ++seq;
    waiting.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};

const finish = (code) => {
  try { ws.close(); } catch {}
  chrome.kill('SIGKILL');
  server.kill('SIGKILL');
  process.exit(code);
};

const code = fs.readFileSync(path.resolve(ROOT, file), 'utf8');
console.log(`== ${file} · cycles ${begin}…${begin + cycles} ==`);

try {
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadDir });
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });

  let ready = false;
  for (let i = 0; i < 80; i++) {
    ready = await evaluate(`!!(window.strudelMirror && document.querySelector('.cm-content'))`).catch(() => false);
    if (ready) break;
    await sleep(250);
  }
  if (!ready) throw new Error('панель не загрузилась');

  await evaluate(`(() => {
    const m = window.strudelMirror;
    m.editor.dispatch({ changes: { from: 0, to: m.editor.state.doc.length, insert: ${JSON.stringify(code)} } });
    return m.editor.state.doc.length;
  })()`);
  await sleep(500);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 700, y: 400, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 700, y: 400, button: 'left', clickCount: 1 });
  await sleep(300);
  await send('Runtime.evaluate', { expression: `window.strudelMirror.evaluate(false)`, awaitPromise: false, userGesture: true });
  await sleep(2500);

  const st = JSON.parse(await evaluate(`(() => {
    const m = window.strudelMirror;
    return JSON.stringify({
      err: m.repl?.state?.evalError ? m.repl.state.evalError.message : null,
      hasPattern: !!m.repl?.scheduler?.pattern,
    });
  })()`));
  if (st.err) throw new Error('eval: ' + st.err);
  if (!st.hasPattern) throw new Error('паттерн не собрался');

  // evaluate(false): build the pattern without starting live playback. A live
  // scheduler still firing into the OfflineAudioContext raced the render and
  // dropped the first note (and threw cross-context connect errors).
  const name = 'render-' + begin;
  await evaluate(`(async () => {
    const { renderPatternAudio } = await import('/web/wav-render.js');
    const m = window.strudelMirror;
    await renderPatternAudio(m.repl.scheduler.pattern, m.repl.scheduler.cps ?? 0.25, ${begin}, ${begin + cycles}, 44100, 1024, false, ${JSON.stringify(name)});
    return 'ok';
  })()`);

  let wav = null;
  for (let i = 0; i < 40 && !wav; i++) {
    await sleep(250);
    const hit = fs.readdirSync(downloadDir).find((f) => f.startsWith(name) && f.endsWith('.wav'));
    if (hit) {
      await sleep(300);
      wav = path.join(downloadDir, hit);
    }
  }
  if (!wav) throw new Error('wav не появился');
  fs.copyFileSync(wav, outWav);
  console.log(`  wav: ${outWav}`);
  report(outWav);
  finish(0);
} catch (e) {
  console.log('✗ ' + e.message);
  finish(1);
}

// ── 3. measure ───────────────────────────────────────────────────
function report(wavPath) {
  const buf = fs.readFileSync(wavPath);
  // minimal RIFF/WAVE reader: we only ever write 16-bit PCM from this pipeline
  let pos = 12;
  let fmt = null;
  let data = null;
  while (pos + 8 <= buf.length) {
    const id = buf.toString('ascii', pos, pos + 4);
    const size = buf.readUInt32LE(pos + 4);
    const body = pos + 8;
    if (id === 'fmt ') fmt = { channels: buf.readUInt16LE(body + 2), rate: buf.readUInt32LE(body + 4), bits: buf.readUInt16LE(body + 14) };
    if (id === 'data') data = buf.subarray(body, body + size);
    pos = body + size + (size % 2);
  }
  if (!fmt || !data) { console.log('  ✗ не разобрал wav'); return; }

  const { channels, rate, bits } = fmt;
  if (bits !== 16) { console.log(`  ✗ ${bits}-bit wav, ждал 16`); return; }
  const n = Math.floor(data.length / (2 * channels));
  const mono = new Float32Array(n);
  const side = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const l = data.readInt16LE(i * 2 * channels) / 32768;
    const r = channels > 1 ? data.readInt16LE((i * 2 + 1) * channels) / 32768 : l;
    mono[i] = (l + r) / 2;
    side[i] = (l - r) / 2;
  }
  const db = (v) => 20 * Math.log10(v + 1e-12);
  const rms = (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(mono[i]));

  console.log(`  ${(n / rate).toFixed(2)}s  ${rate}Hz  ${channels}ch`);
  console.log(`  peak ${db(peak).toFixed(1)} dBFS · rms ${db(rms(mono)).toFixed(1)} dBFS · side ${db(rms(side)).toFixed(1)} dBFS (ширина)`);

  // Hann-windowed magnitude frames → per-band 95th percentile vs the global peak
  const N = 4096;
  const hann = new Float32Array(N);
  for (let i = 0; i < N; i++) hann[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
  const frames = [];
  let global = 0;
  for (let s = 0; s + N <= n; s += N / 2) {
    const re = new Float32Array(N);
    const im = new Float32Array(N);
    for (let i = 0; i < N; i++) re[i] = mono[s + i] * hann[i];
    fft(re, im);
    const mag = new Float32Array(N / 2);
    for (let i = 0; i < N / 2; i++) {
      const m = Math.hypot(re[i], im[i]);
      mag[i] = m;
      if (m > global) global = m;
    }
    frames.push(mag);
  }
  if (!frames.length || global === 0) { console.log('  ✗ тишина'); return; }

  const bands = [[20, 60], [60, 150], [150, 400], [400, 1000], [1000, 3000], [3000, 8000], [8000, 16000]];
  const binHz = rate / N;
  console.log('  полоса            p95 к пику    как часто полоса в пределах 20 дБ');
  for (const [lo, hi] of bands) {
    const a = Math.max(1, Math.floor(lo / binHz));
    const b = Math.min(N / 2 - 1, Math.ceil(hi / binHz));
    if (b <= a) continue;
    const vals = frames.map((f) => {
      let m = 0;
      for (let i = a; i <= b; i++) if (f[i] > m) m = f[i];
      return m;
    });
    vals.sort((x, y) => x - y);
    const p95 = vals[Math.floor(vals.length * 0.95)] ?? 0;
    const present = vals.filter((v) => v > global * 0.1).length / vals.length;
    console.log(`  ${String(lo).padStart(5)}-${String(hi).padStart(5)} Hz   ${db(p95 / global).toFixed(1).padStart(6)} dB   ${(present * 100).toFixed(0).padStart(3)}%`);
  }
}

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k];
        const ui = im[i + k];
        const vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
        const vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ur + vr;
        im[i + k] = ui + vi;
        re[i + k + len / 2] = ur - vr;
        im[i + k + len / 2] = ui - vi;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = ncr;
      }
    }
  }
}
