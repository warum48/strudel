// DARKWAVE 02 · NEON REQUIEM v3 · 120 BPM · D минор (+ фригийская bII = Eb)
// Тёмная сторона новой волны, свежий материал (не копия 01).
// Антипоп: гармония — цепь нисходящих терций Dm9 → Bbmaj7#11 → Gm9 → Ebmaj7#11
// (i–bVI–iv–bII), доминанты нет; Eb — неаполитанская краска, висит; #11 — джаз.
// Бас — педаль D с b2-соседом Eb, не проход по корням аккордов.
// Синтетика: TR-909/808, pulse-бас, полый pulse-пэд, string machine,
// Rhodes (электропиано), арпеджио из аккордов. 152 такта.
// v2: припевный лид не убран, а уведён в фильтр — глухой призрак под
// отдельным chord stab (пунктирная сетка, сильный LPF + delay).
// v3: добавлен PREVERSE; арп и соло разрежены двумя ручками (arp/lead thin) +
//     absolute-автоматизацией (PREVERSE и первый VERSE). В LOOP — слайдер.
// Форма: INTRO → PREVERSE → VERSE → VERSE B (брейк) → PRE → CHORUS → INTERLUDE →
//        VERSE 2 → CHORUS 2 → OUTRO → CHORUS 3 → PREOUTRO 2 → OUTRO 2.
setcpm(120 / 4)

// UI-манифест панели: обычный JS-объект (строки — одинарные).
const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
  switches: {
    mode: ['drive', 'push', 'half', 'stomp', 'sedate'],
    arpVar: ['low', 'high'],
    leadVar: ['verse', 'chorus'],
  },
}

// @mutes muteDrums,muteBass,muteSynths,muteFx

// ── переключатели ────────────────────────────────────────────────
const play = slider(1, 0, 2, 1)
const mode = slider(0, 0, 4, 1)
const arpVar = slider(0, 0, 1, 1)
const leadVar = slider(0, 0, 1, 1)
const holdBar = slider(0, 0, 151, 1)

// ── глобальные ───────────────────────────────────────────────────
const verb = slider(0.9, 0, 1, 0.01)
const tape = slider(0.4, 0, 1, 0.01)

