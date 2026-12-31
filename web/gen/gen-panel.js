// Generator brain + its settings panel. Imports nothing from web/phrase/:
// the facade hands it exactly two editor methods:
//   getContext()                       -> { mode, bar, bars, steps, kitIds, bpm, locked, src }
//   insertBars([{ bar, tokens } | { bar, lanes }], status) -> undo/draft/redraw in the editor
// Locked (multi-layer) bars and bars shorter than 4 steps are skipped, as before.

import { GEN_KINDS, GEN_LABELS, generateBar } from './note-gen.js';
import { generateDrumsForBpm, phBpmFromSource } from './drum-gen.js';
import { $ } from '/web/dom.js';

export { GEN_KINDS, GEN_LABELS };
export const PH_GEN_MIN = 4;

export function genPanelHTML() {
  return `<div class="ph-gen" id="phGen">
      <span class="ph-gen-notes">
        <label>gen <select id="phGenKind"></select></label>
        <label>steps <input id="phGenSteps" type="number" min="1" max="64" value="16" /></label>
        <label>hits <input id="phGenHits" type="number" min="0" max="32" value="5" /></label>
        <label>seed <input id="phGenSeed" type="number" min="0" max="999" value="7" /></label>
        <label class="ph-prev"><input type="checkbox" id="phGenAll" /> all bars</label>
        <button type="button" id="phGenMake" title="generate into this bar">generate</button>
        <button type="button" id="phGenAB" title="switch between two generated variants">A/B</button>
      </span>
      <button type="button" id="phDrumGen" title="generate a random groove from the track BPM">random</button>
      <span class="ph-hint" id="phGenInfo"></span>
    </div>`;
}

export function initGenPanel({ getContext, insertBars }) {
  let pair = { bar: -1, side: 'A', A: null, B: null };
  let lastStatus = '';

  const opts = () => ({
    kind: $('phGenKind')?.value || 'walk',
    steps: Math.max(1, Math.min(64, Number($('phGenSteps')?.value) || 16)),
    hits: Math.max(0, Math.min(32, Number($('phGenHits')?.value) || 0)),
    seed: Math.max(0, Number($('phGenSeed')?.value) || 0),
    rotate: 0,
  });
  const setInfo = (label, seed, all) => {
    const info = $('phGenInfo');
    if (info) info.textContent = `${label} · seed ${seed}${all ? ' · all bars' : ''}`;
  };
  const barTokens = (kind, o, steps) => (steps < PH_GEN_MIN ? null : generateBar(kind, { ...o, steps }));

  function make() {
    const ctx = getContext();
    if (ctx.mode !== 'notes') return;
    const o = opts();
    if (o.hits < 1) { insertBars([], 'hits is 0 — nothing generated', true); return; }
    const all = !!$('phGenAll')?.checked;
    const targets = all
      ? Array.from({ length: ctx.bars }, (_, b) => b).filter((b) => !ctx.locked[b])
      : [ctx.bar];
    if (!all && (ctx.bar < 0 || ctx.locked[ctx.bar])) {
      insertBars([], 'layered bar is read-only', true);
      return;
    }
    const items = targets
      .map((b) => ({ bar: b, tokens: barTokens(o.kind, o, ctx.steps[b] || o.steps) }))
      .filter((it) => it.tokens);
    if (!items.length) {
      insertBars([], `nothing generated — bars are too short (min ${PH_GEN_MIN} steps)`, true);
      return;
    }
    const skipped = targets.length - items.length;
    if (pair.bar !== ctx.bar) pair = { bar: ctx.bar, side: 'A', A: null, B: null };
    const payload = all
      ? items
      : items.map((it) => {
        pair[pair.side] = it.tokens;
        return { bar: it.bar, tokens: it.tokens };
      });
    const label = `${GEN_LABELS[o.kind] || o.kind} ${all ? 'all' : pair.side}`
      + (all ? ` · ${items.length} bar${items.length === 1 ? '' : 's'}${skipped ? ` (${skipped} skipped)` : ''}` : '');
    insertBars(payload, `${label} — Apply to code`);
    setInfo(label, o.seed, all);
  }

  function ab() {
    const ctx = getContext();
    if (ctx.mode !== 'notes' || ctx.bar < 0 || ctx.locked[ctx.bar]) return;
    const o = opts();
    if (o.hits < 1) { insertBars([], 'hits is 0 — nothing generated', true); return; }
    const steps = ctx.steps[ctx.bar] || o.steps;
    // make() fills only pair.A (side 'A'); ab() must generate the missing B
    // instead of inserting null when toggling after a generate.
    if (pair.bar !== ctx.bar || !pair.A || !pair.B) {
      const a = pair.bar === ctx.bar && pair.A ? pair.A : barTokens(o.kind, o, steps);
      const b = barTokens(o.kind, { ...o, seed: o.seed + 1 }, steps);
      if (!a || !b) {
        insertBars([], `nothing generated — bar is shorter than ${PH_GEN_MIN} steps`, true);
        return;
      }
      pair = { bar: ctx.bar, side: 'A', A: a, B: b };
    }
    pair.side = pair.side === 'A' ? 'B' : 'A';
    insertBars([{ bar: ctx.bar, tokens: pair[pair.side] }], `variant ${pair.side} — Apply to code`);
    setInfo(`variant ${pair.side}`, o.seed, false);
  }

  function random() {
    const ctx = getContext();
    if (ctx.mode !== 'drums' || !ctx.kitIds.length) return;
    const src = ctx.src || '';
    let bpm = Number(ctx.bpm) || 0;
    const fallback = !(bpm > 0);
    if (fallback) bpm = phBpmFromSource(src);
    const noBpm = !(bpm > 0);
    if (noBpm) bpm = 120;
    const steps = Math.max(4, Math.min(64, ctx.steps[ctx.bar] || 16));
    const bars = Math.max(1, Math.min(8, ctx.bars || 1));
    const seed = Math.floor(Math.random() * 90000) + 1;
    const out = generateDrumsForBpm(bpm, { kitIds: ctx.kitIds, steps, bars, seed });
    const items = [];
    for (let b = 0; b < bars; b++) {
      const lanes = {};
      for (const id of ctx.kitIds) lanes[id] = (out.bars[id]?.[b] || []).slice();
      items.push({ bar: b, lanes });
    }
    const bpmTxt = Math.round(bpm * 10) / 10;
    insertBars(items, `random ${out.style.label} · ${bpmTxt} BPM${noBpm ? ' (no BPM in code — used 120)' : ''} · ${out.active.length} lanes · seed ${seed} — Apply to code`);
    setInfo(`random · ${out.style.label}`, seed, false);
  }

  function reset() {
    pair = { bar: -1, side: 'A', A: null, B: null };
  }

  return { make, ab, random, reset, opts };
}
