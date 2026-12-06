// ══════════════════════════════════════════════════════════════════════
//  MODULO CORE · 140 BPM · 112 bars · aggressive computed IDM
//
//  Агрессивный брат MODULO. ДНК того трека сохранена: высота считается
//  ступенями chord-scale, порядок аккордов — перестановкой (i*pm+po) mod 8,
//  ритм — Thue-Morse и LCG, глитч живёт по timeline. Убрано то, что делало
//  звук «светлым»: высокие FM-пинги и колокольчики, непрерывный пэд, верб
//  на весь верх. Вместо этого:
//
//   1. БРЕЙК КАК ГЛАВНЫЙ ИНСТРУМЕНТ. Один amencutup-столбец, крупные
//      слайсы, короткий гейт вместо хвоста, низ вырезан (hpf 180), один
//      общий crush+shape на шину. Паттерн меняется на границах секций,
//      роллы — только на последнем такте фразы.
//      Источник: docs/breakcore/README.en.md §0/§2 и 04-sound-design §1/§10.
//   2. ЗЛОЙ НИЗ — три разные задачи, три разных слоя. sub (синус, 41…78 Гц,
//      настоящий glide), growl (две расстроенные пилы, ladder drive, LFO
//      на срезе в 1/8 — wobble), shredder (негармонический FM + короткая
//      обратная связь 27 мс — металлический оскал, а не дисторшн поверх
//      всего). Все трое в orbit 2, поэтому бочка их приседает.
//   3. ДАБ-СТАБ ВМЕСТО ПЭДА. Короткий удар по аккорду на оффбитах,
//      резонантный срез, эхо на 3/16 и 6/16 с фидбеком. Непрерывной ткани
//      больше нет — гармонию держат стабы и саб.
//   4. ГЛИТЧ ТОЖЕ ПОТЕМНЕЛ. ply/сдвиг/реверс остались, но материал
//      фильтруется снизу и сверху (50…3500 Гц), а не party-искры на 8k.
//
//  ══ РЕЦЕПТЫ ══════════════════════════════════════════════════════════
//  glide и accent — из docs/switchangel-recipes.md (prebake Switch Angel).
//  glide считает ТОЧНЫЙ интервал от предыдущей ноты, а не фиксированный
//  сдвиг; accent громче И ярче одним вызовом. rlpf/DX/fill/bend НЕ взяты:
//  нам нужны герцовые ручки с минимумом 50 (правило репо), а саб уже
//  двухоператорный FM через .fm() — третий слой был бы избыточным.
//
//  ══ ПРАВИЛА ═══════════════════════════════════════════════════════════
//  • У каждой дорожки vol, под ним cut. В цепочке .gain(), под ним .lpf().
//  • Энергия секций — плотность и включение, НЕ громкость.
//  • Каждая дорожка кончается .filter(audible): gain 0 всё равно строил бы
//    узлы и AudioWorklet'ы.
//  • worklet'ы (crush/shape/distort/drive) только на брейке, кике, гроуле
//    и редких сэмплах — не на 16-х хэтах.
//  • @dark: тритоны здесь намеренный элемент стиля, не случайная грязь.
// ══════════════════════════════════════════════════════════════════════

const BPM = 140
setcpm(BPM / 4) // один цикл = такт 4/4 (≈ 1.71 с)

// ══════════════════════════════════════════════════════════════════════
//  ШИРИНА СЛАЙДЕРОВ + ЛЕЧЕНИЕ РАССИНХРОНА (обязательные два блока)
// ══════════════════════════════════════════════════════════════════════
const SLIDER_PX = 180
if (typeof document !== 'undefined' && !document.getElementById('slider-w')) {
  const st = document.createElement('style')
  st.id = 'slider-w'
  st.textContent = '.cm-slider input { width: ' + SLIDER_PX + 'px !important; }'
  document.head.appendChild(st)
}

if (typeof document !== 'undefined' && !window.__sliderSync) {
  const syncSliders = () => {
    const m = window.strudelMirror
    if (!m || !m.editor) return
    const doc = m.editor.state.doc
    for (const el of document.querySelectorAll('.cm-slider input')) {
      if (typeof el.from !== 'number') continue
      const t = doc.sliceString(el.from, el.from + 24).match(/^-?\d+(?:\.\d+)?/)
      if (!t) continue
      if (el.originalValue !== t[0]) el.originalValue = t[0]
      if (Number(el.value) !== Number(t[0])) el.value = t[0]
    }
  }
  window.__sliderSync = setInterval(syncSliders, 200)
  document.addEventListener('scroll', () => requestAnimationFrame(syncSliders), true)
  document.addEventListener('pointerdown', syncSliders, true)
}