const instruments = {
  drums: {
    kick: {
      name: 'Kick', mute: 'muteDrums',
      vol: slider(0.6, 0, 1, 0.01),
      cut: slider(900, 50, 6000, 20),
      tune: slider(1, 0.7, 1.4, 0.01),
      decay: slider(0.3, 0.08, 0.6, 0.01),
    },
    snare: {
      name: 'Snare', mute: 'muteDrums',
      vol: slider(0.4, 0, 0.8, 0.01),
      cut: slider(4200, 50, 9000, 20),
      decay: slider(0.18, 0.05, 0.5, 0.01),
      room: slider(0.7, 0, 1, 0.01),
    },
    clap: {
      name: 'Clap', mute: 'muteDrums',
      vol: slider(0.24, 0, 0.6, 0.01),
      cut: slider(3600, 50, 9000, 20),
      decay: slider(0.16, 0.04, 0.4, 0.01),
      room: slider(0.6, 0, 1, 0.01),
    },
    hat: {
      name: 'Hats', mute: 'muteDrums',
      vol: slider(0.16, 0, 0.5, 0.01),
      cut: slider(9000, 50, 14000, 50),
      decay: slider(0.05, 0.02, 0.2, 0.005),
      human: slider(0.15, 0, 0.6, 0.01),
    },
    ohat: {
      name: 'Open hat', mute: 'muteDrums',
      vol: slider(0.13, 0, 0.5, 0.01),
      cut: slider(7200, 50, 12000, 50),
      decay: slider(0.24, 0.05, 0.6, 0.01),
    },
    tom: {
      name: 'Toms', mute: 'muteDrums',
      vol: slider(0.18, 0, 0.7, 0.01),
      cut: slider(2400, 50, 8000, 20),
      decay: slider(0.22, 0.05, 0.6, 0.01),
    },
    rim: {
      name: 'Rim / click', mute: 'muteDrums',
      vol: slider(0.12, 0, 0.4, 0.01),
      cut: slider(5200, 50, 12000, 20),
      decay: slider(0.06, 0.02, 0.2, 0.005),
      echo: slider(0.18, 0, 0.6, 0.01),
    },
  },
  low: {
    bass: {
      name: 'Pulse bass', mute: 'muteBass',
      vol: slider(0.44, 0, 1, 0.01),
      cut: slider(80, 50, 300, 5),
      res: slider(6, 0, 18, 0.5),
      env: slider(2.4, 0, 8, 0.1),
      decay: slider(0.16, 0.04, 0.5, 0.01),
      pw: slider(0.35, 0.1, 0.5, 0.01),
      punch: slider(4, 0, 12, 0.5),
    },
    sub: {
      name: 'Sub', mute: 'muteBass',
      vol: slider(0.16, 0, 0.5, 0.01),
      cut: slider(120, 50, 400, 5),
      decay: slider(0.5, 0.1, 1.2, 0.01),
    },
  },
  keys: {
    pad: {
      name: 'Hollow pad', mute: 'muteSynths',
      vol: slider(0.13, 0, 0.5, 0.01),
      cut: slider(860, 50, 6000, 20),
      res: slider(8, 0, 12, 0.1),
      pw: slider(0.28, 0.05, 0.5, 0.01),
      det: slider(0.12, 0, 0.6, 0.01),
      atk: slider(0.9, 0.05, 3, 0.05),
      rel: slider(2.6, 0.4, 6, 0.1),
      chorus: slider(0.84, 0, 1, 0.01),
    },
    strings: {
      name: 'String machine', mute: 'muteSynths',
      vol: slider(0.08, 0, 0.5, 0.01),
      cut: slider(1240, 50, 8000, 20),
      atk: slider(0.5, 0.05, 3, 0.05),
      rel: slider(2.2, 0.3, 6, 0.1),
      chorus: slider(0.75, 0, 1, 0.01),
    },
    rhodes: {
      name: 'Rhodes', mute: 'muteSynths',
      vol: slider(0.3, 0, 0.5, 0.01),
      cut: slider(2600, 50, 8000, 20),
      fm: slider(1.3, 0, 5, 0.1),
      ratio: slider(1, 0.5, 4, 0.01),
      decay: slider(1.1, 0.2, 3, 0.05),
      rel: slider(2.4, 0.3, 5, 0.1),
      chorus: slider(0.5, 0, 1, 0.01),
      echo: slider(0.18, 0, 0.6, 0.01),
    },
    arp: {
      name: 'Arp', mute: 'muteSynths',
      vol: slider(0.5, 0, 1, 0.01),
      cut: slider(3720, 50, 8000, 20),
      q: slider(2, 0.5, 16, 0.5),
      pw: slider(0.2, 0.05, 0.5, 0.01),
      decay: slider(0.09, 0.02, 0.3, 0.005),
      echo: slider(0.38, 0, 0.8, 0.01),
      thin: slider(0.5, 0, 1, 0.01),
    },
    lead: {
      name: 'Lead', mute: 'muteSynths',
      vol: slider(0.42, 0, 0.5, 0.01),
      cut: slider(860, 50, 8000, 20),
      q: slider(4, 0, 12, 0.5),
      pw: slider(0.35, 0.1, 0.5, 0.01),
      atk: slider(0.042, 0.002, 0.3, 0.002),
      decay: slider(0.28, 0.05, 0.8, 0.01),
      echo: slider(0.42, 0, 0.9, 0.01),
      thin: slider(0.5, 0, 1, 0.01),
    },
    stab: {
      name: 'Chord stab', mute: 'muteSynths',
      vol: slider(0.34, 0, 1, 0.01),
      cut: slider(1600, 50, 5000, 20),
      res: slider(4, 0, 16, 0.5),
      decay: slider(0.26, 0.03, 0.6, 0.005),
      det: slider(0.12, 0, 0.5, 0.01),
      echo: slider(0.5, 0, 0.9, 0.01),
    },
  },
  atmos: {
    air: {
      name: 'Air', mute: 'muteFx',
      vol: slider(0.08, 0, 0.2, 0.005),
      cut: slider(1400, 50, 5000, 20),
      lfo: slider(0.5, 0, 2, 0.01),
    },
    tape: {
      name: 'Tape', mute: 'muteFx',
      vol: slider(0.05, 0, 0.2, 0.005),
      cut: slider(5200, 50, 12000, 20),
    },
    riser: {
      name: 'Noise riser', mute: 'muteFx',
      vol: slider(0.04, 0, 0.4, 0.01),
      cut: slider(5000, 50, 12000, 20),
      hpf: slider(400, 50, 2000, 10),
    },
  },
  fx: {
    reverb: { size: slider(6, 1, 10, 0.5) },
    delay: { time: slider(0.375, 0.125, 0.75, 0.005) },
  },
}
const { drums, low, keys, atmos, fx } = instruments

