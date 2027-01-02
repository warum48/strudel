// Composer harmony model — pure data + graph builder (no DOM, no Strudel).
//
// Every complex instrument declares what harmonic material it can generate or
// consume. The descriptions are the English copy shown in the shared `.param-tip`
// bubble when hovering a node in the COMPOSER diagram. They are derived from the
// helpers' help pages (`docs/help/pages/instruments/*.md`) and `docs/HARMONY.en.md`.
//
// Fields per entry:
//   title      - display name
//   harmonic   - participates in harmony at all (false = rhythm/timbre only)
//   canLead    - can publish key/scale/chord on a bus when set to Lead
//   canFollow  - reads key/scale/chord/feel from a bus
//   bus        - input bus it follows ('Harmony' | 'Jazz' | '')
//   outBus     - bus it publishes on when leading ('Harmony' | 'Jazz' | '')
//   depth      - FOLLOW_DEPTH-style depth label used on arrows ('chord'|'root'|'key'|'feel')
//   desc, tip  - exact shape passed to bindParamTip(el, k, { desc, tip })

export const COMPOSER_HINTS = {
  // ── primary harmony generators ──────────────────────────────────
  aetherPads: {
    title: 'Aether Pads', harmonic: true, canLead: true, canFollow: true,
    bus: 'Harmony', outBus: 'Harmony', depth: 'chord',
    desc: 'Chord engine. Square modes (Blocks / Blocks Led / Riff Chords) emit one chord every hold bars (1–16, default 4) from sus2, sus4, triad, add9, 7th, 6/9, quartal and fifths templates on a stepwise root walk — no V→I. Drift / Pedal Drift publish key + scale with chord: null; each voice drifts on its own 3–8 bar clock.',
    tip: 'Lead publishes Harmony.state (key, scale, chord) and exact events on the Brain bus for Listen lanes. Riff Chords takes its root walk from Techno Riff. Auto follows an existing leader at chord depth.',
  },
  jazzPad: {
    title: 'Jazz Pad', harmonic: true, canLead: true, canFollow: true,
    bus: 'Harmony', outBus: 'Jazz', depth: 'chord',
    desc: 'Jazz harmony leader. Comps 7th/9th/11th/13sus chords (m9, maj9, 7b9, 7alt…) from forms: Corea mediant, modal vamp, ii-V-I, blues, minor ii-V-i, turnaround; voicings Auto / Rootless / Quartal / Open / Wide. Corea and modal forms contain no dominant sevenths. With no Harmony leader it leads Jazz itself.',
    tip: 'Publishes Jazz.state (key + chord + mood/dens/swing/half/form) for Jazz Bass, Solo and Drummer. In Auto it voices the incoming Harmony chord and forwards it on the Jazz bus.',
  },
  fm6Synth: {
    title: 'FM6 Synth', harmonic: true, canLead: true, canFollow: true,
    bus: 'Harmony', outBus: 'Harmony', depth: 'key',
    desc: 'Brain-driven shell (6 brains). Arp = 16th arpeggio over 6 scales with a 4-bar degree cycle; Riff = 4-bar phrases with per-bar rules and variation; Jazz Pad / Jazz Solo = +7/9 chords and guide-tone lines (3rd, 7th, 9th); Listen = re-voices another owner\'s exact Brain events.',
    tip: 'Harmony-carrying brains publish key/scale (plus chord for the Jazz brains) on Harmony, Jazz.state on the Jazz bus, and exact planned notes on Brain.<owner>. Raise jazz_follow to read the Harmony leader instead of local Root/Scale.',
  },
  technoRiff: {
    title: 'Techno Riff', harmonic: true, canLead: true, canFollow: true,
    bus: 'Harmony', outBus: 'Harmony', depth: 'root',
    desc: '4-bar phrases anchored on beats, drawn from a scale. Every 4 bars (epoch), when vary > 0 each slot re-rolls (gate flip ≈ vary×0.22, degree shift ±1/±2, slot 0 stays the root); bars 2–4 transform by rot+N / tr+N / inv / ret / fill with probability turn (turn=0 → A A A A).',
    tip: 'Lead publishes key + scale on Harmony and exact {slot, midi, dur, vel} events on Brain.<owner>. Auto follows the Harmony chord root. Hosts any brain from the shared registry.',
  },
  drone: {
    title: 'Drone Machine', harmonic: true, canLead: true, canFollow: true,
    bus: 'Harmony', outBus: 'Harmony', depth: 'chord',
    desc: 'Sustained major chord (ionian, quality maj, [0,4,7], color [0,2,4,7,9,11]) built on ROOT (D by default) with slow harmonic drift.',
    tip: 'With nothing to follow it offers its major key + chord on Harmony.state; in Auto it follows the leader\'s chord at chord depth.',
  },
  sakamoto: {
    title: 'Sakamoto Machine', harmonic: true, canLead: true, canFollow: true,
    bus: 'Harmony', outBus: 'Harmony', depth: 'chord',
    desc: 'Suspended piano chords (fourths, ninths, seconds) chosen by voice leading; harmony changes every few bars.',
    tip: 'Best as the leader: it publishes root, chord tones and the nearest mode. Following, it voices the leader\'s chord with shapes that fit its scale.',
  },
  minimalist: {
    title: 'Minimalist Machine', harmonic: true, canLead: true, canFollow: true,
    bus: 'Harmony', outBus: 'Harmony', depth: 'chord',
    desc: 'Reich/Glass 12-note cells in eight voices (steady, drifter, builder, additive, arp, pulse, bass, swell) over slow chord pools; chords morph note by note.',
    tip: 'Alone it publishes its chord pool and key on Harmony.state. Place Aether Pads above it and it takes their chords, morphing between them note by note.',
  },
  darkDrone: {
    title: 'Dark Drone', harmonic: true, canLead: true, canFollow: true,
    bus: 'Harmony', outBus: 'Harmony', depth: 'chord',
    desc: 'Sustained aeolian minor chord (quality m, [0,3,7], color [0,3,7,10]) built on ROOT with a dark low-register attack.',
    tip: 'Leads a minor key + chord on Harmony.state, or follows the active leader\'s chord in Auto (chord depth).',
  },

  // ── generic composers (Auto lead / Auto follow, key+scale only) ──
  windchimes: {
    title: 'Windchimes', harmonic: true, canLead: true, canFollow: true,
    bus: 'Harmony', outBus: 'Harmony', depth: 'key',
    desc: 'Detects the key from the host track and tunes 3 bell families to its 7-note scale (pentatonic / blues aliases map onto scale degrees). When Lead it publishes key + scale, chord: null.',
    tip: 'Follows key + mode at key depth; set Lead to hand a melodic scale to other composers.',
  },
  dubstep: {
    title: 'Dubstep Machine', harmonic: true, canLead: true, canFollow: true,
    bus: 'Harmony', outBus: 'Harmony', depth: 'root',
    desc: 'Builds wobble / growl bass, stabs and hook on the leader\'s chord root + key/scale. When Lead it publishes key + scale, chord: null.',
    tip: 'Auto follows at root depth; make it Lead to set the root for other root-depth followers.',
  },
  hakken: {
    title: 'Hakken Machine', harmonic: true, canLead: true, canFollow: true,
    bus: 'Harmony', outBus: 'Harmony', depth: 'root',
    desc: 'Follows chord root + leader key/scale (default phrygian) for rave stab, hoover and dark-pad voices. When Lead it publishes key + scale, chord: null.',
    tip: 'Auto follows at root depth; Lead sets the root + mode for the rest of the track.',
  },
  morphTable: {
    title: 'Morph Table', harmonic: true, canLead: true, canFollow: true,
    bus: 'Harmony', outBus: 'Harmony', depth: 'key',
    desc: 'Morphing wavetable lead/pad voiced from root + mode/scale. When Lead it publishes key + scale, chord: null.',
    tip: 'Follows key + mode at key depth; set Lead to publish a scale to followers.',
  },
  benjolin: {
    title: 'Benjolin', harmonic: true, canLead: true, canFollow: true,
    bus: 'Harmony', outBus: 'Harmony', depth: 'key',
    desc: 'Rungler-driven bleeps and drones quantized to root + mode/scale. When Lead it publishes key + scale, chord: null.',
    tip: 'Follows key + mode at key depth; set Lead to publish a scale to followers.',
  },
  rings: {
    title: 'Rings', harmonic: true, canLead: true, canFollow: true,
    bus: 'Harmony', outBus: 'Harmony', depth: 'key',
    desc: 'Resonator pluck: scale walk + gates, model partial ratios, structure / brightness / damping. When Lead it publishes key + scale, chord: null.',
    tip: 'Follows key + mode at key depth; can also take pitch/gate CV from Marbles on a named CV bus.',
  },
  marbles: {
    title: 'Marbles', harmonic: true, canLead: true, canFollow: true,
    bus: 'Harmony', outBus: 'Harmony', depth: 'key',
    desc: 'Marbles-style random sampler: T gates, X/Y CV, bias and quantization on root + mode/scale. When Lead it publishes key + scale, chord: null.',
    tip: 'Follows key + mode at key depth; also publishes <bus>.x/.y/.t CV for Rings and the A Bus tab.',
  },

  // ── receivers (follow only, publish nothing) ─────────────────────
  jazzBass: {
    title: 'Jazz Bass', harmonic: true, canLead: false, canFollow: true,
    bus: 'Jazz', outBus: '', depth: 'chord',
    desc: 'Walking single-note bass line (no chords): beat 1 chord root, beats 2–3 nearest chord tone + scale passing tone, beat 4 chromatic/diatonic approach to the next root, occasional 8th-note enclosure; contour alternates up/down every two bars.',
    tip: 'Follows Jazz.state (fallback Harmony) at chord depth — single notes only. Publishes nothing; gives the low root and approach motion others lock onto.',
  },
  jazzSolo: {
    title: 'Jazz Solo', harmonic: true, canLead: false, canFollow: true,
    bus: 'Jazz', outBus: '', depth: 'chord',
    desc: 'Seeded melodic cells (3-up/1-back, arpeggio, turn, climb, fall, arc) on the chord scale, landing on guide tones 3rd / 7th / 9th with rests as part of the phrase; solo is both the gate level and the chance to play in a bar.',
    tip: 'Follows Jazz.state chord + feel at chord depth. Its +7/+9 lines outline the current chord; publishes nothing.',
  },
  jazzDrummer: {
    title: 'Jazz Drummer', harmonic: false, canLead: false, canFollow: true,
    bus: 'Jazz', outBus: '', depth: 'feel',
    desc: 'Ride/snare comping with no pitch: samples mood/dens/swing/half from the Jazz bus for swing ratio and half-time factor.',
    tip: 'Follows Jazz feel only (no key or chord), publishes nothing — locks the groove to the Jazz Pad\'s form.',
  },
  amon: {
    title: 'Amon Machine', harmonic: true, canLead: false, canFollow: true,
    bus: 'Harmony', outBus: '', depth: 'chord',
    desc: 'Builds one chord per 4 bars from the leader\'s chord.root (or key.root + mode scale) and voices its pads, piano, vibe and bass inside it.',
    tip: 'Pure consumer — publishes nothing. Give it a Harmony or Jazz leader to shape its 4-bar chord bed.',
  },
  dub: {
    title: 'Dub Machine', harmonic: true, canLead: false, canFollow: true,
    bus: 'Harmony', outBus: '', depth: 'root',
    desc: 'On every subdivision reads the active leader\'s chord.root / chord.pcs (or key.root + mode), then picks the riddim root, chords, skank and hook from it.',
    tip: 'Pure consumer — publishes nothing. Follows Harmony (or a leading Jazz bus) to retune its riddim.',
  },
  gabber: {
    title: 'Gabber Machine', harmonic: true, canLead: false, canFollow: true,
    bus: 'Harmony', outBus: '', depth: 'root',
    desc: 'Dark WASM gabber engine: kick, rave stabs, hoover and hooks in phrygian on the key root. Follow key = Track tunes the root to the host track\'s detected key; = Local keeps the Key knob.',
    tip: 'Pure consumer — publishes nothing. Follow key = Track locks the riff and drone bed to the track root; = Local plays the Key knob.',
  },
  akkordMachine: {
    title: 'Akkord Machine', harmonic: true, canLead: true, canFollow: true,
    bus: 'Harmony', outBus: 'Harmony', depth: 'root',
    desc: '16-step dub chord stabs over the Akkord WASM voice: generator or step grid, dub tails, bass sub, echo and reverb sends. Follow key = Track tunes the chord root to the session key; = Local keeps the Key knob.',
    tip: 'Tier-1 leader: in Auto it publishes its minor key on Harmony.state and everyone else follows it. When another machine already leads, Follow key = Track adopts the session key so the tonality never jumps.',
  },
  psy: {
    title: 'Psy Machine', harmonic: true, canLead: false, canFollow: true,
    bus: 'Harmony', outBus: '', depth: 'root',
    desc: 'Dark psytrance: kick, 3-layer bass, FM growl, Acid 303 and flying FX over 6 styles. Follow key = Track tunes bass / growl / acid to the host track\'s detected key; = Local uses the Key knob.',
    tip: 'Pure consumer — publishes nothing. Follow key = Track locks every pitched layer to the track root; = Local keeps its own key.',
  },
  technoPhrase: {
    title: 'Techno Phrase', harmonic: true, canLead: false, canFollow: true,
    bus: 'Harmony', outBus: '', depth: 'root',
    desc: 'Seeded 303 riff engine over Acid 303 W: metric-weighted motifs transformed by transposition / inversion / rotation, Thue-Morse bar order, fractal filter shape. Follow knob above 0.5 tunes the riff to the host track\'s detected key root; below, the local Root knob wins.',
    tip: 'Pure consumer — publishes nothing. Raise follow to lock the riff to the track key (or a bus leader\'s root); drop it to play a fixed local root.',
  },
};

