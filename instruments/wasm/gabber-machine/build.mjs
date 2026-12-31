// zig cc: see build.sh in this folder. Embeds wasm + worklet into one module.
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
const at = (p) => fileURLToPath(new URL(p, import.meta.url))
const out = fs.readFileSync(at('main.js'), 'utf8')
  .replace('__WASM__', () => fs.readFileSync(at('gm.wasm')).toString('base64'))
  .replace('__WORKLET__', () => JSON.stringify(fs.readFileSync(at('worklet.js'), 'utf8')))
fs.writeFileSync(at(process.argv[2] || '../../../web/gabber-machine.js'), out)
