# Задание: DnB Drummer для Strudex

> Одноразовый промпт для внешней модели (Claude). Не поддерживать вручную:
> пересобирать из `web/idm-drummer.js` и ТЗ автора, а не редактировать копию.
> Все внешние ссылки ниже проверены (`curl`, HTTP 200), кроме bigbeat-трека,
> который публично недоступен (`404`) - его палитра брейков выписана текстом.

## 1. ТЗ автора (дословно; изменены только ссылки)

мне надо клоду дать задание сделать дран н бас драммера

tracks/bigbeat/08-dissonant-hang-v4.js (локальный трек; снаружи недоступен) - тут большее число брейк-сэмпл-лупов
(палитра брейков из него выписана в разделе 4)

эти треки просто хорший драм н бейс
https://strudex.runyourbiz.dpdns.org/tracks/dnb/dnb-xeno-172.js
https://strudex.runyourbiz.dpdns.org/tracks/dnb/dnb-neurofunk-174.js
https://strudex.runyourbiz.dpdns.org/tracks/dnb/goodlooking-drift-168.js
https://strudex.runyourbiz.dpdns.org/tracks/external/claude_music_files/atmos-dnb-165_2.js

но клод не читает локальные файлы (у меня фри версия) - он читает только файлы из инета - надо убедиться что эти доступны

так вот - драммер
драммер должен играть драм н бейс драмся - разные ручки насыщенности, кнопки мютов партий возможно - чтобы можно было легко преключиться на релакс временный
мют партий должен быть как сразу так и со следующего такта (по переключателю)

иметь денсити, чуть отличающиеся ритмы всяких нарезок брейков, перкуссии-хэтов
иметь кнопка "fat" - там будет самый жир

этот же драммер будет использоваться и под брейккор - поэтому надо еще сделать режим "габбер" - там вся брейккор-габбер радость - хардкор бочки и тп

короче нужен швейцарский нож чтобы резать днб материю! ) амен

мне надо чтобы ты собрал промпт - не переиначивая мои слова - но все ссылки работали извне - и чтобы идм драммер образцовый был тоже ему виден

## 2. Куда встраивается

Это не отдельный трек, а **complex instrument** для Strudex-панели (Strudel /
Kabel): самостоятельная генеративная дорожка, которую вставляют в любой трек
кнопкой ADD COMPLEX INSTRUMENT.

Контракт (соблюдать):

- Файл `web/<name>.js`, экспорт `<NAME>_PARAMS` (список `{ key, def, min, max, step }`)
  и `make<Name>({ core, mini })`, возвращающая функцию-хелпер.
- Хелпер принимает **один плоский объект** опций (слайдеры приходят как живые
  паттерны) и возвращает Strudel `Pattern`.
- Каждую опцию прогонять через `asPat`, чтобы работали и число, и слайдер.
- `const { pure, signal, silence, stack } = core; const m = mini.m || mini.mini`.
- Сетка: `m('1*16')` (16-е) или `m('1*32')` (32-е), каждый hap → `{ bar, i }`.
- Вернуть `...squeezeJoin().label('<group>.<inst>')` - по этому лейблу панель
  подсвечивает инструмент.
- Никаких `setcpm`/`setcps` (темп читать из
  `globalThis.strudelMirror?.repl?.scheduler?.cps`), никаких `UI` / `FORM` /
  `AUTOMATION`, DOM, `fetch`, импортов браузерных модулей.
- Детерминизм: `hash4` / `hash5` из `./pure.js` от `seed`, такта и шага.
  Никакого `Math.random()`.
- Только стоковые звуки Strudel (брейки, драм-машины, синтезаторы), без
  пользовательских сэмплов.
- Мини-нотация только через `m('...')` и только одинарные кавычки:
  `m('bd ~ sd ~')`, никогда `m("...")` и никогда «голые» строки как паттерны.
- Нижняя граница любых cutoff-слайдеров - 50.

## 3. Образец: IDM Drummer (полный исходник `web/idm-drummer.js`)

