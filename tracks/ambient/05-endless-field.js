// ══════════════════════════════════════════════════════════════════
//  ENDLESS FIELD · generative ambient · Strudel · 56 BPM · D
//
//  ОДНА ФОРМА, НОЛЬ СЕКЦИЙ. Нет INTRO/VERSE/OUTRO и нет TIMELINE:
//  трек целиком — один непрерывный процесс, который густеет от дрона
//  до плотного полотна и обратно. Форму задаёт не список секций, а
//  таблица SHAPE: на каждый слой — 12 чисел (плотность 0…1) на 12
//  «состояний» по 12 тактов. 12×12 = 144 такта ≈ 10:18.
//
//  ── ПОЧЕМУ ЭТО ГЕНЕРАТИВ, А НЕ ПРОСТО ДОЛГИЙ ЛУП ────────────────
//  Партитура (SHAPE + OPEN) повторяется каждые 144 такта. Всё
//  остальное — нет:
//    • LFO на perlin с периодами 5/7/11/13/17/19/23 такта — взаимно
//      некратные 144 и друг другу, поэтому рисунок фильтров и панорамы
//      не совпадает сам с собой практически никогда;
//    • плотность = состояние × perlin → слой дышит, а не «включён»;
//    • высота нот у колоколов выбирается per-event через choose();
//    • degradeBy/sometimesBy режут по позиции в такте, а iter()
//      проворачивает сетку — значит и дырки каждый такт в новых местах.
//  Это ровно принцип «1/1» Ино: несколько петель разной длины, которые
//  не выстраиваются в одно и то же сочетание. Только петли здесь —
//  сигналы, а не магнитофонная лента.
//
//  ── ПАЛИТРА ─────────────────────────────────────────────────────
//  Дрон держит d2+a2 и не двигается — вся краска выше. Верхние голоса
//  сознательно пентатонические: в пентатонике нет ни малой секунды, ни
//  тритона, поэтому случайный выбор нот не даёт грязи даже когда
//  длинные релизы накладываются друг на друга.
//    palette 0 dorian  — d e g a b   (светлая тень)
//    palette 1 aeolian — d f g a c   (тёмная тень)
//    palette 2 quartal — d g a c d   (без терции, пусто и широко)
//  Арпеджио и орган от palette не зависят: они держат d/f/g/a/c и
//  работают как общая земля для всех трёх укладок.
//
//  ── ГОЛОСА ──────────────────────────────────────────────────────
//  sub    синус d1, 12 тактов на одну ноту
//  drone  d2 + a2, 12 тактов на ноту, partials «мягкий орган»
//  organ  квартовый пэд d3/a3 → f3/c4 → g3/d4; partials меняются
//         каждый такт через chooseCycles — спектр дышит
//  arp    аддитивный голос (sine + свой набор partials), 16 шагов
//  canon  тот же арпеджио на октаву выше, late(0.5) — канон
//  bell   2-операторный FM, ингармонические отношения 1.41/2.76/3.5/
//         5.4 — стекло и металл вместо «космического зэпа»
//  click  шумовой щелчок 5 мс через bandpass, случайная высота
//  breath розовый шум через ползущий bandpass — вдох, не райзер
//  hiss   crackle, лента под всем остальным
//
//  ── ОТСТУПЛЕНИЯ ОТ ПРАВИЛ (осознанно) ───────────────────────────
//  • Уровень слоя МЕНЯЕТСЯ по форме (0.35…1.0 от vol). В обычном треке
//    так нельзя, но здесь нет секций — есть только перетекание, и
//    громкость и есть инструмент перетекания. Плотность при этом
//    работает отдельно (degradeBy), так что «тише» ≠ «реже».
//  • Нет транспорта LOOP/SONG/HOLD: форма одна, гонять её по тактам
//    нечего. play не нужен, панель показывает только ручки.
//
//  ── НАГРУЗКА ────────────────────────────────────────────────────
//  Ни одного worklet-эффекта: нет shape/crush/coarse/distort/ladder.
//  partials — это PeriodicWave, fm — модулятор внутри осциллятора,
//  фильтры — biquad из пула. Тяжелее всего длинный реверб
//  (roomsize 8) и 9 каналов; если рвётся — roomsize 5, verb 0.5.
// ══════════════════════════════════════════════════════════════════

const BPM = 56
setcpm(BPM / 4) // один цикл = один такт 4/4 = 4.29 с

