// CDP probe with the audio graph tap installed BEFORE strudel.cc loads.
// Use to rule out a probe-created blind spot when an effect reads as silent.
import fs from 'node:fs';
import { spawn } from 'node:child_process';
const BIN = '/Users/vadimrumyantsev/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const PORT = Number(process.env.PROBE_PORT || 9457);
const file = process.argv[2];
if (!file) { console.error('usage: early_probe.mjs <file.js>'); process.exit(2); }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const proc = spawn(BIN, [
  '--remote-debugging-port=' + PORT, '--user-data-dir=/tmp/chrome-prof-strudel-early',
  '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run',
  '--autoplay-policy=no-user-gesture-required', '--window-size=1400,900', 'about:blank',
], { stdio: 'ignore' });
let info;
for (let i = 0; i < 80; i++) {
  try { const list = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json(); info = list.find(t => t.type === 'page'); if (info) break; } catch {}
  await sleep(250);
}
if (!info) { proc.kill('SIGKILL'); process.exit(2); }
const ws = new WebSocket(info.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const waiting = new Map(); const events = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && waiting.has(m.id)) { const { res, rej } = waiting.get(m.id); waiting.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); return; }
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') events.push(m.params.args.map(a => a.value ?? a.description ?? '').join(' '));
  if (m.method === 'Runtime.exceptionThrown') events.push('EXCEPTION: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
};
const send = (method, params = {}) => new Promise((res, rej) => { const my = ++id; waiting.set(my, { res, rej }); ws.send(JSON.stringify({ id: my, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
await send('Runtime.enable'); await send('Page.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
  window.__audioStarts = 0;
  const patch = (proto, method) => { if (!proto || !proto[method]) return; const orig = proto[method]; proto[method] = function (...a) { const node = orig.apply(this, a); const start = node.start && node.start.bind(node); if (start) node.start = (...b) => { window.__audioStarts++; return start(...b); }; return node; }; };
  patch(AudioContext.prototype, 'createOscillator'); patch(AudioContext.prototype, 'createBufferSource');
  const origConnect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dest, ...rest) { if (dest && dest.constructor && dest.constructor.name === 'AudioDestinationNode') { const ctx = dest.context; if (!window.__analyser) { window.__analyser = ctx.createAnalyser(); window.__analyser.fftSize = 2048; } origConnect.call(this, window.__analyser); } return origConnect.call(this, dest, ...rest); };
})()` });
await send('Page.navigate', { url: 'https://strudel.cc/' });
for (let i = 0; i < 120; i++) { if (await evaluate(`!!(window.strudelMirror && document.querySelector('.cm-content'))`)) break; await sleep(250); }
const code = fs.readFileSync(file, 'utf8');
await evaluate(`(() => { const m = window.strudelMirror; m.editor.dispatch({ changes: { from: 0, to: m.editor.state.doc.length, insert: ${JSON.stringify(code)} } }); return m.editor.state.doc.length; })()`);
await sleep(400);
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 700, y: 400, button: 'left', clickCount: 1 });
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 700, y: 400, button: 'left', clickCount: 1 });
await send('Runtime.evaluate', { expression: 'window.strudelMirror.evaluate()', awaitPromise: false, userGesture: true });
await sleep(8000);
const rms = await evaluate(`(async () => { const a = window.__analyser; if (!a) return 'no analyser'; const buf = new Float32Array(a.fftSize); let max = 0; for (let i = 0; i < 220; i++) { await new Promise(r => setTimeout(r, 40)); a.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; max = Math.max(max, Math.sqrt(s / buf.length)); } return max.toFixed(5); })()`);
console.log(file.split('/').pop(), 'early-tap rms=' + rms, 'starts=' + await evaluate('window.__audioStarts'), 'errors=' + [...new Set(events)].length);
for (const e of [...new Set(events)].slice(0, 3)) console.log(' -', e.slice(0, 200));
ws.onmessage = null; proc.kill('SIGKILL'); process.exit(0);