// Drum machines & timbral helpers: no bus participation. Kept in a compact
// table so every registered instrument has copy when hovered in the diagram.
const SOUND_ONLY = {
  idmDrummer: 'IDM Drummer — 26 synthesized drum voices, layer/block hash brain. Rhythm only: no harmony bus input or output.',
  baliDrummer: 'Bali Drummer — gamelan percussion and kendang patterns. Rhythm only: no harmony bus input or output.',
  khmerDrummer: 'Khmer Drummer — Cambodian percussion ensemble. Rhythm only: no harmony bus input or output.',
  koreanDrummer: 'Korean Drummer — jangdan, janggu, buk and gongs. Rhythm only: no harmony bus input or output.',
  eweDrummer: 'Ewe Drummer — West African polyrhythms. Rhythm only: no harmony bus input or output.',
  thaiDrummer: 'Thai Drummer — Thai percussion. Rhythm only: no harmony bus input or output.',
  dnbDrummer: 'DnB Drummer — breakbeat drum programming. Rhythm only: no harmony bus input or output.',
  jungleDrummer: 'Jungle Drummer — 4-bar break phrase. Rhythm only: no harmony bus input or output.',
  breaksDrummer: 'Breaks Drummer — chopped break slices. Rhythm only: no harmony bus input or output.',
  grids: 'Grids — 5×5 interpolated drum-pattern map driving bd / sd / hh. Rhythm only: no harmony bus input or output.',
  chopper: 'Chopper — chop / slice FX on the track. Timbre only: no harmony bus input or output.',
  robots: 'Robot Works — glitch and percussive robot voices. Timbre only: no harmony bus input or output.',
  aliens: 'Alien Contact — otherworldly sound design. Timbre only: no harmony bus input or output.',
  inferno: 'Abyss Gate — dark 4-bar evolving texture. Timbre only: no harmony bus input or output.',
  testsignal: 'Test Signal — hum, clicks and signal generators. Timbre only: no harmony bus input or output.',
  granular: 'Granular Trio — three grain clouds from sample banks (window, overlap, pitch, scan). Timbre only: no harmony bus input or output.',
  insects: 'Insect Planet — overlapping insect flight paths with Doppler pitch glides, pan and wing noise. Timbre only: no harmony bus input or output.',
  birds: 'Birds — seeded birdscape: songbirds answering, calls, flocks and wings, predators and wind. Timbre only: no harmony bus input or output.',
  marblesCv: 'Marbles CV — gates and X/Y control voltages on a named CV bus. Modulation only: no harmony bus input or output.',
  glassHat: 'Glass Hat — bright metallic hat layer. Timbre only: no harmony bus input or output.',
  ghostWood: 'Ghost Wood — wooden percussive ghost notes. Timbre only: no harmony bus input or output.',
  foleyBed: 'Foley Bed — found-sound texture bed. Timbre only: no harmony bus input or output.',
};