// ══════════════════════════════════════════════════════════════════
//  ШИРИНА СЛАЙДЕРОВ + СИНХРОНИЗАЦИЯ
// ══════════════════════════════════════════════════════════════════
// Штатные 64px — мышкой в шаг 0.01 не попасть. Строки только в
// одинарных кавычках: двойные транспайлер превращает в m().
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
    palette: ['dorian', 'aeolian', 'quartal'],
    figure: ['broken', 'ascending', 'wide'],
  },
}
// @switches palette=dorian,aeolian,quartal figure=broken,ascending,wide
const palette = slider(0, 0, 2, 1) // 0 dorian / 1 aeolian / 2 quartal
const figure = slider(0, 0, 2, 1) // 0 broken / 1 ascending / 2 wide

// Глобальные ручки: пространство и глубина дрейфа.
const verb = slider(0.7, 0, 1, 0.01) // посыл в реверб
const space = slider(0.5, 0, 1, 0.01) // посыл в дилей
const drift = slider(1, 0, 1, 0.01) // глубина всех медленных LFO
const grit = slider(0.6, 0, 1, 0.01) // уровень щелчков и шума

// ══════════════════════════════════════════════════════════════════
//  МИКШЕР + ТЕМБР
// ══════════════════════════════════════════════════════════════════
const instruments = {
  low: {
    name: 'Low',
    sub: {
      name: 'Sub',
      vol: slider(0.18, 0, 0.5, 0.01),
      cut: slider(70, 40, 160, 1),
    },
    drone: {
      name: 'Drone',
      vol: slider(0.26, 0, 0.6, 0.01),
      cut: slider(300, 50, 1200, 5),
      rel: slider(9, 1, 20, 0.5),
    },
  },
  body: {
    name: 'Body',
    organ: {
      name: 'Organ',
      vol: slider(0.22, 0, 0.55, 0.01),
      cut: slider(850, 50, 4000, 10),
      atk: slider(2.6, 0.2, 8, 0.1),
    },
  },
  voices: {
    name: 'Voices',
    arp: {
      name: 'Arp',
      vol: slider(0.22, 0, 0.45, 0.01),
      cut: slider(1600, 50, 6000, 20),
      dec: slider(0.45, 0.05, 3, 0.01),
    },
    canon: {
      name: 'Canon',
      vol: slider(0.11, 0, 0.4, 0.01),
      cut: slider(2800, 50, 9000, 20),
      dec: slider(0.4, 0.05, 3, 0.01),
    },
    bell: {
      name: 'Bell',
      vol: slider(0.19, 0, 0.4, 0.01),
      cut: slider(6500, 50, 12000, 50),
      dec: slider(2.2, 0.3, 8, 0.1),
      fmi: slider(2.6, 0, 8, 0.05),
    },
  },
  air: {
    name: 'Air',
    click: {
      name: 'Clicks',
      vol: slider(0.14, 0, 0.3, 0.01),
      cut: slider(3600, 50, 9000, 50),
    },
    breath: {
      name: 'Breath',
      vol: slider(0.13, 0, 0.4, 0.01),
      cut: slider(900, 50, 4000, 10),
    },
    hiss: {
      name: 'Hiss',
      vol: slider(0.045, 0, 0.2, 0.01),
      cut: slider(2400, 50, 8000, 50),
    },
  },
  fx: {
    name: 'FX',
    reverb: {
      name: 'Reverb',
      size: slider(8, 2, 12, 0.5),
    },
    echo: {
      name: 'Echo',
      time: slider(0.75, 0.1, 2, 0.01),
      fb: slider(0.45, 0, 0.85, 0.01),
    },
  },
}
const { low, body, voices, air, fx } = instruments

