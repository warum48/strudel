// ============================================================
//  MODULO · mathematical IDM · dark jazz harmony · 118 BPM
//  No hand-written notes. Everything is computed:
//   - pitch   = scale DEGREES + arithmetic (run(16).mul(3).mod(11) ...), decoded
//               through the chord-scale of the current bar
//   - harmony = 8 chord symbols (chromatic descent, dark qualities); the order of
//               the chords is a permutation:  i * pm + po (mod 8)  -> new progression
//   - rhythm  = euclid(k, n, rot) whose k and rot are themselves patterns,
//               Thue-Morse bits, i*a mod m < t (LCG), perlin-noise densities
//   - glitch  = ply / reverse / micro-shift / chop / crush, probability = timeline
//  Custom JS (not @strudel/tonal), so it runs anywhere.
// ============================================================
const BPM = 118
setcps(BPM / 60 / 4)

// @switches song=loop,song
const song = slider(1, 0, 1, 1)

// @mutes muteDrums,muteLow,muteLead
const muteDrums = slider(0, 0, 1, 1)
const muteLow = slider(0, 0, 1, 1)
const muteLead = slider(0, 0, 1, 1)

// @scenes {"clean":{"drums.fm.crush":16,"lead.arp.fm":2},"glitchy":{"drums.fm.crush":6,"drums.fm.fm":12,"lead.arp.fm":8},"darker":{"lead.pad.cut":900,"lead.stab.cut":1800,"lead.arp.cut":3500}}

const instruments = {
  drums: {
    name: 'Drums',
    kick: { name: 'Thump', mute: 'muteDrums',
      vol: slider(0.6, 0, 1.5, 0.01),
      tune: slider(38, 24, 52, 0.1),
      punch: slider(22, 4, 40, 0.5),
    },
    snap: { name: 'Noise Snap', mute: 'muteDrums',
      vol: slider(0.35, 0, 1, 0.01),
      cut: slider(3000, 500, 9000, 50),
    },
    tick: { name: 'Thue-Morse Ticks', mute: 'muteDrums',
      vol: slider(0.2, 0, 1, 0.01),
    },
    fm: { name: 'FM Pings (LCG)', mute: 'muteDrums',
      vol: slider(0.3, 0, 1, 0.01),
      fm: slider(6, 0, 16, 0.1),
      crush: slider(10, 3, 16, 1),
    },
    grain: { name: 'Sample Grains', mute: 'muteDrums',
      vol: slider(0.3, 0, 1, 0.01),
    },
    burst: { name: 'Noise Bursts', mute: 'muteDrums',
      vol: slider(0.2, 0, 1, 0.01),
    },
  },
  low: {
    name: 'Low',
    sub: { name: 'Sub (chord roots)', mute: 'muteLow',
      vol: slider(0.65, 0, 1, 0.01),
      fm: slider(0.4, 0, 3, 0.05),
    },
  },
  lead: {
    name: 'Lead',
    pad: { name: 'Dark Pad', mute: 'muteLead',
      vol: slider(0.35, 0, 1, 0.01),
      cut: slider(2500, 100, 8000, 10),
    },
    arp: { name: 'Degree Arp', mute: 'muteLead',
      vol: slider(0.35, 0, 1, 0.01),
      cut: slider(7000, 200, 12000, 100),
      fm: slider(4, 0, 12, 0.1),
    },
    bell: { name: 'Bell', mute: 'muteLead',
      vol: slider(0.3, 0, 1, 0.01),
      fm: slider(5, 0, 12, 0.1),
    },
    stab: { name: 'Resonant Stab', mute: 'muteLead',
      vol: slider(0.35, 0, 1, 0.01),
      cut: slider(4000, 200, 10000, 50),
      res: slider(6, 0, 20, 0.5),
    },
  },
}
const { drums, low, lead } = instruments

