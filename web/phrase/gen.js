import { S, phBarCount } from './state.js'
import { $ } from '/web/dom.js'
import { GEN_LABELS, generateBar } from '/web/phrase-gen.js'


export function phGenOpts() {
  return {
    steps: Math.max(1, Math.min(64, Number($('phGenSteps')?.value) || 16)),
    hits: Math.max(0, Math.min(32, Number($('phGenHits')?.value) || 0)),
    seed: Math.max(0, Number($('phGenSeed')?.value) || 0),
    rotate: 0,
  };
}

// The pattern is generated at the target bar's own length. A bar shorter than
// four steps cannot hold a pattern: generating there used to replace the whole
// bar with a single note (and "all bars" wiped the phrase), so it is refused.

export const PH_GEN_MIN = 4;

export const phGenAt = (kind, opts, barIndex) => {
  const steps = S.phBarSteps[barIndex] || opts.steps;
  if (steps < PH_GEN_MIN) return null;
  return generateBar(kind, { ...opts, steps });
};

export function phGenCommit(label) {
  S.fn.phSaveWorking();
  S.fn.phSaveDraft();
  S.fn.phRenderGrid();
  S.fn.phSetStatus(`${label} — Apply to code`);
  const info = $('phGenInfo');
  const all = !!$('phGenAll')?.checked;
  if (info) info.textContent = `${label} · seed ${phGenOpts().seed}${all ? ' · all bars' : ''}`;
}

export function phGenMake() {
  const i = S.fn.phActiveIndex();
  if (i < 0) return;
  const kind = $('phGenKind')?.value || 'euclid';
  const opts = phGenOpts();
  if (opts.hits < 1) { S.fn.phSetStatus('hits is 0 — nothing generated', true); return; }
  const all = !!$('phGenAll')?.checked;
  if (!all && S.fn.phLockedBar(i)) { S.fn.phSetStatus('layered bar is read-only', true); return; }
  if (S.phGenPair.bar !== i) S.phGenPair = { bar: i, side: 'A', A: null, B: null };
  const targets = all
    ? Array.from({ length: phBarCount() }, (_, b) => b).filter((b) => !S.fn.phLockedBar(b))
    : [i];
  const results = targets.map((b) => [b, phGenAt(kind, opts, b)]).filter(([, t]) => t);
  if (!results.length) {
    S.fn.phSetStatus(`nothing generated — bars are too short (min ${PH_GEN_MIN} steps)`, true);
    return;
  }
  const skipped = targets.length - results.length;
  S.fn.phPushUndo();
  for (const [b, tokens] of results) {
    if (all) {
      S.phWorkingBars[b] = tokens;
    } else {
      S.phGenPair[S.phGenPair.side] = tokens;
      S.phWorkingBars[i] = tokens;
    }
  }
  const label = `${GEN_LABELS[kind] || kind} ${all ? 'all' : S.phGenPair.side}`
    + (all ? ` · ${results.length} bar${results.length === 1 ? '' : 's'}${skipped ? ` (${skipped} skipped)` : ''}` : '');
  phGenCommit(label);
}

export function phGenAB() {
  const i = S.fn.phActiveIndex();
  if (i < 0 || S.fn.phLockedBar(i)) return;
  const kind = $('phGenKind')?.value || 'euclid';
  const opts = phGenOpts();
  if (opts.hits < 1) { S.fn.phSetStatus('hits is 0 — nothing generated', true); return; }
  if (S.phGenPair.bar !== i) {
    const a = phGenAt(kind, opts, i);
    const b = phGenAt(kind, { ...opts, seed: opts.seed + 1 }, i);
    if (!a || !b) { S.fn.phSetStatus(`nothing generated — bar is shorter than ${PH_GEN_MIN} steps`, true); return; }
    S.phGenPair = { bar: i, side: 'A', A: a, B: b };
  }
  const other = S.phGenPair.side === 'A' ? 'B' : 'A';
  S.phGenPair.side = other;
  S.fn.phPushUndo();
  S.phWorkingBars[i] = S.phGenPair[other];
  phGenCommit(`variant ${other}`);
}
