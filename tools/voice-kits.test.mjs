import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { VOICE_KITS, voiceKit, voiceDefaults } from '../web/voice-kits/index.js';
import { acid303, ACID_SRC } from '../web/voice-kits/acid303.js';
import { bia, BIA_SRC } from '../web/voice-kits/bia.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('voice registry has unique ids and valid params/defaults', () => {
  const ids = new Set();
  for (const kit of VOICE_KITS) {
    assert.ok(kit.id && !ids.has(kit.id), `duplicate/missing id ${kit.id}`);
    ids.add(kit.id);
    assert.equal(typeof kit.play, 'function');
    assert.ok(Array.isArray(kit.params) && kit.params.length > 0, `${kit.id} params`);
    for (const p of kit.params) {
      assert.ok(p.key && Number.isFinite(p.min) && Number.isFinite(p.max) && Number.isFinite(p.def), `${kit.id}.${p.key}`);
      assert.ok(p.min <= p.def && p.def <= p.max, `${kit.id}.${p.key} default out of range`);
      assert.ok(p.step > 0);
      if (p.key === 'cut') assert.equal(p.min, 50, 'cutoff lower bound must be 50');
    }
    const defaults = voiceDefaults(kit);
    assert.equal(defaults.cut === undefined || voiceDefaults(kit).cut !== undefined, true);
  }
  assert.equal(voiceKit('acid303')?.id, 'acid303');
  assert.equal(voiceKit('nope'), null);
});

function embeddedSrc(text, name) {
  const marker = `const ${name} = `;
  const start = text.indexOf(marker);
  assert.ok(start >= 0, `${name} present`);
  const exprStart = start + marker.length;
  const endMarker = "].join('\\n')";
  const tail = text.indexOf(endMarker, exprStart);
  assert.ok(tail >= 0, `${name} array ends`);
  return vm.runInNewContext(text.slice(exprStart, tail + endMarker.length));
}

test('standalone voice tracks embed the canonical kit sources', () => {
  for (const rel of ['instruments/strudel/bia/bia-lite.js', 'instruments/strudel/bia/bia-lite-animated.js']) {
    const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.equal(embeddedSrc(text, 'BIA_SRC'), BIA_SRC, `${rel} matches voice-kits/bia.js`);
  }
  const acidText = fs.readFileSync(path.join(ROOT, 'instruments/strudel/acid/acid-engine-v2.js'), 'utf8');
  assert.equal(embeddedSrc(acidText, 'ACID_SRC'), ACID_SRC, 'acid-engine-v2.js matches voice-kits/acid303.js');
  assert.equal(bia.src, BIA_SRC);
  assert.equal(acid303.src, ACID_SRC);
});
