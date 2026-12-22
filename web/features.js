// Panel feature flags.
//
// Local hosts run in DEV: every feature is on. Any other host is PROD.
// To ship a dev-only feature to production, add its key to PROD_FEATURES
// (one line) — no build step, no other change:
//
//   const PROD_FEATURES = new Set(['phraseEditor'])
//   const PROD_FEATURES = new Set(['phraseEditor', 'sectionDetails', 'drumEditor'])
//
(() => {
  const PROD_FEATURES = new Set([
    // 'phraseEditor',
    // 'sectionDetails',
  ])
  const host = String(location.hostname || '').toLowerCase()
  const local = !host
    || host === 'localhost'
    || host === '127.0.0.1'
    || host === '::1'
    || host === '0.0.0.0'
    || host.endsWith('.local')
    || /^10\./.test(host)
    || /^192\.168\./.test(host)
    || /^172\.(1[6-9]|2\d|3[01])\./.test(host)

  const feature = (name) => local || PROD_FEATURES.has(name)
  const mode = local ? 'dev' : 'prod'

  window.PANEL_MODE = mode
  window.PANEL_FEATURES = {
    mode,
    prod: [...PROD_FEATURES],
    devOnly: ['phraseEditor', 'sectionDetails', 'drumEditor', 'player', 'formEditor'],
  }
  window.panelFeature = feature

  const root = document.documentElement
  root.dataset.mode = mode
  root.classList.toggle('feat-phrase', feature('phraseEditor'))
  root.classList.toggle('feat-section', feature('sectionDetails'))
  root.classList.toggle('feat-drums', feature('drumEditor'))
  root.classList.toggle('feat-form', feature('formEditor'))
  root.classList.toggle('feat-player', feature('player'))
})()
