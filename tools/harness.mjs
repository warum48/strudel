// Shared runner for the Node track checkers.
//
// One place for the Strudel/panel eval scope, the fake slider/setCpm stubs,
// the loudness override import and the recursive tracks/ walker. Checkers keep
// their own pass/fail logic and report formats.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import * as core from '@strudel/core';
import * as mini from '@strudel/mini';
import * as tonal from '@strudel/tonal';
import './viz-stub.mjs';
import { panelHelpers } from './panel-helpers.mjs';
import { wrapLabels, wrapLabeled } from './strudel-env.mjs';
import { loudVolumes } from './loud.mjs';
import { publishTrackHarmony } from '../web/harmony-bus.js';

mini.miniAllStrings();

export { core, mini, tonal, wrapLabels, wrapLabeled, loudVolumes };

export function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((e) => {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) return walk(p);
      return e.name.endsWith('.js') ? [p] : [];
    });
}

// Strudel eval scope for one track run: core + mini + tonal + panel helpers,
// a recording P(), slider() backed by a live signal, and no-op setcpm/setcps.
export function makeContext(pats, extra = {}) {
  return {
    ...core,
    ...mini,
    ...tonal,
    ...panelHelpers(core, mini),
    P: (p) => {
      pats.push(p);
      return p;
    },
    slider: (v) => core.signal(() => v),
    setcpm: () => {},
    setcps: () => {},
    console,
    ...extra,
  };
}

export function execute(ctx, code, filename = 'probe') {
  // Track-level harmony (const HARMONY = {...}) becomes a Harmony Bus leader
  // before the track's own lanes and helpers are evaluated.
  publishTrackHarmony({ core, mini, src: code });
  vm.createContext(ctx);
  return vm.runInContext(code, ctx, { filename: path.basename(filename) });
}