```js
// IDM DRUMMER generator for the STRUDEX panel.
//
// Encapsulated overlay: any track can add one lane
//
//   $: idmDrummer({
//     name: 'IDM Drummer',
//     vol: slider(0.8, 0, 1.5, 0.01),
//     dens: slider(0.55, 0, 1, 0.005),
//     // ...brain params and per-voice vol/tune/dec
//   })
//
// The panel registers this function into the Strudel eval scope and scans the
// call as the instrument `idm.drums` (+ brain/kicks/snares/clicks TONE groups).
// The standalone 96-bar track stays in
// instruments/strudel/idm-drummer/idm-drummer-140.js.

import { clamp, hash5, smooth } from './pure.js'

export const IDM_DRUMMER_PARAMS = [
  { key: 'vol', def: 0.8, min: 0, max: 1.5, step: 0.01 },
  { key: 'dens', def: 0.55, min: 0, max: 1, step: 0.005 },
  { key: 'kick', def: 1, min: 0, max: 1.5, step: 0.01 },
  { key: 'snare', def: 1, min: 0, max: 1.5, step: 0.01 },
  { key: 'click', def: 1, min: 0, max: 1.5, step: 0.01 },
  { key: 'chaos', def: 0.25, min: 0, max: 1, step: 0.005 },
  { key: 'feel', def: 0, min: 0, max: 1, step: 0.005 },
  { key: 'anchor', def: 1, min: 0, max: 1, step: 0.01 },
  { key: 'ghost', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'fill', def: 0.4, min: 0, max: 1, step: 0.005 },
  { key: 'ratchet', def: 0.2, min: 0, max: 1, step: 0.005 },
  { key: 'swing', def: 0, min: 0, max: 1, step: 0.005 },
  { key: 'micro', def: 0.15, min: 0, max: 1, step: 0.005 },
  { key: 'seed', def: 7, min: 0, max: 64, step: 1 },
  { key: 'kick_var', def: 0.4, min: 0, max: 1, step: 0.005 },
  { key: 'snare_var', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'click_set', def: 0.4, min: 0, max: 1, step: 0.005 },
  { key: 'click_var', def: 0.4, min: 0, max: 1, step: 0.005 },
  { key: 'width', def: 0.5, min: 0, max: 1, step: 0.005 },
  { key: 'rev_snare', def: 0.12, min: 0, max: 1, step: 0.01 },
  { key: 'rev_click', def: 0.08, min: 0, max: 1, step: 0.01 },
  { key: 'rev_size', def: 2, min: 1, max: 8, step: 0.5 },
]

const VOICES = [
  ...['k1', 'k2', 'k3', 'k4', 'k5', 'k6'],
  ...['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'],
  ...['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'c10', 'c11', 'c12'],
]
for (const id of VOICES) {
  IDM_DRUMMER_PARAMS.push(
    { key: id + '_vol', def: 1, min: 0, max: 1.6, step: 0.01 },
    { key: id + '_tune', def: 12, min: 0, max: 24, step: 0.1 },
    { key: id + '_dec', def: 1, min: 0.3, max: 3, step: 0.01 },
  )
}
const DEFAULTS = Object.fromEntries(IDM_DRUMMER_PARAMS.map((p) => [p.key, p.def]))

const hz2n = (f) => 12 * Math.log2(f / 440) + 69

const KICK = [
  { period: 0, t: -1, w: { 0: 1 } },
  { period: 4, t: 0.18, feel: 'dnb', w: { 10: 1 } },
  { period: 2, t: 0.4, feel: 'gar', w: { 7: 1, 14: 0.7, 8: 0.5 } },
  { period: 1, t: 0.65, w: { 2: 0.3, 3: 0.5, 5: 0.5, 6: 0.5, 9: 0.5, 11: 0.6, 13: 0.5, 15: 0.6, 1: 0.25, 4: 0.15, 12: 0.15 } },
]
const SNARE = [
  { period: 0, t: -1, w: { 4: 1, 12: 1 }, drop: 0.12 },
  { period: 4, t: 0.15, w: { 7: 0.9, 14: 1, 9: 0.6, 15: 0.5 } },
  { period: 2, t: 0.4, w: { 2: 0.5, 6: 0.6, 11: 0.8, 13: 0.6, 3: 0.4, 5: 0.4 } },
  { period: 1, t: 0.65, w: { 1: 0.35, 8: 0.45, 10: 0.55, 0: 0.15 }, half: { 3: 0.45, 11: 0.45 } },
]
const CLICK = [
  { period: 8, t: 0.05, w: { 6: 1, 14: 1 } },
  { period: 4, t: 0.2, w: { 2: 0.9, 10: 0.9, 8: 0.5 } },
  { period: 2, t: 0.4, w: { 1: 0.7, 3: 0.7, 5: 0.7, 7: 0.7, 9: 0.7, 11: 0.7, 13: 0.7, 15: 0.7 } },
  { period: 1, t: 0.6, w: {}, half: { 0: 0.4, 1: 0.4, 2: 0.4, 3: 0.4, 4: 0.4, 5: 0.4, 6: 0.4, 7: 0.4, 8: 0.4, 9: 0.4, 10: 0.4, 11: 0.4, 12: 0.4, 13: 0.4, 14: 0.4, 15: 0.4 } },
]
const VEL = [1, 0.85, 0.7, 0.55]

const decideHit = (kind, table, i, bar, P, eff, salt) => {
  const step16 = i >> 1, half = i & 1
  const seed = P.seed
  const chaos = P.chaos
  const ghost = 0.6 + 0.8 * P.ghost
  const barInPhrase = ((bar % 4) + 4) % 4
  const fillBoost = (barInPhrase === 3 ? 0.35 : 0) * P.fill + ((((bar % 8) + 8) % 8) === 7 ? 0.35 : 0) * P.fill
  for (let L = 0; L < table.length; L++) {
    const lay = table[L]
    const wt = half ? (lay.half ? lay.half[step16] : undefined) : lay.w[step16]
    if (wt === undefined) continue
    let t = lay.t
    if (lay.feel === 'dnb') t = 0.18 + 0.3 * P.feel
    if (lay.feel === 'gar') t = 0.4 - 0.25 * P.feel
    const late = step16 >= 8 ? 1 : 0.5
    const e = clamp(eff * (L >= 2 ? ghost : 1) + fillBoost * late * (L >= 1 ? 1 : 0), 0, 1.4)
    const presence = L === 0 ? 1 : smooth(t, t + 0.3, e)
    const block = lay.period === 0 ? 0 : Math.floor(bar / lay.period)
    let hit = false
    if (L === 0) {
      hit = true
      if (kind === 0 && barInPhrase !== 0) hit = hash5(seed, salt, 11, bar, step16) < P.anchor
      if (kind === 1 && lay.drop) hit = hash5(seed, salt, 12, bar, step16) >= lay.drop * chaos * chaos * 4
    } else {
      const r = hash5(seed + kind * 101, salt, L, block, i)
      hit = r < presence * wt
      if (hit && L <= 2) hit = hash5(seed + 5, salt + kind, L, bar, i) >= chaos * 0.3 * (L === 2 ? 1 : 0.5)
      if (!hit && L >= 2) hit = hash5(seed + 9, salt + kind, L, bar, i) < chaos * chaos * 0.3 * wt * presence
    }
    if (hit) {
      const jitter = 1 + (hash5(seed, salt, 77 + kind, bar, i) - 0.5) * 0.4 * (0.3 + chaos)
      return { layer: L, vel: VEL[L] * jitter, block }
    }
  }
  return null
}

const pick = (ids, weights, r) => {
  let tot = 0
  for (const w of weights) tot += w
  let a = r * tot
  for (let k = 0; k < ids.length; k++) { a -= weights[k]; if (a <= 0) return ids[k] }
  return ids[ids.length - 1]
}

const PENTA = [0, 2, 4, 7, 9]
const CLICK_POS = { c1: 0.0, c4: 0.1, c7: 0.15, c8: 0.2, c11: 0.3, c3: 0.4, c12: 0.5, c2: 0.6, c6: 0.7, c5: 0.8, c10: 0.9, c9: 1.0 }
const KICK_ORDER = ['k1', 'k2', 'k3', 'k4', 'k5', 'k6']
const SNARE_MAIN = ['s1', 's3', 's5', 's7']
const SNARE_GHOST = ['s2', 's4', 's8', 's6', 's3']

const mk = (c, o) => {
  const len = o.len * c.dec
  const out = { ...o }
  delete out.len; delete out.g
  out.attack = o.attack ?? 0.0008
  out.decay = len
  out.sustain = 0
  out.release = Math.min(0.02, len * 0.3)
  out.clip = Math.max(1, (len + out.release + 0.005) / c.dur)
  out.gain = o.g * c.vol * c.vel * c.master
  if (o.note !== undefined) out.note = o.note + c.tune
  out.pan = o.pan ?? c.pan
  return out
}
const pe = (semis, dec) => ({ penv: semis, pattack: 0.0008, pdecay: dec, psustain: 0, panchor: 0 })

const KICKS = {
  k1: (c) => [mk(c, { s: 'sine', note: 33, len: 0.42, g: 0.85, cutoff: 520, ...pe(14, 0.05) })],
  k2: (c) => [mk(c, { s: 'sine', note: 36, len: 0.22, g: 0.8, cutoff: 900, ...pe(22, 0.03) }), mk(c, { s: 'white', len: 0.006, g: 0.22, hcutoff: 3200, note: 0, pan: 0.5 })],
  k3: (c) => [mk(c, { s: 'sine', note: 31, len: 0.16, g: 0.9, cutoff: 400, ...pe(4, 0.02) })],
  k4: (c) => [mk(c, { s: 'sine', note: 34, len: 0.2, g: 0.7, cutoff: 800, fmi: 2.5, fmh: 1.5, fmattack: 0.001, fmdecay: 0.06, fmsustain: 0, ...pe(10, 0.04) })],
  k5: (c) => [mk(c, { s: 'triangle', note: 47, len: 0.09, g: 0.75, ...pe(26, 0.025) }), mk(c, { s: 'white', len: 0.01, g: 0.2, bandf: 1800, bandq: 5, note: 0, pan: 0.5 })],
  k6: (c) => [mk(c, { s: 'sine', note: 40, len: 0.3, g: 0.8, cutoff: 280, ...pe(12, 0.06) })],
}
const SNARES = {
  s1: (c) => [mk(c, { s: 'sine', note: 54, len: 0.13, g: 0.42, ...pe(7, 0.04) }), mk(c, { s: 'white', len: 0.17, g: 0.34, bandf: 2800, bandq: 1.3, note: 0 })],
  s2: (c) => [mk(c, { s: 'triangle', note: hz2n(1150), len: 0.045, g: 0.4, ...pe(5, 0.01) }), mk(c, { s: 'triangle', note: hz2n(1730), len: 0.03, g: 0.22 }), mk(c, { s: 'white', len: 0.004, g: 0.3, hcutoff: 5000, note: 0 })],
  s3: (c) => [mk(c, { s: 'sine', note: 51, len: 0.1, g: 0.6, ...pe(20, 0.03) }), mk(c, { s: 'white', len: 0.05, g: 0.15, bandf: 900, bandq: 2, note: 0 })],
  s4: (c) => [mk(c, { s: 'white', len: 0.07, g: 0.5, bandf: 3200, bandq: 5, hcutoff: 800, note: 0 })],
  s5: (c) => [mk(c, { s: 'sine', note: 58, len: 0.11, g: 0.4, fmi: 4.2, fmh: 2.76, fmattack: 0.001, fmdecay: 0.05, fmsustain: 0 }), mk(c, { s: 'white', len: 0.05, g: 0.2, hcutoff: 6000, note: 0 })],
  s6: (c) => [mk(c, { s: 'white', len: 0.14, g: 0.4, cutoff: 9000, hcutoff: 1200, note: 0 })],
  s7: (c) => [mk(c, { s: 'triangle', note: 57, len: 0.15, g: 0.5, ...pe(12, 0.06) }), mk(c, { s: 'white', len: 0.004, g: 0.18, hcutoff: 4000, note: 0 })],
  s8: (c) => [mk(c, { s: 'sine', note: hz2n(2400), len: 0.05, g: 0.3, fmi: 1.5, fmh: 2, fmattack: 0.001, fmdecay: 0.03, fmsustain: 0 }), mk(c, { s: 'white', len: 0.003, g: 0.2, hcutoff: 7000, note: 0 })],
}
const CLICKS = {
  c1: (c) => [mk(c, { s: 'white', len: 0.004, g: 0.35, hcutoff: 9000, note: 0 })],
  c2: (c) => [mk(c, { s: 'sine', note: hz2n(6500 + c.r1 * 3000), len: 0.006, g: 0.3 })],
  c3: (c) => [mk(c, { s: 'square', note: hz2n(900 + c.r1 * 900), len: 0.012, g: 0.18, cutoff: 4500 })],
  c4: (c) => [mk(c, { s: 'white', len: 0.012, g: 0.5, bandf: 1500 + c.r1 * 2000, bandq: 9, note: 0 })],
  c5: (c) => [mk(c, { s: 'sine', note: 84 + Math.floor(c.r1 * 12), len: 0.02, g: 0.25, fmi: 8, fmh: 3.7, fmattack: 0.001, fmdecay: 0.012, fmsustain: 0 })],
  c6: (c) => [mk(c, { s: 'sine', note: 50, len: 0.03, g: 0.25, ...pe(40, 0.015) })],
  c7: (c) => [mk(c, { s: 'crackle', density: 0.5, len: 0.012, g: 0.4, hcutoff: 3000, note: 0 })],
  c8: (c) => [mk(c, { s: 'pink', len: 0.01, g: 0.6, cutoff: 1400, note: 0 })],
  c9: (c) => [mk(c, { s: 'triangle', note: 76 + PENTA[Math.floor(c.r1 * 5)] + 12 * Math.floor(c.r2 * 2), len: 0.05, g: 0.25 })],
  c10: (c) => [mk(c, { s: 'sine', note: 88 + Math.floor(c.r1 * 6), len: 0.025, g: 0.22, fmi: 5, fmh: 5.43, fmattack: 0.001, fmdecay: 0.02, fmsustain: 0 })],
  c11: (c) => [mk(c, { s: 'brown', len: 0.02, g: 0.4, hcutoff: 250, note: 0 })],
  c12: (c) => [mk(c, { s: 'pulse', pw: 0.1, note: 80 + Math.floor(c.r1 * 7), len: 0.02, g: 0.2, cutoff: 6000 })],
}
// Pure per-bar plan shared by the helper and web/idm-drummer-viz.js.
// One entry per 32nd-note step with the decisions the helper used to make
// inline: which family fired, which layer, which voice, velocity, ratchets,
// micro-timing slot and the plain event objects of each sub-hit.
export function planBar(P, bar, v = {}, salt = 0, stepS = 240 / 140 / 32) {
  const eff = clamp(P.dens, 0, 1)
  const wide = P.width
  const gates = [v.k ?? 1, v.s ?? 1, v.c ?? 1]
  const dens = [P.kick, P.snare, P.click]
  const tables = [KICK, SNARE, CLICK]
  const ratMul = v.rat ?? 1
  const steps = []
  for (let i = 0; i < 32; i++) {
    const step16 = i >> 1, half = i & 1
    const hits = []
    for (let kind = 0; kind < 3; kind++) {
      if (gates[kind] <= 0.001 || dens[kind] <= 0.001) continue
      const e = clamp(eff * dens[kind] * gates[kind], 0, 1)
      const hit = decideHit(kind, tables[kind], i, bar, P, e, salt)
      if (!hit) continue
      const L = hit.layer
      const rr = (k) => hash5(P.seed + k, salt, kind * 31 + L, bar, i)
      const ratBase = P.ratchet * (kind === 2 ? 1 : kind === 1 ? (L === 0 ? 0.25 : 0.7) : 0.15) * ratMul
      const rat = half === 0 && rr(1) < ratBase * (0.3 + 0.7 * P.chaos + (((bar % 4) === 3) ? P.fill * 0.5 : 0))
      const n = rat ? 2 + Math.floor(rr(2) * 3) : 1
      const swingSlot = (half === 0 && (step16 & 1)) ? Math.round(P.swing * 3) : 0
      const microSlot = (!rat && rr(3) < P.micro) ? 1 + Math.floor(rr(4) * 3) : 0
      const slot = clamp(swingSlot + microSlot, 0, 3)
      const subs = rat ? n : (slot > 0 ? 4 : 1)
      const dur = stepS / subs
      const blockKey = (period) => (period === 0 ? 0 : Math.floor(bar / period))
      let id
      if (kind === 0) {
        const w = [1, 0.7 * P.kick_var, 0.5 * P.kick_var, 0.6 * P.kick_var, 0.5 * P.kick_var, 0.4 * P.kick_var]
        id = pick(KICK_ORDER, w, hash5(P.seed + 3, salt, L, blockKey(L === 0 ? 4 : L === 1 ? 2 : 1), L === 0 ? 0 : i))
      } else if (kind === 1) {
        const pool = L === 0 ? SNARE_MAIN : SNARE_GHOST
        const w = pool.map((_, k) => (k === 0 ? 1 : 0.8 * P.snare_var))
        id = pick(pool, w, hash5(P.seed + 4, salt, L, blockKey(L === 0 ? 4 : L === 1 ? 2 : 1), L === 0 ? step16 : i))
      } else {
        const ids = Object.keys(CLICK_POS)
        const width = 0.12 + P.click_var * 0.6
        const w = ids.map((k) => Math.exp(-Math.pow((CLICK_POS[k] - P.click_set) / width, 2)))
        id = pick(ids, w, hash5(P.seed + 5, salt, L, bar, i))
      }
      const room = kind === 1 ? P.rev_snare : kind === 2 ? P.rev_click : 0
      const events = []
      for (let s = 0; s < n; s++) {
        const velMul = rat ? (kind === 2 ? 1 - s * 0.18 : 0.75 + s * 0.12) : 1
        const c = {
          vol: P[id + '_vol'],
          tune: P[id + '_tune'] - 12,
          dec: P[id + '_dec'],
          vel: clamp(hit.vel * velMul, 0.05, 1.3),
          master: P.vol,
          dur,
          pan: kind === 0 ? 0.5 : clamp(0.5 + (rr(10 + s) - 0.5) * wide * (kind === 2 ? 1.6 : 0.5), 0, 1),
          r1: rr(20 + s), r2: rr(30 + s),
        }
        const table = kind === 0 ? KICKS : kind === 1 ? SNARES : CLICKS
        let layers = table[id](c)
        if (room > 0.001) layers = layers.map((o) => ({ ...o, room }))
        events.push(layers)
      }
      hits.push({ kind, layer: L, id, vel: hit.vel, block: hit.block, ratchet: rat ? n : 1, slot, subs, dur, events })
    }
    steps.push({ step: i, hits })
  }
  return { bar, steps }
}

export function makeIdmDrummer({ core, mini }) {
  const { pure, stack, fastcat, silence, signal } = core
  const m = mini.m || mini.mini
  const GRID = 32

  const slotPattern = (info, P, v, salt, stepS) => {
    const { hits } = planBar(P, info.bar, v, salt, stepS).steps[info.i]
    const parts = []
    for (const hit of hits) {
      const hs = hit.events.map((evs) => stack(...evs.map((o) => pure(o))))
      let inner
      if (hit.ratchet > 1) inner = fastcat(...hs)
      else if (hit.slot > 0) inner = fastcat(...[0, 1, 2, 3].map((k) => (k === hit.slot ? hs[0] : silence)))
      else inner = hs[0]
      parts.push(inner)
    }
    return parts.length ? stack(...parts) : silence
  }

  const asPat = (o, name, def) => {
    const v = o[name]
    if (v == null) return pure(def)
    if (v && typeof v.fmap === 'function') return v
    return pure(Number(v))
  }

  const idmDrummer = (opts = {}) => {
    const o = opts.vol === undefined && opts.master !== undefined ? { ...opts, vol: opts.master } : opts
    const cps = globalThis.strudelMirror?.repl?.scheduler?.cps
    const bpm = Number(o.bpm) || (cps > 0 ? cps * 240 : 140)
    const stepS = 240 / bpm / GRID
    const keys = {}
    for (const k of Object.keys(DEFAULTS)) keys[k] = asPat(o, k, DEFAULTS[k])
    let acc = signal(() => ({}))
    for (const k of Object.keys(keys)) acc = acc.fmap((x) => (y) => ({ ...x, [k]: y })).appLeft(keys[k])
    const v = { d: 1, k: 1, s: 1, c: 1, chaos: 1, feel_add: 0, rat: 1, salt: Number(o.salt) || 0 }
    const GRIDT = m('1*32').withHap((h) => {
      const b = h.whole.begin.valueOf()
      const bar = Math.floor(b + 1e-9)
      return h.withValue(() => ({ bar, i: Math.round((b - bar) * GRID) }))
    })
    return GRIDT.fmap((info) => (P) => slotPattern(info, P, v, v.salt, stepS)).appLeft(acc).squeezeJoin()
      .roomsize(asPat(o, 'rev_size', DEFAULTS.rev_size))
      .label(String(o.label || 'idm.drums'))
  }
  idmDrummer.defaults = DEFAULTS
  idmDrummer.params = IDM_DRUMMER_PARAMS
  return idmDrummer
}

```