// ══════════════════════════════════════════════════════════════════
//  ФОРМА: 12 состояний × 12 тактов = 144 такта ≈ 10:18
// ══════════════════════════════════════════════════════════════════
// Значение — ПЛОТНОСТЬ слоя (0 = слой выключен, 1 = играет всё, что
// написано). Это не секции: ничего не начинается заново, слои только
// густеют и редеют. Столбцы: seed glimmer grain pulse weave bloom
// cross dense shiver fracture thin dissolve.
const STATE_BARS = 12
const SHAPE = {
  sub: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  drone: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  hiss: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5],
  breath: [0.9, 0.7, 0.5, 0.5, 0.4, 0.4, 0.5, 0.6, 0.5, 0.6, 0.8, 1],
  bell: [0.35, 0.4, 0.35, 0.35, 0.45, 0.55, 0.7, 0.8, 0.9, 0.5, 0.35, 0.15],
  click: [0, 0, 0.3, 0.2, 0.2, 0.35, 0.5, 0.6, 0.8, 0.9, 0.5, 0],
  arp: [0.3, 0.35, 0.4, 0.45, 0.6, 0.72, 0.85, 1, 0.6, 0.45, 0.2, 0],
  canon: [0, 0, 0, 0, 0.4, 0.6, 0.8, 0.9, 0.5, 0.3, 0, 0],
  organ: [0, 0, 0, 0.3, 0.5, 0.8, 1, 1, 0.7, 0.4, 0, 0],
}
// Общая яркость полотна: срез умножается на это число. Даёт дугу
// «темно → открыто → темно» независимо от плотности.
const OPEN = [0.55, 0.62, 0.72, 0.82, 0.95, 1.05, 1.2, 1.35, 1.15, 0.95, 0.7, 0.55]

// Кусочная кривая из таблицы: одно значение держится STATE_BARS тактов.
const stateCurve = (row) => arrange(...row.map((v) => [STATE_BARS, pure(v)]))
const S = {}
for (const k of Object.keys(SHAPE)) S[k] = stateCurve(SHAPE[k])
const openCurve = stateCurve(OPEN)

// Плотность → вероятность выпадения ноты. 1 не превращается в ровно 0:
// degradeBy(0) съедает первый удар такта, а на 0.03 это незаметно.
const drop = (k) => S[k].fmap((d) => 1 - d * 0.97)
// Гейт: слой на нуле не строит ни одного осциллятора.
const live = (k) => S[k].fmap((v) => v > 0.02)
// Уровень: 0.35…1.0 от vol. Перетекание, а не «тише в куплете».
const level = (k) => S[k].fmap((v) => 0.35 + 0.65 * v)

// Медленный дрейф вокруг единицы: 0.4…1.6 при drift = 1, ровно 1 при 0.
const sway = (period) => perlin.slow(period).sub(0.5).mul(drift).mul(1.2).add(1)

// ══════════════════════════════════════════════════════════════════
//  МАТЕРИАЛ
// ══════════════════════════════════════════════════════════════════
// Спектры для аддитивных голосов. Первый элемент — основной тон.
const DRONE_SPEC = [1, 0.28, 0.14, 0.07, 0.04, 0.02]
const ORG_A = [1, 0.55, 0.3, 0.18, 0.1, 0.06, 0.04]
const ORG_B = [1, 0.12, 0.5, 0.06, 0.28, 0.03, 0.14]
const ORG_C = [1, 0.7, 0.5, 0.35, 0.25, 0.18, 0.12, 0.08]
const ARP_SPEC = [1, 0.35, 0.5, 0.15, 0.28, 0.08, 0.12, 0.05, 0.08]
const CANON_SPEC = [1, 0.5, 0.12, 0.3, 0.06, 0.15]

// Квартовый пэд: терции нет, поэтому он не спорит ни с одной укладкой.
const PAD = m('<[d3,a3] [f3,c4] [d3,a3] [g3,d4]>')

// Три фигуры арпеджио. Все — d/f/g/a/c, без 6-й ступени: цвет дают
// только колокола, и переключение palette не ломает линию.
const ARP_FIGURES = [
  m('d4 ~ a4 ~ f4 ~ d5 ~ a4 ~ g4 ~ c5 ~ ~ ~'), // broken
  m('d4 f4 g4 a4 c5 d5 e5 d5 c5 a4 g4 f4 ~ ~ ~ ~'), // ascending
  m('d4 ~ ~ a4 ~ ~ f5 ~ ~ d5 ~ ~ c5 ~ ~ g4'), // wide
]
const ARP = figure.pick(ARP_FIGURES)

// Пентатоника: ни малой секунды, ни тритона внутри набора, поэтому
// накладывающиеся релизы колоколов не дают грязи.
const BELL_POOL = palette.pick([
  choose('d5', 'e5', 'g5', 'a5', 'b5'), // dorian
  choose('d5', 'f5', 'g5', 'a5', 'c6'), // aeolian
  choose('d5', 'g5', 'a5', 'c6', 'd6'), // quartal
])

// Ингармонические отношения FM: 1.41 (√2), 2.76, 3.5, 5.4. Целые дают
// гармонику и звучат как орган, дробные — как стекло и металл.
const BELL_RATIO = chooseCycles(1.41, 2.76, 3.5, 5.4, 7.13)

