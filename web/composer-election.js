// Composer election — who leads the harmony, and in which key.
//
// The source of truth for election metadata is `COMPOSER_HINTS` in
// `composer-model.js` (tier + priority per helper). This module turns it into
// an order-independent decision:
//
//   tier 1  chord / harmony engines  (Akkord, Aether, Sakamoto, Minimalist, …)
//   tier 2  root / key providers     (Techno Riff, Hakken, Morph Table, …)
//   tier 3  follow-only receivers    (Jazz Bass, Gabber, Psy, …)
//   tier 0  sound only               (drum machines, textures)
//
// Election reads the track source instead of the construction order, so it
// does not matter whether Aether Pads is on line 12 or line 200: adding a
// tier-1 machine immediately makes it the leader, adding a simple composer to
// an empty track makes it the leader, and adding a more serious machine later
// hands leadership over while the session key is preserved.

import { COMPOSER_HINTS } from './composer-model.js'
import { detectKey, parseKeyText, readTrackSource, canonicalMode } from './key-detect.js'
import { readActiveHarmony, roleName, mod12 } from './harmony-bus.js'
import { readExplicitKey, readStickyKey, leaderOverrideKey } from './session-key.js'

const CALL_RE = /^[ \t]*(?:\$[ \t]*:[ \t]*)?([A-Za-z_]\w*)[ \t]*\(/
const ROLE_RE = /harmonyRole\s*:\s*(?:slider\s*\(\s*)?([0-3])\b/

// Balanced-paren text of the call starting on line `i` (returns [text, nextLine]).
function callBlock(lines, i, openCol) {
  let depth = 0
  let quote = null
  let started = false
  let out = ''
  let j = i
  for (; j < lines.length; j++) {
    const L = lines[j]
    let k = j === i ? openCol : 0
    for (; k < L.length; k++) {
      const c = L[k]
      if (quote) {
        if (c === '\\') { k++; continue }
        if (c === quote) quote = null
        continue
      }
      if (c === "'" || c === '"' || c === '`') { quote = c; continue }
      if (c === '/' && L[k + 1] === '/') break
      if (c === '(') { depth++; started = true }
      else if (c === ')') {
        depth--
        if (started && depth === 0) break
      }
    }
    out += L + '\n'
    if (started && depth === 0) { j++; break }
  }
  return [out, j]
}

// Every registered helper call present in the source, with its live role.
export function scanComposerCalls(src) {
  const lines = String(src || '').split('\n')
  const found = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const m = CALL_RE.exec(line)
    if (!m) { i++; continue }
    const call = m[1]
    const hint = COMPOSER_HINTS[call]
    if (!hint) { i++; continue }
    const openCol = line.indexOf('(', m[0].length - 1)
    const [block, next] = callBlock(lines, i, openCol)
    const rm = ROLE_RE.exec(block)
    const role = rm
      ? roleName(Number(rm[1]))
      : (hint.canLead ? 'auto' : 'follow')
    found.push({ call, role, index: found.length })
    i = next
  }
  return found
}

// Winner of the election among the calls present in the source.
// Returns `{ call, role, solo }`; `solo: true` means the source does not
// mention `selfCall` at all (unit tests / programmatic use), and callers fall
// back to the legacy "no leader on the bus" rule.
export function electLeader({ selfCall, selfRole = 'auto', src } = {}) {
  const source = src == null ? readTrackSource() : String(src)
  const list = scanComposerCalls(source)
  if (selfCall && !list.some((c) => c.call === selfCall)) {
    return { call: selfCall, role: roleName(selfRole), solo: true }
  }
  const cand = list.filter((c) => {
    const h = COMPOSER_HINTS[c.call]
    return h && h.canLead && h.tier >= 1 && h.tier <= 2 && (c.role === 'lead' || c.role === 'auto')
  })
  if (!cand.length) return null
  const explicit = cand.filter((c) => c.role === 'lead')
  const pool = explicit.length ? explicit : cand
  pool.sort((a, b) => (COMPOSER_HINTS[a.call].tier - COMPOSER_HINTS[b.call].tier)
    || (COMPOSER_HINTS[a.call].priority - COMPOSER_HINTS[b.call].priority)
    || (a.index - b.index))
  return pool[0]
}

// Should this instance publish its own harmony right now?
export function shouldLead({ selfCall, role, hasLeader = false, soloLead = false, src } = {}) {
  const r = roleName(role)
  if (r === 'lead') return true
  if (r !== 'auto') return false
  const win = electLeader({ selfCall, selfRole: r, src })
  if (!win) return false
  if (win.solo) {
    const h = COMPOSER_HINTS[selfCall]
    return !hasLeader && !!h && (soloLead || h.tier === 1)
  }
  return win.call === selfCall
}

// Key for a machine that follows the session (explicit UI key > bus leader >
// sticky session key > key detected from the track source).
export function resolveMachineKey({ time = 0, depth = 'key' } = {}) {
  const ex = readExplicitKey()
  if (ex) return ex
  const st = readActiveHarmony(time)
  if (st && st.key && Number.isFinite(Number(st.key.root))) {
    const useChord = (depth === 'root' || depth === 'chord')
      && st.chord && Number.isFinite(Number(st.chord.root))
    return { root: mod12(useChord ? st.chord.root : st.key.root), mode: canonicalMode(st.key.mode || 'aeolian') }
  }
  const sticky = readStickyKey()
  if (sticky) return { root: sticky.root, mode: sticky.mode }
  const d = detectKey(readTrackSource())
  return d ? { root: mod12(d.root), mode: canonicalMode(d.mode) } : null
}

// Key override for a machine that is (or is about to be) the leader: an
// explicit key option in the code wins, then the UI key, then the key the
// previous leader left in the session (tonality is preserved across a
// leadership handover). Returns null when the leader should keep its own
// Root/Scale sliders.
export function resolveLeaderKey(call, explicitText) {
  const parsed = typeof explicitText === 'string' ? parseKeyText(explicitText) : null
  if (parsed) return parsed
  return leaderOverrideKey(call)
}

// Human-readable leader line for the COMPOSER popup.
export function leaderLine(src) {
  const win = electLeader({ src })
  if (!win || win.solo) return ''
  const h = COMPOSER_HINTS[win.call]
  return h ? h.title : win.call
}
