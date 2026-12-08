// ══════════════════════════════════════════════════════════════════
//  ACID HAZE · generative ambient · Strudel · 60 BPM · A
//
//  Сестра «Endless Field» (05). Тот же принцип — одна форма без
//  секций, SHAPE-матрица плотности и несовпадающие perlin-LFO, — но
//  другой характер: меньше стекла и воздуха, больше пилы, резонанса
//  и арпеджио. Генеративный эмбиент, в который подмешали эйсид, не
//  превращая его в «пиу-пиу»: пила здесь играет в среднем регистре,
//  фильтр открыт, резонанс умеренный, никаких серпантинных лидов.
//
//  ── ПОЧЕМУ A, А НЕ D ────────────────────────────────────────────
//  05 стоит в D (d f g a c). Этот — в A (a c d e g). Общие ноты —
//  a c d g; корень сдвигается на квинту вверх (d → a), а f меняется
//  на e. Это модуляция по общим тонам, а не транспозиция: если этот
//  трек идёт после 05, слышно мягкий подъём к доминанте, без скачка
//  и без диссонанса. Обе укладки — минорная пентатоника, поэтому
//  стык звучит как смена света, а не как смена тональности.
//
//  ── ЧТО ЗДЕСЬ ВМЕСТО КОЛОКОЛОВ 05 ──────────────────────────────
// 05 держался на FM-колоколе и аддитивном органе. Здесь событийный
//  слой — кислотное арпеджио на пиле, а «плавающее» — два пэда:
//   • pad   — пила (unison 2), кварто-квинтовые созвучия a→c→d→e,
//             медленно плывёт по фильтру и панораме;
//   • halo  — высокий аддитивный шиммер, одна нота на два такта,
//             добавляет воздух над арпеджио.
//  Низ — пульс-бас, который живёт весь трек: 2 в такт на тихих местах,
//  ломаный 3 в подъёме, 4 в долю в активных, а на самом громком участке
//  уходит вниз в даб-бас (саб + пила, срез ≈120 Гц, широкое эхо). Плюс
//  очень редкий даб-стаб Am7 — намёк на даб, не жанр.
//  Кислота идёт тремя слоями: сухая пила (acid), её тёмный дилей-двойник
//  (acidTail) и полый аддитивный голос (acid2) со своим сдвигом сетки.
//  Ноты короткие, а длину им дают дилей и три разных реверб-посыла —
//  капли тонут в облаке повторов, а не тянутся, как пэд.
//
//  ── ЭЙСИД БЕЗ «МЯУ» ─────────────────────────────────────────────
//  Классический 303-квак — это фильтр-огибающая на каждой ноте:
//  lpenv + очень короткая атака + спад. Она стоит, но неглубоко
//  (≈1.0 октавы) и на низком срезе (дефолт ≈200 Гц, открывается ручкой),
//  а резонанс держится около 3, не 14. То есть нота «говорит», а не
//  свистит. Регистр арпеджио — a3…e4, октавный подъём редок и невысок.
//  Пила проходит через biquad-фильтр из пула, без ladder/drive/shape:
//  весь трек — ноль worklet-эффектов (см. cost model 05).
//
//  ── ГЕНЕРАТИВНОСТЬ ──────────────────────────────────────────────
//  Партитура повторяется каждые 128 тактов (16 состояний × 8 тактов).
//  Всё остальное — нет: perlin-периоды 5/7/11/13/17/19/23 не делят 128
//  и друг друга, плотность слоя = состояние × perlin, высота halo
//  выбирается per-event, а iter(4) проворачивает сетку арпеджио.
//  Рисунок не совпадает сам с собой почти никогда.
//
//  ── ОТСТУПЛЕНИЯ (осознанно) ─────────────────────────────────────
//  • Уровень слоя тянется за формой (0.35…1.0 от vol). Секций нет,
//    поэтому громкость — это и есть перетекание; плотность работает
//    отдельно (degradeBy), так что «тише» ≠ «реже».
//  • Пульс-бас сделан с срезом выше 80 — это не низ трека, а кислотный
//    толчок; самый низ держат саб (sine, cut 80) и даб-бас (cut 120).
//    Иначе от пульса остаётся только тук без характера пилы.
//  • У главного acid дефолтный срез намеренно низкий (200 Гц): линия
//    стартует тёмной и открывается ручкой. Нижняя граница — обычные 50.
//  • Нет LOOP/SONG/HOLD: форма одна, играть её по тактам нечего.
//
//  ── НАГРУЗКА ────────────────────────────────────────────────────
//  Пила — один-два осциллятора на голос, фильтры biquad, partials
//  как PeriodicWave, fm нет. Кислота намеренно топит ноты в дилее и
//  ревербе (три времени эха). Тяжелее всего длинный реверб (roomsize 8)
//  и 12 каналов. Если рвётся — roomsize 5, verb 0.5.
// ══════════════════════════════════════════════════════════════════

