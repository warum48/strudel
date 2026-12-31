// Short one-line, human-readable knob labels for TONE / 3D knobs.
// The 3D knob column (.rows.knobs3d .rk-label) is 70px at 9.5px, so labels
// stay compact: 1-2 short words, Title Case, no Cyrillic, no truncation.
// `desc` / `tip` carry long prose; `label` is only the visible knob name.

// Exact overrides for abbreviated / non-obvious keys.
const EXACT = {
  vol: 'Volume', seed: 'Seed', dens: 'Density', cplx: 'Complex', aggr: 'Aggro',
  bdist: 'Bass dist', kdrive: 'Kick drive', width: 'Width', chaos: 'Chaos',
  res: 'Reso', rev: 'Reverb', verb: 'Reverb', brk: 'Break', fm: 'FM',
  var: 'Vary', vary: 'Vary', att: 'Attack', rel: 'Release', dec: 'Decay',
  lpf: 'LPF', hpf: 'HPF', hp: 'Hi-pass', harmonyRole: 'Harmony',
  muteMode: 'Mute mode', bigknob: 'Big knob', dejaVu: 'Deja vu',
  gateLen: 'Gate len', cvIn: 'CV in', cvPitch: 'CV pitch', cvMod: 'CV mod',
  cvGate: 'CV gate', cvMode: 'CV mode', xSpread: 'X spread', xBias: 'X bias',
  xSteps: 'X steps', yRel: 'Y release', oct: 'Oct', key: 'Key',
  root: 'Root', scale: 'Scale', style: 'Style', mode: 'Mode', scene: 'Scene',
  swing: 'Swing', human: 'Human', fill: 'Fill', follow: 'Follow',
  energy: 'Energy', space: 'Space', lilt: 'Lilt', drive: 'Drive',
  bright: 'Bright', length: 'Length', half: 'Half', mood: 'Mood',
  size: 'Size', micro: 'Micro', gate: 'Gate', cadence: 'Cadence',
  form: 'Form', spice: 'Spice', loose: 'Loose', vowel: 'Vowel',
  feedback: 'Feedback', beat: 'Beat', ghost: 'Ghost', tail: 'Tail',
  mutate: 'Mutate', ratchet: 'Ratchet', link: 'Link', move: 'Move',
  rate: 'Rate', talk: 'Talk', dialog: 'Dialog', glide: 'Glide',
  stutter: 'Stutter', every: 'Every', dark: 'Dark', pace: 'Pace',
  gongs: 'Gongs', pitch: 'Pitch', hold: 'Hold', presence: 'Presence',
  swell: 'Swell', wow: 'Wow', fat: 'Fat', duck: 'Duck', feel: 'Feel',
  anchor: 'Anchor', voicing: 'Voicing', solo: 'Solo', bias: 'Bias',
  harm: 'Harm', slides: 'Slides', push: 'Push', fshape: 'F shape',
  engine: 'Engine', bars: 'Bars', sync: 'Sync', strange: 'Strange',
  body: 'Body', life: 'Life', wet: 'Wet', hover: 'Hover', pulse: 'Pulse',
  beam: 'Beam', warp: 'Warp', radio: 'Radio', pulsar: 'Pulsar',
  contact: 'Contact', lead: 'Lead', vibrato: 'Vibrato', room: 'Room',
  echo: 'Echo', drift: 'Drift', width2: 'Width', cut: 'Cut',
  aggro: 'Aggro', live: 'Live', chop: 'Chop', mech: 'Mech', odd: 'Odd',
  rateA: 'Rate A', rateB: 'Rate B', crush: 'Crush', spread: 'Spread',
  color: 'Color', tens: 'Tension', leap: 'Leap', stagger: 'Stagger',
  preset: 'Preset', motion: 'Motion', dyn: 'Dynamics', grit: 'Grit',
  dissonance: 'Dissonance', busy: 'Busy', operator: 'Operator',
  throws: 'Throws', kit: 'Kit', hats: 'Hats', perc: 'Perc',
  skank: 'Skank', organ: 'Organ', hook: 'Hook', siren: 'Siren', fx: 'FX',
  tape: 'Tape', gap: 'Gap', alt: 'Alt', shape: 'Shape', depth: 'Depth',
  dive: 'Dive', bell: 'Bell', rattle: 'Rattle', drum: 'Drum',
  x: 'X', y: 'Y', rsize: 'Room size', mix: 'Mix', trans: 'Transient',
  chordbars: 'Chord bars', morph: 'Morph', lock: 'Lock', breath: 'Breath',
  auto: 'Auto', delay: 'Delay', bank: 'Bank', tilt: 'Tilt', model: 'Model',
  struct: 'Structure', damp: 'Damp', pos: 'Position', span: 'Span',
  seq: 'Sequence', quant: 'Quantize', phrase: 'Phrase', range: 'Range',
  moves: 'Moves', motor: 'Motor', travel: 'Travel', whine: 'Whine',
  hydro: 'Hydro', pressure: 'Pressure', exhale: 'Exhale', gait: 'Gait',
  walk: 'Walk', weight: 'Weight', metal: 'Metal', ring: 'Ring',
  data: 'Data', alarm: 'Alarm', glitch: 'Glitch', freeze: 'Freeze',
  jitter: 'Jitter', table: 'Table', tune: 'Tune', mains: 'Mains',
  static: 'Static', chan: 'Channel', drums: 'Drums', cymbals: 'Cymbals',
  low: 'Low', mid: 'Mid', high: 'High', fifth: 'Fifth', rich: 'Rich',
  soft: 'Soft', stop: 'Stop', notes: 'Notes', open: 'Open', detune: 'Detune',
  bend: 'Bend', click: 'Click', frenzy: 'Frenzy', near: 'Near',
  voice: 'Voice', answer: 'Answer', rasp: 'Rasp', throat: 'Throat',
  flesh: 'Flesh', gore: 'Gore', chains: 'Chains', iron: 'Iron',
  box: 'Box', steps: 'Steps', rumble: 'Rumble', wind: 'Wind', fire: 'Fire',
  toll: 'Toll', word: 'Word', kick: 'Kick', snare: 'Snare', bass: 'Bass',
  riff: 'Riff', hum: 'Hum', shroud: 'Shroud', grind: 'Grind',
  abyss: 'Abyss', rust: 'Rust', shard: 'Shard', frost: 'Frost',
  void: 'Void', crack: 'Crack', earth: 'Earth', glow: 'Glow',
  shimmer: 'Shimmer', strings: 'Strings', violin: 'Violin',
  choir: 'Choir', theremin: 'Theremin', surf: 'Surf', bells: 'Bells',
  birds: 'Birds', gong: 'Gong', jangdan: 'Jangdan', janggu: 'Janggu',
  buk: 'Buk', sogo: 'Sogo', kotekan: 'Kotekan', angsel: 'Angsel',
  ombak: 'Ombak', kendang: 'Kendang', gangsa: 'Gangsa', reyong: 'Reyong',
  ceng: 'Ceng', choan: 'Choan', sampho: 'Sampho', skor: 'Skor',
  chhing: 'Chhing', kong: 'Kong', roneat: 'Roneat', krap: 'Krap',
  ranat: 'Ranat', taphon: 'Taphon', klong: 'Klong', ching: 'Ching',
  khong: 'Khong', kkw: 'Kkw', steady: 'Steady', drifter: 'Drifter',
  builder: 'Builder', additive: 'Additive', arp: 'Arp', swell2: 'Swell',
  choan2: 'Choan', sampho2: 'Sampho', kong2: 'Kong',
  bd: 'BD', sd: 'SD', hh: 'HH', oh: 'OH',
  bassv: 'Bass vol', keysv: 'Keys vol', dlyfb: 'Delay fb', dlytime: 'Delay time',
  fx_vol: 'FX vol', grit_fm: 'Grit FM',
  roneat_thung_dec: 'Roneat thng dec', roneat_thung_tune: 'Roneat thng tun',
  roneat_thung_vol: 'Roneat thng vol', roneat_dek_tune: 'Roneat dek tun',
  ranat_thum_tune: 'Ranat thum tun',
};

