// Reusable click grid: one lane per value, one column per step.
// Data is a plain string, one char per step ('.' = rest). No instrument logic here.
const CSS = `.sg table{width:100%;table-layout:fixed;border-collapse:collapse}.sg td{height:12px;border:1px solid #30333a;cursor:pointer;padding:0}
.sg th{width:24px;font:9px monospace;font-weight:400;padding:0}.sg td.b{border-left:2px solid #777}.sg td.on{background:#e8a13a}.sg td.now{box-shadow:inset 0 0 0 1px #fff}
.sg button{font:11px monospace;background:#24262c;color:#ddd;border:1px solid #444;border-radius:3px;margin:2px 3px 2px 0}`
let clip = null

export function createStepGrid({ lanes, steps = 32, get, set, buttons = [] }) {
  const el = document.createElement('div')
  el.className = 'sg'
  const hist = []
  let head = -1
  const read = () => (get() || '').padEnd(steps, '.').slice(0, steps)
  const write = (v) => { hist.push(read()); set(v); draw() }
  const random = () => Array.from({ length: steps }, (_, i) => (Math.random() < (i % 4 > 1 ? 0.3 : 0.08) ? lanes[Math.floor(Math.random() * lanes.length)].ch : '.')).join('')
  const actions = [
    ['Clear', () => write('.'.repeat(steps))],
    ['Random', () => write(random())],
    ['<', () => write(read().slice(1) + read()[0])],
    ['>', () => write(read().slice(-1) + read().slice(0, -1))],
    ['Copy', () => { clip = read() }],
    ['Paste', () => { if (clip) write(clip.padEnd(steps, '.').slice(0, steps)) }],
    ['Undo', () => { if (hist.length) { set(hist.pop()); draw() } }],
    ...buttons.map(([name, make]) => [name, () => write(make())]),
  ]
  function draw() {
    const data = read()
    const rows = [...lanes].reverse().map((l) => `<tr><th>${l.label}</th>${Array.from(data, (c, i) =>
      `<td data-i="${i}" data-c="${l.ch}" class="${i % 4 ? '' : 'b'} ${c === l.ch ? 'on' : ''} ${i === head ? 'now' : ''}"></td>`).join('')}</tr>`).join('')
    el.innerHTML = `<style>${CSS}</style>${actions.map(([n], k) => `<button data-a="${k}">${n.replace('<', '&lt;').replace('>', '&gt;')}</button>`).join('')}<table>${rows}</table>`
  }
  el.addEventListener('click', (ev) => {
    const d = ev.target.dataset
    if (d.a != null) return actions[+d.a][1]()
    if (d.i == null) return
    const s = read().split('')
    s[+d.i] = s[+d.i] === d.c ? '.' : d.c
    write(s.join(''))
  })
  const playhead = (i) => {
    if (i === head) return
    head = i
    for (const td of el.querySelectorAll('td')) td.classList.toggle('now', +td.dataset.i === head)
  }
  draw()
  return { el, draw, playhead }
}