// pm, po = how the 8 chords are permuted (see hIdx); gl = glitch amount
const TIMELINE = [
  { at: 0,   len: 8,  name: 'A', values: { kick: 0, snap: 0, tick: 0, fm: 0,  grain: 1,  burst: 0.6, pad: 0.7, arp: 0,   bell: 0,   stab: 0,   sub: 0.5, gl: 0,   pm: 1, po: 0 } },
  { at: 8,   len: 16, name: 'B', values: { kick: 1, snap: 1, tick: 1, fm: 0,  grain: 0.4, burst: 0,  pad: 0.5, arp: 0.6, bell: 0,   stab: 0,   sub: 1,   gl: 0,   pm: 1, po: 0 } },
  { at: 24,  len: 16, name: 'C', values: { kick: 1, snap: 1, tick: 1, fm: 1,  grain: 0.4, burst: 0.5, pad: 0.4, arp: 1,  bell: 0,   stab: 0.6, sub: 1,   gl: 0.2, pm: 3, po: 0 } },
  { at: 40,  len: 8,  name: 'D', values: { kick: 0, snap: 0, tick: 1, fm: 0.6, grain: 1, burst: 1,   pad: 0.6, arp: 0,   bell: 0,   stab: 0,   sub: 0,   gl: 1,   pm: 5, po: 1 } },
  { at: 48,  len: 16, name: 'E', values: { kick: 1, snap: 1, tick: 1, fm: 1,  grain: 0.5, burst: 0.3, pad: 0,   arp: 1,  bell: 0.4, stab: 1,   sub: 1,   gl: 0.3, pm: 3, po: 2 } },
  { at: 64,  len: 16, name: 'F', values: { kick: 1, snap: 1, tick: 1, fm: 1,  grain: 0.5, burst: 0.5, pad: 0.4, arp: 1,  bell: 0.6, stab: 1,   sub: 1,   gl: 0.5, pm: 7, po: 0 } },
  { at: 80,  len: 8,  name: 'G', values: { kick: 0, snap: 0, tick: 0, fm: 0,  grain: 0.6, burst: 0.4, pad: 1,   arp: 0,   bell: 1,   stab: 0,   sub: 0.5, gl: 0.2, pm: 5, po: 4 } },
  { at: 88,  len: 16, name: 'H', values: { kick: 1, snap: 1, tick: 1, fm: 1,  grain: 0.6, burst: 0.6, pad: 0.3, arp: 1,  bell: 1,   stab: 1,   sub: 1,   gl: 1,   pm: 5, po: 3 } },
  { at: 104, len: 16, name: 'I', values: { kick: 1, snap: 1, tick: 1, fm: 0.8, grain: 0.5, burst: 0.5, pad: 0.5, arp: 1,  bell: 0.6, stab: 0.8, sub: 1,   gl: 0.6, pm: 1, po: 5 } },
  { at: 120, len: 8,  name: 'J', values: { kick: 0, snap: 0, tick: 0.3, fm: 0, grain: 0.5, burst: 0.3, pad: 1,  arp: 0,   bell: 0.8, stab: 0,   sub: 0.5, gl: 0.2, pm: 1, po: 0 } },
]
const TL_TOTAL = Math.max(...TIMELINE.map((s) => s.at + s.len))

// ---------- timeline plumbing ----------
const tlCurve = (key) => {
  let last = 0
  const segs = []
  for (let i = 0; i < TIMELINE.length; i++) {
    const sec = TIMELINE[i]
    if (Object.prototype.hasOwnProperty.call(sec.values, key)) last = sec.values[key]
    const next = i + 1 < TIMELINE.length ? TIMELINE[i + 1].at : TL_TOTAL
    if (next - sec.at > 0) segs.push([next - sec.at, pure(last)])
  }
  return arrange(...segs)
}
const songGate = song.fmap((v) => (v > 0.5 ? 1 : 0))
const LOOP = { kick: 1, snap: 1, tick: 1, fm: 0.6, arp: 1, stab: 0.6, sub: 1, pad: 0.7, pm: 1 }   // LOOP mode
const lv = (k) => tlCurve(k).mul(songGate).add(pure(LOOP[k] ?? 0).mul(songGate.fmap((v) => 1 - v)))
const on = (k) => lv(k).fmap((v) => (v > 0.001 ? 1 : 0))
const onDrums = muteDrums.fmap((v) => 1 - v)
const onLow = muteLow.fmap((v) => 1 - v)
const onLead = muteLead.fmap((v) => 1 - v)