// Ритмические сетки. Рваные, без евклидовой симметрии: колокол не
// должен читаться как грув.
const BELL_GRID = m('x ~ ~ ~ x ~ ~ ~ x ~ ~ ~ x ~ ~ ~')
const CLICK_GRID = m('~ x ~ ~ x ~ ~ ~ x ~ x ~ ~ ~ x ~')

const audible = (hap) => {
  const g = hap.value?.gain
  return typeof g !== 'number' || g > 0.001
}

// ══════════════════════════════════════════════════════════════════
//  ДОРОЖКИ
// ══════════════════════════════════════════════════════════════════

// SUB — d1, одна нота на 12 тактов. Не мелодия, вес.
$: note('d1').s('sine')
  .gain(low.sub.vol.mul(level('sub')))
  .lpf(low.sub.cut)
  .attack(6).decay(0.1).sustain(1).release(10).clip(1)
  .orbit(2)
  .label('low.sub')
  .mask(live('sub')).filter(audible)

// DRONE — d2 и квинта a2. Спектр фиксирован: это земля, она не должна
// двигаться, иначе верхним голосам не на что опереться.
$: stack(
  note('d2').s('sine').partials(DRONE_SPEC).gain(low.drone.vol.mul(level('drone'))),
  note('a2').s('triangle').gain(low.drone.vol.mul(level('drone')).mul(0.3)),
  )
  .slow(12)
  .lpf(low.drone.cut.mul(openCurve).mul(sway(23)))
  .attack(7).decay(0.1).sustain(1).release(low.drone.rel).clip(1)
  .detune(perlin.slow(19).sub(0.5).mul(drift).mul(10))
  .room(verb.mul(0.55)).roomsize(fx.reverb.size).roomlp(3800)
  .orbit(2)
  .label('low.drone')
  .mask(live('drone')).filter(audible)

// ORGAN — квартовый пэд. partials меняются каждый такт, поэтому один
// и тот же аккорд всё время разного цвета: это и есть «мутация» без
// новых нот.
$: note(PAD).s('sine')
  .partials(chooseCycles(ORG_A, ORG_B, ORG_C))
  .slow(2)
  .gain(body.organ.vol.mul(level('organ')))
  .lpf(body.organ.cut.mul(openCurve).mul(sway(13)))
  .lpq(0.6)
  .attack(body.organ.atk).decay(1.2).sustain(0.75).release(3.5).clip(1)
  .pan(perlin.slow(17).sub(0.5).mul(drift).mul(0.5).add(0.5))
  .room(verb.mul(0.85)).roomsize(fx.reverb.size).roomlp(5200)
  .orbit(3)
  .label('body.organ')
  .mask(live('organ')).filter(audible)

// ARP — аддитивный голос. iter(4) проворачивает сетку на шаг за такт,
// chunk(4, fast 2) изредка сдваивает одну четверть, sometimesBy кидает
// октаву вверх. Ноты одни и те же, рисунок — нет.
$: note(ARP).s('sine')
  .partials(ARP_SPEC)
  .iter(4)
  .sometimesBy(perlin.slow(7).range(0.04, 0.22), (x) => x.chunk(4, (y) => y.fast(2)))
  .sometimesBy(perlin.slow(11).range(0.05, 0.3), (x) => x.add(note(12)))
  .degradeBy(drop('arp'))
  .gain(voices.arp.vol.mul(level('arp')))
  .lpf(voices.arp.cut.mul(openCurve).mul(sway(7)))
  .lpq(1.2)
  .attack(0.01).decay(voices.arp.dec).sustain(0.05).release(1.6)
  .nudge(rand.range(0, 0.012))
  .delay(space.mul(0.35)).delaytime(fx.echo.time).delayfeedback(fx.echo.fb)
  .pan(perlin.slow(11).sub(0.5).mul(drift).mul(0.6).add(0.5))
  .room(verb.mul(0.6)).roomsize(fx.reverb.size).roomlp(6000)
  .orbit(3)
  .label('voices.arp')
  ._pianoroll()
  .mask(live('arp')).filter(audible)