const BPM = 60
setcpm(BPM / 4) // один цикл = один такт 4/4 = 4.0 с

// ══════════════════════════════════════════════════════════════════
//  ШИРИНА СЛАЙДЕРОВ + СИНХРОНИЗАЦИЯ
// ══════════════════════════════════════════════════════════════════
const SLIDER_PX = 180
if (typeof document !== 'undefined' && !document.getElementById('slider-w')) {
  const st = document.createElement('style')
  st.id = 'slider-w'
  st.textContent = '.cm-slider input { width: ' + SLIDER_PX + 'px !important; }'
  document.head.appendChild(st)
}

// Заплатка на рассинхрон виджета слайдера в strudel.cc (docs/slider-bug.md).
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

// ══════════════════════════════════════════════════════════════════
//  ПЕРЕКЛЮЧАТЕЛИ
// ══════════════════════════════════════════════════════════════════
const UI = {
  switches: {
    figure: ['broken', 'rising', 'wide'],
    colour: ['aeolian', 'dorian', 'quartal'],
  },
}
// @switches figure=broken,rising,wide colour=aeolian,dorian,quartal
const figure = slider(0, 0, 2, 1) // 0 broken / 1 rising / 2 wide
const colour = slider(0, 0, 2, 1) // 0 aeolian / 1 dorian / 2 quartal

// Глобальные ручки: пространство, время эха и глубина дрейфа.
const verb = slider(0.65, 0, 1, 0.01) // посыл в реверб
const space = slider(0.4, 0, 1, 0.01) // посыл в дилей
const dtime = slider(0.75, 0.1, 2, 0.01) // общее время делея (в тактах)
const drift = slider(1, 0, 1, 0.01) // глубина всех медленных LFO
const grit = slider(0.5, 0, 1, 0.01) // дыхание и лента