Это тот самый «образцовый» драммер: тот же стиль, тот же контракт, 100 слайдеров,
26 голосов, хитовая логика со слоями и хэшированием. Новый DnB-драммер должен
быть его идейным родственником, но с брейками и режимами DnB / breakcore / gabber.

## 4. Палитра брейков из `tracks/bigbeat/08-dissonant-hang-v4.js`

`movement`, `think`, `eeloil`, `neworleans`, `squib`, `breaks125:0`,
`breaks125:1`, `apache`, `amen` (+ `amencutup` для нарезанных кусков).

Источники сэмплов в треке: `samples('github:yaxu/clean-breaks/main')` и
`samples('github:tidalcycles/Dirt-Samples')`. Их можно использовать и в
драммере.

## 5. Референсы DnB (полные треки, читаются из интернета)

- https://strudex.runyourbiz.dpdns.org/tracks/dnb/dnb-xeno-172.js
- https://strudex.runyourbiz.dpdns.org/tracks/dnb/dnb-neurofunk-174.js
- https://strudex.runyourbiz.dpdns.org/tracks/dnb/goodlooking-drift-168.js
- https://strudex.runyourbiz.dpdns.org/tracks/external/claude_music_files/atmos-dnb-165_2.js

Это Strudel-код целых треков (172 / 174 / 168 / 165 BPM). Использовать их как
ощущение стиля, приёмы нарезки и звуковые сочетания, а не как готовый драммер.

