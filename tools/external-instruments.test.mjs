import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildExternalInstrumentBlock,
  isValidCallName,
  loadModuleSource,
  normalizeExternalUrl,
  resolveExternalInstrument,
  rewriteModuleImports,
} from '../web/external-instruments.js';

test('relative imports in pasted code resolve under /web/', () => {
  const src = "import { clamp } from './pure.js'\nexport { x } from '../shared/x.js'\nimport './side.js'\n";
  const out = rewriteModuleImports(src);
  assert.match(out, /from '\/web\/pure\.js'/);
  assert.match(out, /from '\/shared\/x\.js'/);
  assert.match(out, /import '\/web\/side\.js'/);
});

test('relative imports resolve against an http base URL and the file directory', () => {
  const src = "import { a } from './helper.js'\nconst p = import('./lazy.js')\n";
  const out = rewriteModuleImports(src, { baseUrl: 'https://example.com/lib/inst/main.js' });
  assert.match(out, /from 'https:\/\/example\.com\/lib\/inst\/helper\.js'/);
  assert.match(out, /import\('https:\/\/example\.com\/lib\/inst\/lazy\.js'\)/);
});

test('strings and comments that look like imports are left alone', () => {
  const src = "// import x from './comment.js'\nconst s = \"from './string.js'\"\nconst r = /./\n";
  assert.equal(rewriteModuleImports(src), src);
});

test('resolveExternalInstrument derives call/title from make* and reads fn.params', () => {
  const ns = {
    makeFoo: ({ core, mini }) => {
      const foo = () => {};
      foo.params = [
        { key: 'vol', def: 0.8, min: 0, max: 1.5, step: 0.01 },
        { key: 'cut', def: 800, min: 50, max: 8000, step: 10 },
      ];
      return foo;
    },
  };
  const inst = resolveExternalInstrument(ns, { core: {}, mini: {} });
  assert.equal(inst.call, 'foo');
  assert.equal(inst.title, 'Foo');
  assert.equal(inst.group, 'foo');
  assert.equal(inst.inst, 'main');
  assert.equal(inst.params.length, 2);
});

test('INSTRUMENT metadata overrides call, title, group and instrument', () => {
  const ns = {
    INSTRUMENT: { call: 'superLaser', title: 'Super Laser', group: 'laser', inst: 'core' },
    makeWhatever: () => {
      const fn = () => {};
      fn.params = [{ key: 'vol', def: 0.7, min: 0, max: 1, step: 0.01 }];
      return fn;
    },
  };
  const inst = resolveExternalInstrument(ns, { core: {}, mini: {} });
  assert.equal(inst.call, 'superLaser');
  assert.equal(inst.title, 'Super Laser');
  assert.equal(inst.group, 'laser');
  assert.equal(inst.inst, 'core');
});

