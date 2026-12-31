// Headless UI test for the phrase editor (stage 1 of the refactor plan).
// Pins the current behaviour before any code is moved: open note/drum phrases,
// place/stretch/delete a note, undo/redo, copy/paste/dup bar, Notes/Drums
// switch, draft survival across reload, Apply -> document text, drum variant.
//
// Run: node --test tools/phrase-ui.test.mjs
// Needs Playwright + Chrome; skips cleanly if Playwright is not installed.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function loadPlaywright() {
  try { return await import('playwright'); } catch {}
  const cache = path.join(os.homedir(), '.npm', '_npx');
  if (fs.existsSync(cache)) {
    for (const dir of fs.readdirSync(cache)) {
      const p = path.join(cache, dir, 'node_modules', 'playwright', 'index.mjs');
      if (fs.existsSync(p)) return await import(p);
    }
  }
  return null;
}

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const pw = await loadPlaywright();
const chromium = pw?.chromium || null;
const hasBrowser = !!chromium && fs.existsSync(CHROME);

const FIXTURE = `setcpm(120/4)
const phrase = (bars) => m('<' + bars.map((bar) => '[' + bar + ']').join(' ') + '>')
const drumPhrase = (rows) => rows
const RIG = { drums: { instruments: { kick: { sound: 'bd' }, sn: { sound: 'sd' } } } }
const P1 = phrase([
  'c3 ~ e3 ~',
  'g3 ~ ~ ~',
])
const DP1 = drumPhrase({
  kick: ['x ~ ~ ~'],
  sn: ['~ ~ x ~'],
})
$: note('c3')
`;

let server, browser, page, port;

async function freePort() {
  const s = net.createServer();
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
  const p = s.address().port;
  await new Promise((ok) => s.close(ok));
  return p;
}