if (typeof samples === 'function') {
  samples('github:tidalcycles/Dirt-Samples')
  samples('github:tidalcycles/uzu-drumkit')
}

// ══════════════════════════════════════════════════════════════════════
//  UI
// ══════════════════════════════════════════════════════════════════════
const UI = {
  transport: { name: 'play', labels: ['loop', 'song', 'hold'] },
  holdBar: 'holdBar',
  switches: {
    mode: ['half', 'break', 'strip', 'roll'],
    harmony: ['core', 'ghost'],
  },
}
// @switches mode=half,break,strip,roll harmony=core,ghost
const play = slider(1, 0, 2, 1)
const mode = slider(0, 0, 3, 1)
const harmony = slider(0, 0, 1, 1)
const holdBar = slider(0, 0, 111, 1)
const hQ = harmony.seg(1 / 8) // защёлка на 8 тактов: начатая фраза доигрывает

// @mutes muteDrums,muteLow,muteLead
const muteDrums = slider(0, 0, 1, 1)
const muteLow = slider(0, 0, 1, 1)
const muteLead = slider(0, 0, 1, 1)

const verb = slider(0.18, 0, 1, 0.01) // комната — только на удар/стабы, не на шум
const duck = slider(0.35, 0, 1, 0.01) // 0.62 присаживал бас так, что его не было слышно
const echo = slider(0.38, 0, 0.85, 0.01) // общий фидбек даб-эхо

const onDrums = muteDrums.fmap((v) => 1 - v)
const onLow = muteLow.fmap((v) => 1 - v)
const onLead = muteLead.fmap((v) => 1 - v)

// ══════════════════════════════════════════════════════════════════════
//  ИНСТРУМЕНТЫ — дерево, которое панель читает как есть
// ══════════════════════════════════════════════════════════════════════
const instruments = {
  // 🛑 ДЕФОЛТЫ СЛЫШНЫ. Первая версия стартовала с нулей на всех музыкальных
  // слоях — в наушниках оставались только pink/brown, «как далёкое радио
  // сквозь океан». Здесь громкости выставлены в рабочие значения (как в 18-v5),
  // а шум убран на второй план. Нули остаются доступны ручкой.
  atmos: {
    name: 'Atmos',
    hiss: {
      name: 'Hiss',
      vol: slider(0.018, 0, 0.35, 0.01),
      cut: slider(900, 50, 6000, 20),
    },
    rumble: {
      name: 'Rumble',
      vol: slider(0.022, 0, 0.4, 0.01),
      cut: slider(100, 50, 400, 5),
    },
  },
  drums: {
    name: 'Drums',
    kick: {
      name: 'Kick',
      vol: slider(0.46, 0, 0.5, 0.01),
      cut: slider(300, 50, 900, 5),
      shape: slider(0.45, 0, 0.9, 0.01),
      dist: slider(1.4, 0, 4, 0.1),
      decay: slider(0.6, 0.1, 2, 0.01),
      body: slider(0.5, 0, 1, 0.01),
      drop: slider(7, 0, 14, 0.5),
    },
    snare: {
      name: 'Snare',
      vol: slider(0.34, 0, 0.8, 0.01),
      cut: slider(3200, 50, 8000, 50),
      decay: slider(0.1, 0.03, 0.5, 0.01),
    },
    break: {
      name: 'Break',
      mute: 'muteDrums',
      vol: slider(0.48, 0, 0.9, 0.01),
      hpf: slider(160, 50, 600, 10),
      cut: slider(6500, 50, 10000, 50),
      crush: slider(14, 1, 16, 0.5),
      shape: slider(0.22, 0, 0.8, 0.01),
      decay: slider(0.05, 0.01, 0.3, 0.005),
      acc: slider(1.5, 0, 8, 0.5),
    },
    hat: {
      name: 'Hats',
      vol: slider(0.14, 0, 0.5, 0.01),
      cut: slider(5600, 50, 10000, 50),
    },
    tick: {
      name: 'Ticks',
      mute: 'muteDrums',
      vol: slider(0.09, 0, 0.4, 0.01),
      cut: slider(3200, 50, 6000, 50),
    },
  },
  bass: {
    name: 'Bass',
    sub: {
      name: 'Sub',
      mute: 'muteLow',
      vol: slider(0.8, 0, 1, 0.01),
      cut: slider(70, 40, 90, 1),
      glide: slider(0.06, 0, 0.2, 0.005),
      decay: slider(0.9, 0.2, 2.5, 0.01),
    },
    growl: {
      name: 'Growl',
      mute: 'muteLow',
      vol: slider(0.45, 0, 1, 0.01),
      cut: slider(240, 50, 600, 5),
      res: slider(9, 0, 24, 0.5),
      drive: slider(1.9, 0.2, 2.6, 0.01),
      det: slider(0.16, 0.02, 0.6, 0.01),
      wob: slider(0.5, 0, 1, 0.01),
      decay: slider(0.4, 0.05, 1.5, 0.01),
    },
    shred: {
      name: 'Shredder',
      mute: 'muteLow',
      vol: slider(0.22, 0, 0.7, 0.01),
      cut: slider(1100, 50, 2200, 10),
      fm: slider(6, 0, 16, 0.1),
      crush: slider(9, 1, 16, 0.5),
      decay: slider(0.1, 0.02, 0.5, 0.01),
    },
  },
  chords: {
    name: 'Chords',
    stab: {
      name: 'Dub stab',
      mute: 'muteLead',
      vol: slider(0.24, 0, 0.8, 0.01),
      cut: slider(2600, 50, 6000, 50),
      res: slider(6, 0, 20, 0.5),
      send: slider(0.3, 0, 0.9, 0.01),
      decay: slider(0.16, 0.03, 0.7, 0.01),
    },
    ghost: {
      name: 'Echo stab',
      mute: 'muteLead',
      vol: slider(0.22, 0, 0.5, 0.01),
      cut: slider(1800, 50, 4000, 50),
      decay: slider(0.22, 0.03, 0.8, 0.01),
    },
  },
  lead: {
    name: 'Lead',
    arp: {
      name: 'Degree arp',
      mute: 'muteLead',
      vol: slider(0.3, 0, 0.6, 0.01),
      cut: slider(2600, 50, 5000, 50),
      fm: slider(2.5, 0, 10, 0.1),
      decay: slider(0.14, 0.03, 0.5, 0.01),
    },
    knock: {
      name: 'Knock',
      mute: 'muteLead',
      vol: slider(0.22, 0, 0.5, 0.01),
      cut: slider(1600, 50, 3000, 50),
      fm: slider(3.5, 0, 12, 0.1),
      decay: slider(0.18, 0.03, 0.6, 0.01),
    },
  },
  fx: {
    name: 'FX',
    impact: {
      name: 'Impact',
      vol: slider(0.14, 0, 0.5, 0.01),
    },
    reverb: {
      name: 'Reverb',
      size: slider(4, 1, 12, 0.5),
    },
  },
}
const { atmos, drums, bass, chords, lead, fx } = instruments

