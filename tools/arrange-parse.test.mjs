import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { parseArrangeTrack } from '../web/arrange-parse.js';

const read = (p) => fs.readFileSync(p, 'utf8');

test('parses ambient_breaks-arranged: sections, instruments, total, bpm', () => {
  const info = parseArrangeTrack(
    read('refs/strudel/github/dotcomdudee/strudel-tracks/ambient_breaks-arranged.js'),
  );
  assert.ok(info);
  assert.equal(info.kind, 'arrange');
  assert.equal(info.total, 296);
  assert.equal(info.timeline.length, 17);
  assert.equal(info.bpm, 172);
  assert.equal(info.timeline[0].name, 'sec1');
  assert.equal(info.timeline[0].values.bd, 1);
  assert.equal(info.timeline[0].values.sd, 0);
  assert.equal(info.timeline[1].values.sd, 1);
  assert.equal(info.timeline.at(-1).name, 'sec5');
  assert.equal(info.timeline.at(-1).values.arp, 0);
  const sec11 = info.timeline.find((s) => s.name === 'sec11');
  assert.ok(sec11);
  assert.equal(sec11.values.arp2, 1);
  assert.ok(info.instruments.some((x) => x.name === 'hats8') === false);
  assert.ok(info.instruments.some((x) => x.name === 'hh16'));
  assert.ok(info.instruments.some((x) => x.name === 'supersaw'));
  assert.equal(info.instruments.find((x) => x.name === 'white').sample, 'white');
});

test('parses germantechno3-arranged: aliases, peak, cpm bpm, take suffix', () => {
  const info = parseArrangeTrack(
    read('refs/strudel/github/dotcomdudee/strudel-tracks/germantechno3-arranged.js'),
  );
  assert.ok(info);
  assert.equal(info.total, 224);
  assert.equal(info.timeline.length, 9);
  assert.equal(info.bpm, 130);
  assert.equal(info.timeline[0].name, 'sec2');
  assert.equal(info.timeline[0].values.hats8, 1);
  assert.equal(info.timeline[0].values.hats16, 1);
  assert.equal(info.timeline[0].values.clap, 0);
  assert.equal(info.timeline[2].name, 'sec5');
  assert.equal(info.timeline[4].name, 'peak');
  assert.equal(info.timeline[4].values.arp, 1);
  assert.ok(info.instruments.some((x) => x.name === 'lowpulse'));
  assert.equal(info.instruments.find((x) => x.name === 'hats8').sample, 'hh');
});

test('resolves inline stack and direct pattern sections', () => {
  const src = `
let bd = s("bd")
let sd = s("sd")
arrange(
  [4, stack(bd, sd)],  // both
  [8, bd],             // only kick
)`;
  const info = parseArrangeTrack(src);
  assert.ok(info);
  assert.equal(info.total, 12);
  assert.equal(info.timeline.length, 2);
  assert.equal(info.timeline[0].name, 'SEC 1');
  assert.equal(info.timeline[0].values.bd, 1);
  assert.equal(info.timeline[0].values.sd, 1);
  assert.equal(info.timeline[1].name, 'bd');
  assert.equal(info.timeline[1].values.sd, 0);
});

test('ignores arrange inside comments and strings', () => {
  const src = `
// arrange([1, fake])
let bd = s("bd")
const text = "arrange([1, fake])"
arrange([4, bd]).take(4)
`;
  const info = parseArrangeTrack(src);
  assert.ok(info);
  assert.equal(info.total, 4);
  assert.equal(info.timeline.length, 1);
  assert.equal(info.timeline[0].values.bd, 1);
});

test('returns null when there is no arrange', () => {
  assert.equal(parseArrangeTrack('let bd = s("bd")'), null);
});

test('form-driven arrange wins over helper top-level arrange declarations', () => {
  const src = `
const FILL = arrange([1, s("bd")], [6, silence], [1, s("sd")])
const arc = (pts) => arrange([pts[0], s("bd")])
const FORM = [
  { name: 'HEAD', bars: 8, values: { kick: 1, pad: 1 } },
  { name: 'TAIL', bars: 4, values: { kick: 0, pad: 1 } },
]
$: arrange(...FORM.map((s) => [s.bars, SCENES[s.name]]))
`;
  const info = parseArrangeTrack(src);
  assert.ok(info);
  assert.equal(info.kind, 'arrange');
  assert.equal(info.total, 12);
  assert.deepEqual(info.timeline.map((s) => [s.name, s.length]), [['HEAD', 8], ['TAIL', 4]]);
  assert.equal(info.timeline[0].values.kick, 1);
  assert.equal(info.timeline[1].values.kick, 0);
});