// ══════════════════════════════════════════════════════════════════
//  МИКШЕР + ТЕМБР
// ══════════════════════════════════════════════════════════════════
const instruments = {
  low: {
    name: 'Low',
    sub: {
      name: 'Sub',
      vol: slider(0.09, 0, 0.5, 0.01),
      cut: slider(80, 40, 200, 1),
    },
    drone: {
      name: 'Drone',
      vol: slider(0.16, 0, 0.6, 0.01),
      cut: slider(520, 50, 2600, 10),
      rel: slider(9, 1, 20, 0.5),
    },
  },
  body: {
    name: 'Body',
    pad: {
      name: 'Pad',
      vol: slider(0.2, 0, 0.5, 0.01),
      cut: slider(1740, 50, 4200, 10),
      atk: slider(5.3, 0.2, 8, 0.1),
      det: slider(0.24, 0, 0.4, 0.01),
    },
    halo: {
      name: 'Halo',
      vol: slider(0.16, 0, 0.4, 0.01),
      cut: slider(4200, 50, 9000, 20),
      dec: slider(3.5, 0.3, 10, 0.1),
    },
  },
  voices: {
    name: 'Voices',
    acid: {
      name: 'Acid',
      vol: slider(0.12, 0, 0.5, 0.01),
      cut: slider(710, 50, 6000, 20),
      q: slider(3, 0, 12, 0.5),
      env: slider(1.0, 0, 4, 0.1),
      dec: slider(0.16, 0.03, 0.6, 0.01),
    },
    acidTail: {
      name: 'Acid Tail',
      vol: slider(0.12, 0, 0.4, 0.01),
      cut: slider(950, 50, 6000, 20),
      dec: slider(2.65, 0.2, 4, 0.05),
    },
    acid2: {
      name: 'Acid II',
      vol: slider(0.15, 0, 0.4, 0.01),
      cut: slider(1030, 50, 7000, 20),
      dec: slider(0.22, 0.03, 0.8, 0.01),
    },
    pulse: {
      name: 'Pulse Bass',
      vol: slider(0.15, 0, 0.5, 0.01),
      cut: slider(180, 50, 1400, 5),
      dec: slider(0.22, 0.05, 0.8, 0.01),
      wah: slider(0.31, 0, 1, 0.01),
    },
    dubBass: {
      name: 'Dub Bass',
      vol: slider(0.1, 0, 0.55, 0.01),
      cut: slider(120, 50, 800, 5),
      wob: slider(0.35, 0, 1, 0.01),
    },
    stab: {
      name: 'Dub Stab',
      vol: slider(0.12, 0, 0.4, 0.01),
      cut: slider(1030, 50, 9000, 20),
      dec: slider(0.45, 0.05, 2, 0.01),
      fb: slider(0.85, 0, 0.9, 0.01),
    },
  },
  air: {
    name: 'Air',
    breath: {
      name: 'Breath',
      vol: slider(0.1, 0, 0.4, 0.01),
      cut: slider(1200, 50, 4000, 10),
    },
    hiss: {
      name: 'Hiss',
      vol: slider(0.02, 0, 0.2, 0.01),
      cut: slider(2400, 50, 8000, 50),
    },
  },
  fx: {
    name: 'FX',
    reverb: {
      name: 'Reverb',
      size: slider(6, 2, 12, 0.5),
    },
    echo: {
      name: 'Echo',
      fb: slider(0.6, 0, 0.85, 0.01),
    },
  },
}
const { low, body, voices, air, fx } = instruments

// ══════════════════════════════════════════════════════════════════
//  ФОРМА: 16 состояний × 8 тактов = 128 тактов ≈ 8:32
// ══════════════════════════════════════════════════════════════════
// Значение — ПЛОТНОСТЬ слоя (0 = выключен, 1 = играет всё написанное).
// Столбцы — не секции, а моменты: трек густеет, стоит и редеет.
const STATE_BARS = 8
const SHAPE = {
  sub:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  drone: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  hiss:  [0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45],
  breath: [0.85, 0.65, 0.5, 0.42, 0.4, 0.5, 0.6, 0.5, 0.5, 0.62, 0.72, 0.85, 0.92, 0.8, 0.6, 0.42],
  pad:   [0, 0, 0.2, 0.4, 0.6, 0.85, 1, 1, 1, 0.9, 0.75, 0.6, 0.45, 0.3, 0.15, 0],
  halo:  [0, 0, 0.15, 0.25, 0.4, 0.55, 0.7, 0.8, 0.7, 0.6, 0.5, 0.35, 0.2, 0.1, 0, 0],
  acid:  [0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1, 1, 0.9, 0.8, 0.65, 0.5, 0.35, 0.2, 0.1, 0],
  pulse: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
}
// Общая яркость полотна: множитель срезов по состояниям.
const OPEN = [0.55, 0.62, 0.7, 0.8, 0.9, 1.0, 1.12, 1.25, 1.3, 1.2, 1.05, 0.95, 0.8, 0.7, 0.6, 0.52]

const stateCurve = (row) => arrange(...row.map((v) => [STATE_BARS, pure(v)]))
const S = {}
for (const k of Object.keys(SHAPE)) S[k] = stateCurve(SHAPE[k])
const openCurve = stateCurve(OPEN)

// Плотность → вероятность выпадения ноты. 1 не превращается в ровно 0:
// degradeBy(0) съедает первый удар такта, а на 0.03 это незаметно.
const drop = (k) => S[k].fmap((d) => 1 - d * 0.97)
const live = (k) => S[k].fmap((v) => v > 0.02)
const level = (k) => S[k].fmap((v) => 0.35 + 0.65 * v)

// Медленный дрейф вокруг единицы: 0.4…1.6 при drift = 1, ровно 1 при 0.
const sway = (period) => perlin.slow(period).sub(0.5).mul(drift).mul(1.2).add(1)

