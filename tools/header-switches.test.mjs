// Headless UI test for the shared module-header switch bar (HARM / STRDL / ECO
// + live root/key readout). Architecture is generic: any TONE group whose
// knobs include harmonyRole / engine / eco gets the bar right under its title.
//
// Run: node --test tools/header-switches.test.mjs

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
$: akkordMachine({
  label: 'akkord.machine',
  eco: slider(0, 0, 1, 1),
  engine: slider(0, 0, 1, 1),
  key: slider(2, 0, 11, 1),
  follow: slider(1, 0, 1, 1),
  harmonyRole: slider(0, 0, 3, 1),
  vol: slider(0.8, 0, 1.5, 0.01),
})
$: aetherPads({
  label: 'aether.pads',
  harmonyRole: slider(0, 0, 3, 1),
  vol: slider(0.6, 0, 1, 0.01),
})
$: note('c3')
const HARMONY = {
  bars: 4,
  key: { root: 2, mode: 'dorian' },
  segments: [{ bar: 0, bars: 4, root: 2, quality: 'm7', pcs: [2, 5, 9, 0] }],
}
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

const code = () => page.evaluate(() => window.strudex.getCode());
const tick = () => page.waitForTimeout(180);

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
  await page.waitForSelector('details.grp[data-group="akkord"] .grp-switches', { timeout: 20000 });
  await tick();
}

test('shared module-header switches (headless)', { skip: !hasBrowser }, async (t) => {
  t.after(async () => {
    await browser?.close();
    server?.kill();
  });
  await boot();

  await t.test('sits directly under the module name as one compact bar', async () => {
    const layout = await page.evaluate(() => {
      const gd = document.querySelector('details.grp[data-group="akkord"]');
      const sum = gd.querySelector(':scope > summary');
      const bar = sum.querySelector(':scope > .grp-switches');
      return {
        inSummary: !!bar,
        collapsed: !gd.open,
        rect: bar?.getBoundingClientRect().height,
      };
    });
    assert.equal(layout.inSummary, true);
    assert.equal(layout.collapsed, true, 'visible even when the module is collapsed');
    assert.ok(layout.rect > 0 && layout.rect < 42, `one-line bar height: ${layout.rect}`);
  });

  await t.test('HARM select exposes Auto/Lead/Follow/Free and drives harmonyRole', async () => {
    const opts = await page.$$eval('details.grp[data-group="akkord"] select[data-hs="harmony"] option', (os) => os.map((o) => o.textContent));
    assert.deepEqual(opts, ['AUTO', 'LEAD', 'FOLLOW', 'FREE']);
    await page.selectOption('details.grp[data-group="akkord"] select[data-hs="harmony"]', '1');
    await tick();
    assert.match(await code(), /harmonyRole:\s*slider\(1,\s*0,\s*3,\s*1\)/);
    await page.selectOption('details.grp[data-group="akkord"] select[data-hs="harmony"]', '0');
    await tick();
  });

  await t.test('root/key readout is visible in Auto and hidden in Free', async () => {
    const readout = 'details.grp[data-group="akkord"] .grp-harm-readout';
    await page.waitForSelector(readout, { state: 'visible' });
    const txt = await page.textContent(readout);
    assert.match(txt, /ROOT\s+[A-G]#?\s*·\s*[A-Z]+/i, `live root/key readout: ${txt}`);
    await page.selectOption('details.grp[data-group="akkord"] select[data-hs="harmony"]', '3');
    await tick();
    assert.equal(await page.isVisible(readout), false);
    await page.selectOption('details.grp[data-group="akkord"] select[data-hs="harmony"]', '0');
    await tick();
  });

  await t.test('STRDL and ECO switches drive engine and eco', async () => {
    const sw = 'details.grp[data-group="akkord"] .grp-switches';
    await page.click(`${sw} [data-hs="engine"] button[data-val="1"]`);
    await tick();
    assert.match(await code(), /engine:\s*slider\(1,\s*0,\s*1,\s*1\)/);
    await page.click(`${sw} button[data-hs="eco"]`);
    await tick();
    assert.match(await code(), /eco:\s*slider\(1,\s*0,\s*1,\s*1\)/);
    await page.click(`${sw} [data-hs="engine"] button[data-val="0"]`);
    await page.click(`${sw} button[data-hs="eco"]`);
    await tick();
  });

  await t.test('moved switches are not duplicated in the body rows', async () => {
    const labels = await page.$$eval('details.grp[data-group="akkord"] .rows .row label', (ls) => ls.map((l) => l.textContent));
    assert.ok(!labels.some((l) => /engine|eco|harmony role/i.test(l)), labels.join(' | '));
  });

  await t.test('same bar applies to other harmony groups automatically', async () => {
    await page.waitForSelector('details.grp[data-group="aether"] .grp-switches select[data-hs="harmony"]');
    const bar = await page.$eval('details.grp[data-group="aether"] .grp-switches', (el) => el.textContent);
    assert.match(bar, /HARM/);
  });
});
