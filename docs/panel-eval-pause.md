# Пауза при правках в панели / Ctrl+Enter (RMS-превью микшера)

Разобрано и починено 2026-12-26. Трек для воспроизведения:
`tracks/_selected/01-mekong-sunrise.js` (45.9 КБ, 38 групп TONE, 117 ручек, 142 бара),
headless Chromium через CDP. Это **баг панели**, не Strudel и не трека.

## Симптомы (слова Vadim)

> «когда я добавляю фильтры, меняю фильтры, добавляю драмку, меняю ноту в драмке
> и жму эплай — при всех этих действиях есть пауза в проигрывания».
> Затем: «контрл-энтер в кодмиррор тоже дает просадку — наверное у нас тяжелый просто УИ».

Вторая фраза — ключ: **просадка и на Ctrl+Enter**. Значит дело не в конкретных
кнопках, а в любом полном `evaluate()`.

## Причина — куда смотреть в первую очередь

Все правки панели сходятся в `mirror.evaluate()` → `repl.evaluate()` (тот же путь,
что Ctrl+Enter в `@strudel/codemirror`):

| Действие | Точка вызова |
|---|---|
| FX `+` / `×` | `web/panel.js` `commitPanelFx(..., delay: 0)` → `mirror.evaluate()` |
| FX слайдер | `commitPanelFx(next)` (350 мс debounce) → `mirror.evaluate()` |
| +DRUMS / FORM | `web/rig-ui.js:112` `commit()` → `editor.dispatch` всего документа → `mirror.evaluate()` |
| Apply в драм-гриде | `web/drums.js` `dgApplyChanges()` → `getMirror().evaluate()` |
| Таймлайн / automation | `web/panel.js:4815` `commitAutomationChange()`, `applyTimeline()` |

`mirror.evaluate()` зовёт `beforeEval`, `xt && q()`, транспайл, `scheduler.setPattern`,
потом `afterEval` (`web/panel.js:8631`) → `buildKnobs()` → `renderTimeline()` (`4376`) →
**`scheduleMixPreview()` (`4323`)**.

**Виновник — `scheduleMixPreview()` + `stepRms()` (`web/panel.js:4258`).**
Он рисует RMS-гистограмму в таймлайне (`.tl-mix`). Для каждой секции делал
`n = Math.round(sec.length * 4)` бинов по четверть бара и вызывал
`pat.queryArc(c0, c1)` **на каждый бин** — все бины секции синхронно в одном
цикле `step()`. На длинном треке это ~320–568 полных запросов паттерна по ~15 мс
каждый = **~5 секунд главного потока на каждый evaluate**.

Почему это слышно как пауза: планировщик Strudel `wh`
(`web/vendor/strudel.js`, `class wh`, ~строка 473000) висит на `setInterval` с
latency 100 мс и буквально делает:

```js
if (u < f) { console.log("skip query: too late"); return }
```

Любой затык главного потока > ~150 мс → планировщик выбрасывает целое окно
запроса → эти ноты не звучат → слышна пауза.

## Как мерили (переиспользуемый приём)

Свежий профиль headless Chromium, `Network.setCacheDisabled`, CDP `Runtime.evaluate`
+ `Profiler` + хук на `Pattern.prototype.queryArc`. Ловушка: включённый
`Runtime.consoleAPICalled` при флуде `skip query: too late` **раздувает цифры** —
не слушать консоль во время замера. Ещё дописать
`\n// probe tail\nsilence\n` в конец исходника этого трека перед eval, чтобы
транспайлер не ругался на последний expression
(`unexpected ast format without body expression`).

Трёхфазный разбор одного `evaluate()` (до фикса):

| Фаза | мс |
|---|---|
| `beforeEval` + транспайл + сборка паттерна | ~7163 |
| `setPattern` | 0 |
| `afterEval` (пересборка УИ) | ~680 |

Сам транспайлер `dW` = 12 мс, исполнение кода `Qq` = 2 мс. Хук на `queryArc`
отнёс **~95% времени (343 вызова по ~21 мс)** на запросы паттерна. По стеку:
320 вызовов из `stepRms`/`scheduleMixPreview`/`renderTimeline`/`buildKnobs` →
~5.2 с из 7.4 с. То есть «тяжёлый УИ» — это **одна декоративная RMS-гистограмма**,
а не ручки, не FORM, не транспайлер и не аудиодвижок.

## Фикс (`web/panel.js`)

`scheduleMixPreview()` оставил `stepRms()` без изменений, но:
- разворачивает все секции в плоский список `bins[]` (`{ env, k, c0, c1 }`);
- обрабатывает несколько бинов за один `setTimeout(step, 0)` в бюджете **30 мс**
  (`while (bi < bins.length && (bi === 0 || performance.now() - start < 30))`);
- оставляет отмену по `token !== mixPreviewToken`, чтобы новый eval прерывал
  незавершённый расчёт.

На 142-барном треке: `evaluate()` 7.4 с → ~0.8–3 с; ни одного блока главного
потока от превью (один `queryArc` ~15–56 мс, longtasks ≤ ~50–130 мс);
0 ошибок в консоли; гистограмма дорисовывается полностью (576/576).

### Пробовали и откатили (не повторять)

- **Один большой `queryArc(S, E)` на секцию + локальное распределение по бинам**:
  ~500–1000 мс *на вызов* на этом паттерне — сумма та же, а один блок хуже.
- **`sig`-guard + задержка старта 150 мс** против отмены по token из-за перерисовок:
  ломала дорисовку в пробах; не нужна, потому что `timelineTick()` не вызывает
  `renderTimeline()` каждый тик.

## Чек-лист для будущего ИИ — «пауза при правках / на Ctrl+Enter»

1. **Не винить сразу аудиодвижок или транспайлер.** Мерять. Здесь `dW`
   (транспайл) занял 12 мс, а паузу дал синхронный `queryArc` в панельном
   `afterEval`.
2. Профилировать `mirror.evaluate()` с хуком на `queryArc` с группировкой по
   стеку вызовов — это сразу называет проблемную фичу панели.
3. Опасаться **любой работы панели, которая дёргает `pat.queryArc` по всему
   расположению синхронно внутри `afterEval` / `buildKnobs` / `renderTimeline`**.
   RMS-превью (`scheduleMixPreview`/`stepRms`) — известный случай; карта Symphony
   (`web/perc-ui.js`, `web/perc-model.js`) тоже юзает `queryArc` по разу на секцию
   с кэшем по исходнику/версии — проверить и её, если симптом вернётся.
4. Помнить про latency 100 мс у планировщика: **ни одного синхронного куска
   главного потока > ~30–50 мс** во время eval. Резать на тики через
   `setTimeout(step, 0)` с бюджетом `performance.now()` и отменять по token.
5. Нюансы CDP: свежий профиль, кэш выключен, не слушать консоль во время замера
   (флуд `skip query: too late`), всегда `proc.kill('SIGKILL')` в `finally` и
   закрывать все браузеры/вкладки (Vadim отдельно просит это).

См. также: `docs/pitfalls.md` (Правило №2 — CPU FIRST), `docs/PANEL.md` →
«Known panel gotchas».
