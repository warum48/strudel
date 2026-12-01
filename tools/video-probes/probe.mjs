import fs from 'node:fs';
import { spawn } from 'node:child_process';

// Usage: node probe.mjs <track.js>
// Optional env: CHROME_BIN=<path>, PROBE_PORT=<port>
const BIN = process.env.CHROME_BIN || '/Users/vadimrumyantsev/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const PORT = Number(process.env.PROBE_PORT || 9444);
const file = process.argv[2];
if (!file) { console.error('usage: node probe.mjs <track.js>'); process.exit(2); }
const code = fs.readFileSync(file, 'utf8');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const proc = spawn(BIN, [
  '--remote-debugging-port=' + PORT,
  '--user-data-dir=/tmp/chrome-prof-strudel-probe',
  '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
  '--no-first-run', '--no-default-browser-check',
  '--autoplay-policy=no-user-gesture-required',
  '--window-size=1400,900', 'https://strudel.cc/',
], { stdio: 'ignore' });

let info;
for (let i = 0; i < 80; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
    info = list.find(t => t.type === 'page');
    if (info) break;
  } catch {}
  await sleep(250);
}
if (!info) { proc.kill('SIGKILL'); process.exit(2); }

const ws = new WebSocket(info.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0;
const waiting = new Map();
const events = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && waiting.has(m.id)) {
    const { res, rej } = waiting.get(m.id);
    waiting.delete(m.id);
    m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result);
    return;
  }
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    events.push(m.params.args.map(a => a.value ?? a.description ?? '').join(' '));
  }
  if (m.method === 'Runtime.exceptionThrown') {
    events.push('EXCEPTION: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  }
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
    events.push('LOG: ' + m.params.entry.text);
  }
};
const send = (method, params = {}) => new Promise((res, rej) => {
  const my = ++id; waiting.set(my, { res, rej });
  ws.send(JSON.stringify({ id: my, method, params }));
});
await send('Runtime.enable');
await send('Log.enable');
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
for (let i = 0; i < 80; i++) {
  if (await evaluate(`!!(window.strudelMirror && document.querySelector('.cm-content'))`)) break;
  await sleep(250);
}
await evaluate(`(() => {
  window.__audioStarts = 0;
  const patch = (proto, method) => {
    if (!proto || !proto[method]) return;
    const orig = proto[method];
    proto[method] = function (...a) {
      const node = orig.apply(this, a);
      const start = node.start && node.start.bind(node);
      if (start) node.start = (...b) => { window.__audioStarts++; return start(...b); };
      return node;
    };
  };
  patch(AudioContext.prototype, 'createOscillator');
  patch(AudioContext.prototype, 'createBufferSource');
  const origConnect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dest, ...rest) {
    if (dest && dest.constructor && dest.constructor.name === 'AudioDestinationNode') {
      const ctx = dest.context;
      if (!window.__analyser) {
        window.__analyser = ctx.createAnalyser();
        window.__analyser.fftSize = 2048;
      }
      origConnect.call(this, window.__analyser);
    }
    return origConnect.call(this, dest, ...rest);
  };
  return 'patched';
})()`);
await evaluate(`(() => { const m = window.strudelMirror; m.editor.dispatch({ changes: { from: 0, to: m.editor.state.doc.length, insert: ${JSON.stringify(code)} } }); return m.editor.state.doc.length; })()`);
await sleep(400);
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 700, y: 400, button: 'left', clickCount: 1 });
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 700, y: 400, button: 'left', clickCount: 1 });
await sleep(500);
await send('Runtime.evaluate', { expression: 'window.strudelMirror.evaluate()', awaitPromise: false, userGesture: true });
await sleep(8000);

const state = JSON.parse(await evaluate(`JSON.stringify({ err: window.strudelMirror.repl?.state?.evalError?.message ?? null, pat: !!window.strudelMirror.repl?.scheduler?.pattern })`));
const haps = await evaluate(`(() => { try {
  const h = window.strudelMirror.repl.scheduler.pattern.queryArc(0, 4);
  const vals = h.slice(0, 4).map(x => { const v = x.value; return typeof v === 'object' ? JSON.stringify(v).slice(0, 100) : String(v); });
  const sounds = [...new Set(h.map(x => x.value?.s ?? x.value?.sound ?? x.value).filter(v => typeof v === 'string'))];
  const notes = h.filter(x => typeof x.value?.note === 'number' || typeof x.value?.n === 'number').length;
  return JSON.stringify({ count: h.length, sounds, noteHaps: notes, first: vals });
} catch (e) { return JSON.stringify({ err: e.message }); } })()`);
console.log('FILE', file);
console.log('EVAL', state.err ?? 'ok', 'PATTERN', state.pat);
console.log('HAPS 0..4', haps);
console.log('AUDIO NODE STARTS', await evaluate('window.__audioStarts'));
console.log('OUTPUT RMS', await evaluate(`(async () => {
  const a = window.__analyser;
  if (!a) return 'no analyser';
  const buf = new Float32Array(a.fftSize);
  let max = 0;
  for (let i = 0; i < 25; i++) {
    await new Promise(r => setTimeout(r, 40));
    a.getFloatTimeDomainData(buf);
    let s = 0;
    for (const v of buf) s += v * v;
    max = Math.max(max, Math.sqrt(s / buf.length));
  }
  return max.toFixed(5);
})()`));
console.log('AUDIO CONTEXT', await evaluate(`JSON.stringify({ state: window.strudelMirror?.repl?.audioCtx?.state ?? window.strudelMirror?.repl?.getAudioContext?.()?.state ?? 'unknown' })`));
const uniq = [...new Set(events)];
console.log('CONSOLE ERRORS', uniq.length);
for (const e of uniq.slice(0, 25)) console.log(' -', e.slice(0, 300));
ws.onmessage = null;
proc.kill('SIGKILL');
process.exit(0);
