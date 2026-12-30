// Compatibility re-export: the brains moved to web/brain-registry.js so any
// complex instrument can share them. Kept so existing imports keep working.

export {
  ARP_SCALES,
  BRAIN_DEFAULTS,
  BRAIN_IDS,
  BRAIN_LABELS,
  BRAIN_OPTIONS,
  BRAIN_PARAMS,
  DEFAULT_BRAIN,
  LISTEN_OWNER_IDS,
  LISTEN_OWNER_OPTIONS,
  ROOT_LABELS,
  brainEvents,
  brainHarmony,
  brainIdOf,
  brainParamsFor,
  brainPlan,
  planArpBar,
  planBrain,
  planJazzPadBar,
  planJazzSoloBar,
  planRiffBar,
} from './brain-registry.js';
