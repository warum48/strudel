// Reusable percussion pattern-instruments for the STRUDEX panel.
//
// Each helper is a pure factory over core/mini: its plan*(P, bar) function is
// the shared score used by the visualizer/tests, and the helper turns the same
// options into native Strudel events. Patterns stay in the host track; these
// are engines (mechanisms), not fixed grooves.

export const GHOST_WOOD_PARAMS = [
  { key: 'vol', label: 'vol', def: 0.3, min: 0, max: 1.5, step: 0.01 },
  { key: 'dens', label: 'dens', def: 0.8, min: 0, max: 1, step: 0.01 },
  { key: 'fill', label: 'fill', def: 0.18, min: 0, max: 1, step: 0.01 },
  { key: 'spread', label: 'spread', def: 0.5, min: 0, max: 1, step: 0.01 },
  { key: 'room', label: 'room', def: 0, min: 0, max: 1, step: 0.01 },
];

export const GLASS_HAT_PARAMS = [
  { key: 'vol', label: 'vol', def: 0.95, min: 0, max: 2, step: 0.01 },
  { key: 'dens', label: 'dens', def: 1, min: 0, max: 1, step: 0.01 },
  { key: 'fill', label: 'fill', def: 1, min: 0, max: 1, step: 0.01 },
  { key: 'spread', label: 'spread', def: 0.6, min: 0, max: 1, step: 0.01 },
  { key: 'room', label: 'room', def: 0, min: 0, max: 1, step: 0.01 },
];

export const FOLEY_BED_PARAMS = [
  { key: 'vol', label: 'vol', def: 0.2, min: 0, max: 1.5, step: 0.01 },
  { key: 'cut', label: 'cut', def: 2600, min: 50, max: 9000, step: 50 },
  { key: 'dens', label: 'dens', def: 1, min: 0, max: 1, step: 0.01 },
  { key: 'fill', label: 'fill', def: 1, min: 0, max: 1, step: 0.01 },
  { key: 'spread', label: 'spread', def: 1, min: 0, max: 1, step: 0.01 },
  { key: 'room', label: 'room', def: 0.4, min: 0, max: 1, step: 0.01 },
];

const defaultsOf = (params) => Object.fromEntries(params.map((p) => [p.key, p.def]));
export const GHOST_WOOD_DEFAULTS = defaultsOf(GHOST_WOOD_PARAMS);
export const GLASS_HAT_DEFAULTS = defaultsOf(GLASS_HAT_PARAMS);
export const FOLEY_BED_DEFAULTS = defaultsOf(FOLEY_BED_PARAMS);

// Stable tiny hash for the pure plans (not used by audio helpers).
const h01 = (a, b, c, d = 0) => {
  let x = (Math.imul(a | 0, 2654435761) ^ Math.imul(b | 0, 1597334677)
    ^ Math.imul(c | 0, 3812015801) ^ Math.imul(d | 0, 2971215073)) >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
};

const num = (v, def) => (Number.isFinite(Number(v)) ? Number(v) : def);

// ── pure plans (shared by tests / future TONE visualizers) ────────

const GHOST_BASE = [0.1875, 0.375, 0.5625, 0.75, 0.9375]; // x(5,16,3)
const BUG_BASE = [0.125, 0.3125, 0.5, 0.6875, 0.875]; // x(5,16,2)
const HAT_EVEN = [0, 2, 3, 5, 6, 8, 10, 11, 13, 14, 15]; // /16
const HAT_ODD = [0, 1, 3, 4, 6, 8, 9, 11, 12, 12.5, 14]; // /16 (12.5 = [x x] 32nd)

export function planGhostWood(P = {}, bar = 0) {
  const dens = Math.max(0, Math.min(1, num(P.dens, GHOST_WOOD_DEFAULTS.dens)));
  const fill = Math.max(0, Math.min(1, num(P.fill, GHOST_WOOD_DEFAULTS.fill)));
  const spread = Math.max(0, Math.min(1, num(P.spread, GHOST_WOOD_DEFAULTS.spread)));
  const out = [];
  for (let i = 0; i < GHOST_BASE.length; i++) {
    const pos = GHOST_BASE[i];
    const keep = h01(11, bar, i) < dens; // density = 1 - degradeBy probability
    if (!keep) continue;
    const ratchet = h01(13, bar, i) < fill ? 3 : 1;
    out.push({
      voice: 'ghost', layer: 'wood', pos, vel: 0.55 + 0.35 * h01(17, bar, i),
      pan: 0.5 + (0.5 - h01(19, bar, i)) * spread, ratchet, prob: 1,
    });
  }
  return out;
}

