// FM6 pure patch layer: all 154 engine parameters, the ten stock presets from
// the original FM6 prototype, macro multipliers and the flattening into the
// exact `set_param(0..153)` order of fm6_core.hpp. No DOM, no audio: Node tests
// can verify every patch and macro directly.

export const OP_KEYS = [
  'on', 'mode', 'coarse', 'fine', 'det', 'ol', 'vel', 'ams', 'rs', 'bp',
  'ld', 'rd', 'lc', 'rc', 'r1', 'r2', 'r3', 'r4', 'l1', 'l2', 'l3', 'l4',
];

export const GLOBAL_KEYS = [
  'alg', 'fb', 'oks', 'transpose',
  'lfo_spd', 'lfo_dly', 'lfo_pmd', 'lfo_amd', 'lfo_sync', 'lfo_wave', 'lfo_pms',
  'pr1', 'pr2', 'pr3', 'pr4', 'pl1', 'pl2', 'pl3', 'pl4',
  'volume', 'bend', 'voices',
];

export const OP_FIELDS = OP_KEYS.map((key, id) => ({ key, id }));
export const GLOBAL_FIELDS = GLOBAL_KEYS.map((key, id) => ({ key, id: 132 + id }));

export const ENGINE_KEYS = [];
for (let i = 0; i < 6; i++) {
  for (const k of OP_KEYS) ENGINE_KEYS.push(`op${i + 1}_${k}`);
}
ENGINE_KEYS.push(...GLOBAL_KEYS);

export const ENGINE_PARAM_COUNT = ENGINE_KEYS.length; // 154

export const MACRO_DEFAULTS = {
  atk: 1,
  dec: 1,
  rel: 1,
  sus: 1,
  car_atk: 0,
  car_dec: 0,
  mod_atk: 0,
  mod_dec: 0,
  bright: 0,
  spread: 0,
  lfo_rate: 1,
  lfo_depth: 1,
};

export const FX_DEFAULTS = {
  vol: 0.75,
  cut: 9000,
  room: 0.25,
  dly: 0.12,
  dlytime: 0.375,
  dlyfb: 0.35,
};

// FM6 algorithm routing table (same as fm6_core.hpp AL[]).
export const ALG_ROUTES = [
  '21435465', '21435465', '21325465', '21325465', '214365', '214365',
  '21435365', '21435365', '21435365', '21325464', '21325464', '21435363',
  '21435363', '21435464', '21435464', '2131514365', '2131514365',
  '2131415465', '21326465', '31325464', '31326465', '21636465', '326465',
  '636465', '6465', '325464', '325464', '214354', '4365', '4354', '65', '',
];

export function algCarriers(alg) {
  const route = ALG_ROUTES[Math.max(0, Math.min(ALG_ROUTES.length - 1, Math.round(Number(alg) || 0)))];
  const mods = new Set();
  for (let i = 0; i < route.length; i += 2) mods.add(Number(route[i]) - 1);
  const out = [];
  for (let i = 0; i < 6; i++) if (!mods.has(i)) out.push(i);
  return out;
}

