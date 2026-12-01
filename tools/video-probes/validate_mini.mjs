// Check every m('...') / m("...") string in a track with the real mini parser.
// Usage: node validate_mini.mjs <track.js>
// A single stray '>' in one string prevents the whole file from evaluating.
import fs from 'node:fs';

const file = process.argv[2];
if (!file) {
  console.error('usage: node validate_mini.mjs <track.js>');
  process.exit(2);
}
const { mini } = await import(new URL('../../node_modules/@strudel/mini/dist/index.mjs', import.meta.url));
const code = fs.readFileSync(file, 'utf8');
const re = /\bm\((['"])((?:\\.|(?!\1)[^\\])*)\1\)/g;
let count = 0;
let bad = 0;
for (const match of code.matchAll(re)) {
  count++;
  const raw = match[2].replace(/\\(['"])/g, '$1');
  try {
    mini(raw);
  } catch (error) {
    bad++;
    console.log(`FAIL ${raw}: ${error.message.split('\n')[0]}`);
  }
}
console.log(`checked ${count} mini strings, ${bad} failures`);
process.exit(bad ? 1 : 0);
