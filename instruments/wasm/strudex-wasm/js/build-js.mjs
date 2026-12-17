// Builds dist/strudex-dsp-worklet.js, dist/strudex-dsp.js and dist/manifest.json from js/*.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MANIFEST } from './manifest.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist');
fs.mkdirSync(dist, { recursive: true });
const json = JSON.stringify(MANIFEST, null, 1);
for (const [tpl, out] of [['worklet.template.js', 'strudex-dsp-worklet.js'], ['loader.template.js', 'strudex-dsp.js']]) {
  const src = fs.readFileSync(path.join(here, tpl), 'utf8').replace('/*__MANIFEST__*/ {}', json);
  fs.writeFileSync(path.join(dist, out), src);
}
fs.writeFileSync(path.join(dist, 'manifest.json'), JSON.stringify(MANIFEST, null, 2));
console.log('built worklet, loader, manifest.json');