export function planGlassHat(P = {}, bar = 0) {
  const dens = Math.max(0, Math.min(1, num(P.dens, GLASS_HAT_DEFAULTS.dens)));
  const fill = Math.max(0, Math.min(1, num(P.fill, GLASS_HAT_DEFAULTS.fill)));
  const spread = Math.max(0, Math.min(1, num(P.spread, GLASS_HAT_DEFAULTS.spread)));
  const base = bar % 2 === 0 ? HAT_EVEN : HAT_ODD;
  const out = [];
  for (let i = 0; i < base.length; i++) {
    const pos = base[i] / 16;
    if (dens < 1 && h01(23, bar, i) >= dens) continue;
    let ratchet = 1;
    if ((bar % 4) === 3 && fill > 0 && pos >= 0.5) {
      const want = pos >= 0.75 ? 4 : pos >= 0.625 ? 2 : 1;
      ratchet = Math.max(1, Math.round(1 + (want - 1) * fill));
    }
    out.push({
      voice: 'hat', layer: 'glass', pos, vel: 0.45 + 0.45 * h01(29, bar, i),
      pan: 0.5 + (0.5 - h01(31, bar, i)) * spread, ratchet,
      sample: i, prob: 1,
    });
  }
  return out;
}

export function planFoleyBed(P = {}, bar = 0) {
  const dens = Math.max(0, Math.min(1, num(P.dens, FOLEY_BED_DEFAULTS.dens)));
  const fill = Math.max(0, Math.min(1, num(P.fill, FOLEY_BED_DEFAULTS.fill)));
  const spread = Math.max(0, Math.min(1, num(P.spread, FOLEY_BED_DEFAULTS.spread)));
  const out = [];
  if (h01(37, bar, 0) < dens) {
    out.push({ voice: 'bed', layer: 'gravel', pos: 0, dur: 1, vel: 0.3, pan: 0.5, ratchet: 1 });
  }
  if (dens > 0 && fill > 0 && h01(41, bar, 1) < fill) {
    out.push({ voice: 'bed', layer: 'gust', pos: 0, dur: 1, vel: 0.26, pan: 0.5, ratchet: 1 });
  }
  for (let i = 0; i < BUG_BASE.length; i++) {
    if (dens < 1 && h01(43, bar, i) >= dens) continue;
    out.push({
      voice: 'bed', layer: 'bug', pos: BUG_BASE[i], dur: 0.15, vel: 0.45,
      pan: 0.5 + (0.5 - h01(47, bar, i)) * spread, ratchet: 1,
    });
  }
  return out;
}

export const PERC_PLANS = {
  glassHat: planGlassHat,
  ghostWood: planGhostWood,
  foleyBed: planFoleyBed,
};

// ── helpers bound to real Strudel core/mini ───────────────────────