// ══════════════════════════════════════════════════════════════════════
//  РЕЦЕПТЫ SWITCH ANGEL — glide + accent
// ══════════════════════════════════════════════════════════════════════
const __freqOf = (v) => {
  if (typeof getFrequencyFromValue === 'function') return getFrequencyFromValue(v)
  const n = v.note ?? v.n ?? 0
  return 440 * Math.pow(2, ((typeof n === 'number' ? n : noteToMidi(n)) - 69) / 12)
}

register('glide', (time, pat) => {
  let curr = []
  let prev = []
  let lastT = null
  const query = (state) => {
    const trig = !!state.controls._cps
    const haps = pat.query(state)
    const out = []
    for (const hap of haps) {
      const t = Number(hap.whole.begin)
      if (trig && (lastT == null || lastT !== t)) {
        prev = curr
        curr = []
        lastT = t
      }
      const glideHaps = time.query(state.setSpan(hap.wholeOrPart()))
      for (const gh of glideHaps) {
        const part = hap.part.intersection(gh.part)
        if (!part) continue
        const glideT = gh.value
        const freqF = __freqOf(hap.value)
        let freqI = null
        for (const v of prev) {
          const phase = glideT > 0 ? Math.min((t - v.t) / glideT, 1) : 1
          const cand = v.freqI + phase * (v.freqF - v.freqI)
          if (freqI == null || Math.abs(cand - freqF) < Math.abs(freqI - freqF)) freqI = cand
        }
        if (freqI == null) freqI = freqF
        if (trig) curr.push({ freqI, freqF, t })
        let val = hap.value
        if (glideT > 0 && Math.abs(freqF - freqI) > 1e-6) {
          val = {
            ...val,
            panchor: 0,
            psustain: 0,
            pattack: 0,
            pdecay: glideT,
            penv: -12 * Math.log2(freqF / freqI),
          }
        }
        out.push(new Hap(hap.whole, part, val, hap.combineContext(gh)))
      }
    }
    return out
  }
  return new Pattern(query)
}, false)