// Suffix expansion (used when the key is `<prefix>_<suffix>`).
const SUFFIX = {
  vol: 'vol', tune: 'tune', dec: 'dec', cut: 'cut', hp: 'hi-pass',
  lpf: 'LPF', hpf: 'HPF', pat: 'pat', oct: 'oct', voice: 'voice',
  size: 'size', fb: 'fb', ac: 'att', el: 'rel',
  var: 'var', layer: 'layer', room: 'room', drive: 'drive',
  hz: 'Hz', loop: 'loop', dens: 'density', ovl: 'overlap',
  scan: 'scan', jit: 'jitter', soft: 'soft', spread: 'spread',
  src: 'source', rev: 'reverb', gate: 'gate', n: 'count',
  pos: 'position', win: 'window', pitch: 'pitch', mix: 'mix',
  kick: 'kick', snare: 'snare', hat: 'hat', perc: 'perc',
  break: 'break', bass: 'bass', sub: 'sub', pad: 'pad',
  keys: 'keys', solo: 'solo', time: 'time', steps: 'steps',
  delay: 'delay', speed: 'speed', ratio: 'ratio', res: 'reso',
  len: 'length', on: 'on', rel: 'release',
};

const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
const splitTokens = (key) =>
  String(key).replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(/[_\s]+/).filter(Boolean);

const normToken = (t) => {
  const lo = t.toLowerCase();
  if (SUFFIX[lo]) return SUFFIX[lo];
  if (EXACT[t]) return EXACT[t].toLowerCase();
  // numbered slots like k1, s12, g3 -> keep short, uppercase letter
  if (/^[a-z]\d+$/i.test(t)) return t.toUpperCase();
  return lo;
};

// Short, meaningful, one-line label for a param key.
export function shortLabel(key) {
  if (EXACT[key]) return EXACT[key];
  const raw = splitTokens(key);
  if (!raw.length) return String(key);
  const words = raw.map(normToken);
  // Title Case the first word, keep the rest lowercase (Kick drive, Keys oct).
  let out = words.map((w, i) => (i === 0 ? cap(w) : w)).join(' ');
  // Keep short so it fits the 70px 3D knob label; shorten long words with
  // known aliases first, never chop a word down to a single stray letter.
  const COMPACT = {
    density: 'dens', variation: 'var', attack: 'att', release: 'rel',
    pattern: 'pat', feedback: 'fb', position: 'pos', overlap: 'ovl',
    window: 'win', source: 'src', jitter: 'jit', 'hi-pass': 'hp',
    structure: 'struct', quantize: 'quant', channel: 'chan',
  };
  if (out.length > 14) {
    const parts = out.split(' ');
    const compact = parts.map((w) => COMPACT[w.toLowerCase()] || (w.length > 8 ? w.slice(0, 7) : w));
    out = compact.join(' ');
    if (out.length > 15) out = out.slice(0, 15).trimEnd();
  }
  return out;
}

// Attach `label` to every param in a manifest that lacks one. Mutates in place
// so existing array/object identity (asserted by tests) is preserved.
export function labelParams(list) {
  for (const p of list) {
    if (p && typeof p === 'object' && typeof p.label !== 'string' && p.key) {
      p.label = shortLabel(p.key);
    }
  }
  return list;
}