async function startServer() {
  port = await freePort();
  server = spawn(process.execPath, [path.join(root, 'tools', 'serve.mjs'), String(port)], { cwd: root, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/web/index.html`);
      if (r.ok) return;
    } catch {}
    await new Promise((ok) => setTimeout(ok, 100));
  }
  throw new Error('panel server did not start');
}

async function boot() {
  if (!hasBrowser) return;
  await startServer();
  browser = await chromium.launch({ headless: true, executablePath: CHROME, args: ['--no-sandbox'] });
  page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`http://127.0.0.1:${port}/web/index.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.strudex, { timeout: 30000 });
  await page.evaluate(() => window.strudex.closeIntro?.());
  await page.waitForFunction(() => window.strudex.ready, { timeout: 30000 });
  await page.evaluate((c) => window.strudex.setCode(c), FIXTURE);
  await page.waitForTimeout(400);
  await page.click('#phraseBtn');
  await page.waitForSelector('#phrasePop.open');
}

const code = () => page.evaluate(() => window.strudex.getCode());
const cells = () => page.evaluate(() => [...document.querySelectorAll('.ph-cell')].map((b) => ({
  bar: +b.dataset.bar, step: +b.dataset.step, midi: +b.dataset.midi,
  on: b.classList.contains('on'), hold: b.classList.contains('hold'),
})));
const cell = (bar, step, midi) => `.ph-cell[data-bar="${bar}"][data-step="${step}"][data-midi="${midi}"]`;
const tick = () => page.waitForTimeout(120);

test('phrase editor UI (headless)', { skip: !hasBrowser }, async (t) => {
  await boot();
  t.after(async () => {
    await browser?.close();
    server?.kill();
  });

  await t.test('opens a note phrase and shows its cells', async () => {
    const names = await page.$$eval('#phName option', (os) => os.map((o) => o.value));
    assert.deepEqual(names, ['P1']);
    const cs = await cells();
    assert.ok(cs.length > 0);
    assert.ok(cs.some((c) => c.on), 'c3 of bar 1 is on');
  });

  await t.test('place, stretch and delete a note', async () => {
    // click an empty cell via keyboard-equivalent (detail 0) so phToggleStep runs
    await page.evaluate((sel) => document.querySelector(sel).click(), cell(0, 1, 48));
    await tick();
    assert.ok((await cells()).find((c) => c.bar === 0 && c.step === 1 && c.midi === 48).on);

    // stretch: set len=2 in the header, then place at step 2
    await page.selectOption('#phLen', '2');
    await page.evaluate((sel) => document.querySelector(sel).click(), cell(0, 2, 48));
    await tick();
    assert.ok((await cells()).some((c) => c.bar === 0 && c.step === 3 && c.midi === 48 && c.hold), 'second cell is a hold');

    // delete the note at step 2 (removes its hold too)
    await page.evaluate((sel) => document.querySelector(sel).click(), cell(0, 2, 48));
    await tick();
    assert.ok(!(await cells()).some((c) => c.bar === 0 && c.step === 2 && c.midi === 48 && c.on));
  });

  await t.test('undo / redo', async () => {
    const before = (await cells()).filter((c) => c.on).length;
    await page.evaluate((sel) => document.querySelector(sel).click(), cell(0, 3, 50));
    await tick();
    assert.equal((await cells()).filter((c) => c.on).length, before + 1);
    await page.click('#phUndo');
    await tick();
    assert.equal((await cells()).filter((c) => c.on).length, before);
    await page.click('#phRedo');
    await tick();
    assert.equal((await cells()).filter((c) => c.on).length, before + 1);
  });

  await t.test('copy / paste / dup bar', async () => {
    await page.click('.ph-barhead[data-bar="0"]');
    await page.click('#phBarCopy');
    await page.click('#phBarDup');
    await tick();
    const on2 = (await cells()).filter((c) => c.bar === 1 && c.on).map((c) => `${c.step}:${c.midi}`);
    assert.ok(on2.length > 0, 'dup filled bar 2');
    await page.click('#phBarPaste');
    await tick();
    assert.ok((await cells()).filter((c) => c.bar === 1 && c.on).length > 0);
  });

  await t.test('Apply writes canonical text into the document', async () => {
    await page.click('#phApply');
    await page.waitForTimeout(300);
    const src = await code();
    assert.match(src, /const P1 = phrase\(\[/);
    assert.equal((await page.evaluate(() => window.strudelMirror?.repl?.state?.evalError?.message || null)), null);
    assert.ok(!src.includes('c3 ~ e3 ~'), 'bar 1 was rewritten by the edits');
  });

  await t.test('draft survives a reload', async () => {
    await page.evaluate((sel) => document.querySelector(sel).click(), cell(0, 1, 48));
    await tick();
    const before = (await cells()).filter((c) => c.on).length;
    const draft = await page.evaluate(() => localStorage.getItem('strudex:phraseDrafts'));
    assert.ok(draft && draft.includes('P1'), 'draft saved to localStorage');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.strudex, { timeout: 30000 });
    await page.evaluate(() => window.strudex.closeIntro?.());
    await page.waitForFunction(() => window.strudex.ready, { timeout: 30000 });
    await page.click('#phraseBtn');
    await page.waitForSelector('#phrasePop.open');
    assert.equal((await cells()).filter((c) => c.on).length, before, 'draft restored after reload');
  });

  await t.test('switch Notes / Drums and choose a drum variant', async () => {
    await page.click('#phModes button[data-ph-mode="drums"]');
    await tick();
    const names = await page.$$eval('#phName option', (os) => os.map((o) => o.value));
    assert.deepEqual(names, ['DP1']);
    assert.ok((await page.$$('.drum-cell')).length > 0, 'drum grid rendered');
    const key = await page.$('.drum-key[data-drum-inst]');
    assert.ok(key, 'drum instrument key present');
    await key.click();
    await tick();
    const picker = await page.$('.drum-variants');
    assert.ok(picker, 'drum sound picker opened');
    await page.click('.drum-variants button:last-child');
    await tick();
    await page.click('#phModes button[data-ph-mode="notes"]');
    await tick();
    assert.ok((await page.$$eval('#phName option', (os) => os.map((o) => o.value))).includes('P1'));
  });
});