// accent: громче И ярче одной ручкой. depth — slider, поэтому fmap, а не
// арифметика над Pattern (иначе в node сломается valueOf).
register('accent', (depth, pat) => pat
  .mul(velocity(depth.fmap((v) => 1 + v / 8)))
  .mul(lpenv(depth.fmap((v) => 1 + v / 5)))
  .lpa(0.01).lpd(0.13)
, false)

// ══════════════════════════════════════════════════════════════════════
//  TIMELINE — 112 тактов, 11 секций
// ══════════════════════════════════════════════════════════════════════
// Все ключи выставлены в каждой секции: tlCurve несёт последнее значение
// вперёд, поэтому явный 0 важнее памяти.
const TIMELINE = [
  // PRESSURE играет с первой доли: раньше здесь не было кика и гроула, и
  // первые 8 тактов оставались одним шумом — отсюда «далёкое радио».
  { at: 0,   len: 8,  name: 'PRESSURE',  values: { hiss: 1, rumble: 1, kick: 1, snare: 0, brk: 1, hat: 0, tick: 0, sub: 1, growl: 1, shred: 0, stab: 1, ghost: 0, arp: 0, knock: 1, imp: 1, gl: 0.1, pm: 1, po: 0, mode: 2, harmony: 1 } },
  { at: 8,   len: 8,  name: 'DROP 1',    values: { hiss: 1, rumble: 1, kick: 1, snare: 1, brk: 1, hat: 1, tick: 1, sub: 1, growl: 1, shred: 0, stab: 1, ghost: 1, arp: 1, knock: 0, imp: 1, gl: 0.3, pm: 1, po: 0, mode: 0, harmony: 0 } },
  { at: 16,  len: 8,  name: 'BREAK',     values: { hiss: 1, rumble: 1, kick: 0, snare: 1, brk: 1, hat: 0, tick: 1, sub: 0, growl: 0, shred: 1, stab: 1, ghost: 1, arp: 0, knock: 1, imp: 0, gl: 1, pm: 3, po: 1, mode: 1, harmony: 1 } },
  { at: 24,  len: 16, name: 'RAGE',      values: { hiss: 1, rumble: 1, kick: 1, snare: 1, brk: 1, hat: 1, tick: 1, sub: 1, growl: 1, shred: 1, stab: 1, ghost: 0, arp: 1, knock: 0, imp: 1, gl: 0.6, pm: 3, po: 1, mode: 1, harmony: 0 } },
  { at: 40,  len: 16, name: 'DUB',       values: { hiss: 1, rumble: 1, kick: 1, snare: 0, brk: 0, hat: 1, tick: 0, sub: 1, growl: 1, shred: 0, stab: 1, ghost: 1, arp: 0, knock: 1, imp: 0, gl: 0.1, pm: 1, po: 2, mode: 2, harmony: 1 } },
  { at: 56,  len: 16, name: 'MUTATE',    values: { hiss: 1, rumble: 1, kick: 1, snare: 1, brk: 1, hat: 1, tick: 1, sub: 1, growl: 1, shred: 1, stab: 1, ghost: 1, arp: 1, knock: 0, imp: 1, gl: 1, pm: 5, po: 3, mode: 3, harmony: 0 } },
  { at: 72,  len: 8,  name: 'VOID',      values: { hiss: 1, rumble: 1, kick: 0, snare: 0, brk: 0, hat: 0, tick: 1, sub: 1, growl: 0, shred: 0, stab: 1, ghost: 1, arp: 0, knock: 1, imp: 0, gl: 0.2, pm: 5, po: 4, mode: 2, harmony: 1 } },
  { at: 80,  len: 16, name: 'ONSLAUGHT', values: { hiss: 1, rumble: 1, kick: 1, snare: 1, brk: 1, hat: 1, tick: 1, sub: 1, growl: 1, shred: 1, stab: 1, ghost: 0, arp: 1, knock: 0, imp: 1, gl: 0.8, pm: 7, po: 0, mode: 3, harmony: 0 } },
  { at: 96,  len: 16, name: 'DECAY',     values: { hiss: 1, rumble: 1, kick: 1, snare: 1, brk: 1, hat: 0, tick: 1, sub: 1, growl: 1, shred: 0, stab: 1, ghost: 1, arp: 1, knock: 1, imp: 0, gl: 0.4, pm: 1, po: 5, mode: 0, harmony: 1 } },
]
const TL_TOTAL = Math.max(...TIMELINE.map((s) => s.at + s.len))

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