// CANON — та же фигура на октаву выше, сдвинутая на полтакта. Даёт
// эхо-контрапункт без второго сочинения.
$: note(ARP).add(note(12)).s('sine')
  .partials(CANON_SPEC)
  .iter(4)
  .late(0.5)
  .degradeBy(drop('canon'))
  .gain(voices.canon.vol.mul(level('canon')))
  .lpf(voices.canon.cut.mul(openCurve).mul(sway(5)))
  .attack(0.02).decay(voices.canon.dec).sustain(0.04).release(2.2)
  .nudge(rand.range(0, 0.016))
  .delay(space.mul(0.5)).delaytime(fx.echo.time).delayfeedback(fx.echo.fb.mul(0.85))
  .pan(perlin.slow(19).sub(0.5).mul(drift).mul(0.7).add(0.5))
  .room(verb.mul(0.8)).roomsize(fx.reverb.size).roomlp(7000)
  .orbit(4)
  .label('voices.canon')
  .mask(live('canon')).filter(audible)

// BELL — 2-операторный FM. fmh гуляет по ингармоническим отношениям
// раз в такт, индекс модуляции дышит на perlin: тот же удар каждый раз
// звучит другим инструментом.
$: note(BELL_POOL).struct(BELL_GRID)
  .s('sine')
  .fm(voices.bell.fmi.mul(perlin.slow(9).range(0.35, 1.5)))
  .fmh(BELL_RATIO)
  .degradeBy(drop('bell'))
  .gain(voices.bell.vol.mul(level('bell')))
  .lpf(voices.bell.cut.mul(openCurve))
  .attack(0.005).decay(voices.bell.dec).sustain(0).release(4)
  .juxBy(0.85, (x) => x.rev())
  .room(verb.mul(1)).roomsize(fx.reverb.size).roomlp(8000)
  .orbit(4)
  .label('voices.bell')
  ._pianoroll()
  .mask(live('bell')).filter(audible)

// CLICKS — щелчок 5 мс через ползущий bandpass. Случайная высота, но
// всегда выше 1.2 кГц: клик должен быть искрой, а не перкуссией.
$: s('white').struct(CLICK_GRID)
  .degradeBy(drop('click'))
  .gain(air.click.vol.mul(level('click')).mul(grit))
  .bpf(air.click.cut.mul(perlin.slow(5).range(0.6, 2.2))).bpq(5)
  .hpf(900)
  .clip(0.005)
  .pan(rand.range(0.1, 0.9))
  .room(verb.mul(0.5)).roomsize(fx.reverb.size).roomlp(9000)
  .orbit(4)
  .label('air.click')
  .mask(live('click')).filter(audible)

// BREATH — розовый шум через медленно ползущий bandpass. Это не райзер
// и не «космос»: узкая полоса, длинные атаки, соседние события
// перекрываются релизом, поэтому слышно дыхание, а не вдох-выдох по
// расписанию.
$: s('pink')
  .slow(2)
  .gain(air.breath.vol.mul(level('breath')).mul(grit))
  .bpf(air.breath.cut.mul(openCurve).mul(sway(11))).bpq(2.5)
  .hpf(200)
  .attack(3.5).decay(1).sustain(0.6).release(5).clip(1)
  .pan(perlin.slow(13).sub(0.5).mul(drift).mul(0.8).add(0.5))
  .room(verb.mul(0.9)).roomsize(fx.reverb.size).roomlp(4000)
  .orbit(2)
  .label('air.breath')
  .mask(live('breath')).filter(audible)

// HISS — лента под всем. Единственный слой, который не выключается:
// он и есть тишина этого трека.
$: s('crackle')
  .gain(air.hiss.vol.mul(level('hiss')).mul(grit))
  .hpf(air.hiss.cut)
  .room(verb.mul(0.25)).roomsize(fx.reverb.size)
  .orbit(2)
  .label('air.hiss')
  .mask(live('hiss')).filter(audible)

// ══════════════════════════════════════════════════════════════════
//  ШПАРГАЛКА
// ══════════════════════════════════════════════════════════════════
//  форма:    12 состояний × 12 тактов = 144 такта ≈ 10:18, потом
//            партитура повторяется, а LFO и случайности — нет
//  укладка:  palette 0 dorian / 1 aeolian / 2 quartal (только колокол)
//  фигура:   figure 0 broken / 1 ascending / 2 wide (arp + canon)
//  дрейф:    drift — глубина всех perlin-LFO сразу; 0 = статика
//  шум:      grit — щелчки и дыхание; hiss живёт отдельно
//  пространство: verb (реверб), space (дилей), один fx.reverb.size
//  яркость:  OPEN — общий множитель среза по состояниям
// ══════════════════════════════════════════════════════════════════