test('external params keep group/parent/order metadata and the block stays flat', () => {
  const ns = {
    makePad: () => {
      const fn = () => {};
      fn.params = [
        { key: 'vol', def: 0.8, min: 0, max: 1.5, step: 0.01, group: 'FX', order: 20 },
        { key: 'cut', def: 800, min: 50, max: 8000, step: 10, group: 'FX', parent: 'Voice', order: 10 },
      ];
      return fn;
    },
  };
  const inst = resolveExternalInstrument(ns, { core: {}, mini: {} });
  assert.equal(inst.params[0].group, 'FX');
  assert.equal(inst.params[1].parent, 'Voice');
  const block = buildExternalInstrumentBlock(inst);
  assert.match(block, /^\$: pad\(\{$/m);
  assert.match(block, /^  cut: slider\(800, 50, 8000, 10\),$/m);
  assert.doesNotMatch(block, /group|parent/);
});

test('a factory can rely on a matching *_PARAMS export when fn.params is missing', () => {
  const ns = {
    SYNTH_PARAMS: [{ key: 'vol', def: 0.5, min: 0, max: 1, step: 0.01 }],
    makeSynth: () => {
      const fn = () => {};
      return fn;
    },
  };
  const inst = resolveExternalInstrument(ns, { core: {}, mini: {} });
  assert.equal(inst.call, 'synth');
  assert.equal(inst.params.length, 1);
});

test('a default export uses its name or the file-name hint', () => {
  const ns = {
    default: () => {
      const fn = () => {};
      fn.params = [{ key: 'vol', def: 0.5, min: 0, max: 1, step: 0.01 }];
      return fn;
    },
  };
  assert.equal(resolveExternalInstrument(ns, { core: {}, mini: {}, nameHint: 'my-weird-synth.js' }).call, 'myWeirdSynth');
});

test('modules without a factory or params are rejected with a useful error', () => {
  assert.throws(() => resolveExternalInstrument({}, { core: {}, mini: {} }), /make\*/);
  const ns = { makeEmpty: () => () => {} };
  assert.throws(() => resolveExternalInstrument(ns, { core: {}, mini: {} }), /params/);
});

test('loadModuleSource imports a self-contained module in Node via a data URL', async () => {
  const source = `
    export function makeTestBlip({ core, mini }) {
      const testBlip = () => {};
      testBlip.params = [{ key: 'vol', def: 0.5, min: 0, max: 1, step: 0.01 }];
      return testBlip;
    }
  `;
  const ns = await loadModuleSource(source);
  const inst = resolveExternalInstrument(ns, { core: {}, mini: {} });
  assert.equal(inst.call, 'testBlip');
  assert.equal(inst.title, 'Test Blip');
});

test('buildExternalInstrumentBlock emits literal sliders with single-quoted label', () => {
  const block = buildExternalInstrumentBlock({
    call: 'blip',
    group: 'blip',
    inst: 'main',
    params: [
      { key: 'vol', def: 0.5, min: 0, max: 1, step: 0.01 },
      { key: 'n', def: 2 },
    ],
  });
  assert.equal(block, [
    '$: blip({',
    "  label: 'blip.main',",
    '  vol: slider(0.5, 0, 1, 0.01),',
    '  n: slider(2, 0, 2, 0.01),',
    '})',
  ].join('\n'));
});

test('GitHub blob URLs are turned into raw URLs; relative URLs resolve to absolute', () => {
  assert.equal(
    normalizeExternalUrl('https://github.com/user/repo/blob/main/web/inst.js', 'https://strudel.test/'),
    'https://raw.githubusercontent.com/user/repo/main/web/inst.js',
  );
  assert.equal(normalizeExternalUrl('/web/inst.js', 'https://strudel.test/'), 'https://strudel.test/web/inst.js');
  assert.equal(normalizeExternalUrl('inst.js', 'https://strudel.test/web/'), 'https://strudel.test/web/inst.js');
});

test('call names must be valid non-reserved identifiers', () => {
  assert.equal(isValidCallName('mySynth'), true);
  assert.equal(isValidCallName('s'), true);
  assert.equal(isValidCallName('class'), false);
  assert.equal(isValidCallName('1bad'), false);
  assert.equal(isValidCallName('has-dash'), false);
});

test('a factory receives wa for custom sounds and worklets', () => {
  let seen = null;
  const fakeWa = { registerSound() {}, getAudioContext: () => null };
  const ns = {
    makeWaThing: ({ core, mini, wa }) => {
      seen = wa;
      const fn = () => {};
      fn.params = [{ key: 'vol', def: 1, min: 0, max: 1, step: 0.1 }];
      return fn;
    },
  };
  const inst = resolveExternalInstrument(ns, { core: {}, mini: {}, wa: fakeWa });
  assert.equal(seen, fakeWa);
  assert.equal(inst.call, 'waThing');
});

test('the documented template is a working external instrument', async () => {
  const fs = await import('node:fs');
  const blockOf = (file) => {
    const md = fs.readFileSync(file, 'utf8');
    const match = md.match(/```js\n(export const INSTRUMENT[\s\S]*?)```/);
    assert.ok(match, `template code block in ${file}`);
    return match[1];
  };
  const template = blockOf('docs/EXTERNAL-INSTRUMENTS.en.md');
  assert.equal(template, blockOf('docs/help/pages/guides/external-instruments.md'));

  const core = await import('@strudel/core');
  const mini = await import('@strudel/mini');
  const inst = resolveExternalInstrument(await loadModuleSource(template), { core, mini });
  assert.equal(inst.call, 'mySynth');
  assert.equal(inst.params.length, 2);
  const haps = inst.fn({ label: 'mySynth.main', vol: 0.5, cut: 1200 }).queryArc(0, 1);
  assert.ok(haps.length >= 4);
  assert.equal(haps[0].value.gain, 0.5);
  assert.equal(haps[0].value.cutoff, 1200);
  assert.equal(haps[0].value.label, 'mySynth.main');
});

test('FM6 example resolves as a self-contained external instrument', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const src = fs.readFileSync(path.resolve('incoming/fm6-strudel-wasm/fm6-external-instrument.js'), 'utf8');
  const ns = await loadModuleSource(src);
  const sounds = [];
  const wa = { registerSound: (name) => sounds.push(name), getAudioContext: () => null };
  const inst = resolveExternalInstrument(ns, { core: {}, mini: {}, wa });
  assert.equal(inst.call, 'fm6Synth');
  assert.equal(inst.title, 'FM6 Synth');
  assert.ok(inst.params.some((p) => p.key === 'cut' && p.min === 50));
  assert.deepEqual(sounds, ['fm6wasm']);
  const block = buildExternalInstrumentBlock(inst);
  assert.match(block, /^\$: fm6Synth\(\{/);
  assert.match(block, /cut: slider\(9000, 50, 16000, 50\)/);
});