// ── TIMELINE: 152 такта ──────────────────────────────────────────
const TIMELINE = [
  { bars: 8,  name: 'INTRO',     values: { kick: 0, snare: 0, clap: 0, hat: 0, ohat: 0, tom: 0, rim: 0, bass: 0, sub: 0, pad: 1, strings: 0, rhodes: 1, stab: 0, arp: 0, lead: 0, air: 1, tape: 1, riser: 0, mode: 2, arpVar: 0, leadVar: 0 } },
  { bars: 16,  name: 'PREVERSE',  values: { kick: 0, snare: 0, clap: 0, hat: 0, ohat: 0, tom: 0, rim: 0, bass: 0, sub: 0, pad: 1, strings: 0, rhodes: 1, stab: 0, arp: 1, lead: 1, air: 1, tape: 1, riser: 0, mode: 2, arpVar: 0, leadVar: 0 } },
  { bars: 14, name: 'VERSE',     values: { kick: 1, snare: 1, clap: 0, hat: 0.8, ohat: 0.15, tom: 0.2, rim: 0.3, bass: 1, sub: 0, pad: 1, strings: 0, rhodes: 1, stab: 0, arp: 1, lead: 1, air: 1, tape: 1, riser: 0, mode: 2, arpVar: 0, leadVar: 0 } },
  { bars: 2,  name: 'VERSE B',   values: { kick: 0, snare: 0, clap: 0, hat: 0.8, ohat: 0.15, tom: 0.2, rim: 0.3, bass: 1, sub: 0, pad: 1, strings: 0, rhodes: 1, stab: 0, arp: 1, lead: 1, air: 1, tape: 1, riser: 0, mode: 2, arpVar: 0, leadVar: 0, build: 1 } },
  { bars: 16, name: 'PRE',       values: { kick: 1, snare: 0.7, clap: 0.4, hat: 1, ohat: 0.4, tom: 0.8, rim: 0.4, bass: 1, sub: 0, pad: 1, strings: 1, rhodes: 1, stab: 0, arp: 1, lead: 1, air: 1, tape: 1, riser: 1, mode: 1, arpVar: 1, leadVar: 0, build: 0 } },
  { bars: 16, name: 'CHORUS',    values: { kick: 1, snare: 1, clap: 1, hat: 1, ohat: 0.7, tom: 0.5, rim: 0.2, bass: 1, sub: 1, pad: 1, strings: 1, rhodes: 1, stab: 1, arp: 1, lead: 1, air: 1, tape: 1, riser: 0, mode: 1, arpVar: 1, leadVar: 1 } },
  { bars: 8,  name: 'INTERLUDE', values: { kick: 0, snare: 0, clap: 0, hat: 0.3, ohat: 0, tom: 0.5, rim: 0.4, bass: 1, sub: 0, pad: 1, strings: 1, rhodes: 1, stab: 0, arp: 1, lead: 0, air: 1, tape: 1, riser: 0, mode: 3, arpVar: 0, leadVar: 0 } },
  { bars: 16, name: 'VERSE 2',   values: { kick: 1, snare: 1, clap: 0, hat: 1, ohat: 0.2, tom: 0.2, rim: 0.3, bass: 1, sub: 0, pad: 1, strings: 0, rhodes: 1, stab: 0, arp: 1, lead: 1, air: 1, tape: 1, riser: 0, mode: 1, arpVar: 0, leadVar: 0 } },
  { bars: 16, name: 'CHORUS 2',  values: { kick: 1, snare: 1, clap: 1, hat: 1, ohat: 0.7, tom: 0.5, rim: 0.2, bass: 1, sub: 1, pad: 1, strings: 1, rhodes: 1, stab: 1, arp: 1, lead: 1, air: 1, tape: 1, riser: 0, mode: 1, arpVar: 1, leadVar: 1 } },
  { bars: 8,  name: 'OUTRO',     values: { kick: 0.5, snare: 0, clap: 0, hat: 0.4, ohat: 0, tom: 0.2, rim: 0.2, bass: 1, sub: 0, pad: 1, strings: 1, rhodes: 1, stab: 0, arp: 1, lead: 1, air: 1, tape: 1, riser: 0, mode: 3, arpVar: 0, leadVar: 0 } },
  { bars: 16, name: 'CHORUS 3',  values: { kick: 0.5, snare: 0, clap: 0, hat: 0.4, ohat: 0, tom: 0.2, rim: 0.2, bass: 1, sub: 1, pad: 1, strings: 1, rhodes: 1, stab: 1, arp: 1, lead: 1, air: 1, tape: 1, riser: 0, mode: 3, arpVar: 1, leadVar: 1 } },
  { bars: 8,  name: 'PREOUTRO 2', values: { kick: 1, snare: 0, clap: 0, hat: 1, ohat: 0, tom: 0, rim: 0, bass: 1, sub: 0, pad: 1, strings: 1, rhodes: 1, stab: 0, arp: 1, lead: 0, air: 1, tape: 1, riser: 0, mode: 4, arpVar: 0, leadVar: 0 } },
  { bars: 8,  name: 'OUTRO 2',   values: { kick: 0, snare: 0, clap: 0, hat: 0, ohat: 0, tom: 0, rim: 0, bass: 0, sub: 0, pad: 1, strings: 1, rhodes: 1, stab: 0, arp: 0, lead: 0, air: 1, tape: 1, riser: 0, mode: 3, arpVar: 0, leadVar: 0 } },
]

