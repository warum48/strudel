// Voice kit registry — the single source of truth for playable oscillators.
// A kit supplies its DSP source/impl, its own parameter manifest and a
// play(note, params, ctx) -> Pattern | event function. Riff generators, the
// panel voice selector and future instruments consume kits from here.

import { stock } from './stock.js'
import { acid303 } from './acid303.js'
import { bia } from './bia.js'
import { fm6 } from './fm6.js'
import { acid303w } from './acid303w.js'

export const VOICE_KITS = [stock, acid303, bia, fm6, acid303w]

export const VOICE_KIT_MAP = Object.fromEntries(VOICE_KITS.map((k) => [k.id, k]))

export function voiceKit(id) {
  return VOICE_KIT_MAP[id] || null
}

export function registerVoiceKit(kit) {
  if (!kit || typeof kit.id !== 'string' || !kit.id) return false
  if (VOICE_KIT_MAP[kit.id]) return false
  if (typeof kit.play !== 'function') return false
  VOICE_KITS.push(kit)
  VOICE_KIT_MAP[kit.id] = kit
  return true
}

export function voiceDefaults(kit) {
  const out = {}
  for (const p of kit?.params || []) out[p.key] = p.def
  return out
}