// ── leader election ────────────────────────────────────────────────
// Tier 1 = chord / harmony engines (they can define the whole harmony);
// tier 2 = root / key providers (simple composers that lead until a tier-1
// machine is present); tier 3 = follow-only receivers; tier 0 = sound only.
// Within a tier the lowest `priority` wins. Explicit Lead roles always win
// over Auto candidates, and among explicit Leads the same tier/priority order
// applies. Keep this table the single source of truth for election metadata.
const ELECTION = {
  // tier 1 — chord / harmony engines
  akkordMachine: { tier: 1, priority: 5 },
  aetherPads: { tier: 1, priority: 10 },
  sakamoto: { tier: 1, priority: 20 },
  minimalist: { tier: 1, priority: 30 },
  jazzPad: { tier: 1, priority: 40 },
  darkDrone: { tier: 1, priority: 50 },
  drone: { tier: 1, priority: 60 },
  // tier 2 — root / key providers
  fm6Synth: { tier: 2, priority: 5 },
  technoRiff: { tier: 2, priority: 10 },
  hakken: { tier: 2, priority: 20 },
  dubstep: { tier: 2, priority: 30 },
  morphTable: { tier: 2, priority: 40 },
  benjolin: { tier: 2, priority: 50 },
  rings: { tier: 2, priority: 60 },
  marbles: { tier: 2, priority: 70 },
  windchimes: { tier: 2, priority: 80 },
  // tier 3 — follow-only receivers
  jazzBass: { tier: 3, priority: 10 },
  jazzSolo: { tier: 3, priority: 20 },
  jazzDrummer: { tier: 3, priority: 30 },
  amon: { tier: 3, priority: 40 },
  dub: { tier: 3, priority: 50 },
  gabber: { tier: 3, priority: 60 },
  psy: { tier: 3, priority: 70 },
  technoPhrase: { tier: 3, priority: 80 },
};
for (const [call, meta] of Object.entries(ELECTION)) {
  if (COMPOSER_HINTS[call]) Object.assign(COMPOSER_HINTS[call], meta);
}