// ВАУ на пульс-басе: LFO ~1.25 Гц (не кратен пульсу, иначе события
// всегда попадают в одну фазу), глубина — по форме: тихо = 0, активно =
// фильтр раскрывается и закрывается. Ручка wah — на самом басе.
const WAH = [0, 0, 0, 0.1, 0.25, 0.55, 0.9, 1, 1, 0.8, 0.6, 0.45, 0.3, 0.15, 0.05, 0]
const wahAmt = stateCurve(WAH)
const wah = sine.fast(5).range(0.55, 2.3).sub(1).mul(wahAmt).mul(voices.pulse.wah).add(1)

// ══════════════════════════════════════════════════════════════════
//  МАТЕРИАЛ
// ══════════════════════════════════════════════════════════════════
const DRONE_SPEC = [1, 0.3, 0.16, 0.08, 0.05, 0.03]
const HALO_SPEC = [1, 0.4, 0.2, 0.1, 0.05, 0.03, 0.02]

// Плавающий пэд: кварто-квинтовые созвучия только из a c d e g — терций
// нет, поэтому пэд не спорит ни с арпеджио, ни с дроном.
const PAD = m('<[a2,e3,a3] [c3,g3,c4] [d3,a3,d4] [e3,a3,e4]>')

// Три кислотные фигуры, все из a c d e g, с паузами — эйсид живёт
// фразировкой, а не плотностью. iter(4) проворачивает их по тактам.
const ACID_FIGURES = [
  m('a3 ~ c4 a3 ~ e4 d4 ~ a3 c4 ~ g3 ~ e4 ~ d4'), // broken
  m('a3 c4 e4 c4 a3 ~ g3 a3 ~ d4 c4 a3 ~ e4 d4 ~'), // rising
  m('a3 ~ ~ c4 a3 ~ e4 ~ d4 ~ c4 ~ a3 g3 ~ e4'), // wide
]
const ACID = figure.pick(ACID_FIGURES)

// Пентатоника для шиммера: ни малой секунды, ни тритона внутри набора,
// поэтому редкие длинные ноты не дают грязи на релизах.
const HALO_POOL = colour.pick([
  choose('a4', 'c5', 'd5', 'e5', 'g5'), // aeolian
  choose('a4', 'b4', 'd5', 'e5', 'g5'), // dorian
  choose('a4', 'd5', 'e5', 'g5'), // quartal
])

// Второй эйсид-голос: только нечётные гармоники — полый, «кларнетный»
// тембр. Он не дублирует пилу, а дополняет её другим цветом.
const ACID2_SPEC = [1, 0, 0.55, 0, 0.32, 0, 0.18, 0, 0.1, 0, 0.06]

// Даб-стаб — очень редкий аккорд Am7 в широком эхе. Один удар на 24
// такта: даёт ощущение даба, не превращая трек в даб.
const STAB = m('[a3,c4,e4,g4]')

// Ритм пульс-баса по форме (сумма длительностей = 128 тактов).
// Тихие места — 2 в такт, активные — 4 в долю, между ними — ломаный.
const PULSE_RHYTHM = arrange(
  [24, m('a1 ~ ~ ~ a1 ~ ~ ~')],   // тихо: 2 в такт
  [16, m('a1 ~ a1 ~ ~ a1 ~ ~')],  // подъём: ломаный 3
  [16, m('a1 a1 c2 a1')],         // активно: 4 в долю
  [16, m('a1 ~ ~ ~ a1 ~ ~ ~')],   // дуб-окно: пульс редеет
  [16, m('a1 ~ a1 ~ ~ c2 ~ ~')],  // после пика: ломаный
  [16, m('a1 a1 e2 a1')],         // снова 4 в долю
  [24, m('a1 ~ ~ ~ a1 ~ ~ ~')],   // тихо: 2 в такт
)

// Окно даб-баса — самый активный участок (столбцы 8–9 формы).
const DUB_GATE = [0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0]
const dubGate = stateCurve(DUB_GATE).fmap((v) => v > 0.5)