export function makePercPatterns({ core, mini }) {
  const { pure, signal, stack, silence } = core;
  const m = mini.m || mini.mini;
  const s = core.s;
  const rand = core.rand;
  const perlin = core.perlin;
  const sine = core.sine;

  const asPat = (o, name, def) => {
    const v = o[name];
    if (v == null) return pure(def);
    if (v && typeof v.fmap === 'function') return v;
    return pure(Number(v));
  };
  const panForSpread = (spread) => rand.fmap((r) => (sp) => 0.5 + (r - 0.5) * sp).appLeft(spread);

  const ghostWood = (opts = {}) => {
    const o = opts || {};
    const vol = asPat(o, 'vol', GHOST_WOOD_DEFAULTS.vol);
    const dens = asPat(o, 'dens', GHOST_WOOD_DEFAULTS.dens);
    const fill = asPat(o, 'fill', GHOST_WOOD_DEFAULTS.fill);
    const spread = asPat(o, 'spread', GHOST_WOOD_DEFAULTS.spread);
    const room = asPat(o, 'room', GHOST_WOOD_DEFAULTS.room);
    const gate = asPat(o, 'gate', 1);
    const drop = dens.fmap((d) => Math.max(0, Math.min(1, 1 - d)));
    const ghostPan = sine.fmap((s) => (sp) => 0.5 + s * sp / 2).appLeft(spread).slow(3);
    let pat = s('wood').n(m('0 1 1 0 1')).struct(m('x(5,16,3)'))
      .speed(perlin.range(0.8, 1.7).fast(3))
      .degradeBy(drop)
      .sometimesBy(fill, (p) => p.ply(3))
      .pan(ghostPan)
      .velocity(perlin.range(0.35, 1).fast(8))
      .room(room)
      .gain(vol.mul(gate))
      .label(String(o.label || 'ghostWood.ghost'));
    return pat;
  };
  ghostWood.params = GHOST_WOOD_PARAMS;
  ghostWood.defaults = GHOST_WOOD_DEFAULTS;
  ghostWood.plan = planGhostWood;

  const glassHat = (opts = {}) => {
    const o = opts || {};
    const vol = asPat(o, 'vol', GLASS_HAT_DEFAULTS.vol);
    const dens = asPat(o, 'dens', GLASS_HAT_DEFAULTS.dens);
    const fill = asPat(o, 'fill', GLASS_HAT_DEFAULTS.fill);
    const spread = asPat(o, 'spread', GLASS_HAT_DEFAULTS.spread);
    const room = asPat(o, 'room', GLASS_HAT_DEFAULTS.room);
    const gate = asPat(o, 'gate', 1);
    const plyPat = m('1 1 2 4')
      .fmap((v) => (f) => Math.max(1, Math.round(1 + (v - 1) * f)))
      .appLeft(fill);
    const drop = dens.fmap((d) => Math.max(0, Math.min(1, 1 - d)));
    const pat = s('glass').n(m('<0 2 1 3 2>*16'))
      .struct(m('<[x ~ x x ~ x x ~ x ~ x x ~ x x x] [x x ~ x x ~ x ~ x x ~ x [x x] ~ x ~]>'))
      .speed(m('2.4 1.9 3.1 2.2 2.7')).clip(0.6)
      .velocity(m('1 0.4 0.65 0.35 0.8 0.45 0.55'))
      .lastOf(4, (p) => p.ply(plyPat))
      .hpf(2500)
      .pan(panForSpread(spread))
      .degradeBy(drop)
      .room(room)
      .gain(vol.mul(gate))
      .label(String(o.label || 'glassHat.hat'));
    return pat;
  };
  glassHat.params = GLASS_HAT_PARAMS;
  glassHat.defaults = GLASS_HAT_DEFAULTS;
  glassHat.plan = planGlassHat;

  const foleyBed = (opts = {}) => {
    const o = opts || {};
    const vol = asPat(o, 'vol', FOLEY_BED_DEFAULTS.vol);
    const cut = asPat(o, 'cut', FOLEY_BED_DEFAULTS.cut);
    const dens = asPat(o, 'dens', FOLEY_BED_DEFAULTS.dens);
    const fill = asPat(o, 'fill', FOLEY_BED_DEFAULTS.fill);
    const spread = asPat(o, 'spread', FOLEY_BED_DEFAULTS.spread);
    const room = asPat(o, 'room', FOLEY_BED_DEFAULTS.room);
    const roomSize = asPat(o, 'roomSize', 5);
    const gate = asPat(o, 'gate', 1);
    const drop = dens.fmap((d) => Math.max(0, Math.min(1, 1 - d)));
    const bugPan = panForSpread(spread);
    const gravel = s('gravel').slow(4)
      .begin(m('<0.05 0.42 0.23 0.71>').slow(4))
      .end(m('<0.17 0.54 0.35 0.83>').slow(4))
      .speed(0.45).attack(0.8).release(1.5);
    const gust = s('gust').n(m('<0 1>')).speed(0.35).slow(2)
      .attack(0.9).release(1.4).sometimesBy(fill, (p) => p);
    const bug = s('bug').n(m('<0 1>')).struct(m('x(5,16,2)'))
      .speed(m('<1 0.5 1.5>')).velocity(0.45).pan(bugPan)
      .sometimesBy(drop, () => silence);
    const pat = stack(gravel, gust, bug)
      .lpf(cut)
      .room(room)
      .roomsize(roomSize)
      .gain(vol.mul(gate))
      .label(String(o.label || 'foleyBed.bed'));
    return pat;
  };
  foleyBed.params = FOLEY_BED_PARAMS;
  foleyBed.defaults = FOLEY_BED_DEFAULTS;
  foleyBed.plan = planFoleyBed;

  return { glassHat, ghostWood, foleyBed };
}
