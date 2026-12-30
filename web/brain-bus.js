// Brain bus: exact-note sharing on top of web/cv-bus.js.
//
// A brain (Aether Pads, FM6 Arp/Riff/Jazz brains, ...) publishes its planned
// bar events under a named bus, one key per owner so two leaders never
// overwrite each other:
//
//   Brain.aether.pads -> { bar, owner, source, brain, leader, events: [...] }
//
// Each event is `{ bar, slot, midi, dur, vel }` with `slot` in 16th steps
// (0..15) and `dur` in bars. A `listen` brain reads another owner's events and
// re-voices them through its own voice without re-running the generator.

import { publishBus, readBus, getBus, getBusMeta, listBusMetas } from './cv-bus.js';

export const BRAIN_BUS = 'Brain';

// Preferred owner order for `listen_owner: 'auto'`.
export const BRAIN_OWNER_ORDER = ['aether', 'arp', 'riff', 'jazzPad', 'jazzSolo', 'fm6'];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

export function normalizeBrainEvents(events) {
  if (!Array.isArray(events)) return [];
  const out = [];
  for (const e of events) {
    if (!e || typeof e !== 'object') continue;
    const midi = num(e.midi, NaN);
    if (!Number.isFinite(midi)) continue;
    const slot = clamp(Math.round(num(e.slot, 0)), 0, 15);
    const dur = Math.max(0.01, num(e.dur, 0.25));
    const vel = clamp(num(e.vel, 0.85), 0.01, 2);
    out.push({ bar: num(e.bar, 0), slot, midi, dur, vel });
  }
  return out;
}

export function publishBrainState(busName, owner, statePattern, meta = {}) {
  if (!busName || !owner || !statePattern) return;
  const bus = String(busName);
  const id = String(owner);
  const tag = { kind: 'brain', owner: id, ...meta };
  publishBus(`${bus}.${id}`, statePattern, tag);
  // Generic Brain.state: the first published leader owns it, so a second lane
  // cannot silently replace the first one.
  const generic = `${bus}.state`;
  const current = getBusMeta(generic);
  if (!getBus(generic) || !current || current.owner === id) {
    publishBus(generic, statePattern, { ...tag, leader: meta.leader !== false });
  }
}

export function listBrainOwners(busName = BRAIN_BUS) {
  const prefix = `${String(busName)}.`;
  const out = [];
  for (const m of listBusMetas()) {
    if (!m.name.startsWith(prefix) || m.name === `${busName}.state`) continue;
    if (m.kind !== 'brain') continue;
    out.push({ ...m, busKey: m.name, owner: m.owner || m.name.slice(prefix.length) });
  }
  return out;
}

function ownerKey(meta) {
  return String(meta?.brain || meta?.source || meta?.owner || '');
}

function matchesFilter(filter, meta, state) {
  const f = String(filter || 'auto').toLowerCase();
  if (!f || f === 'auto') return true;
  const owner = String(meta?.owner || state?.owner || '').toLowerCase();
  const source = String(meta?.source || state?.source || '').toLowerCase();
  const brain = String(meta?.brain || state?.brain || source).toLowerCase();
  const all = `${owner} ${source} ${brain}`;
  if (f === 'aether') return owner === 'aether' || source === 'aether' || owner.startsWith('aether') || source.startsWith('aether');
  if (f === 'fm6') return source === 'fm6' || owner.startsWith('fm6') || brain === 'fm6';
  if (f === 'arp') return brain === 'arp' || source === 'arp';
  if (f === 'riff') return brain === 'riff' || source === 'riff';
  if (f === 'jazzpad') return brain === 'jazzpad' || source === 'jazzpad';
  if (f === 'jazzsolo') return brain === 'jazzsolo' || source === 'jazzsolo';
  return owner === f || source === f || brain === f || all.includes(f);
}

function priorityOf(meta) {
  const k = ownerKey(meta);
  const i = BRAIN_OWNER_ORDER.indexOf(k);
  return i >= 0 ? i : BRAIN_OWNER_ORDER.length;
}

// Read the published brain state at `time` (cycles). `owner` can be an owner
// filter id ('auto', 'aether', 'fm6', 'arp', 'riff', 'jazzpad', 'jazzsolo') or
// an explicit owner label. `excludeOwner` keeps a lane from listening to itself.
export function readBrainState(busName = BRAIN_BUS, time = 0, owner = 'auto', opts = {}) {
  const bus = String(busName || BRAIN_BUS);
  const filter = String(owner == null ? 'auto' : owner);
  const exclude = opts?.excludeOwner != null ? String(opts.excludeOwner) : null;
  const explicit = filter && filter !== 'auto'
    ? listBrainOwners(bus).filter((m) => String(m.owner) === filter || m.busKey === `${bus}.${filter}`)
    : [];
  let candidates = explicit;
  if (!candidates.length) {
    candidates = listBrainOwners(bus);
  }
  if (!candidates.length) {
    const generic = readBus(`${bus}.state`, time);
    if (!generic || typeof generic !== 'object') return null;
    if (exclude && String(generic.owner || '') === exclude) return null;
    if (generic.leader === false) return null;
    if (filter && filter !== 'auto' && !matchesFilter(filter, getBusMeta(`${bus}.state`), generic)) return null;
    return { ...generic, events: normalizeBrainEvents(generic.events) };
  }
  candidates = candidates
    .filter((m) => m.busKey && m.busKey !== `${bus}.state`)
    .sort((a, b) => priorityOf(a) - priorityOf(b));
  let firstValid = null;
  for (const meta of candidates) {
    if (exclude && String(meta.owner) === exclude) continue;
    const st = readBus(meta.busKey, time);
    if (!st || typeof st !== 'object') continue;
    if (st.leader === false) continue;
    if (exclude && String(st.owner || '') === exclude) continue;
    if (filter && filter !== 'auto' && !matchesFilter(filter, meta, st)) continue;
    const state = {
      ...st,
      owner: st.owner || meta.owner,
      source: st.source || meta.source,
      brain: st.brain || meta.brain,
      events: normalizeBrainEvents(st.events),
    };
    if (state.events.length) return state;
    if (!firstValid) firstValid = state;
  }
  return firstValid;
}

export function readBrainEvents(busName = BRAIN_BUS, time = 0, owner = 'auto', opts = {}) {
  const st = readBrainState(busName, time, owner, opts);
  return st ? st.events : [];
}