const state = play.fmap((v) => Math.round(v))
const songGate = state.fmap((v) => (v === 1 ? 1 : 0))
const loopGate = state.fmap((v) => (v === 0 ? 1 : 0))
const holdGate = state.fmap((v) => (v === 2 ? 1 : 0))
const sectionAt = (bar) => {
  for (let i = 0; i < TIMELINE.length; i++) {
    if (bar < TIMELINE[i].at + TIMELINE[i].len) return i
  }
  return TIMELINE.length - 1
}
const holdIndex = holdBar.fmap((bar) => sectionAt(Math.max(0, Math.round(bar))))
const sectionValue = (key) => holdIndex.pick(TIMELINE.map((sec) => pure(sec.values[key] ?? 0)))

// LOOP-режим: все ручки живут, pm/po тут не «0», иначе аккорды
// залипнут на первом и трек станет однообразным.
const LOOP = { hiss: 1, rumble: 1, kick: 1, snare: 1, brk: 1, hat: 1, tick: 1,
  sub: 1, growl: 1, shred: 0.5, stab: 1, ghost: 0.5, arp: 1, knock: 0.5,
  imp: 0, gl: 0.5, pm: 1, po: 0, mode: 0, harmony: 0 }

const tlOr = (key, loopLevel = pure(1)) => tlCurve(key).mul(songGate)
  .add(loopLevel.mul(loopGate)).add(sectionValue(key).mul(holdGate))
const autoSwitch = (key, knob) => tlCurve(key).mul(songGate)
  .add(knob.mul(loopGate)).add(sectionValue(key).mul(holdGate))
const lv = (k) => tlOr(k, pure(LOOP[k] ?? 0))
const on = (k) => lv(k).fmap((v) => v > 0.001)

const modeAuto = autoSwitch('mode', mode)
const harmonyAuto = autoSwitch('harmony', harmony)
const m0 = modeAuto.fmap((v) => (v === 0 ? 1 : 0))
const m1 = modeAuto.fmap((v) => (v === 1 ? 1 : 0))
const m2 = modeAuto.fmap((v) => (v === 2 ? 1 : 0))
const m3 = modeAuto.fmap((v) => (v === 3 ? 1 : 0))
const hA = harmonyAuto.fmap((v) => (v === 0 ? 1 : 0))
const hB = harmonyAuto.fmap((v) => (v === 1 ? 1 : 0))

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// ══════════════════════════════════════════════════════════════════════
//  МАТЕМАТИКА — тот же аппарат, что у MODULO
// ══════════════════════════════════════════════════════════════════════
const mod = (a, n) => ((a % n) + n) % n
const MODE = { mel: [0, 2, 3, 5, 7, 9, 11], loc: [0, 1, 3, 5, 6, 8, 10],
  dor: [0, 2, 3, 5, 7, 9, 10], phr: [0, 1, 3, 5, 7, 8, 10],
  dim: [0, 2, 3, 5, 6, 8, 9, 11] }
// rootless upper structures, semitones above the root
const QUAL = { mM9: [3, 7, 11, 14], hd: [3, 6, 10, 17], m11: [3, 7, 10, 17],
  sb9: [5, 7, 10, 13], dm: [3, 6, 9, 14], m69: [3, 7, 9, 14], M7b9: [4, 7, 11, 13] }
// восемь аккордов, хроматический спуск D → G; @dark: тритоны — элемент стиля
const HARM = [[2, 'mel', 'mM9'], [1, 'loc', 'hd'], [0, 'dor', 'm11'], [11, 'phr', 'sb9'],
  [10, 'dim', 'dm'], [9, 'dor', 'm69'], [8, 'loc', 'hd'], [7, 'phr', 'M7b9']]

const tone = (h, d, oct) => {
  const [r, m] = HARM[h], M = MODE[m], n = M.length
  return 12 * oct + r + 12 * Math.floor(d / n) + M[mod(d, n)]
}
const voice = (h, k, lo) => {
  const [r, , q] = HARM[h], b = lo + 5 * k
  return b + mod(r + QUAL[q][k] - b, 12)
}
const bassN = (h) => 28 + mod(HARM[h][0] - 28, 12)

// один аккорд на такт, порядок (i*pm+po) mod 8 — как в MODULO
const hIdx = run(8).slow(8).mul(lv('pm')).add(lv('po')).mod(8)
const L = (d, oct = 4) => note(d.add(hIdx.mul(100).add(50))
  .fmap((v) => tone(Math.floor(v / 100), mod(v, 100) - 50, oct)))
const chord = (lo, n = 3) => note(stack(...[...Array(n).keys()]
  .map((k) => hIdx.fmap((h) => voice(h, k, lo)))))

const tm = run(16).fmap((i) => i.toString(2).replace(/0/g, '').length % 2)
const lcg = (a, m, t) => run(16).mul(a).mod(m).fmap((v) => (v < t ? 1 : 0))