// ── AUTOMATION: множители к слайдерам во времени (нативно) ───────
const AUTOMATION = [
  { path: 'keys.pad.cut',     points: [['INTRO', 0, 1], ['PRE', 0, 1.4], ['CHORUS', 0, 2.2], ['INTERLUDE', 0, 2.2], ['VERSE 2', 0, 1], ['CHORUS 2', 0, 2.2], ['OUTRO', 0, 1.2], ['CHORUS 3', 0, 2], ['PREOUTRO 2', 0, 0.35], ['OUTRO 2', 8, 0.2]] },
  { path: 'keys.strings.cut', points: [['INTERLUDE', 0, 1], ['VERSE 2', 0, 2], ['CHORUS 2', 0, 1.6], ['OUTRO', 0, 1.2], ['CHORUS 3', 0, 1.5], ['PREOUTRO 2', 0, 0.3], ['OUTRO 2', 0, 0.4], ['OUTRO 2', 8, 0.1]] },
  { path: 'keys.arp.cut',     points: [['VERSE', 0, 0.5], ['PRE', 0, 1.6], ['CHORUS', 0, 2.2], ['CHORUS', 8, 3.2], ['INTERLUDE', 0, 2.2], ['VERSE 2', 0, 1.2], ['CHORUS 2', 0, 3.4], ['OUTRO', 0, 2.4], ['CHORUS 3', 0, 3], ['CHORUS 3', 15, 3], ['PREOUTRO 2', 0, 1], ['OUTRO 2', 0, 0.2], ['OUTRO 2', 8, 0.2]] },
  { path: 'keys.arp.q',       points: [['VERSE 2', 0, 1], ['VERSE 2', 8, 2], ['CHORUS 2', 0, 1]] },
  { path: 'keys.arp.thin',    absolute: true, points: [['INTRO', 0, 0], ['PREVERSE', 0, 0.5], ['VERSE', 0, 0.5], ['VERSE', 10, 0.5], ['VERSE', 12, 0]] },
  { path: 'keys.lead.thin',   absolute: true, points: [['INTRO', 0, 0], ['PREVERSE', 0, 0.5], ['VERSE', 0, 0.5], ['VERSE', 10, 0.5], ['VERSE', 12, 0]] },
  { path: 'keys.lead.cut',    points: [['VERSE', 0, 0.3], ['PRE', 0, 1], ['CHORUS', 0, 0.6], ['CHORUS', 8, 0.5], ['INTERLUDE', 0, 2.6], ['VERSE 2', 0, 1], ['CHORUS 2', 0, 0.5], ['OUTRO', 0, 2.8], ['CHORUS 3', 0, 0.5], ['PREOUTRO 2', 0, 0.3], ['OUTRO 2', 0, 1.2], ['OUTRO 2', 8, 0.2]] },
  { path: 'low.bass.cut',     points: [['INTRO', 0, 1], ['PRE', 0, 1], ['CHORUS', 0, 1.3], ['INTERLUDE', 0, 1.3], ['VERSE 2', 0, 1], ['CHORUS 2', 0, 1.3], ['OUTRO', 0, 1], ['CHORUS 3', 0, 1.3], ['PREOUTRO 2', 0, 0.5], ['OUTRO 2', 0, 1], ['OUTRO 2', 8, 0.3]] },
]
const TL_TOTAL = TIMELINE.reduce((n, s) => n + s.bars, 0)
const sectionStart = (name) => {
  let at = 0
  for (const s of TIMELINE) {
    if (s.name === name) return at
    at += s.bars
  }
  return TL_TOTAL
}
const autoPoints = (path) => {
  const pts = AUTOMATION.find((a) => a.path === path)?.points || []
  return pts.map((p) => p.length >= 3
    ? [sectionStart(p[0]) + Number(p[1]), Number(p[2])]
    : [Number(p[0]), Number(p[1])])
}
const autoCurve = (path) => {
  const pts = autoPoints(path)
  if (!pts.length) return pure(1)
  const segs = []
  let pos = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i]
    const [b, vb] = pts[i + 1]
    if (a > pos) segs.push([a - pos, pure(1)])
    if (b > a) segs.push([b - a, va === vb ? pure(va) : saw.range(va, vb).slow(b - a)])
    pos = b
  }
  if (pos < TL_TOTAL) segs.push([TL_TOTAL - pos, pure(pts[pts.length - 1][1])])
  return arrange(...segs)
}
const tlCurve = (key) => {
  let last = 0
  const segs = []
  for (const sec of TIMELINE) {
    if (Object.prototype.hasOwnProperty.call(sec.values, key)) last = sec.values[key]
    if (sec.bars > 0) segs.push([sec.bars, pure(last)])
  }
  return arrange(...segs)
}
const state = play.fmap((v) => Math.round(v))
const songGate = state.fmap((v) => (v === 1 ? 1 : 0))
const loopGate = state.fmap((v) => (v === 0 ? 1 : 0))
const holdGate = state.fmap((v) => (v === 2 ? 1 : 0))
const sectionAt = (bar) => {
  let at = 0
  for (let i = 0; i < TIMELINE.length; i++) {
    at += TIMELINE[i].bars
    if (bar < at) return i
  }
  return TIMELINE.length - 1
}
const holdIndex = holdBar.fmap((bar) => sectionAt(Math.max(0, Math.round(bar))))
const sectionValue = (key) =>
  holdIndex.pick(TIMELINE.map((sec) => pure(sec.values[key] ?? 0)))
