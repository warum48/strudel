// Bake canonical voice-kit DSP sources into self-contained standalone tracks.
// Edit the DSP in web/voice-kits/*.js, then run:
//   npm run bake:voices        (rewrite the marked constants)
//   npm run bake:voices -- --check   (exit 1 when any track is out of sync)
//
// Standalone tracks can't import local modules in stock strudel.cc, so their
// embedded string constants are generated artifacts of the voice kits.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checkOnly = process.argv.includes('--check');

const { acid303 } = await import('../web/voice-kits/acid303.js');
const { bia } = await import('../web/voice-kits/bia.js');

const singleQuote = (s) => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
const sourceLiteral = (src) => {
  const lines = src.split('\n');
  return '[\n' + lines.map((line) => `  ${singleQuote(line)},`).join('\n') + "\n].join('\\n')";
};

const targets = [
  {
    file: 'instruments/strudel/bia/bia-lite.js',
    start: 'const BIA_SRC = [',
    endAfter: "].join('\\n')",
    replace: () => `const BIA_SRC = ${sourceLiteral(bia.src)}`,
  },
  {
    file: 'instruments/strudel/bia/bia-lite-animated.js',
    start: 'const BIA_SRC = [',
    endAfter: "].join('\\n')",
    replace: () => `const BIA_SRC = ${sourceLiteral(bia.src)}`,
  },
  {
    file: 'instruments/strudel/acid/acid-engine-v2.js',
    start: 'const ACID_SRC = [',
    endAfter: "].join('\\n')",
    replace: () => `const ACID_SRC = ${sourceLiteral(acid303.src)}`,
  },
];

let stale = 0;
for (const t of targets) {
  const file = path.join(ROOT, t.file);
  const src = fs.readFileSync(file, 'utf8');
  const start = src.indexOf(t.start);
  const tailStart = start < 0 ? -1 : src.indexOf(t.endAfter, start);
  if (start < 0 || tailStart < 0) {
    console.error(`✗ ${t.file}: region not found`);
    stale++;
    continue;
  }
  const end = tailStart + t.endAfter.length;
  const next = src.slice(0, start) + t.replace() + src.slice(end);
  if (next === src) {
    console.log(`✓ ${t.file}`);
    continue;
  }
  stale++;
  if (checkOnly) {
    console.error(`✗ ${t.file}: voice source is stale — run npm run bake:voices`);
  } else {
    fs.writeFileSync(file, next);
    console.log(`baked ${t.file}`);
  }
}
if (checkOnly && stale) process.exit(1);