for (const [call, desc] of Object.entries(SOUND_ONLY)) {
  COMPOSER_HINTS[call] = {
    title: desc.split(' — ')[0],
    harmonic: false, canLead: false, canFollow: false,
    bus: '', outBus: '', depth: '',
    tier: 0, priority: 999,
    desc,
    tip: 'Free to layer over any harmony leader — it neither reads nor writes key/chord.',
  };
}

const DEPTH_ORDER = { chord: 0, root: 1, key: 2, feel: 3 };

// Build the composer graph from the modules ACTUALLY present in the current
// track. Roles are read LIVE from `harmonyInfo` (derived from `knobs` on every
// call) — never from a cache that can go stale when harmonyRole changes.
//
// The diagram is bus-centered, matching the engine's publish/subscribe design:
//   sources  --publish-->  [ Harmony.state | Jazz.state ]  --read-->  followers
// One edge per publisher and one per reader (plus at most one bus bridge),
// instead of a dense all-to-all web when many modules are added.
//
// `activeGroups`  - iterable of TONE group ids
// `helperByGroup` - group -> helper call (from HELPER_INSTRUMENTS)
// `harmonyInfo`   - Map of group -> harmonyGroupInfo() with live role/bus
// `busState`      - { Harmony, Jazz, HarmonyDirect } live bus states
export function buildComposerGraph({ activeGroups = [], helperByGroup = {}, harmonyInfo = new Map(), busState = {} }) {
  // HarmonyDirect is the literal Harmony.state (no Jazz fallback); Jazz leads
  // only when its state has leader !== false and a real key root.
  const direct = busState.HarmonyDirect || null;
  const jazzLeading = !!(busState.Jazz && busState.Jazz.leader !== false
    && busState.Jazz.key && Number.isFinite(Number(busState.Jazz.key.root)));
  const anyLeader = !!direct || jazzLeading;

  const nodes = [];
  for (const group of activeGroups) {
    const call = helperByGroup[group];
    const hint = call ? COMPOSER_HINTS[call] : null;
    if (!hint) continue;
    const info = harmonyInfo.get(group) || null;
    const harmonic = !!(hint.harmonic || hint.canLead || hint.canFollow);
    const role = info?.role || (hint.canLead ? 'auto' : 'follow');
    const bus = harmonic ? (info?.bus || hint.bus || 'Harmony') : '';
    const outBus = harmonic ? (info?.outBus || hint.outBus || (hint.canLead ? 'Harmony' : '')) : '';
    const status = info?.status || '';
    nodes.push({
      group, call, title: hint.title, hint, role,
      bus, outBus, depth: hint.depth, status,
      isSource: false, isFollower: false, effective: 'free',
    });
  }
  nodes.sort((a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }));

  // Who actually publishes each bus right now: explicit Lead modules first;
  // when none, an Auto module whose owner matches the live bus state (an Auto
  // fallback leader, e.g. Drone offering its key when nobody else leads).
  const liveOwner = (st) => String(st?.owner || st?.source || '').toLowerCase();
  const publishers = { Harmony: [], Jazz: [] };
  for (const n of nodes) {
    if (n.role === 'lead' && n.hint.canLead) {
      const out = n.outBus || 'Harmony';
      if (publishers[out]) publishers[out].push(n);
    }
  }
  for (const [bus, st] of [['Harmony', direct], ['Jazz', busState.Jazz]]) {
    if (publishers[bus].length || !st || !Number.isFinite(Number(st.key?.root))) continue;
    const who = liveOwner(st);
    const match = nodes.find((n) => n.role === 'auto' && n.hint.canLead
      && (n.outBus || 'Harmony') === bus && who.startsWith(n.group.toLowerCase()));
    if (match) publishers[bus].push(match);
  }
  const pubGroup = new Map();
  for (const [bus, list] of Object.entries(publishers)) for (const n of list) pubGroup.set(n.group, bus);

  for (const n of nodes) {
    const harmonic = !!(n.hint.harmonic || n.hint.canLead || n.hint.canFollow);
    if (!harmonic || n.role === 'free') n.effective = 'free';
    else if (pubGroup.has(n.group)) n.effective = n.role === 'lead' ? 'source' : 'standby';
    else if (n.role === 'auto' && n.hint.canLead && !anyLeader) n.effective = 'standby';
    else n.effective = 'follow';
    n.isSource = n.effective === 'source' || n.effective === 'standby';
    n.isFollower = n.effective === 'follow';
  }

  const sources = nodes.filter((n) => n.isSource);
  const followers = nodes.filter((n) => n.isFollower);
  const soundOnly = nodes.filter((n) => !n.isSource && !n.isFollower);

  // Two real buses from the engine. Harmony shows the fallback state when only
  // a Jazz Pad is leading, so the strip always reflects what followers read.
  const hasPub = (bus) => publishers[bus].length > 0;
  const buses = [
    {
      name: 'Harmony',
      state: direct || busState.Harmony || null,
      active: hasPub('Harmony'),
      fallback: !hasPub('Harmony') && jazzLeading,
      sources: [], followers: [],
    },
    {
      name: 'Jazz',
      state: busState.Jazz || null,
      active: hasPub('Jazz'),
      fallback: false,
      sources: [], followers: [],
    },
  ];
  const byBus = Object.fromEntries(buses.map((b) => [b.name, b]));

  const edges = [];
  for (const s of sources) {
    const out = pubGroup.get(s.group) || s.outBus || 'Harmony';
    const b = byBus[out];
    if (!b) continue;
    b.sources.push(s.group);
    edges.push({ from: s.group, to: out, kind: 'publish', depth: 'chord', fallback: false });
  }
  for (const f of followers) {
    // readActiveHarmony('Harmony') falls back to a leading Jazz.state.
    let from = f.bus || 'Harmony';
    let fallback = false;
    if (from === 'Harmony' && !hasPub('Harmony') && jazzLeading) { from = 'Jazz'; fallback = true; }
    const b = byBus[from];
    if (!b) continue;
    b.followers.push(f.group);
    edges.push({ from, to: f.group, kind: 'read', depth: f.depth || 'key', fallback });
  }
  // Jazz Pad in Auto/Follow forwards an incoming Harmony chord onto Jazz.state
  // with leader:false. Show that hand-off once as a bus bridge.
  if (hasPub('Harmony') && busState.Jazz && busState.Jazz.leader === false
    && busState.Jazz.key && Number.isFinite(Number(busState.Jazz.key.root))) {
    edges.push({ from: 'Harmony', to: 'Jazz', kind: 'bridge', depth: 'chord', fallback: false });
  }
  edges.sort((a, b) => (DEPTH_ORDER[a.depth] ?? 9) - (DEPTH_ORDER[b.depth] ?? 9)
    || a.from.localeCompare(b.from) || a.to.localeCompare(b.to));

  return { nodes, sources, followers, soundOnly, buses, edges, busState };
}

// Convert a live bus state into one compact line for the bus strip.
export function formatBusLine(st) {
  if (!st || !st.key || !Number.isFinite(Number(st.key.root))) return '';
  const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const root = NAMES[((Math.round(Number(st.key.root)) % 12) + 12) % 12];
  const mode = String(st.key.mode || '').replace(/-/g, ' ');
  let out = `${root}${mode ? ' ' + mode : ''}`;
  if (st.chord && Number.isFinite(Number(st.chord.root))) {
    const cr = NAMES[((Math.round(Number(st.chord.root)) % 12) + 12) % 12];
    const q = st.chord.quality ? String(st.chord.quality) : '';
    out += ` · ${cr}${q}`;
  }
  const who = st.owner || st.source || '';
  if (who) out += ` · ${who}`;
  return out;
}