// SONG → TIMELINE, LOOP → loopLevel, HOLD → значения секции.
const tlOr = (key, loopLevel = pure(1)) => {
  const base = tlCurve(key).mul(songGate).add(loopLevel.mul(loopGate))
  return base.add(sectionValue(key).mul(holdGate))
}
const autoSwitch = (key, knob) =>
  tlCurve(key).mul(songGate).add(knob.mul(loopGate)).add(sectionValue(key).mul(holdGate))
const modeAuto = autoSwitch('mode', mode)
const arpAuto = autoSwitch('arpVar', arpVar)
const leadAuto = autoSwitch('leadVar', leadVar)
// AUTOMATION: SONG — кривая, LOOP — ×1, HOLD — снимок на holdBar.
const autoValueAt = (path, bar) => {
  const pts = autoPoints(path)
  if (!pts.length) return 1
  if (bar < pts[0][0]) return 1
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, va] = pts[i]
    const [b, vb] = pts[i + 1]
    if (bar <= b) return a === b ? vb : va + ((vb - va) * (bar - a)) / (b - a)
  }
  return pts[pts.length - 1][1]
}
const autoAt = (path) =>
  autoCurve(path).mul(songGate)
    .add(loopGate)
    .add(holdBar.fmap((b) => autoValueAt(path, b)).mul(holdGate))
const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}
// Гейт на уровне паттерна: выключенные секции не порождают событий вообще.
const gateOf = (key) => tlOr(key).fmap((v) => v > 0.001)
// Прореживание арпа/соло: два слайдера (keys.arp.thin / keys.lead.thin) +
// absolute-автоматизация по секциям. В LOOP берётся слайдер, в SONG/HOLD — кривая.
const autoAbsAt = (path, base) =>
  autoCurve(path).mul(songGate)
    .add(base.mul(loopGate))
    .add(holdBar.fmap((b) => autoValueAt(path, b)).mul(holdGate))
    .fmap((v) => Math.max(0, Math.min(1, v)))
const arpThin = autoAbsAt('keys.arp.thin', keys.arp.thin)
const leadThin = autoAbsAt('keys.lead.thin', keys.lead.thin)

// ── МАТЕРИАЛ (figures): D minor, нисходящие терции ──────────────
// Dm9 → Bbmaj7#11 → Gm9 → Ebmaj7#11 (i–bVI–iv–bII). Eb — фригийская bII, висит.
// #11 на мажорах + 9-ки — джазовый «светло-грустный» (лидийский) оттенок;
// 7/9/#11 не разрешаются, каденций нет.
const figures = {
  chords: note(m('<[d3,f3,a3,c4,e4] [d3,f3,a3,bb3,e4] [g3,bb3,d4,f4,a4] [eb3,g3,bb3,d4,a4]>')),
  pedal: note(m('<d1 d1 eb1 d1 d1 eb1 d1 d1>')),
  sub: note(m('d1')).slow(2),
  leadVerse: note(m('d4 ~ f4 ~ g4 d4 ~ a3 ~ c4 ~ d4 g4 ~ a3 ~')),
  leadChorus: note(m('<[a4 ~ c5 ~ d5 c5 ~ a4 ~ g4 a4 ~ c5 ~ bb4 ~] [a4 ~ c5 ~ d5 c5 ~ a4 ~ g4 a4 ~ c5 ~ bb4 ~] [a4 ~ c5 ~ f5 c5 ~ a4 ~ g4 a4 ~ c5 ~ bb4 ~] [a4 ~ c5 ~ f5 c5 ~ a4 ~ g4 a4 ~ c5 ~ bb4 ~] [a4 ~ c5 ~ d5 c5 ~ a4 ~ g4 a4 ~ c5 ~ bb4 ~] [a4 ~ c5 ~ d5 c5 ~ a4 ~ g4 a4 ~ c5 ~ bb4 ~] [a4 ~ c5 ~ f5 c5 ~ a4 ~ g4 a4 ~ c5 ~ bb4 ~] [a4 ~ c5 ~ f5 c5 ~ a4 ~ g4 a4 ~ c5 ~ bb4 ~] [d4 ~ f4 ~ g4 d4 ~ a3 ~ c4 ~ d4 g4 ~ a3 ~] [d4 ~ f4 ~ g4 d4 ~ a3 ~ c4 ~ d4 g4 ~ a3 ~] [d4 ~ f4 ~ a4 d4 ~ a3 ~ c4 ~ d4 a4 ~ a3 ~] [d4 ~ f4 ~ a4 d4 ~ a3 ~ c4 ~ d4 a4 ~ a3 ~] [d4 ~ f4 ~ g4 d4 ~ a3 ~ c4 ~ d4 g4 ~ a3 ~] [d4 ~ f4 ~ g4 d4 ~ a3 ~ c4 ~ d4 g4 ~ a3 ~] [d4 ~ f4 ~ a4 d4 ~ a3 ~ c4 ~ d4 a4 ~ a3 ~] [d4 ~ f4 ~ a4 d4 ~ a3 ~ c4 ~ d4 a4 ~ a3 ~]>')),
  rhodes: note(m('<[f4,c5] [d4,a4] [bb3,f4] [g4,d5]>')).slow(2),
}
const { chords } = figures

