// Per-instrument control skins for volumetric (3d) TONE faces.
//
// A skin is a declarative descriptor. The knob *mechanics* (pointer drag,
// wheel stepper, keyboard, dblclick reset, quantization) stay shared in
// round-knob.js; a skin only swaps which design draws a knob vs a switch and
// how the surrounding panel looks. Registering a new synth look is one object
// here plus (optionally) CSS for its design classes.
//
// Descriptor fields (all optional):
//   knob         design id for continuous rotary knobs
//   switch       design id for stepped / option rotary switches
//   key          design id for boolean toggle keys (reserved for switch skins)
//   logo         front-panel wordmark text
//   panel        panel theme id -> CSS class `skin-<id>` on the .rows face
//   panelColor   panel background (CSS var --skin-panel)
//   accentColor  indicator / accent (CSS var --skin-accent)
//   labelColor   label ink (CSS var --skin-label)
//   sliderAxis   'vertical' | 'horizontal' (declared for slider skins)
//   sliderDesign design id for sliders (declared for slider skins)
//
// An instrument gets a skin by (in priority order):
//   1. `const UI = { skins: { '<group>.<inst>': '<skinId>', ... } }` in the track
//   2. the rig oscillator's preset via PRESET_SKINS
//   3. a label/inst keyword match via SKINS[].match

export const SKINS = {
  roland303: {
    label: 'Roland TB-303',
    match: /\b(acid\s*303|tb[\s-]*303|roland\s*303)\b/i,
    knob: 'roland-tk',
    switch: 'roland-sel',
    key: 'roland-key',
    logo: 'TB-303',
    panel: 'roland303',
    panelColor: '#1c1d20',
    accentColor: '#e8492a',
    labelColor: '#e4e5e7',
    sliderAxis: 'vertical',
    sliderDesign: 'roland303',
  },
};

// RIG_PRESETS key -> skin id. Every oscillator built from this preset inherits
// the skin automatically, no per-track opt-in needed.
export const PRESET_SKINS = {
  acid303: 'roland303',
};

export function skinById(id) {
  return id && typeof id === 'object' ? id : (SKINS[id] || null);
}

// Resolve the skin for a TONE card key (`<group>.<inst>`).
export function resolveSkin(key, { rigModel, uiSkins, labels } = {}) {
  const explicit = uiSkins?.[key];
  if (explicit) {
    const hit = skinById(explicit);
    if (hit) return { id: explicit, ...hit };
  }
  if (rigModel && key?.startsWith('rig.')) {
    const inst = key.slice(4);
    const osc = (rigModel.oscillators || []).find((o) => o.id === inst);
    const skinId = osc && PRESET_SKINS[osc.preset];
    if (skinId) return { id: skinId, ...SKINS[skinId] };
  }
  const text = `${labels?.[key] || ''} ${key || ''}`;
  for (const [id, skin] of Object.entries(SKINS)) {
    if (skin.match?.test(text)) return { id, ...skin };
  }
  return null;
}