// ============================================================
//  TOOLKIT: degrees, chords, number-theory rhythms
// ============================================================
const wrap = (a, n) => ((a % n) + n) % n
const MODE = { mel: [0, 2, 3, 5, 7, 9, 11], loc: [0, 1, 3, 5, 6, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10],
               phr: [0, 1, 3, 5, 7, 8, 10], dim: [0, 2, 3, 5, 6, 8, 9, 11] }
// rootless upper structures, in semitones above the root
const QUAL = { mM9: [3, 7, 11, 14], hd: [3, 6, 10, 17], m11: [3, 7, 10, 17], sb9: [5, 7, 10, 13],
               dm: [3, 6, 9, 14], m69: [3, 7, 9, 14], M7b9: [4, 7, 11, 13] }
// chord symbols: [root pitch class, chord-scale, quality] -- a chromatic descent, a different dark colour at every step
const HARM = [[2, 'mel', 'mM9'], [1, 'loc', 'hd'], [0, 'dor', 'm11'], [11, 'phr', 'sb9'],
              [10, 'dim', 'dm'], [9, 'dor', 'm69'], [8, 'loc', 'hd'], [7, 'phr', 'M7b9']]

// scale degree d of chord h (d may be negative or > 7: it just wraps the octave)
const degNote = (h, d, oct) => { const [r, m] = HARM[h], M = MODE[m], n = M.length
  return 12 * oct + r + 12 * Math.floor(d / n) + M[wrap(d, n)] }
// chord voice k (each voice lives in its own band, 3 semitones apart => close, dark voicing, voices never cross)
const voiceOf = (h, k, lo) => { const [r, , q] = HARM[h], b = lo + 3 * k
  return b + wrap(r + QUAL[q][k] - b, 12) }
const bassN = (h) => 28 + wrap(HARM[h][0] - 28, 12)

// which chord is sounding: the 8 chords in the order  (i * pm + po) mod 8, one per bar
const hIdx = run(8).slow(8).mul(lv('pm')).add(lv('po')).mod(8)
// degrees -> notes through the chord of the bar (degree + 100*chord + 50 is decoded back)
const deg = (d, oct = 5) => note(d.add(hIdx.mul(100).add(50))
  .fmap((v) => degNote(Math.floor(v / 100), wrap(v, 100) - 50, oct)))
// the chord itself: n voices, as a stack (chordStack)
const chordStack = (lo, n = 4) => note(stack(...[...Array(n).keys()].map((k) => hIdx.fmap((h) => voiceOf(h, k, lo)))))

// rhythms from number theory
const tm = run(16).fmap((i) => i.toString(2).replace(/0/g, '').length % 2)          // Thue-Morse
const lcg = (a, m, t) => run(16).mul(a).mod(m).fmap((v) => (v < t ? 1 : 0))        // i*a mod m < t

// cutoff ramps: restart at multiples of n bars (= section starts) and open exponentially
const ramp = (n, lo = 0.12) => saw.slow(n).range(lo, 1).pow(2)

// glitch: stutter (ply), micro-shift, reversal every 7th bar -- the odds follow the timeline
const glitch = (p) => p
  .sometimesBy(lv('gl').mul(0.35), (x) => x.ply("<2 3 5>"))
  .sometimesBy(lv('gl').mul(0.15), (x) => x.late(1 / 32))
  .every(7, (x) => x.rev())

// ============================================================
//  VOICES
// ============================================================
// ---- rhythm: every parameter of the euclid is a pattern ----
$: s("sine").struct("x(<3 5 4 7>,16,<0 3 5 7 2>)")
  .note(drums.kick.tune).penv(drums.kick.punch.mul(-1)).pattack(0.03).decay(0.12).sustain(0)
  .mask(on('kick')).gain(drums.kick.vol.mul(onDrums).mul(lv('kick')))

$: s("white").struct("x(<2 3 5>,16,<4 2 7 1>)")
  .decay(0.07).sustain(0).hpf(300).bpf(drums.snap.cut.mul(ramp(8, 0.3))).bpq(1.5).pan(rand)
  .mask(on('snap')).gain(drums.snap.vol.mul(onDrums).mul(lv('snap')))

$: glitch(s("procshort").n(irand(6).fmap((i) => [1, 2, 4, 5, 6, 7][i])).struct(tm))
  .ply("<1 1 2 1 3 1 1 5>").hpf(5000).pan(rand)
  .mask(on('tick')).gain(drums.tick.vol.mul(onDrums).mul(lv('tick')))