// ── РИТМЫ (grooves): mode 0..3 ──────────────────────────────────
const grooves = {
  kick: [
    m('x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~'),
    m('x ~ ~ x ~ ~ x ~ x ~ ~ x ~ ~ x ~'),
    m('x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~'),
    m('x ~ x ~ x ~ ~ x x ~ x ~ x ~ ~ ~'),
    m('x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'),
  ],
  snare: [
    m('~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~'),
    m('~ ~ x ~ x ~ ~ ~ ~ ~ x ~ x ~ ~ x'),
    m('~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~'),
    m('~ ~ ~ ~ x ~ ~ ~ ~ ~ x ~ x ~ x ~'),
    m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'),
  ],
  hat: [
    m('x ~ x ~ x ~ x ~ x ~ x ~ x ~ x ~'),
    m('x x x x x x x x x x x x x x x x'),
    m('x ~ x x ~ x ~ x x ~ x ~ x x ~ x'),
    m('x ~ x ~ x x ~ x x ~ x ~ x x x ~'),
    m('x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~'),
  ],
  bass: [
    m('x ~ x ~ x ~ x ~'),
    m('x ~ x x ~ x x ~'),
    m('x ~ ~ ~ x ~ ~ ~'),
    m('x x ~ x x ~ x ~'),
    m('x ~ ~ ~ x ~ ~ ~'),
  ],
}
const groove = (part) => modeAuto.pick(grooves[part])

// ── СЛОИ ────────────────────────────────────────────────────────
$: s(m('bd')).bank('RolandTR909').struct(groove('kick'))
  .gain(drums.kick.vol.mul(tlOr('kick')))
  .lpf(drums.kick.cut).lpq(1)
  .speed(drums.kick.tune)
  .decay(drums.kick.decay).sustain(0).release(0.03)
  .duckorbit(2).duckdepth(0.4).duckattack(0.12)
  .mask(gateOf('kick')).filter(audible)
  .label('drums.kick')

$: s(m('sd')).bank('LinnLM1').struct(groove('snare'))
  .gain(drums.snare.vol.mul(tlOr('snare')))
  .lpf(drums.snare.cut).lpq(2).hpf(220)
  .decay(drums.snare.decay).sustain(0).release(0.06)
  .room(verb.mul(drums.snare.room)).roomsize(fx.reverb.size)
  .mask(gateOf('snare')).filter(audible)
  .label('drums.snare')

// ── VERSE B (брейк): сломанный + ускоренный кик, ролл снейра, свист ──
// buildGate — только в секции VERSE B (в LOOP выключено): переход не «рвётся».
const buildGate = tlOr('build', pure(0)).fmap((v) => v > 0.001)
$: s(m('bd')).bank('RolandTR909')
  .struct(m('<[x ~ ~ x ~ ~ x ~ ~ x ~ ~ x ~ ~ ~] [x ~ x ~ x ~ x ~ x x x x x x x ~]>'))
  .gain(drums.kick.vol.mul(0.9))
  .lpf(drums.kick.cut).lpq(1)
  .speed(drums.kick.tune)
  .decay(drums.kick.decay).sustain(0).release(0.03)
  .mask(buildGate).filter(audible)
  .label('drums.kickRoll')

$: s(m('sd')).bank('LinnLM1')
  .struct(m('<[~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~] [~ ~ ~ ~ x ~ ~ ~ x x x x x x x ~]>'))
  .gain(drums.snare.vol.mul(0.85))
  .lpf(drums.snare.cut).lpq(2).hpf(220)
  .decay(drums.snare.decay).sustain(0).release(0.06)
  .room(verb.mul(drums.snare.room)).roomsize(fx.reverb.size)
  .mask(buildGate).filter(audible)
  .label('drums.fill')

$: s(m('white')).slow(2)
  .gain(atmos.riser.vol.mul(0.9))
  .hpf(atmos.riser.hpf)
  .lpf(atmos.riser.cut).lpenv(3).lpa(2).lpd(0.5)
  .attack(0.2).decay(2).sustain(0.2).release(0.1)
  .mask(buildGate).filter(audible)
  .label('atmos.buildRiser')

$: s(m('cp')).bank('RolandTR909').struct(groove('snare'))
  .gain(drums.clap.vol.mul(tlOr('clap')))
  .lpf(drums.clap.cut).hpf(600).lpq(1)
  .decay(drums.clap.decay).sustain(0)
  .room(verb.mul(drums.clap.room)).roomsize(fx.reverb.size)
  .mask(gateOf('clap')).filter(audible)
  .label('drums.clap')

