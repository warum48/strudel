// Build a single self-contained agent context: llms.txt + the mandatory docs.
// Run after editing any of the included files: `npm run llms`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const banner = `# STRUDEX — single-file agent context

This file is self-contained: read it and you can write a track without fetching
more docs. The same rules live at the public URLs below; this is their concatenation.

- Site: https://strudex.runyourbiz.dpdns.org/
- Quick index: https://strudex.runyourbiz.dpdns.org/llms.txt
- Track standard: https://strudex.runyourbiz.dpdns.org/docs/prompt-track.en.md
- Rules: https://strudex.runyourbiz.dpdns.org/docs/rules.en.md
- Pitfalls: https://strudex.runyourbiz.dpdns.org/docs/pitfalls.en.md
- WASM DSP plugins & voices (effects + synths):
  https://strudex.runyourbiz.dpdns.org/docs/WASM-PLUGINS.en.md
- External complex instruments (JS module for ☰ → Instruments):
  https://strudex.runyourbiz.dpdns.org/docs/EXTERNAL-INSTRUMENTS.en.md

Canonical ready tracks (copy the shape, then change the style):
- **Latest native arrange:** https://strudex.runyourbiz.dpdns.org/tracks/bigbeat/04-acid-breaks-v5.js
- Full production set: https://strudex.runyourbiz.dpdns.org/tracks/_selected/00-jazzy-breaks.js
- More: https://strudex.runyourbiz.dpdns.org/tracks/external/claude_music_files/atmos-dnb-165_2.js
  and https://strudex.runyourbiz.dpdns.org/tracks/dubstep/burial-dusk-134.js
- Panel-editable starter (**legacy TIMELINE form, do not copy for new work**):
  https://strudex.runyourbiz.dpdns.org/tracks/_selected/new-track.js

Track shape in one line (current):
\`setcpm(BPM/4)\` → \`const UI\` (switches/scenes/pads/mutes) → \`const instruments\`
(\`vol\` + \`slider(...)\` tree) → \`const FORM\` + \`SCENES\`/\`scene(...)\` →
\`$: arrange(...)\` → section-relative \`AUTOMATION\` → \`$:\` lanes inside scenes.
Any mini-notation string goes through \`m('...')\` (single quotes).

`;

const parts = [
  banner,
  '# ===== llms.txt =====\n\n',
  read('llms.txt'),
  '\n\n# ===== docs/rules.en.md =====\n\n',
  read('docs/rules.en.md'),
  '\n\n# ===== docs/prompt-track.en.md =====\n\n',
  read('docs/prompt-track.en.md'),
  '\n\n# ===== docs/pitfalls.en.md =====\n\n',
  read('docs/pitfalls.en.md'),
  '\n\n# ===== docs/WASM-PLUGINS.en.md =====\n\n',
  read('docs/WASM-PLUGINS.en.md'),
  '\n\n# ===== docs/EXTERNAL-INSTRUMENTS.en.md =====\n\n',
  read('docs/EXTERNAL-INSTRUMENTS.en.md'),
  '\n\n# ===== end =====\n',
];

fs.writeFileSync(path.join(root, 'llms-full.txt'), parts.join(''));
console.log(`llms-full.txt: ${parts.join('').length} bytes`);