// глитч: статтер, микро-сдвиг на 1/64, реверс раз в 8 тактов.
// odds идут от секции, а не от random: это IDM, а не Generated music.
const glitch = (p) => p
  .sometimesBy(lv('gl').mul(0.35), (x) => x.ply("<2 3 5>"))
  .sometimesBy(lv('gl').mul(0.15), (x) => x.late(1 / 64))
  .every(8, (x) => x.rev())

// ══════════════════════════════════════════════════════════════════════
//  ДОРОЖКИ
// ══════════════════════════════════════════════════════════════════════

// ШУМ — ровный верх и почти неслышный низ, только текстура
$: s("pink")
  .gain(atmos.hiss.vol.mul(on('hiss')))
  .lpf(atmos.hiss.cut).hpf(600).ftype("24db")
  // Без room(): реверб на шуме рассеивает атаку брейка и делает «дальнее радио».
  .filter(audible)

$: s("brown")
  .gain(atmos.rumble.vol.mul(on('rumble')))
  .lpf(atmos.rumble.cut).lpq(1.5).ftype("24db")
  .filter(audible)

// БОЧКА — глухая (240 Гц), с выцарапанным верхом и отдельным телом.
// Грязь — в два этапа: сначала shape, потом clip, потом низ обратно в фильтр.
$: stack(
    s("bd ~ ~ ~ ~ ~ bd ~ ~ ~ ~ ~ ~ ~ ~ ~").gain(drums.kick.vol.mul(m0)),
    s("bd ~ ~ ~ ~ ~ ~ ~ ~ bd ~ ~ ~ ~ ~ ~").gain(drums.kick.vol.mul(m1).mul(0.95)),
    s("bd ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~").gain(drums.kick.vol.mul(m2).mul(1.1)),
    s("bd ~ bd ~ ~ bd ~ bd ~ ~ bd ~ bd ~").gain(drums.kick.vol.mul(m3).mul(0.9)),
  )
  .lpf(drums.kick.cut).lpq(1)
  .shape(drums.kick.shape)
  .distort(drums.kick.dist).distortvol(0.65)
  .decay(drums.kick.decay).sustain(0).release(0.06)
  .duckorbit(2).duckdepth(duck).duckattack(0.02)
  .mask(on('kick'))
  .filter(audible)

// ТЕЛО БОЧКИ — синус на корне такта с падением питча. Длину сэмплу
// не приклеить: её даёт только отдельный слой. Тело на 7 центов выше саба:
// два одинаковых синуса в одной точке фазовали бы друг друга.
$: stack(
    note(hIdx.fmap((h) => bassN(h) + 0.07)).s("sine").struct("x ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~")
      .gain(drums.kick.body.mul(drums.kick.vol).mul(m0)),
    note(hIdx.fmap((h) => bassN(h) + 0.07)).s("sine").struct("x ~ ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~")
      .gain(drums.kick.body.mul(drums.kick.vol).mul(m1).mul(0.95)),
    note(hIdx.fmap((h) => bassN(h) + 0.07)).s("sine").struct("x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~")
      .gain(drums.kick.body.mul(drums.kick.vol).mul(m2).mul(1.1)),
    note(hIdx.fmap((h) => bassN(h) + 0.07)).s("sine").struct("x ~ x x ~ x ~ x x ~ x ~ x ~ x ~")
      .gain(drums.kick.body.mul(drums.kick.vol).mul(m3).mul(0.9)),
  )
  .penv(drums.kick.drop).panchor(0).pattack(0.002).pdecay(0.08).psustain(0).pcurve(1)
  .attack(0.002).decay(0.65).sustain(0).release(0.1)
  .lpf(drums.kick.cut.mul(0.4)).lpq(1)
  .orbit(2)
  .mask(on('kick'))
  .filter(audible)

// БРЕЙК — один столбец, гейт вместо хвоста, низ вырезан, грязь на шине.
// Четыре паттерна по 16 слайсов: half / break / strip / roll. В half
// и strip есть пустоты — это note-off, без них брейк превращается в кашу.
const BRK = modeAuto.pick([
  m('0 ~ 2 3 0 ~ 4 5 0 ~ 2 3 6 ~ 7 ~'),
  m('0 2 3 0 4 5 6 7 0 2 3 0 4 5 6 7'),
  m('0 ~ ~ 3 ~ ~ 5 ~ 0 ~ ~ 3 ~ ~ 7 ~'),
  m('0 1 2 3 4 5 6 7 0 2 4 6 1 3 5 7'),
])
$: glitch(s("amencutup").slice(8, BRK))
  .accent(drums.break.acc)
  .hpf(drums.break.hpf).lpf(drums.break.cut).lpq(1.2)
  .crush(drums.break.crush).shape(drums.break.shape)
  .decay(drums.break.decay).sustain(0)
  .pan(rand.mul(1.5).sub(0.75))
  .gain(drums.break.vol.mul(onDrums))
  .mask(on('brk'))
  .filter(audible)