$: s(m('hh')).bank('RolandTR909').struct(groove('hat'))
  .sometimesBy(drums.hat.human, (x) => x.late(0.015))
  .gain(drums.hat.vol.mul(tlOr('hat')).mul(m('[1 .55 .8 .45]*4')))
  .lpf(drums.hat.cut).hpf(700)
  .decay(drums.hat.decay).sustain(0)
  .mask(gateOf('hat')).filter(audible)
  .label('drums.hat')

$: s(m('oh')).bank('RolandTR909').struct(m('~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~'))
  .gain(drums.ohat.vol.mul(tlOr('ohat')))
  .lpf(drums.ohat.cut).hpf(500)
  .decay(drums.ohat.decay).sustain(0)
  .room(verb.mul(0.5)).roomsize(fx.reverb.size)
  .mask(gateOf('ohat')).filter(audible)
  .label('drums.ohat')

// Томы — филлы, не в каждом такте.
$: s(m('lt')).bank('RolandTR808').struct(m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ x ~'))
  .sometimesBy(0.5, (x) => x.struct(m('~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~ x x ~')))
  .gain(drums.tom.vol.mul(tlOr('tom')))
  .lpf(drums.tom.cut).lpq(2)
  .decay(drums.tom.decay).sustain(0)
  .room(verb.mul(0.4)).roomsize(fx.reverb.size)
  .mask(gateOf('tom')).filter(audible)
  .label('drums.tom')

$: s(m('rim')).bank('RolandTR808').struct(m('~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~'))
  .gain(drums.rim.vol.mul(tlOr('rim')))
  .lpf(drums.rim.cut).hpf(900).lpq(2)
  .decay(drums.rim.decay).sustain(0)
  .delay(drums.rim.echo).delaytime(fx.delay.time).delayfeedback(0.3)
  .mask(gateOf('rim')).filter(audible)
  .label('drums.rim')

// Pulse-бас: педаль D + b2-сосед Eb, редкий октавный бросок.
$: figures.pedal.struct(groove('bass'))
  .sometimesBy(0.14, (x) => x.add(note(12)))
  .s(m('pulse')).pw(low.bass.pw).unison(1)
  .gain(low.bass.vol.mul(tlOr('bass')))
  .lpf(low.bass.cut.mul(autoAt('low.bass.cut')).mul(perlin.slow(8).range(0.85, 1))).lpq(low.bass.res).ftype('24db')
  .lpenv(low.bass.env).lpa(0.002).lpd(low.bass.decay).lpsustain(0.15)
  .penv(low.bass.punch).pattack(0.001).pdecay(0.05)
  .clip(0.9).decay(0.12).sustain(0.45).release(0.04)
  .orbit(2)
  .mask(gateOf('bass')).filter(audible)
  .label('low.bass')

// Sine-саб в припевах: тот же педальный D.
$: figures.sub.s(m('sine'))
  .gain(low.sub.vol.mul(tlOr('sub')))
  .lpf(low.sub.cut)
  .attack(0.02).decay(low.sub.decay).sustain(0.8).release(0.3)
  .orbit(2)
  .mask(gateOf('sub')).filter(audible)
  .label('low.sub')

// Полый pulse-пэд: chorus, не Juno-стек. Не на дакаемой орбите.
$: chords.slow(2)
  .s(m('pulse')).pw(keys.pad.pw).unison(2).detune(keys.pad.det)
  .gain(keys.pad.vol.mul(tlOr('pad')))
  .hpf(200)
  .lpf(keys.pad.cut.mul(autoAt('keys.pad.cut')).mul(perlin.slow(16).range(0.8, 1.2))).lpq(keys.pad.res)
  .attack(keys.pad.atk).decay(1.8).sustain(0.85).release(keys.pad.rel)
  .chorus(keys.pad.chorus)
  .room(verb).roomsize(fx.reverb.size)
  .mask(gateOf('pad')).filter(audible)
  .label('keys.pad')

// String machine: октавой выше, только когда есть место.
$: chords.slow(2).add(note(12))
  .s(m('sawtooth')).unison(4).detune(0.18)
  .gain(keys.strings.vol.mul(tlOr('strings')))
  .hpf(380)
  .lpf(keys.strings.cut.mul(autoAt('keys.strings.cut'))).lpq(1)
  .attack(keys.strings.atk).decay(2).sustain(0.8).release(keys.strings.rel)
  .chorus(keys.strings.chorus)
  .room(verb.mul(0.9)).roomsize(fx.reverb.size)
  .mask(gateOf('strings')).filter(audible)
  .label('keys.strings')

// Rhodes (электропиано, не акустика): редкие guide-tone аккордики (3-и/7-е).
$: figures.rhodes
  .s(m('sine')).fmi(keys.rhodes.fm).fmh(keys.rhodes.ratio)
  .gain(keys.rhodes.vol.mul(tlOr('rhodes')))
  .hpf(140).lpf(keys.rhodes.cut)
  .attack(0.003).decay(keys.rhodes.decay).sustain(0.12).release(keys.rhodes.rel)
  .chorus(keys.rhodes.chorus)
  .delay(keys.rhodes.echo).delaytime(fx.delay.time).delayfeedback(0.35)
  .room(verb.mul(0.6)).roomsize(fx.reverb.size)
  .pan(sine.slow(8).range(0.4, 0.6))
  .mask(gateOf('rhodes')).filter(audible)
  .label('keys.rhodes')

// Арпеджио из аккордов (не из отдельной строки).
const arpLine = arpAuto.pick([
  chords.slow(2).arp(m('0 1 2 1 2 3 2 1')),
  chords.slow(2).arp(m('0 2 3 2 1 0 1 2')).add(note(12)),
])
$: arpLine
  .s(m('pulse')).pw(keys.arp.pw).unison(1)
  .gain(keys.arp.vol.mul(tlOr('arp')))
  .lpf(keys.arp.cut.mul(autoAt('keys.arp.cut'))).lpq(keys.arp.q.mul(autoAt('keys.arp.q')))
  .attack(0.002).decay(keys.arp.decay).sustain(0).release(0.05)
  .delay(keys.arp.echo).delaytime(fx.delay.time).delayfeedback(0.45)
  .room(verb.mul(0.5)).roomsize(fx.reverb.size)
  .pan(sine.slow(8).range(0.3, 0.7))
  .degradeBy(arpThin)
  .mask(gateOf('arp')).filter(audible)
  .label('keys.arp')

// Лид: две фразы — куплетная и припевная (не закрываются на тонике).
const leadLine = leadAuto.pick([figures.leadVerse, figures.leadChorus])
$: leadLine
  .s(m('square')).pw(keys.lead.pw).unison(1)
  .gain(keys.lead.vol.mul(tlOr('lead')))
  .lpf(keys.lead.cut.mul(autoAt('keys.lead.cut'))).lpq(keys.lead.q)
  .attack(keys.lead.atk).decay(keys.lead.decay).sustain(0.3).release(0.2)
  .delay(keys.lead.echo).delaytime(fx.delay.time).delayfeedback(0.5)
  .room(verb.mul(0.7)).roomsize(fx.reverb.size)
  .pan(sine.slow(8).range(0.42, 0.58))
  .degradeBy(leadThin)
  .mask(gateOf('lead')).filter(audible)
  .label('keys.lead')

// CHORUS chord stab: 1 удар/такт в первой половине припева (8 тактов), 3 удара —
// во второй; сильный LPF + delay, фильтрованный пульс, не мелодия.
const STAB_RHY = m('<[x ~ ~ x ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~] [x ~ ~ x ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~] [x ~ ~ x ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~] [x ~ ~ x ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~] [x ~ ~ x ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~] [x ~ ~ x ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~] [x ~ ~ x ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~] [x ~ ~ x ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~] [x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] [x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] [x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] [x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] [x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] [x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] [x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~] [x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~]>')
$: chords.slow(2).add(note(12)).struct(STAB_RHY)
  .s(m('sawtooth')).unison(2).detune(keys.stab.det)
  .gain(keys.stab.vol.mul(tlOr('stab')))
  .hpf(160).lpf(keys.stab.cut).lpq(keys.stab.res)
  .attack(0.004).decay(keys.stab.decay).sustain(0).release(0.15)
  .delay(keys.stab.echo).delaytime(fx.delay.time).delayfeedback(0.45)
  .room(verb.mul(0.5)).roomsize(fx.reverb.size)
  .pan(0.5)
  .mask(gateOf('stab')).filter(audible)
  .label('keys.stab')

// Воздух: тёмный brown-шум.
$: s(m('brown')).struct(m('x*2'))
  .gain(atmos.air.vol.mul(tlOr('air')))
  .lpf(atmos.air.cut.mul(atmos.air.lfo.fmap((v) => 0.5 + v * 4))).hpf(300)
  .mask(gateOf('air')).filter(audible)
  .label('atmos.air')

// Лента — тихо, в паузах.
$: s(m('crackle')).struct(m('x*2'))
  .gain(atmos.tape.vol.mul(tape).mul(tlOr('tape')))
  .lpf(atmos.tape.cut).hpf(400)
  .mask(gateOf('tape')).filter(audible)
  .label('atmos.tape')

// Riser: длинный шум, открывается фильтром.
$: s(m('white')).slow(4)
  .gain(atmos.riser.vol.mul(tlOr('riser')))
  .hpf(atmos.riser.hpf)
  .lpf(atmos.riser.cut)
  .lpenv(2).lpa(6).lpd(2).lpsustain(0.2)
  .attack(2).decay(2).sustain(0.7).release(1.2)
  .room(verb.mul(0.6)).roomsize(fx.reverb.size)
  .mask(gateOf('riser')).filter(audible)
  .label('atmos.riser')