export function algLinks(alg) {
  const route = ALG_ROUTES[Math.max(0, Math.min(ALG_ROUTES.length - 1, Math.round(Number(alg) || 0)))];
  const links = [];
  for (let i = 0; i < route.length; i += 2) links.push([Number(route[i]), Number(route[i + 1])]);
  return links;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

// FM6 envelope rates (0..99) for a time in seconds. Kept in sync with the
// prototype: the engine advances by `0.28 * 2^(rate*0.16)` units/sec, attacks
// also accelerate by `(2 + (99-c)/8)`.
export function attackRate(sec, peak = 99) {
  const t = Math.max(0.0005, num(sec, 0.01));
  const need = 12.36 * clamp(peak, 1, 99) / 99;
  return clamp(Math.round((Math.log2(need / t) + 1.8365) / 0.16), 5, 99);
}

export function fallRate(sec, delta) {
  const t = Math.max(0.0005, num(sec, 0.01));
  const d = Math.max(1, num(delta, 1));
  return clamp(Math.round((Math.log2(d / t) + 1.8365) / 0.16), 5, 99);
}

export function rateToSeconds(rate, delta, attack = false, peak = 99) {
  const s = 0.28 * Math.pow(2, clamp(num(rate, 40), 0, 99) * 0.16);
  if (attack) {
    const need = 12.36 * clamp(peak, 1, 99) / 99;
    return need / s;
  }
  return Math.max(1, num(delta, 1)) / s;
}

// ---- stock presets (exact definitions from the original FM6 prototype) ----
const E = {
  k: [99, 99, 99, 99, 99, 99, 99, 0],
  ep: [95, 28, 22, 55, 99, 75, 0, 0],
  bass: [99, 55, 35, 60, 99, 80, 60, 0],
  br: [62, 40, 30, 55, 99, 92, 85, 0],
  str: [42, 35, 30, 42, 90, 99, 95, 0],
  bell: [99, 30, 20, 28, 99, 70, 0, 0],
  mal: [99, 60, 45, 60, 99, 45, 0, 0],
  org: [99, 99, 99, 75, 99, 99, 99, 0],
  pad: [30, 25, 20, 30, 85, 99, 90, 0],
  clk: [99, 75, 60, 70, 99, 30, 0, 0],
};

function op(coarse, ol, env, det, extra = {}) {
  const rates = (E[env] || E.ep).slice(0, 4);
  const levels = (E[env] || E.ep).slice(4);
  return {
    on: 1, mode: 0, coarse, fine: 0, det: det == null ? 7 : det, ol,
    vel: 2, ams: 0, rs: 1, bp: 39, ld: 0, rd: 0, lc: 0, rc: 0,
    r: rates, l: levels, ...extra,
  };
}

function mk(name, alg, fb, s, extra = {}) {
  const ops = s.split(' ').map((t) => {
    const [c, o, e, d] = t.split(',');
    return op(Number(c), Number(o), e, d === undefined ? 7 : Number(d));
  });
  while (ops.length < 6) {
    ops.push(op(1, 0, 'k', 7, { on: 0 }));
  }
  const lfo = { spd: 35, dly: 0, pmd: 0, amd: 0, sync: 0, wave: 0, pms: 3 };
  const base = {
    name, alg: alg - 1, fb, oks: 1, transpose: 0, lfo,
    pr: [99, 99, 99, 99], pl: [50, 50, 50, 50], ops,
  };
  return { ...base, ...extra, lfo: { ...lfo, ...(extra.lfo || {}) }, ops: extra.ops || ops };
}

const lfo = (spd, dly, pmd) => ({ lfo: { spd, dly, pmd, amd: 0, sync: 0, wave: 4, pms: 3 } });

const RAW_PRESETS = [
  mk('E.Piano', 5, 6, '1,99,ep 14,58,clk 1,99,ep,8 1,75,ep 1,99,ep,6 1,69,ep'),
  mk('Solid Bass', 16, 5, '1,99,bass 1,78,bass 0,65,mal 1,60,bass 2,58,clk 1,50,mal', { transpose: -12 }),
  mk('Brass', 22, 7, '1,99,br 1,78,br 1,99,br,9 1,90,br,5 1,99,br 1,76,br', lfo(36, 40, 8)),
  mk('Strings', 2, 6, '1,99,str 1,70,str 1,99,str,10 1,72,str,4 2,62,str 3,48,str', lfo(34, 30, 10)),
  mk('Tubular Bell', 5, 5, '1,99,bell 3,75,bell 1,99,bell,9 3,72,bell 2,80,bell 7,70,mal'),
  mk('Marimba', 7, 0, '1,99,mal 4,68,clk 1,85,mal 10,55,clk 1,40,clk 1,30,clk'),
  mk('Organ', 32, 4, '0,95,org 1,92,org 2,85,org 3,75,org 4,70,org 8,62,org'),
  mk('Clav', 3, 6, '1,99,ep 3,80,mal 1,70,mal 1,95,ep,9 5,75,mal 1,65,ep'),
  mk('Glass Pad', 19, 4, '1,99,pad 2,60,pad 4,52,pad 1,92,pad,10 1,88,pad,4 3,66,pad', lfo(22, 20, 9)),
  mk('Metal Hit', 5, 7, '1,99,bell 1,88,bell 1,90,mal 1,85,mal 3,80,bell 11,82,mal'),
];

// Same tiny fine-tune edits as the prototype.
RAW_PRESETS[4].ops[1].fine = 50;
RAW_PRESETS[4].ops[3].fine = 0;
RAW_PRESETS[4].ops[5].fine = 50;
RAW_PRESETS[9].ops[1].fine = 41;
RAW_PRESETS[9].ops[3].fine = 73;

// Strings 1.7 (was 2.2): at 2.2 a 4-note Jazz Pad chord clipped at default vol;
// 1.7 keeps the default probe comfortably under -1 dBFS with 0 clipped samples.
const PRESET_VOL = { Strings: 1.7, 'Glass Pad': 2.6, Organ: 1.4 };

function toEnginePatch(p) {
  const out = {};
  for (let i = 0; i < 6; i++) {
    const o = p.ops[i];
    const pre = `op${i + 1}_`;
    out[`${pre}on`] = o.on;
    out[`${pre}mode`] = o.mode;
    out[`${pre}coarse`] = o.coarse;
    out[`${pre}fine`] = o.fine;
    out[`${pre}det`] = o.det;
    out[`${pre}ol`] = o.ol;
    out[`${pre}vel`] = o.vel;
    out[`${pre}ams`] = o.ams;
    out[`${pre}rs`] = o.rs;
    out[`${pre}bp`] = o.bp;
    out[`${pre}ld`] = o.ld;
    out[`${pre}rd`] = o.rd;
    out[`${pre}lc`] = o.lc;
    out[`${pre}rc`] = o.rc;
    for (let k = 0; k < 4; k++) out[`${pre}r${k + 1}`] = o.r[k];
    for (let k = 0; k < 4; k++) out[`${pre}l${k + 1}`] = o.l[k];
  }
  out.alg = p.alg;
  out.fb = p.fb;
  out.oks = p.oks;
  out.transpose = p.transpose;
  out.lfo_spd = p.lfo.spd;
  out.lfo_dly = p.lfo.dly;
  out.lfo_pmd = p.lfo.pmd;
  out.lfo_amd = p.lfo.amd;
  out.lfo_sync = p.lfo.sync;
  out.lfo_wave = p.lfo.wave;
  out.lfo_pms = p.lfo.pms;
  for (let k = 0; k < 4; k++) out[`pr${k + 1}`] = p.pr[k];
  for (let k = 0; k < 4; k++) out[`pl${k + 1}`] = p.pl[k];
  out.volume = PRESET_VOL[p.name] ?? 1;
  out.bend = 2;
  out.voices = 1;
  return out;
}

export const FM6_PRESET_NAMES = RAW_PRESETS.map((p) => p.name);
export const FM6_PRESETS = Object.fromEntries(
  RAW_PRESETS.map((p) => [p.name, toEnginePatch(p)]),
);

export function stockPresetSnapshot(name) {
  const key = FM6_PRESETS[name] ? name : FM6_PRESET_NAMES[0];
  return {
    schema: 1,
    name: key,
    patch: { ...FM6_PRESETS[key] },
    macros: { ...MACRO_DEFAULTS },
  };
}

export const FM6_DEFAULT_PATCH = { ...FM6_PRESETS[FM6_PRESET_NAMES[0]] };

const OP_STAGE = {
  r1: { kind: 'attack', next: 'l1', prev: 'l4' },
  r2: { kind: 'decay', next: 'l2', prev: 'l1' },
  r3: { kind: 'decay', next: 'l3', prev: 'l2' },
  r4: { kind: 'release', next: 'l4', prev: 'l3' },
};

// Convert an absolute patch object + macro multipliers into the 154 floats the
// WASM engine expects. Defaults are neutral: atk/dec/rel/sus/lfo_rate/lfo_depth
// = 1 and the offsets = 0 leave every engine value byte-identical.
export function buildEnginePatch(patch, macros = {}) {
  const p = { ...FM6_DEFAULT_PATCH, ...(patch || {}) };
  const M = { ...MACRO_DEFAULTS, ...(macros || {}) };
  const alg = clamp(Math.round(num(p.alg, 0)), 0, 31);
  const carriers = new Set(algCarriers(alg));
  const flat = new Array(ENGINE_PARAM_COUNT).fill(0);
  const opStart = 0;

  for (let i = 0; i < 6; i++) {
    const pre = `op${i + 1}_`;
    const carrier = carriers.has(i);
    const o = {};
    for (const k of OP_KEYS) o[k] = num(p[pre + k], 0);
    o.alg = alg;

    // sustain level multiplier (L3 is the held level in the 4-stage ENV)
    if (num(M.sus, 1) !== 1) o.l3 = clamp(o.l3 * num(M.sus, 1), 0, 99);

    for (const [rk, info] of Object.entries(OP_STAGE)) {
      const mult = info.kind === 'attack' ? num(M.atk, 1) : info.kind === 'release' ? num(M.rel, 1) : num(M.dec, 1);
      if (mult !== 1) {
        const peak = info.kind === 'attack' ? Math.max(1, o[info.next] - o[info.prev]) : 1;
        const delta = info.kind === 'attack' ? peak : Math.max(1, Math.abs(o[info.prev] - o[info.next]));
        const sec = rateToSeconds(o[rk], delta, info.kind === 'attack', info.kind === 'attack' ? o[info.next] : 99);
        o[rk] = info.kind === 'attack'
          ? attackRate(sec * mult, o[info.next])
          : fallRate(sec * mult, delta);
      }
    }

    // carrier / modulator attack and decay rate offsets (HTML volca macros)
    const offA = carrier ? num(M.car_atk, 0) : num(M.mod_atk, 0);
    const offD = carrier ? num(M.car_dec, 0) : num(M.mod_dec, 0);
    if (offA) o.r1 = clamp(o.r1 - offA * 0.7, 0, 99);
    if (offD) {
      o.r2 = clamp(o.r2 - offD * 0.7, 0, 99);
      o.r3 = clamp(o.r3 - offD * 0.7, 0, 99);
    }

    // brightness raises modulator output levels, spread detunes pairs
    if (!carrier && num(M.bright, 0)) o.ol = clamp(o.ol + num(M.bright, 0), 0, 99);
    if (num(M.spread, 0)) o.det = o.det + (i % 2 ? num(M.spread, 0) : -num(M.spread, 0));

    for (let k = 0; k < OP_KEYS.length; k++) {
      const key = OP_KEYS[k];
      flat[opStart + i * OP_KEYS.length + k] = o[key];
    }
  }

  const globals = {
    alg,
    fb: clamp(num(p.fb, 0), 0, 7),
    oks: num(p.oks, 0) > 0 ? 1 : 0,
    transpose: clamp(num(p.transpose, 0), -24, 24),
    lfo_spd: clamp(num(p.lfo_spd, 0) * num(M.lfo_rate, 1), 0, 99),
    lfo_dly: clamp(num(p.lfo_dly, 0), 0, 99),
    lfo_pmd: clamp(num(p.lfo_pmd, 0) * num(M.lfo_depth, 1), 0, 99),
    lfo_amd: clamp(num(p.lfo_amd, 0) * num(M.lfo_depth, 1), 0, 99),
    lfo_sync: num(p.lfo_sync, 0) > 0 ? 1 : 0,
    lfo_wave: clamp(Math.round(num(p.lfo_wave, 0)), 0, 5),
    lfo_pms: clamp(Math.round(num(p.lfo_pms, 0)), 0, 7),
    pr1: clamp(num(p.pr1, 50), 0, 99),
    pr2: clamp(num(p.pr2, 50), 0, 99),
    pr3: clamp(num(p.pr3, 50), 0, 99),
    pr4: clamp(num(p.pr4, 50), 0, 99),
    pl1: clamp(num(p.pl1, 50), 0, 99),
    pl2: clamp(num(p.pl2, 50), 0, 99),
    pl3: clamp(num(p.pl3, 50), 0, 99),
    pl4: clamp(num(p.pl4, 50), 0, 99),
    volume: clamp(num(p.volume, 1), 0, 4),
    bend: clamp(num(p.bend, 2), 0, 12),
    voices: 1, // one pooled worklet node plays one note
  };
  for (let k = 0; k < GLOBAL_KEYS.length; k++) flat[132 + k] = globals[GLOBAL_KEYS[k]];
  return flat;
}

// Maximum release time (seconds) so the pooled node can keep its tail alive.
export function patchReleaseSeconds(patch, macros = {}) {
  const p = { ...FM6_DEFAULT_PATCH, ...(patch || {}) };
  const M = { ...MACRO_DEFAULTS, ...(macros || {}) };
  let tail = 0.08;
  for (let i = 1; i <= 6; i++) {
    const pre = `op${i}_`;
    const l3 = clamp(num(p[`${pre}l3`], 0) * num(M.sus, 1), 0, 99);
    const l4 = num(p[`${pre}l4`], 0);
    const delta = Math.max(1, Math.abs(l3 - l4));
    tail = Math.max(tail, rateToSeconds(num(p[`${pre}r4`], 60), delta) * num(M.rel, 1));
  }
  return clamp(tail, 0.05, 20) + 0.15;
}

export function enginePatchKey(flat) {
  return flat.map((v) => Math.round(Number(v) * 1000)).join(',');
}