// СНЕЙР — три разных удара и один ghost: сила прописана в паттерне,
// а не «сделать громче весь брейк». На 3-й доле в half/strip, на 2-й в break.
$: stack(
    s("~ ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~").gain(drums.snare.vol.mul(m0)),
    s("~ ~ ~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ sd ~ ~").gain(drums.snare.vol.mul(m1).mul(0.8)),
    s("~ ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~").gain(drums.snare.vol.mul(m2).mul(1.15)),
    s("~ ~ ~ ~ sd ~ ~ ~ ~ ~ ~ ~ sd ~ ~ ~").gain(drums.snare.vol.mul(m3).mul(0.9)),
  )
  .hpf(180).lpf(drums.snare.cut)
  .decay(drums.snare.decay).sustain(0).release(0.05)
  .pan(sine.range(0.35, 0.65).slow(7))
  .room(verb.mul(0.3)).roomsize(fx.reverb.size)
  .mask(on('snare'))
  .filter(audible)

// ХЭТЫ — восьмые, без 16-ного потока: один ритмический рисунок на такт,
// остальное отдано брейку. Срез 4800 — не «воздух», а грязь сверху.
$: s("hh*8")
  .gain(drums.hat.vol.mul("[1 .4 .8 .5]*2"))
  .lpf(drums.hat.cut).hpf(350)
  .decay(0.04).sustain(0)
  .degradeBy(0.18)
  .pan(rand.mul(0.9).sub(0.45))
  .mask(on('hat'))
  .filter(audible)

// ТИКИ — позиции из LCG, потом glitch. Диапазон 50…3500: это щелчки,
// а не стеклянные искры MODULO.
$: glitch(s("procshort").n(irand(5).fmap((i) => [1, 2, 4, 5, 6][i]))
  .struct(lcg(7, 16, 5)))
  .hpf(600).lpf(drums.tick.cut)
  .decay(0.035).sustain(0)
  .pan(rand)
  .gain(drums.tick.vol.mul(onDrums))
  .mask(on('tick'))
  .filter(audible)

// САБ — корень такта, 41…78 Гц. glide из prebake: слайд только на двух
// позициях, остальные ноты стоят прямо. orbit 2 — бочка его приседает.
$: note(hIdx.fmap(bassN))
  .s("sine")
  .struct("x ~ ~ ~ ~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~")
  .glide(bass.sub.glide.mul("0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0"))
  .gain(bass.sub.vol.mul(0.7).mul(onLow))
  .lpf(bass.sub.cut).lpq(1.2)
  .attack(0.004).decay(bass.sub.decay).sustain(0.6).release(0.2)
  .orbit(2)
  ._pianoroll()
  .mask(on('sub'))
  .filter(audible)

// GROWL — две расстроенные пилы на октаву выше саба, ladder drive и
// LFO на срезе в 1/8. Это не «дисторшн ради дисторшна»: дрожь двух пил
// и порог фильтра дают тот самый злой wobble, а не просто громко.
$: note(hIdx.fmap((h) => bassN(h) + 12))
  .s("sawtooth").unison(2).detune(bass.growl.det)
  .struct("x(5,16,2)")
  .glide(bass.sub.glide.mul("0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0"))
  .gain(bass.growl.vol.mul(onLow))
  .lpf(bass.growl.cut).lpq(bass.growl.res).ftype("ladder").drive(bass.growl.drive)
  .lpenv(3).lpa(0.003).lpd(bass.growl.decay).lpsustain(0.2)
  .lpdepth(bass.growl.wob).lpsync(0.125).lpdc(0)
  .decay(0.28).sustain(0.55).release(0.1)
  .orbit(2)
  .mask(on('growl'))
  .filter(audible)

// SHREDDER — металлический оскал: негармонический FM, бит-круш и
// короткая обратная связь 27 мс. Редкие удары, чтобы не стать «ещё бас».
// Сдвиг на 1/16: LCG даёт позицию 0, а она уже занята стабом — без сдвига
// два разных инструмента с одним сэмплом били бы в одну ноту одновременно.
$: note(hIdx.fmap((h) => bassN(h) + 19)).struct(lcg(11, 16, 3)).late(1 / 16)
  .s("sawtooth").fm(bass.shred.fm).fmh(2.41).fmdecay(0.03).fmsustain(0)
  .gain(bass.shred.vol.mul(onLow))
  .lpf(bass.shred.cut).hpf(90)
  .crush(bass.shred.crush)
  .decay(bass.shred.decay).sustain(0).release(0.05)
  .delay(0.22).delaytime(0.015625).delayfeedback(0.6)
  .orbit(2)
  .mask(on('shred'))
  .filter(audible)