// Стаб не вступает на самом старте: первый удар — только со второго
// состояния (≈такты 9–16), в начале трека его быть не должно.
const STAB_GATE = [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
const stabGate = stateCurve(STAB_GATE).fmap((v) => v > 0.5)

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// ══════════════════════════════════════════════════════════════════
//  ДОРОЖКИ
// ══════════════════════════════════════════════════════════════════

// SUB — a1, одна нота на 12 тактов. Не мелодия, вес.
$: note('a1').s('sine')
  .gain(low.sub.vol.mul(level('sub')))
  .lpf(low.sub.cut)
  .attack(6).decay(0.1).sustain(1).release(10).clip(1)
  .orbit(2)
  .label('low.sub')
  .mask(live('sub')).filter(audible)

// DRONE — a2 и квинта e3. Спектр фиксирован: земля не двигается.
$: stack(
  note('a2').s('sine').partials(DRONE_SPEC).gain(low.drone.vol.mul(level('drone'))),
  note('e3').s('triangle').gain(low.drone.vol.mul(level('drone')).mul(0.3)),
  )
  .slow(12)
  .lpf(low.drone.cut.mul(openCurve).mul(sway(23)))
  .attack(7).decay(0.1).sustain(1).release(low.drone.rel).clip(1)
  .detune(perlin.slow(19).sub(0.5).mul(drift).mul(8))
  .room(verb.mul(0.5)).roomsize(fx.reverb.size).roomlp(3800)
  .orbit(2)
  .label('low.drone')
  .mask(live('drone')).filter(audible)

// PAD — пила на два голоса. Созвучия a→c→d→e держат гармонию, фильтр
// и панорама плывут независимо, поэтому один аккорд каждый раз новый.
$: note(PAD).s('sawtooth').unison(2).detune(body.pad.det)
  .slow(2)
  .gain(body.pad.vol.mul(level('pad')))
  .lpf(body.pad.cut.mul(openCurve).mul(sway(13)))
  .lpq(0.7)
  .attack(body.pad.atk).decay(1.0).sustain(0.7).release(2.0).clip(1)
  .pan(perlin.slow(17).sub(0.5).mul(drift).mul(0.5).add(0.5))
  .room(verb.mul(0.9)).roomsize(fx.reverb.size).roomlp(5000)
  .orbit(3)
  .label('body.pad')
  .mask(live('pad')).filter(audible)

// HALO — высокий аддитивный шиммер, одна нота на два такта. Это не
// колокол, а воздух над арпеджио: длинные атаки, высота из пентатоники.
$: note(HALO_POOL).s('sine').partials(HALO_SPEC)
  .struct(m('x'))
  .slow(2)
  .degradeBy(drop('halo'))
  .gain(body.halo.vol.mul(level('halo')))
  .lpf(body.halo.cut.mul(openCurve).mul(sway(11)))
  .attack(3).decay(1.2).sustain(0.6).release(body.halo.dec)
  .pan(perlin.slow(7).sub(0.5).mul(drift).mul(0.6).add(0.5))
  .room(verb.mul(1)).roomsize(fx.reverb.size).roomlp(6500)
  .orbit(4)
  .label('body.halo')
  .mask(live('halo')).filter(audible)

// ACID — главная линия. Пила через резонансный срез и неглубокую
// фильтр-огибающую: каждая нота «говорит», но не свистит. iter(4)
// двигает сетку, sometimesBy изредка сдваивает четверть и поднимает
// ноту на октаву. Ноты короткие — это капли, а не фразы: длину и
// хвост им дают дилей и реверб ниже.
$: note(ACID).s('sawtooth')
  .iter(4)
  .sometimesBy(perlin.slow(7).range(0.03, 0.16), (x) => x.chunk(4, (y) => y.fast(2)))
  .sometimesBy(perlin.slow(11).range(0.03, 0.18), (x) => x.add(note(12)))
  .degradeBy(drop('acid'))
  .gain(voices.acid.vol.mul(level('acid')))
  .lpf(voices.acid.cut.mul(openCurve).mul(sway(7)))
  .lpq(voices.acid.q)
  .lpenv(voices.acid.env)
  .lpa(0.004).lpd(voices.acid.dec).lpsustain(0)
  .attack(0.005).decay(0.18).sustain(0.08).release(0.4)
  .nudge(rand.range(0, 0.01))
  .delay(space.mul(0.5).add(0.4)).delaytime(dtime).delayfeedback(fx.echo.fb)
  .pan(perlin.slow(11).sub(0.5).mul(drift).mul(0.5).add(0.5))
  .room(verb.mul(1)).roomsize(fx.reverb.size).roomlp(5000)
  .orbit(3)
  .label('voices.acid')
  .mask(live('acid')).filter(audible)

// ACID TAIL — тот же рисунок вторым слоем, темнее и тише. Свой, более
// короткий дилей и высокий фидбэк: длинный хвост главной линии и
// частые капли этого слоя не совпадают, поэтому эхо читается как
// облако, а не как один повтор. Стоит позади, в противофазе по панораме.
$: note(ACID).s('sawtooth')
  .iter(4)
  .late(0.25)
  .degradeBy(drop('acid'))
  .gain(voices.acidTail.vol.mul(level('acid')).mul(0.7))
  .lpf(voices.acidTail.cut.mul(openCurve).mul(sway(19)))
  .lpq(2)
  .attack(0.01).decay(voices.acidTail.dec).sustain(0).release(1.0)
  .delay(space.mul(0.4).add(0.45))
  .delaytime(dtime.mul(0.5))
  .delayfeedback(fx.echo.fb.mul(0.85))
  .pan(perlin.slow(19).sub(0.5).mul(drift).mul(0.85).add(0.5))
  .room(verb.mul(1)).roomsize(fx.reverb.size).roomlp(6500)
  .orbit(4)
  .label('voices.acidTail')
  .mask(live('acid')).filter(audible)

// ACID II — второй эйсид-голос: тот же рисунок, но полый аддитивный
// тембр (только нечётные гармоники), тише и со сдвигом в полтакта.
// iter(2) проворачивает сетку не так, как у пилы, поэтому голоса
// цепляются друг за друга, а не идут в унисон.
$: note(ACID).s('sine').partials(ACID2_SPEC)
  .iter(2)
  .late(0.25)
  .degradeBy(drop('acid'))
  .gain(voices.acid2.vol.mul(level('acid')))
  .lpf(voices.acid2.cut.mul(openCurve).mul(sway(17)))
  .lpq(1.5)
  .attack(0.008).decay(voices.acid2.dec).sustain(0.05).release(0.6)
  .delay(space.mul(0.25).add(0.15)).delaytime(dtime.mul(0.5)).delayfeedback(fx.echo.fb.mul(0.85))
  .pan(perlin.slow(23).sub(0.5).mul(drift).mul(0.7).add(0.5))
  .room(verb.mul(0.7)).roomsize(fx.reverb.size).roomlp(6500)
  .orbit(4)
  .label('voices.acid2')
  .mask(live('acid')).filter(audible)

// PULSE — пульс-бас, который живёт весь трек. Ритм задаёт PULSE_RHYTHM:
// 2 в такт на тихих, ломаный 3 в подъёме, 4 в долю в активных. Срез
// низкий (≈180 Гц), короткий спад — слышно не ноту, а глубокий толчок;
// саб под ним держит sub. На активных участках срез ещё и качается
// (ВАУ, см. wah), а короткое эхо даёт басу вторую жизнь.
$: note(PULSE_RHYTHM).s('sawtooth')
  .gain(voices.pulse.vol.mul(level('pulse')))
  .lpf(voices.pulse.cut.mul(sway(5).mul(0.3).add(0.85)).mul(wah))
  .lpq(2.5)
  .lpenv(0.6).lpa(0.003).lpd(0.2).lpsustain(0)
  .attack(0.003).decay(voices.pulse.dec).sustain(0.06).release(0.08)
  .nudge(rand.range(0, 0.006))
  .delay(space.mul(0.6).add(0.1))
  .delaytime(dtime.mul(0.5)).delayfeedback(fx.echo.fb.mul(0.8))
  .room(verb.mul(0.22)).roomsize(fx.reverb.size)
  .orbit(2)
  .label('voices.pulse')
  .mask(live('pulse')).filter(audible)

// DUB BASS — на самом активном участке пульс уходит вглубь: саб + пила
// в широком эхе, срез ещё ниже (≈120 Гц). Резонанс и lpdepth дают
// «утробный», чуть шевелящийся призвук; дабстепа здесь ровно столько,
// чтобы бас дышал, но не рычал.
$: stack(
  note('a1').s('sine').gain(voices.dubBass.vol.mul(0.5)),
  note('a1').s('sawtooth').gain(voices.dubBass.vol.mul(0.8)),
  )
  .lpf(voices.dubBass.cut)
  .lpq(4)
  .lpdepth(voices.dubBass.wob.mul(1.2)).lpsync(0.25).lpdc(0)
  .attack(0.008).decay(1.0).sustain(0.4).release(1.8).clip(1)
  .delay(0.4).delaytime(dtime).delayfeedback(fx.echo.fb)
  .room(verb.mul(0.5)).roomsize(fx.reverb.size).roomlp(5000)
  .orbit(3)
  .label('voices.dubBass')
  .mask(dubGate)

// DUB STAB — редкий аккорд Am7: один удар на 12 тактов, весь в дилее и
// ревербе. Фидбэк выше обычного (до 0.9), поэтому стаб долго тлеет и
// заполняет промежуток между ударами, но не превращает трек в даб.
$: note(STAB).s('sawtooth')
  .struct(m('x ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'))
  .slow(12)
  .gain(voices.stab.vol)
  .lpf(voices.stab.cut.mul(openCurve))
  .lpq(1.5)
  .attack(0.005).decay(voices.stab.dec).sustain(0).release(0.8)
  .delay(0.65).delaytime(dtime.mul(0.5)).delayfeedback(voices.stab.fb)
  .room(verb.mul(1.1)).roomsize(fx.reverb.size).roomlp(4200)
  .orbit(5)
  .label('voices.stab')
  .mask(stabGate).filter(audible)

// BREATH — розовый шум через медленно ползущий bandpass. Дыхание, не райзер.
$: s('pink')
  .slow(2)
  .gain(air.breath.vol.mul(level('breath')).mul(grit))
  .bpf(air.breath.cut.mul(openCurve).mul(sway(11))).bpq(2.2)
  .hpf(180)
  .attack(3.2).decay(1).sustain(0.6).release(5).clip(1)
  .pan(perlin.slow(13).sub(0.5).mul(drift).mul(0.7).add(0.5))
  .room(verb.mul(0.85)).roomsize(fx.reverb.size).roomlp(3800)
  .orbit(2)
  .label('air.breath')
  .mask(live('breath')).filter(audible)

// HISS — лента под всем. Единственный слой, который не выключается.
$: s('crackle')
  .gain(air.hiss.vol.mul(level('hiss')).mul(grit))
  .hpf(air.hiss.cut)
  .room(verb.mul(0.2)).roomsize(fx.reverb.size)
  .orbit(2)
  .label('air.hiss')
  .mask(live('hiss')).filter(audible)

// ══════════════════════════════════════════════════════════════════
//  ШПАРГАЛКА
// ══════════════════════════════════════════════════════════════════
//  форма:    16 состояний × 8 тактов = 128 тактов ≈ 8:32, потом
//            партитура повторяется, а LFO и случайности — нет
//  тональность: A минорная пентатоника (a c d e g); после 05 (D)
//            стыкуется по общим нотам как мягкая модуляция
//  фигура:   figure 0 broken / 1 rising / 2 wide (acid)
//  цвет:     colour 0 aeolian / 1 dorian / 2 quartal (halo)
//  дрейф:    drift — глубина всех perlin-LFO; 0 = статика
//  бас:      PULSE_RHYTHM — 2/такт тихо → ломаный → 4/долю; даб-бас
//            в столбцах 8–9; даб-стаб раз в 12 тактов, долгий хвост
//  вау:      wah на пульс-басе — по форме, сильнее в активных местах
//  эхо:      dtime (общее время делея), Echo.fb (фидбэк), space (посыл)
//  пространство: verb (реверб), один fx.reverb.size
//  яркость:  OPEN — общий множитель срезов по состояниям
// ══════════════════════════════════════════════════════════════════
