// Slice grid editor for CHOPPER, mounted in TONE. Edits are live and saved into the track code.
import { BREAKS, parseSets, formatSets, defaultSets, urlKey } from './chopper.js'

const CSS = `.chp{width:100%;font:11px monospace}.chp .r{display:flex;flex-wrap:wrap;gap:3px;margin:4px 0}
.chp button,.chp select,.chp input{font:inherit;background:#24262c;color:#ddd;border:1px solid #444;border-radius:3px}
.chp input{flex:1;min-width:0}.chp button.on{background:#e8a13a;color:#111}
.chp table{width:100%;table-layout:fixed;border-collapse:collapse}.chp td{height:11px;border:1px solid #30333a;cursor:pointer;padding:0;text-align:center;overflow:hidden}
.chp th{width:18px;font-weight:400;font-size:9px;padding:0}.chp td.b{border-left:2px solid #777}.chp td.on{background:#e8a13a;color:#111}.chp td.on.rv{background:#5ab4e8}`

export function createChopperViz({ getCode, replaceCode, controls, label = 'chopper.machine' }) {
  const el = document.createElement('div')
  el.className = 'chp'
  const field = (k) => new RegExp(`(chopper\\(\\{[\\s\\S]*?\\b${k}:\\s*')([^'\\n]*)'`)
  const read = (k) => field(k).exec(getCode())?.[2]
  const state = () => ((globalThis.__chopper ||= {})[label] ||= { sets: read('sets') || defaultSets(), url: read('url') || '' })
  const hist = []
  let cur = 0, seen = null
  const write = (k, value) => {
    state()[k] = value
    const m = field(k).exec(getCode())
    if (m) replaceCode(m.index + m[1].length, m.index + m[1].length + m[2].length, value)
  }
  const save = (data) => { hist.push(state().sets); write('sets', formatSets(data)); draw() }
  const wave = document.createElement('canvas')
  wave.width = 800; wave.height = 70
  wave.style.cssText = 'width:100%;height:56px;background:#1b1d22;cursor:pointer;display:block'
  const cache = new Map()
  let ac = null, buf = null, url = '', node = null
  // pool URLs come from the samples() lines in the track: am_name: ['path'] }, 'base'
  const breakUrl = () => {
    const name = BREAKS[Math.round(controls().brk) - 1]
    if (!name) return state().url
    const m = new RegExp(`am_${name}:\\s*\\[?\\s*'([^']+)'[\\s\\S]*?\\}\\s*,\\s*'([^']+)'`).exec(getCode())
    if (!m) return ''
    return m[2].replace(/^github:([^/]+)\/([^/]+).*/, 'https://raw.githubusercontent.com/$1/$2/main/') + m[1]
  }
  const paint = () => {
    const g = wave.getContext('2d'), { ns } = parseSets(state().sets)
    g.clearRect(0, 0, 800, 70)
    g.font = '10px monospace'
    if (buf) {
      const d = buf.getChannelData(0), k = d.length / 800
      g.fillStyle = '#8a9'
      for (let x = 0; x < 800; x++) {
        let peak = 0
        for (let j = Math.floor(x * k); j < (x + 1) * k; j += 4) peak = Math.max(peak, Math.abs(d[j] || 0))
        g.fillRect(x, 35 - peak * 33, 1, peak * 66 + 1)
      }
    } else { g.fillStyle = '#888'; g.fillText(url ? 'loading / cannot load: ' + url.slice(-60) : 'no break', 8, 38) }
    g.fillStyle = '#e8a13a'
    for (let i = 0; i < ns; i++) { g.fillRect((i * 800) / ns, 0, 1, 70); g.fillText(i + 1, (i * 800) / ns + 2, 10) }
  }
  const load = async () => {
    const next = breakUrl()
    if (next === url) return
    url = next; buf = null; paint()
    if (!url) return
    try {
      ac ||= new AudioContext()
      if (!cache.has(url)) cache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer() }).then((a) => ac.decodeAudioData(a)))
      const got = await cache.get(url)
      if (next === url) { buf = got; paint() }
    } catch (err) { cache.delete(next); console.warn('[chopper] waveform', err) }
  }
  wave.addEventListener('click', (ev) => {
    if (!buf) return
    const { ns } = parseSets(state().sets), r = wave.getBoundingClientRect()
    const i = Math.min(ns - 1, Math.floor(((ev.clientX - r.left) / r.width) * ns)), len = buf.duration / ns
    ac.resume(); node?.stop()
    node = ac.createBufferSource(); node.buffer = buf; node.connect(ac.destination)
    node.start(0, i * len, len)
  })
  const draw = () => {
    const { ns, sets } = parseSets(state().sets)
    cur = Math.min(cur, sets.length - 1)
    const p = sets[cur], nt = p.length
    const btn = (a, text, on) => `<button data-a="${a}" class="${on ? 'on' : ''}">${text}</button>`
    const sel = (k, list, v) => `<select data-k="${k}">${list.map((x) => `<option value="${x}" ${x === v ? 'selected' : ''}>${x} ${k}</option>`).join('')}</select>`
    const row = (name, fn) => `<tr><th>${name}</th>${p.map((x, t) => fn(x, t % 4 ? '' : 'b', t)).join('')}</tr>`
    let rows = ''
    for (let s = ns - 1; s >= 0; s--) rows += row(s + 1, (x, c, t) => `<td class="${c} ${x.s === s && !x.m ? 'on' : ''} ${x.r ? 'rv' : ''}" data-t="${t}" data-s="${s}"></td>`)
    for (const [k, name, show] of [['r', 'rv', (x) => (x.r ? '&lt;' : '')], ['n', 'x', (x) => (x.n > 1 ? x.n : '')], ['m', 'mt', (x) => (x.m ? '-' : '')]])
      rows += row(name, (x, c, t) => `<td class="${c}" data-t="${t}" data-f="${k}">${show(x)}</td>`)
    el.innerHTML = `<style>${CSS}</style><div class="r">${sets.map((_, i) => btn('set' + i, i + 1, i === cur)).join('')}${btn('add', '+')}${btn('del', '-')}${sel('slices', [8, 16, 32], ns)}${sel('steps', [8, 16, 32], nt)}</div>
<div class="r">${btn('straight', 'Straight')}${btn('rand', 'Random')}${btn('rev', '+Rev')}${btn('roll', '+Roll')}${btn('hole', '+Hole')}${btn('undo', 'Undo')}</div>
<table>${rows}</table><div class="r"><input data-k="url" placeholder="break URL (set break = URL)"></div>`
    el.querySelector('input').value = state().url
    el.querySelector('table').before(wave)
    paint()
  }
  el.addEventListener('click', (ev) => {
    const d = ev.target.dataset, data = parseSets(state().sets)
    let p = data.sets[cur]
    if (d.t != null) {
      const x = p[d.t]
      if (d.s != null) { if (x.s === +d.s && !x.m) x.m = 1; else { x.s = +d.s; x.m = 0 } }
      else x[d.f] = d.f === 'n' ? (x.n % 4) + 1 : 1 - x[d.f]
      return save(data)
    }
    const a = d.a
    if (!a) return
    if (a.startsWith('set')) { cur = +a.slice(3); return draw() }
    if (a === 'undo') { if (hist.length) write('sets', hist.pop()); return draw() }
    const flat = (n) => Array.from({ length: n }, (_, i) => ({ s: Math.floor((i * data.ns) / n), r: 0, n: 1, m: 0 }))
    const R = Math.random
    if (a === 'add' && data.sets.length < 16) { data.sets.push(p.map((x) => ({ ...x }))); cur = data.sets.length - 1; return save(data) }
    if (a === 'del' && data.sets.length > 1) { data.sets.splice(cur, 1); return save(data) }
    if (a === 'straight') data.sets[cur] = flat(p.length)
    if (a === 'rand') data.sets[cur] = flat(p.length).map((x, i) => ({ s: R() < 0.4 ? Math.floor(R() * data.ns) : x.s, r: i % 4 && R() < 0.1 ? 1 : 0, n: R() < 0.1 ? 2 : 1, m: 0 }))
    for (const x of p) if (R() < 0.15) { if (a === 'rev') x.r = 1; if (a === 'roll') x.n = 2 + Math.floor(R() * 3); if (a === 'hole') x.m = 1 }
    save(data)
  })
  el.addEventListener('change', (ev) => {
    const k = ev.target.dataset.k, v = ev.target.value
    if (k === 'url') { const url = v.trim().replace(/['\\\n]/g, ''); write('url', url); if (url) urlKey(url); return }
    const data = parseSets(state().sets)
    if (k === 'slices') data.ns = +v
    if (k === 'steps') data.sets = data.sets.map((p) => Array.from({ length: +v }, (_, i) => ({ ...p[i % p.length] })))
    save(data)
  })
  draw()
  load()
  // the view follows the set slider when it moves
  const timer = setInterval(() => {
    load()
    const s = Math.round(controls().set)
    if (s !== seen) { seen = s; cur = Math.max(0, s - 1); draw() }
  }, 150)
  return { el, destroy: () => { clearInterval(timer); ac?.close() } }
}