// ДАБ-СТАБ — три rootless-голоса, короткий удар на оффбитах, резонантный
// срез и даб-эхо на 3/16 и 6/16. Пэда больше нет: гармонию держит
// этот удар и саб. Ставки громкости постоянны, энергия — частота ударов.
$: chord(44, 3).struct("x ~ ~ x ~ x ~ ~ x ~ ~ x ~ x ~ ~")
  .s("sawtooth").unison(2).detune(0.09)
  .gain(chords.stab.vol.mul(onLead))
  .lpf(chords.stab.cut).lpq(chords.stab.res).ftype("24db")
  .lpenv(2.4).lpa(0.003).lpd(0.14).lpsustain(0.08)
  .attack(0.003).decay(chords.stab.decay).sustain(0).release(0.06)
  .hpf(160)
  .delay(chords.stab.send).delaytime("<0.1875 0.375>").delayfeedback(echo.mul(0.9))
  .room(verb.mul(0.25)).roomsize(fx.reverb.size)
  .pan(sine.slow(8).range(0.35, 0.65))
  ._pianoroll()
  .mask(on('stab'))
  .filter(audible)

// ЭХО-СТАБ — тихая реплика через такт, длинный хвост. Не второй стаб,
// а ответ в пустоте: именно он делает даб дабом.
$: chord(48, 2).struct("~ ~ ~ ~ x ~ ~ ~ ~ ~ ~ ~ ~ ~ x ~")
  .s("square")
  .gain(chords.ghost.vol.mul(onLead))
  .lpf(chords.ghost.cut).lpq(4).ftype("24db")
  .attack(0.002).decay(chords.ghost.decay).sustain(0).release(0.12)
  .delay(0.38).delaytime(0.375).delayfeedback(echo.mul(0.75))
  .room(verb.mul(0.3)).roomsize(fx.reverb.size)
  .pan(sine.slow(11).range(0.25, 0.75))
  .mask(on('ghost'))
  .filter(audible)

// АРП — ступени по арифметике, но в среднем регистре: раньше был на
// октаву выше и превращал трек в колокольчики. Теперь 260…500 Гц.
$: glitch(L(run(8).mul("<3 5 2 7>").mod(7).add("<0 2 -1 4>"), 4)
  .struct("x(<7 9 11>,16,<0 3 5>)"))
  .s("triangle").fm(lead.arp.fm).fmh(2).fmdecay(0.05).fmsustain(0)
  .gain(lead.arp.vol.mul(onLead).mul(hA))
  .lpf(lead.arp.cut).hpf(180)
  .decay(lead.arp.decay).sustain(0)
  .delay(0.3).delaytime(0.1875).delayfeedback(0.32)
  .pan(sine.slow(5).range(0.25, 0.75))
  .mask(on('arp'))
  .filter(audible)

// KNOCK — режим harmony=1: низкий FM-удар вместо мелодии. Никаких
// высоких колокольчиков: удар уходит в фильтр и короткое эхо.
// Без glitch(): rand в позиции 0 равен 0, и sometimesBy добавил бы лишний
// пly-удар строго на первой доле каждого такта.
$: L(run(8).mul(5).mod(7).add(2), 3).struct(lcg(3, 16, 5))
  .s("sine").fm(lead.knock.fm).fmh(3.5).fmdecay(0.04).fmsustain(0)
  .gain(lead.knock.vol.mul(onLead).mul(hB))
  .lpf(lead.knock.cut).hpf(90)
  .decay(lead.knock.decay).sustain(0).release(0.08)
  .delay(0.28).delaytime(0.375).delayfeedback(0.4)
  .mask(on('knock'))
  .filter(audible)

// УДАР — шумовой акцент в начале секций, раз в 8 тактов. Не райзер:
// короткий вдох, который объясняет смену брейка.
$: s("white")
  .gain(fx.impact.vol.mul("<1 0 0 0 0 0 0 0>"))
  .lpf(4000).hpf(900)
  .attack(0.002).decay(0.7).sustain(0).release(0.3)
  .room(verb.mul(0.25)).roomsize(fx.reverb.size)
  .mask(on('imp'))
  .filter(audible)