## 6. Что должно получиться

Файл `web/dnb-drummer.js` с экспортами `DNB_DRUMMER_PARAMS` и
`makeDnbDrummer({ core, mini })`.

Ядро - швейцарский нож для DnB-материи:

- **Режимы**: `dnb` и `gabber` (переключатель; breakcore использует gabber-режим).
  DnB: двухтактовые брейки, rolling 16-е, редкие снейры-«backbeat», ghost-snare,
  hat-роллы. Gabber: прямой хардкор-кик (4/4 и 16-е роллы), искажённая бочка,
  снейр-роллы, клэпы, быстрые хэты, короткие хвосты.
- **Брейк-слой**: несколько «нарезок» брейков с чуть отличающимися ритмами
  (выбор брейка, альтернативный срез, вероятностные перестановки, reverse,
  pitch/stretch), плюс перкуссия и хэты.
- **Разные ручки насыщенности**: общий `dens` и отдельные плотности кика,
  снейра, хэтов, брейка, перкуссии.
- **Мюты партий**: отдельные mute-слайдеры (kick / snare / hat / break / perc).
  Переключатель `muteMode`: `0` - сразу, `1` - со следующего такта.
  Для «со следующего такта» каждое значение мьюта фиксируется на границе такта
  (можно опрашивать сам паттерн слайдера в момент `bar`, как это делает
  `rings` с `cv`-паттерном), чтобы переключение в середине такта применялось
  только со следующего.
- **`fat`**: макрос «самый жир» - поднимает гейны, добавляет слой/овературы,
  дисторшн/сатурацию и длину хвостов (но не клиппит: выход держать ≤ -1 dBFS).
- **`seed`**, `swing`, `fill`, акценты - в духе IDM Drummer.

Желательно также:

- `tools/dnb-drummer.test.mjs` - юнит-тесты на чистый `planBar` (детерминизм,
  число шагов, режимы, мюты, `fat`, нулевая громкость).
- Чистый экспорт `planBar(P, bar)` из `web/dnb-drummer.js`, чтобы будущая
  визуализация могла рисовать ровно то, что играет хелпер (как у IDM Drummer).

## 7. Ограничения и проверки

Код должен проходить (опиши, как проверить):

- `node --check web/dnb-drummer.js`;
- `npm run verify -- <check-трек>`, `npm run arc -- <check-трек>`,
  `npm run gains -- ...`, `npm run cpu -- ...` - без ошибок;
- `npm run render -- <check-трек> 0 8 out.wav` - peak ≤ -1 dBFS, 0 клипов;
- `npm run test:helpers` - тесты зелёные.

Верни полный файл `web/dnb-drummer.js` (и, если сделаешь, тест), без заглушек
и с полными импортами.