// FM pings: degrees  i*{5,3,7} mod 9,  on the positions  i*7 mod 16 < 6
$: glitch(deg(run(16).mul("<5 3 7>").mod(9), 6).struct(lcg(7, 16, 6)))
  .s('sine').fm(drums.fm.fm).fmh(2.71).fmdecay(0.03).fmsustain(0).decay(0.08).sustain(0)
  .crush("<10 8 12 6>").pan(rand)
  .mask(on('fm')).gain(drums.fm.vol.mul(onDrums).mul(lv('fm')))

// ---- glitch material ----
$: s("<tink glasstap bottle tink>").n(irand(4)).chop("<8 16 12 4>")
  .speed(perlin.range(0.6, 1.8)).pan(rand).room(0.4)
  .mask(on('grain')).gain(drums.grain.vol.mul(onDrums).mul(lv('grain')))

$: s("white*16").decay(0.01).sustain(0).bpf(perlin.range(600, 9000)).bpq(8)
  .degradeBy(perlin.range(0.6, 0.95)).pan(rand)
  .mask(on('burst')).gain(drums.burst.vol.mul(onDrums).mul(lv('burst')))

// ---- low: the root of the bar's chord, 1..3 hits placed by euclid ----
$: note(hIdx.fmap(bassN)).struct("x(<1 3 2>,8,<0 4>)")
  .s('sine').attack(0.005).decay(0.6).sustain(0.5).release(0.1).fm(low.sub.fm)
  .mask(on('sub')).gain(low.sub.vol.mul(0.5).mul(onLow).mul(lv('sub')))

// ---- harmony ----
// pad: the chord, one per bar; a copy 12 cents up beats against it
$: chordStack(46).superimpose((x) => x.add(note(0.12)))
  .s('sine').fm(1.5).fmh(2.001).attack(0.8).decay(0.3).sustain(0.8).release(1.2).clip(1)
  .lpf(lead.pad.cut.mul(ramp(16, 0.1))).room(0.5)
  .mask(on('pad')).gain(lead.pad.vol.mul(0.3).mul(onLead).mul(lv('pad')))

// stab: the same chord an octave lower, hit on euclid(k,8,rot) with k and rot cycling
$: chordStack(40).struct("x(<3 5 4>,8,<0 2 5>)")
  .s('sawtooth').attack(0.003).decay(0.14).sustain(0).release(0.05)
  .lpf(lead.stab.cut.mul(ramp(8, 0.2))).lpq(lead.stab.res.mul(sine.slow(5).range(0.3, 1)))
  .lpenv(0.8).lpd(0.2).hpf(150).room(0.2)
  .mask(on('stab')).gain(lead.stab.vol.mul(0.3).mul(onLead).mul(lv('stab')))

// ---- lines: degrees by arithmetic, notes by the chord-scale of the bar ----
// degree = (i*{3,5,2,7} mod 11) + {0,2,-1,4};  positions = euclid({7,9,11},16,{0,3,5})
$: glitch(deg(run(16).mul("<3 5 2 7>").mod(11).add("<0 2 -1 4>")).struct("x(<7 9 11>,16,<0 3 5>)"))
  .s('sine').fm(lead.arp.fm).fmh(2).fmdecay(0.08).fmsustain(0).decay(0.2).sustain(0)
  .lpf(lead.arp.cut.mul(ramp(12, 0.15))).hpf(200)
  .delay(0.3).delaytime((60 / BPM) * 0.75).delayfeedback(0.4).pan(sine.range(0.2, 0.8).slow(5))
  .mask(on('arp')).gain(lead.arp.vol.mul(0.4).mul(onLead).mul(lv('arp')))

// bell: degrees 0 4 8 11 (stacked thirds up to the 13th), doubled in speed, shifted by 0 or 2 each bar
$: glitch(deg("<0 4 8 11>*2".add("<0 2>"), 7))
  .s('sine').fm(lead.bell.fm).fmh(3.5).attack(0.002).decay(0.9).sustain(0).release(0.1)
  .hpf(300).room(0.5).delay(0.35).delaytime((60 / BPM) * 0.75).delayfeedback(0.5)
  .mask(on('bell')).gain(lead.bell.vol.mul(0.4).mul(onLead).mul(lv('bell')))
