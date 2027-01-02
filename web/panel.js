// Panel + REAL editor. Left: MIXER (volumes only), middle: TONE (everything
// else, collapsible groups), right: the same CodeMirror strudel.cc runs.
//
// How it is put together (and why exactly like this):
//
// 1. EDITOR is `@strudel/codemirror` (StrudelMirror), the very package strudel.cc
//    is built from. It builds the repl, draws widgets and evals on its own. The
//    panel keeps no copy of the code: it looks at the same document.
//
// 2. KNOBS are a remote control for the real widgets. Move a knob → the panel does
//    exactly what a widget under your finger does: changes the number in the
//    document and posts `{type:'cm-slider', id, value}`. Two consequences: sound
//    changes immediately (no restart) and the code never lies. And back: drag a
//    widget in the editor and the knob follows.
//
// 3. THE TREE IS THE LAYOUT. The track declares its sliders inside
//    `const instruments = { drums: { kick: { name: 'Kick', vol: slider(...) } } }`.
//    We parse that literal out of the document (see scanSliders) and get
//    group → instrument → param for free, plus the display names from `name:`.
//    Hence:
//      * `vol` of any instrument → left column (MIXER);
//      * every other param → middle column (TONE), inside two collapsible
//        levels (group, instrument);
//      * top-level `verb` / `duck` → the Global block above the mixer, together
//        with the panel's own master gain (`#out`, after the engine);
//      * any top-level slider with min 0 and step 1 → the switch panel between
//        Global and the mixer (mode / harmony / acidMode …), button captions
//        from the track's `// @switches` line.
//    No hand-written name tables: add a key to the tree and it shows up in the
//    right column, with its own label, by itself.
//
// 4. sliderWithID is OURS. The transpiler rewrites `slider(...)` into
//    `sliderWithID(id, value, min, max)`. The stock one lives in
//    @strudel/codemirror and returns `ref` from another @strudel/core instance
//    (esm.sh loads packages separately) — the pattern does not understand such a
//    ref and audio dies with `t is not a function`. So we take `ref` from the same
//    core the pattern uses and keep the values ourselves.
//
// 5. MASTER CHAIN is real BiquadFilters on the master: the engine output
//    (`output.destinationGain`) is disconnected from the speakers and routed into
//    our chain low → mid → high → master gain → analyser → speakers. The EQ knobs
//    are hidden on desktop and shown at the bottom of the mobile stack.

// Локальный бандл (см. tools/build-vendor.mjs): один инстанс core для паттернов,
// codemirror и draw; никаких esm.sh в рантайме.
import { initPhraseEditor, scanPhrases } from '/web/phrase.js';
import { initDrumEditor } from '/web/drums.js';
import { DRUM_GROUP } from '/web/drum-model.js';
import { initRigEditor, refreshRigEditor, openHybridSection, selectSection as selectRigSection, addRigAutomationLane, writeRigAutomation } from '/web/rig-ui.js';
import { initPercPanel, refreshPercPanel } from '/web/perc-ui.js';
import { parseRig, RIG_PRESETS, rigAutomationLanes, rigParamTargets } from '/web/rig-model.js';
import { parseHybrid } from '/web/hybrid-model.js';
import { initSectionEditor, openSectionEditor, syncSectionEditor } from '/web/section.js';
import { initAppMenu, openAppMenu } from '/web/menu.js';
import { initComposer, refreshComposer } from '/web/composer.js';
import { leaderLine } from '/web/composer-election.js';
import { readExplicitKey, readStickyKey, setExplicitKey, resetSessionKey } from '/web/session-key.js';
import { buildComposerGraph } from '/web/composer-model.js';
import { initWavExport } from '/web/wav-export.js';
import { initSavedTracks } from '/web/saved-tracks.js';
import { initShare, readSharedCode } from '/web/share.js';
import { initExternalInstruments, buildExternalInstrumentBlock } from '/web/external-instruments.js';
import { initWasmRack, bindWasmAudio } from '/web/wasm-rack.js';
import { initWasmSfx, bindWasmSfxAudio, prepareWasmSfxOffline, sfxOrbitFor, refreshSfxUi, syncTrackSfx, applySfxAutomationAt, syncSfxTempo } from '/web/wasm-sfx.js';
import { introTrackOrder } from '/web/intro.js';
import { parseArrangeTrack } from '/web/arrange-parse.js';
import { scanPatternSources, scanInlinePatterns } from '/web/pattern-sources.js';
import { attachRoundKnob } from '/web/round-knob.js';
import { resolveSkin } from '/web/knob-skins.js';
import { kindIndex, paramKind } from '/web/param-kinds.js';
import { paramHint } from '/web/param-hints.js';
import { buildParamLayout, normalizeParamMeta } from '/web/param-groups.js';
import { BRAIN_IDS } from '/web/brain-registry.js';
import {
  deletePreset as deleteFm6Preset,
  libraryPresetMap,
  loadFm6Library,
  mergeLibraries as mergeFm6Libraries,
  parseLibraryJSON as parseFm6LibraryJSON,
  saveFm6Library,
  savePreset as saveFm6Preset,
  serializeLibrary as serializeFm6Library,
  snapshotFromValues as fm6SnapshotFromValues,
  stockPresetMap,
} from '/web/fm6-presets.js';
import { createGrainViz } from '/web/grain-viz.js';
import { createRiffViz } from '/web/riff-viz.js';
import { createPadsViz } from '/web/pads-viz.js';
import { createGridsViz } from '/web/grids-viz.js';
import { createBenjolinViz } from '/web/benjolin-viz.js';
import { createRingsViz } from '/web/rings-viz.js';
import { createMarblesViz } from '/web/marbles-viz.js';
import { createPsyViz } from '/web/psy-viz.js';
import { createInsectsViz } from '/web/insects-viz.js';
import { createGabberViz } from '/web/gabber-machine-viz.js';
import { createIdmDrummerViz } from '/web/idm-drummer-viz.js';
import { createBaliDrummerViz } from '/web/bali-drummer-viz.js';
import { createKhmerDrummerViz } from '/web/khmer-drummer-viz.js';
import { createKoreanDrummerViz } from '/web/korean-drummer-viz.js';
import { createEweDrummerViz } from '/web/ewe-drummer-viz.js';
import { createThaiDrummerViz } from '/web/thai-drummer-viz.js';
import { createHakkenViz } from '/web/hakken-viz.js';
import { createAkkordViz } from '/web/akkord-viz.js';
import { createMinimalistViz } from '/web/minimalist-viz.js';
import { createChopperViz } from '/web/chopper-viz.js';
import { createAmonViz } from '/web/amon-viz.js';
import { createDnbDrummerViz } from '/web/dnb-drummer-viz.js';
import { createJungleDrummerViz } from '/web/jungle-drummer-viz.js';
import { attachFlyoutControl, beginFlyoutRender, collapseAllFlyouts, endFlyoutRender, expandAllFlyouts, getFlyoutPrefs, resetFlyouts, setFlyoutScope } from '/web/flyout.js';
import { $, cap, clamp, clamp01, EPS } from '/web/dom.js';
import { closeButtonHTML, confirmAction } from '/web/ui-kit.js';
import { clearBuses, listBuses, readBus } from '/web/cv-bus.js';
import { readHarmonyState, readHarmonyLeader, readActiveHarmony, roleName, ROLE_OPTIONS, mod12, publishTrackHarmony, parseTrackHarmony, normalizeTrackHarmony, trackHarmonyAt, isTrackHarmonyStale, stripTrailingHarmony } from '/web/harmony-bus.js';

const V = await import('/web/vendor/strudel.js');
const cm = V.cm;
const core = V.core;
const mini = V.mini;
const tonal = V.tonal;
const wa = V.wa;
// Encapsulated complex instruments available to every track in eval scope.
let windchimes = null;
try {
  const { makeWindchimes } = await import('/web/windchimes.js');
  windchimes = makeWindchimes({ core, mini });
} catch (err) {
  console.warn('[windchimes] setup failed', err);
}
let idmDrummer = null;
try {
  const { makeIdmDrummer } = await import('/web/idm-drummer.js');
  idmDrummer = makeIdmDrummer({ core, mini });
} catch (err) {
  console.warn('[idmDrummer] setup failed', err);
}
let baliDrummer = null;
try {
  const { makeBaliDrummer } = await import('/web/bali-drummer.js');
  baliDrummer = makeBaliDrummer({ core, mini });
} catch (err) {
  console.warn('[baliDrummer] setup failed', err);
}
let khmerDrummer = null;
try {
  const { makeKhmerDrummer } = await import('/web/khmer-drummer.js');
  khmerDrummer = makeKhmerDrummer({ core, mini });
} catch (err) {
  console.warn('[khmerDrummer] setup failed', err);
}
let koreanDrummer = null;
try {
  const { makeKoreanDrummer } = await import('/web/korean-drummer.js');
  koreanDrummer = makeKoreanDrummer({ core, mini });
} catch (err) {
  console.warn('[koreanDrummer] setup failed', err);
}
let eweDrummer = null;
try {
  const { makeEweDrummer } = await import('/web/ewe-drummer.js');
  eweDrummer = makeEweDrummer({ core, mini });
} catch (err) {
  console.warn('[eweDrummer] setup failed', err);
}
let thaiDrummer = null;
try {
  const { makeThaiDrummer } = await import('/web/thai-drummer.js');
  thaiDrummer = makeThaiDrummer({ core, mini });
} catch (err) {
  console.warn('[thaiDrummer] setup failed', err);
}
let dnbDrummer = null;
try {
  const { makeDnbDrummer } = await import('/web/dnb-drummer.js');
  dnbDrummer = makeDnbDrummer({ core, mini });
} catch (err) {
  console.warn('[dnbDrummer] setup failed', err);
}
let jungleDrummer = null;
try {
  const { makeJungleDrummer } = await import('/web/jungle-drummer.js');
  jungleDrummer = makeJungleDrummer({ core, mini });
} catch (err) {
  console.warn('[jungleDrummer] setup failed', err);
}
let breaksDrummer = null;
try {
  const { makeBreaksDrummer } = await import('/web/breaks-drummer.js');
  breaksDrummer = makeBreaksDrummer({ core, mini });
} catch (err) {
  console.warn('[breaksDrummer] setup failed', err);
}
let dubstep = null;
try {
  const { makeDubstep } = await import('/web/dubstep.js');
  dubstep = makeDubstep({ core, mini });
} catch (err) {
  console.warn('[dubstep] setup failed', err);
}
let psy = null;
try {
  const { makePsy } = await import('/web/psy.js');
  psy = makePsy({ core, mini });
} catch (err) {
  console.warn('[psy] setup failed', err);
}
let morphTable = null;
try {
  const { makeMorphTable } = await import('/web/morph-table.js');
  morphTable = makeMorphTable({ core, mini });
} catch (err) {
  console.warn('[morphTable] setup failed', err);
}
let glassHat = null;
let ghostWood = null;
let foleyBed = null;
try {
  const { makePercPatterns } = await import('/web/perc-patterns.js');
  const perc = makePercPatterns({ core, mini });
  glassHat = perc.glassHat;
  ghostWood = perc.ghostWood;
  foleyBed = perc.foleyBed;
} catch (err) {
  console.warn('[perc-patterns] setup failed', err);
}
let hakken = null;
try {
  const { makeHakken } = await import('/web/hakken.js');
  hakken = makeHakken({ core, mini });
} catch (err) {
  console.warn('[hakken] setup failed', err);
}
let chopper = null;
try {
  const { makeChopper } = await import('/web/chopper.js');
  chopper = makeChopper({ core, mini });
} catch (err) {
  console.warn('[chopper] setup failed', err);
}
let gabber = null;
try {
  const { makeGabber } = await import('/web/gabber-machine.js');
  gabber = makeGabber({ core, mini, wa });
} catch (err) {
  console.warn('[gabber-machine] setup failed', err);
}
let amon = null;
try {
  const { makeAmon } = await import('/web/amon.js');
  amon = makeAmon({ core, mini });
} catch (err) {
  console.warn('[amon] setup failed', err);
}
let robots = null;
try {
  const { makeRobots } = await import('/web/robots.js');
  robots = makeRobots({ core, mini });
} catch (err) {
  console.warn('[robots] setup failed', err);
}
let aliens = null;
try {
  const { makeAliens } = await import('/web/aliens.js');
  aliens = makeAliens({ core, mini });
} catch (err) {
  console.warn('[aliens] setup failed', err);
}
let insects = null;
try {
  const { makeInsects } = await import('/web/insects.js');
  insects = makeInsects({ core, mini });
} catch (err) {
  console.warn('[insects] setup failed', err);
}
let inferno = null;
try {
  const { makeInferno } = await import('/web/inferno.js');
  inferno = makeInferno({ core, mini });
} catch (err) {
  console.warn('[inferno] setup failed', err);
}
let testsignal = null;
try {
  const { makeTestSignal } = await import('/web/signal.js');
  testsignal = makeTestSignal({ core, mini });
} catch (err) {
  console.warn('[testsignal] setup failed', err);
}
let jazzPad = null;
try {
  const { makeJazzPad } = await import('/web/jazz-pad.js');
  jazzPad = makeJazzPad({ core, mini });
} catch (err) {
  console.warn('[jazzPad] setup failed', err);
}
let jazzBass = null;
try {
  const { makeJazzBass } = await import('/web/jazz-bass.js');
  jazzBass = makeJazzBass({ core, mini });
} catch (err) {
  console.warn('[jazzBass] setup failed', err);
}
let jazzSolo = null;
try {
  const { makeJazzSolo } = await import('/web/jazz-solo.js');
  jazzSolo = makeJazzSolo({ core, mini });
} catch (err) {
  console.warn('[jazzSolo] setup failed', err);
}
let jazzDrummer = null;
try {
  const { makeJazzDrummer } = await import('/web/jazz-drummer.js');
  jazzDrummer = makeJazzDrummer({ core, mini });
} catch (err) {
  console.warn('[jazzDrummer] setup failed', err);
}
// Dynamic voice controls for the Techno Riff helper. Voice kits declare their
// own params; the panel renders them as virtual knobs (no literal slider() in
// the track) and feeds the live values to the helper factory closure.
let riffVoiceState = { track: null, voiceId: null, paramsByVoice: {} };
const riffLive = {
  voice: () => riffVoiceState.voiceId,
  param: (voiceId, key, fallback) => {
    const v = riffVoiceState.paramsByVoice[voiceId]?.[key];
    return Number.isFinite(Number(v)) ? Number(v) : fallback;
  },
};
let technoRiff = null;
try {
  const { makeTechnoRiff } = await import('/web/techno-riff.js');
  technoRiff = makeTechnoRiff({ core, mini, live: riffLive });
} catch (err) {
  console.warn('[technoRiff] setup failed', err);
}
let technoPhrase = null;
try {
  const { makeTechnoPhrase } = await import('/web/techno-phrase.js');
  technoPhrase = makeTechnoPhrase({ core, mini });
} catch (err) {
  console.warn('[technoPhrase] setup failed', err);
}
let minimalist = null;
try {
  const { makeMinimalist } = await import('/web/minimalist.js');
  minimalist = makeMinimalist({ core, mini });
} catch (err) {
  console.warn('[minimalist] setup failed', err);
}
let birds = null;
try {
  const { makeBirds } = await import('/web/birds.js');
  birds = makeBirds({ core, mini });
} catch (err) {
  console.warn('[birds] setup failed', err);
}
let grids = null;
try {
  const { makeGrids } = await import('/web/grids.js');
  grids = makeGrids({ core, mini });
} catch (err) {
  console.warn('[grids] setup failed', err);
}
let benjolin = null;
try {
  const { makeBenjolin } = await import('/web/benjolin.js');
  benjolin = makeBenjolin({ core, mini });
} catch (err) {
  console.warn('[benjolin] setup failed', err);
}
let rings = null;
try {
  const { makeRings } = await import('/web/rings.js');
  rings = makeRings({ core, mini });
} catch (err) {
  console.warn('[rings] setup failed', err);
}
let marbles = null;
try {
  const { makeMarbles } = await import('/web/marbles.js');
  marbles = makeMarbles({ core, mini });
} catch (err) {
  console.warn('[marbles] setup failed', err);
}
let marblesCv = null;
try {
  const { makeMarblesCv } = await import('/web/marbles.js');
  marblesCv = makeMarblesCv({ core, mini });
} catch (err) {
  console.warn('[marblesCv] setup failed', err);
}
let granular = null;
try {
  const { makeGranular } = await import('/web/granular.js');
  granular = makeGranular({ core, mini });
} catch (err) {
  console.warn('[granular] setup failed', err);
}

let drone = null;
try {
  const { makeDrone } = await import('/web/drone.js');
  drone = makeDrone({ core, mini });
} catch (err) {
  console.warn('[drone] setup failed', err);
}
let sakamoto = null;
try {
  const { makeSakamoto } = await import('/web/sakamoto.js');
  sakamoto = makeSakamoto({ core, mini });
} catch (err) {
  console.warn('[sakamoto] setup failed', err);
}
let akkordMachine = null;
try {
  const { makeAkkordMachine, AKKORD_PARAMS } = await import('/web/akkord-machine.js');
  akkordMachine = makeAkkordMachine({ core, mini });
  akkordMachine.params = AKKORD_PARAMS;
} catch (err) {
  console.warn('[akkordMachine] setup failed', err);
}
let darkDrone = null;
try {
  const { makeDarkDrone } = await import('/web/dark-drone.js');
  darkDrone = makeDarkDrone({ core, mini });
} catch (err) {
  console.warn('[darkDrone] setup failed', err);
}
let dub = null;
try {
  const { makeDub } = await import('/web/dub.js');
  dub = makeDub({ core, mini });
} catch (err) {
  console.warn('[dub] setup failed', err);
}

let aetherPads = null;
try {
  const { makeAetherPads } = await import('/web/complex-pads.js');
  aetherPads = makeAetherPads({ core, mini });
} catch (err) {
  console.warn('[aetherPads] setup failed', err);
}
let fm6Synth = null;
try {
  const { makeFm6Synth } = await import('/web/fm6.js');
  fm6Synth = makeFm6Synth({ core, mini, wa });
} catch (err) {
  console.warn('[fm6Synth] setup failed', err);
}
let fm6Library = loadFm6Library();

// Faithful Plaits: custom s('plaits') source + controls in this exact instance.
try {
  const { setupPlaits } = await import('/web/plaits.js');
  await setupPlaits({ core, wa });
} catch (err) {
  console.warn('[plaits] setup failed', err);
}
// Persistent mono acid voice: s('acid303w').
try {
  const { setupAcidVoice } = await import('/web/acid-voice.js');
  await setupAcidVoice({ core, wa });
} catch (err) {
  console.warn('[acid303w] setup failed', err);
}
// Strudex WASM voices: s('braids') and s('buchla259') (Braids/Buchla manifest).
try {
  const { setupStrudexVoices } = await import('/web/strudex-voices.js');
  await setupStrudexVoices({ core, wa });
} catch (err) {
  console.warn('[strudex-voices] setup failed', err);
}
const draw = V.draw;
const { transpiler } = V.transpilerMod;
// Tracks end with `const HARMONY = {...}` (track harmony annotation). The stock
// transpiler turns the LAST statement into the returned pattern and throws
// "unexpected ast format without body expression" for a declaration, so every
// such track failed to eval. Strip the trailing block before transpiling: it
// sits at the very end, so slider / widget offsets before it do not move.
const panelTranspiler = (src) => {
  const s = stripTrailingHarmony(src);
  try {
    return transpiler(s);
  } catch (err) {
    if (!/unexpected ast format without body expression/.test(String(err?.message))) throw err;
    // Any other trailing declaration (a preserved custom `const` block, a
    // HARMONY block with something after it, ...) hits the same transpiler
    // limit. Append an empty lane at the very end so the last statement is an
    // expression again; offsets before it (slider/widget ids) stay unchanged
    // and the repl stacks all `$:` lanes regardless of the returned pattern.
    return transpiler(s + '\n$: silence\n');
  }
};

// Custom theme: all syntax colors from sublime, code panel + gutters black.
const ROOMV = 'RoomVDark';
if (cm.themes && cm.themes.sublime && !cm.themes[ROOMV]) {
  cm.themes[ROOMV] = cm.themes.sublime;
  cm.settings[ROOMV] = {
    ...cm.settings.sublime,
    background: '#000000',
    lineBackground: '#00000000',
    gutterBackground: '#000000',
  };
}

// Трек не зашит: меню в шапке собирается из /api/tracks (tools/serve.mjs
// читает папки tracks/ и instruments/), поэтому новый файл появляется в списке сам.
// Хэш в адресе (#/tracks/techno/13-gabber-v3.js) — чтобы ссылку можно было
// дать другому и открыть тот же трек.
const DEFAULT_TRACK = '/tracks/techno/12-slowtrap-v3.js';
let track = DEFAULT_TRACK;
// LIVE / STATIC layout (header switch). LIVE turns the code editor into an
// overlay and shows three equal TONE stacks.
let uiMode = (() => { try { return localStorage.getItem('strudex:uiMode') === 'live' ? 'live' : 'static' } catch { return 'static' } })();
// screen ×2 (header switch): stretches the working area (main) to two screens tall.
let screenX2 = (() => { try { return localStorage.getItem('strudex:screenX2') === '2' } catch { return false } })();
let codeW = (() => { try { return Number(localStorage.getItem('strudex:codeW')) || 0 } catch { return 0 } })();
const stackOfGroup = new Map(); // TONE group -> live stack 0..2
let stackOrder = [[], [], []]; // group order inside each live stack
let liveSnapshot = null; // stack layout saved while viewing STATIC
let arcRequest = 0;
let stopVizDraws = () => {};
let vizEnabled = (() => {
  try { return localStorage.getItem('strudex:viz') !== '0'; } catch { return true; }
})();
const AUTOSAVE_KEY = 'strudex:autosave';
let baseCode = '';
let lastAutosaveCode = '';
let autosaveTimer = null;

const trackName = (p) => p.replace(/^\/(?:tracks|instruments)\//, '').replace(/\.js$/, '');
const trackTitle = (p) => {
  const base = trackName(p).split('/').pop() ?? p;
  return base.replace(/^\d+-/, '').replace(/-/g, ' ');
};
// A header line is real text, not a box-drawing rule/blank:
// `// ═══════════` and `//` are skipped, `// ACID HAZE · …` is used.
const headerText = (line) => (line ?? '').replace(/^\/\/\s?/, '').trim();
const isHeaderGarbage = (s) => !s || !/[A-Za-z0-9\u0400-\u04FF]/.test(s) || /^[═=\-*_~#\s]+$/.test(s);
const headerParts = (src) => {
  for (const raw of String(src).split('\n').slice(0, 12)) {
    const line = headerText(raw);
    if (isHeaderGarbage(line)) continue;
    const parts = line.split('·').map((v) => v.trim()).filter(Boolean);
    if (parts.length >= 2) return parts;
  }
  return [];
};
const trackHeaderInfo = (p, src) => {
  const parts = headerParts(src);
  // Two header conventions coexist:
  //   STYLE · TITLE · BPM · KEY        (production, e.g. ACID JAZZ · JAZZY BREAKS)
  //   TITLE · STYLE · Strudel · BPM · KEY (ambient; the `Strudel` token marks it)
  const hasStrudel = parts.some((v) => /^strudel/i.test(v));
  const bpmPart = parts.find((v) => /BPM/i.test(v));
  return {
    title: hasStrudel ? parts[0] || trackTitle(p) : parts[1] || parts[0] || trackTitle(p),
    style: hasStrudel ? parts[1] || '' : parts[0] || '',
    bpm: bpmPart || '',
  };
};

const statusEl = $('status');
const setStatus = (t, err) => {
  statusEl.textContent = t;
  statusEl.className = err ? 'err' : '';
};

// ── sample preloader ──────────────────────────────────────────────
// Universal: read the sample maps the current track declares in samples(...),
// then match every string literal in the track against those map keys. No
// hard-coded sample names. `warmSampleNetwork` starts on page load and fills
// the HTTP cache (no AudioContext needed); `downloadAllSamples` decodes into
// the engine cache after the first gesture, when loadBuffer is allowed.
let sampleBusy = false;
let sampleQueued = false;
let sampleRun = 0;
let sampleLoadedFor = '';
let warmRun = 0;

function currentTrackSource() {
  const raw = globalThis.strudelMirror?.editor?.state?.doc?.toString?.() ?? code ?? '';
  return raw.replace(/^\s*\/\/.*$/gm, '');
}

async function collectSampleUrls(src, isCurrent = () => true) {
  const mapUrls = [...new Set([
    'https://strudel.b-cdn.net/uzu-drumkit.json',
    'https://strudel.b-cdn.net/tidal-drum-machines.json',
    'https://raw.githubusercontent.com/tidalcycles/Dirt-Samples/master/strudel.json',
    ...[...src.matchAll(/\bsamples\(\s*['"]([^'"]+)['"]/g)].map((m) => m[1]),
  ])];
  // `bubo:` is an engine alias: samples() rewrites it to a GitHub map before
  // fetching, but fetchSampleMap does not. Translate here too, otherwise the
  // preloader throws "URL scheme bubo is not supported" and skips the wavetables.
  const mapUrl = (u) => (u.startsWith('bubo:')
    ? `github:Bubobubobubobubo/dough-${u.slice('bubo:'.length)}`
    : u);
  const maps = new Map();
  for (const u of mapUrls) {
    if (!isCurrent()) return [];
    try {
      const [json, base] = await wa.fetchSampleMap(mapUrl(u));
      const b = String(base || '').endsWith('/') ? String(base) : String(base || '') + '/';
      for (const [key, v] of Object.entries(json || {})) {
        if (key === '_base') continue;
        const files = Array.isArray(v) ? v : typeof v === 'string' ? [v] : null;
        if (!files || !files.length) continue;
        maps.set(key, files.map((f) => b + f));
      }
    } catch (e) {
      console.warn('sample map failed', u, e);
    }
  }

  const used = new Map(); // key -> Set(variant index)
  const addUse = (key, idxs) => {
    if (!maps.has(key)) return;
    if (!used.has(key)) used.set(key, new Set());
    const set = used.get(key);
    for (const i of idxs) set.add(i);
  };

  // s('name') with an optional .bank('X') and .n(...): load only the variants
  // the track actually names, not every file of every Dirt-Samples key.
  for (const m of src.matchAll(/\bs\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    const raw = m[1];
    const [baseName, variant] = raw.split(':');
    const tail = src.slice(m.index + m[0].length, m.index + m[0].length + 300);
    const bank = /\.bank\(\s*['"]([^'"]+)['"]\s*\)/.exec(tail)?.[1];
    const key = bank && maps.has(`${bank}_${baseName}`) ? `${bank}_${baseName}` : baseName;
    if (!maps.has(key)) continue;
    const idxs = new Set();
    if (variant !== undefined && /^\d+$/.test(variant)) idxs.add(Number(variant));
    const n = /\.n\(\s*(?:m\(\s*)?['"]([^'"]+)['"]/.exec(tail)?.[1];
    if (n) for (const t of n.match(/\d+/g) ?? []) idxs.add(Number(t));
    if (!idxs.size) idxs.add(0);
    addUse(key, idxs);
  }

  const urls = [];
  for (const [key, idxs] of used) {
    const files = maps.get(key) ?? [];
    for (const i of idxs) {
      const url = files[i] ?? files[0];
      if (url && !urls.includes(url)) urls.push(url);
    }
  }
  return urls;
}

let sampleProgTimer = null;
function setSampleProgress(fraction, done = false) {
  const el = $('sampleProg');
  if (!el) return;
  const bar = el.firstElementChild;
  clearTimeout(sampleProgTimer);
  if (fraction > 0) el.classList.add('on');
  bar.style.width = `${clamp01(fraction) * 100}%`;
  if (done) {
    sampleProgTimer = setTimeout(() => {
      el.classList.remove('on');
      bar.style.width = '0%';
    }, 900);
  }
}

// Page-load warm-up: download bytes into the browser cache before PLAY.
async function warmSampleNetwork() {
  const run = ++warmRun;
  const out = $('sampleStatus');
  const urls = await collectSampleUrls(currentTrackSource(), () => run === warmRun);
  if (run !== warmRun) return;
  if (!urls.length) {
    if (out) out.textContent = '';
    return;
  }
  if (out) out.textContent = `warming 0 / ${urls.length}`;
  setSampleProgress(0.01);
  let done = 0;
  for (const url of urls) {
    if (run !== warmRun) return;
    try {
      await fetch(url, { cache: 'force-cache' });
    } catch {}
    done++;
    setSampleProgress((done / urls.length) * 0.7);
    if (out && done % 5 === 0) out.textContent = `warming ${done} / ${urls.length}`;
  }
  setSampleProgress(0.7);
  if (run !== warmRun) return;
  if (out) out.textContent = '';
}

async function downloadAllSamples() {
  const run = ++sampleRun;
  warmRun++; // stop the network warm-up; we are decoding now
  if (sampleBusy) {
    sampleQueued = true;
    return;
  }
  const out = $('sampleStatus');
  sampleBusy = true;

  try {
    const src = currentTrackSource();
    if (src === sampleLoadedFor) {
      if (out) out.textContent = '';
      setSampleProgress(1, true);
      return;
    }
    const urls = await collectSampleUrls(src, () => run === sampleRun);
    if (!urls.length) {
      if (out) out.textContent = '';
      setSampleProgress(0, true);
      return;
    }

    setSampleProgress(0.7);
    let done = 0;
    let failed = 0;
    if (out) out.textContent = `0 / ${urls.length}`;
    for (const url of urls) {
      if (run !== sampleRun) break;
      try {
        if (typeof wa.loadBuffer === 'function') {
          await wa.loadBuffer(url, wa.getAudioContext(), 'download', 0);
        } else {
          await fetch(url).then((r) => r.arrayBuffer());
        }
      } catch {
        failed++;
      }
      done++;
      setSampleProgress(0.7 + (done / urls.length) * 0.3);
      if (out) out.textContent = `${done} / ${urls.length}${failed ? ` · ${failed} err` : ''}`;
    }
    if (run !== sampleRun) return;
    if (out) out.textContent = failed ? `done · ${failed} errors` : '';
    setSampleProgress(1, true);
    if (!failed) sampleLoadedFor = src;
  } catch (e) {
    if (out) out.textContent = e.message;
    setSampleProgress(0, true);
  } finally {
    sampleBusy = false;
    if (sampleQueued) {
      sampleQueued = false;
      downloadAllSamples();
    }
  }
}

bindUnsaved();

/*
 * FUTURE / WIP: offline WAV export (button removed from the final UI).
 * STATUS: unfinished, does NOT work end-to-end.
 *  - exports only part of the instruments (the renderer's sound/sample
 *    registry and the live registry are not fully shared);
 *  - output can be empty or missing layers;
 *  - extremely slow, especially on the full track;
 *  - full-track export needs chunking or a real-time recorder.
 *
 * async function exportWav() {
 *   if (!mirror) return;
 *   const pattern = mirror.repl?.state?.pattern ?? mirror.state?.pattern;
 *   if (!pattern) {
 *     setStatus('nothing to export — press PLAY first', true);
 *     return;
 *   }
 *   const sched = mirror.repl?.scheduler;
 *   let cps = Number(sched?.cps);
 *   if (!Number.isFinite(cps) || cps <= 0) {
 *     const bpm = Number(/const\\s+BPM\\s*=\\s*(\\d+(?:\\.\\d+)?)/.exec(code)?.[1]);
 *     cps = bpm > 0 ? bpm / 4 / 60 : 0.5;
 *   }
 *   const total = timeline.length
 *     ? Math.max(...timeline.map((s) => s.at + (s.length ?? s.len ?? 0)))
 *     : 32;
 *   const sel = timelineSel >= 0
 *     ? timeline[timelineSel]
 *     : (timeline.find((s) => /^DROP/i.test(s.name)) ?? timeline[0]);
 *   const start = sel ? sel.at : 0;
 *   const end = sel ? sel.at + (sel.length ?? sel.len ?? 0) : Math.min(total, 16);
 *   const label = sel ? String(sel.name || 'section').replace(/[^\\w.-]+/g, '-') : 'bars';
 *   const base = (track.split('/').pop() || 'track').replace(/\\.js$/i, '');
 *   const name = `${base}-${label}`;
 *   setStatus(`exporting ${label} (${end - start} bars) → ${name}.wav…`);
 *   try {
 *     await wa.renderPatternAudio(pattern, cps, start, end, 44100, 128, true, name);
 *     if (playing) stop();
 *     setStatus(`wav exported: ${name}.wav — press PLAY to continue`);
 *   } catch (e) {
 *     setStatus('export failed: ' + e.message, true);
 *   }
 * }
 * $('exportWav')?.addEventListener('click', exportWav);
 */




// ── 1. bridge between knobs and widgets ───────────────────────────
const values = {}; // id → value, the pattern signal reads from here
// Mute/solo are panel state, not document state. Without this map a re-eval
// (PLAY / Ctrl+Enter) starts every layer from the document's base volume and
// the first scheduled events burst before applyMixerState posts zeros. We
// pre-compute effective vols for the code about to be evaluated, so the very
// first hap is already silent.
let initOverrides = new Map(); // 'slider_<offset>' → value used on next eval

const sliderWithID = (id, value) => {
  const initial = initOverrides.get(id);
  values[id] = initial === undefined ? value : initial;
  if (cm.sliderValues) cm.sliderValues[id] = value; // чтобы чужой слушатель не ругался
  return core.ref(() => values[id]);
};
const slider = (value) => core.pure(value);

// ── live worklet cutoff (panel only) ─────────────────────────────
// Kabel worklet inputs are sampled when a note starts, so a held voice cannot
// follow a slider. Panel-only fix: a low-pass Biquad is spliced after every
// Kabel worklet node and driven live by the orange `cutLive` slider of that
// instrument (Hz). Each worklet source tags itself with `cc('live:<inst>')`;
// the panel reads the tag from the compiled schema and routes the right slider
// to the right voices. Stock strudel.cc is unaffected.
const LIVE_CUT_NAME = 'cutLive';
const LIVE_CUT_OPEN = 18000;
const liveCutByInst = new Map(); // instrument key → Hz
const liveCutFilters = new Set();

const liveInstOfPath = (path) => (Array.isArray(path) && path.length >= 3 ? path.slice(0, 2).join('.') : '');
const liveCutFor = (inst) => {
  const v = liveCutByInst.get(inst);
  return Number.isFinite(v) ? v : LIVE_CUT_OPEN;
};
const setFilterCut = (filt, hz) => {
  try {
    const t = filt.context.currentTime;
    filt.frequency.cancelScheduledValues(t);
    filt.frequency.setTargetAtTime(hz, t, 0.02);
  } catch {
    try { filt.frequency.value = hz; } catch {}
  }
};
function applyLiveCut(inst, hz) {
  const n = Number(hz);
  if (!Number.isFinite(n)) return;
  const v = Math.max(20, Math.min(22000, n));
  if (inst) liveCutByInst.set(inst, v);
  for (const filt of liveCutFilters) {
    if (!inst || (filt.__liveInst || '') === inst) setFilterCut(filt, v);
  }
}
function syncLiveCutFromKnobs() {
  liveCutByInst.clear();
  for (const k of knobs) {
    if (k.name !== LIVE_CUT_NAME) continue;
    const inst = liveInstOfPath(k.path);
    const val = Number(values['slider_' + k.anchor] ?? k.value);
    if (Number.isFinite(val)) liveCutByInst.set(inst, val);
  }
  for (const filt of liveCutFilters) setFilterCut(filt, liveCutFor(filt.__liveInst || ''));
}
const liveTagFromSchema = (schema) => {
  for (const u of schema?.ugens || []) {
    const ins = u?.inputs;
    if (!Array.isArray(ins)) continue;
    for (const v of ins) {
      const clean = String(v).replace(/^["']|["']$/g, '');
      if (clean.startsWith('live:')) return clean.slice(5);
    }
  }
  return '';
};
(function installLiveWorkletCut() {
  if (typeof window === 'undefined' || !window.AudioWorkletNode || window.__liveCutPatched) return;
  window.__liveCutPatched = true;
  const Native = window.AudioWorkletNode;
  function Patched(context, name, options) {
    const node = new Native(context, name, options);
    if (name !== 'generic-processor') return node;
    let tag = '';
    try {
      const port = node.port;
      const origPost = port.postMessage.bind(port);
      port.postMessage = (msg) => {
        try {
          const t = liveTagFromSchema(msg?.schema);
          if (t) { tag = t; node.__liveInst = t; }
        } catch {}
        return origPost(msg);
      };
    } catch {}
    let filt = null;
    let attached = false;
    const origConnect = node.connect.bind(node);
    node.connect = function (dest, out, inp) {
      if (!filt) {
        filt = context.createBiquadFilter();
        filt.type = 'lowpass';
        filt.Q.value = 0.7;
        filt.__liveInst = tag || node.__liveInst || '';
        filt.frequency.value = liveCutFor(filt.__liveInst);
      }
      if (!attached) {
        attached = true;
        try { origConnect(filt); } catch {}
        liveCutFilters.add(filt);
      }
      try { return filt.connect(dest, out, inp); } catch { return dest; }
    };
    const origDisconnect = node.disconnect.bind(node);
    node.disconnect = function (...args) {
      try { origDisconnect(...args); } catch {}
      if (filt) {
        try { filt.disconnect(); } catch {}
        liveCutFilters.delete(filt);
      }
      return node;
    };
    return node;
  }
  Patched.prototype = Native.prototype;
  try { Object.setPrototypeOf(Patched, Native); } catch {}
  window.AudioWorkletNode = Patched;
  window.__liveCutState = () => ({
    live: Object.fromEntries(liveCutByInst),
    filters: [...liveCutFilters].map((f) => ({ inst: f.__liveInst || '', hz: Math.round(f.frequency.value) })),
  });
})();

// a widget posts here when you drag it in the editor
window.addEventListener('message', (e) => {
  const d = e.data;
  if (!d || d.type !== 'cm-slider') return;
  if (values[d.id] === undefined) return;
  values[d.id] = d.value;
  const ui = knobByAnchor.get(d.id);
  if (ui?.knob?.name === LIVE_CUT_NAME) applyLiveCut(liveInstOfPath(ui.knob.path), d.value);
  if (ui) {
    ui.input.value = d.value;
    syncRangeFill(ui.input);
    ui.out.textContent = fmt(d.value);
    ui.rk?.sync();
    // Крутили виджет в редакторе — это и есть новая base-громкость.
    // Посты самой панели (mute/solo) помечены internal и base не трогают.
    if (!d.internal && ui.knob && isGainKnob(ui.knob)) {
      ui.knob.value = d.value;
      ui.knob.base = d.value;
      values[d.id] = effectiveGain(ui.knob, d.value);
    }
  }
});

// ── 2. master chain: EQ + analyser ────────────────────────────────
let ctx;
let masterGain;
let masterChain = null;
let analyser;
let eq = null;
let meterBuf = null;
let meterHold = 0;
let meterMaxDb = -Infinity;
let meterLastPaint = 0;

function buildMasterChain() {
  ctx = wa.getAudioContext();
  const out = wa.getSuperdoughAudioController().output;

  const preEq = new GainNode(ctx, { gain: 1 });
  const eqIn = new GainNode(ctx, { gain: 1 });
  const low = new BiquadFilterNode(ctx, { type: 'lowshelf', frequency: 120, gain: 0 });
  const mid = new BiquadFilterNode(ctx, { type: 'peaking', frequency: 900, Q: 0.9, gain: 0 });
  const high = new BiquadFilterNode(ctx, { type: 'highshelf', frequency: 5000, gain: 0 });
  masterGain = new GainNode(ctx, { gain: 0.9 });
  analyser = new AnalyserNode(ctx, { fftSize: 2048, smoothingTimeConstant: 0.75 });

  eqIn.connect(low);
  low.connect(mid);
  mid.connect(high);
  high.connect(masterGain);
  masterGain.connect(analyser);
  analyser.connect(ctx.destination);

  // engine output → pre-master bus → our chain (before this destinationGain went straight to speakers)
  out.destinationGain.disconnect();
  out.destinationGain.connect(preEq);
  preEq.connect(eqIn);

  eq = { low, mid, high };
  const controller = wa.getSuperdoughAudioController();
  masterChain = { ctx, engineOut: out.destinationGain, preEq, eqIn, masterGain, analyser, controller };
  globalThis.__panel = { ctx, eq, masterGain, analyser, chain: masterChain, get knobs() { return knobs; } };
  bindMaster();
  bindEq();
  bindWasmAudio(masterChain);
  bindWasmSfxAudio(masterChain);
}

// ── MASTER EQ ─────────────────────────────────────────────────────
// Hidden on desktop, shown at the bottom of the mobile stack (index.html).
function bindEq() {
  const bands = [
    ['eqLow', 'eqLowV', 'low'],
    ['eqMid', 'eqMidV', 'mid'],
    ['eqHigh', 'eqHighV', 'high'],
  ];
  for (const [id, vid, key] of bands) {
    const input = $(id);
    const outEl = $(vid);
    if (!input) continue;
    const apply = () => {
      const db = Number(input.value);
      if (eq) eq[key].gain.setTargetAtTime(db, ctx.currentTime, 0.02);
      outEl.textContent = `${db.toFixed(1)} dB`;
    };
    input.addEventListener('input', apply);
    apply();
  }
}

function bindMaster() {
  const m = $('out');
  const mv = $('outV');
  const apply = () => {
    const g = Number(m.value);
    if (masterGain) masterGain.gain.setTargetAtTime(g, ctx.currentTime, 0.02);
    mv.textContent = g.toFixed(2);
    syncRangeFill(m);
  };
  m.addEventListener('input', apply);
  apply();
}

// ── master output peak meter (green / orange / red + dB readout) ───
const OUT_METER_MIN = -48;
const INST_METER_MIN = -60;
const OUT_METER_MAX = 6;
const METER_PREFIX = 'sx:';
const instHold = new Map();
const instMaxDb = new Map();
const instBuf = new Map();
const meterTaps = new WeakSet();
let meterSink = null;
function resetOutMeter() {
  meterHold = 0;
  meterMaxDb = -Infinity;
  instHold.clear();
  instMaxDb.clear();
  const peak = $('outPeak');
  if (peak) peak.textContent = '--';
  const over = $('outOver');
  if (over) { over.textContent = ''; over.classList.remove('over'); }
  const mark = $('outMark');
  if (mark) mark.style.left = '0%';
  for (const el of document.querySelectorAll('.mx-meter')) {
    const bar = el.firstElementChild;
    if (bar) bar.style.setProperty('--lv', '0%');
    const num = el.lastElementChild;
    if (num) { num.textContent = ''; num._txt = ''; }
    el.classList.remove('over');
  }
}
function meterTap(inst) {
  if (typeof wa?.getAnalyserById !== 'function') return null;
  let an;
  try { an = wa.getAnalyserById(METER_PREFIX + inst, 4096); } catch { return null; }
  if (!an) return null;
  if (!meterTaps.has(an)) {
    meterTaps.add(an);
    try {
      const ac = an.context;
      if (!meterSink || meterSink.context !== ac) {
        meterSink = ac.createGain();
        meterSink.gain.value = 0;
        meterSink.connect(ac.destination);
      }
      an.connect(meterSink);
    } catch {}
  }
  return an;
}
function readPeak(an, buf) {
  const n = an.fftSize;
  let peak = 0;
  if (typeof an.getFloatTimeDomainData === 'function') {
    an.getFloatTimeDomainData(buf);
    for (let i = 0; i < n; i++) {
      const v = buf[i] < 0 ? -buf[i] : buf[i];
      if (v > peak) peak = v;
    }
  } else {
    const b = new Uint8Array(n);
    an.getByteTimeDomainData(b);
    for (let i = 0; i < n; i++) {
      const v = Math.abs((b[i] - 128) / 128);
      if (v > peak) peak = v;
    }
  }
  return peak;
}
function drawInstMeters() {
  const cells = document.querySelectorAll('.mx-meter');
  const seen = new Set();
  for (const el of cells) {
    const inst = el.dataset.inst;
    if (!inst) continue;
    seen.add(inst);
    const an = meterTap(inst);
    let peak = 0;
    if (an) {
      let buf = instBuf.get(inst);
      if (!buf || buf.length !== an.fftSize) {
        buf = new Float32Array(an.fftSize);
        instBuf.set(inst, buf);
      }
      peak = readPeak(an, buf);
    }
    const hold = Math.max(peak, (instHold.get(inst) || 0) * 0.9);
    instHold.set(inst, hold);
    const db = 20 * Math.log10(Math.max(hold, 1e-6));
    const max = Math.max(instMaxDb.get(inst) ?? -Infinity, db);
    instMaxDb.set(inst, max);
    const frac = clamp((db - INST_METER_MIN) / (OUT_METER_MAX - INST_METER_MIN), 0, 1);
    const bar = el.firstElementChild;
    if (bar) {
      bar.style.setProperty('--lv', `${(frac * 100).toFixed(1)}%`);
      bar.style.setProperty('--mc', db > 0 ? '#e06c5b' : db > -6 ? '#d8a03a' : '#5fa34a');
    }
    const num = el.lastElementChild;
    if (num) {
      const txt = db <= INST_METER_MIN ? '-∞' : `${db > 0 ? '+' : ''}${db.toFixed(2)}`;
      if (num._txt !== txt) { num._txt = txt; num.textContent = txt; }
    }
    el.classList.toggle('over', max > 0);
  }
  for (const inst of [...instHold.keys()]) {
    if (!seen.has(inst)) {
      instHold.delete(inst);
      instMaxDb.delete(inst);
      instBuf.delete(inst);
    }
  }
}
function drawOutMeter(ts) {
  if (!analyser) return;
  if (ts && ts - meterLastPaint < 45) return;
  meterLastPaint = ts;
  const n = analyser.fftSize;
  if (!meterBuf || meterBuf.length !== n) meterBuf = new Float32Array(n);
  let peak = 0;
  if (typeof analyser.getFloatTimeDomainData === 'function') {
    analyser.getFloatTimeDomainData(meterBuf);
    for (let i = 0; i < n; i++) {
      const v = Math.abs(meterBuf[i]);
      if (v > peak) peak = v;
    }
  } else {
    const b = new Uint8Array(n);
    analyser.getByteTimeDomainData(b);
    for (let i = 0; i < n; i++) {
      const v = Math.abs((b[i] - 128) / 128);
      if (v > peak) peak = v;
    }
  }
  meterHold = Math.max(peak, meterHold * 0.93);
  const db = 20 * Math.log10(Math.max(meterHold, 1e-6));
  if (db > meterMaxDb) meterMaxDb = db;
  const frac = clamp((db - OUT_METER_MIN) / (OUT_METER_MAX - OUT_METER_MIN), 0, 1);
  const mark = $('outMark');
  if (mark) mark.style.left = `${frac * 100}%`;
  const peakEl = $('outPeak');
  if (peakEl) peakEl.textContent = db <= OUT_METER_MIN ? '-∞ dB' : `${db.toFixed(1)} dBFS`;
  const overEl = $('outOver');
  if (overEl) {
    if (meterMaxDb > 0) {
      overEl.textContent = `over +${meterMaxDb.toFixed(1)} dB`;
      overEl.classList.add('over');
    } else {
      overEl.textContent = 'no clip';
      overEl.classList.remove('over');
    }
  }
  drawInstMeters();
}

// ── 3. spectrum ───────────────────────────────────────────────────
// Канвас 440×132 в разметке, CSS 220×26: рисуем в двойном разрешении, браузер
// сжимает — так полосы не мылятся. Угол фиксированный, см. #scope в CSS.
let spectrumBuf = null;
let lastSpectrumPaint = 0;
function drawSpectrum(ts = 0) {
  // ~30 fps is plenty for a peak meter; halves canvas work on dense tracks.
  if (ts && ts - lastSpectrumPaint < 30) {
    requestAnimationFrame(drawSpectrum);
    return;
  }
  lastSpectrumPaint = ts;
  drawOutMeter(ts);
  const cv = $('scope');
  const g = cv.getContext('2d');
  const w = cv.width;
  const h = cv.height;
  g.clearRect(0, 0, w, h);
  if (!analyser) {
    requestAnimationFrame(drawSpectrum);
    return;
  }

  const n = analyser.frequencyBinCount;
  if (!spectrumBuf || spectrumBuf.length !== n) spectrumBuf = new Uint8Array(n);
  const data = spectrumBuf;
  analyser.getByteFrequencyData(data);

  const nyquist = ctx.sampleRate / 2;
  const bins = data.length;
  const bars = 72;
  for (let i = 0; i < bars; i++) {
    const f0 = 20 * Math.pow(1000, i / bars); // 20 → 20000 Hz
    const f1 = 20 * Math.pow(1000, (i + 1) / bars);
    const b0 = Math.floor((f0 / nyquist) * bins);
    const b1 = Math.max(b0 + 1, Math.floor((f1 / nyquist) * bins));
    let v = 0;
    for (let b = b0; b < b1 && b < bins; b++) v = Math.max(v, data[b]);
    const bh = (v / 255) * (h - 6);
    const x = (i / bars) * w;
    const bw = w / bars - 1.5;
    g.fillStyle = i < 18 ? '#b3d80d' : i < 45 ? '#8fb90c' : '#5c7a08';
    g.fillRect(x, h - bh, bw, bh);
  }
  g.strokeStyle = '#1d211a';
  g.beginPath();
  g.moveTo(0, h - 0.5);
  g.lineTo(w, h - 0.5);
  g.stroke();
  requestAnimationFrame(drawSpectrum);
}

// ── 4. read the tree out of the document ──────────────────────────
// Ручки не перечисляются руками: панель берёт их из самого трека. Единственное,
// что нужно, — знать, ГДЕ стоит каждый `slider(` и в какой ключ он вложен.
// Поэтому идём по тексту посимвольно, пропуская комментарии и строки (в шапке
// трека слово `slider(` встречается в прозе — наивный поиск сбил бы нумерацию),
// и держим стек ключей по глубине фигурных скобок.
//
// Здесь же собираются ПОДПИСИ: `name: 'Kick'` в дереве — это не ручка, а имя
// для панели. Раньше они лежали таблицей в этом файле (INST_LABEL), и это была
// последняя ручная связка «код ↔ панель»: добавил инструмент в трек — пошёл
// дописывать словарь. Теперь имя живёт рядом с инструментом, а панель только
// читает. Нет имени — подпись делается из ключа (`bodyLevel` → `body level`).
// Helper calls that take their options as one object literal (`windchimes({...})`,
// `idmDrummer({...})`) are instruments too. A call maps to [group, instrument]
// (or a per-option instrument via instFor) plus panel labels.
const HELPER_INSTRUMENTS = {
  windchimes: {
    group: 'windchimes',
    inst: 'bells',
    harmony: { roleKey: 'harmonyRole', roleDefault: 'auto', bus: 'Harmony', outBus: 'Harmony' },
    labels: { windchimes: 'Windchimes', 'windchimes.bells': 'Windchimes' },
  },
  glassHat: {
    group: 'glassHat',
    inst: 'hat',
    labels: { glassHat: 'Glass Hat', 'glassHat.hat': 'Glass Hat' },
  },
  ghostWood: {
    group: 'ghostWood',
    inst: 'ghost',
    labels: { ghostWood: 'Ghost Wood', 'ghostWood.ghost': 'Ghost Wood' },
  },
  foleyBed: {
    group: 'foleyBed',
    inst: 'bed',
    labels: { foleyBed: 'Foley Bed', 'foleyBed.bed': 'Foley Bed' },
  },
  idmDrummer: {
    group: 'idm',
    inst: 'drums',
    instFor: (key) => {
      if (/^k\d+_(vol|tune|dec)$/.test(key)) return 'kicks';
      if (/^s\d+_(vol|tune|dec)$/.test(key)) return 'snares';
      if (/^c\d+_(vol|tune|dec)$/.test(key)) return 'clicks';
      if (key === 'vol') return 'drums';
      return 'brain';
    },
    labels: {
      idm: 'IDM Drummer',
      'idm.drums': 'IDM Drummer',
      'idm.brain': 'Brain',
      'idm.kicks': 'Kicks',
      'idm.snares': 'Snares',
      'idm.clicks': 'Clicks',
    },
  },
  baliDrummer: {
    group: 'bali',
    inst: 'drums',
    instFor: (key) => {
      if (key === 'vol') return 'drums';
      if (key === 'kendang' || /^(klanang|kwadon)_/.test(key)) return 'kendang';
      if (key === 'gongs' || key === 'ceng' || /^(gong|kempur|kemong|kempli|kajar|ceng)_/.test(key)) return 'gongs';
      if (key === 'gangsa' || key === 'reyong' || /^(gangsa|reyong|jegogan)_/.test(key)) return 'gangsa';
      return 'brain';
    },
    gainKeys: ['kendang', 'gangsa', 'reyong', 'gongs', 'ceng'],
    labels: {
      bali: 'Bali Drummer',
      'bali.drums': 'Bali Drummer',
      'bali.brain': 'Gamelan Brain',
      'bali.kendang': 'Kendang',
      'bali.gongs': 'Gongs',
      'bali.gangsa': 'Gangsa',
    },
  },
  khmerDrummer: {
    group: 'pinpeat',
    inst: 'drums',
    instFor: (key) => {
      if (key === 'vol') return 'drums';
      if (key === 'chhing' || /^(chhing|chap|krap)_/.test(key)) return 'chhing';
      if (key === 'kong' || /^kong_/.test(key)) return 'gongs';
      if (key === 'roneat' || /^roneat_/.test(key)) return 'roneat';
      if (key === 'sampho' || key === 'skor' || /^(sampho|skor)/.test(key)) return 'drums';
      return 'brain';
    },
    gainKeys: ['sampho', 'skor', 'chhing', 'kong', 'roneat'],
    labels: {
      pinpeat: 'Khmer Drummer',
      'pinpeat.drums': 'Khmer Drummer',
      'pinpeat.brain': 'Pinpeat Brain',
      'pinpeat.chhing': 'Chhing',
      'pinpeat.gongs': 'Kong Vong',
      'pinpeat.roneat': 'Roneat',
    },
  },
  koreanDrummer: {
    group: 'korean',
    inst: 'drums',
    instFor: (key) => {
      if (key === 'vol') return 'drums';
      if (/^(kkw|jing)_/.test(key) || key === 'gong') return 'gongs';
      if (/^janggu/.test(key) || key === 'janggu') return 'janggu';
      if (/^buk/.test(key) || key === 'buk') return 'buk';
      if (/^sogo/.test(key) || key === 'sogo') return 'sogo';
      return 'brain';
    },
    gainKeys: ['gong', 'janggu', 'buk', 'sogo'],
    labels: {
      korean: 'Korean Drummer',
      'korean.drums': 'Korean Drummer',
      'korean.brain': 'Jangdan Brain',
      'korean.gongs': 'Gongs',
      'korean.janggu': 'Janggu',
      'korean.buk': 'Buk',
      'korean.sogo': 'Sogo',
    },
  },
  eweDrummer: {
    group: 'ewe',
    inst: 'drums',
    instFor: (key) => {
      if (key === 'vol') return 'drums';
      if (key === 'bell' || /^gankogui/.test(key)) return 'bell';
      if (key === 'rattle' || /^axatse/.test(key)) return 'rattle';
      if (key === 'drum' || /^(kagan|kidi|sogo|atsimevu)/.test(key)) return 'drums';
      return 'brain';
    },
    gainKeys: ['bell', 'rattle', 'drum'],
    labels: {
      ewe: 'Ewe Drummer',
      'ewe.drums': 'Ewe Drummer',
      'ewe.brain': 'Polyrhythm Brain',
      'ewe.bell': 'Gankogui',
      'ewe.rattle': 'Axatse',
    },
  },
  thaiDrummer: {
    group: 'thai',
    inst: 'drums',
    instFor: (key) => {
      if (key === 'vol') return 'drums';
      if (key === 'cymbals' || /^(ching|chap)/.test(key)) return 'cymbals';
      if (key === 'gongs' || /^khong/.test(key)) return 'gongs';
      if (key === 'ranat' || /^ranat/.test(key)) return 'ranat';
      if (key === 'drums' || /^(taphon|klong)/.test(key)) return 'drums';
      return 'brain';
    },
    gainKeys: ['drums', 'cymbals', 'gongs', 'ranat'],
    labels: {
      thai: 'Thai Drummer',
      'thai.drums': 'Thai Drummer',
      'thai.brain': 'Natthap Brain',
      'thai.cymbals': 'Ching',
      'thai.gongs': 'Khong Wong',
      'thai.ranat': 'Ranat',
    },
  },
  dnbDrummer: {
    group: 'dnb',
    inst: 'drums',
    instFor: (key) => {
      if (key === 'vol') return 'drums';
      if (/^(mode|style|dens|kick_d|snare_d|hat_d|break_d|perc_d|ghost|fill|vary|swing|hat_open|hat_roll|brk|rev|pitch|seed)$/.test(key)) return 'brain';
      return 'kit';
    },
    labels: {
      dnb: 'DnB Drummer',
      'dnb.drums': 'DnB Drummer',
      'dnb.brain': 'Drum Brain',
      'dnb.kit': 'DnB Kit',
    },
  },
  jungleDrummer: {
    group: 'jungle',
    inst: 'drums',
    instFor: (key) => {
      if (key === 'vol') return 'drums';
      if (/^(kick_pat|snare_pat|ghost_pat|hat_pat|oh_pat|ride_pat|perc_pat|brk|brk_edit)$/.test(key)) return 'patterns';
      if (/^(mode|dens|kick_d|snare_d|ghost_d|hat_d|break_d|perc_d|fill|hat_roll|swing|var|human|seed|brk_var|break_rate)$/.test(key)) return 'brain';
      return 'kit';
    },
    labels: {
      jungle: 'Jungle Drummer',
      'jungle.drums': 'Jungle Drummer',
      'jungle.brain': 'Groove Brain',
      'jungle.patterns': 'Break Picker',
      'jungle.kit': 'Jungle Kit',
    },
  },
  breaksDrummer: {
    group: 'breaks',
    inst: 'drums',
    presetInst: 'brain',
    presets: () => breaksDrummer?.presets || {},
    instFor: (key) => {
      if (key === 'vol') return 'drums';
      if (/^(brk|mode|dens|chaos|var|fill|swing|micro|rate|pitch|seed)$/.test(key)) return 'brain';
      return 'tone';
    },
    labels: {
      breaks: 'Breaks Drummer',
      'breaks.drums': 'Breaks Drummer',
      'breaks.brain': 'Slice Brain',
      'breaks.tone': 'Break Tone',
    },
  },
  dubstep: {
    group: 'dub',
    inst: 'machine',
    harmony: { roleKey: 'harmonyRole', roleDefault: 'auto', bus: 'Harmony', outBus: 'Harmony' },
    instFor: (key) => {
      if (key === 'vol') return 'machine';
      if (/^(style|dens|cplx|chaos|fill|swing|gap|key|scale|oct|seed|harmonyRole)$/.test(key)) return 'brain';
      if (/^(bass|bass_b|alt|mix_b|rate|shape|bass_vol|sub_vol|sub_cut|cut|res|depth|fm|drive|width|vowel|dive|bass_hpf)$/.test(key)) return 'bass';
      if (/^(duck|duck_rel|duck_on|duck_snare)$/.test(key)) return 'duck';
      return 'kit';
    },
    labels: {
      dub: 'Dubstep Machine',
      'dub.machine': 'Dubstep Machine',
      'dub.brain': 'Rhythm Brain',
      'dub.bass': 'Bass',
      'dub.duck': 'Sidechain',
      'dub.kit': 'Drum Kit',
    },
  },
  psy: {
    group: 'psy',
    inst: 'machine',
    instFor: (key) => {
      if (key === 'vol') return 'machine';
      if (/^(style|track|section|key|dens|wave)$/.test(key)) return 'brain';
      if (/^(kick|bass|sub|growl|perc|fx)$/.test(key)) return 'mix';
      if (/^(dark|open|rough)$/.test(key)) return 'tone';
      return 'acid';
    },
    labels: {
      psy: 'Psy Machine',
      'psy.machine': 'Psy Machine',
      'psy.brain': 'Brain',
      'psy.mix': 'Mix',
      'psy.tone': 'Tone',
      'psy.acid': 'Acid 303',
    },
  },
  morphTable: {
    group: 'morph',
    inst: 'table',
    harmony: { roleKey: 'harmonyRole', roleDefault: 'auto', bus: 'Harmony', outBus: 'Harmony' },
    instFor: (key) => {
      if (key === 'vol') return 'table';
      if (/^(x|y|bank|tilt|drift)$/.test(key)) return 'morph';
      if (/^(rate|hold|root|scale|oct|seed|harmonyRole)$/.test(key)) return 'seq';
      return 'voice';
    },
    labels: {
      morph: 'Morph Table',
      'morph.table': 'Morph Table',
      'morph.morph': 'Morph XY',
      'morph.seq': 'Sequence',
      'morph.voice': 'Voice',
    },
  },
  chopper: {
    group: 'chopper',
    inst: 'machine',
    labels: { chopper: 'Chopper', 'chopper.machine': 'Chopper' },
  },
  gabber: {
    group: 'gabm',
    inst: 'machine',
    instFor: (key) => (key === 'vol' ? 'machine' : /^(kit|kick|tune|kdrive|tail|rumble)$/.test(key) ? 'kick' : 'brain'),
    labels: { gabm: 'Gabber Machine', 'gabm.machine': 'Gabber Machine', 'gabm.kick': 'Kick', 'gabm.brain': 'Brain' },
  },
  amon: {
    group: 'amon',
    inst: 'machine',
    instFor: (key) => (key === 'vol' ? 'machine' : /_vol$/.test(key) ? 'levels' : 'brain'),
    labels: { amon: 'Amon Machine', 'amon.machine': 'Amon Machine', 'amon.brain': 'Brain', 'amon.levels': 'Levels' },
  },
  testsignal: {
    group: 'testsignal',
    inst: 'machine',
    instFor: (key) => {
      if (key === 'vol') return 'machine';
      if (/^(scene|seed|mutate|glitch|freeze|cut|ratchet|jitter|table|tune)$/.test(key)) return 'lab';
      if (/^(pulse|sub)_/.test(key)) return 'pulse';
      if (/^(click|pip)_/.test(key)) return 'clicks';
      if (/^(word|data_.*)$/.test(key)) return 'data';
      if (/^grit_/.test(key)) return 'current';
      if (/^(width|room|echo|echo_steps)$/.test(key)) return 'space';
      return 'field';
    },
    labels: {
      testsignal: 'Test Signal',
      'testsignal.machine': 'Test Signal',
      'testsignal.lab': 'Lab / Faults',
      'testsignal.pulse': 'Pulse and Sub',
      'testsignal.clicks': 'Clicks and Pips',
      'testsignal.data': 'Data',
      'testsignal.current': 'Raw Current',
      'testsignal.field': 'Hum, Static, Beating',
      'testsignal.space': 'Space',
    },
  },
  aliens: {
    group: 'aliens',
    inst: 'contact',
    instFor: (key) => {
      if (key === 'vol') return 'contact';
      if (/^(scene|seed|dens|chaos|loose|size|key|strange)$/.test(key)) return 'brain';
      if (/^(voice_a|voice_b|talk|dialog|rate|glide|stutter|vowel|fm|voice_cut|voice_vol)$/.test(key)) return 'voices';
      if (/^(body|life|wet|body_cut|body_vol)$/.test(key)) return 'bodies';
      if (/^(hover|pulse|hover_cut|hover_vol|beam|warp|beam_vol)$/.test(key)) return 'ship';
      if (/^(radio|pulsar|radio_pitch|radio_vol)$/.test(key)) return 'radio';
      if (/^(contact|every|lead|lead_oct|vibrato|contact_vol)$/.test(key)) return 'melody';
      return 'space';
    },
    labels: {
      aliens: 'Alien Contact', 'aliens.contact': 'Alien Contact', 'aliens.brain': 'Brain', 'aliens.voices': 'Voices',
      'aliens.bodies': 'Bodies', 'aliens.ship': 'Ship', 'aliens.radio': 'Space Radio', 'aliens.melody': 'Contact Melody', 'aliens.space': 'Space',
    },
  },
  insects: {
    group: 'insects',
    inst: 'swarm',
    instFor: (key) => {
      if (key === 'vol') return 'swarm';
      if (/^(scene|seed|dens|size|swarm|agitation|flight|variety)$/.test(key)) return 'brain';
      if (/^(cut|width|room|room_size|echo)$/.test(key)) return 'space';
      return 'species';
    },
    labels: {
      insects: 'Insect Planet', 'insects.swarm': 'Insect Planet', 'insects.brain': 'Brain',
      'insects.species': 'Species', 'insects.space': 'Space',
    },
  },
  inferno: {
    group: 'inferno',
    inst: 'gate',
    instFor: (key) => {
      if (key === 'vol') return 'gate';
      if (/^(scene|seed|dens|frenzy|loose|size|near)$/.test(key)) return 'brain';
      if (/^(beast_a|beast_b|voice|answer|length|rasp|throat|beast_cut|beast_vol)$/.test(key)) return 'beasts';
      if (/^(flesh|gore|flesh_cut|flesh_vol)$/.test(key)) return 'flesh';
      if (/^(chains|iron|chain_vol|box|box_vol|steps|steps_vol)$/.test(key)) return 'iron';
      if (/^(rumble|rumble_cut|wind|fire|toll|place_vol)$/.test(key)) return 'place';
      if (/^(gate|every|gate_vol)$/.test(key)) return 'opening';
      return 'space';
    },
    labels: {
      inferno: 'Abyss Gate', 'inferno.gate': 'Abyss Gate', 'inferno.brain': 'Brain', 'inferno.beasts': 'Beasts',
      'inferno.flesh': 'Flesh and Bone', 'inferno.iron': 'Chains, Box, Steps', 'inferno.place': 'The Place', 'inferno.opening': 'The Opening', 'inferno.space': 'Space',
    },
  },
  robots: {
    group: 'robots',
    inst: 'machine',
    instFor: (key) => {
      if (key === 'vol') return 'machine';
      if (/^(scene|seed|dens|chaos|loose|swing|size|key|quant)$/.test(key)) return 'brain';
      if (/^(voice_a|voice_b|phrase|talk|dialog|rate|range|glide|stutter|vowel|fm|voice_cut|voice_vol)$/.test(key)) return 'voices';
      if (/^(move|moves|motor|travel|whine|servo_cut|servo_res|servo_vol)$/.test(key)) return 'servo';
      if (/^(hydro|pressure|hiss_tone|exhale|hydro_vol)$/.test(key)) return 'hydro';
      if (/^(gait|walk|weight|metal|ring|walk_vol)$/.test(key)) return 'walker';
      if (/^(data|data_pitch|data_vol|hum|hum_cut|hum_vol|alarm|alarm_vol)$/.test(key)) return 'signals';
      return 'space';
    },
    labels: {
      robots: 'Robot Works',
      'robots.machine': 'Robot Works',
      'robots.brain': 'Brain',
      'robots.voices': 'Voices',
      'robots.servo': 'Moves and Servos',
      'robots.hydro': 'Hydraulics',
      'robots.walker': 'Walker',
      'robots.signals': 'Data, Hum, Alarm',
      'robots.space': 'Space',
    },
  },
  hakken: {
    group: 'hkn',
    inst: 'machine',
    harmony: { roleKey: 'harmonyRole', roleDefault: 'auto', bus: 'Harmony', outBus: 'Harmony' },
    instFor: (key) => {
      if (key === 'vol') return 'machine';
      if (/^(scene|energy|chaos|seed|key|scale|stop|harmonyRole)$/.test(key)) return 'arrange';
      if (/^kick_/.test(key)) return 'kick';
      if (/^(clap|hat|brk|fx)_vol$/.test(key)) return 'drums';
      if (/^(rbass_|pad_|duck)/.test(key)) return 'bed';
      return 'synth';
    },
    labels: {
      hkn: 'Hakken Machine', 'hkn.machine': 'Hakken Machine', 'hkn.arrange': 'Arrange',
      'hkn.kick': 'Kick', 'hkn.drums': 'Drums + FX', 'hkn.synth': 'Riff Synth', 'hkn.bed': 'Bass + Pad',
    },
  },
  technoRiff: {
    group: 'riff',
    inst: 'riff',
    harmony: { roleKey: 'harmonyRole', roleDefault: 'auto', bus: 'Harmony', outBus: 'Harmony' },
    instFor: (key) => (key === 'vol' ? 'riff' : 'brain'),
    labels: {
      riff: 'Techno Riff',
      'riff.riff': 'Techno Riff',
      'riff.brain': 'Riff Brain',
      'riff.voice': 'Voice',
    },
  },
  technoPhrase: {
    group: 'tphrase',
    inst: 'phrase',
    instFor: (key) => {
      if (key === 'vol') return 'phrase';
      if (/^(style|seed|follow|root|oct|dens|variation|harm|slides|push|gate|move|fshape|engine|bars|sync)$/.test(key)) return 'brain';
      return 'osc';
    },
    labels: {
      tphrase: 'Techno Phrase',
      'tphrase.phrase': 'Techno Phrase',
      'tphrase.brain': 'Phrase Brain',
      'tphrase.osc': 'Acid 303 W',
    },
  },
  minimalist: {
    group: 'mini',
    inst: 'machine',
    harmony: { roleKey: 'harmonyRole', roleDefault: 'auto', bus: 'Harmony', outBus: 'Harmony' },
    instFor: (key) => (/^(steady|drifter|builder|additive|arp|pulse|bass|swell)_/.test(key) ? key.split('_')[0] : 'machine'),
    labels: { mini: 'Minimalist Machine', 'mini.machine': 'Composer' },
  },
  birds: {
    group: 'birds',
    inst: 'main',
    instFor: (key) => (key === 'vol' ? 'main' : /^(bird_a|bird_b|sing|answer|ornament|song_vol)$/.test(key) ? 'song' : /^(call|calls|call_vol)$/.test(key) ? 'calls' : /^(flock|wings|flock_vol)$/.test(key) ? 'flock' : /^(beast|menace|rasp|beast_vol)$/.test(key) ? 'beast' : 'sky'),
    labels: {
      birds: 'Birds', 'birds.main': 'Birds',
      'birds.song': 'Songbirds', 'birds.calls': 'Calls', 'birds.flock': 'Flock',
      'birds.beast': 'Predators', 'birds.sky': 'Sky',
    },
  },
  grids: {
    group: 'grids',
    inst: 'drums',
    instFor: (key) => (key === 'vol' ? 'drums' : 'brain'),
    labels: {
      grids: 'Grids',
      'grids.drums': 'Grids',
      'grids.brain': 'Grid Brain',
    },
  },
  benjolin: {
    group: 'benjolin',
    inst: 'machine',
    harmony: { roleKey: 'harmonyRole', roleDefault: 'auto', bus: 'Harmony', outBus: 'Harmony' },
    instFor: (key) => {
      if (key === 'vol') return 'machine';
      if (/^(cut|res|dec)$/.test(key)) return 'voice';
      return 'brain';
    },
    labels: {
      benjolin: 'Benjolin',
      'benjolin.machine': 'Benjolin',
      'benjolin.brain': 'Rungler',
      'benjolin.voice': 'Voice',
    },
  },
  rings: {
    group: 'rings',
    inst: 'pluck',
    harmony: { roleKey: 'harmonyRole', roleDefault: 'auto', bus: 'Harmony', outBus: 'Harmony' },
    instFor: (key) => {
      if (key === 'vol') return 'pluck';
      if (/^(cut|res)$/.test(key)) return 'exciter';
      if (/^cv(In|Pitch|Mod|Gate|Mode)$/.test(key)) return 'router';
      return 'brain';
    },
    labels: {
      rings: 'Rings',
      'rings.pluck': 'Rings',
      'rings.brain': 'Resonator',
      'rings.exciter': 'Exciter',
      'rings.router': 'CV Router',
    },
  },
  dub: {
    group: 'dubmachine',
    inst: 'machine',
    instFor: (key) => {
      if (key === 'vol') return 'machine';
      if (/^(kit|kick|snare|hats|perc|swing)$/.test(key)) return 'drums';
      if (/^bass/.test(key)) return 'bass';
      if (/^(skank.*|organ|hook.*)$/.test(key)) return 'chords';
      if (/^(operator|throws|echo.*|feedback|space|bigknob|dark|siren|fx|tape)$/.test(key)) return 'desk';
      return 'riddim';
    },
    labels: { dubmachine: 'Dub Machine', 'dubmachine.machine': 'Dub Machine', 'dubmachine.riddim': 'Riddim', 'dubmachine.drums': 'Drums', 'dubmachine.bass': 'Bass', 'dubmachine.chords': 'Skank and Hook', 'dubmachine.desk': 'Desk' },
  },
  akkordMachine: {
    group: 'akkord',
    inst: 'machine',
    harmony: { roleKey: 'harmonyRole', roleDefault: 'auto', bus: 'Harmony', outBus: 'Harmony' },
    labels: { akkord: 'Akkord Machine', 'akkord.machine': 'Akkord Machine' },
  },
  darkDrone: {
    group: 'dark',
    inst: 'machine',
    harmony: { roleKey: 'harmonyRole', roleDefault: 'auto', bus: 'Harmony', outBus: 'Harmony' },
    instFor: (key) => {
      if (key === 'vol') return 'machine';
      const m = /^(abyss|rust|grind|shroud|iron|glass|shard|frost|void|gates|crack|noise)_/.exec(key);
      return m ? m[1] : 'brain';
    },
    labels: {
      dark: 'Dark Drone', 'dark.machine': 'Dark Drone', 'dark.brain': 'Dark Brain',
      'dark.abyss': 'Abyss Sub', 'dark.rust': 'Rust Bass', 'dark.grind': 'Grind Bass', 'dark.shroud': 'Shroud', 'dark.iron': 'Bowed Iron', 'dark.glass': 'Glass', 'dark.shard': 'Glass Edge', 'dark.frost': 'Frost', 'dark.void': 'Void Wind', 'dark.gates': 'Hell Gates', 'dark.crack': 'Cracking Planets', 'dark.noise': 'Distortion Noise',
    },
  },
  drone: {
    group: 'drone',
    inst: 'machine',
    harmony: { roleKey: 'harmonyRole', roleDefault: 'auto', bus: 'Harmony', outBus: 'Harmony' },
    instFor: (key) => {
      if (key === 'vol') return 'machine';
      const m = /^(earth|low|glow|shimmer|strings|violin|organ|choir|theremin|wind|surf|radio|glass|bells|birds)_/.exec(key);
      return m ? m[1] : 'brain';
    },
    labels: {
      drone: 'Drone Machine', 'drone.machine': 'Drone Machine', 'drone.brain': 'Drone Brain',
      'drone.earth': 'Earth', 'drone.low': 'Low', 'drone.glow': 'Glow', 'drone.shimmer': 'Shimmer',
      'drone.strings': 'Strings', 'drone.violin': 'Violin', 'drone.organ': 'Organ', 'drone.choir': 'Choir',
      'drone.theremin': 'Theremin', 'drone.wind': 'Singing Wind', 'drone.surf': 'Tape Surf',
      'drone.radio': 'Radio', 'drone.glass': 'Glass', 'drone.bells': 'Bells', 'drone.birds': 'Birds',
    },
  },
  sakamoto: {
    group: 'sakamoto',
    inst: 'machine',
    harmony: { roleKey: 'harmonyRole', roleDefault: 'auto', bus: 'Harmony', outBus: 'Harmony' },
    instFor: (key) => (key === 'vol' ? 'machine' : /^haze_/.test(key) ? 'haze' : key === 'grain_vol' ? 'grains' : key === 'hiss_vol' ? 'tape' : 'piano'),
    labels: {
      sakamoto: 'Sakamoto Machine', 'sakamoto.machine': 'Sakamoto Machine', 'sakamoto.piano': 'Piano',
      'sakamoto.haze': 'Haze', 'sakamoto.grains': 'Grains', 'sakamoto.tape': 'Tape',
    },
  },
  fm6Synth: {
    group: 'fm6',
    inst: 'main',
    instFor: () => 'main',
    presetInst: 'main',
    presets: () => fm6PresetMap(),
    labels: { fm6: 'FM6 Synth', 'fm6.main': 'FM6 Synth' },
  },
  aetherPads: {
    group: 'aether',
    inst: 'pads',
    harmony: { roleKey: 'harmonyRole', roleDefault: 'auto', bus: 'Harmony', outBus: 'Harmony' },
    instFor: (key) => {
      if (key === 'vol') return 'pads';
      if (/^(preset|bright|motion|att|rel|cut|hp|width|dyn|room|size)$/.test(key)) return 'voice';
      return 'harmony';
    },
    labels: {
      aether: 'Aether Pads',
      'aether.pads': 'Aether Pads',
      'aether.harmony': 'Pad Harmony',
      'aether.voice': 'Pad Voice',
    },
  },
  marbles: {
    group: 'marbles',
    inst: 'machine',
    harmony: { roleKey: 'harmonyRole', roleDefault: 'auto', bus: 'Harmony', outBus: 'Harmony' },
    instFor: (key) => {
      if (key === 'vol') return 'machine';
      if (/^(rate|bias|gateLen)$/.test(key)) return 't';
      if (/^(xSpread|xBias|xSteps|yRel)$/.test(key)) return 'x';
      return 'brain';
    },
    labels: {
      marbles: 'Marbles',
      'marbles.machine': 'Marbles',
      'marbles.brain': 'Marbles Brain',
      'marbles.t': 'T Gates',
      'marbles.x': 'X / Y',
    },
  },
  marblesCv: {
    group: 'marbles',
    inst: 'cv',
    labels: { marbles: 'Marbles', 'marbles.cv': 'Marbles CV' },
  },
  granular: {
    group: 'grain',
    inst: 'trio',
    presetInst: 'trio',
    presets: () => granular?.presets || {},
    instFor: (key) => {
      if (key === 'vol') return 'trio';
      const m = /^g([123])_/.exec(key);
      return m ? `g${m[1]}` : 'trio';
    },
    labels: {
      grain: 'Granular Trio',
      'grain.trio': 'Granular Trio',
      'grain.g1': 'Voice 1 · pad',
      'grain.g2': 'Voice 2 · rhythm',
      'grain.g3': 'Voice 3 · texture',
    },
  },
  jazzPad: {
    group: 'jazzpad',
    inst: 'pad',
    harmony: { roleKey: 'harmonyRole', roleDefault: 'auto', bus: 'Harmony', outBus: 'Jazz' },
    instFor: (key) => {
      if (key === 'vol') return 'pad';
      if (/^(cut|verb)$/.test(key)) return 'tone';
      return 'brain';
    },
    labels: {
      jazzpad: 'Jazz Pad',
      'jazzpad.pad': 'Jazz Pad',
      'jazzpad.brain': 'Pad Brain',
      'jazzpad.tone': 'Pad Tone',
    },
  },
  jazzBass: {
    group: 'jazzbass',
    inst: 'bass',
    harmony: { linkKey: 'link', roleDefault: 'follow', bus: 'Jazz', outBus: '' },
    instFor: (key) => (key === 'vol' ? 'bass' : 'brain'),
    labels: {
      jazzbass: 'Jazz Bass',
      'jazzbass.bass': 'Jazz Bass',
      'jazzbass.brain': 'Bass Brain',
    },
  },
  jazzSolo: {
    group: 'jazzsolo',
    inst: 'solo',
    harmony: { linkKey: 'link', roleDefault: 'follow', bus: 'Jazz', outBus: '' },
    instFor: (key) => {
      if (key === 'vol') return 'solo';
      if (/^(cut|verb)$/.test(key)) return 'tone';
      return 'brain';
    },
    labels: {
      jazzsolo: 'Jazz Solo',
      'jazzsolo.solo': 'Jazz Solo',
      'jazzsolo.brain': 'Solo Brain',
      'jazzsolo.tone': 'Solo Tone',
    },
  },
  jazzDrummer: {
    group: 'jazzdr',
    inst: 'drums',
    harmony: { linkKey: 'link', roleDefault: 'follow', bus: 'Jazz', outBus: '' },
    instFor: (key) => (key === 'vol' ? 'drums' : 'brain'),
    labels: {
      jazzdr: 'Jazz Drummer',
      'jazzdr.drums': 'Jazz Drummer',
      'jazzdr.brain': 'Jazz Drummer Brain',
    },
  },
};
// Runtime factories of external instruments imported in this browser.
const externalHelperFactories = Object.create(null);
const BUILTIN_HELPER_CALLS = new Set(Object.keys(HELPER_INSTRUMENTS));
const RESERVED_PANEL_CALLS = new Set(['slider', 'sliderWithID', 'core', 'mini', 'tonal', 'wa', 'cm']);

// Declarative options for helper params: `options: ['Name', ...]` in the
// helper's params manifest turns a numeric slider into a TONE select. The track
// keeps its slider(...) literal so the same code still runs in stock strudel.cc.
function helperParamDef(path, key) {
  if (!Array.isArray(path) || path.length < 3) return null;
  const [group, inst] = path;
  const factories = {
    sakamoto, windchimes, idmDrummer, baliDrummer, khmerDrummer, koreanDrummer, eweDrummer, thaiDrummer, dnbDrummer, jungleDrummer, dubstep, psy, robots, aliens, akkordMachine, insects, inferno, dub, testsignal, hakken, gabber, amon, chopper, drone, darkDrone, morphTable, technoRiff, technoPhrase, grids,
    benjolin, rings, marbles, aetherPads, fm6Synth, jazzPad, jazzBass, jazzSolo, jazzDrummer,
    glassHat, ghostWood, foleyBed, granular, minimalist, birds,
  };
  for (const [call, spec] of Object.entries(HELPER_INSTRUMENTS)) {
    if (spec.group !== group) continue;
    const fn = factories[call] || externalHelperFactories[call];
    if (!fn?.params) continue;
    const targetInst = typeof spec.instFor === 'function' ? spec.instFor(key) : spec.inst;
    if (targetInst !== inst) continue;
    const found = fn.params.find((p) => p.key === key);
    if (found) return found;
  }
  return null;
}

const HELPER_CALL_RE = /\b([A-Za-z_$][\w$]*)\s*\(\s*$/;

function scanSliders(src) {
  const sites = [];
  const names = {}; // 'drums.kick' → 'Kick'
  const keys = []; // keys[depth] — последний ключ на этом уровне вложенности
  const helpers = []; // helpers[depth] — описание helper-вызова
  let depth = 0;
  let i = 0;
  const n = src.length;
  const isWord = (c) => /[A-Za-z0-9_$]/.test(c);
  const helperSegs = (spec, key) => {
    const inst = typeof spec.instFor === 'function' ? spec.instFor(key || '') : spec.inst;
    return [spec.group, inst];
  };
  const pathSegs = (d) => {
    const out = [];
    for (let k = 1; k <= d; k++) {
      if (helpers[k]) out.push(...helperSegs(helpers[k], keys[k]));
      if (keys[k]) out.push(keys[k]);
    }
    return out;
  };
  const pathAt = (d) => pathSegs(d).join('.');

  while (i < n) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') {
      const e = src.indexOf('\n', i);
      i = e < 0 ? n : e + 1;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      const e = src.indexOf('*/', i + 2);
      i = e < 0 ? n : e + 2;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      i++;
      while (i < n) {
        if (src[i] === '\\') { i += 2; continue; }
        if (src[i] === c) { i++; break; }
        i++;
      }
      continue;
    }
    if (c === '{') {
      depth++;
      keys[depth] = null;
      helpers[depth] = null;
      const call = HELPER_CALL_RE.exec(src.slice(Math.max(0, i - 64), i));
      const spec = call && HELPER_INSTRUMENTS[call[1]];
      if (spec) {
        helpers[depth] = spec;
        for (const [p, label] of Object.entries(spec.labels || {})) names[p] = label;
      }
      i++;
      continue;
    }
    if (c === '}') {
      keys[depth] = null;
      helpers[depth] = null;
      depth = Math.max(0, depth - 1);
      i++;
      continue;
    }
    if (c === '[' || c === ']' || c === '(' || c === ')') {
      i++;
      continue;
    }
    if (isWord(c)) {
      let j = i + 1;
      while (j < n && isWord(src[j])) j++;
      const word = src.slice(i, j);
      // `word:` — это ключ объекта (не `word::`, не тернарник)
      let k = j;
      while (k < n && (src[k] === ' ' || src[k] === '\t')) k++;
      if (src[k] === ':' && src[k + 1] !== ':') {
        // `name: 'Kick'` — подпись объекта, в котором стоит. Путь берём ДО
        // того, как перезапишем keys[depth] словом `name`.
        if (word === 'name') {
          let q = k + 1;
          while (q < n && /\s/.test(src[q])) q++;
          const quote = src[q];
          if (quote === "'" || quote === '"' || quote === '`') {
            let e = q + 1;
            let out = '';
            while (e < n && src[e] !== quote) {
              if (src[e] === '\\') { out += src[e + 1] ?? ''; e += 2; continue; }
              out += src[e];
              e++;
            }
            names[pathAt(depth)] = out;
            i = e + 1;
            continue;
          }
        }
        keys[depth] = word;
        i = k + 1;
        continue;
      }
      if (word === 'slider' && src[j] === '(') {
        sites.push({ pos: i, path: pathSegs(depth) });
      }
      i = j;
      continue;
    }
    i++;
  }
  return { sites, names };
}

// id слайдера = 'slider_' + смещение первого аргумента (так его печёт
// транспилятор). scanSliders даёт смещение слова `slider`, поэтому идём до
// первой скобки и первого непустого символа.
function sliderArgStart(src, pos) {
  let i = src.indexOf('(', pos);
  if (i < 0) return -1;
  i++;
  while (i < src.length && /\s/.test(src[i])) i++;
  return i;
}

// The transpiler reads slider(value, min, max, step) from the AST, but a
// negative literal is a UnaryExpression (`-2`), so `.value` / `.raw` are
// undefined: the widget then reports value NaN and min 0. Read the four
// numbers from the source instead — the panel must not depend on that quirk.
const SLIDER_NUM = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/;
function sliderNumbers(src, pos) {
  let i = src.indexOf('(', pos);
  if (i < 0) return [];
  i++;
  const out = [];
  while (out.length < 4) {
    while (i < src.length && /\s/.test(src[i])) i++;
    const m = SLIDER_NUM.exec(src.slice(i));
    if (!m) break;
    out.push(Number(m[0]));
    i += m[0].length;
    while (i < src.length && /\s/.test(src[i])) i++;
    if (src[i] === ',') { i++; continue; }
    break;
  }
  return out;
}

function sliderVarName(src, pos) {
  const before = src.slice(Math.max(0, pos - 64), pos);
  const m = /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*$/.exec(before);
  return m ? m[1] : '';
}

// Effective volumes for the eval that is about to start: muted / non-soloed
// instruments begin at 0 instead of the document's base value.
function computeInitOverrides(src) {
  const map = new Map();
  if (!muted.size && !soloed.size && !subMuted.size && !subSoloed.size) return map;
  const { sites } = scanSliders(src);
  for (const s of sites) {
    const p = s.path;
    if (p.length < 3) continue;
    const k = { path: p, name: p[p.length - 1] };
    if (!isGainKnob(k)) continue;
    const nums = sliderNumbers(src, s.pos);
    const base = nums.length ? nums[0] : 0;
    const eff = effectiveGain(k, base);
    if (eff !== base) {
      const start = sliderArgStart(src, s.pos);
      if (start >= 0) map.set('slider_' + start, eff);
    }
  }
  return map;
}

// HOLD bar is live state (never written to the document), so a plain eval would
// start the new pattern with the code default 0 and the engine would play the
// first section for a moment before the post-eval restore arrives. Seed the
// same override the mute lanes use, so the very first hap already sits on the
// held section. Scoped to the transport that is actually in HOLD in the new code.
function holdBarInitOverride(src, map) {
  if (!inHold() || !holdBarName) return;
  const { sites } = scanSliders(src);
  let hold = null;
  let playSite = null;
  for (const s of sites) {
    if (s.path.length) continue;
    const name = sliderVarName(src, s.pos);
    if (name === holdBarName) hold = s;
    else if (name === transportName) playSite = s;
  }
  if (!hold) return;
  if (playSite) {
    const a = sliderNumbers(src, playSite.pos);
    if (a.length >= 3 && Math.round(a[0]) !== Math.round(a[2])) return;
  }
  const start = sliderArgStart(src, hold.pos);
  if (start >= 0) map.set('slider_' + start, holdBarCache);
}

// `$:`-блоки по порядку. Для каждого собираем: group.inst, которые он
// упоминает; сэмплы `s('…')` (база + индекс `:N`); и vol-пути — по текущему
// значению gain в hap'е понимаем, чей это звук (gain в hap уже число).
function sampleParts(lit) {
  const raw = lit.trim();
  const m = /:(\d+)/.exec(raw);
  const mult = /\*(\d+)/.exec(raw);
  return {
    base: raw.split(/[:\/*!?@\s]/)[0].trim(),
    n: m ? Number(m[1]) : null,
    steps: mult ? Number(mult[1]) : null,
  };
}
function laneSamples(text) {
  const out = [];
  const re = /\b(?:s|sound)\(\s*(['"`])([^'"`]+)\1/g;
  let m;
  while ((m = re.exec(text))) out.push(sampleParts(m[2]));
  return out;
}
// `$: rhodes(PAD, …)` has no literal s('…') on the lane itself — the sound
// source lives inside the helper. Pull it from the helper definition so the
// activity dot still lights for lanes built by a voice function.
function helperSamples(src, name) {
  if (!/^[A-Za-z_$][\w$]*$/.test(name)) return [];
  const lines = src.split('\n');
  const head = new RegExp(`^(?:const|let|var)\\s+${name}\\s*=`);
  const start = lines.findIndex((l) => head.test(l));
  if (start < 0) return [];
  let text = '';
  for (let i = start; i < lines.length; i++) {
    if (i > start && /^(?:const|let|var|\$:|samples\s*\()/.test(lines[i])) break;
    text += lines[i] + '\n';
  }
  return laneSamples(text);
}
function scanLanes(src, sites) {
  const instruments = new Set();
  for (const s of sites) {
    if (s.path.length >= 2) instruments.add(`${s.path[0]}.${s.path[1]}`);
  }
  const known = [...instruments];
  const helperInsts = (text, insts) => {
    for (const [call, spec] of Object.entries(HELPER_INSTRUMENTS)) {
      if (new RegExp(`\\b${call}\\s*\\(`).test(text)) insts.add(`${spec.group}.${spec.inst}`);
    }
    return insts;
  };
  const lines = src.split('\n');
  const lanes = [];
  let searchPos = 0;
  let i = 0;
  while (i < lines.length) {
    if (!lines[i].startsWith('$:')) { i++; continue; }
    const block = [lines[i]];
    i++;
    while (i < lines.length) {
      const line = lines[i];
      if (line.trim() === '' || /^\s/.test(line)) { block.push(line); i++; continue; }
      break;
    }
    const text = block.join('\n');
    const insts = new Set();
    for (const inst of known) {
      const [g, name] = inst.split('.');
      if (new RegExp(`\\b${g}\\.${name}\\b`).test(text)) insts.add(inst);
    }
    helperInsts(text, insts);
    const samples = laneSamples(text);
    if (!samples.length) {
      const calls = [...text.matchAll(/\b([A-Za-z_$][\w$]*)\s*\(/g)].map((m) => m[1]);
      for (const name of new Set(calls)) {
        samples.push(...helperSamples(src, name));
      }
    }
    if (/grainChain\b/.test(text)) {
      for (const inst of known) if (inst.endsWith('.grain')) insts.add(inst);
      samples.push({ base: 'funkydrummer', n: null });
    }
    const orbits = [...text.matchAll(/\.orbit\(\s*(\d+)\s*\)/g)].map((m) => Number(m[1]));
    const label = /\.label\(\s*['"]([^'"]+)['"]\s*\)/.exec(text)?.[1] || null;
    const from = src.indexOf(text, searchPos);
    const to = from >= 0 ? from + text.length : -1;
    if (from >= 0) searchPos = to;
    lanes.push({ insts, samples, orbits, label, text, from, to, vols: [...insts].map((x) => `${x}.vol`) });
  }
  // Native-arrange tracks have one `$: arrange(...)` line and keep every layer
  // inside scene()/stack(...); fall back to the top-level stack arguments.
  if (!lanes.some((l) => l.insts.size > 0)) {
    for (const arg of stackArgTexts(src)) {
      const insts = new Set();
      for (const inst of known) {
        const [g, name] = inst.split('.');
        if (new RegExp(`\\b${g}\\.${name}\\b`).test(arg)) insts.add(inst);
      }
      helperInsts(arg, insts);
      const label = /\.label\(\s*['"]([^'"]+)['"]\s*\)/.exec(arg)?.[1] || null;
      if (label && known.includes(label)) insts.add(label);
      if (!insts.size) continue;
      const samples = laneSamples(arg);
      if (!samples.length) {
        const calls = [...arg.matchAll(/\b([A-Za-z_$][\w$]*)\s*\(/g)].map((m) => m[1]);
        for (const name of new Set(calls)) samples.push(...helperSamples(src, name));
      }
      const orbits = [...arg.matchAll(/\.orbit\(\s*(\d+)\s*\)/g)].map((m) => Number(m[1]));
      lanes.push({ insts, samples, orbits, label, text: arg, from: -1, to: -1, vols: [...insts].map((x) => `${x}.vol`) });
    }
  }
  return lanes;
}

// Snapshot lanes + slider values straight from the new source, before eval.
// The scheduler can fire its first haps inside evaluate(), i.e. before
// buildKnobs() has rebuilt the widgets; metering must already know the track.
function syncActivitySource(src) {
  const { sites } = scanSliders(src);
  activityLanes = scanLanes(src, sites);
  activityKnobs = [];
  for (const s of sites) {
    if (!s.path.length) continue;
    const args = sliderNumbers(src, s.pos);
    activityKnobs.push({
      path: s.path,
      name: s.path[s.path.length - 1],
      value: args.length ? args[0] : 0,
    });
  }
}

// Top-level argument texts of every `stack(...)` call in the source.
function stackArgTexts(src) {
  const out = [];
  const n = src.length;
  let i = 0;
  let quote = null;
  while (i < n) {
    const c = src[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      i++;
      continue;
    }
    if (c === '/' && src[i + 1] === '/') {
      const e = src.indexOf('\n', i);
      i = e < 0 ? n : e + 1;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      const e = src.indexOf('*/', i + 2);
      i = e < 0 ? n : e + 2;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      quote = c;
      i++;
      continue;
    }
    if (!/[A-Za-z_$]/.test(c) || (i > 0 && /[\w$.]/.test(src[i - 1]))) {
      i++;
      continue;
    }
    let j = i;
    while (j < n && /[\w$]/.test(src[j])) j++;
    const word = src.slice(i, j);
    if (word === 'stack' && src[j] === '(') {
      let k = j + 1;
      let depth = 1;
      let start = k;
      let q = null;
      while (k < n && depth > 0) {
        const ch = src[k];
        if (q) {
          if (ch === '\\') { k += 2; continue; }
          if (ch === q) q = null;
          k++;
          continue;
        }
        if (ch === '/' && src[k + 1] === '/') {
          const e = src.indexOf('\n', k);
          k = e < 0 ? n : e + 1;
          continue;
        }
        if (ch === '/' && src[k + 1] === '*') {
          const e = src.indexOf('*/', k + 2);
          k = e < 0 ? n : e + 2;
          continue;
        }
        if (ch === "'" || ch === '"' || ch === '`') {
          q = ch;
          k++;
          continue;
        }
        if (ch === '(' || ch === '[' || ch === '{') depth++;
        else if (ch === ')' || ch === ']' || ch === '}') {
          depth--;
          if (depth === 0) { out.push(src.slice(start, k)); break; }
        } else if (ch === ',' && depth === 1) {
          out.push(src.slice(start, k));
          start = k + 1;
        }
        k++;
      }
      i = k;
      continue;
    }
    i = j;
  }
  return out.map((s) => s.trim()).filter(Boolean);
}

function balancedParen(src, open) {
  let depth = 0;
  let quote = null;
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      quote = c;
      continue;
    }
    if (c === '(') depth++;
    else if (c === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

// Instrument chains inside scene()/helpers: s(...), note(...), sound(...)
// with their method chains. `$:` lanes cover the old form; this finds the
// arrange form where the chains live in scene().
function scanChains(src, known) {
  const chains = [];
  let i = 0;
  let quote = null;
  while (i < src.length) {
    const c = src[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      i++;
      continue;
    }
    if (c === '/' && src[i + 1] === '/') {
      const e = src.indexOf('\n', i);
      i = e < 0 ? src.length : e + 1;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      const e = src.indexOf('*/', i + 2);
      i = e < 0 ? src.length : e + 2;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      quote = c;
      i++;
      continue;
    }
    if (!/[A-Za-z_$]/.test(c) || (i > 0 && /[\w$.]/.test(src[i - 1]))) {
      i++;
      continue;
    }
    let j = i;
    while (j < src.length && /[\w$]/.test(src[j])) j++;
    const word = src.slice(i, j);
    if (word === 's' || word === 'note' || word === 'sound') {
      let k = j;
      while (k < src.length && /\s/.test(src[k])) k++;
      if (src[k] === '(') {
        const close = balancedParen(src, k);
        if (close > k) {
          let pos = close + 1;
          while (pos < src.length) {
            let t = pos;
            while (t < src.length && /\s/.test(src[t])) t++;
            if (src[t] === '/' && src[t + 1] === '/') {
              const e = src.indexOf('\n', t);
              pos = e < 0 ? src.length : e + 1;
              continue;
            }
            if (src[t] === '/' && src[t + 1] === '*') {
              const e = src.indexOf('*/', t + 2);
              pos = e < 0 ? src.length : e + 2;
              continue;
            }
            if (src[t] !== '.') break;
            let u = t + 1;
            while (u < src.length && /[\w$]/.test(src[u])) u++;
            if (u === t + 1) break;
            let v = u;
            while (v < src.length && /\s/.test(src[v])) v++;
            if (src[v] === '(') {
              const e = balancedParen(src, v);
              if (e < 0) break;
              pos = e + 1;
            } else {
              pos = u;
            }
          }
          const text = src.slice(i, pos);
          const insts = new Set();
          for (const inst of known) {
            const [g, name] = inst.split('.');
            if (new RegExp(`\\b${g}\\.${name}\\b`).test(text)) insts.add(inst);
          }
          const samples = laneSamples(text);
          const label = /\.label\(\s*['"]([^'"]+)['"]\s*\)/.exec(text)?.[1] || null;
          chains.push({ insts, samples, label, text, from: i, to: pos });
          i = pos;
          continue;
        }
      }
    }
    i = j;
  }
  return chains;
}

// ── Pattern library (Phase 1) ────────────────────────────────────
// The library is an index of the track's own `const` patterns. It never stores
// pattern data: Insert writes a snippet at the cursor, Gate replaces/appends
// `.struct(expr)` on a lane. The code stays the source of truth; Cmd+Z is undo.
let patternSources = [];
let patternKind = 'all';
// Baked modulations are persisted as an `// @mods [...]` comment in the track:
// portable (travels with the file), survives reload, ignored by eval. The code
// stays the single source of truth — the panel only reads/writes the marker.
const MODS_PREFIX = '// @mods';
let paramSlots = []; // derived from the marker on each render: { lane, method, expr, prev }

function readMods(src) {
  const line = String(src || '')
    .split('\n')
    .find((l) => l.startsWith(MODS_PREFIX));
  if (!line) return [];
  try {
    const arr = JSON.parse(line.slice(MODS_PREFIX.length).trim());
    return Array.isArray(arr)
      ? arr.filter((s) => s && typeof s.method === 'string' && typeof s.expr === 'string')
      : [];
  } catch {
    return [];
  }
}

function modsLine(slots) {
  return `${MODS_PREFIX} ${JSON.stringify(slots)}`;
}

function lineStart(src, i) {
  const lines = src.split('\n');
  let start = 0;
  for (let k = 0; k < i; k++) start += lines[k].length + 1;
  return start;
}

// Rewrites (or inserts/removes) the marker. Does not evaluate; callers do.
function writeMods(slots) {
  const ed = mirror?.editor;
  if (!ed) return;
  const src = ed.state.doc.toString();
  const lines = src.split('\n');
  const i = lines.findIndex((l) => l.startsWith(MODS_PREFIX));
  if (!slots.length) {
    if (i < 0) return;
    let start = lineStart(src, i);
    let end = start + lines[i].length;
    if (src[end] === '\n') end += 1;
    else if (start > 0 && src[start - 1] === '\n') start -= 1;
    ed.dispatch({ changes: { from: start, to: end, insert: '' } });
    return;
  }
  const line = modsLine(slots);
  if (i >= 0) {
    const start = lineStart(src, i);
    ed.dispatch({ changes: { from: start, to: start + lines[i].length, insert: line } });
  } else {
    const at = src.length;
    const pre = src.length && !src.endsWith('\n') ? '\n' : '';
    ed.dispatch({ changes: { from: at, to: at, insert: `${pre}${line}\n` } });
  }
}

// TONE stack layout is persisted as an `// @tone {"group":stack}` comment in
// the track: the same idea as `// @mods` (portable, ignored by eval). Only
// non-zero stacks are stored; a group on stack 0 has no entry.
const TONE_PREFIX = '// @tone';

function readToneLayout(src) {
  const line = String(src || '')
    .split('\n')
    .find((l) => l.startsWith(TONE_PREFIX));
  if (!line) return {};
  try {
    const obj = JSON.parse(line.slice(TONE_PREFIX.length).trim());
    return obj && typeof obj === 'object' ? obj : {};
  } catch {
    return {};
  }
}

// Rewrites (or inserts/removes) the marker. Does not evaluate: it is a comment.
function writeToneLayout() {
  const ed = mirror?.editor;
  if (!ed) return;
  const src = ed.state.doc.toString();
  const layout = {};
  for (const [g, s] of stackOfGroup) {
    const n = clamp(Math.round(s), 0, 2);
    if (n > 0) layout[g] = n;
  }
  const line = Object.keys(layout).length ? `${TONE_PREFIX} ${JSON.stringify(layout)}` : null;
  const lines = src.split('\n');
  const i = lines.findIndex((l) => l.startsWith(TONE_PREFIX));
  if (!line) {
    if (i < 0) return;
    let start = lineStart(src, i);
    let end = start + lines[i].length;
    if (src[end] === '\n') end += 1;
    else if (start > 0 && src[start - 1] === '\n') start -= 1;
    ed.dispatch({ changes: { from: start, to: end, insert: '' } });
    return;
  }
  if (i >= 0) {
    const start = lineStart(src, i);
    ed.dispatch({ changes: { from: start, to: start + lines[i].length, insert: line } });
  } else {
    const at = src.length;
    const pre = src.length && !src.endsWith('\n') ? '\n' : '';
    ed.dispatch({ changes: { from: at, to: at, insert: `${pre}${line}\n` } });
  }
}

function laneLabel(lane, index) {
  return (
    lane.label ||
    [...lane.insts].join(', ') ||
    lane.samples.map((s) => s.base).filter(Boolean).join(', ') ||
    `lane ${index + 1}`
  );
}

function patternLanes() {
  const src = editorCode();
  const { sites } = scanSliders(src);
  const known = new Set(
    sites.filter((s) => s.path.length >= 2).map((s) => `${s.path[0]}.${s.path[1]}`),
  );
  // Target exact chains, not whole `$:` lanes: a lane can stack several
  // instruments, and `.struct` must land on the right one.
  return scanChains(src, known).filter(
    (chain) =>
      chain.samples.length + chain.insts.size > 0 &&
      /\b(s|note|sound)\s*\(/.test(chain.text),
  );
}

function callEnd(text, open) {
  let depth = 0;
  let quote = null;
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      quote = c;
      continue;
    }
    if (c === '(') depth++;
    else if (c === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function insertPatternSnippet(snippet) {
  const ed = mirror?.editor;
  if (!ed) return;
  const pos = ed.state.selection.main.head;
  ed.dispatch({ changes: { from: pos, to: pos, insert: snippet } });
  mirror.evaluate?.().catch((err) => setStatus(err.message, true));
  setStatus(`inserted ${snippet}`);
}

function patternInsertPos(src) {
  const lines = src.split('\n');
  let i = 0;
  let block = false;
  while (i < lines.length) {
    const line = lines[i];
    if (block) {
      if (line.includes('*/')) block = false;
      i++;
      continue;
    }
    if (/^\s*$/.test(line) || /^\s*\/\//.test(line)) {
      i++;
      continue;
    }
    if (/^\s*\/\*/.test(line)) {
      if (!line.includes('*/')) block = true;
      i++;
      continue;
    }
    break;
  }
  return lines.slice(0, i).join('\n').length + (i ? 1 : 0);
}

function extractInlinePatterns() {
  const ed = mirror?.editor;
  if (!ed) return;
  const src = ed.state.doc.toString();
  const inline = scanInlinePatterns(src);
  if (!inline.length) {
    setStatus('no inline m(...) patterns');
    return;
  }
  const at = patternInsertPos(src);
  const uses = inline.reduce((n, p) => n + p.ranges.length, 0);
  const toAdd = inline.filter((p) => !p.reuse);
  const reused = inline.length - toAdd.length;
  const header = src.includes('// Extracted patterns (panel)') ? '' : '// Extracted patterns (panel)\n';
  const block = toAdd.length
    ? header + toAdd.map((p) => `const ${p.name} = ${p.text}`).join('\n') + '\n\n'
    : '';
  const changes = [];
  for (const p of inline) {
    for (const r of p.ranges) {
      changes.push({ from: r.from, to: r.to, insert: p.reuse || p.name });
    }
  }
  if (toAdd.length) changes.push({ from: at, to: at, insert: block });
  changes.sort((a, b) => a.from - b.from);
  ed.dispatch({ changes });
  mirror.evaluate?.().catch((err) => setStatus(err.message, true));
  setStatus(
    `reused ${reused}, extracted ${toAdd.length} pattern${toAdd.length === 1 ? '' : 's'} (${uses} uses)`,
  );
  renderPatternLibrary();
}

const MOD_TEMPLATES = {
  lfoUnit: { base: 'lfo', make: (name) => `const ${name} = sine.slow(4).range(0.2, 0.8)` },
  lfoHz: { base: 'lfoCut', make: (name) => `const ${name} = sine.slow(4).range(300, 3000)` },
  stepUnit: {
    base: 'step',
    make: (name) =>
      `const ${name} = signal((t) => [0, 1, .5, .25][Math.floor(t * 4) % 4]).range(0.2, 0.8)`,
  },
  stepHz: {
    base: 'stepCut',
    make: (name) =>
      `const ${name} = signal((t) => [0, 1, .5, .25][Math.floor(t * 4) % 4]).range(300, 3000)`,
  },
};

function nextConstName(base) {
  const src = editorCode();
  const used = new Set(
    [...src.matchAll(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)/g)].map((m) => m[1]),
  );
  let n = 1;
  let name = `${base}${n}`;
  while (used.has(name)) {
    n += 1;
    name = `${base}${n}`;
  }
  return name;
}

function addModSource(kind) {
  const tpl = MOD_TEMPLATES[kind];
  if (!tpl || !mirror?.editor) return;
  const name = nextConstName(tpl.base);
  const src = editorCode();
  const at = patternInsertPos(src);
  const header = src.includes('// Modulation sources (panel)') ? '' : '// Modulation sources (panel)\n';
  const block = `${header}${tpl.make(name)}\n\n`;
  mirror.editor.dispatch({ changes: { from: at, to: at, insert: block } });
  mirror.evaluate?.().catch((err) => setStatus(err.message, true));
  setStatus(`added ${name}`);
  renderPatternLibrary();
}

function parseSignalSource(text) {
  const t = String(text || '').trim();
  let m = /^(sine|saw|perlin|isaw)\.slow\(\s*([-\d.]+)\s*\)\.range\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)$/.exec(t);
  if (m) return { type: 'lfo', shape: m[1], rate: +m[2], min: +m[3], max: +m[4] };
  m = /^signal\(\(t\)\s*=>\s*\[([^\]]*)\]\[Math\.floor\(t\s*\*\s*([-\d.]+)\)\s*%\s*([0-9]+)\]\)\.range\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)$/.exec(t);
  if (m) {
    const steps = m[1]
      .split(',')
      .map((x) => x.trim())
      .filter((x) => x !== '' && Number.isFinite(+x))
      .map(Number);
    if (!steps.length) return null;
    return { type: 'step', steps, clock: +m[2], min: +m[4], max: +m[5] };
  }
  return null;
}

function updateSignalSource(name, expr) {
  const ed = mirror?.editor;
  if (!ed) return;
  const src = ed.state.doc.toString();
  const lines = src.split('\n');
  const i = lines.findIndex((l) => new RegExp(`^\\s*const\\s+${name}\\s*=`).test(l));
  if (i < 0) return;
  const old = lines[i];
  const indent = (old.match(/^\s*/) || [''])[0];
  const from = lines.slice(0, i).join('\n').length + (i ? 1 : 0);
  const to = from + old.length;
  ed.dispatch({ changes: { from, to, insert: `${indent}const ${name} = ${expr}` } });
  mirror.evaluate?.().catch((err) => setStatus(err.message, true));
  setStatus(`updated ${name}`);
  renderPatternLibrary();
}

function buildSignalEditor(source) {
  const src = editorCode();
  const lines = src.split('\n');
  const i = lines.findIndex((l) => new RegExp(`^\\s*const\\s+${source.name}\\s*=`).test(l));
  if (i < 0) return null;
  const line = lines[i];
  const value = line.slice(line.indexOf('=') + 1).trim();
  const parsed = parseSignalSource(value);
  if (!parsed) return null;
  const wrap = document.createElement('div');
  wrap.className = 'pm-mod';
  const num = (label, val, onChange) => {
    const lab = document.createElement('label');
    lab.textContent = label;
    const input = document.createElement('input');
    input.type = 'number';
    input.step = 'any';
    input.value = String(val);
    input.addEventListener('change', onChange);
    lab.append(input);
    wrap.append(lab);
    return input;
  };
  if (parsed.type === 'lfo') {
    const rate = num('rate', parsed.rate, apply);
    const lo = num('low', parsed.min, apply);
    const hi = num('high', parsed.max, apply);
    function apply() {
      const r = Number(rate.value);
      const l = Number(lo.value);
      const h = Number(hi.value);
      if (![r, l, h].every(Number.isFinite)) return;
      updateSignalSource(source.name, `${parsed.shape}.slow(${r}).range(${l}, ${h})`);
    }
  } else {
    const lab = document.createElement('label');
    lab.textContent = 'steps';
    const steps = document.createElement('input');
    steps.type = 'text';
    steps.value = parsed.steps.join(' ');
    lab.append(steps);
    wrap.append(lab);
    const clock = num('clock', parsed.clock, apply);
    const lo = num('low', parsed.min, apply);
    const hi = num('high', parsed.max, apply);
    function apply() {
      const arr = steps.value
        .split(/[,\s]+/)
        .map(Number)
        .filter(Number.isFinite);
      if (!arr.length) return;
      const c = Number(clock.value);
      const l = Number(lo.value);
      const h = Number(hi.value);
      if (![c, l, h].every(Number.isFinite)) return;
      updateSignalSource(
        source.name,
        `signal((t) => [${arr.join(', ')}][Math.floor(t * ${c}) % ${arr.length}]).range(${l}, ${h})`,
      );
    }
    steps.addEventListener('change', apply);
  }
  return wrap;
}

function setLaneParam(lane, method, expr, laneName) {
  const ed = mirror?.editor;
  if (!ed || !lane || lane.from < 0) return;
  const src = ed.state.doc.toString();
  const text = src.slice(lane.from, lane.to);
  const found = new RegExp(`\\.${method}\\s*\\(`).exec(text);
  let change = null;
  let prevArg = null;
  if (found) {
    const open = found.index + found[0].length - 1;
    const close = callEnd(text, open);
    if (close > open) {
      prevArg = text.slice(open + 1, close).trim();
      change = { from: lane.from + open + 1, to: lane.from + close, insert: expr };
    }
  }
  if (!change) {
    const pos = lane.from + text.replace(/\s+$/, '').length;
    change = { from: pos, to: pos, insert: `.${method}(${expr})` };
  }
  const laneName2 = laneName || null;
  const before = readMods(src);
  ed.dispatch({ changes: change });
  // Persist the un-bake recipe as an `// @mods` marker: re-applying the same
  // source keeps the original static value so unbake can restore it.
  if (prevArg !== expr) {
    const exists = before.some(
      (s) =>
        s.method === method &&
        s.expr === expr &&
        (s.prev ?? null) === prevArg &&
        (s.lane ?? null) === laneName2,
    );
    if (!exists) writeMods([...before, { lane: laneName2, method, expr, prev: prevArg }]);
  }
  mirror.evaluate?.().catch((err) => setStatus(err.message, true));
  setStatus(`→ ${method}(${expr})`);
  renderPatternLibrary();
}

function unbakeSlot(slot) {
  const ed = mirror?.editor;
  if (!ed) return;
  const src = ed.state.doc.toString();
  const matches = [];
  for (const chain of scanChains(src, new Set())) {
    const text = src.slice(chain.from, chain.to);
    const found = new RegExp(`\\.${slot.method}\\s*\\(`).exec(text);
    if (!found) continue;
    const open = found.index + found[0].length - 1;
    const close = callEnd(text, open);
    if (close <= open) continue;
    if (text.slice(open + 1, close).trim() !== slot.expr) continue;
    matches.push({ chain, found, open, close });
  }
  const pick =
    (slot.lane != null && matches.find((m) => laneLabel(m.chain, 0) === slot.lane)) || matches[0];
  const rest = readMods(src).filter(
    (s) =>
      !(
        s.method === slot.method &&
        s.expr === slot.expr &&
        (s.prev ?? null) === (slot.prev ?? null) &&
        (s.lane ?? null) === (slot.lane ?? null)
      ),
  );
  if (pick) {
    const change =
      slot.prev != null
        ? { from: pick.chain.from + pick.open + 1, to: pick.chain.from + pick.close, insert: String(slot.prev) }
        : { from: pick.chain.from + pick.found.index, to: pick.chain.from + pick.close + 1, insert: '' };
    ed.dispatch({ changes: change });
    setStatus(`unbaked ${slot.method}(${slot.expr})`);
  } else {
    setStatus(`slot not found: ${slot.method}(${slot.expr})`, true);
  }
  writeMods(rest);
  mirror.evaluate?.().catch((err) => setStatus(err.message, true));
  renderPatternLibrary();
}

function gatePatternLane(lane, expr) {
  const ed = mirror?.editor;
  if (!ed || !lane || lane.from < 0) return;
  const src = ed.state.doc.toString();
  const text = src.slice(lane.from, lane.to);
  let change = null;
  const st = /\.struct\s*\(/.exec(text);
  if (st) {
    const open = st.index + st[0].length - 1;
    const close = callEnd(text, open);
    if (close > open) {
      change = { from: lane.from + open + 1, to: lane.from + close, insert: expr };
    }
  }
  if (!change) {
    const sc = /\.s\s*\(/.exec(text);
    if (sc) {
      const open = sc.index + sc[0].length - 1;
      const close = callEnd(text, open);
      if (close > open) {
        const pos = lane.from + close + 1;
        change = { from: pos, to: pos, insert: `.struct(${expr})` };
      }
    }
  }
  if (!change) {
    const pos = lane.from + text.replace(/\s+$/, '').length;
    change = { from: pos, to: pos, insert: `.struct(${expr})` };
  }
  ed.dispatch({ changes: change });
  mirror.evaluate?.().catch((err) => setStatus(err.message, true));
  setStatus(`gate ← ${expr}`);
}

function renderPatternLibrary() {
  const box = $('patternList');
  if (!box) return;
  const src = editorCode();
  patternSources = scanPatternSources(src);
  paramSlots = readMods(src);
  box.replaceChildren();
  const list = patternSources.filter((s) => patternKind === 'all' || s.kind === patternKind);
  if (!list.length) {
    const empty = document.createElement('p');
    empty.className = 'pm-empty';
    empty.textContent = 'No patterns found for this filter.';
    box.append(empty);
  }
  const lanes = patternLanes();
  const mkButton = (label, title, onClick) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    if (title) b.title = title;
    b.addEventListener('click', onClick);
    return b;
  };
  for (const s of list) {
    const row = document.createElement('div');
    row.className = 'pm-row';
    const head = document.createElement('div');
    head.className = 'pm-head';
    const expr = document.createElement('span');
    expr.className = 'pm-expr';
    expr.textContent = s.expr;
    const kind = document.createElement('span');
    kind.className = 'pm-kind';
    kind.textContent = s.kind;
    head.append(expr, kind);
    row.append(head);
    if (s.text) {
      const text = document.createElement('p');
      text.className = 'pm-text';
      text.textContent = s.text.length > 220 ? `${s.text.slice(0, 220)}…` : s.text;
      row.append(text);
    }
    const actions = document.createElement('div');
    actions.className = 'pm-actions';
    const inserts = [];
    if (s.kind === 'rhythm') {
      inserts.push(['+ struct', `.struct(${s.expr})`], ['+ mask', `.mask(${s.expr})`]);
    } else if (s.kind === 'melody') {
      inserts.push(['+ note', `.note(${s.expr})`]);
    } else if (s.kind === 'signal') {
      inserts.push(['+ lpf', `.lpf(${s.expr})`], ['+ gain', `.gain(${s.expr})`]);
    } else if (s.kind === 'generative') {
      inserts.push(['+ lpf', `.lpf(${s.expr})`], ['+ note', `.note(${s.expr})`]);
    } else {
      inserts.push(['+ note', `.note(${s.expr})`], ['+ lpf', `.lpf(${s.expr})`]);
    }
    for (const [label, snippet] of inserts) {
      actions.append(mkButton(label, `insert ${snippet} at the cursor`, () => insertPatternSnippet(snippet)));
    }
    actions.append(
      mkButton('copy', `copy ${s.expr}`, () => {
        navigator.clipboard?.writeText(s.expr).then(
          () => setStatus(`copied ${s.expr}`),
          () => setStatus(`copy failed: ${s.expr}`, true),
        );
      }),
    );
    if (s.kind === 'rhythm' && lanes.length) {
      const sel = document.createElement('select');
      sel.title = 'gate a lane';
      lanes.forEach((lane, index) => {
        const opt = document.createElement('option');
        opt.value = String(index);
        opt.textContent = laneLabel(lane, index);
        sel.append(opt);
      });
      actions.append(
        sel,
        mkButton('gate', `apply .struct(${s.expr}) to the lane`, () => {
          const fresh = patternLanes();
          const lane = fresh[Number(sel.value)];
          if (lane) gatePatternLane(lane, s.expr);
        }),
      );
    }
    if (s.kind === 'signal' && lanes.length) {
      const sel = document.createElement('select');
      sel.title = 'apply a signal to a lane';
      lanes.forEach((lane, index) => {
        const opt = document.createElement('option');
        opt.value = String(index);
        opt.textContent = laneLabel(lane, index);
        sel.append(opt);
      });
      const param = document.createElement('select');
      param.title = 'destination parameter';
      for (const p of ['lpf', 'gain']) {
        const opt = document.createElement('option');
        opt.value = p;
        opt.textContent = `.${p}`;
        param.append(opt);
      }
      actions.append(
        sel,
        param,
        mkButton('→ param', `apply .<param>(${s.expr}) to the lane`, () => {
          const fresh = patternLanes();
          const idx = Number(sel.value);
          const lane = fresh[idx];
          if (lane) setLaneParam(lane, param.value, s.expr, laneLabel(lane, idx));
        }),
      );
    }
    row.append(actions);
    if (s.kind === 'signal') {
      const mod = buildSignalEditor(s);
      if (mod) row.append(mod);
    }
    box.append(row);
  }
  if (paramSlots.length) {
    const head = document.createElement('p');
    head.className = 'pm-slots-head';
    head.textContent = `Baked modulations (${paramSlots.length})`;
    box.append(head);
    for (const slot of paramSlots) {
      const line = document.createElement('div');
      line.className = 'pm-slot';
      const expr = document.createElement('span');
      expr.className = 'pm-expr';
      expr.textContent = `${slot.lane ? `${slot.lane} ` : ''}← .${slot.method}(${slot.expr})`;
      line.append(expr, mkButton('unbake', 'restore the previous value', () => unbakeSlot(slot)));
      box.append(line);
    }
  }
  const status = $('patternStatus');
  if (status) {
    const label = patternKind === 'all' ? 'all' : patternKind;
    status.textContent = `${list.length} pattern${list.length === 1 ? '' : 's'} (${label}).`;
  }
}

function initPatternLibrary() {
  const tab = document.querySelector('[data-menu-tab="patterns"]');
  tab?.addEventListener('click', () => renderPatternLibrary());
  const filter = $('patternFilter');
  filter?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-pattern-kind]');
    if (!btn) return;
    patternKind = btn.dataset.patternKind || 'all';
    for (const b of filter.querySelectorAll('button')) b.classList.toggle('on', b === btn);
    renderPatternLibrary();
  });
  $('patternSources')?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-src-template]');
    if (btn) addModSource(btn.dataset.srcTemplate);
  });
  $('patternExtract')?.addEventListener('click', extractInlinePatterns);
  if (tab?.classList.contains('on')) renderPatternLibrary();
}

// Подписи. Приоритет: `name:` из трека → человеческая форма ключа.
const pretty = (key) => key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
let labels = {}; // 'drums.kick' → 'Kick', заполняется в buildKnobs
let uiSkins = null; // 'const UI = { skins: ... }' — явное назначение скинов по инструменту

const groupLabel = (g) => labels[g] || cap(g);
const instLabel = (g, inst) => labels[`${g}.${inst}`] || cap(inst);
const paramLabel = (name) => pretty(name);


// ПЕРЕКЛЮЧАТЕЛИ — не список имён, а признак структуры: глобальная ручка
// (вне дерева), min 0 и шаг 1 — значит это выбор режима, а не громкость.
// Подписи кнопок берутся из строки-маркера в треке:
//   // @switches mode=stomp,gabber,break,half,roll harmony=fifths,minor
// Нет строки — кнопки называются цифрами, но всё равно рисуются.
const isSwitch = (k) => k.path.length === 0 && k.step === 1 && k.min === 0;

// UI-манифест в коде (не в комментариях): const UI = { ... } — валидный JSON.
//   "transport": { "name": "...", "labels": [...] }  (0 jam, 1 timeline, max HOLD)
//   "holdBar": "..."
//   "switches": { "name": ["v1","v2",...] }          (2+ варианта = группа)
// Разбор JS-литерала (объект/массив/строки/числа) без eval: манифест UI
// должен выглядеть как обычный JS, а не как заэкранированный JSON.
function parseJSLiteral(src, i) {
  const skip = () => {
    for (;;) {
      while (i < src.length && /\s/.test(src[i])) i++;
      if (src[i] === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (src[i] === '/' && src[i + 1] === '*') { i += 2; while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; continue; }
      break;
    }
  };
  const readString = () => {
    const q = src[i++];
    let out = '';
    while (i < src.length && src[i] !== q) {
      if (src[i] === '\\') {
        const n = src[i + 1];
        out += n === 'n' ? '\n' : n === 't' ? '\t' : n;
        i += 2;
      } else out += src[i++];
    }
    i++;
    return out;
  };
  const readValue = () => {
    skip();
    const ch = src[i];
    if (ch === '{') {
      i++;
      const obj = {};
      for (;;) {
        skip();
        if (src[i] === '}') { i++; break; }
        let key;
        if (src[i] === '"' || src[i] === "'") key = readString();
        else {
          const st = i;
          while (i < src.length && /[A-Za-z0-9_$]/.test(src[i])) i++;
          key = src.slice(st, i);
        }
        skip();
        if (src[i] !== ':') throw new Error('expected :');
        i++;
        obj[key] = readValue();
        skip();
        if (src[i] === ',') { i++; continue; }
        if (src[i] === '}') { i++; break; }
        throw new Error('expected , or }');
      }
      return obj;
    }
    if (ch === '[') {
      i++;
      const arr = [];
      for (;;) {
        skip();
        if (src[i] === ']') { i++; break; }
        arr.push(readValue());
        skip();
        if (src[i] === ',') { i++; continue; }
        if (src[i] === ']') { i++; break; }
        throw new Error('expected , or ]');
      }
      return arr;
    }
    if (ch === '"' || ch === "'") return readString();
    if (ch === '-' || /[0-9]/.test(ch)) {
      const st = i;
      i++;
      while (i < src.length && /[0-9.eE+-]/.test(src[i])) i++;
      return Number(src.slice(st, i));
    }
    const st = i;
    while (i < src.length && /[A-Za-z0-9_$]/.test(src[i])) i++;
    const word = src.slice(st, i);
    if (word === 'true') return true;
    if (word === 'false') return false;
    if (word === 'null') return null;
    throw new Error('unexpected literal');
  };
  return { value: readValue(), end: i };
}

function scanUI(src) {
  const m = /const\s+UI\s*=\s*/.exec(src);
  if (!m) return null;
  try {
    const { value } = parseJSLiteral(src, m.index + m[0].length);
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch (e) { return null; }
}

// ── UI.sfx writer: the track file is the storage for the SFX chain ───────
// The SFX panel serializes enabled effects, chain order, params, bypass, MOD
// LFOs and shared links back into `const UI = { sfx: ... }`, so export/import
// of the track code carries the whole project. Slot ids follow array order.
function uiObjectSpan(src) {
  const m = /const\s+UI\s*=\s*/.exec(src);
  if (!m) return null;
  const open = m.index + m[0].length;
  if (src[open] !== '{') return null;
  try {
    const { end } = parseJSLiteral(src, open);
    return { open, end };
  } catch (e) { return null; }
}

function topLevelProps(src, open, end) {
  const close = end - 1;
  const out = [];
  let segStart = open + 1;
  let depth = 0;
  const push = (segEnd, commaIdx) => {
    let a = segStart;
    let b = segEnd;
    while (a < b && /\s/.test(src[a])) a++;
    while (b > a && /\s/.test(src[b - 1])) b--;
    if (a >= b) return;
    let j = a;
    let key;
    if (src[j] === '"' || src[j] === "'") {
      const q = src[j++];
      key = '';
      while (j < b && src[j] !== q) {
        if (src[j] === '\\') { key += src[j + 1] ?? ''; j += 2; }
        else key += src[j++];
      }
      j++;
    } else {
      const st = j;
      while (j < b && /[A-Za-z0-9_$]/.test(src[j])) j++;
      key = src.slice(st, j);
    }
    while (j < b && /\s/.test(src[j])) j++;
    if (src[j] !== ':') return;
    out.push({ key, start: a, valueStart: j + 1, valueEnd: b, comma: commaIdx });
  };
  for (let i = open + 1; i < close; i++) {
    const c = src[i];
    if (c === '"' || c === "'" || c === '`') {
      const q = c;
      for (i++; i < close; i++) {
        if (src[i] === '\\') i++;
        else if (src[i] === q) break;
      }
      continue;
    }
    if (c === '/' && src[i + 1] === '/') { while (i < close && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { i += 2; while (i < close && !(src[i] === '*' && src[i + 1] === '/')) i++; i++; continue; }
    if (c === '{' || c === '[' || c === '(') depth++;
    else if (c === '}' || c === ']' || c === ')') depth--;
    else if (c === ',' && depth === 0) { push(i, i); segStart = i + 1; }
  }
  push(close, -1);
  return out;
}

const sfxCodeKey = (k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : `'${String(k).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`);
function sfxCodeVal(v) {
  if (typeof v === 'string') return `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  if (typeof v === 'number') return Number.isFinite(v) ? String(Number(v.toFixed(5))) : '0';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (v == null) return 'null';
  return JSON.stringify(v);
}
function sfxSlotCode(slot) {
  const parts = [`effect: ${sfxCodeVal(slot.effect)}`];
  if (slot.share) parts.push(`share: ${sfxCodeVal(slot.share)}`);
  for (const [k, v] of Object.entries(slot)) {
    if (k === 'effect' || k === 'share' || k === 'mods') continue;
    if (v && typeof v === 'object') continue;
    parts.push(`${sfxCodeKey(k)}: ${sfxCodeVal(v)}`);
  }
  const mods = slot.mods && typeof slot.mods === 'object' ? Object.entries(slot.mods) : [];
  if (mods.length) {
    const inner = mods.map(([p, m]) =>
      `${sfxCodeKey(p)}: { ${Object.entries(m).map(([k, v]) => `${sfxCodeKey(k)}: ${sfxCodeVal(v)}`).join(', ')} }`).join(', ');
    parts.push(`mods: { ${inner} }`);
  }
  return `{ ${parts.join(', ')} }`;
}
function formatSfxValue(specs, indent) {
  const targets = Object.keys(specs || {});
  if (!targets.length) return '{}';
  const pad = ' '.repeat(indent + 2);
  const closePad = ' '.repeat(indent);
  const lines = ['{'];
  for (const target of targets) {
    const val = specs[target];
    const list = Array.isArray(val) ? val : [val];
    if (list.length === 1) {
      lines.push(`${pad}${sfxCodeKey(target)}: ${sfxSlotCode(list[0])},`);
    } else {
      lines.push(`${pad}${sfxCodeKey(target)}: [`);
      for (const slot of list) lines.push(`${pad}  ${sfxSlotCode(slot)},`);
      lines.push(`${pad}],`);
    }
  }
  lines.push(`${closePad}}`);
  return lines.join('\n');
}
function lineIndentAt(src, pos) {
  const ls = src.lastIndexOf('\n', pos - 1) + 1;
  let i = ls;
  while (i < pos && (src[i] === ' ' || src[i] === '\t')) i++;
  return src.slice(ls, i);
}
function writeTrackSfx(specs) {
  if (!mirror?.editor) return;
  const src = mirror.editor.state.doc.toString();
  const empty = !specs || !Object.keys(specs).length;
  const span = uiObjectSpan(src);
  if (!span) {
    if (empty) return;
    const body = formatSfxValue(specs, 2);
    const block = `const UI = {\n  sfx: ${body},\n};\n`;
    const c = /^.*setcpm\(.*\).*$/m.exec(src);
    const pos = c ? c.index + c[0].length : 0;
    mirror.editor.dispatch({ changes: { from: pos, to: pos, insert: `\n${block}` } });
    return;
  }
  const props = topLevelProps(src, span.open, span.end);
  const sfx = props.find((p) => p.key === 'sfx');
  if (sfx) {
    if (empty) {
      let from = sfx.start;
      const ls = src.lastIndexOf('\n', from - 1) + 1;
      if (/^[ \t]*$/.test(src.slice(ls, from))) from = ls;
      let to = sfx.comma >= 0 ? sfx.comma + 1 : sfx.valueEnd;
      const nl = /^[ \t]*\r?\n/.exec(src.slice(to));
      if (nl) to += nl[0].length;
      mirror.editor.dispatch({ changes: { from, to, insert: '' } });
      return;
    }
    const indent = lineIndentAt(src, sfx.start).length;
    mirror.editor.dispatch({
      changes: { from: sfx.valueStart, to: sfx.valueEnd, insert: ` ${formatSfxValue(specs, indent)}` },
    });
    return;
  }
  if (empty) return;
  const close = span.end - 1;
  const closeIndent = lineIndentAt(src, close);
  const propIndent = props.length ? lineIndentAt(src, props[0].start) : closeIndent + '  ';
  const propText = `sfx: ${formatSfxValue(specs, propIndent.length)}`;
  let innerEnd = close;
  while (innerEnd > span.open + 1 && /\s/.test(src[innerEnd - 1])) innerEnd--;
  const hasProps = src.slice(span.open + 1, close).trim() !== '';
  const needComma = hasProps && src[innerEnd - 1] !== ',';
  const insert = `${needComma ? ',' : ''}\n${propIndent}${propText},\n${closeIndent}`;
  mirror.editor.dispatch({ changes: { from: innerEnd, to: close, insert } });
}

// Свитчи, у которых значение берётся из секций (автоматика таймлайна).
// В SONG/HOLD они неинтерактивны — панель их не показывает.
function scanTimelineSwitches(src) {
  const out = new Set();
  const re = /autoSwitch\(\s*'([^']+)'/g;
  let m;
  while ((m = re.exec(src))) out.add(m[1]);
  return out;
}

// Which TONE card owns a switch. UI.switchTargets wins; the legacy
// `// @switchTargets a=group.inst b=group.inst` line is the fallback.
function scanSwitchTargets(src, ui) {
  const out = new Map();
  const line = /^[ \t]*\/\/[ \t]*@switchTargets[ \t]+(.+)$/m.exec(src);
  if (line) {
    for (const part of line[1].trim().split(/\s+/)) {
      const eq = part.indexOf('=');
      if (eq <= 0) continue;
      const name = part.slice(0, eq);
      const target = part.slice(eq + 1);
      if (name && target.includes('.')) out.set(name, target);
    }
  }
  if (ui?.switchTargets && typeof ui.switchTargets === 'object') {
    for (const [name, target] of Object.entries(ui.switchTargets)) {
      if (typeof target === 'string' && target.includes('.')) out.set(name, target);
    }
  }
  return out;
}

function scanSwitchCaps(src) {
  const caps = {};
  const line = /^[ \t]*\/\/[ \t]*@switches[ \t]+(.+)$/m.exec(src);
  if (!line) return caps;
  for (const part of line[1].trim().split(/\s+/)) {
    const [name, list] = part.split('=');
    if (name && list) caps[name] = list.split(',');
  }
  return caps;
}
// ── helper voice kits: dynamic controls (no literal slider() in source) ──
const voiceDefaultsFromKit = (kit) => {
  const out = {};
  for (const p of kit?.params || []) out[p.key] = p.def;
  return out;
};

function skipJsNoise(src, i) {
  const n = src.length;
  for (;;) {
    while (i < n && /\s/.test(src[i])) i++;
    if (src[i] === '/' && src[i + 1] === '/') {
      i += 2;
      while (i < n && src[i] !== '\n') i++;
      continue;
    }
    if (src[i] === '/' && src[i + 1] === '*') {
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i = Math.min(n, i + 2);
      continue;
    }
    break;
  }
  return i;
}

function skipJsString(src, i) {
  const q = src[i];
  const n = src.length;
  i++;
  while (i < n) {
    const c = src[i];
    if (c === '\\') { i += 2; continue; }
    i++;
    if (c === q) break;
  }
  return i;
}

function findHelperCallObject(src, callName) {
  let i = 0;
  const n = src.length;
  while (i < n) {
    i = skipJsNoise(src, i);
    if (i >= n) break;
    const c = src[i];
    if (c === "'" || c === '"' || c === '`') { i = skipJsString(src, i); continue; }
    if (/[A-Za-z_$]/.test(c)) {
      const st = i;
      while (i < n && /[\w$]/.test(src[i])) i++;
      const word = src.slice(st, i);
      if (word !== callName) continue;
      let j = skipJsNoise(src, i);
      if (src[j] !== '(') continue;
      j = skipJsNoise(src, j + 1);
      if (src[j] !== '{') continue;
      let depth = 0;
      let k = j;
      while (k < n) {
        const ch = src[k];
        if (ch === "'" || ch === '"' || ch === '`') { k = skipJsString(src, k); continue; }
        if (ch === '/' && (src[k + 1] === '/' || src[k + 1] === '*')) { k = skipJsNoise(src, k); continue; }
        if (ch === '{') depth++;
        else if (ch === '}') {
          depth--;
          if (depth === 0) return { open: j, close: k };
        }
        k++;
      }
      return null;
    }
    i++;
  }
  return null;
}

function readHelperCall(src, callName) {
  const call = findHelperCallObject(src, callName);
  if (!call) return null;
  const region = src.slice(call.open, call.close + 1);
  let voice = null;
  const vm = /(?:^|[,{\s])voice\s*:\s*(['"])([^'"]*)\1/.exec(region);
  if (vm) voice = vm[2];
  let voiceParams = null;
  const pm = /(?:^|[,{\s])voiceParams\s*:/.exec(region);
  if (pm) {
    const abs = skipJsNoise(src, call.open + pm.index + pm[0].length);
    try {
      const { value } = parseJSLiteral(src, abs);
      if (value && typeof value === 'object' && !Array.isArray(value)) voiceParams = value;
    } catch {}
  }
  return { ...call, voice, voiceParams };
}

function matchingBrace(src, start) {
  let depth = 0;
  let k = start;
  while (k < src.length) {
    const ch = src[k];
    if (ch === "'" || ch === '"' || ch === '`') { k = skipJsString(src, k); continue; }
    if (ch === '/' && (src[k + 1] === '/' || src[k + 1] === '*')) { k = skipJsNoise(src, k); continue; }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return k;
    }
    k++;
  }
  return -1;
}

function formatHelperParams(obj, indent = '  ') {
  const entries = Object.entries(obj || {});
  if (!entries.length) return '{}';
  return `{\n${entries.map(([k, v]) => `${indent}  ${k}: ${JSON.stringify(v)},`).join('\n')}\n${indent}}`;
}

function helperCallChanges(src, callName, updates) {
  const call = findHelperCallObject(src, callName);
  if (!call) return [];
  const region = src.slice(call.open, call.close + 1);
  const changes = [];
  if (updates.voice != null) {
    const m = /(?:^|[,{\s])voice\s*:\s*(['"])([^'"]*)\1/.exec(region);
    if (m) {
      const rel = m.index + m[0].indexOf(m[1], m[0].indexOf('voice') + 5);
      const abs = call.open + rel;
      const voiceEsc = String(updates.voice).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      changes.push({ from: abs + 1, to: abs + 1 + m[2].length, insert: voiceEsc });
    } else {
      const inner = src.slice(call.open + 1, call.close);
      const trimmed = inner.trimEnd();
      const comma = trimmed.trim() && !trimmed.trim().endsWith(',') ? ',' : '';
      const voiceEsc = String(updates.voice).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      changes.push({ from: call.close, to: call.close, insert: `${comma}\n  voice: '${voiceEsc}',` });
    }
  }
  if (updates.voiceParams != null) {
    const serialized = formatHelperParams(updates.voiceParams);
    const m = /(?:^|[,{\s])voiceParams\s*:/.exec(region);
    if (m) {
      const vStart = skipJsNoise(src, call.open + m.index + m[0].length);
      if (src[vStart] === '{') {
        const end = matchingBrace(src, vStart);
        if (end > vStart) changes.push({ from: vStart, to: end + 1, insert: serialized });
      }
    } else {
      const inner = src.slice(call.open + 1, call.close);
      const trimmed = inner.trimEnd();
      const comma = trimmed.trim() && !trimmed.trim().endsWith(',') ? ',' : '';
      changes.push({ from: call.close, to: call.close, insert: `${comma}\n  voiceParams: ${serialized},` });
    }
  }
  return changes;
}

function applyHelperCallOptions(callName, updates) {
  if (!mirror?.editor) return;
  const src = mirror.editor.state.doc.toString();
  const changes = helperCallChanges(src, callName, updates);
  if (!changes.length) return;
  changes.sort((a, b) => b.from - a.from);
  mirror.editor.dispatch({ changes });
}

let voiceSourceRaf = 0;
function scheduleVoiceSourceWrite() {
  if (voiceSourceRaf) return;
  voiceSourceRaf = requestAnimationFrame(() => {
    voiceSourceRaf = 0;
    const kit = riffVoiceState.voiceId;
    if (!kit) return;
    applyHelperCallOptions('technoRiff', { voiceParams: { ...(riffVoiceState.paramsByVoice[kit] || {}) } });
  });
}

function initRiffVoiceState(src) {
  if (!technoRiff) return [];
  const call = readHelperCall(src, 'technoRiff');
  if (!call) return [];
  const sel = technoRiff.voiceSelector;
  const kits = sel?.kits?.() || [];
  if (!kits.length) return [];
  const trackKey = typeof track === 'string' ? track : 'untitled';
  if (riffVoiceState.track !== trackKey) {
    riffVoiceState = { track: trackKey, voiceId: null, paramsByVoice: {} };
  }
  const kit = kits.find((k) => k.id === call.voice)
    || kits.find((k) => k.id === sel.defaultVoice)
    || kits[0];
  riffVoiceState.voiceId = kit.id;
  const vals = voiceDefaultsFromKit(kit);
  if (call.voiceParams) {
    const source = call.voiceParams[kit.id] && typeof call.voiceParams[kit.id] === 'object'
      ? call.voiceParams[kit.id]
      : call.voiceParams;
    for (const p of kit.params || []) {
      if (source[p.key] != null && Number.isFinite(Number(source[p.key]))) vals[p.key] = Number(source[p.key]);
    }
  }
  riffVoiceState.paramsByVoice[kit.id] = vals;
  labels['riff'] = 'Techno Riff';
  labels['riff.riff'] = 'Techno Riff';
  labels['riff.brain'] = 'Riff Brain';
  labels['riff.voice'] = kit.title;
  const vknobs = [{
    virtual: true,
    voiceSelect: true,
    path: ['riff', 'voice', 'voice'],
    name: 'voice',
    label: 'Voice',
    value: Math.max(0, kits.findIndex((k) => k.id === kit.id)),
    min: 0,
    max: Math.max(0, kits.length - 1),
    step: 1,
    options: kits.map((k) => ({ value: k.id, label: k.title })),
    kind: 'source',
    idx: -1,
    anchor: null,
  }];
  for (const p of kit.params || []) {
    vknobs.push({
      virtual: true,
      voiceParam: true,
      voiceId: kit.id,
      path: ['riff', 'voice', p.key],
      name: p.key,
      label: p.label || pretty(p.key),
      value: vals[p.key],
      min: p.min,
      max: p.max,
      step: p.step,
      kind: paramKind('riff', p.key, p),
      ...(Array.isArray(p.options) && p.options.length ? { options: p.options.slice() } : {}),
      ...(p.desc && { desc: p.desc }),
      ...(p.tip && { tip: p.tip }),
      idx: -1,
      anchor: null,
    });
  }
  return vknobs;
}

let switchCaps = {};
let switchTargets = new Map(); // switch name → TONE card key `group.inst`
let trackSections = null; // optional `UI.sections` layout for the current track
let timelineSwitches = new Set(); // свитчи, которыми в SONG/HOLD ведёт TIMELINE
// VOICES — `UI.voice` hides every TONE param that is neither common nor part of
// the voice selected by the voice switch. null = no manifest, show everything.
let voiceFilter = null;
let voiceSwitchName = null;
let voiceTarget = null; // instrument path, e.g. `bia.voice`
let allVoiceSwitches = new Set(); // every switch owned by a voice
let activeVoiceSwitches = new Set(); // switches of the selected voice
// PADS — momentary control. A top-level slider named in `// @pads a,b,c` is NOT
// a switch: press/hold writes max (1), release writes min (0). The track gates a
// one-bar fill layer by that slider, so holding loops the fill and releasing
// stops it — no timers, no bar quantization, the code stays the only state.
// Keys 1..n mirror the buttons and are ignored while typing in the editor.
function scanPadNames(src, ui) {
  if (Array.isArray(ui?.pads)) return new Set(ui.pads.map(String).filter(Boolean));
  const line = /^[ \t]*\/\/[ \t]*@pads[ \t]+(.+)$/m.exec(src);
  if (!line) return new Set();
  return new Set(line[1].trim().split(/[\s,]+/).filter(Boolean));
}
let padNames = new Set();
const padButtons = new Map(); // index → { k, b }
const heldKeys = new Set();

// MUTES — top-level 0/1 sliders named in `// @mutes muteA,muteB`.
// They are not drawn as a row anymore: the panel keeps them out of
// Switches/Globals, and every instrument linked via `mute: '...'` gets a G
// button in the mixer that flips the shared slider.
function scanMuteNames(src, ui) {
  if (Array.isArray(ui?.mutes)) return new Set(ui.mutes.map(String).filter(Boolean));
  const line = /^[ \t]*\/\/[ \t]*@mutes[ \t]+(.+)$/m.exec(src);
  if (!line) return new Set();
  return new Set(line[1].trim().split(/[\s,]+/).filter(Boolean));
}
let muteNames = new Set();
let toneStyle = 'sliders'; // TONE panel control style: sliders | flat | 3d
let sliderTheme = 'lime'; // TONE sliders: lime | herb | mono | colorful
let grainVizOn = true; // TONE panel: sample waveform / grain canvas
let grainVizInstances = [];
let riffVizInstances = [];
let padsVizInstances = [];
let gridsVizInstances = [];
let benjolinVizInstances = [];
let ringsVizInstances = [];
let marblesVizInstances = [];
let psyVizInstances = [];
let insectsVizInstances = [];
let hakkenVizInstances = [];
let idmVizInstances = [];
let baliVizInstances = [];
let khmerVizInstances = [];
let koreanVizInstances = [];
let eweVizInstances = [];
let thaiVizInstances = [];
let gabberVizInstances = [];
let amonVizInstances = [];
let dnbVizInstances = [];
let jungleVizInstances = [];

// Трек может связать инструмент с групповым mute-слайдером:
//   skorHighA: { ..., mute: 'muteSkor' }
// Панель тогда рисует G рядом с M/S.
function scanInstrumentMutes(src) {
  const out = new Map();
  // Instrument blocks may sit at any indentation; `mute:` may be inline
  // (`kick: { name: 'Kick', mute: 'muteDrums',`) or on its own line.
  // The brace-free body skips group wrappers so nested instruments are not
  // swallowed by their parent block.
  const re = /^(\s+)(\w+): \{([^{}]*?)^\1\},/gm;
  let m;
  while ((m = re.exec(src))) {
    const mm = /mute:\s*'([^']+)'/.exec(m[3]);
    if (mm) out.set(m[2], mm[1]);
  }
  return out;
}
let instrumentMutes = new Map();

// SCENES — presets from `const UI = { scenes: {...} }`:
//   scenes: { intro: { 'drums.kick.vol': 0, mode: 1 }, theme: {...} }
// Keys are tree paths (`drums.kick.vol`) or global knob names (`mode`).
// No scenes — the Intro/Theme buttons stay off. `// @scenes` is a legacy fallback.
function scanScenes(src, ui) {
  if (ui?.scenes && typeof ui.scenes === 'object' && !Array.isArray(ui.scenes)) return ui.scenes;
  const line = /^[ \t]*\/\/[ \t]*@scenes[ \t]+(.+)$/m.exec(src);
  if (!line) return null;
  try {
    return JSON.parse(line[1]);
  } catch (e) {
    console.warn('panel: legacy @scenes parse failed', e);
    return null;
  }
}
let scenes = null;

const knobKey = (k) => (k.path.length ? k.path.join('.') : k.name);
function setSceneStatus(text) {
  const el = $('sceneStatus');
  if (el) el.textContent = text;
}

// UI readouts: hundredths, at most two decimals.
const fmt = (x) => {
  const n = Number(x);
  if (!Number.isFinite(n)) return String(x);
  if (Math.abs(n) >= 100) return String(Math.round(n));
  return String(Number(n.toFixed(2)));
};

// Code generation needs more precision than the UI (a 0.005 step exists).
const fmtCode = (x) => {
  const n = Number(x);
  if (!Number.isFinite(n)) return String(x);
  if (Math.abs(n) >= 100) return String(Math.round(n));
  return String(Number(n.toFixed(4)));
};

// FX rack readout: option name for enumerated params, otherwise a number with
// just enough decimals to show the param's step (e.g. 0.005 -> 3 decimals,
// 500 -> integer). Used by fxValueText in fxBlock.
function fxValueText(p, v) {
  if (Array.isArray(p?.options) && p.options.length) {
    const i = Math.max(0, Math.min(p.options.length - 1, Math.round(Number(v) || 0)));
    return String(p.options[i]);
  }
  const n = Number(v);
  if (!Number.isFinite(n)) return String(v);
  const step = Number(p?.step) || 0;
  let dec = 2;
  if (step >= 1) dec = 0;
  else if (step > 0) dec = Math.min(4, String(step).split('.')[1]?.length || 0);
  return String(Number(n.toFixed(dec)));
}

let knobs = []; // { idx, path, name, anchor, min, max, step, value }
let rigTrackActive = false; // current track has const RIG
let rigModelActive = null;  // parsed RIG model for live override target lookup
if (typeof window !== 'undefined') window.__rigLive = window.__rigLive || {};
// MOD state lives up here so buildKnobs can hydrate it without a TDZ window.
let modTrackId = null;
const modLive = new Map(); // path → { kind:'lfo', from, to, seconds, shape, phase0 } | { kind:'steps', steps, rate, mult, triplet, phase0 }
const autoCvDismissed = new Set(); // auto CV-bus paths the user turned off
let modBaked = new Map(); // path → lfo | steps (no phase0)
let modVisual = new Map(); // saved slider-animation mode (code comments only)
let panelFx = new Map(); // 'group.inst' -> [{ effect, ...values }] from the panel:fx region
let panelFxTimer = 0;
let modRaf = 0;
let modLastPaint = 0;
let modPopEl = null;
let modPopPath = null;
let modMode = 'lfo'; // popover mode: 'lfo' | 'steps'
let modSteps = []; // steps draft while the popover is open
let modRateVal = 16; // steps per cycle
let modMultVal = 1; // step-length multiplier (1/2/4/8)
let modAnchorRect = null; // where the popover was opened from
const MOD_STEP_MIN = 2;
const MOD_STEP_MAX = 16;
const MOD_SHAPES = { sine: 'sine', tri: 'tri' };
let timeline = []; // sections: { at, length, name, values }
let importedArrange = null; // read-only result of parseArrangeTrack(src)
let timelineReadOnly = false; // true when the form comes from arrange(...)
let automation = []; // const AUTOMATION = [{ path, points, anchors }]
let lastTimelinePresent = null; // null = first sync of this panel
let lastAutomationPresent = null;
let timelineSel = -1;
let timelineTimer = null;
let timelineBar = 0;
let timelineLoop = true;
let tlTickKey = ''; // last (playState|bar) applied — skip redundant DOM work
let timelineLines = []; // line of each TIMELINE section
let automationLines = []; // line of each AUTOMATION entry
let pendingSeek = null;
const soloed = new Set();
const muted = new Set();
// Sub-instruments of complex helpers: mute/solo their own gain sliders without
// touching the track code (the main `vol` stays the parent fader).
const subSoloed = new Set();
const subMuted = new Set();

// ── PLAYER (dev only) ────────────────────────────────────────────
// A playlist over the intro screen: the tracks load and start one after
// another in the order they are shown there (same array — intro.js owns it).
// A track ends where the panel already ends it with loop off (timelineTick),
// so the player only has to say "next" instead of "stop".
// Edits in player mode are performance-only: one notice per track, then the set
// keeps moving (see playerDirtyPrompt). Never pause the set over them.
let playerOn = false;
let playerSwitching = false;
let playerLoopBefore = true; // loop state to restore when the player goes off
let playerWarned = false; // the edit notice was already shown for this track

// ── LIVE ACTIVITY: какие инструменты звучат прямо сейчас ─────────
// Repl вешает на каждый `$:`-паттерн controls.id (`$1`, `$2`, … по порядку).
// Мы разбираем `$:`-блоки в том же порядке и знаем, какие group.inst они
// трогают; в такте спрашиваем играющий pattern и подсвечиваем точки.
let activityLanes = []; // { insts:Set, samples:[{base,n}], vols:[…] }
let activityKnobs = []; // pre-eval source snapshot so metering works before buildKnobs
let actTimer = null;
const actSeen = new Map(); // 'drums.kick' → performance.now()
const actDotState = new WeakMap(); // dot element → last on/off (skip redundant toggles)
const ACT_TTL = 200;
let defaultMutesApplied = false;
const knobByAnchor = new Map(); // widget id → { input, out }
const virtualKnobUI = new Map(); // virtual knob path → { input, out, knob }
// HOLD: номер секции (0 = выкл) и такт для снимка AUTOMATION. Панель пишет
// их только в движок (без правки документа) — это перформанс-состояние.
const knobByName = (name) => knobs.find((k) => k.name === name && k.path.length === 0)
// Панель не знает имён трека: роли объявляются UI-манифестом в коде
// (transport/holdBar/switches). Без манифеста — фолбэк на имена для старых
// треков: транспорт `song`, такт `holdBar`.
let transportName = 'song';
let holdBarName = 'holdBar';
const holdBarKnob = () => knobByName(holdBarName);
const playKnob = () => knobByName(transportName);
const transportMax = () => { const k = playKnob(); return k ? Math.round(k.max) : 1; };
const playState = () => {
  const k = playKnob();
  if (!k) return 1;
  return clamp(Math.round(Number(k.value)), 0, transportMax());
};
const inHold = () => {
  const k = playKnob();
  const max = transportMax();
  return !!k && max >= 2 && Math.round(Number(k.value)) === max;
};
const holdBarValue = () => { const k = holdBarKnob(); return k ? Math.round(Number(k.value)) : 0; }
const sectionIndexAtBar = (bar) => {
  if (!timeline.length) return -1;
  for (let i = 0; i < timeline.length; i++) {
    if (bar < timeline[i].at + timeline[i].length) return i;
  }
  return timeline.length - 1;
}
const heldSection = () => (inHold() ? sectionIndexAtBar(holdBarValue()) : -1)
let holdBarCache = 0;
function setKnobLive(k, v) {
  if (!k) return;
  k.value = Number(v);
  window.postMessage({ type: 'cm-slider', id: 'slider_' + k.anchor, value: Number(v), internal: true }, null);
}
// HOLD-такт: только в движок (в документ не пишем — это перформанс-состояние).
function setHoldBar(bar) {
  const v = clamp(Math.round(bar), 0, Math.max(0, tlTotal() - 1));
  holdBarCache = v;
  setKnobLive(holdBarKnob(), v);
}
// Entering HOLD from the mode switch holds the section the user picked (green
// selection) if there is one; otherwise it freezes the current playhead bar.
function holdStartBar() {
  const sec = timelineSel >= 0 ? timeline[timelineSel] : null;
  return sec ? sec.at : timelineBar;
}
// В LOOP таймлайн и автоматика не работают: сворачиваем и блокируем их,
// чтобы никто не тыкал в то, что не реагирует. Возврат в SONG/HOLD
// разворачивает таймлайн и возвращает автоматику как было.
let automationOpenBeforeLock = false;
function applyModeLock() {
  const loop = playState() === 0;
  const tl = $('timeline');
  const au = $('automation');
  const tlLoopBtn = $('tlLoop');
  if (tlLoopBtn) tlLoopBtn.style.display = loop ? 'none' : '';
  if (tl) {
    const wasLocked = tl.classList.contains('mode-locked');
    if (loop) {
      tl.classList.add('mode-locked');
      tl.open = false;
    } else {
      tl.classList.remove('mode-locked');
      if (wasLocked) tl.open = true; // возврат из LOOP — разворачиваем
    }
  }
  if (au) {
    if (loop) {
      if (!au.classList.contains('mode-locked')) automationOpenBeforeLock = au.open;
      au.classList.add('mode-locked');
      au.open = false;
    } else {
      const was = au.classList.contains('mode-locked') ? automationOpenBeforeLock : au.open;
      au.classList.remove('mode-locked');
      au.open = !!was;
    }
  }
  syncArcVisibility();
}
// The editor's draw loop repaints every pattern each frame. On a slow machine
// that loop alone can eat the whole main thread (the Night Cartel form is heavy
// to query), so it is only started for tracks that actually paint inline
// visualizers. _pianoroll and _scope/_spectrum draw through their own (now
// throttled) Pattern.draw loop; only the painter-based widgets need drawer.
function syncDrawer(src) {
  const drawer = mirror?.drawer;
  if (!drawer) return;
  if (!drawer.__origStart) drawer.__origStart = drawer.start.bind(drawer);
  const need = vizEnabled && /\.(_punchcard|_spiral|_pitchwheel)\s*\(/.test(src);
  drawer.start = need ? drawer.__origStart : () => {};
  if (!need) drawer.stop?.();
}

function syncArcVisibility() {
  const strip = $('arcStrip');
  if (!strip) return;
  strip.hidden = strip.dataset.loaded !== '1' || playState() === 0;
}

async function loadArc(p) {
  const strip = $('arcStrip');
  const body = $('arcBody');
  if (!strip || !body) return;
  const req = ++arcRequest;
  strip.dataset.loaded = '';
  body.innerHTML = '<span class="arc-load">arc…</span>';
  strip.hidden = playState() === 0;
  if (!p || !p.startsWith('/tracks/')) {
    strip.hidden = true;
    return;
  }
  try {
    const r = await fetch('/api/arc?file=' + encodeURIComponent(p), { cache: 'no-store' });
    if (req !== arcRequest) return;
    if (r.status === 204 || !r.ok) throw new Error('no arc');
    const timeline = r.headers.get('x-arc-timeline');
    const bakeable = r.headers.get('x-arc-bake');
    const svg = await r.text();
    if (req !== arcRequest) return;
    if (!svg.trim().startsWith('<svg')) throw new Error('bad arc');
    body.innerHTML = svg;
    strip.dataset.loaded = '1';
    strip.dataset.timeline = timeline === '1' ? '1' : '0';
    const bake = $('arcBake');
    if (bake) bake.hidden = strip.dataset.timeline !== '1' || bakeable === '0';
    syncArcVisibility();
  } catch {
    if (req !== arcRequest) return;
    strip.dataset.loaded = '';
    strip.dataset.timeline = '';
    body.innerHTML = '';
    const bake = $('arcBake');
    if (bake) bake.hidden = true;
    syncArcVisibility();
  }
}

function lockDetailsToggle(id) {
  const el = $(id);
  const summary = el?.querySelector('summary');
  if (!summary) return;
  const isControl = (e) => !!e.target?.closest?.('button, input, select, textarea, a, [role="button"]');
  const block = (e) => {
    if (!el.classList.contains('mode-locked')) return;
    if (isControl(e)) return; // кнопки внутри summary (режим, play/stop) работают
    e.preventDefault();
    e.stopPropagation();
  };
  summary.addEventListener('click', block, true);
  summary.addEventListener('keydown', (e) => {
    if (!el.classList.contains('mode-locked')) return;
    if (isControl(e)) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
}
const openState = new Map(); // 'group' / 'group.inst' → свёрнуто ли
// Groups/instruments that open by default in the Tone column.
const AUTO_OPEN_GROUPS = new Set(['keys', 'moog', 'arp', 'arp2', 'voices', 'riff', 'grids', 'benjolin', 'rings', 'marbles', 'idm', 'dnb', 'jungle', 'aether', 'jazzpad', 'jazzbass', 'jazzsolo', 'jazzdr'])
const AUTO_OPEN_INSTS = new Set(['keys', 'moog', 'arp', 'arp2', 'voices'])

// Stopgap CV visibility: when a Marbles bus exists next to a Rings lane,
// pre-subscribe the three CV router knobs through the MOD popover so the
// connections are visible (A lit, Bus tab filled). Turning one off sticks
// until the track changes.
const AUTO_CV_MAP = {
  'rings.router.cvPitch': { bus: 'Marbles.x', map: 'uni' },
  'rings.router.cvMod': { bus: 'Marbles.y', map: 'uni' },
  'rings.router.cvGate': { bus: 'Marbles.t' },
};

function autoSubscribeCv() {
  if (!listBuses().includes('Marbles.x')) return;
  let changed = false;
  for (const [path, spec] of Object.entries(AUTO_CV_MAP)) {
    if (!knobByPath(path)) continue;
    if (modLive.has(path) || modBaked.has(path) || modVisual.has(path) || autoCvDismissed.has(path)) continue;
    modLive.set(path, { kind: 'bus', bus: spec.bus, map: spec.map, phase0: performance.now() / 1000 });
    changed = true;
  }
  if (!changed) return;
  startModLoop();
  paintModButtons();
}

function buildKnobs() {
  if (setFlyoutScope(typeof track === 'string' ? track : 'untitled')) {
    resetFlyouts();
    // A new track brings its own `// @tone` layout: drop the previous one.
    stackOfGroup.clear();
    stackOrder = [[], [], []];
  }
  const src = mirror.editor.state.doc.toString();
  const ui = scanUI(src);
  uiSkins = ui?.skins && typeof ui.skins === 'object' ? ui.skins : null;
  // MOD state: the tagged block in the document is the source of truth for
  // baked paths. A fresh track clears live previews; a baked path drops its
  // live entry so the code and the panel never modulate the same param twice.
  modBaked = parsePanelObject(src, 'panelMod');
  modVisual = parsePanelObject(src, 'panelAnim');
  panelFx = parsePanelFx(src);
  const modId = typeof track === 'string' ? track : 'untitled';
  if (modId !== modTrackId) {
    modLive.clear();
    autoCvDismissed.clear();
    modTrackId = modId;
    if (modPopEl) modPopEl.classList.remove('open');
    modPopPath = null;
    if (typeof window !== 'undefined') window.__rigLive = {};
  }
  for (const path of modBaked.keys()) modLive.delete(path);
  // A saved visual block rehydrates the live slider animation. Keep the phase
  // of an already-running lane so a re-eval does not jump.
  for (const [path, state] of modVisual) {
    if (modBaked.has(path)) continue;
    const prev = modLive.get(path);
    modLive.set(path, { ...state, phase0: prev?.phase0 ?? performance.now() / 1000 });
  }
  if (modLive.size) startModLoop();
  // Источник — UI-манифест в коде. Фолбэк на имена — только для старых треков,
  // где манифеста ещё нет (никаких комментариев-маркеров).
  transportName = ui?.transport?.name || 'song';
  holdBarName = ui?.holdBar || 'holdBar';
  const { sites, names } = scanSliders(src);
  labels = names;
  switchCaps = {};
  if (ui && ui.switches && typeof ui.switches === 'object') {
    for (const [k, v] of Object.entries(ui.switches)) {
      switchCaps[k] = Array.isArray(v) ? v.map(String) : [];
    }
  } else {
    switchCaps = scanSwitchCaps(src);
  }
  if (ui?.transport?.labels) switchCaps[transportName] = ui.transport.labels.map(String);
  timelineSwitches = scanTimelineSwitches(src);
  switchTargets = scanSwitchTargets(src, ui);
  trackSections = ui?.sections ?? null;
  padNames = scanPadNames(src, ui);
  muteNames = scanMuteNames(src, ui);
  instrumentMutes = scanInstrumentMutes(src);
  const rigTrack = /const\s+RIG\s*=/.test(src);
  const hybridTrack = !rigTrack ? parseHybrid(src) : null;
  rigModelActive = rigTrack ? parseRig(src) : hybridTrack;
  rigTrackActive = !!rigModelActive && (rigTrack
    || !!(rigModelActive.oscillators?.length || rigModelActive.modules?.length || rigModelActive.drums));
  if (!rigTrackActive && typeof window !== 'undefined' && window.__rigLive) window.__rigLive = {};
  const rigTimeline = rigTrack && Array.isArray(rigModelActive?.form) && rigModelActive.form.length
    ? (() => {
        let at = 0;
        return rigModelActive.form.map((s, i) => {
          const length = Math.max(1, Math.round(Number(s.bars) || 8));
          const sec = { at, length, name: String(s.name || `SEC ${i + 1}`), values: {} };
          at += length;
          return sec;
        });
      })()
    : [];
  const explicitTimeline = rigTrack ? rigTimeline : scanTimelineLiteral(src);
  importedArrange = (rigTrack || explicitTimeline.length) ? null : parseArrangeTrack(src);
  timeline = explicitTimeline.length ? explicitTimeline : (importedArrange?.timeline || []);
  timelineReadOnly = rigTrack ? true : (!explicitTimeline.length && !!importedArrange);
  rebuildPhraseMap(src);
  automation = collectAutomation(src, rigModelActive);
  syncTrackSfx(ui);
  timelineLines = scanTimelineLines(src);
  automationLines = scanAutomationLines(src, automation);
  renderAutomation();
  if (rigTrack) {
    if (timelineSel < 0 || timelineSel >= timeline.length) timelineSel = timeline.length ? 0 : -1;
  } else if (timelineSel >= timeline.length) timelineSel = timeline.length - 1;
  scenes = scanScenes(src, ui);
  renderScenes();
  const ws = mirror.widgets.filter((w) => w.type === 'slider').sort((a, b) => a.from - b.from);
  if (sites.length !== ws.length) {
    console.warn(`panel: ${sites.length} slider( в тексте против ${ws.length} виджетов`);
  }
  // Pair each call site with the widget by the value-argument offset the
  // transpiler stamped into it, not by array index: a mismatch must never bind
  // a widget to a foreign key (that is how values from another track end up on
  // new instrument names). Index is only a fallback when both lists agree.
  const byFrom = new Map(ws.map((w) => [w.from, w]));
  knobs = [];
  for (let i = 0; i < sites.length; i++) {
    const site = sites[i];
    const w = byFrom.get(sliderArgStart(src, site.pos)) ??
      (sites.length === ws.length ? ws[i] : null);
    if (!w) continue;
    const path = site.path;
    let name = path.length ? path[path.length - 1] : '';
    if (!name) {
      const before = src.slice(Math.max(0, site.pos - 48), site.pos);
      const m = /const\s+(\w+)\s*=\s*$/.exec(before);
      name = m ? m[1] : `slider_${i}`;
    }
    const args = sliderNumbers(src, site.pos);
    const value = args.length ? args[0] : Number(w.value);
    const meta = helperParamDef(path, name);
    const knob = {
      idx: i, // index into scanSliders().sites — setKnob writes through it
      path,
      name,
      anchor: w.originalFrom ?? w.from,
      min: args.length > 1 ? args[1] : w.min,
      max: args.length > 2 ? args[2] : w.max,
      step: args.length > 3 ? args[3] : w.step,
      value,
      base: value,   // последняя «человеческая» громкость; mute её не трогает
    };
    if (Array.isArray(meta?.options) && meta.options.length) knob.options = meta.options.slice();
    if (meta?.select !== undefined) knob.select = meta.select === true;
    knob.label = meta?.label || null;
    if (rigModelActive && path.length === 3 && path[0] === 'rig') {
      const osc = (rigModelActive.oscillators || []).find((o) => o.id === path[1]);
      const def = osc && RIG_PRESETS[osc.preset]?.params.find((p) => p.key === name);
      if (def) {
        if (Array.isArray(def.options) && def.options.length) knob.options = def.options.slice();
        if (def.select !== undefined) knob.select = def.select === true;
        if (def.label) knob.label = def.label;
        if (typeof def.format === 'function') knob.format = def.format;
      }
    }
    knob.kind = paramKind(path[0], name, meta);
    if (meta?.desc) knob.desc = meta.desc;
    if (meta?.tip) knob.tip = meta.tip;
    if (meta?.brain) knob.brain = String(meta.brain);
    if (Array.isArray(meta?.brains) && meta.brains.length) knob.brains = meta.brains.map(String);
    if (name === 'brain' && Array.isArray(meta?.options) && meta.options.length > 1) knob.brainSelector = true;
    const groupMeta = normalizeParamMeta(meta);
    if (groupMeta.group) knob.groupMeta = groupMeta;
    if (rigModelActive) knob.rigTarget = rigTargetForKnob(rigModelActive, path, name);
    knobs.push(knob);
  }
  const riffKnobs = initRiffVoiceState(src);
  if (riffKnobs.length) knobs.push(...riffKnobs);
  // LIVE manual overrides are keyed by `<oscId>.<param>`. nextOscId() reuses
  // the first free `oscN` slot, so after removing an oscillator a newly added
  // one can inherit the old oscillator's stale overrides (badge + pinned value)
  // on the same `oscN.*` keys. Drop overrides whose target is not a current knob.
  if (typeof window !== 'undefined' && window.__rigLive) {
    const validTargets = new Set(knobs.map((k) => k.rigTarget).filter(Boolean));
    for (const key of Object.keys(window.__rigLive)) {
      if (!validTargets.has(key)) delete window.__rigLive[key];
    }
  }
  activityLanes = scanLanes(src, sites);
  activityKnobs = knobs;
  // UI.voice: show only the common block plus the params of the selected voice,
  // and move that voice's internal switches into its TONE section.
  voiceFilter = null;
  voiceSwitchName = null;
  voiceTarget = null;
  allVoiceSwitches = new Set();
  activeVoiceSwitches = new Set();
  if (ui?.voice && typeof ui.voice === 'object') {
    const vui = ui.voice;
    voiceTarget = typeof vui.target === 'string' ? vui.target : null;
    const swSource = vui.switches;
    if (Array.isArray(swSource)) {
      for (const n of swSource) {
        allVoiceSwitches.add(String(n));
        activeVoiceSwitches.add(String(n));
      }
    } else if (swSource && typeof swSource === 'object') {
      for (const list of Object.values(swSource)) {
        if (!Array.isArray(list)) continue;
        for (const n of list) allVoiceSwitches.add(String(n));
      }
    }
    if (vui.params && typeof vui.params === 'object') {
      voiceSwitchName = vui.switch || 'voice';
      const labels = Array.isArray(vui.labels) ? vui.labels.map(String) : Object.keys(vui.params);
      const sw = knobs.find((k) => k.path.length === 0 && k.name === voiceSwitchName);
      const idx = sw ? clamp(Math.round(Number(sw.value)), 0, labels.length - 1) : 0;
      const active = labels[idx] || labels[0];
      const common = Array.isArray(vui.common) ? vui.common : [];
      const own = Array.isArray(vui.params[active]) ? vui.params[active] : [];
      voiceFilter = new Set([...common, ...own].map(String));
      if (swSource && !Array.isArray(swSource) && typeof swSource === 'object') {
        const list = swSource[active];
        if (Array.isArray(list)) for (const n of list) activeVoiceSwitches.add(String(n));
      }
    }
  }
  // Restore the HOLD snapshot bar before the timeline is drawn: it lives only
  // in the engine, so a fresh eval rebuilt this knob at the code default (0).
  // Without this the held block would flash back to the first section.
  if (inHold()) setKnobLive(holdBarKnob(), holdBarCache);
  renderTimeline();
  render();
  autoSubscribeCv();
  applyModeLock();
  if (!defaultMutesApplied && (ui?.defaultMutes === true || /^[ \t]*\/\/[ \t]*@defaultMutes/m.test(src))) {
    applyDefaultMutes();
  }
}

function render() {
  knobByAnchor.clear();
  virtualKnobUI.clear();
  harmonyInfoCache.clear();
  updateTrackHarmony();

  const globals = [];
  const switches = [];
  const pads = [];
  const internalSwitches = new Map(); // instrument path → voice-owned switches
  const targeted = []; // { k, target } resolved after the groups are known
  const groups = new Map(); // group → Map(instrument → knobs[])
  for (const k of knobs) {
    if (k.path.length === 0) {
      if (k.name === holdBarName) continue;
      if (muteNames.has(k.name)) continue;
      else if (padNames.has(k.name)) pads.push(k);
      else if (isSwitch(k)) {
        // Voice-owned switches live inside that voice's TONE section, not in
        // the global switch bar. Inactive voices keep theirs hidden.
        if (voiceTarget && allVoiceSwitches.has(k.name)) {
          if (activeVoiceSwitches.has(k.name)) {
            if (!internalSwitches.has(voiceTarget)) internalSwitches.set(voiceTarget, []);
            internalSwitches.get(voiceTarget).push(k);
          }
          continue;
        }
        // Свитч = группа только если реально есть из чего выбирать:
        // в UI/@switches объявлено ≥2 подписи. Один вариант — не свитч.
        const caps = switchCaps[k.name];
        const hasVariants = !caps || caps.length >= 2;
        // Свитчи, привязанные к TIMELINE, интерактивны только в LOOP:
        // в SONG/HOLD их значение берётся из секции, кнопки ничего не меняют.
        const timelineDriven = timelineSwitches.has(k.name) && playState() !== 0;
        if (hasVariants && !timelineDriven) {
          // An explicit target moves the switch into that instrument card.
          const target = switchTargets.get(k.name);
          if (target) targeted.push({ k, target });
          else switches.push(k);
        }
      } else globals.push(k);
      continue;
    }
    if (k.path.length < 3) continue; // ключ-обёртка без параметра
    const [g, inst] = k.path;
    if (!groups.has(g)) groups.set(g, new Map());
    const m = groups.get(g);
    if (!m.has(inst)) m.set(inst, []);
    m.get(inst).push(k);
  }
  // Bind switches only to cards that will actually render; otherwise fall back
  // to the global Switches panel so a switch never disappears.
  for (const { k, target } of targeted) {
    const [g, inst] = target.split('.');
    const params = groups.get(g)?.get(inst) || [];
    const renderable = params.some(
      (p) => p.path[2] !== 'vol' && (!voiceFilter || voiceFilter.has(p.name)),
    );
    if (!renderable) {
      switches.push(k);
      continue;
    }
    if (!internalSwitches.has(target)) internalSwitches.set(target, []);
    internalSwitches.get(target).push(k);
  }

  renderGlobals(globals);
  renderSwitches(switches);
  renderPads(pads);
  renderMixer(groups);
  beginFlyoutRender();
  renderTone(groups, internalSwitches, trackSections, uiSkins);
  endFlyoutRender();

  $('mixCount').textContent = timelineReadOnly && importedArrange
    ? `${importedArrange.instruments.length} imported`
    : `${[...groups.values()].reduce((a, m) => a + m.size, 0)} inst`;
  syncLiveCutFromKnobs();
  applyMixerState();
  refreshSfxUi();
  paintHarmonyUi(true);
}

function renderGlobals(list) {
  const root = $('globalRows');
  root.innerHTML = '';
  for (const k of list) {
    root.appendChild(makeRow(k));
  }
  // блок не скрываем никогда: в нём живёт мастер-громкость (см. index.html)
}

// Переключатели — не ползунки: у mode 4 положения, у harmony 2. Рисуем кнопки,
// значение всё равно пишется в документ тем же setKnob.
// Режим (LOOP/SONG/HOLD) живёт в шапке таймлайна, остальные свитчи — в #switches.
function renderModeSwitch(k, root) {
  root.innerHTML = '';
  const caps = switchCaps[k.name] || [];
  const vals = [];
  for (let v = k.min; v <= k.max + 1e-9; v += 1) vals.push(v);
  const btns = [];
  const cur = Math.round(k.value);
  vals.forEach((v, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = (caps[i] || String(v)).toUpperCase();
    b.title = caps[i] || `${k.name} ${v}`;
    b.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      k.value = v;
      setKnob(k, v);
      if (v === transportMax()) setHoldBar(holdStartBar());
      renderTimeline();
      render();
      applyModeLock();
      btns.forEach((o, j) => o.classList.toggle('on', vals[j] === v));
    });
    btns.push(b);
    root.appendChild(b);
  });
  btns.forEach((b, i) => b.classList.toggle('on', vals[i] === cur));
}

function buildSwitchBox(k) {
  const box = document.createElement('span');
  box.className = 'sw';
  box.dataset.switch = k.name;
  const cap = document.createElement('span');
  cap.className = 'cap';
  cap.textContent = k.name;
  box.appendChild(cap);
  const vals = [];
  for (let v = k.min; v <= k.max + 1e-9; v += 1) vals.push(v);
  const caps = switchCaps[k.name] || [];
  const btns = [];
  const btnsBox = document.createElement('span');
  btnsBox.className = 'btns';
  box.appendChild(btnsBox);
  vals.forEach((v, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = (caps[i] || String(v)).toUpperCase();
    b.title = caps[i] || `${k.name} ${v}`;
    b.addEventListener('click', () => {
      k.value = v;
      setKnob(k, v);
      if (k.name === transportName) {
        if (v === transportMax()) setHoldBar(holdStartBar());
        renderTimeline();
      }
      for (const other of btns) other.classList.toggle('on', other === b);
      if (voiceSwitchName && k.name === voiceSwitchName) buildKnobs();
    });
    btns.push(b);
    btnsBox.appendChild(b);
  });
  const cur = Math.round(k.value);
  btns.forEach((b, i) => b.classList.toggle('on', vals[i] === cur));
  return box;
}

function renderSwitches(list) {
  const root = $('switches');
  const modeRoot = $('playMode');
  const modeGroup = $('playModeGroup');
  root.innerHTML = '';
  if (modeRoot) modeRoot.innerHTML = '';
  for (const k of list) {
    if (modeRoot && k.name === transportName) {
      renderModeSwitch(k, modeRoot);
      continue;
    }
    root.appendChild(buildSwitchBox(k));
  }
  if (modeGroup) modeGroup.style.display = modeRoot && modeRoot.childElementCount ? '' : 'none';
  root.hidden = root.childElementCount === 0;
  syncSwitchPanel();
}

// #switchPanel hides itself when there is nothing to switch: no switches and
// no scenes. The summary keeps the count so a collapsed panel still reports.
function syncSwitchPanel() {
  const panel = $('switchPanel');
  if (!panel) return;
  const sw = $('switches');
  const sc = $('scenes');
  const scenes = sc && !sc.hidden ? sc.querySelectorAll('button.scene').length : 0;
  const n = (sw?.childElementCount || 0) + scenes;
  panel.hidden = n === 0;
  const count = $('switchCount');
  if (count) count.textContent = n ? `(${n})` : '';
  // The panel can become visible only after the track has been evaluated:
  // if the load-time fit has not decided yet, try once it shows up.
  if (!panel.hidden && switchPanelAutoToken !== switchPanelAutoDoneToken) {
    requestAnimationFrame(() => fitSwitchPanel(switchPanelAutoToken));
  }
}

// ПЭДЫ: кнопка = мгновенное значение. pointerdown → max, pointerup/cancel/
// leave/blur → min. Значение идёт тем же setKnob, поэтому код и звук не врут,
// а нажатая кнопка подсвечивается. Пока пэд держат — слой играет (трек гейтит
// им одно-тактовый филл), отпустили — слой исчез.
function renderPads(list) {
  const root = $('pads');
  root.innerHTML = '';
  padButtons.clear();
  if (!list.length) return;
  const capEl = document.createElement('span');
  capEl.className = 'cap';
  capEl.textContent = 'Pads — hold';
  root.appendChild(capEl);
  list.forEach((k, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pad';
    const word = k.name.replace(/^pad/, '') || k.name;
    const padKey = document.createElement('span');
    padKey.className = 'k';
    padKey.textContent = String(i + 1);
    b.append(cap(word), padKey);
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { b.setPointerCapture(e.pointerId); } catch {}
      pressPadAt(i, true);
    });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) {
      b.addEventListener(ev, () => pressPadAt(i, false));
    }
    padButtons.set(i, { k, b });
    root.appendChild(b);
    b.classList.toggle('on', Number(k.value) > (k.min + k.max) / 2);
  });
}

const MUTE_COLORS = ['#e06c5b', '#7fb0ff', '#e3f07a', '#c792ea', '#7bd1a8', '#f2a65a'];

function pressPadAt(i, on) {
  const p = padButtons.get(i);
  if (!p) return;
  const v = on ? p.k.max : p.k.min;
  p.k.value = v;
  setKnob(p.k, v);
  p.b.classList.toggle('on', on);
}

// ── TIMELINE: native const TIMELINE + horizontal editor ─────────
// Данные живут в треке как обычный JS-массив. Панель его читает/пишет,
// рисует секции и playhead. Автоматизация — нативная (tlCurve/arrange);
// правки применяются по Ctrl+Enter. Слайдеры остаются hot.

function timelineLiteral(src) {
  const m = /const\s+TIMELINE\s*=\s*/.exec(src);
  if (!m) return null;
  const start = m.index + m[0].length;
  if (src[start] !== '[') return null;
  let depth = 0;
  let inStr = false;
  let quote = '';
  let esc = false;
  for (let i = start; i < src.length; i++) {
    const c = src[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === quote) inStr = false;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { inStr = true; quote = c; continue; }
    if (c === '[') depth++;
    else if (c === ']') {
      depth--;
      if (depth === 0) return { start, end: i + 1, json: src.slice(start, i + 1) };
    }
  }
  return null;
}

function tlQuote(v) {
  return "'" + String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
}

function formatTimelineLiteral() {
  const lines = ['['];
  for (const sec of timeline) {
    lines.push('  {');
    lines.push(`    bars: ${sec.length},`);
    lines.push(`    name: ${tlQuote(sec.name)},`);
    const vals = Object.entries(sec.values || {})
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');
    lines.push(`    values: { ${vals} },`);
    lines.push('  },');
  }
  lines.push(']');
  return lines.join('\n');
}

// DEPRECATED: the old { at, len } form is read-only fallback support.
// New tracks use { bars } and let `at` be derived; the panel writes only bars.
function scanTimelineLiteral(src) {
  let arr = null;
  const lit = timelineLiteral(src);
  if (lit) {
    try { arr = Function('"use strict"; return (' + lit.json + ')')(); } catch { arr = null; }
    if (!Array.isArray(arr)) {
      try { arr = JSON.parse(lit.json); } catch { arr = null; }
    }
  }
  if (!Array.isArray(arr)) return [];
  let at = 0;
  return arr
    .filter((s) => s && (
      Number.isFinite(Number(s.at)) ||
      Number.isFinite(Number(s.bars ?? s.len ?? s.length))
    ))
    .map((s) => {
      const length = Math.max(1, Number(s.bars ?? s.len ?? s.length) || 8);
      const hasAt = Number.isFinite(Number(s.at));
      const start = hasAt ? Math.max(0, Number(s.at) || 0) : at;
      at = start + length;
      return {
        at: start,
        length,
        name: String(s.name || 'section'),
        values: s.values && typeof s.values === 'object' ? s.values : {},
      };
    });
}

// Declarative TIMELINE first; otherwise import a plain arrange(...) track
// read-only through the separate parser module.
function scanTimeline(src) {
  const explicit = scanTimelineLiteral(src);
  if (explicit.length) return explicit;
  return parseArrangeTrack(src)?.timeline || [];
}

const tlTotal = () => Math.max(8, ...timeline.map((s) => s.at + s.length));

// Секции всегда идут подряд: длина одной сдвигает at всех следующих.
function reflowTimeline() {
  let at = 0;
  for (const sec of timeline) {
    sec.at = at;
    at += sec.length;
  }
}
function updatePlayhead(bar = timelineBar) {
  const el = $('tlPlayhead');
  if (!el) return;
  const total = tlTotal();
  el.style.left = `${clamp((bar / total) * 100, 0, 100)}%`;
}

// Перемотка. В main-thread scheduler у Strudel нет setCycle, поэтому
// двигаем его внутренний курсор (lastEnd/lastBegin/num_cycles...). Если
// появится setCycle, используем его. Это единственное место, где лезем
// во внутренности планировщика.
function seekTimeline(bar) {
  if (!mirror) return;
  const total = tlTotal();
  const target = clamp(Math.round(bar), 0, Math.max(0, total - 1));
  const s = mirror.repl?.scheduler;
  if (s) {
    if (typeof s.setCycle === 'function') {
      s.setCycle(target);
    } else if ('lastEnd' in s) {
      s.lastEnd = target;
      s.lastBegin = target;
      s.num_cycles_at_cps_change = target;
      s.num_ticks_since_cps_change = 0;
      const dur = Number(s.clock?.duration) || 0.1;
      if (typeof s.getTime === 'function') s.lastTick = s.getTime() - dur;
    }
  }
  timelineBar = target;
  tlTickKey = '';
  updatePlayhead(target);
  if (!playing) {
    pendingSeek = target;
    setSceneStatus(`seek: bar ${target} (on play)`);
    return;
  }
  setSceneStatus(`seek: bar ${target}`);
}

// Empty panels should not take space: no TIMELINE -> Timeline and Tensions
// collapse; no AUTOMATION -> Automation collapses. When a feature appears in a
// track, its panel opens on the transition, then the user's toggle is kept.
function syncDetailDefaults() {
  const tl = $('timeline');
  const au = $('automation');
  const arc = $('arcStrip');
  const totalBars = timeline.reduce((n, s) => n + (Number(s.length) || 0), 0);
  // Live session / single-bar form: the timeline strip is meaningless while
  // the whole form is one bar — keep the transport row, hide the strip until
  // the form grows past a bar.
  const singleBarForm = !!rigModelActive && !rigModelActive.hybrid
    && timeline.length === 1 && totalBars <= 1;
  const hasTimeline = timeline.length > 0 && !singleBarForm;
  const hasAutomation = automation.length > 0;
  // RIG tracks have an add-lane row even with zero lanes, so the block must
  // stay available instead of collapsing until the first lane exists.
  const hasRigAutoAdd = !!rigModelActive && rigParamTargets(rigModelActive).length > 0;
  const showAutomation = hasAutomation || hasRigAutoAdd;
  if (tl) {
    tl.classList.toggle('tl-single', singleBarForm);
    tl.classList.toggle('has-tl', hasTimeline);
    tl.classList.toggle('has-auto', hasAutomation);
    if (!hasTimeline) tl.open = false;
    else if (lastTimelinePresent === false) tl.open = true;
  }
  if (arc) {
    if (!hasTimeline) arc.open = false;
    else if (lastTimelinePresent === false) arc.open = true;
  }
  if (au) {
    if (!showAutomation) au.open = false;
    else if (lastAutomationPresent === false) au.open = true;
  }
  lastTimelinePresent = hasTimeline;
  lastAutomationPresent = showAutomation;
}

// ── approximate per-section mix bars (cheap, no audio render) ──────
// Per step we sum the squared gains of the pattern's haps overlapping the
// step (weighted by how much of the step they cover) and take the root —
// an RMS-like envelope from the arrangement itself. No OfflineAudioContext,
// so it is instant and safe while the live audio is playing.
const mixPreviewCache = new Map();
let mixPreviewToken = 0;
function mixPreviewPattern() {
  return mirror?.repl?.scheduler?.pattern || mirror?.repl?.state?.pattern || mirror?.state?.pattern || null;
}
function hashCode(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
function stepRms(pat, c0, c1) {
  let sum = 0;
  let haps;
  try { haps = pat.queryArc(c0, c1); } catch { return 0; }
  const span = Math.max(c1 - c0, 1e-9);
  for (const h of haps) {
    const raw = Number(h.value?.gain);
    const g = Number.isFinite(raw) ? raw : 1;
    if (g <= 0) continue;
    const wb = Number(h.whole?.begin ?? c0);
    const we = Number(h.whole?.end ?? c1);
    const ov = Math.max(0, Math.min(c1, we) - Math.max(c0, wb));
    if (ov <= 0) continue;
    sum += g * g * Math.min(1, ov / span);
  }
  return Math.sqrt(sum);
}
function paintMixPreview(entry) {
  const blocks = document.querySelectorAll('#tlSections .tl-block');
  if (!entry) {
    for (const b of blocks) {
      const host = b.querySelector('.tl-mix');
      if (host) host.innerHTML = '';
    }
    return;
  }
  const { envs } = entry;
  let maxDb = -Infinity;
  let minDb = Infinity;
  for (const env of envs) {
    for (const v of env) {
      if (!(v > 0)) continue;
      const db = 20 * Math.log10(v + 1e-9);
      if (db > maxDb) maxDb = db;
      if (db < minDb) minDb = db;
    }
  }
  if (!Number.isFinite(maxDb)) {
    for (const b of blocks) {
      const host = b.querySelector('.tl-mix');
      if (host) host.innerHTML = '';
    }
    return;
  }
  const floorDb = Math.max(minDb, maxDb - 30);
  const range = Math.max(maxDb - floorDb, 0.5);
  blocks.forEach((b, i) => {
    const host = b.querySelector('.tl-mix');
    const env = envs[i];
    if (!host || !env) return;
    if (host.childElementCount !== env.length) {
      host.innerHTML = '';
      for (let k = 0; k < env.length; k++) host.appendChild(document.createElement('i'));
    }
    for (let k = 0; k < env.length; k++) {
      const v = env[k];
      let h = 0;
      if (v > 0) {
        const db = 20 * Math.log10(v + 1e-9);
        h = clamp((db - floorDb) / range, 0.08, 1);
      }
      host.children[k].style.height = `${Math.round(h * 100)}%`;
    }
  });
}
function scheduleMixPreview() {
  const token = ++mixPreviewToken;
  const src = mirror?.editor?.state?.doc?.toString?.() ?? '';
  const sig = hashCode(src) + '|' + timeline.map((s) => `${s.at}:${s.length}:${s.name}`).join(',');
  const cached = mixPreviewCache.get(sig);
  if (cached) { paintMixPreview(cached); return; }
  let tries = 0;
  const run = () => {
    if (token !== mixPreviewToken) return;
    const pat = mixPreviewPattern();
    if (!pat || typeof pat.queryArc !== 'function') {
      if (tries++ < 20) setTimeout(run, 150);
      else paintMixPreview(null);
      return;
    }
    // Flatten every section into quarter-bar bins. Each queryArc is ~15 ms on a
    // heavy pattern; computing all ~568 bins synchronously blocked the main
    // thread for ~5 s and starved the audio scheduler (100 ms latency →
    // "skip query: too late" = audible gap). Process a couple bins per tick
    // within a 30 ms budget, yielding between ticks so the audio scheduler
    // always gets its window.
    const bins = [];
    const envs = timeline.map((s) => {
      const n = Math.max(1, Math.round(s.length * 4));
      const env = new Float32Array(n);
      for (let k = 0; k < n; k++) {
        const c0 = s.at + (s.length * k) / n;
        const c1 = s.at + (s.length * (k + 1)) / n;
        bins.push({ env, k, c0, c1 });
      }
      return env;
    });
    let bi = 0;
    let max = 0;
    const step = () => {
      if (token !== mixPreviewToken) return;
      const start = performance.now();
      while (bi < bins.length && (bi === 0 || performance.now() - start < 30)) {
        const b = bins[bi++];
        b.env[b.k] = stepRms(pat, b.c0, b.c1);
        if (b.env[b.k] > max) max = b.env[b.k];
      }
      if (bi < bins.length) { setTimeout(step, 0); return; }
      if (mixPreviewCache.size > 8) mixPreviewCache.clear();
      const entry = { envs, max };
      mixPreviewCache.set(sig, entry);
      paintMixPreview(entry);
    };
    setTimeout(step, 0);
  };
  run();
}

function renderTimeline() {
  const root = $('timeline');
  if (!root) return;
  syncDetailDefaults();
  root.dataset.readonly = timelineReadOnly ? '1' : '';
  const add = $('tlAdd');
  const apply = $('tlApply');
  if (add) add.style.display = timelineReadOnly ? 'none' : '';
  if (apply) apply.style.display = timelineReadOnly ? 'none' : '';
  const total = tlTotal();
  const ruler = $('tlRuler');
  ruler.innerHTML = '';
  const step = total <= 16 ? 4 : total <= 64 ? 8 : 16;
  for (let b = 0; b <= total; b += step) {
    const t = document.createElement('div');
    t.className = 'tl-tick';
    t.style.left = `${(b / total) * 100}%`;
    t.textContent = b;
    ruler.appendChild(t);
  }
  const secs = $('tlSections');
  secs.innerHTML = '';
  const held = heldSection();
  timeline.forEach((sec, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tl-block' + (i === timelineSel ? ' sel' : '') + (i === held ? ' hold' : '');
    b.style.left = `${(sec.at / total) * 100}%`;
    b.style.width = `${Math.max(1.5, (sec.length / total) * 100)}%`;
    const hybridTimeline = !!rigModelActive?.hybrid;
    const rigDerived = !!rigModelActive && !rigModelActive.hybrid;
    b.title = `${sec.name} · bars ${sec.at}–${sec.at + sec.length}${rigDerived ? ' · click to select section in Form' : hybridTimeline ? ' · click to edit section' : timelineReadOnly ? ' · imported arrange' : ''}`;
    const nm = document.createElement('span');
    nm.className = 'nm';
    nm.textContent = sec.name;
    const mt = document.createElement('span');
    mt.className = 'mt';
    mt.textContent = `${sec.at}–${sec.at + sec.length}`;
    const mix = document.createElement('span');
    mix.className = 'tl-mix';
    mix.setAttribute('aria-hidden', 'true');
    b.append(nm, mt, mix);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      timelineSel = i;
      if (inHold()) {
        setHoldBar(sec.at);
        seekTimeline(sec.at);
        setSceneStatus(`hold: ${sec.name} @${sec.at}`);
      }
      renderTimeline();
      if (rigModelActive && !rigModelActive.hybrid) {
        selectRigSection(i);
        return;
      }
      if (timelineReadOnly) {
        openHybridSection(i);
        return;
      }
      scrollEditorToLine(timelineLines[i]);
      if (panelFeature('sectionDetails')) openSectionEditor(i);
    });
    // Двойной клик — войти в HOLD на этой секции (если ещё не в нём).
    b.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (timelineReadOnly) return;
      const pk = playKnob();
      if (!pk) return;
      if (!inHold()) {
        setKnob(pk, transportMax());
        // The mode switch is drawn from knob values, so a programmatic HOLD
        // (double-click) must repaint it: otherwise the section is held but the
        // HOLD button still looks unpressed.
        render();
        applyModeLock();
      }
      setHoldBar(sec.at);
      timelineSel = i;
      seekTimeline(sec.at);
      renderTimeline();
      setSceneStatus(`hold: ${sec.name} @${sec.at}`);
    });
    secs.appendChild(b);
  });
  updatePlayhead();
  syncSectionEditor();
  scheduleMixPreview();
}

function commitTimeline() {
  if (timelineReadOnly) return;
  const sel = timeline[timelineSel];
  reflowTimeline();
  timelineSel = sel ? timeline.indexOf(sel) : -1;
  writeTimeline();
  // Anchors are resolved in the document; re-read them against the new starts
  // so the automation dots move with a section-length edit before APPLY.
  const src = mirror?.editor?.state?.doc?.toString?.() || '';
  if (src) {
    automation = collectAutomation(src, parseRig(src) || parseHybrid(src));
    automationLines = scanAutomationLines(src, automation);
    renderAutomation();
  }
  renderTimeline();
}

function writeTimeline() {
  if (!mirror || timelineReadOnly) return;
  const literal = formatTimelineLiteral();
  const src = mirror.editor.state.doc.toString();
  const lit = timelineLiteral(src);
  if (lit) {
    mirror.editor.dispatch({ changes: { from: lit.start, to: lit.end, insert: literal } });
  } else {
    const c = /^.*setcpm\(.*\).*$/m.exec(src);
    const pos = c ? c.index + c[0].length : 0;
    mirror.editor.dispatch({ changes: { from: pos, to: pos, insert: `\nconst TIMELINE = ${literal}\n` } });
  }
  setStatus('timeline saved — Ctrl+Enter or APPLY');
}

function addTimelineSection() {
  if (timelineReadOnly) return;
  const end = timeline.length ? Math.max(...timeline.map((s) => s.at + s.length)) : 0;
  const at = Math.max(end, Math.floor(timelineBar));
  timeline.push({ at, length: 8, name: `SEC ${timeline.length + 1}`, values: {} });
  timelineSel = timeline.length - 1;
  commitTimeline();
}

// ── AUTOMATION: изменения слайдеров во времени ───────────────────
// const AUTOMATION = [{ path: 'keys.lead.cut', points: [[24, 2200], [29, 5300], [32, 2200]] }]
// Панель читает массив, рисует строки под TIMELINE и во время SONG
// подмешивает значения в движок (документ и base-громкость не трогает).
function automationLiteral(src) {
  const m = /const\s+AUTOMATION\s*=\s*/.exec(src);
  if (!m) return null;
  const start = m.index + m[0].length;
  if (src[start] !== '[') return null;
  let depth = 0;
  let inStr = false;
  let quote = '';
  let esc = false;
  for (let i = start; i < src.length; i++) {
    const c = src[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === quote) inStr = false;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { inStr = true; quote = c; continue; }
    if (c === '[') depth++;
    else if (c === ']') {
      depth--;
      if (depth === 0) return src.slice(start, i + 1);
    }
  }
  return null;
}

function timelineSectionStart(name) {
  let at = 0;
  for (const s of timeline) {
    if (s.name === name) return at;
    at += s.length;
  }
  return null;
}

// Unified automation lanes for the yellow-lines editor (#autolist):
//   - native tracks: `const AUTOMATION` (source: 'native')
//   - pure RIG (`const RIG`) tracks: RIG.automation (source: 'rig')
//   - hybrid tracks: both (native lanes + RIG overlay lanes)
// Both kinds share the same lane shape; edits are routed back to the source the
// lane came from (writeAutomation / writeRigAutomation).
function collectAutomation(src, rigModel) {
  const rigOnly = /const\s+RIG\s*=/.test(src);
  const native = rigOnly ? [] : scanAutomation(src);
  const rig = rigModel ? rigAutomationLanes(rigModel) : [];
  return native.concat(rig);
}

function scanAutomation(src) {
  const json = automationLiteral(src);
  if (!json) return [];
  let arr = null;
  try { arr = Function('"use strict"; return (' + json + ')')(); } catch { arr = null; }
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((a) => a && typeof a.path === 'string' && Array.isArray(a.points))
    .map((a) => {
      const raw = [];
      for (const p of a.points) {
        if (!Array.isArray(p)) continue;
        if (typeof p[0] === 'string' && p.length >= 3) {
          const start = timelineSectionStart(p[0]);
          const offset = Number(p[1]);
          const value = Number(p[2]);
          if (start == null || !Number.isFinite(offset) || !Number.isFinite(value)) continue;
          raw.push({ bar: start + offset, value, anchor: { section: p[0], offset } });
        } else if (p.length >= 2) {
          const bar = Number(p[0]);
          const value = Number(p[1]);
          if (!Number.isFinite(bar) || !Number.isFinite(value)) continue;
          raw.push({ bar, value, anchor: null });
        }
      }
      raw.sort((x, y) => x.bar - y.bar);
      return {
        path: a.path,
        absolute: a.absolute === true,
        off: a.off === true,
        step: a.step === true,
        points: raw.map((x) => [x.bar, x.value]),
        anchors: raw.map((x) => x.anchor),
        source: 'native',
      };
    })
    .filter((a) => a.points.length > 0);
}

function autoLabel(path) {
  const p = path.split('.');
  const inst = p.length >= 2 ? p[p.length - 2] : p[0];
  const param = p[p.length - 1];
  return `${inst} · ${param}`;
}

function autoValue(points, bar, step = false) {
  let prev = null;
  for (const [at, v] of points) {
    if (bar < at) {
      if (!prev) return null;
      if (step) return prev[1];
      const [pa, pv] = prev;
      const t = at === pa ? 0 : (bar - pa) / (at - pa);
      return pv + (v - pv) * t;
    }
    if (bar === at) return v;
    prev = [at, v];
  }
  return prev ? prev[1] : null;
}

function restoreAutomation() {
  document.querySelectorAll('.auto-row').forEach((r) => {
    r.classList.remove('active');
    const cur = r.querySelector('.cur');
    if (cur) cur.textContent = '×1';
  });
  updateAutoPlayhead(0);
}

function applyAutomation(bar) {
  if (!automation.length) return;
  const held = inHold();
  const at = held ? holdBarValue() : bar;
  updateAutoPlayhead(at);
  const inSong = playState() === 1;
  automation.forEach((a, i) => {
    const v = a.off ? 1 : (inSong || held ? autoValue(a.points, at, a.step) : null);
    const row = document.querySelector(`.auto-row[data-auto="${i}"]`);
    if (row) {
      row.classList.toggle('active', v != null && !a.off);
      const cur = row.querySelector('.cur');
      if (cur) cur.textContent = a.off ? 'off' : v == null ? '×1' : '×' + fmt(v);
    }
  });
}

function renderAutomation() {
  const root = $('autolist');
  const status = $('autoStatus');
  if (!root || !status) return;
  root.innerHTML = '';
  status.textContent = automation.length
    ? `${automation.length} lane${automation.length === 1 ? '' : 's'}`
    : (rigModelActive ? 'no lanes' : 'no AUTOMATION');
  $('timeline')?.classList.toggle('has-auto', automation.length > 0);
  const total = Math.max(1, tlTotal());
  automation.forEach((a, i) => {
    const row = document.createElement('div');
    row.className = 'auto-row' + (a.absolute ? ' absolute' : '')
      + (a.off ? ' off' : '') + (a.step ? ' step' : '')
      + (a.source === 'rig' ? ' rig' : '');
    row.dataset.auto = String(i);
    const nm = document.createElement('span');
    nm.className = 'nm';
    nm.textContent = a.label || autoLabel(a.path);
    nm.title = `${a.path} — ${a.source === 'rig' ? 'multiplier (RIG)' : (a.absolute ? 'absolute' : 'relative')} — click to scroll to code`;
    const mode = document.createElement('button');
    mode.type = 'button';
    mode.className = 'tog';
    mode.textContent = a.step ? 'step' : 'lin';
    mode.title = a.step
      ? 'step/hold — click for linear interpolation'
      : 'linear — click for step/hold interpolation';
    mode.addEventListener('click', () => toggleAutoStep(i));
    const power = document.createElement('button');
    power.type = 'button';
    power.className = 'tog';
    power.textContent = a.off ? 'off' : 'on';
    power.title = a.off ? 'automation disabled — click to enable' : 'automation on — click to disable';
    power.addEventListener('click', () => toggleAutoOff(i));
    const cur = document.createElement('span');
    cur.className = 'cur';
    cur.textContent = a.off ? 'off' : '×1';
    cur.title = 'click to scroll to code';
    cur.addEventListener('click', () => scrollEditorToLine(automationLines[i]));
    const lane = document.createElement('div');
    lane.className = 'lane';
    lane.title = 'click to add a point';
    a.points.forEach(([at, v], pi) => {
      const dot = document.createElement('span');
      dot.className = 'dot';
      dot.style.left = ((clamp(at, 0, total) / total) * 100) + '%';
      const anchor = a.anchors?.[pi];
      const where = anchor ? ` (${anchor.section} +${fmt(anchor.offset)})` : '';
      dot.title = `bar ${at}${where}: ×${fmt(v)} — click to edit`;
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        scrollEditorToLine(automationLines[i]);
        openAutoPointPopover(i, at, v, pi, e);
      });
      lane.appendChild(dot);
    });
    const play = document.createElement('span');
    play.className = 'play';
    lane.appendChild(play);
    nm.addEventListener('click', () => scrollEditorToLine(automationLines[i]));
    lane.addEventListener('click', (e) => {
      if (e.target.closest('.dot')) return;
      const rect = lane.getBoundingClientRect();
      const frac = rect.width ? (e.clientX - rect.left) / rect.width : 0;
      const bar = clamp(Math.round(frac * total), 0, total);
      openAutoPointPopover(i, bar, autoNearest(a.points, bar, a.path), -1, e);
    });
    row.append(nm, mode, power, cur, lane);
    root.appendChild(row);
  });
  renderAutoAddRow();
  tlTickKey = ''; // re-apply automation on the next tick after an edit
}

// `+ LANE` row for RIG tracks, inside the old yellow-lines Automation block:
// the same `vol (osc1.vol)` selector the FORM panel had, now adding lanes to
// RIG.automation through the unified editor.
function renderAutoAddRow() {
  const row = $('autoAddRow');
  if (!row) return;
  const rig = rigModelActive;
  const targets = rig ? rigParamTargets(rig) : [];
  if (!rig || !targets.length) {
    row.hidden = true;
    return;
  }
  row.hidden = false;
  const sel = $('autoAddTarget');
  if (!sel) return;
  const used = new Set(automation.filter((a) => a.source === 'rig').map((a) => a.path));
  const prev = sel.value;
  sel.innerHTML = '';
  const groups = new Map();
  const nameOf = (t) => (t.kind === 'oscillator'
    ? (rig.oscillators || []).find((o) => o.id === t.id)?.name || t.id
    : (rig.modules || []).find((m) => m.id === t.id)?.name || t.id);
  for (const t of targets) {
    if (used.has(t.target)) continue;
    const key = `${t.kind}:${t.id}`;
    if (!groups.has(key)) {
      const og = document.createElement('optgroup');
      og.label = `${t.kind === 'oscillator' ? 'Osc' : 'Module'} · ${nameOf(t)}`;
      groups.set(key, og);
      sel.appendChild(og);
    }
    const o = document.createElement('option');
    o.value = t.target;
    o.textContent = `${t.param} (${t.target})`;
    groups.get(key).appendChild(o);
  }
  const any = [...sel.options].some((o) => !o.disabled);
  if (!any) {
    const o = document.createElement('option');
    o.value = '';
    o.textContent = 'all parameters have lanes';
    o.disabled = true;
    sel.appendChild(o);
  } else if (prev && [...sel.options].some((o) => o.value === prev && !o.disabled)) {
    sel.value = prev;
  }
  const btn = $('autoAddBtn');
  if (btn) btn.disabled = !any || !sel.value;
}

function updateAutoPlayhead(bar) {
  const total = Math.max(1, tlTotal());
  const left = ((clamp(bar, 0, total) / total) * 100) + '%';
  document.querySelectorAll('.auto-row .play').forEach((p) => { p.style.left = left; });
}

// ── AUTOMATION point editor: click a lane to add, click a dot to edit ──
let autoPopEdit = null; // { i, idx }  idx = -1 → new point

function autoCurrentValue(path) {
  const k = knobs.find((kn) => knobKey(kn) === path);
  return k ? Number(k.value) : null;
}

function autoNearest(points, bar, path) {
  let prev = null;
  for (const p of points) {
    if (p[0] <= bar) prev = p;
    else break;
  }
  if (prev) return prev[1];
  if (points.length) return points[0][1];
  // RIG lanes store multipliers over the base value, not slider values.
  if (knobs.some((kn) => kn.rigTarget === path)) return 1;
  const cur = autoCurrentValue(path);
  return cur != null ? cur : 1;
}

// step follows the value's magnitude:
// <5 → .1, 5–20 → 1, 20–100 → 10, 100–1000 → 100, 1000+ → 1000
function autoStep(value) {
  const a = Math.abs(Number(value));
  if (!Number.isFinite(a) || a < 5) return 0.1;
  if (a < 20) return 1;
  if (a < 100) return 10;
  if (a < 1000) return 100;
  return 1000;
}

function ensureAutoPop() {
  let el = $('autoPop');
  if (el) return el;
  el = document.createElement('div');
  el.id = 'autoPop';
  el.innerHTML = `
    <div class="ttl" id="autoPopTitle"></div>
    <div class="row"><label for="autoPopBar">bar</label><input id="autoPopBar" type="number" min="0" step="1" /></div>
    <div class="row"><label for="autoPopVal">value</label><input id="autoPopVal" type="number" step="any" /></div>
    <div class="btns">
      <button type="button" class="save" id="autoPopSave">Save</button>
      <button type="button" class="del" id="autoPopDel">Delete</button>
    </div>`;
  document.body.appendChild(el);
  $('autoPopSave').addEventListener('click', saveAutoPoint);
  $('autoPopDel').addEventListener('click', deleteAutoPoint);
  for (const id of ['autoPopBar', 'autoPopVal']) {
    $(id).addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); saveAutoPoint(); }
      else if (e.key === 'Escape') { e.preventDefault(); closeAutoPopover(); }
    });
  }
  $('autoPopVal').addEventListener('input', () => {
    $('autoPopVal').step = String(autoStep($('autoPopVal').value));
  });
  document.addEventListener('pointerdown', (e) => {
    if (!el.classList.contains('open')) return;
    if (el.contains(e.target)) return;
    closeAutoPopover();
  });
  return el;
}

function openAutoPointPopover(i, bar, value, idx, ev) {
  const a = automation[i];
  if (!a) return;
  const el = ensureAutoPop();
  autoPopEdit = { i, idx };
  $('autoPopTitle').textContent = a.label || autoLabel(a.path);
  $('autoPopBar').value = String(bar);
  $('autoPopVal').value = String(Number(value));
  $('autoPopVal').step = String(autoStep(value));
  $('autoPopDel').hidden = idx < 0;
  el.classList.add('open');
  const w = 196;
  const h = 156;
  const x = Math.min(ev.clientX + 10, window.innerWidth - w - 8);
  const y = Math.min(ev.clientY + 10, window.innerHeight - h - 8);
  el.style.left = Math.max(8, x) + 'px';
  el.style.top = Math.max(8, y) + 'px';
  $('autoPopVal').focus();
  $('autoPopVal').select();
}

function closeAutoPopover() {
  const el = $('autoPop');
  if (el) el.classList.remove('open');
  autoPopEdit = null;
}

function toggleAutoOff(i) {
  const a = automation[i];
  if (!a) return;
  a.off = !a.off;
  commitAutomationChange();
}

function toggleAutoStep(i) {
  const a = automation[i];
  if (!a) return;
  a.step = !a.step;
  commitAutomationChange();
}

async function commitAutomationChange() {
  if (!mirror?.editor) return;
  const pureRig = !!rigModelActive && !rigModelActive.hybrid;
  const rigLanes = automation.filter((a) => a.source === 'rig');
  if (!pureRig) {
    // Native `const AUTOMATION` stays the source for native / hybrid tracks.
    writeAutomation();
    const src = mirror.editor.state.doc.toString();
    automationLines = scanAutomationLines(src, automation);
  }
  if (pureRig || (rigModelActive && rigLanes.length)) {
    // RIG automation: recompile the model (compileRig / writeHybrid) and
    // evaluate; afterEval rescans automation and repaints the yellow lines.
    setStatus('applying automation…');
    renderAutomation();
    await writeRigAutomation(rigLanes.map((a) => ({
      target: a.path,
      points: a.points,
      step: !!a.step,
      off: !!a.off,
    })));
    return;
  }
  renderAutomation();
  setStatus('applying automation…');
  try {
    await mirror.evaluate();
    if (mirror.repl?.state?.evalError) throw mirror.repl.state.evalError;
    buildKnobs();
    setStatus('automation applied');
  } catch (e) {
    setStatus(e.message, true);
  }
}

function autoAnchorForBar(bar) {
  let at = 0;
  for (let i = 0; i < timeline.length; i++) {
    const end = at + timeline[i].length;
    if (bar >= at && bar < end) return { section: timeline[i].name, offset: bar - at };
    if (bar === end && i === timeline.length - 1) {
      return { section: timeline[i].name, offset: timeline[i].length };
    }
    at = end;
  }
  return null;
}

function setAutoPoint(a, idx, bar, value) {
  if (!Array.isArray(a.anchors)) a.anchors = a.points.map(() => null);
  const point = [bar, value];
  const anchor = autoAnchorForBar(bar);
  if (idx >= 0) {
    a.points[idx] = point;
    a.anchors[idx] = anchor;
  } else {
    a.points.push(point);
    a.anchors.push(anchor);
  }
  const order = a.points.map((_, i) => i).sort((i, j) => a.points[i][0] - a.points[j][0]);
  a.points = order.map((i) => a.points[i]);
  a.anchors = order.map((i) => a.anchors[i]);
}

function saveAutoPoint() {
  if (!autoPopEdit) return;
  const { i, idx } = autoPopEdit;
  const a = automation[i];
  if (!a) return;
  const bar = Math.round(Number($('autoPopBar').value));
  const value = Number($('autoPopVal').value);
  if (!Number.isFinite(bar) || !Number.isFinite(value)) return;
  const at = Math.max(0, bar);
  // bar already used by another point → overwrite that one instead of duplicating
  const dup = a.points.findIndex((p, pi) => pi !== idx && p[0] === at);
  if (dup >= 0) {
    if (idx >= 0) {
      a.points.splice(idx, 1);
      a.anchors.splice(idx, 1);
    }
    const target = a.points.findIndex((p) => p[0] === at);
    setAutoPoint(a, target, at, value);
  } else if (idx >= 0) {
    setAutoPoint(a, idx, at, value);
  } else {
    setAutoPoint(a, -1, at, value);
  }
  commitAutomationChange();
  closeAutoPopover();
}

function deleteAutoPoint() {
  if (!autoPopEdit) return;
  const { i, idx } = autoPopEdit;
  const a = automation[i];
  if (!a || idx < 0) return;
  a.points.splice(idx, 1);
  a.anchors?.splice(idx, 1);
  if (!a.points.length) automation.splice(i, 1);
  commitAutomationChange();
  closeAutoPopover();
}

function automationRange(src) {
  const m = /const\s+AUTOMATION\s*=\s*/.exec(src);
  if (!m) return null;
  const start = m.index + m[0].length;
  if (src[start] !== '[') return null;
  let depth = 0;
  let inStr = false;
  let quote = '';
  let esc = false;
  for (let i = start; i < src.length; i++) {
    const c = src[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === quote) inStr = false;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { inStr = true; quote = c; continue; }
    if (c === '[') depth++;
    else if (c === ']') {
      depth--;
      if (depth === 0) return { start, end: i + 1 };
    }
  }
  return null;
}

function autoQuote(v) {
  return "'" + String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
}

function formatAutomationLiteral(lanes = automation) {
  const lines = ['['];
  for (const a of lanes) {
    const pts = a.points.map(([at, v], pi) => {
      const anchor = a.anchors?.[pi];
      return anchor
        ? `[${autoQuote(anchor.section)}, ${fmtCode(anchor.offset)}, ${fmtCode(v)}]`
        : `[${fmtCode(at)}, ${fmtCode(v)}]`;
    }).join(', ');
    lines.push(`  { path: ${autoQuote(a.path)},${a.absolute ? ' absolute: true,' : ''}${a.off ? ' off: true,' : ''}${a.step ? ' step: true,' : ''} points: [${pts}] },`);
  }
  lines.push(']');
  return lines.join('\n');
}

function writeAutomation() {
  if (!mirror?.editor) return;
  const nativeLanes = automation.filter((a) => a.source !== 'rig');
  const src = mirror.editor.state.doc.toString();
  const lit = automationRange(src);
  if (!lit && !nativeLanes.length) return;
  const literal = formatAutomationLiteral(nativeLanes);
  if (lit) {
    mirror.editor.dispatch({ changes: { from: lit.start, to: lit.end, insert: literal } });
    return;
  }
  const c = /^.*setcpm\(.*\).*$/m.exec(src);
  const pos = c ? c.index + c[0].length : 0;
  mirror.editor.dispatch({ changes: { from: pos, to: pos, insert: `\nconst AUTOMATION = ${literal};\n` } });
}


function lineAtSourcePos(src, pos) {
  let n = 1;
  for (let i = 0; i < pos && i < src.length; i++) if (src.charCodeAt(i) === 10) n++;
  return n;
}

function scanTimelineLines(src) {
  const lit = timelineLiteral(src);
  if (!lit) return [];
  const re = /\{\s*(?:bars|at)\s*:/g;
  re.lastIndex = lit.start;
  const out = [];
  let m;
  while ((m = re.exec(src)) && m.index < lit.end) out.push(lineAtSourcePos(src, m.index));
  return out;
}

function scanAutomationLines(src, arr) {
  const start = src.indexOf('const AUTOMATION');
  const rigStart = src.indexOf('const RIG =');
  const rigAuto = rigStart >= 0 ? src.indexOf('automation: [', rigStart) : -1;
  const rigLine = rigAuto >= 0
    ? lineAtSourcePos(src, rigAuto)
    : (rigStart >= 0 ? lineAtSourcePos(src, rigStart) : 0);
  return arr.map((a) => {
    if (a.source === 'rig') return rigLine;
    if (start < 0) return 0;
    const at = src.indexOf(`path: '${a.path}'`, start);
    return at < 0 ? 0 : lineAtSourcePos(src, at);
  });
}

function scrollEditorToLine(line) {
  if (!mirror || !mirror.editor || !line) return;
  try {
    const ed = mirror.editor;
    const doc = ed.state.doc;
    const n = clamp(line, 1, doc.lines);
    const pos = doc.line(n).from;
    ed.dispatch({ selection: { anchor: pos } });
    const block = ed.lineBlockAt ? ed.lineBlockAt(pos) : null;
    if (block) ed.scrollDOM.scrollTo({ top: Math.max(0, block.top - 80), behavior: 'smooth' });
    ed.focus();
  } catch {}
}

function scrollToInstrumentPattern(group, inst) {
  if (!mirror || !mirror.editor) return;
  try {
    const src = mirror.editor.state.doc.toString();
    const lines = src.split('\n');
    const needle = `${group}.${inst}.`;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line.includes(needle)) continue;
      if (/^\s*\/\//.test(line) || line.includes('path:') || line.includes('values:')) continue;
      let j = i;
      while (j >= 0 && !/^\s*\$:/.test(lines[j])) j--;
      scrollEditorToLine(j >= 0 ? j + 1 : i + 1);
      return;
    }
    // fallback: instrument's vol slider
    const k = knobs.find((x) => x.path.length >= 3 && x.path[0] === group && x.path[1] === inst);
    if (k) scrollEditorToLine(mirror.editor.state.doc.lineAt(k.anchor).number);
  } catch {}
}

function startTimeline() {
  stopTimeline();
  tlTickKey = '';
  timelineTimer = setInterval(timelineTick, 120);
}
function stopTimeline() {
  if (timelineTimer) clearInterval(timelineTimer);
  timelineTimer = null;
  tlTickKey = '';
  restoreAutomation();
  timelineBar = 0;
  updatePlayhead(0);
}

// ── live activity dots ───────────────────────────────────────────
function paintActivity(t = performance.now()) {
  for (const dot of document.querySelectorAll('.act-dot')) {
    const inst = dot.dataset.inst;
    const on = t - (actSeen.get(inst) || 0) < ACT_TTL;
    if (actDotState.get(dot) !== on) {
      dot.classList.toggle('on', on);
      actDotState.set(dot, on);
    }
  }
}
const knobByPath = (path) => activityKnobs.find((k) => k.path.join('.') === path) || knobs.find((k) => k.path.join('.') === path);
const hapSample = (h) => {
  const s = h.value?.s;
  if (typeof s !== 'string') return null;
  return s.replace(/[:*!?@].*$/, '').trim();
};
function laneHasSample(lane, h) {
  const base = hapSample(h);
  if (!base) return false;
  const n = h.value?.n;
  return lane.samples.some((sp) => sp.base === base && (sp.n == null || n == null || sp.n === n));
}
function laneHasGain(lane, h) {
  const g = h.value?.gain;
  if (typeof g !== 'number') return true;
  for (const vp of lane.vols) {
    const k = knobByPath(vp);
    if (k && Math.abs(g - Number(k.value)) < 0.012) return true;
  }
  return false;
}
// When the track has exactly one instrument with a vol slider (fx/reverb
// groups don't count), an unmatched hap belongs to it — covers single-voice
// engines built through helper functions where source scanning finds no lane.
function soleVolInst() {
  const src = activityKnobs.length ? activityKnobs : knobs;
  let only = null;
  for (const k of src) {
    if (k.path.length < 3 || k.path[2] !== 'vol') continue;
    const id = `${k.path[0]}.${k.path[1]}`;
    if (only === null) only = id;
    else if (only !== id) return null;
  }
  return only;
}
// Which instruments does this hap belong to? Shared by the activity lamps and
// the per-channel output meters (the output wrapper tags the hap for a tap).
function matchHapInsts(h) {
  // muted / gated-to-zero events do not sound — keep the lamp dark
  if (typeof h.value?.gain === 'number' && h.value.gain <= 0.0005) return [];
  // Exact match: `$: … .label('drums.kick')` carries the instrument through
  // the engine, so shared samples / scaled gains cannot confuse the lamp.
  const label = h.value?.label;
  if (typeof label === 'string' && label) {
    const hits = activityLanes.filter((l) =>
      [...l.insts].some((id) => id === label || id.endsWith('.' + label)),
    );
    if (hits.length) return [...new Set(hits.flatMap((l) => [...l.insts]))];
    const direct = activityKnobs.find((k) => k.path.length >= 3 && `${k.path[0]}.${k.path[1]}` === label)
      || knobs.find((k) => k.path.length >= 3 && `${k.path[0]}.${k.path[1]}` === label);
    if (direct) return [label];
  }
  let bySample = activityLanes.filter((l) => laneHasSample(l, h));
  const orbit = h.value?.orbit;
  // Lanes built through a helper (rhodes(), upright(), …) may still have an
  // empty sample list; the lane's .orbit(n) is a reliable second key.
  if (typeof orbit === 'number') {
    if (!bySample.length) {
      bySample = activityLanes.filter((l) => (l.orbits || []).includes(orbit));
    } else if (bySample.length > 1) {
      const sameOrbit = bySample.filter((l) => (l.orbits || []).includes(orbit));
      if (sameOrbit.length) bySample = sameOrbit;
    }
  }
  if (!bySample.length) {
    const sole = soleVolInst();
    return sole ? [sole] : [];
  }
  let chosen = bySample.filter((l) => laneHasGain(l, h));
  // акценты (хэты) — gain = vol × accent, поэтому сверка по громкости мимо;
  // если по сэмплу+индексу дорожка одна, зажигаем её.
  if (!chosen.length && bySample.length === 1) chosen = bySample;
  // Несколько дорожек с тем же сэмплом, но все ведут к одному инструменту
  // (например, motif в разных секциях с разным множителем громкости):
  // лампа должна гореть, даже если эффективный gain тише ручки.
  if (!chosen.length && bySample.length) {
    const key = (l) => [...l.insts].sort().join(',');
    const only = key(bySample[0]);
    if (only && bySample.every((l) => key(l) === only)) chosen = bySample;
  }
  // Секции масштабируют gain (gain = vol × tlOr), поэтому точное равенство
  // ручке не работает. Берём дорожку, у которой hap/vol ближе всего к 1,
  // и только если она явно впереди — иначе оставляем лампу потухшей.
  if (!chosen.length && bySample.length) {
    const g = h.value?.gain;
    if (typeof g === 'number') {
      const closeness = (l) => {
        let best = Infinity;
        for (const vp of l.vols) {
          const k = knobByPath(vp);
          const kv = Number(k?.value);
          if (!(kv > EPS)) continue;
          const r = g / kv;
          if (r > 0.02 && r <= 1.35) best = Math.min(best, Math.abs(Math.log(r)));
        }
        return best;
      };
      const scored = bySample
        .map((l) => [l, closeness(l)])
        .filter(([, d]) => Number.isFinite(d))
        .sort((a, b) => a[1] - b[1]);
      if (scored.length && (scored.length === 1 || scored[1][1] > scored[0][1] + 0.15))
        chosen = [scored[0][0]];
    }
  }
  const out = [...new Set(chosen.flatMap((l) => [...l.insts]))];
  if (out.length) return out;
  const sole = soleVolInst();
  return sole ? [sole] : [];
}
// SFX targets are TONE instrument rows. A complex-instrument lane emits haps
// labelled with its main `group.inst`, while TONE may split the same helper
// into several rows (brain / tone / voice). Expand the matched ids with every
// sub-instrument in the same group so an SFX added to `jazz.tone` or
// `jazzpad.tone` or `jazzdr.brain` routes the lane too.
function sfxIdsFor(ids) {
  const out = [];
  const add = (id) => { if (id && !out.includes(id)) out.push(id); };
  const all = [...(activityKnobs || []), ...(knobs || [])];
  for (const id of ids || []) {
    add(id);
    const group = String(id).split('.')[0];
    for (const k of all) {
      if (!k.path || k.path.length < 3 || k.path[0] !== group) continue;
      add(`${k.path[0]}.${k.path[1]}`);
    }
  }
  return out;
}

// Per-channel metering: tag each hap with `analyze: 'sx:<inst>'` so superdough
// taps its post-gain voice into a named AnalyserNode (the built-in `analyze`
// control creates one per key). Audio is unchanged; the meter loop reads taps.
function meteredOutput(hap, deadline, duration, cps, time) {
  let value = hap?.value;
  try {
    if (typeof hap?.ensureObjectValue === 'function') hap.ensureObjectValue();
    value = hap?.value ?? value;
  } catch {}
  if (value && typeof value === 'object') {
    try {
      const ids = matchHapInsts(hap);
      if (ids.length) {
        const patch = {};
        if (value.analyze == null) {
          // Tap the matched instrument that has a visible mixer meter row.
          const seen = typeof document === 'undefined' ? null
            : ids.find((id) => document.querySelector(`.mx-meter[data-inst="${CSS.escape(id)}"]`));
          patch.analyze = METER_PREFIX + (seen || ids[0]);
          patch.fft = 7;
        }
        const sfxOrbit = sfxOrbitFor(sfxIdsFor(ids));
        if (sfxOrbit != null) patch.orbit = sfxOrbit;
        if (Object.keys(patch).length) value = { ...value, ...patch };
      }
    } catch {}
  }
  return wa.superdough(value, time, duration, cps, hap?.whole?.begin?.valueOf?.());
}
function activityTick() {
  if (!playing || !mirror) return;
  if (document.hidden) return;
  const sched = mirror.repl?.scheduler;
  const pat = sched?.pattern;
  const now = sched?.now?.();
  if (!pat || typeof pat.queryArc !== 'function' || !Number.isFinite(now)) return;
  let haps = [];
  try {
    haps = pat.queryArc(now - 0.02, now + 0.04);
  } catch {
    paintActivity();
    return;
  }
  const t = performance.now();
  for (const h of haps) {
    for (const inst of matchHapInsts(h)) actSeen.set(inst, t);
  }
  paintActivity(t);
  paintHarmonyUi();
}
function startActivity() {
  stopActivity();
  actTimer = setInterval(activityTick, 120);
}
function stopActivity() {
  if (actTimer) clearInterval(actTimer);
  actTimer = null;
  actSeen.clear();
  paintActivity();
  resetOutMeter();
}
function timelineTick() {
  if (!playing || !mirror) return;
  const now = mirror.repl?.scheduler?.now?.();
  if (typeof now !== 'number' || !Number.isFinite(now)) return;
  const total = tlTotal();
  if (!timelineLoop && now >= total) {
    // PLAYER: a finished track is not a reason to be silent — it is a cue.
    if (playerOn) {
      playerAdvance();
      return;
    }
    stop();
    timelineBar = total;
    updatePlayhead(total);
    setSceneStatus('timeline end — stopped');
    return;
  }
  const st = playState();
  const bar =
    st !== 1
      ? inHold()
        ? holdBarValue()
        : 0
      : timelineLoop
        ? Math.floor(now) % total
        : Math.min(total, Math.floor(now));
  timelineBar = bar;
  try {
    const autoPos = st === 1 ? now : inHold() ? holdBarValue() : null;
    applySfxAutomationAt(autoPos);
    syncSfxTempo();
  } catch {}
  // Hidden tab: keep the transport state above (stop/advance at the end still
  // work) but skip playhead/AUTOMATION DOM work; the next visible tick repaints.
  if (document.hidden) return;
  // Playhead and AUTOMATION only change when the bar (or play state) changes.
  // The tick is 120 ms, the bar is ~4 s — skip the other ~32/33 calls.
  const key = st + '|' + bar;
  if (key === tlTickKey) return;
  tlTickKey = key;
  updatePlayhead(bar);
  applyAutomation(bar);
}

async function applyTimeline() {
  if (!mirror) return;
  setStatus('applying timeline…');
  try {
    await mirror.evaluate();
    if (mirror.repl?.state?.evalError) throw mirror.repl.state.evalError;
    buildKnobs();
    setStatus('timeline applied');
    setSceneStatus('timeline applied');
  } catch (e) {
    setStatus(e.message, true);
  }
}

$('tlAdd')?.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  addTimelineSection();
});
$('tlTrack')?.addEventListener('click', (e) => {
  if (e.target.closest?.('.tl-block')) return;
  const r = e.currentTarget.getBoundingClientRect();
  if (!r.width) return;
  const bar = ((e.clientX - r.left) / r.width) * tlTotal();
  if (inHold()) { setHoldBar(bar); renderTimeline(); }
  seekTimeline(bar);
});
$('tlRuler')?.addEventListener('click', (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  if (!r.width) return;
  const bar = ((e.clientX - r.left) / r.width) * tlTotal();
  if (inHold()) { setHoldBar(bar); renderTimeline(); }
  seekTimeline(bar);
});
$('tlApply')?.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  applyTimeline();
});
$('tlLoop')?.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  timelineLoop = !timelineLoop;
  e.currentTarget.classList.toggle('on', timelineLoop);
  setSceneStatus(`timeline: ${timelineLoop ? 'loop' : 'stop at end'}`);
});
$('tlStop')?.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  stop();
});

function bindPadKeys() {
  const typing = () => {
    const ae = document.activeElement;
    return !!(ae && (ae.closest?.('.cm-editor') || /INPUT|TEXTAREA|SELECT/.test(ae.tagName || '')));
  };
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || typing()) return;
    const i = Number(e.key) - 1;
    if (!Number.isInteger(i) || i < 0 || i > 8 || !padButtons.has(i)) return;
    e.preventDefault();
    if (e.repeat) return;
    heldKeys.add(i);
    pressPadAt(i, true);
  });
  document.addEventListener('keyup', (e) => {
    const i = Number(e.key) - 1;
    if (!Number.isInteger(i) || !heldKeys.delete(i)) return;
    pressPadAt(i, false);
  });
  window.addEventListener('blur', () => {
    for (const i of heldKeys) pressPadAt(i, false);
    heldKeys.clear();
  });
}

// ── SCENES: `// @scenes` presets (any key names) ──────────────────
function renderScenes() {
  const root = $('scenes');
  if (!root) return;
  root.innerHTML = '';
  const entries = Object.entries(scenes || {}).filter(([, v]) => v && typeof v === 'object');
  if (!entries.length) {
    root.hidden = true;
    syncSwitchPanel();
    return;
  }
  root.hidden = false;
  const cap = document.createElement('span');
  cap.className = 'cap';
  cap.textContent = 'Scenes';
  root.appendChild(cap);
  for (const [name, values] of entries) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'scene';
    b.textContent = name;
    b.title = `apply scene: ${name}`;
    b.addEventListener('click', () => applyValues(values, name));
    root.appendChild(b);
  }
  syncSwitchPanel();
}

// Last preset chosen from a group's preset select, keyed by `group.inst`.
// The TONE panel is rebuilt after every apply (render()), so without this the
// select snapped back to "preset…" and the chosen preset looked like it never
// changed. Cleared again as soon as a knob is edited by hand.
const presetSelection = new Map();
let presetApplyDepth = 0;

function clearPresetSelectionFor(path) {
  if (!Array.isArray(path) || path.length < 3 || !presetSelection.size) return;
  const pkey = `${path[0]}.${path[1]}`;
  if (!presetSelection.has(pkey)) return;
  presetSelection.delete(pkey);
  for (const sel of document.querySelectorAll(`.preset-select[data-preset-key="${pkey}"]`)) sel.value = '';
}

// Apply values by knob paths, right-to-left so edits do not shift positions.
function applyValues(values, label = 'scene') {
  const byKey = new Map(knobs.map((k) => [knobKey(k), k]));
  const entries = Object.entries(values || {});
  const pairs = [];
  for (const [key, raw] of entries) {
    const k = byKey.get(key);
    const v = Number(raw);
    if (!k || !Number.isFinite(v)) continue;
    pairs.push([k, Math.min(k.max, Math.max(k.min, v))]);
  }
  pairs.sort((a, b) => b[0].idx - a[0].idx);
  presetApplyDepth++;
  try {
    for (const [k, v] of pairs) {
      k.value = v;
      setKnob(k, v);
    }
  } finally {
    presetApplyDepth--;
  }
  render();
  renderScenes();
  setSceneStatus(`${label}: ${pairs.length}/${entries.length} values`);
  return pairs.length;
}

function renderMixer(groups) {
  const root = $('mixlist');
  root.innerHTML = '';
  const rows = document.createElement('div');
  rows.className = 'rows';
  for (const [g, insts] of groups) {
    if (g === DRUM_GROUP) continue; // drum machine has its own mini-mixer
    for (const [inst, params] of insts) {
      const vol = params.find((p) => p.path[2] === 'vol');
      if (!vol) continue;
      const row = makeRow(vol, instLabel(g, inst));
      row.classList.add('is-vol');
      const id = `${g}.${inst}`;
      const dot = document.createElement('i');
      dot.className = 'act-dot';
      dot.dataset.inst = id;
      dot.title = id + ' — sounding';
      row.querySelector('label')?.prepend(dot);
      const tools = document.createElement('span');
      tools.className = 'mx-tools';
      tools.append(makeMsButton('m', 'main', id), makeMsButton('s', 'main', id));
      const gm = instrumentMutes.get(inst);
      if (gm) {
        const gmKnob = knobs.find((k) => k.path.length === 0 && k.name === gm);
        if (gmKnob) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'g';
          b.dataset.gmute = gm;
          b.textContent = 'G';
          b.title = `group mute: ${gm}`;
          const groups2 = [...new Set(instrumentMutes.values())].sort();
          b.style.setProperty('--g', MUTE_COLORS[groups2.indexOf(gm) % MUTE_COLORS.length]);
          const paint = () => b.classList.toggle('on', Number(gmKnob.value) > 0.5);
          paint();
          b.addEventListener('click', (e) => {
            e.stopPropagation();
            const next = Number(gmKnob.value) > 0.5 ? gmKnob.min : gmKnob.max;
            gmKnob.value = next;
            setKnob(gmKnob, next);
            document
              .querySelectorAll(`.mx-tools button.g[data-gmute="${gm}"]`)
              .forEach((x) => x.classList.toggle('on', next > 0.5));
          });
          tools.appendChild(b);
        }
      }
      row.appendChild(tools);
      const meter = document.createElement('span');
      meter.className = 'mx-meter';
      meter.dataset.inst = id;
      meter.title = id + ' — output peak (voice + inserts); red = over 0 dBFS';
      const bar = document.createElement('i');
      const num = document.createElement('b');
      meter.append(bar, num);
      row.appendChild(meter);
      rows.appendChild(row);
    }
  }
  root.appendChild(rows);
}

// ТОНКИЕ НАСТРОЙКИ: всё, кроме vol. Два уровня сворачивания — группа и
// инструмент; состояние запоминается между eval'ами (openState).
function laneForInstrument(g, inst) {
  const id = `${g}.${inst}`;
  return activityLanes.find((lane) => lane.label === id)
    || activityLanes.find((lane) => lane.insts.has(id))
    || null;
}

const SYNTH_SOUNDS = new Set(['sine', 'saw', 'sawtooth', 'triangle', 'square', 'supersaw', 'pulse', 'zzfx', 'white', 'pink', 'brown']);

const GRAIN_PARAMS = ['pos', 'win', 'dens', 'ovl', 'scan', 'jit', 'spread'];

function isGrainInstrument(params, lane) {
  const names = new Set(params.map((p) => p.name));
  const text = lane?.text || '';
  const hasSample = (lane?.samples || []).some((s) => s.base && !SYNTH_SOUNDS.has(s.base));
  const grainish = GRAIN_PARAMS.filter((n) => names.has(n)).length;
  return names.has('slices') || names.has('striate') || names.has('slice') || names.has('chop')
    || /\.(?:striate|slice|chop)\s*\(/.test(text)
    || /^breaks\./.test(lane?.label || '')
    || (hasSample && /\.\s*n\s*\(/.test(text))
    // Dynamic grain voices: `s(src.pick(bank))` has no literal sample name, so
    // detect the strong grain-parameter signature instead.
    || grainish >= 3;
}

function grainLane(g, inst, params) {
  const lane = laneForInstrument(g, inst);
  if (!lane) return null;
  if (/^drums\.(?:chop|cutpad)$/.test(lane.label || '')) return null;
  if (!isGrainInstrument(params, lane)) return null;
  return lane;
}

function grainVizLane(g, inst, params, enabled = grainVizOn) {
  if (!enabled) return null;
  return grainLane(g, inst, params);
}

function overlayLanes(lane) {
  const base = lane?.samples?.[0]?.base;
  if (!base) return [];
  return activityLanes
    .filter((other) => other !== lane
      && other.label
      && other.samples?.some((sample) => sample.base === base))
    .map((other) => ({ label: other.label, color: '#7fb0ff' }));
}

const HARMONY_ROOT_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const harmonyInfoCache = new Map();
let lastHarmonyPaint = 0;
let trackHarmonyInfo = null;

function updateTrackHarmony() {
  const src = mirror?.editor?.state?.doc?.toString?.() ?? code ?? '';
  const raw = parseTrackHarmony(src);
  const norm = raw ? normalizeTrackHarmony(raw) : null;
  trackHarmonyInfo = norm && norm.segments.length
    ? { harmony: norm, stale: isTrackHarmonyStale(src, raw) }
    : null;
  paintTrackHarmony();
}

function paintTrackHarmony() {
  const el = $('trackHarmony');
  if (!el) return;
  const info = trackHarmonyInfo;
  if (!info) {
    el.hidden = true;
    el.textContent = '';
    return;
  }
  const now = mirror?.repl?.scheduler?.now?.() ?? 0;
  const bar = Math.floor(now);
  const st = trackHarmonyAt(info.harmony, bar);
  const key = fmtHarmonyState(st);
  const leader = readHarmonyState('Harmony', bar);
  const over = leader && leader.leader !== false && leader.source !== 'track'
    ? ` · led by ${leader.owner || leader.source}`
    : '';
  const stale = info.stale ? ' · stale — notes changed since scan' : '';
  el.hidden = false;
  el.classList.toggle('stale', !!info.stale);
  el.textContent = `TRACK · ${key} · bar ${bar + 1} · ${info.harmony.bars} bars${over}${stale}`;
}

function harmonyBusOption(src, callName, def) {
  const call = findHelperCallObject(src, callName);
  if (!call) return def;
  const region = src.slice(call.open, call.close + 1);
  const m = /(?:^|[,{\s])harmonyBus\s*:\s*(['"])([^'"]*)\1/.exec(region);
  return m && m[2] ? m[2] : def;
}

const HARMONY_QUALITY_NAMES = {
  open5: 'open 5', triad: 'triad', sus2: 'sus2', sus4: 'sus4', add9: 'add9',
  '7th': '7th', '6/9': '6/9', quartal: 'quartal', fifths: 'fifths',
};
function fmtHarmonyState(st) {
  if (!st || !st.key || !Number.isFinite(Number(st.key.root))) return '';
  const root = HARMONY_ROOT_NAMES[mod12(st.key.root)] || String(st.key.root);
  const mode = String(st.key.mode || '').replace(/-/g, ' ');
  let out = `${root}${mode ? ' ' + mode : ''}`;
  if (st.chord && Number.isFinite(Number(st.chord.root))) {
    const cr = HARMONY_ROOT_NAMES[mod12(st.chord.root)] || String(st.chord.root);
    const q = st.chord.quality ? String(st.chord.quality) : '';
    const label = HARMONY_QUALITY_NAMES[q];
    out += label ? ` · ${cr} ${label}` : ` · ${cr}${q}`;
  }
  return out;
}

function harmonyGroupInfo(g) {
  const helperCall = Object.keys(HELPER_INSTRUMENTS).find((c) => HELPER_INSTRUMENTS[c].group === g);
  if (!helperCall) return null;
  const spec = HELPER_INSTRUMENTS[helperCall];
  const hm = spec?.harmony;
  if (!hm) return null;
  const roleKnob = hm.roleKey ? knobs.find((k) => k.path.length >= 3 && k.path[0] === g && k.name === hm.roleKey) : null;
  const linkKnob = hm.linkKey ? knobs.find((k) => k.path.length >= 3 && k.path[0] === g && k.name === hm.linkKey) : null;
  let role = hm.roleDefault || 'lead';
  if (hm.linkKey) role = linkKnob ? (Number(linkKnob.value) >= 0.5 ? 'follow' : 'free') : role;
  else if (roleKnob) {
    const idx = clamp(Math.round(Number(roleKnob.value) || 0), 0, ROLE_OPTIONS.length - 1);
    role = roleName(ROLE_OPTIONS[idx], hm.roleDefault || 'auto');
  }
  const src = mirror?.editor?.state?.doc?.toString?.() ?? '';
  const bus = harmonyBusOption(src, helperCall, hm.bus);
  const outBus = hm.outBus || bus;
  const targetKnob = roleKnob || linkKnob || knobs.find((k) => k.path.length >= 3 && k.path[0] === g);
  const inst = targetKnob ? `${targetKnob.path[0]}.${targetKnob.path[1]}` : null;
  return { group: g, helperCall, inst, role, bus, outBus, hm };
}

function harmonyStatusText(info) {
  if (!info) return '';
  const now = mirror?.repl?.scheduler?.now?.() ?? 0;
  const bar = Math.floor(now);
  if (info.hm.linkKey) {
    const st = readHarmonyState(info.bus, bar);
    if (info.role === 'follow') return `FOLLOW ← ${info.bus}${st ? ' · ' + fmtHarmonyState(st) : ' (no leader)'}`;
    return 'FREE';
  }
  const roleTxt = info.role.toUpperCase();
  if (info.role === 'free') return 'FREE';
  if (info.group === 'jazzpad') {
    const st = readHarmonyState(info.outBus, bar);
    const followed = st && st.leader === false;
    const rel = followed
      ? `follows ${st.follows || 'Harmony'}`
      : (st ? 'leads Jazz' : 'free (no leader)');
    return `${roleTxt} · ${rel}${st ? ' · ' + fmtHarmonyState(st) : ''}`;
  }
  if (info.role === 'lead') {
    const st = readHarmonyLeader(info.outBus, bar) || readActiveHarmony(bar, info.bus);
    return `LEAD → ${info.outBus}${st ? ' · ' + fmtHarmonyState(st) : ''}`;
  }
  if (info.role === 'follow') {
    const st = readActiveHarmony(bar, info.bus);
    return `FOLLOW ← ${info.bus}${st ? ' · ' + fmtHarmonyState(st) : ' (no leader)'}`;
  }
  const st = readActiveHarmony(bar, info.bus);
  if (st) {
    const who = st.owner || st.source || 'leader';
    return `AUTO · follows ${who} · ${fmtHarmonyState(st)}`;
  }
  return 'AUTO · free (no leader)';
}

function paintHarmonyUi(force = false) {
  const nowMs = performance.now();
  if (!force && nowMs - lastHarmonyPaint < 400) return;
  lastHarmonyPaint = nowMs;
  paintTrackHarmony();
  refreshComposer(force);
  for (const el of document.querySelectorAll('[data-harmony-group]')) {
    const info = harmonyInfoCache.get(el.dataset.harmonyGroup);
    if (!info) continue;
    const text = harmonyStatusText(info);
    if (el.classList.contains('harmony-badge')) {
      el.textContent = info.role.toUpperCase();
      el.className = `harmony-badge ${info.role}`;
      el.title = text;
    } else if (el.classList.contains('grp-harm-readout')) {
      const head = harmonyHeaderText(info);
      el.hidden = info.role === 'free' || !head;
      if (el.textContent !== head) el.textContent = head;
      el.title = text;
    } else if (el.textContent !== text) {
      el.textContent = text;
    }
  }
}

// ── Shared module-header switches ──────────────────────────────────────────
// Common controls move out of the parameter rows into one compact line right
// under the module title: HARM (Auto/Lead/Follow/Free), live root/key readout,
// STRDL (WASM/stock Strudel), ECO (low CPU). Generic: any group with these
// knobs gets the bar, no per-instrument wiring.
const HEADER_ROLE_CAPS = ['AUTO', 'LEAD', 'FOLLOW', 'FREE'];

function groupHeaderSwitches(g, insts) {
  const all = [...insts.values()].flat().filter((p) => !p.virtual && p.path[0] === g);
  const harmony = all.find((p) => p.name === 'harmonyRole' && Array.isArray(p.options) && p.options.length >= 3);
  const engine = all.find((p) => p.name === 'engine'
    && ((Array.isArray(p.options) && p.options.length === 2)
      || (p.min === 0 && p.max === 1 && p.step === 1 && /wasm|strudel/i.test(p.label || ''))));
  const eco = all.find((p) => p.name === 'eco' && p.min === 0 && p.max === 1);
  if (!harmony && !engine && !eco) return null;
  return { harmony, engine, eco, hidden: new Set([harmony, engine, eco].filter(Boolean)) };
}

function commitSelectKnob(k, v) {
  setKnob(k, v);
  if (k.name === 'harmonyRole') {
    refreshComposer(); // live role already applied via setKnob
    evaluatePreservingTransport().then(() => refreshComposer()).catch((err) => setStatus(err.message, true));
    paintHarmonyUi(true);
  }
}

function harmonyHeaderText(info) {
  const bar = Math.floor(mirror?.repl?.scheduler?.now?.() ?? 0);
  const st = info.role === 'lead'
    ? (readHarmonyState(info.outBus, bar) || readActiveHarmony(bar, info.bus))
    : readActiveHarmony(bar, info.bus);
  if (!st || !st.key || !Number.isFinite(Number(st.key.root))) {
    const rootKnob = knobs.find((k) => k.path[0] === info.group && /^(root|key)$/.test(k.name));
    const root = rootKnob ? HARMONY_ROOT_NAMES[mod12(rootKnob.value)] : null;
    return root ? `ROOT ${root} · local` : '';
  }
  const root = HARMONY_ROOT_NAMES[mod12(st.key.root)] || String(st.key.root);
  const mode = String(st.key.mode || '').replace(/-/g, ' ');
  let out = `ROOT ${root}${mode ? ' · ' + mode.toUpperCase() : ''}`;
  if (st.chord && Number.isFinite(Number(st.chord.root))) {
    const cr = HARMONY_ROOT_NAMES[mod12(st.chord.root)] || String(st.chord.root);
    const q = st.chord.quality ? String(st.chord.quality) : '';
    if (q) out += ` · ${cr}${q}`;
  }
  return out;
}

function buildGroupSwitches(g, spec, hInfo) {
  const bar = document.createElement('div');
  bar.className = 'grp-switches';
  // The bar lives inside the draggable <summary>: never toggle the <details>
  // or start a group drag when using a switch.
  for (const ev of ['pointerdown', 'mousedown', 'click', 'dragstart', 'change']) {
    bar.addEventListener(ev, (e) => e.stopPropagation());
  }
  if (spec.harmony) {
    const k = spec.harmony;
    const lab = document.createElement('label');
    lab.className = 'hs hs-harm';
    const cap = document.createElement('span');
    cap.className = 'hs-cap';
    cap.textContent = 'HARM';
    cap.title = k.desc || 'How this module joins the Harmony Bus';
    const sel = document.createElement('select');
    sel.dataset.hs = 'harmony';
    HEADER_ROLE_CAPS.forEach((txt, idx) => {
      const o = document.createElement('option');
      o.value = String(idx);
      o.textContent = txt;
      sel.appendChild(o);
    });
    sel.value = String(clamp(Math.round(Number(k.value) || 0), 0, 3));
    sel.addEventListener('change', () => commitSelectKnob(k, Number(sel.value)));
    lab.append(cap, sel);
    bar.appendChild(lab);
  }
  if (hInfo && spec.harmony) {
    const readout = document.createElement('span');
    readout.className = 'grp-harm-readout';
    readout.dataset.harmonyGroup = g;
    readout.textContent = harmonyHeaderText(hInfo);
    readout.title = harmonyStatusText(hInfo);
    bar.appendChild(readout);
  }
  if (spec.engine) {
    const k = spec.engine;
    const box = document.createElement('span');
    box.className = 'hs hs-seg';
    box.dataset.hs = 'engine';
    box.title = k.desc || 'Voice engine: WASM or stock Strudel';
    ['WASM', 'STRDL'].forEach((txt, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.val = String(idx);
      b.textContent = txt;
      b.classList.toggle('on', Math.round(Number(k.value) || 0) === idx);
      b.addEventListener('click', () => {
        commitSelectKnob(k, idx);
        for (const other of box.querySelectorAll('button')) other.classList.toggle('on', other === b);
      });
      box.appendChild(b);
    });
    bar.appendChild(box);
  }
  if (spec.eco) {
    const k = spec.eco;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hs hs-eco';
    b.dataset.hs = 'eco';
    b.title = k.desc || 'Eco (low CPU)';
    const sync = () => {
      const on = Number(k.value) >= 0.5;
      b.classList.toggle('on', on);
      b.textContent = on ? 'ECO ON' : 'ECO';
    };
    b.addEventListener('click', () => {
      commitSelectKnob(k, Number(k.value) >= 0.5 ? 0 : 1);
      sync();
    });
    sync();
    bar.appendChild(b);
  }
  return bar;
}

// Native FX rows inside a TONE instrument card: the + buttons add an effect to
// the `panel:fx` region (and the lane opt-in), the knobs rewrite it.
function fxBlock(g, inst) {
  const id = `${g}.${inst}`;
  const list = panelFx.get(id) || [];
  const lane = laneForInstrument(g, inst);
  if (!list.length && !lane) return null;
  const box = document.createElement('div');
  box.className = 'fx-rack';
  const head = document.createElement('div');
  head.className = 'fx-rack-head';
  const title = document.createElement('span');
  title.textContent = 'FX';
  head.appendChild(title);
  if (lane) {
    for (const [name, def] of Object.entries(NATIVE_FX)) {
      if (list.some((e) => e.effect === name)) continue;
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'fx-add';
      add.textContent = `+ ${def.title}`;
      add.title = 'add a native Strudel effect to this lane';
      add.addEventListener('click', () => {
        const next = new Map(panelFx);
        const entry = { effect: name };
        for (const p of def.params) entry[p.key] = p.def;
        next.set(id, [...list, entry]);
        commitPanelFx(next, { ensureId: id, on: true, delay: 0 });
      });
      head.appendChild(add);
    }
  }
  box.appendChild(head);
  list.forEach((fx, fi) => {
    const def = NATIVE_FX[fx.effect];
    const card = document.createElement('div');
    card.className = 'fx-card';
    const ch = document.createElement('div');
    ch.className = 'fx-card-head';
    const nm = document.createElement('span');
    nm.textContent = def.title;
    const rm = document.createElement('button');
    rm.type = 'button'; rm.className = 'fx-del'; rm.textContent = '×'; rm.title = `remove ${def.title}`;
    rm.addEventListener('click', async () => {
      if (!(await confirmAction({ title: 'Remove FX?', text: `Remove ${def.title} from ${id}?`, ok: 'Remove' }))) return;
      const next = new Map(panelFx);
      const rest = (next.get(id) || []).filter((_, i2) => i2 !== fi);
      if (rest.length) next.set(id, rest); else next.delete(id);
      commitPanelFx(next, { ensureId: id, on: rest.length > 0, delay: 0 });
    });
    ch.append(nm, rm);
    card.appendChild(ch);
    for (const p of def.params) {
      const row = document.createElement('div');
      row.className = 'fx-row';
      row.dataset.kind = 'space';
      const lab = document.createElement('span');
      lab.textContent = p.label;
      const inp = document.createElement('input');
      inp.type = 'range'; inp.min = p.min; inp.max = p.max; inp.step = p.step;
      inp.value = String(fx[p.key]);
      syncRangeFill(inp);
      const out = document.createElement('span');
      out.className = 'v'; out.textContent = fxValueText(p, fx[p.key]);
      inp.addEventListener('input', () => {
        syncRangeFill(inp);
        out.textContent = fxValueText(p, Number(inp.value));
      });
      inp.addEventListener('change', () => {
        const next = new Map(panelFx);
        const arr = (next.get(id) || []).slice();
        arr[fi] = { ...arr[fi], [p.key]: Number(inp.value) };
        next.set(id, arr);
        commitPanelFx(next);
      });
      row.append(lab, inp, out);
      card.appendChild(row);
    }
    box.appendChild(card);
  });
  return box;
}

// Render one named item from a `UI.sections` layout. Names resolve to an
// instrument knob first, then to a voice-owned switch (rendered as a stepped
// rotary knob in volumetric mode, or its button group in sliders mode).
// Brain-aware TONE sections: rows whose manifest entry names a `brain` (or
// `brains`) owner are hidden unless that brain is the active one selected by
// the group's `brain` knob. Param groups left with no visible rows hide too.
function activeBrainIdForGroup(g) {
  const sel = knobs.find((k) => k.brainSelector && Array.isArray(k.path) && k.path[0] === g);
  if (!sel) return null;
  const idx = Math.max(0, Math.min(BRAIN_IDS.length - 1, Math.round(Number(sel.value) || 0)));
  return BRAIN_IDS[idx] || null;
}

function applyBrainVisibility(root, active) {
  if (!root || !active) return;
  for (const row of root.querySelectorAll('[data-brain]')) {
    const ids = String(row.dataset.brain || '').split(/\s+/).filter(Boolean);
    row.classList.toggle('brain-off', !ids.includes(active));
  }
  for (const d of root.querySelectorAll('details.param-group')) {
    const rows = [...d.querySelectorAll('.row, .rk-cell')];
    if (!rows.length) continue;
    d.classList.toggle('brain-off', !rows.some((r) => !r.classList.contains('brain-off')));
  }
}

function syncBrainVisibility(k) {
  const g = k?.path?.[0];
  const inst = k?.path?.[1];
  if (!g || !inst) return;
  const card = document.querySelector(`details.inst[data-inst="${g}.${inst}"]`);
  if (!card) return;
  const idx = Math.max(0, Math.min(BRAIN_IDS.length - 1, Math.round(Number(k.value) || 0)));
  applyBrainVisibility(card, BRAIN_IDS[idx] || null);
}

// Render parameter rows, turning `group`/`parent` metadata into collapsible
// `<details>` sections (max two levels). The track call stays flat.
function appendParamRows(root, params, renderRow, openKey, style, skin) {
  if (!params.some((p) => p.groupMeta?.group)) {
    for (const p of params) root.appendChild(renderRow(p));
    return;
  }
  const layout = buildParamLayout(params.map((p, i) => ({ key: p.name, meta: p.groupMeta, item: p, index: i })));
  const addNode = (parent, node, depth) => {
    if (node.kind === 'row') {
      parent.appendChild(renderRow(node.item));
      return;
    }
    const d = document.createElement('details');
    d.className = 'param-group' + (depth ? ' param-subgroup' : '');
    const key = `${openKey}.pg.${depth}.${node.name}`;
    d.open = openState.get(key) ?? true;
    d.addEventListener('toggle', () => openState.set(key, d.open));
    const sum = document.createElement('summary');
    sum.textContent = node.name;
    d.appendChild(sum);
    const body = document.createElement('div');
    body.className = 'rows param-group-body' + (style !== 'sliders' ? ' knobs' : '') + (style === '3d' ? ' knobs3d' : '');
    for (const child of node.children) addNode(body, child, depth + 1);
    d.appendChild(body);
    parent.appendChild(d);
  };
  for (const node of layout) addNode(root, node, 0);
}

function makeSectionItem(name, ctx) {
  const { byName, swByName, useStyle, skin } = ctx;
  const p = byName.get(name);
  if (p) return makeRow(p, p.label || paramLabel(p.name), { style: useStyle, skin });
  const sw = swByName.get(name);
  if (!sw) return null;
  const caps = switchCaps[sw.name] || [];
  if (useStyle === '3d') {
    const row = document.createElement('div');
    row.className = 'rk-cell';
    const lab = document.createElement('label');
    lab.className = 'rk-label';
    lab.textContent = sw.name;
    const input = document.createElement('input');
    input.type = 'range';
    input.min = sw.min;
    input.max = sw.max;
    input.step = sw.step || 1;
    input.value = sw.value;
    const show = (v) => caps[Math.round(Number(v))] ?? fmt(v);
    const rk = attachRoundKnob(input, {
      format: show, style: useStyle, defValue: sw.value,
      title: caps.length ? `${sw.name}: ${caps.join(' / ')}` : sw.name, stepped: true,
      design: skin?.switch, steps: Math.max(2, sw.max - sw.min + 1),
    });
    input.addEventListener('input', () => queueKnob(sw, Number(input.value)));
    row.append(rk.el, lab, rk.readout);
    return row;
  }
  return buildSwitchBox(sw);
}

function fm6KnobValues(g, inst) {
  const out = {};
  for (const k of knobs) {
    if (!k.path || k.path.length < 3 || k.path[0] !== g || k.path[1] !== inst) continue;
    const key = k.path[2];
    if (key === 'vol') continue;
    out[key] = Number(k.value);
  }
  return out;
}

function importFm6PresetText(text) {
  try {
    const incoming = parseFm6LibraryJSON(text);
    const before = Object.keys(fm6Library.presets).length;
    const merged = mergeFm6Libraries(fm6Library, incoming);
    const added = Object.keys(merged.presets).length - before;
    fm6Library = saveFm6Library(merged);
    render();
    setStatus(`FM6 presets imported (${added} new, ${Object.keys(merged.presets).length} total)`);
  } catch (err) {
    setStatus(`FM6 import failed: ${err.message}`, true);
  }
}

function fm6PresetCard(g, inst, presetSel) {
  const card = document.createElement('div');
  card.className = 'fm6-preset-card';
  const row1 = document.createElement('div');
  row1.className = 'fm6-preset-row';
  const name = document.createElement('input');
  name.type = 'text';
  name.className = 'fm6-preset-name';
  name.placeholder = 'preset name';
  name.title = 'name for the saved FM6 patch';
  const save = document.createElement('button');
  save.type = 'button';
  save.textContent = 'Save';
  save.title = 'save the current patch + macros to the browser library';
  save.addEventListener('click', () => {
    const label = name.value.trim();
    if (!label) {
      setStatus('FM6: enter a preset name first', true);
      return;
    }
    const snap = fm6SnapshotFromValues(fm6KnobValues(g, inst), label);
    if (!snap) {
      setStatus('FM6: could not snapshot this patch', true);
      return;
    }
    fm6Library = saveFm6Library(saveFm6Preset(fm6Library, label, snap));
    render();
    setStatus(`FM6 preset saved: ${snap.name}`);
  });
  const del = document.createElement('button');
  del.type = 'button';
  del.textContent = 'Delete';
  del.title = 'delete the selected user preset';
  del.addEventListener('click', () => {
    const target = presetSel?.value || name.value.trim();
    if (!target || !fm6Library.presets[target]) {
      setStatus('FM6: select a saved user preset to delete', true);
      return;
    }
    fm6Library = saveFm6Library(deleteFm6Preset(fm6Library, target));
    render();
    setStatus(`FM6 preset deleted: ${target}`);
  });
  row1.append(name, save, del);

  const row2 = document.createElement('div');
  row2.className = 'fm6-preset-row';
  const exportBtn = document.createElement('button');
  exportBtn.type = 'button';
  exportBtn.textContent = 'Export JSON';
  exportBtn.title = 'download the FM6 preset library as JSON';
  exportBtn.addEventListener('click', () => {
    const text = serializeFm6Library(fm6Library);
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fm6-presets.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus(`FM6 presets exported (${Object.keys(fm6Library.presets).length})`);
  });
  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.textContent = 'Copy JSON';
  copyBtn.title = 'copy the FM6 preset library JSON to the clipboard';
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(serializeFm6Library(fm6Library));
      setStatus('FM6 presets copied to clipboard');
    } catch (err) {
      setStatus(`FM6 copy failed: ${err.message}`, true);
    }
  });
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = '.json,application/json';
  fileInput.hidden = true;
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    importFm6PresetText(await file.text());
    fileInput.value = '';
  });
  const importBtn = document.createElement('button');
  importBtn.type = 'button';
  importBtn.textContent = 'Import file';
  importBtn.title = 'import an FM6 preset JSON file (merges into the library)';
  importBtn.addEventListener('click', () => fileInput.click());
  const pasteBtn = document.createElement('button');
  pasteBtn.type = 'button';
  pasteBtn.textContent = 'Import clipboard';
  pasteBtn.title = 'import FM6 preset JSON from the clipboard (merges into the library)';
  pasteBtn.addEventListener('click', async () => {
    try {
      importFm6PresetText(await navigator.clipboard.readText());
    } catch (err) {
      setStatus(`FM6 clipboard import failed: ${err.message}`, true);
    }
  });
  row2.append(exportBtn, copyBtn, importBtn, pasteBtn, fileInput);
  card.append(row1, row2);
  return card;
}

function renderTone(groups, internalSwitches = new Map(), sections = null, uiSkins = null) {
  const roots = [$('tonelist'), $('tonelist2'), $('tonelist3')].filter(Boolean);
  for (const viz of grainVizInstances) viz.destroy();
  grainVizInstances = [];
  for (const viz of riffVizInstances) viz.destroy();
  riffVizInstances = [];
  for (const viz of padsVizInstances) viz.destroy();
  padsVizInstances = [];
  for (const viz of gridsVizInstances) viz.destroy();
  gridsVizInstances = [];
  for (const viz of benjolinVizInstances) viz.destroy();
  benjolinVizInstances = [];
  for (const viz of ringsVizInstances) viz.destroy();
  ringsVizInstances = [];
  for (const viz of marblesVizInstances) viz.destroy();
  marblesVizInstances = [];
  for (const viz of psyVizInstances) viz.destroy();
  psyVizInstances = [];
  for (const viz of insectsVizInstances) viz.destroy();
  insectsVizInstances = [];
  for (const viz of hakkenVizInstances) viz.destroy();
  hakkenVizInstances = [];
  for (const viz of idmVizInstances) viz.destroy();
  idmVizInstances = [];
  for (const viz of baliVizInstances) viz.destroy();
  baliVizInstances = [];
  for (const viz of khmerVizInstances) viz.destroy();
  khmerVizInstances = [];
  for (const viz of koreanVizInstances) viz.destroy();
  koreanVizInstances = [];
  for (const viz of eweVizInstances) viz.destroy();
  eweVizInstances = [];
  for (const viz of thaiVizInstances) viz.destroy();
  thaiVizInstances = [];
  for (const viz of gabberVizInstances) viz.destroy();
  gabberVizInstances = [];
  for (const viz of amonVizInstances) viz.destroy();
  amonVizInstances = [];
  for (const viz of dnbVizInstances) viz.destroy();
  dnbVizInstances = [];
  for (const viz of jungleVizInstances) viz.destroy();
  jungleVizInstances = [];
  for (const r of roots) r.innerHTML = '';
  // Stack assignment saved in the track wins over the session default.
  if (uiMode === 'live') {
    const saved = readToneLayout(editorCode());
    for (const [g, st] of Object.entries(saved)) {
      const n = Number(st);
      if (groups.has(g) && Number.isFinite(n)) stackOfGroup.set(g, clamp(Math.round(n), 0, 2));
    }
  }
  // Order groups per stack: explicit drag order first, new groups appended.
  const byStack = [[], [], []];
  for (const g of groups.keys()) byStack[clamp(stackOfGroup.get(g) ?? 0, 0, 2)].push(g);
  for (let s = 0; s < 3; s++) {
    const ordered = stackOrder[s].filter((g) => byStack[s].includes(g));
    for (const g of byStack[s]) if (!ordered.includes(g)) ordered.push(g);
    stackOrder[s] = ordered;
  }
  const orderedGroups = [...stackOrder[0], ...stackOrder[1], ...stackOrder[2]];
  for (const g of orderedGroups) {
    const insts = groups.get(g);
    if (!insts) continue;
    const hasParams = [...insts.values()].some((p) => p.some((x) => x.path[2] !== 'vol'));
    if (!hasParams) continue;

    const gd = document.createElement('details');
    gd.className = 'grp';
    const autoGroup = AUTO_OPEN_GROUPS.has(g)
      || [...insts.keys()].some((i) => AUTO_OPEN_INSTS.has(i))
      || [...insts].some(([inst, params]) => !!grainVizLane(g, inst, params));
    gd.open = openState.get(g) ?? autoGroup;
    gd.addEventListener('toggle', () => openState.set(g, gd.open));
    const gs = document.createElement('summary');
    const gsLabel = document.createElement('span');
    gsLabel.textContent = groupLabel(g);
    gs.appendChild(gsLabel);
    const helperCall = Object.keys(HELPER_INSTRUMENTS).find((c) => HELPER_INSTRUMENTS[c].group === g);
    const groupSpec = helperSpecForGroup(g);
    const hInfo = harmonyGroupInfo(g);
    const hs = groupHeaderSwitches(g, insts);
    if (hInfo || hs?.harmony) harmonyInfoCache.set(g, hInfo);
    if (hInfo && !hs?.harmony) {
      const badge = document.createElement('span');
      badge.className = `harmony-badge ${hInfo.role}`;
      badge.dataset.harmonyGroup = g;
      badge.textContent = hInfo.role.toUpperCase();
      gs.appendChild(badge);
    }
    if (groupSpec) {
      const ms = document.createElement('span');
      ms.className = 'tone-ms';
      const mainId = `${g}.${groupSpec.inst}`;
      ms.append(makeMsButton('m', 'main', mainId), makeMsButton('s', 'main', mainId));
      gs.appendChild(ms);
    }
    if (helperCall) {
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'grp-del';
      del.textContent = '×';
      del.title = `remove ${groupLabel(g)} from the track`;
      del.addEventListener('pointerdown', (e) => e.stopPropagation());
      del.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!(await confirmAction({ title: 'Remove instrument?', text: `Remove ${groupLabel(g)} from the track?`, ok: 'Remove' }))) return;
        removeComplexInstrument(helperCall, g);
      });
      gs.appendChild(del);
    }
    if (hs) gs.appendChild(buildGroupSwitches(g, hs, hInfo));
    gd.appendChild(gs);
    gd.dataset.group = g;
    bindGroupDrag(gd, gs, g);
    const gbody = document.createElement('div');
    gbody.className = 'body';

    if (g === 'riff') {
      const controls = () => {
        const out = {};
        if (insts.has('brain')) {
          for (const p of insts.get('brain')) out[p.name] = p.value;
        } else {
          for (const params of insts.values()) for (const p of params) out[p.name] = p.value;
        }
        return out;
      };
      const viz = createRiffViz({
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        getCps: () => mirror?.repl?.scheduler?.cps ?? 1,
        isPlaying: () => playing,
        controls,
      });
      gbody.appendChild(viz.el);
      riffVizInstances.push(viz);
    }

    if (g === 'grids') {
      const controls = () => {
        const out = {};
        for (const params of insts.values()) for (const p of params) out[p.name] = p.value;
        return out;
      };
      const viz = createGridsViz({
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        getCps: () => mirror?.repl?.scheduler?.cps ?? 1,
        isPlaying: () => playing,
        controls,
      });
      gbody.appendChild(viz.el);
      gridsVizInstances.push(viz);
    }

    if (g === 'benjolin') {
      const controls = () => {
        const out = {};
        for (const params of insts.values()) for (const p of params) out[p.name] = p.value;
        return out;
      };
      const viz = createBenjolinViz({
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        getCps: () => mirror?.repl?.scheduler?.cps ?? 1,
        isPlaying: () => playing,
        controls,
      });
      gbody.appendChild(viz.el);
      benjolinVizInstances.push(viz);
    }

    if (g === 'rings') {
      const controls = () => {
        const out = {};
        for (const params of insts.values()) for (const p of params) out[p.name] = p.value;
        return out;
      };
      const viz = createRingsViz({
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        getCps: () => mirror?.repl?.scheduler?.cps ?? 1,
        isPlaying: () => playing,
        controls,
      });
      gbody.appendChild(viz.el);
      ringsVizInstances.push(viz);
    }

    if (g === 'psy') {
      const controls = () => {
        const out = {};
        for (const params of insts.values()) for (const p of params) out[p.name] = p.value;
        return out;
      };
      const viz = createPsyViz({
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        getCps: () => mirror?.repl?.scheduler?.cps ?? 1,
        isPlaying: () => playing,
        controls,
      });
      gbody.appendChild(viz.el);
      psyVizInstances.push(viz);
    }

    if (g === 'insects') {
      const controls = () => {
        const out = {};
        for (const params of insts.values()) for (const p of params) out[p.name] = p.value;
        return out;
      };
      const viz = createInsectsViz({
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        getCps: () => mirror?.repl?.scheduler?.cps ?? 1,
        isPlaying: () => playing,
        controls,
      });
      gbody.appendChild(viz.el);
      insectsVizInstances.push(viz);
    }

    if (g === 'gabm') {
      const controls = () => {
        const out = {};
        for (const params of insts.values()) for (const p of params) out[p.name] = p.value;
        return out;
      };
      const viz = createGabberViz({
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        getCps: () => mirror?.repl?.scheduler?.cps ?? 1,
        isPlaying: () => playing,
        controls,
      });
      gbody.appendChild(viz.el);
      gabberVizInstances.push(viz);
    }

    if (g === 'aether') {
      const controls = () => {
        const out = {};
        for (const params of insts.values()) for (const p of params) out[p.name] = p.value;
        return out;
      };
      const viz = createPadsViz({
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        getCps: () => mirror?.repl?.scheduler?.cps ?? 1,
        isPlaying: () => playing,
        controls,
      });
      gbody.appendChild(viz.el);
      padsVizInstances.push(viz);
    }

    if (g === 'marbles') {
      const controls = () => {
        const out = {};
        for (const params of insts.values()) for (const p of params) out[p.name] = p.value;
        return out;
      };
      const viz = createMarblesViz({
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        getCps: () => mirror?.repl?.scheduler?.cps ?? 1,
        isPlaying: () => playing,
        controls,
      });
      gbody.appendChild(viz.el);
      marblesVizInstances.push(viz);
    }

    if (g === 'idm') {
      const controls = () => {
        const out = {};
        for (const params of insts.values()) for (const p of params) out[p.name] = p.value;
        return out;
      };
      const viz = createIdmDrummerViz({
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        getCps: () => mirror?.repl?.scheduler?.cps ?? 1,
        isPlaying: () => playing,
        controls,
      });
      gbody.appendChild(viz.el);
      idmVizInstances.push(viz);
    }

    if (g === 'bali') {
      const controls = () => {
        const out = {};
        for (const params of insts.values()) for (const p of params) out[p.name] = p.value;
        return out;
      };
      const viz = createBaliDrummerViz({
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        getCps: () => mirror?.repl?.scheduler?.cps ?? 1,
        isPlaying: () => playing,
        controls,
      });
      gbody.appendChild(viz.el);
      baliVizInstances.push(viz);
    }

    if (g === 'pinpeat') {
      const controls = () => {
        const out = {};
        for (const params of insts.values()) for (const p of params) out[p.name] = p.value;
        return out;
      };
      const viz = createKhmerDrummerViz({
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        getCps: () => mirror?.repl?.scheduler?.cps ?? 1,
        isPlaying: () => playing,
        controls,
      });
      gbody.appendChild(viz.el);
      khmerVizInstances.push(viz);
    }

    if (g === 'korean') {
      const controls = () => {
        const out = {};
        for (const params of insts.values()) for (const p of params) out[p.name] = p.value;
        return out;
      };
      const viz = createKoreanDrummerViz({
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        getCps: () => mirror?.repl?.scheduler?.cps ?? 1,
        isPlaying: () => playing,
        controls,
      });
      gbody.appendChild(viz.el);
      koreanVizInstances.push(viz);
    }

    if (g === 'ewe') {
      const controls = () => {
        const out = {};
        for (const params of insts.values()) for (const p of params) out[p.name] = p.value;
        return out;
      };
      const viz = createEweDrummerViz({
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        getCps: () => mirror?.repl?.scheduler?.cps ?? 1,
        isPlaying: () => playing,
        controls,
      });
      gbody.appendChild(viz.el);
      eweVizInstances.push(viz);
    }

    if (g === 'thai') {
      const controls = () => {
        const out = {};
        for (const params of insts.values()) for (const p of params) out[p.name] = p.value;
        return out;
      };
      const viz = createThaiDrummerViz({
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        getCps: () => mirror?.repl?.scheduler?.cps ?? 1,
        isPlaying: () => playing,
        controls,
      });
      gbody.appendChild(viz.el);
      thaiVizInstances.push(viz);
    }

    if (g === 'hkn') {
      const controls = () => {
        const out = {};
        for (const params of insts.values()) for (const p of params) out[p.name] = p.value;
        return out;
      };
      const viz = createHakkenViz({
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        getCps: () => mirror?.repl?.scheduler?.cps ?? 1,
        isPlaying: () => playing,
        controls,
      });
      gbody.appendChild(viz.el);
      hakkenVizInstances.push(viz);
    }

    if (g === 'akkord') {
      const viz = createAkkordViz({
        getCode: () => mirror.editor.state.doc.toString(),
        replaceCode: (from, to, insert) => mirror.editor.dispatch({ changes: { from, to, insert } }),
        controls: () => Object.fromEntries([...insts.values()].flat().map((q) => [q.name, q.value])),
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        isPlaying: () => playing,
      });
      gbody.appendChild(viz.el);
      amonVizInstances.push(viz);
    }

    if (g === 'mini') {
      const controls = () => {
        const out = {};
        for (const params of insts.values()) for (const q of params) out[q.name] = q.value;
        return out;
      };
      const viz = createMinimalistViz({
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        isPlaying: () => playing,
        controls,
      });
      gbody.appendChild(viz.el);
      amonVizInstances.push(viz);
    }

    if (g === 'chopper') {
      const viz = createChopperViz({
        getCode: () => mirror.editor.state.doc.toString(),
        replaceCode: (from, to, insert) => mirror.editor.dispatch({ changes: { from, to, insert } }),
        controls: () => Object.fromEntries([...insts.values()].flat().map((q) => [q.name, q.value])),
      });
      gbody.appendChild(viz.el);
      amonVizInstances.push(viz);
    }

    if (g === 'amon') {
      const controls = () => {
        const out = {};
        for (const params of insts.values()) for (const q of params) out[q.name] = q.value;
        return out;
      };
      const viz = createAmonViz({
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        isPlaying: () => playing,
        controls,
      });
      gbody.appendChild(viz.el);
      amonVizInstances.push(viz);
    }

    if (g === 'dnb') {
      const controls = () => {
        const out = {};
        for (const params of insts.values()) for (const p of params) out[p.name] = p.value;
        return out;
      };
      const viz = createDnbDrummerViz({
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        getCps: () => mirror?.repl?.scheduler?.cps ?? 1,
        isPlaying: () => playing,
        controls,
      });
      gbody.appendChild(viz.el);
      dnbVizInstances.push(viz);
    }

    if (g === 'jungle') {
      const controls = () => {
        const out = {};
        for (const params of insts.values()) for (const p of params) out[p.name] = p.value;
        return out;
      };
      const viz = createJungleDrummerViz({
        getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
        getCps: () => mirror?.repl?.scheduler?.cps ?? 1,
        isPlaying: () => playing,
        controls,
      });
      gbody.appendChild(viz.el);
      jungleVizInstances.push(viz);
    }

    for (const [inst, params] of insts) {
      let own = params.filter((p) => p.path[2] !== 'vol' && !hs?.hidden.has(p));
      if (voiceFilter) own = own.filter((p) => voiceFilter.has(p.name));
      const hasParamGroups = own.some((p) => p.groupMeta?.group);
      if (!hasParamGroups) {
        if (sliderTheme === 'colorful') own = [...own].sort((a, b) => kindIndex(a.kind) - kindIndex(b.kind));
        // selects first in every flat TONE list (stable: keeps the kind order inside each class)
        own = [...own].sort((a, b) => (b.options?.length ? 1 : 0) - (a.options?.length ? 1 : 0));
      }
      const key = `${g}.${inst}`;
      const hybridPartInst = !!rigModelActive?.hybrid
        && Object.values(rigModelActive.parts || {}).some((p) => p.inst === key);
      if (!own.length && !hybridPartInst) continue;
      const pref = getFlyoutPrefs(key);
      const useStyle = pref?.toneStyle ?? (pref?.roundKnobs === undefined ? toneStyle : (pref.roundKnobs ? 'flat' : 'sliders'));
      const useGrain = pref?.grainViz ?? grainVizOn;
      const canGrain = !!grainLane(g, inst, own);
      const id = document.createElement('details');
      id.className = 'inst';
      id.dataset.inst = key;
      id.dataset.label = instLabel(g, inst);
      id.open = openState.get(key) ?? true;
      id.addEventListener('toggle', () => openState.set(key, id.open));
      const label = instLabel(g, inst);
      const is = document.createElement('summary');
      const isLabel = document.createElement('span');
      isLabel.textContent = label;
      is.appendChild(isLabel);
      if (groupSpec) {
        const ms = document.createElement('span');
        ms.className = 'tone-ms';
        const mainId = `${g}.${groupSpec.inst}`;
        let scope = 'main';
        let msId = mainId;
        if (inst !== groupSpec.inst) {
          const hasGain = knobs.some((k) => k.path.length >= 3 && k.path[0] === g && k.path[1] === inst && isGainKnob(k));
          if (hasGain) { scope = 'sub'; msId = key; }
        }
        ms.append(makeMsButton('m', scope, msId), makeMsButton('s', scope, msId));
        is.appendChild(ms);
      }
      id.appendChild(is);
      const lane = useGrain ? grainLane(g, inst, own) : null;
      if (lane) {
        const label = lane.label || null;
        const breakMode = /^breaks\./.test(label || '')
          || /\.slice\s*\(/.test(lane.text || '')
          || ((lane.samples?.length || 0) > 0 && /\.\s*n\s*\(/.test(lane.text || ''));
        const breakSample = /^breaks\.(.+)$/.exec(label || '')?.[1] || null;
        const viz = createGrainViz({
          wa,
          getPattern: () => mirror?.repl?.state?.pattern ?? mirror?.state?.pattern,
          getNow: () => mirror?.repl?.scheduler?.now?.() ?? 0,
          getCps: () => mirror?.repl?.scheduler?.cps ?? 1,
          isPlaying: () => playing,
          mode: breakMode ? 'break' : 'grain',
          label,
          sample: lane.samples?.[0]?.base || breakSample,
          stepHint: lane.samples?.[0]?.steps || null,
          overlays: breakMode ? [] : overlayLanes(lane),
          // striate()/slice() overwrite begin/end; chop() preserves the window.
          windowMode: /\.chop\s*\(/.test(lane.text || '') ? 'authored' : 'sample',
          controls: () => Object.fromEntries(own.map((p) => [p.name, p.value])),
        });
        id.appendChild(viz.el);
        grainVizInstances.push(viz);
      }
      const body = document.createElement('div');
      body.className = 'rows' + (useStyle !== 'sliders' ? ' knobs' : '') + (useStyle === '3d' ? ' knobs3d' : '');
      const skin = useStyle === '3d' ? resolveSkin(key, { rigModel: rigModelActive, uiSkins, labels }) : null;
      if (skin) {
        if (skin.panel) body.classList.add('skin-' + skin.panel);
        body.dataset.skin = skin.id;
        if (skin.panelColor) body.style.setProperty('--skin-panel', skin.panelColor);
        if (skin.accentColor) body.style.setProperty('--skin-accent', skin.accentColor);
        if (skin.labelColor) body.style.setProperty('--skin-label', skin.labelColor);
        if (skin.logo && useStyle === '3d') {
          const logo = document.createElement('div');
          logo.className = 'skin-logo';
          logo.textContent = skin.logo;
          body.appendChild(logo);
        }
      }
      if (hInfo && hInfo.inst === key && !hs?.harmony) {
        const line = document.createElement('div');
        line.className = 'harmony-line';
        line.dataset.harmonyGroup = g;
        body.appendChild(line);
      }
      const helperSpec = Object.values(HELPER_INSTRUMENTS).find((spec) => spec.group === g);
      const presets = inst === helperSpec?.presetInst ? helperSpec?.presets?.() || {} : {};
      const presetNames = Object.keys(presets);
      let presetSel = null;
      if (presetNames.length) {
        const sel = presetSel = document.createElement('select');
        sel.className = 'preset-select';
        sel.title = 'load a preset into the sliders';
        const pkey = `${g}.${inst}`;
        sel.dataset.presetKey = pkey;
        const ph = document.createElement('option');
        ph.value = '';
        ph.textContent = 'preset…';
        sel.appendChild(ph);
        for (const name of presetNames) {
          const op = document.createElement('option');
          op.value = name;
          op.textContent = name;
          sel.appendChild(op);
        }
        const chosen = presetSelection.get(pkey);
        if (chosen && presetNames.includes(chosen)) sel.value = chosen;
        sel.addEventListener('change', () => {
          const name = sel.value;
          if (!name) return;
          presetSelection.set(pkey, name);
          const values = {};
          for (const [k, val] of Object.entries(presets[name] || {})) {
            const target = helperSpec.instFor?.(k) || helperSpec.inst;
            values[`${g}.${target}.${k}`] = val;
          }
          const n = applyValues(values, `preset ${name}`);
          setStatus(n ? `preset ${name}: ${n} values` : `preset ${name}: no matching knobs`, !n);
        });
        body.appendChild(sel);
      }
      if (g === 'fm6' && inst === 'main') {
        body.appendChild(fm6PresetCard(g, inst, presetSel));
      }
      const kSelects = useStyle === '3d' ? own.filter(isTextSelect) : [];
      const renderOwn = kSelects.length ? own.filter((p) => !kSelects.includes(p)) : own;
      if (kSelects.length) body.appendChild(makeSelectZone(kSelects));
      const secDefs = (Array.isArray(sections) ? sections : sections?.[key]) || null;
      const inner = internalSwitches.get(key) || [];
      const byName = new Map([...renderOwn, ...params.filter((p) => p.path[2] === 'vol')].map((p) => [p.name, p]));
      const swByName = new Map(inner.map((k) => [k.name, k]));
      const usedSw = new Set();
      const usedParams = new Set();
      if (secDefs?.length) {
        const ctx = { byName, swByName, useStyle, skin };
        const noteNames = (items) => {
          for (const n of items || []) {
            if (swByName.has(n)) usedSw.add(n);
            else if (byName.has(n)) usedParams.add(n);
          }
        };
        for (const sec of secDefs) {
          noteNames(sec.items);
          for (const col of sec.columns || []) noteNames(col.items);
        }
        for (const sec of secDefs) {
          const head = document.createElement('div');
          head.className = 'tone-sec';
          head.textContent = sec.title || '';
          body.appendChild(head);
          if (sec.columns?.length) {
            const cols = document.createElement('div');
            cols.className = 'tone-sec-cols';
            for (const col of sec.columns) {
              const c = document.createElement('div');
              c.className = 'tone-sec-col';
              if (col.title) {
                const ch = document.createElement('div');
                ch.className = 'tone-colhead';
                ch.textContent = col.title;
                c.appendChild(ch);
              }
              for (const n of col.items || []) {
                const el = makeSectionItem(n, ctx);
                if (el) c.appendChild(el);
              }
              cols.appendChild(c);
            }
            body.appendChild(cols);
          } else {
            for (const n of sec.items || []) {
              const el = makeSectionItem(n, ctx);
              if (el) body.appendChild(el);
            }
          }
        }
        // Additive: any knob not listed in sections still renders.
        const rest = renderOwn.filter((p) => !usedParams.has(p.name));
        appendParamRows(body, rest, (p) => makeRow(p, p.label || paramLabel(p.name), { style: useStyle, skin }), key, useStyle, skin);
      } else {
        appendParamRows(body, renderOwn, (p) => makeRow(p, p.label || paramLabel(p.name), { style: useStyle, skin }), key, useStyle, skin);
      }
      const activeBrain = activeBrainIdForGroup(g);
      if (activeBrain) applyBrainVisibility(body, activeBrain);
      const fx = fxBlock(g, inst);
      if (fx) body.appendChild(fx);
      // Instrument-owned switches left over sit at the bottom of the card, so
      // collapsing the card (or moving it between stacks / into a flyout) carries them.
      const leftover = inner.filter((k) => !usedSw.has(k.name));
      if (leftover.length) {
        const box = document.createElement('div');
        box.className = 'inst-switches';
        for (const k of leftover) box.appendChild(buildSwitchBox(k));
        body.appendChild(box);
      }
      id.appendChild(body);
      gbody.appendChild(id);
      attachFlyoutControl(is, {
        key,
        label,
        node: id,
        hasGrain: canGrain,
        effectiveKnobs: useStyle !== 'sliders',
        effectiveStyle: useStyle,
        effectiveGrain: useGrain,
        requestRender: render,
      });
    }

    gd.appendChild(gbody);
    const stack = clamp(stackOfGroup.get(g) ?? 0, 0, roots.length - 1);
    roots[stack].appendChild(gd);
  }
}

// ── MOD: an LFO on one TONE parameter ─────────────────────────────
// Live preview drives `values[slider_…]` from an rAF loop and never edits the
// document. "Bake in" writes a tagged, idempotent block of native Strudel
// signals so the same file modulates in stock strudel.cc. For a baked path the
// code owns the modulation; the live loop stays away from it.
function modUnit(shape, phase) {
  const p = phase - Math.floor(phase);
  if (shape === 'tri') return 1 - Math.abs(2 * p - 1);
  return 0.5 - 0.5 * Math.cos(2 * Math.PI * p);
}

// Musical length of one step in cycles. rate = steps per cycle, mult = slower
// factor, triplet = 3 steps over 2 straight ones (2/3 of the length).
function modStepCycles(m) {
  const rate = Number(m.rate) > 0 ? Number(m.rate) : 16;
  const mult = Number(m.mult) > 0 ? Number(m.mult) : 1;
  return (mult / rate) * (m.triplet ? 2 / 3 : 1);
}

function modValue(k, m, nowMs) {
  if (m.kind === 'bus') {
    const now = Number(mirror?.repl?.scheduler?.now?.() ?? 0);
    const v = readBus(m.bus, now);
    if (v == null) return k?.value ?? 0;
    let n = Number(v);
    if (m.map === 'uni') n = (n + 1) * 0.5; // bipolar CV -> 0..1 knob range
    return clamp(n, k.min, k.max);
  }
  if (Array.isArray(m.steps) && m.steps.length) {
    const stepSec = Math.max(0.02, modStepCycles(m) / modCps());
    const n = m.steps.length;
    const t = nowMs / 1000 - (m.phase0 || 0);
    const idx = ((Math.floor(t / stepSec) % n) + n) % n;
    return clamp(Number(m.steps[idx]), k.min, k.max);
  }
  const t = nowMs / 1000;
  const u = modUnit(m.shape, (t - (m.phase0 || 0)) / Math.max(0.1, m.seconds));
  return clamp(m.from + (m.to - m.from) * u, k.min, k.max);
}

function syncRangeFill(input) {
  if (!input || input.type !== 'range') return;
  const min = Number(input.min) || 0;
  const max = Number(input.max);
  const v = Number(input.value);
  const f = Number.isFinite(max) && max !== min && Number.isFinite(v)
    ? Math.min(1, Math.max(0, (v - min) / (max - min)))
    : 0;
  input.style.setProperty('--fill', `${(f * 100).toFixed(2)}%`);
}

function setKnobUIValue(k, v) {
  const ui = k.virtual ? virtualKnobUI.get(k.path.join('.')) : knobByAnchor.get('slider_' + k.anchor);
  if (!ui) return;
  if (ui.input) ui.input.value = v;
  syncRangeFill(ui.input);
  if (ui.out) ui.out.textContent = rigKnobText(k, v);
  ui.rk?.sync();
}

function modTick(ts) {
  modRaf = 0;
  if (!modLive.size) return;
  if (ts - modLastPaint < 33) {
    modRaf = requestAnimationFrame(modTick);
    return;
  }
  modLastPaint = ts;
  for (const [path, m] of modLive) {
    if (modBaked.has(path)) continue; // code owns this path
    const k = knobByPath(path);
    if (m.bypass) {
      // kept in the list, but the knob returns to its own value
      if (k) {
        if (!k.virtual) values['slider_' + k.anchor] = k.value;
        setKnobUIValue(k, k.value);
      }
      continue;
    }
    if (!k) continue;
    const v = modValue(k, m, ts);
    if (k.virtual) {
      if (k.voiceParam) {
        const vals = riffVoiceState.paramsByVoice[k.voiceId] || (riffVoiceState.paramsByVoice[k.voiceId] = {});
        vals[k.name] = Number(v);
      }
      setKnobUIValue(k, v);
      continue;
    }
    values['slider_' + k.anchor] = v;
    setKnobUIValue(k, v);
  }
  modRaf = requestAnimationFrame(modTick);
}

function startModLoop() {
  if (!modRaf) modRaf = requestAnimationFrame(modTick);
}

function stopLiveMod(path, k) {
  if (!modLive.has(path)) return;
  modLive.delete(path);
  const knob = k || knobByPath(path);
  if (knob) {
    if (knob.virtual) {
      if (knob.voiceParam) {
        const vals = riffVoiceState.paramsByVoice[knob.voiceId] || (riffVoiceState.paramsByVoice[knob.voiceId] = {});
        vals[knob.name] = Number(knob.value);
      }
    } else {
      values['slider_' + knob.anchor] = knob.value;
    }
    setKnobUIValue(knob, knob.value);
  }
  if (!modLive.size && modRaf) {
    cancelAnimationFrame(modRaf);
    modRaf = 0;
  }
}

function paintModButtons() {
  document.querySelectorAll('.mod-btn').forEach((b) => {
    const p = b.dataset.path;
    const state = modBaked.get(p) || modLive.get(p) || modVisual.get(p);
    const bypass = !!state?.bypass;
    b.classList.toggle('on', !!state && !bypass);
    b.classList.toggle('bypass', bypass);
  });
}

function paintModPop() {
  if (!modPopPath) return;
  const baked = modBaked.has(modPopPath);
  const live = modLive.has(modPopPath);
  const visual = modVisual.has(modPopPath);
  const state = modBaked.get(modPopPath) || modLive.get(modPopPath) || modVisual.get(modPopPath);
  $('modBake').hidden = state?.kind === 'bus' || !!knobByPath(modPopPath)?.virtual;
  $('modBakeOut').hidden = !baked;
  $('modOff').hidden = !(baked || live || visual);
}

function modCps() {
  const cps = Number(mirror?.repl?.scheduler?.cps);
  return Number.isFinite(cps) && cps > 0 ? cps : 0.5;
}

// Find `const <name> = { ... }` (or `globalThis.<name> = { ... }`) and return
// the span of the literal (start at the declaration, end after the closing
// brace), quote/comment aware.
function findObjectLiteral(src, name) {
  const re = new RegExp(`(?:(?:const|let|var)\\s+${name}|(?:globalThis|window)\\.${name})\\s*=`);
  const m = re.exec(src);
  if (!m) return null;
  let i = src.indexOf('{', m.index + m[0].length);
  if (i < 0) return null;
  const start = m.index;
  const open = i;
  let depth = 0;
  let quote = null;
  for (; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === '\\') { i++; continue; }
      if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '/' && src[i + 1] === '/') {
      const e = src.indexOf('\n', i);
      i = e < 0 ? src.length : e;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      const e = src.indexOf('*/', i + 2);
      i = e < 0 ? src.length : e + 1;
      continue;
    }
    if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) return { start, open, end: i + 1 };
    }
  }
  return null;
}

// Read the panel object literal back into UI state (seconds, not cycles).
function parsePanelObject(src, name) {
  const found = findObjectLiteral(src, name);
  const map = new Map();
  if (!found) return map;
  const body = src.slice(found.open + 1, found.end - 1);
  const cps = modCps();
  const entryRe = /(['"])([^'"]+)\1\s*:\s*\{([^}]*)\}/g;
  let m;
  while ((m = entryRe.exec(body))) {
    const path = m[2];
    const inner = m[3];
    if (/\bsteps\s*:/.test(inner)) {
      const arr = /steps\s*:\s*\[([^\]]*)\]/.exec(inner);
      const steps = arr
        ? arr[1].split(',').map((s) => Number(s.trim())).filter((v) => Number.isFinite(v))
        : [];
      if (!steps.length) continue;
      const rateM = /rate\s*:\s*(-?[\d.]+)/.exec(inner);
      const multM = /mult\s*:\s*(-?[\d.]+)/.exec(inner);
      const rate = rateM && Number(rateM[1]) > 0 ? Number(rateM[1]) : 16;
      const mult = multM && Number(multM[1]) > 0 ? Number(multM[1]) : 1;
      map.set(path, {
        kind: 'steps',
        steps: steps.slice(0, MOD_STEP_MAX),
        rate,
        mult,
        triplet: /\btriplet\s*:\s*true/.test(inner),
      });
      continue;
    }
    const fm = /from:\s*(-?[\d.]+)/.exec(inner);
    const tm = /to:\s*(-?[\d.]+)/.exec(inner);
    const cm = /cycles:\s*(-?[\d.]+)/.exec(inner);
    const sm = /shape:\s*(['"])(\w+)\1/.exec(inner);
    if (!fm || !tm || !cm) continue;
    map.set(path, {
      kind: 'lfo',
      from: Number(fm[1]),
      to: Number(tm[1]),
      seconds: Math.max(0.01, Number(cm[1]) / cps),
      shape: sm && MOD_SHAPES[sm[2]] ? sm[2] : 'sine',
    });
  }
  return map;
}

function panelObjectLiteral(name, map, asGlobal = false) {
  const cps = modCps();
  const lines = [`${asGlobal ? `globalThis.${name}` : `const ${name}`} = {`];
  for (const [path, m] of map) {
    if (Array.isArray(m.steps) && m.steps.length) {
      const steps = m.steps.map((v) => fmtCode(v)).join(', ');
      const rate = Number(m.rate) > 0 ? Number(m.rate) : 16;
      const mult = Number(m.mult) > 0 ? Number(m.mult) : 1;
      lines.push(`  '${path}': { steps: [${steps}], rate: ${rate}, mult: ${mult}, triplet: ${m.triplet ? 'true' : 'false'}${m.bypass ? ', bypass: true' : ''} },`);
    } else {
      const cycles = Math.max(0.01, Number(m.seconds) * cps);
      lines.push(`  '${path}': { from: ${fmtCode(m.from)}, to: ${fmtCode(m.to)}, cycles: ${fmtCode(cycles)}, shape: '${m.shape}'${m.bypass ? ', bypass: true' : ''} },`);
    }
  }
  lines.push('};');
  return lines.join('\n');
}

const PANEL_MOD_START = '// panel:mod:start — generated, edit in the A popover';
const PANEL_MOD_END = '// panel:mod:end';
const PANEL_ANIM_START = '// panel:anim:start — generated, edit in the A popover; delete to stop';
const PANEL_ANIM_END = '// panel:anim:end';
const PANEL_MOD_RE = /\/\/\s*panel:mod:start[^\n]*\n[\s\S]*?\/\/\s*panel:mod:end/;
const PANEL_ANIM_RE = /\/\/\s*panel:anim:start[^\n]*\n[\s\S]*?\/\/\s*panel:anim:end/;

// ── NATIVE FX RACK: the `panel:fx` region ─────────────────────────────
// The UI owns an ordered list of native Strudel effects per instrument and
// writes it into a generated region. A lane opts in once with
//   .apply(panelFxApply('group.inst'))
// so adding / removing / reordering effects never touches the lane again.
const PANEL_FX_START = '// panel:fx:start — generated, edit with the +FX buttons';
const PANEL_FX_END = '// panel:fx:end';
const PANEL_FX_RE = /\/\/\s*panel:fx:start[^\n]*\n[\s\S]*?\/\/\s*panel:fx:end/;

// One entry per native effect: the knobs the panel shows and the Strudel chain
// it writes. Adding an effect here is enough for the UI and the region.
const NATIVE_FX = {
  // Units come from superdough's Hse() in vendor/strudel.js:
  //   phaserrate   = LFO frequency in Hz (worklet phase += freq / sampleRate)
  //   phasersweep  = LFO depth in CENTS feeding the notch detune (0..4000, default 2000)
  //   phasercenter = notch base frequency in Hz (default 1000)
  //   phaserdepth  = notch Q (2 - 2*depth) AND the gate (phaserdepth === 0 disables phaser)
  // A sweep of 0..1 gives ~1 cent of detune -> effectively a static notch.
  phaser: {
    title: 'Phaser',
    params: [
      { key: 'rate', label: 'rate', def: 2, min: 0.05, max: 12, step: 0.05 },
      { key: 'depth', label: 'depth', def: 0.75, min: 0, max: 1, step: 0.01 },
      { key: 'center', label: 'center', def: 1000, min: 100, max: 8000, step: 10 },
      { key: 'sweep', label: 'sweep', def: 2000, min: 0, max: 4000, step: 10 },
    ],
    line: (v) => `.phaser(${v}.rate).phaserdepth(${v}.depth).phasercenter(${v}.center).phasersweep(${v}.sweep)`,
  },
  // superdough's delay branch (superdough.mjs):
  //   if (key !== 'main' && delay > 0 && delaytime > 0 && delayfeedback > 0)
  //     delayfeedback = clamp(delayfeedback, 0, 0.98)
  //     createFeedbackDelay(1, delaytime, delayfeedback)
  //   delaytime is in SECONDS (an explicit value overrides delaysync, default 3/16
  //   cycle); delay is the linear wet mix gain (dry stays at dry ?? 1).
  // So all three must be > 0 or the whole delay is skipped.
  delay: {
    title: 'Delay',
    params: [
      { key: 'mix', label: 'mix', def: 0.35, min: 0, max: 1, step: 0.01 },
      { key: 'time', label: 'time', def: 0.375, min: 0.02, max: 1.5, step: 0.005 },
      { key: 'fb', label: 'feedback', def: 0.4, min: 0, max: 0.95, step: 0.01 },
    ],
    line: (v) => `.delay(${v}.mix).delaytime(${v}.time).delayfeedback(${v}.fb)`,
  },
  // superdough's reverb branch (superdough.mjs + reverb.mjs):
  //   if (key !== 'main' && room > 0)
  //     createReverb(roomsize, roomfade, roomlp, roomdim, ir, irspeed, irbegin)
  //   room = linear wet mix (dry stays at dry ?? 1); roomsize = IR decay time
  //   in SECONDS (default 2); roomfade = fade-in seconds (default 0.1);
  //   roomlp = lowpass start Hz (default 15000); roomdim = lowpass end Hz (default 1000).
  // Each param change regenerates the IR, so expose only mix + the two useful
  // tone knobs (size, lp) and leave roomfade / roomdim at their defaults.
  reverb: {
    title: 'Reverb',
    params: [
      { key: 'mix', label: 'mix', def: 0.35, min: 0, max: 1, step: 0.01 },
      { key: 'size', label: 'size', def: 2, min: 0.2, max: 8, step: 0.1 },
      { key: 'lp', label: 'lp', def: 12000, min: 1000, max: 20000, step: 500 },
    ],
    line: (v) => `.room(${v}.mix).roomsize(${v}.size).roomlp(${v}.lp)`,
  },
  // superdough's tremolo branch (superdough.mjs):
  //   let tremolo = fx.tremolo; if (fx.tremolosync != null) tremolo = cps * fx.tremolosync;
  //   if (tremolo !== undefined) getLfo({ frequency: tremolo, depth: tremolodepth, ... })
  // tremolo = LFO rate in Hz (explicit value overrides tremolosync); tremolodepth
  // 0..1 (default 1) is AM depth — amGain = max(1 - depth, 0), LFO swings 0..1.
  // Unlike phaser/delay/reverb there is no zero-gate: presence of `tremolo`
  // enables it, so × delete is the off switch.
  tremolo: {
    title: 'Tremolo',
    params: [
      { key: 'rate', label: 'rate', def: 4, min: 0.1, max: 20, step: 0.1 },
      { key: 'depth', label: 'depth', def: 0.5, min: 0, max: 1, step: 0.01 },
    ],
    line: (v) => `.tremolo(${v}.rate).tremolodepth(${v}.depth)`,
  },
  // superdough's pan branch (superdough.mjs):
  //   if (fx.pan !== undefined) { panner.pan.value = 2 * fx.pan - 1; }
  // pan is 0..1 (0 = left, 0.5 = center, 1 = right), mapped to -1..1.
  pan: {
    title: 'Pan',
    params: [
      { key: 'pos', label: 'pos', def: 0.5, min: 0, max: 1, step: 0.01 },
    ],
    line: (v) => `.pan(${v}.pos)`,
  },
};

const fxEscapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function panelFxLiteral(src) {
  const found = findObjectLiteral(src, 'panelFx');
  return found ? src.slice(found.open, found.end) : null;
}

function parsePanelFx(src) {
  const map = new Map();
  const lit = panelFxLiteral(src);
  if (!lit) return map;
  let obj = null;
  try { obj = Function('"use strict"; return (' + lit + ')')(); } catch { obj = null; }
  if (!obj || typeof obj !== 'object') return map;
  for (const [id, list] of Object.entries(obj)) {
    const arr = (Array.isArray(list) ? list : [list])
      .filter((e) => e && NATIVE_FX[e.effect])
      .map((e) => {
        const out = { effect: e.effect };
        for (const p of NATIVE_FX[e.effect].params) {
          const v = Number(e[p.key]);
          out[p.key] = Number.isFinite(v) ? clamp(v, p.min, p.max) : p.def;
        }
        return out;
      });
    if (arr.length) map.set(id, arr);
  }
  return map;
}

function panelFxRegion(map) {
  if (!map.size) return '';
  const usesVowel = [...map.values()].some((list) => list.some((e) => e.effect === 'formant'));
  const lines = [PANEL_FX_START, 'const panelFx = {'];
  for (const [id, list] of map) {
    // Single quotes: the Strudel transpiler rewrites double-quoted literals
    // into m('...'), which is invalid as an object property key.
    lines.push(`  '${String(id).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}': [`);
    for (const e of list) {
      const def = NATIVE_FX[e.effect];
      const vals = def.params.map((p) => `${p.key}: ${fmtCode(e[p.key])}`).join(', ');
      lines.push(`    { effect: '${e.effect}', ${vals} },`);
    }
    lines.push('  ],');
  }
  lines.push('};');
  if (usesVowel) {
    lines.push(`const PANEL_FX_VOWELS = [${FX_VOWELS.map((v) => `'${v}'`).join(', ')}];`);
    lines.push('const panelFxVowel = (i) => PANEL_FX_VOWELS[Math.max(0, Math.min(PANEL_FX_VOWELS.length - 1, Math.round(Number(i) || 0)))];');
  }
  lines.push('const panelFxApply = (id) => (pat) => {');
  lines.push('  let out = pat;');
  lines.push('  for (const fx of panelFx[id] || []) {');
  for (const [name, def] of Object.entries(NATIVE_FX)) {
    lines.push(`    if (fx.effect === '${name}') out = out${def.line('fx')};`);
  }
  lines.push('  }');
  lines.push('  return out;');
  lines.push('};', PANEL_FX_END);
  return lines.join('\n');
}

function writePanelFx(map) {
  if (!mirror?.editor) return false;
  const src = mirror.editor.state.doc.toString();
  const region = panelFxRegion(map);
  const found = PANEL_FX_RE.exec(src);
  if (found) {
    if (!region) {
      let to = found.index + found[0].length;
      if (src[to] === '\n') to += 1;
      mirror.editor.dispatch({ changes: { from: found.index, to, insert: '' } });
    } else {
      mirror.editor.dispatch({ changes: { from: found.index, to: found.index + found[0].length, insert: region } });
    }
    return true;
  }
  if (!region) return false;
  const at = modInsertPos(src);
  const base = src.slice(0, at).replace(/\s+$/, '');
  const ins = (base ? '\n\n' : '') + region + '\n\n';
  mirror.editor.dispatch({ changes: { from: at, to: at, insert: ins } });
  return true;
}

// Add / remove the one-line `.apply(panelFxApply('id'))` opt-in on the lane.
function ensureFxApply(id, on) {
  if (!mirror?.editor) return;
  const src = mirror.editor.state.doc.toString();
  const call = `panelFxApply('${id}')`;
  const re = new RegExp(`\\s*\\.apply\\(\\s*${fxEscapeRe(call)}\\s*\\)`, 'g');
  if (!on) {
    const edits = [];
    let hit;
    while ((hit = re.exec(src))) edits.push({ from: hit.index, to: hit.index + hit[0].length, insert: '' });
    for (const ch of edits.reverse()) mirror.editor.dispatch({ changes: ch });
    return;
  }
  if (new RegExp(`\\.apply\\(\\s*${fxEscapeRe(call)}\\s*\\)`).test(src)) return;
  // writePanelFx() just inserted/removed the region above, shifting every
  // offset in activityLanes. Rescan the current document so lane.from/to are
  // valid; otherwise .apply(...) lands inside the freshly written region.
  const { sites } = scanSliders(src);
  const lanes = scanLanes(src, sites);
  const lane = lanes.find((l) => l.insts?.has(id) || l.label === id);
  if (!lane || lane.from < 0) { setStatus(`no lane for ${id}`, true); return; }
  const text = src.slice(lane.from, lane.to);
  const lines = text.split('\n');
  let last = lines.length - 1;
  while (last >= 0 && !lines[last].trim()) last--;
  const viz = /^\s*\._[A-Za-z0-9_]+\([^)]*\)\s*$/.test(lines[last] || '');
  const at = lane.from + lines.slice(0, viz ? last : last + 1).join('\n').length;
  mirror.editor.dispatch({ changes: { from: at, to: at, insert: `\n  .apply(${call})` } });
}

function commitPanelFx(map, { ensureId = '', on = false, delay = 350 } = {}) {
  panelFx = map;
  if (!writePanelFx(map)) return;
  if (ensureId) ensureFxApply(ensureId, on);
  clearTimeout(panelFxTimer);
  panelFxTimer = setTimeout(() => {
    const ev = mirror?.evaluate?.();
    ev?.catch?.((err) => setStatus(err.message, true));
  }, delay);
}


// Older builds dropped the newline after a regenerated panel:mod / panel:anim
// region, gluing the next line (often `$: ...`) onto the `// panel:...:end`
// comment and breaking the transpiler. Repair that on load.
function repairGeneratedRegions(src) {
  let out = String(src || '');
  for (const end of [PANEL_MOD_END, PANEL_ANIM_END]) {
    const esc = end.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(esc + '(?!\n)', 'g'), end + '\n');
  }
  return out;
}

function panelModApplyText(hasInstruments, map) {
  if (hasInstruments) {
    return [
      'for (const [path, m] of Object.entries(panelMod)) {',
      '  if (m.bypass) continue;',
      "  const keys = path.split('.');",
      '  let node = instruments;',
      '  for (const key of keys.slice(0, -1)) node = node[key];',
      '  if (m.steps) {',
      '    // stepped: cat() is one value per cycle; slow() sets the step length.',
      '    const sc = (m.mult || 1) / (m.rate || 16) * (m.triplet ? 2 / 3 : 1);',
      '    node[keys[keys.length - 1]] = cat(...m.steps).slow(sc);',
      '  } else {',
      "    const wave = m.shape === 'tri' ? tri : sine;",
      '    // .segment(32): a plain signal collapses under `pure(1).mul(sig)`; keep',
      '    // 32 steps/cycle so the movement survives that construction.',
      '    node[keys[keys.length - 1]] = wave.slow(m.cycles).range(m.from, m.to).segment(32);',
      '  }',
      '}',
    ].join('\n');
  }
  const cps = modCps();
  const out = [];
  for (const [path, m] of map) {
    if (m.bypass) continue;
    if (Array.isArray(m.steps) && m.steps.length) {
      const args = m.steps.map((v) => fmtCode(v)).join(', ');
      out.push(`${path} = cat(${args}).slow(${fmtCode(modStepCycles(m))})`);
      continue;
    }
    const cycles = Math.max(0.01, Number(m.seconds) * cps);
    const wave = m.shape === 'tri' ? 'tri' : 'sine';
    out.push(`${path} = ${wave}.slow(${fmtCode(cycles)}).range(${fmtCode(m.from)}, ${fmtCode(m.to)}).segment(32)`);
  }
  return out.join('\n');
}

function panelModRegion(map, hasInstruments) {
  if (!map.size) return '';
  return [
    PANEL_MOD_START,
    panelObjectLiteral('panelMod', map),
    panelModApplyText(hasInstruments, map),
    PANEL_MOD_END,
  ].join('\n');
}

function panelAnimRegion(map) {
  if (!map.size) return '';
  // An assignment expression is valid after `$:` lanes; a trailing `const`
  // makes the panel transpiler fail with “ast format without body expression”.
  return [PANEL_ANIM_START, panelObjectLiteral('panelAnim', map, true), PANEL_ANIM_END].join('\n');
}

// First `$:` line: panelMod must land after the instruments/destructure and
// before the patterns that read them.
function modInsertPos(src) {
  let off = 0;
  for (const line of src.split('\n')) {
    if (/^\s*\$\s*:/.test(line)) return off;
    off += line.length + 1;
  }
  return src.length;
}

function removeRegion(src, re) {
  const m = re.exec(src);
  if (!m) return null;
  let to = m.index + m[0].length;
  if (src[to] === '\n') to += 1;
  return { from: m.index, to };
}

function writePanelMod(map) {
  if (!mirror?.editor) return false;
  const src = mirror.editor.state.doc.toString();
  const hasInstruments = /(?:const|let|var)\s+instruments\s*=/.test(src);
  const region = panelModRegion(map, hasInstruments);
  const at = removeRegion(src, PANEL_MOD_RE);
  if (at) {
    mirror.editor.dispatch({ changes: { ...at, insert: region ? region + '\n' : '' } });
    return true;
  }
  if (!region) return false;
  const pos = modInsertPos(src);
  let ins = region + '\n';
  if (pos > 0 && src[pos - 1] !== '\n') ins = '\n' + ins;
  mirror.editor.dispatch({ changes: { from: pos, to: pos, insert: ins } });
  return true;
}

function writePanelAnim(map) {
  if (!mirror?.editor) return false;
  const src = mirror.editor.state.doc.toString();
  const region = panelAnimRegion(map);
  const at = removeRegion(src, PANEL_ANIM_RE);
  if (at) {
    mirror.editor.dispatch({ changes: { ...at, insert: region ? region + '\n' : '' } });
    return true;
  }
  if (!region) return false;
  const base = src.replace(/\s+$/, '');
  const ins = (base ? '\n\n' : '') + region + '\n';
  mirror.editor.dispatch({ changes: { from: base.length, to: base.length, insert: ins } });
  return true;
}

async function evalMod() {
  if (!mirror?.editor) return false;
  setStatus('applying modulation…');
  try {
    await mirror.evaluate();
    if (mirror.repl?.state?.evalError) throw mirror.repl.state.evalError;
    buildKnobs();
    setStatus('modulation applied');
    return true;
  } catch (e) {
    setStatus(e.message, true);
    return false;
  }
}

function modReadFields(k) {
  const bypass = !!$('modBypass')?.checked;
  if (modMode === 'bus') {
    return { kind: 'bus', bus: $('modBusSelect')?.value || '', bypass };
  }
  if (modMode === 'steps') {
    const fallback = k ? k.value : 0;
    let steps = modSteps.filter((v) => Number.isFinite(v));
    if (!steps.length) steps = [fallback];
    if (k) steps = steps.map((v) => clamp(v, k.min, k.max));
    return {
      kind: 'steps',
      steps: steps.slice(0, MOD_STEP_MAX),
      rate: Number(modRateVal) > 0 ? Number(modRateVal) : 16,
      mult: Number(modMultVal) > 0 ? Number(modMultVal) : 1,
      triplet: $('modTriplet').checked,
      bypass,
    };
  }
  const num = (id, fallback) => {
    const v = Number($(id).value);
    return Number.isFinite(v) ? v : fallback;
  };
  const f = {
    kind: 'lfo',
    from: num('modFrom', 0),
    to: num('modTo', 1),
    seconds: Math.max(0.1, num('modCycle', 8)),
    shape: MOD_SHAPES[$('modShape').value] ? $('modShape').value : 'sine',
    bypass,
  };
  if (k) {
    f.from = clamp(f.from, k.min, k.max);
    f.to = clamp(f.to, k.min, k.max);
  }
  return f;
}

// Seed a 4-step ramp. If an LFO already exists, keep its from/to as the ends.
function defaultSteps(k, cur) {
  const lo = Number.isFinite(cur?.from) ? cur.from : (k ? k.min : 0);
  const hi = Number.isFinite(cur?.to) ? cur.to : (k ? k.max : 1);
  return [0, 1, 2, 3].map((i) => {
    const v = lo + (hi - lo) * (i / 3);
    return k ? clamp(v, k.min, k.max) : v;
  });
}

function renderModSteps() {
  const box = $('modSteps');
  if (!box) return;
  box.innerHTML = '';
  modSteps.forEach((v, i) => {
    const cell = document.createElement('div');
    cell.className = 'step-cell';
    const inp = document.createElement('input');
    inp.type = 'number';
    inp.step = 'any';
    inp.className = 'step-input';
    inp.value = fmt(v);
    inp.title = `step ${i + 1}`;
    inp.addEventListener('input', () => {
      if (inp.value === '') return;
      const nv = Number(inp.value);
      if (!Number.isFinite(nv)) return;
      modSteps[i] = nv;
      previewStepsLive();
    });
    inp.addEventListener('blur', () => {
      if (inp.value === '') inp.value = fmt(modSteps[i]);
    });
    const tools = document.createElement('div');
    tools.className = 'step-tools';
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'step-del';
    del.textContent = '×';
    del.title = 'remove step';
    del.disabled = modSteps.length <= MOD_STEP_MIN;
    del.addEventListener('click', (e) => {
      e.preventDefault();
      removeStep(i);
    });
    const ins = document.createElement('button');
    ins.type = 'button';
    ins.className = 'step-ins';
    ins.textContent = '+';
    ins.title = 'insert step after';
    ins.disabled = modSteps.length >= MOD_STEP_MAX;
    ins.addEventListener('click', (e) => {
      e.preventDefault();
      insertStep(i);
    });
    tools.append(del, ins);
    cell.append(inp, tools);
    box.appendChild(cell);
  });
  const add = $('modStepAdd');
  if (add) add.disabled = modSteps.length >= MOD_STEP_MAX;
}

function appendStep() {
  if (modSteps.length >= MOD_STEP_MAX) return;
  const k = knobByPath(modPopPath);
  const last = modSteps[modSteps.length - 1];
  modSteps.push(Number.isFinite(last) ? last : (k ? k.value : 0));
  renderModSteps();
  previewStepsLive();
}

function insertStep(after) {
  if (modSteps.length >= MOD_STEP_MAX) return;
  const a = modSteps[after];
  const b = modSteps[after + 1];
  const k = knobByPath(modPopPath);
  let v;
  if (Number.isFinite(a) && Number.isFinite(b)) v = (a + b) / 2;
  else if (Number.isFinite(a)) v = a;
  else v = k ? k.value : 0;
  modSteps.splice(after + 1, 0, v);
  renderModSteps();
  previewStepsLive();
}

function removeStep(i) {
  if (modSteps.length <= MOD_STEP_MIN) return;
  modSteps.splice(i, 1);
  renderModSteps();
  previewStepsLive();
}

// While previewing, edits are heard immediately. A baked path is code-owned,
// so its edits wait for OK / Bake in.
function previewStepsLive() {
  const path = modPopPath;
  if (!path || modBaked.has(path)) return;
  const k = knobByPath(path);
  if (!k || !modLive.has(path)) return;
  const prev = modLive.get(path);
  modLive.set(path, { ...modReadFields(k), phase0: prev?.phase0 ?? performance.now() / 1000 });
  startModLoop();
}

function paintTempo() {
  $('modRate').querySelectorAll('button').forEach((b) => {
    b.classList.toggle('on', Number(b.dataset.rate) === modRateVal);
  });
  $('modMult').querySelectorAll('button').forEach((b) => {
    b.classList.toggle('on', Number(b.dataset.mult) === modMultVal);
  });
}

function setModMode(mode) {
  modMode = mode === 'steps' ? 'steps' : mode === 'bus' ? 'bus' : 'lfo';
  $('modTabLfo').classList.toggle('on', modMode === 'lfo');
  $('modTabSteps').classList.toggle('on', modMode === 'steps');
  $('modTabBus').classList.toggle('on', modMode === 'bus');
  $('modLfoPane').hidden = modMode !== 'lfo';
  $('modStepsPane').hidden = modMode !== 'steps';
  $('modBusPane').hidden = modMode !== 'bus';
  modPopEl?.classList.toggle('steps', modMode === 'steps');
  placeModPop();
}

function placeModPop() {
  if (!modPopEl || !modAnchorRect) return;
  const w = modPopEl.offsetWidth;
  const h = modPopEl.offsetHeight;
  const r = modAnchorRect;
  modPopEl.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + 'px';
  modPopEl.style.top = Math.max(8, Math.min(r.bottom + 6, window.innerHeight - h - 8)) + 'px';
}

function ensureModPop() {
  if (modPopEl) return modPopEl;
  const el = document.createElement('div');
  el.id = 'modPop';
  el.innerHTML = `
    ${closeButtonHTML({ id: 'modClose', label: 'close modulation' })}
    <div class="ttl" id="modPopTitle"></div>
    <div class="row"><label for="modBypass">bypass</label><label class="chk"><input type="checkbox" id="modBypass" /> keep it but do not apply</label></div>
    <div class="mod-tabs">
      <button type="button" class="tab" id="modTabLfo">LFO</button>
      <button type="button" class="tab" id="modTabSteps">Steps</button>
      <button type="button" class="tab" id="modTabBus">Bus</button>
    </div>
    <div id="modLfoPane">
      <div class="row"><label for="modFrom">from</label><input id="modFrom" type="number" step="any" /></div>
      <div class="row"><label for="modTo">to</label><input id="modTo" type="number" step="any" /></div>
      <div class="row"><label for="modCycle">cycle s</label><input id="modCycle" type="number" min="0.1" step="any" /></div>
      <div class="row"><label for="modShape">shape</label><select id="modShape"><option value="sine">sine</option><option value="tri">triangle</option></select></div>
    </div>
    <div id="modStepsPane" hidden>
      <div class="mod-steps" id="modSteps"></div>
      <button type="button" class="step-add" id="modStepAdd">+ add step</button>
      <div class="row"><label>rate</label><div class="seg" id="modRate"><button type="button" data-rate="16">16</button><button type="button" data-rate="8">8</button><button type="button" data-rate="4">4</button></div></div>
      <div class="row"><label>× len</label><div class="seg" id="modMult"><button type="button" data-mult="1">×1</button><button type="button" data-mult="2">×2</button><button type="button" data-mult="4">×4</button><button type="button" data-mult="8">×8</button></div></div>
      <div class="row"><label>triplet</label><label class="chk"><input type="checkbox" id="modTriplet" /> 3:2</label></div>
    </div>
    <div id="modBusPane" hidden>
      <div class="row"><label for="modBusSelect">bus</label><select id="modBusSelect"></select></div>
      <div class="row"><label></label><span class="chk">live values from a helper bus (marblesCv …)</span></div>
    </div>
    <div class="btns">
      <button type="button" class="save" id="modOk">OK</button>
      <button type="button" class="bake" id="modBake">Bake in</button>
      <button type="button" class="anim" id="modSaveAnim">Save anim</button>
    </div>
    <div class="btns">
      <button type="button" class="bakeout" id="modBakeOut">Bake out</button>
      <button type="button" class="del" id="modOff">Off</button>
    </div>`;
  document.body.appendChild(el);
  $('modOk').addEventListener('click', modApplyLive);
  $('modBake').addEventListener('click', modBakeIn);
  $('modSaveAnim').addEventListener('click', modSaveVisual);
  $('modBakeOut').addEventListener('click', modBakeOut);
  $('modOff').addEventListener('click', modTurnOff);
  $('modClose').addEventListener('click', closeModPopover);
  $('modTabLfo').addEventListener('click', () => setModMode('lfo'));
  $('modTabSteps').addEventListener('click', () => setModMode('steps'));
  $('modTabBus').addEventListener('click', () => setModMode('bus'));
  $('modBusSelect').addEventListener('change', previewStepsLive);
  $('modStepAdd').addEventListener('click', (e) => {
    e.preventDefault();
    appendStep();
  });
  $('modRate').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-rate]');
    if (!b) return;
    modRateVal = Number(b.dataset.rate);
    paintTempo();
    previewStepsLive();
  });
  $('modMult').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-mult]');
    if (!b) return;
    modMultVal = Number(b.dataset.mult);
    paintTempo();
    previewStepsLive();
  });
  $('modTriplet').addEventListener('change', previewStepsLive);
  for (const id of ['modFrom', 'modTo', 'modCycle']) {
    $(id).addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); modApplyLive(); }
      else if (e.key === 'Escape') { e.preventDefault(); closeModPopover(); }
    });
  }
  document.addEventListener('pointerdown', (e) => {
    if (!el.classList.contains('open')) return;
    if (el.contains(e.target) || e.target.closest?.('.mod-btn')) return;
    closeModPopover();
  }, true);
  modPopEl = el;
  return el;
}

function openModPopover(k, anchorBtn) {
  const el = ensureModPop();
  const path = k.path.join('.');
  modPopPath = path;
  const cur = modBaked.get(path) || modLive.get(path) || modVisual.get(path) || {
    kind: 'lfo',
    from: k.min,
    to: k.max,
    seconds: 8,
    shape: 'sine',
  };
  const isSteps = Array.isArray(cur.steps) && cur.steps.length > 0;
  const isBus = cur.kind === 'bus';
  $('modPopTitle').textContent = path;
  $('modBypass').checked = !!cur.bypass;
  $('modFrom').value = String(fmt(cur.from ?? k.min));
  $('modTo').value = String(fmt(cur.to ?? k.max));
  $('modCycle').value = String(fmt(cur.seconds ?? 8));
  $('modShape').value = MOD_SHAPES[cur.shape] ? cur.shape : 'sine';
  if (isSteps) {
    modSteps = cur.steps.slice(0, MOD_STEP_MAX);
    modRateVal = Number(cur.rate) > 0 ? Number(cur.rate) : 16;
    modMultVal = Number(cur.mult) > 0 ? Number(cur.mult) : 1;
    $('modTriplet').checked = !!cur.triplet;
  } else {
    modSteps = defaultSteps(k, cur);
    modRateVal = 16;
    modMultVal = 1;
    $('modTriplet').checked = false;
  }
  renderModSteps();
  paintTempo();
  {
    const sel = $('modBusSelect');
    const names = listBuses();
    sel.innerHTML = '';
    if (cur.bus && !names.includes(cur.bus)) names.unshift(cur.bus);
    for (const nm of names) {
      const opt = document.createElement('option');
      opt.value = nm;
      opt.textContent = nm;
      sel.append(opt);
    }
    if (cur.bus) sel.value = cur.bus;
  }
  paintModPop();
  el.classList.add('open');
  modAnchorRect = anchorBtn.getBoundingClientRect();
  setModMode(isBus ? 'bus' : isSteps ? 'steps' : 'lfo');
  placeModPop();
}

function closeModPopover() {
  if (modPopEl) modPopEl.classList.remove('open');
  modPopPath = null;
  modAnchorRect = null;
}

function modApplyLive() {
  const path = modPopPath;
  if (!path) return;
  const k = knobByPath(path);
  if (!k) return;
  const fields = modReadFields(k);
  if (modBaked.has(path)) {
    const entries = new Map(modBaked);
    entries.set(path, fields);
    writePanelMod(entries);
    evalMod();
    return;
  }
  if (modVisual.has(path)) {
    const visual = new Map(modVisual);
    visual.set(path, fields);
    writePanelAnim(visual);
    modVisual = visual;
  }
  modLive.set(path, { ...fields, phase0: performance.now() / 1000 });
  startModLoop();
  paintModButtons();
  paintModPop();
}

async function modBakeIn() {
  const path = modPopPath;
  if (!path) return;
  const k = knobByPath(path);
  if (k?.virtual) {
    setStatus('voice controls stay live (use Save anim to keep the movement)', true);
    return;
  }
  const fields = modReadFields(k);
  if (fields.kind === 'bus') {
    setStatus('bus modulation stays live (use Save anim to keep it)', true);
    return;
  }
  if (modVisual.has(path)) {
    const visual = new Map(modVisual);
    visual.delete(path);
    writePanelAnim(visual);
  }
  const entries = new Map(modBaked);
  entries.set(path, fields);
  if (!writePanelMod(entries)) return;
  stopLiveMod(path);
  await evalMod();
  paintModButtons();
  paintModPop();
}

// Save the live slider animation as a real `panelAnim` object at the bottom of
// the file. The panel reads it on load and keeps animating; stock strudel.cc
// treats it as inert data (no audio modulation).
async function modSaveVisual() {
  const path = modPopPath;
  if (!path) return;
  const fields = modReadFields(knobByPath(path));
  const visual = new Map(modVisual);
  visual.set(path, fields);
  let audioChanged = false;
  if (modBaked.has(path)) {
    const audio = new Map(modBaked);
    audio.delete(path);
    writePanelMod(audio);
    audioChanged = true;
  }
  writePanelAnim(visual);
  modVisual = visual;
  modLive.set(path, { ...fields, phase0: performance.now() / 1000 });
  startModLoop();
  if (audioChanged) await evalMod();
  paintModButtons();
  paintModPop();
}

// Remove the baked block but keep the modulation as a live preview, so it is
// editable again without losing what the code was doing.
async function modBakeOut() {
  const path = modPopPath;
  if (!path || !modBaked.has(path)) return;
  const fields = modReadFields(knobByPath(path));
  const entries = new Map(modBaked);
  entries.delete(path);
  writePanelMod(entries);
  const ok = await evalMod();
  if (!ok) return;
  modLive.set(path, { ...fields, phase0: performance.now() / 1000 });
  startModLoop();
  paintModButtons();
  paintModPop();
}

async function modTurnOff() {
  const path = modPopPath;
  if (!path) return;
  autoCvDismissed.add(path);
  const k = knobByPath(path);
  let audioChanged = false;
  if (modBaked.has(path)) {
    const entries = new Map(modBaked);
    entries.delete(path);
    writePanelMod(entries);
    audioChanged = true;
  }
  if (modVisual.has(path)) {
    const visual = new Map(modVisual);
    visual.delete(path);
    writePanelAnim(visual);
    modVisual = visual;
  }
  stopLiveMod(path, k);
  if (audioChanged) await evalMod();
  else paintModButtons();
  closeModPopover();
}

function makeVoiceSelectRow(k) {
  const row = document.createElement('div');
  row.className = 'row is-voice';
  if (k.kind) row.dataset.kind = k.kind;
  const lab = document.createElement('label');
  lab.textContent = k.label || 'Voice';
  lab.title = 'active voice kit (its controls appear below)';
  const select = document.createElement('select');
  select.className = 'voice-select';
  for (const o of k.options || []) {
    const opt = document.createElement('option');
    opt.value = o.value;
    opt.textContent = o.label;
    select.appendChild(opt);
  }
  select.value = k.options?.[k.value]?.value ?? k.options?.[0]?.value ?? '';
  select.addEventListener('change', () => switchRiffVoice(k, select.value));
  row.append(lab, select);
  return row;
}

function switchRiffVoice(k, voiceId) {
  if (!technoRiff) return;
  const sel = technoRiff.voiceSelector;
  const kits = sel?.kits?.() || [];
  const kit = kits.find((x) => x.id === voiceId);
  if (!kit) return;
  if (!riffVoiceState.paramsByVoice[voiceId]) {
    riffVoiceState.paramsByVoice[voiceId] = voiceDefaultsFromKit(kit);
  }
  riffVoiceState.voiceId = kit.id;
  k.value = Math.max(0, kits.findIndex((x) => x.id === kit.id));
  applyHelperCallOptions('technoRiff', {
    voice: kit.id,
    voiceParams: { ...riffVoiceState.paramsByVoice[kit.id] },
  });
  buildKnobs();
  setStatus(`riff voice: ${kit.title}`);
}

// ── parameter tooltips ────────────────────────────────────────────
// Complex instruments declare `desc` / `tip` next to their slider range (see
// param-kinds.js). Hovering a parameter name opens one shared bubble with what
// the knob changes and one practical tip; params without a hint keep the plain
// native title. The bubble is fixed-positioned, so it also works inside a
// scrolling TONE stack or a flyout, and it hides on any scroll or click.
let paramTipEl = null;
let paramTipTimer = 0;

function hideParamTip() {
  clearTimeout(paramTipTimer);
  paramTipTimer = 0;
  if (paramTipEl) paramTipEl.hidden = true;
}

function placeParamTip(anchor) {
  if (!paramTipEl) return;
  const r = anchor.getBoundingClientRect();
  const t = paramTipEl.getBoundingClientRect();
  const pad = 8;
  const left = Math.min(Math.max(pad, r.left), window.innerWidth - t.width - pad);
  let top = r.top - t.height - 8;
  if (top < pad) top = r.bottom + 8;
  paramTipEl.style.left = `${Math.round(left)}px`;
  paramTipEl.style.top = `${Math.round(top)}px`;
}

function showParamTip(anchor, k, hint) {
  if (!hint) return;
  if (!paramTipEl) {
    paramTipEl = document.createElement('div');
    paramTipEl.className = 'param-tip';
    paramTipEl.setAttribute('role', 'tooltip');
    paramTipEl.hidden = true;
    document.body.appendChild(paramTipEl);
    window.addEventListener('scroll', hideParamTip, true);
    window.addEventListener('pointerdown', hideParamTip, true);
    window.addEventListener('resize', hideParamTip);
  }
  paramTipEl.replaceChildren();
  const head = document.createElement('div');
  head.className = 'param-tip-head';
  head.textContent = k.label || pretty(k.name);
  paramTipEl.appendChild(head);
  if (k.path?.length) {
    const path = document.createElement('div');
    path.className = 'param-tip-path';
    path.textContent = k.path.join('.');
    paramTipEl.appendChild(path);
  }
  for (const [text, cls] of [[hint.desc, ''], [hint.tip, 'param-tip-tip']]) {
    if (!text) continue;
    const p = document.createElement('p');
    if (cls) p.className = cls;
    p.textContent = text;
    paramTipEl.appendChild(p);
  }
  paramTipEl.hidden = false;
  placeParamTip(anchor);
}

function bindParamTip(el, k, hint) {
  if (!hint) return;
  el.classList.add('has-tip');
  el.addEventListener('mouseenter', () => {
    clearTimeout(paramTipTimer);
    paramTipTimer = setTimeout(() => showParamTip(el, k, hint), 220);
  });
  el.addEventListener('mouseleave', hideParamTip);
  el.addEventListener('pointerdown', hideParamTip);
}

function rigTargetForKnob(model, path, name) {
  if (!model || !Array.isArray(path) || path.length !== 3) return '';
  if (path[0] === 'rig') {
    const osc = (model.oscillators || []).find((o) => o.id === path[1]);
    if (osc && path[2] === name) return `${path[1]}.${name}`;
    return '';
  }
  for (const mod of model.modules || []) {
    if (!mod.params || !Object.prototype.hasOwnProperty.call(mod.params, name)) continue;
    const spec = HELPER_INSTRUMENTS[mod.call];
    if (!spec) continue;
    const inst = typeof spec.instFor === 'function' ? spec.instFor(name) : spec.inst;
    if (path[0] === spec.group && path[1] === inst && path[2] === name) return `${mod.id}.${name}`;
  }
  return '';
}

function rigLiveHas(target) {
  return !!(target && window.__rigLive && Object.prototype.hasOwnProperty.call(window.__rigLive, target));
}

function rigKnobText(k, v) {
  if (Array.isArray(k?.options) && k.options.length) {
    return k.options[Math.round(Number(v))] ?? fmt(Number(v));
  }
  return typeof k?.format === 'function' ? k.format(Number(v)) : fmt(Number(v));
}

function ensureRigLiveBadge(row) {
  if (!row || row.querySelector('.rig-live-badge')) return;
  const badge = document.createElement('span');
  badge.className = 'rig-live-badge';
  badge.textContent = 'LIVE';
  badge.title = 'manual LIVE override — double-click the slider to release to section/automation';
  row.appendChild(badge);
}

function setRigLiveOverride(k, v) {
  if (!k?.rigTarget || !rigTrackActive || uiMode !== 'live') return false;
  if (!window.__rigLive) window.__rigLive = {};
  window.__rigLive[k.rigTarget] = Number(v);
  k.live = true;
  k.liveValue = Number(v);
  const ui = knobByAnchor.get('slider_' + k.anchor);
  const row = ui?.input?.closest?.('.row');
  if (row) {
    row.classList.add('live-override');
    ensureRigLiveBadge(row);
  }
  return true;
}

function releaseRigLiveOverride(k) {
  if (!k?.rigTarget) return false;
  if (window.__rigLive) delete window.__rigLive[k.rigTarget];
  k.live = false;
  const ui = knobByAnchor.get('slider_' + k.anchor);
  const row = ui?.input?.closest?.('.row');
  if (row) {
    row.classList.remove('live-override');
    row.querySelector('.rig-live-badge')?.remove();
  }
  if (ui?.input) {
    ui.input.value = String(k.options ? Math.round(Number(k.value)) : Number(k.value));
    if (ui.input.type === 'range') syncRangeFill(ui.input);
  }
  if (ui?.out) ui.out.textContent = rigKnobText(k, k.value);
  ui?.rk?.sync();
  return true;
}

function releaseAllRigLive() {
  let any = false;
  if (window.__rigLive) {
    for (const key of Object.keys(window.__rigLive)) {
      delete window.__rigLive[key];
      any = true;
    }
  }
  for (const k of knobs) {
    if (k.live) {
      k.live = false;
      any = true;
    }
  }
  return any;
}

// In 3D mode, option-bearing controls with many named values (sound ids, break
// names, filter/chord types) are grouped into one shared select zone at the top
// of the section instead of becoming stepped rotary knobs.
function isTextSelect(k) {
  return k?.select !== false && Array.isArray(k.options) && k.options.length >= 5;
}
function makeSelectZone(knobs) {
  const zone = document.createElement('div');
  zone.className = 'kselect-zone';
  for (const k of knobs) {
    const row = document.createElement('div'); row.className = 'kselect-row';
    const name = document.createElement('span'); name.className = 'kselect-name';
    name.textContent = `${k.label || k.name}:`;
    name.title = k.desc || '';
    const sel = document.createElement('select');
    sel.className = 'kselect';
    sel.title = k.tip || k.desc || '';
    k.options.forEach((opt, i) => {
      const o = document.createElement('option'); o.value = String(i); o.textContent = String(opt);
      sel.append(o);
    });
    sel.value = String(Math.max(0, Math.min(k.options.length - 1, Math.round(Number(k.value) || 0))));
    sel.addEventListener('change', () => {
      const v = Number(sel.value);
      if (k.rigTarget && uiMode === 'live') setRigLiveOverride(k, v);
      else commitSelectKnob(k, v);
    });
    row.append(name, sel);
    zone.append(row);
    knobByAnchor.set('slider_' + k.anchor, { input: sel, out: null, knob: k, rk: null });
  }
  return zone;
}

function makeRow(k, label, opts = {}) {
  if (k.voiceSelect) return makeVoiceSelectRow(k);
  const knobStyle = opts.style === 'flat' || opts.style === '3d' ? opts.style : null;
  const hasOptions = Array.isArray(k.options) && k.options.length > 0;
  // In volumetric (3d) mode option-bearing sliders become stepped knobs (unless
  // explicitly `select: true`). Flat and sliders modes keep the classic <select>.
  const isSelect = k.select === true || (hasOptions && k.select !== false && knobStyle !== '3d');
  const isStepped = !isSelect && knobStyle === '3d' && hasOptions;
  const canMod = !isSelect && k.path.length >= 3 && k.name !== 'vol' && (!k.virtual || k.voiceParam);
  const modPath = canMod ? k.path.join('.') : '';
  const show = (v) => {
    if (typeof k.format === 'function') return k.format(Number(v));
    if (hasOptions) return k.options[Math.max(0, Math.min(k.options.length - 1, Math.round(Number(v))))] ?? fmt(v);
    return fmt(v);
  };
  const row = document.createElement('div');
  row.className = 'row' + (k.name === 'vol' ? ' is-vol' : '') + (k.name === 'cut' ? ' is-cut' : '') + (k.name === LIVE_CUT_NAME ? ' is-livecut' : '') + (!isSelect && knobStyle ? ' is-knob' : '') + (isSelect ? ' is-select' : '');
  if (k.kind) row.dataset.kind = k.kind;
  const brainOwners = k.brain ? [k.brain] : (Array.isArray(k.brains) ? k.brains : null);
  if (brainOwners && brainOwners.length) row.dataset.brain = brainOwners.join(' ');
  const lab = document.createElement('label');
  lab.textContent = label || k.label || k.name;
  // Hints are for complex instruments: a plain track keeps its native titles.
  const hint = helperSpecForGroup(k.path[0]) ? paramHint(k, k.path[0], k.name) : null;
  lab.title = hint ? '' : k.path.length >= 3
    ? `${k.path.join('.')} — click: jump to pattern`
    : (k.path.length ? k.path.join('.') : k.name);
  lab.style.cursor = k.path.length >= 3 ? 'pointer' : (hint ? 'help' : '');
  bindParamTip(lab, k, hint);
  if (k.path.length >= 3) {
    lab.addEventListener('click', (e) => {
      e.stopPropagation();
      scrollToInstrumentPattern(k.path[0], k.path[1]);
    });
  }
  let input;
  const out = document.createElement('span');
  out.className = 'v';
  if (isSelect) {
    input = document.createElement('select');
    input.className = 'param-select';
    k.options.forEach((name, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = String(name);
      input.appendChild(opt);
    });
    const cur = Math.max(0, Math.min(k.options.length - 1, Math.round(Number(k.value) || 0)));
    input.value = String(cur);
    out.textContent = k.options[cur] ?? '';
    out.style.display = 'none';
    input.addEventListener('change', () => {
      const v = Number(input.value);
      out.textContent = k.options[v] ?? fmt(v);
      if (k.rigTarget && uiMode === 'live') setRigLiveOverride(k, v);
      else commitSelectKnob(k, v);
    });
  } else {
    input = document.createElement('input');
    input.type = 'range';
    input.min = k.min;
    input.max = k.max;
    input.step = k.step ?? (k.max - k.min) / 1000;
    input.value = k.value;
    syncRangeFill(input);
    out.textContent = show(k.value);
    input.addEventListener('input', () => {
      const v = Number(input.value);
      syncRangeFill(input);
      out.textContent = show(v);
      if (k.rigTarget && uiMode === 'live') {
        setRigLiveOverride(k, v);
        return;
      }
      queueKnob(k, v);
    });
  }
  const skin = opts.skin || null;
  const design = isStepped ? skin?.switch : skin?.knob;
  const steps = isStepped ? (hasOptions ? k.options.length : Math.round((k.max - k.min) / (k.step || 1)) + 1) : undefined;
  const rk = !isSelect && knobStyle ? attachRoundKnob(input, {
    format: show, style: knobStyle, defValue: k.value,
    title: label || k.label || k.name, stepped: isStepped, design, steps,
  }) : null;
  if (rk) {
    row.className = 'rk-cell' + (canMod ? ' has-mod' : '') + (k.name === LIVE_CUT_NAME ? ' is-livecut' : '');
    lab.classList.add('rk-label');
    if (knobStyle === '3d') row.append(rk.el, lab, rk.readout);
    else row.append(rk.el, lab);
  } else {
    if (canMod) row.classList.add('has-mod');
    row.append(lab, input, out);
  }
  if (canMod) {
    const modBtn = document.createElement('button');
    modBtn.type = 'button';
    modBtn.className = 'mod-btn';
    modBtn.dataset.path = modPath;
    modBtn.textContent = 'A';
    modBtn.title = 'automation: LFO this parameter (live preview, bake, or save the animation)';
    modBtn.classList.toggle('on', modBaked.has(modPath) || modLive.has(modPath) || modVisual.has(modPath));
    modBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openModPopover(k, modBtn);
    });
    row.appendChild(modBtn);
  }
  row.addEventListener('click', (e) => {
    if (e.target.closest?.('button,input,select,.rk')) return;
    if (!mirror?.editor) return;
    scrollEditorToLine(mirror.editor.state.doc.lineAt(k.anchor).number);
  });
  if (k.virtual) virtualKnobUI.set(k.path.join('.'), { input, out, knob: k, rk });
  else knobByAnchor.set('slider_' + k.anchor, { input, out, knob: k, rk });
  if (k.rigTarget) {
    input.addEventListener('dblclick', (e) => {
      e.preventDefault();
      releaseRigLiveOverride(k);
    });
    if (rigLiveHas(k.rigTarget)) {
      const lv = Number(window.__rigLive[k.rigTarget]);
      k.live = true;
      k.liveValue = lv;
      row.classList.add('live-override');
      ensureRigLiveBadge(row);
      input.value = String(k.options ? Math.round(lv) : lv);
      if (input.type === 'range') syncRangeFill(input);
      out.textContent = rigKnobText(k, lv);
      rk?.sync();
    }
  }
  return row;
}

const instId = (k) => (k.path.length >= 3 ? `${k.path[0]}.${k.path[1]}` : null);

function helperSpecForGroup(g) {
  for (const spec of Object.values(HELPER_INSTRUMENTS)) {
    if (spec.group === g) return spec;
  }
  return null;
}

// A gain knob is the mixer fader, any per-voice `*_vol`, or a helper's
// aggregate family gain (e.g. Thai `drums`/`gongs`, Ewe `bell`).
function isGainKnob(k) {
  if (!k?.path || k.path.length < 3) return false;
  const key = k.name || k.path[k.path.length - 1];
  if (key === 'vol' || /_vol$/.test(key)) return true;
  const spec = helperSpecForGroup(k.path[0]);
  return !!spec?.gainKeys?.includes(key);
}

function subSoloIdsInGroup(group) {
  const out = new Set();
  for (const id of subSoloed) if (id.startsWith(group + '.')) out.add(id);
  return out;
}

// Mute/solo живут в панели, не в коде: в документе остаётся base-громкость,
// движку уходит эффективная. Так solo не сбрасывает vol и снимается сразу.
function effectiveGain(k, base = Number(k.value ?? k.base)) {
  const id = instId(k);
  if (!id || !isGainKnob(k)) return base;
  const g = k.path[0];
  const inst = k.path[1];
  const key = k.name || k.path[k.path.length - 1];
  const spec = helperSpecForGroup(g);
  const isMainInst = !!spec && inst === spec.inst;
  const mainId = spec ? `${g}.${spec.inst}` : id;
  if (muted.has(id) || muted.has(mainId)) return 0;
  const mainVol = key === 'vol' && (isMainInst || !spec);
  if (mainVol) {
    if (!soloed.size && !subSoloed.size) return base;
    if (soloed.has(id) || soloed.has(mainId)) return base;
    if (isMainInst && subSoloed.size) {
      for (const sid of subSoloed) if (sid.startsWith(g + '.')) return base;
    }
    return 0;
  }
  if (subMuted.has(id)) return 0;
  if (!soloed.size && !subSoloed.size) return base;
  const groupSubSolo = subSoloed.size ? subSoloIdsInGroup(g) : null;
  if (groupSubSolo?.size) return groupSubSolo.has(id) ? base : 0;
  return !soloed.size || soloed.has(id) || soloed.has(mainId) ? base : 0;
}

function msIsOn(scope, id, which) {
  if (scope === 'sub') return which === 'm' ? subMuted.has(id) : subSoloed.has(id);
  return which === 'm' ? muted.has(id) : soloed.has(id);
}

function paintMsButtons() {
  for (const b of document.querySelectorAll('button[data-ms][data-ms-id]')) {
    b.classList.toggle('on', msIsOn(b.dataset.msScope || 'main', b.dataset.msId, b.dataset.ms));
  }
}

function toggleMs(scope, id, which) {
  const set = scope === 'sub'
    ? (which === 'm' ? subMuted : subSoloed)
    : (which === 'm' ? muted : soloed);
  if (set.has(id)) set.delete(id);
  else set.add(id);
  paintMsButtons();
  applyMixerState();
}

function makeMsButton(which, scope, id) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = which;
  b.textContent = which === 'm' ? 'M' : 'S';
  b.title = which === 'm'
    ? (scope === 'sub' ? 'mute sub-instrument' : 'mute instrument')
    : (scope === 'sub' ? 'solo sub-instrument' : 'solo instrument');
  b.dataset.ms = which;
  b.dataset.msScope = scope;
  b.dataset.msId = id;
  b.classList.toggle('on', msIsOn(scope, id, which));
  b.addEventListener('pointerdown', (e) => e.stopPropagation());
  b.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleMs(scope, id, which);
  });
  return b;
}

function applyMixerState() {
  for (const k of knobs) {
    if (!isGainKnob(k)) continue;
    window.postMessage(
      { type: 'cm-slider', id: 'slider_' + k.anchor, value: effectiveGain(k, Number(k.value ?? k.base)), internal: true },
      null,
    );
  }
}

function applyDefaultMutes() {
  if (defaultMutesApplied) return;
  const gates = knobs.filter((k) => k.name === 'gate' && k.path.length >= 3);
  const vols = knobs.filter((k) => k.name === 'vol' && k.path.length >= 3);
  const targets = [...vols, ...gates];
  if (!targets.length) return;
  for (const k of targets.sort((a, b) => b.idx - a.idx)) {
    if (Number(k.value) !== 0) {
      k.value = 0;
      setKnob(k, 0);
    }
  }
  defaultMutesApplied = true;
  render();
  setStatus('default: all volumes 0 and muted — raise vol + click M');
}

// A knob is the same drag a widget gets: the number into the document + a message
// to the engine. Позицию числа НЕ запоминаем: после любой правки всё правее
// сдвигается, а id виджета (`slider_<offset>`) живёт до следующего eval.
// Поэтому каждый раз заново сканируем документ и берём k.idx-й вызов slider(.
function knobChange(k, v, src, sites) {
  if (k.virtual) return null;
  const site = sites[k.idx];
  if (!site) return null;
  const head = /^slider\(\s*(-?\d+(?:\.\d+)?)/.exec(src.slice(site.pos, site.pos + 40));
  if (!head) return null;
  const from = site.pos + head[0].length - head[1].length;
  return { from, to: from + head[1].length, insert: fmtCode(v) };
}

function applyKnob(k, v) {
  if (k.virtual) {
    if (k.voiceParam) {
      const vals = riffVoiceState.paramsByVoice[k.voiceId] || (riffVoiceState.paramsByVoice[k.voiceId] = {});
      vals[k.name] = Number(v);
      scheduleVoiceSourceWrite();
    }
    return;
  }
  if (isGainKnob(k)) k.base = Number(v);
  const out = isGainKnob(k) ? effectiveGain(k, Number(v)) : Number(v);
  window.postMessage({ type: 'cm-slider', id: 'slider_' + k.anchor, value: out, internal: true }, null);
  if (k.brainSelector) syncBrainVisibility(k);
  if (!presetApplyDepth) clearPresetSelectionFor(k.path);
}

// Immediate path: switches, pads, programmatic changes.
function setKnob(k, v) {
  if (k.virtual) {
    k.value = Number(v);
    if (k.voiceSelect) switchRiffVoice(k, k.options?.[Math.round(k.value)]?.value);
    else applyKnob(k, k.value);
    return;
  }
  k.value = Number(v);
  const src = mirror.editor.state.doc.toString();
  const change = knobChange(k, v, src, scanSliders(src).sites);
  if (change) mirror.editor.dispatch({ changes: change });
  applyKnob(k, v);
  schedulePaintCmSliders();
}

// Drag path: coalesce all slider input changes into one source scan + one
// CodeMirror transaction per frame. Sound/widgets update on the same frame.
const knobQueue = new Map();
let knobRaf = 0;

function queueKnob(k, v) {
  k.value = Number(v);
  if (k.virtual) {
    applyKnob(k, k.value);
    return;
  }
  knobQueue.set(k, k.value);
  if (!knobRaf) knobRaf = requestAnimationFrame(flushKnobQueue);
}

function flushKnobQueue() {
  knobRaf = 0;
  if (!knobQueue.size || !mirror?.editor) {
    knobQueue.clear();
    return;
  }
  const entries = [...knobQueue];
  knobQueue.clear();
  const src = mirror.editor.state.doc.toString();
  const sites = scanSliders(src).sites;
  const changes = [];
  for (const [k, v] of entries) {
    const change = knobChange(k, v, src, sites);
    if (change) changes.push(change);
    applyKnob(k, v);
  }
  if (changes.length) {
    changes.sort((a, b) => a.from - b.from);
    mirror.editor.dispatch({ changes });
  }
  schedulePaintCmSliders();
}

// ── 5. editor theme and visualizer ────────────────────────────────
lockDetailsToggle('timeline');
lockDetailsToggle('automation');
// cm.themes — 39 color schemes from strudel.cc itself; activateTheme writes the
// theme into `:root` as `--background/--foreground/--caret/...` variables. Our own
// variables are --bg/--panel/--text/--accent, they do not collide, so the panel
// keeps its lime accent whatever theme the code wears.
function paintCmSliders() {
  if (document.hidden) return;
  document.querySelectorAll('.cm-slider input[type="range"]').forEach((sl) => {
    const min = Number(sl.min);
    const max = Number(sl.max);
    const val = Number(sl.value);
    const pct = max > min ? clamp(((val - min) / (max - min)) * 100, 0, 100) : 0;
    const p = pct + '%';
    if (sl._p !== p) {
      sl.style.setProperty('--p', p);
      sl._p = p;
    }
    if (!sl._paintBound) {
      sl._paintBound = true;
      sl.addEventListener('input', () => paintCmSliders());
    }
  });
}
// Event-driven instead of polling every 250 ms: CodeMirror re-creates slider
// widgets on scroll/eval, so repaint on DOM mutations (coalesced to one rAF).
let sliderPaintRaf = 0;
function schedulePaintCmSliders() {
  if (sliderPaintRaf) return;
  sliderPaintRaf = requestAnimationFrame(() => {
    sliderPaintRaf = 0;
    paintCmSliders();
  });
}
let sliderObserver = null;
function watchSliders() {
  const root = document.getElementById('root');
  if (!root) {
    setTimeout(watchSliders, 300);
    return;
  }
  if (sliderObserver) sliderObserver.disconnect();
  sliderObserver = new MutationObserver(schedulePaintCmSliders);
  sliderObserver.observe(root, { childList: true, subtree: true });
  schedulePaintCmSliders();
}
watchSliders();

function fillThemes() {
  const sel = $('theme');
  const names = Object.keys(cm.themes || {}).filter((n) => n !== ROOMV);
  if (cm.themes?.[ROOMV]) names.unshift(ROOMV);
  for (const name of names) {
    const o = document.createElement('option');
    o.value = name;
    o.textContent = name;
    sel.appendChild(o);
  }
  sel.value = ROOMV;
  sel.addEventListener('change', () => applyTheme(sel.value));
  applyTheme(ROOMV);
}

function applyTheme(name) {
  try {
    // setTheme reconfigures the CodeMirror theme compartment (syntax colors);
    // initTheme alone only writes CSS variables used by the page background.
    if (mirror && typeof mirror.setTheme === 'function') mirror.setTheme(name);
    else cm.initTheme(name);
    document.documentElement.dataset.theme = name;
  } catch (e) {
    setStatus(e.message, true);
  }
}


// ── inline visualizers: `_pianoroll()` прямо в коде ─────────────────────────
// В strudel.cc это НЕ полноэкранная картинка, а block-widget CodeMirror: канвас
// вставляется блоком под той строкой, где стоит вызов. На трек их может быть
// сколько угодно — по одному на инструмент.
const widgetCanvases = {};

function codeWidth() {
  const el = document.querySelector('#root .cm-content');
  const w = el?.clientWidth || 0;
  return clamp((w || 560) - 48, 320, 900);
}

function widgetCanvas(id, options = {}) {
  const { width = codeWidth(), height = 58, pixelRatio = window.devicePixelRatio || 1 } = options;
  let c = widgetCanvases[id];
  if (!c) {
    c = document.createElement('canvas');
    c.className = 'cm-inline-viz';
    widgetCanvases[id] = c;
  }
  c.width = Math.round(width * pixelRatio);
  c.height = Math.round(height * pixelRatio);
  c.style.width = width + 'px';
  c.style.height = height + 'px';
  cm.setWidget(id, c);
  return c.getContext('2d');
}
window.__vizCanvases = widgetCanvases;

const VIZ_LOOK = { active: '#b3d80d', inactive: '#6b7d55', playheadColor: '#e3f07a' };

const vizHaps = (haps) =>
  haps.map((h) => {
    if (h.value?.gain === 1) return h;
    const value = typeof h.value === 'object' && h.value !== null ? { ...h.value, gain: 1 } : { value: h.value, gain: 1 };
    return new core.Hap(h.whole, h.part, value, h.context);
  });

function registerInlineViz() {
  const P = core.Pattern.prototype;

  // Visualizer draw loops (scope, pianoroll, punchcard, ...) repaint from their
  // own requestAnimationFrame. On a heavy pattern one frame can be hundreds of
  // milliseconds, which starves clicks and details toggles on a slow machine.
  // Replace core's loop with an adaptive one: a cheap pattern repaints ~10 fps,
  // an expensive one backs off so it never owns the main thread.
  const vizLoops = new Map();
  stopVizDraws = () => {
    for (const state of vizLoops.values()) if (state.raf) cancelAnimationFrame(state.raf);
    vizLoops.clear();
  };
  const vizNow = () => {
    try {
      return typeof wa?.getAudioContextCurrentTime === 'function'
        ? wa.getAudioContextCurrentTime()
        : performance.now() / 1000;
    } catch {
      return performance.now() / 1000;
    }
  };

  P.draw = function (paint, options = {}) {
    if (typeof window === 'undefined') return this;
    // Inline visualizers are live: while stopped there is nothing to animate,
    // and on a heavy track their query loops are pure CPU noise.
    if (!vizEnabled || !(playing || startingPlay)) return this;
    const { id = 1, lookbehind = 0, lookahead = 0 } = options;
    const behind = Math.abs(lookbehind);
    const self = this;
    let state = vizLoops.get(id);
    if (state?.raf) cancelAnimationFrame(state.raf);
    if (!state) {
      state = { raf: 0, haps: [], prevU: null, nextAt: 0 };
      vizLoops.set(id, state);
    }
    const start = Math.max(vizNow(), 0);
    state.haps = state.haps.filter((h) => !h.isInFuture(start));
    state.haps = state.haps.concat(self.queryArc(start, start + lookahead).filter((h) => h.hasOnset()));
    state.prevU = null;
    state.nextAt = performance.now();

    const tick = () => {
      try {
        if (performance.now() >= state.nextAt) {
          const t = vizNow();
          const u = t + lookahead;
          state.haps = state.haps.filter((h) => h.isInNearPast(behind, t));
          const from = Math.max(u - 0.25, state.prevU ?? u - 0.1);
          state.haps = state.haps.concat(self.queryArc(from, u).filter((h) => h.hasOnset()));
          state.prevU = u;
          const t0 = performance.now();
          paint(state.haps, t, u, self);
          const cost = performance.now() - t0;
          state.nextAt = performance.now() + Math.min(6000, Math.max(100, cost * 8));
        }
      } catch (e) {
        console.warn('draw error', e);
      }
      if (vizLoops.get(id) === state) state.raf = requestAnimationFrame(tick);
    };
    state.raf = requestAnimationFrame(tick);
    return this;
  };

  P._pianoroll = function (id, options = {}) {
    const ctx = widgetCanvas(id, options);
    const shadow = this.withHaps(vizHaps).tag(id);
    shadow.pianoroll({ fold: 1, ...VIZ_LOOK, ...options, ctx, id });
    return this;
  };

  const ownHaps = (self, id, time, drawTime) => {
    const [lb, la] = drawTime ?? [-2, 2];
    const from = Math.max(0, time - Math.abs(lb));
    return vizHaps(self.queryArc(from, time + la).filter((h) => h.hasTag(id)));
  };

  P._punchcard = function (id, options = {}) {
    const ctx = widgetCanvas(id, options);
    const opts = { fold: 1, ...VIZ_LOOK, ...options, ctx, id };
    const self = this.tag(id);
    return self.onPaint((c, time, haps, drawTime) =>
      draw.__pianoroll({
        ctx,
        time,
        haps: ownHaps(self, id, time, drawTime),
        ...draw.getDrawOptions(drawTime, opts),
      }),
    );
  };

  P._pitchwheel = function (id, options = {}) {
    const size = options.size || 200;
    const opts = { width: size, height: size, ...VIZ_LOOK, ...options, size: size / 5, id };
    const ctx = widgetCanvas(id, opts);
    const self = this.tag(id);
    return self.onPaint((c, time, haps, drawTime) =>
      draw.pitchwheel({
        ...opts,
        time,
        ctx,
        haps: ownHaps(self, id, time, drawTime).filter((h) => h.isActive(time)),
      }),
    );
  };

  // Scope/spectrum read the audio analyser; the pattern query only supplies a
  // colour. Drawing the widget on a cheap silent pattern keeps the live audio
  // lane (analyze) but stops each frame from re-querying a heavy arrangement.
  if (typeof P.scope === 'function') {
    P._scope = function (id, options = {}) {
      const opts = { width: 500, height: 58, pos: 0.5, scale: 1, ...options };
      const ctx = widgetCanvas(id, opts);
      const live = this.analyze(id);
      core.pure(0).tag(id).scope({ ...opts, ctx, id });
      return live;
    };
  }
  if (typeof P.spectrum === 'function') {
    P._spectrum = function (id, options = {}) {
      const size = options.size || 200;
      const opts = { width: size, height: size, ...options, size: size / 5 };
      const ctx = widgetCanvas(id, opts);
      const live = this.analyze(id);
      core.pure(0).tag(id).spectrum({ ...opts, ctx, id });
      return live;
    };
  }
}

// ── 6. editor and transport ───────────────────────────────────────
let mirror;
let code = '';
let playing = false;
let startingPlay = false;
let paused = false;

async function fillTrackSelect() {
  const sel = $('track');
  let list = [];
  let refs = [];
  try {
    const res = await fetch('/api/tracks');
    if (!res.ok) throw new Error(String(res.status));
    list = await res.json();
  } catch {
    list = [DEFAULT_TRACK]; // без сервера список не собрать — грузим дефолт
  }
  try {
    const res = await fetch('/api/refs');
    if (res.ok) refs = await res.json();
  } catch {
    refs = [];
  }
  for (const p of list) {
    const o = document.createElement('option');
    o.value = p;
    o.textContent = trackName(p);
    sel.appendChild(o);
  }
  if (refs.length) {
    // delimiter between our tracks and downloaded reference scripts
    const sep = document.createElement('option');
    sep.disabled = true;
    sep.textContent = '──────── REFS ────────';
    sel.appendChild(sep);
    for (const p of refs) {
      const o = document.createElement('option');
      o.value = p;
      o.textContent = 'ref · ' + p.replace('/refs/strudel/', '');
      sel.appendChild(o);
    }
  }
  const all = [...list, ...refs];
  const fromHash = decodeURIComponent(location.hash.slice(1));
  // На публичном хосте /api/tracks отдаёт только curated `_selected/`, и
  // DEFAULT_TRACK там нет — 404 при старте валил всю инициализацию. Берём
  // первый доступный трек, DEFAULT_TRACK остаётся последним фолбэком.
  let want = all.includes(fromHash) ? fromHash : (list[0] ?? DEFAULT_TRACK);
  // Instruments live outside tracks/ (instruments/strudel|wasm); allow direct
  // `#/instruments/...` links without adding them to the track dropdown.
  if (!all.includes(fromHash) && /^\/instruments\//.test(fromHash)) {
    const o = document.createElement('option');
    o.value = fromHash;
    o.textContent = trackName(fromHash);
    sel.appendChild(o);
    want = fromHash;
  }
  sel.value = want;
  return want;
}

async function readTrack(p) {
  const res = await fetch(p);
  if (!res.ok) throw new Error(`${p}: ${res.status}`);
  return res.text();
}

function editorCode() {
  try { return mirror?.editor?.state?.doc?.toString?.() ?? code ?? ''; } catch { return code ?? ''; }
}

function readAutosave(p) {
  try {
    const j = JSON.parse(localStorage.getItem(AUTOSAVE_KEY) || 'null');
    if (j && j.track === p && typeof j.code === 'string') return j;
  } catch {}
  return null;
}

function writeAutosave(p, src) {
  if (!p || typeof src !== 'string' || !src) return;
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify({ track: p, code: src, base: baseCode, at: Date.now() }));
    lastAutosaveCode = src;
  } catch {}
}

function isDirty() {
  return !!mirror && !!baseCode && editorCode() !== baseCode;
}

function setEditedFlag(on) {
  const u = new URL(location.href);
  if (on) u.searchParams.set('edited', '1');
  else u.searchParams.delete('edited');
  history.replaceState(null, '', u);
}

function updateEditedFlag() {
  setEditedFlag(isDirty());
}

function startAutosave() {
  if (autosaveTimer) return;
  autosaveTimer = setInterval(() => {
    if (!mirror || !track) return;
    const src = editorCode();
    if (!src) return;
    // PLAYER: the first edit of a track gets one notice — the set will move on
    // and the single autosave slot goes to the next track. Checked before the
    // autosave bookkeeping: play() already wrote the slot, so by the time this
    // tick runs `src === lastAutosaveCode` and the edit would go unnoticed.
    if (playerOn && !playerWarned && src !== baseCode) {
      playerWarned = true;
      playerDirtyPrompt('edit').then((proceed) => { if (!proceed) setPlayer(false); });
    }
    if (src === lastAutosaveCode) return;
    writeAutosave(track, src);
    updateEditedFlag();
  }, 700);
  window.addEventListener('beforeunload', () => writeAutosave(track, editorCode()));
}

// ── unsaved changes warning ───────────────────────────────────────
let unsavedResolve = null;
function unsavedPrompt(nextPath) {
  const el = $('unsaved');
  if (!el) return Promise.resolve(true);
  $('uText').textContent =
    `Current track ${trackName(track)} has unsaved changes. ` +
    `Switching to ${trackName(nextPath)} discards them (this browser keeps only one autosave slot). ` +
    `Download a copy first if you need it.`;
  el.hidden = false;
  return new Promise((resolve) => { unsavedResolve = resolve; });
}
function closeUnsaved(result) {
  const el = $('unsaved');
  if (el) el.hidden = true;
  const resolve = unsavedResolve;
  unsavedResolve = null;
  if (resolve) resolve(result);
}
function bindUnsaved() {
  $('uCode')?.addEventListener('click', () => exportTrack());
  $('uDiscard')?.addEventListener('click', () => closeUnsaved(true));
  $('uCancel')?.addEventListener('click', () => closeUnsaved(false));
  $('unsaved')?.addEventListener('click', (e) => {
    if (e.target === $('unsaved')) closeUnsaved(false);
  });
  document.addEventListener('keydown', (e) => {
    if (!$('unsaved') || $('unsaved').hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); closeUnsaved(false); }
  });
}

// Длина трека — из TIMELINE и BPM. Один такт = 4 доли,
// setcpm(BPM/4) => такт = 4/BPM минуты.
function trackDuration(src, bpm) {
  if (!bpm) return '';
  const sections = scanTimeline(src);
  if (!sections.length) return '';
  const bars = Math.max(...sections.map((s) => s.at + s.length));
  if (!(bars > 0)) return '';
  const total = Math.round((bars * 4 * 60) / bpm);
  const m = Math.floor(total / 60);
  const sec = total % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

// BPM from the code first (`const BPM`, setcps, setcpm); comments are a
// fallback because they go stale. One cycle is assumed to be a 4/4 bar.
function evalArithmetic(expr) {
  const s = String(expr).trim();
  if (!/^[\d\s.+\-*/()]+$/.test(s)) return NaN;
  try {
    const v = Function(`"use strict"; return (${s})`)();
    return Number.isFinite(v) ? v : NaN;
  } catch {
    return NaN;
  }
}
function bpmFromCode(src) {
  const lines = src.split('\n').filter((l) => !/^\s*\/\//.test(l));
  for (const line of lines) {
    const m = /(?:const|let|var)\s+BPM\s*=\s*(\d+(?:\.\d+)?)/.exec(line);
    if (m) return { bpm: Number(m[1]), from: 'var' };
  }
  for (const line of lines) {
    const cps = /\bsetcps\(\s*([^)]+)\)/.exec(line);
    if (cps) {
      const v = evalArithmetic(cps[1]);
      if (v > 0) return { bpm: v * 60 * 4, from: 'setcps' };
    }
    const cpm = /\bsetcpm\(\s*([^)]+)\)/.exec(line);
    if (cpm) {
      const v = evalArithmetic(cpm[1]);
      if (v > 0) return { bpm: v * 4, from: 'setcpm' };
    }
  }
  return null;
}

// The BPM field in the timeline header edits the tempo line in the code;
// Enter (including Ctrl+Enter) applies it and evaluates, blur never does.
function applyTempoInput() {
  const el = $('tlBpm');
  if (!el) return;
  const bpm = Number(el.value);
  if (!(bpm > 0)) { setStatus('BPM must be a positive number', true); return; }
  const src = editorCode();
  let next = src;
  if (/(?:const|let|var)\s+(?:BPM|TEMPO)\s*=\s*\d+(?:\.\d+)?/.test(next)) {
    next = next.replace(/((?:const|let|var)\s+(?:BPM|TEMPO)\s*=\s*)\d+(?:\.\d+)?/, `$1${bpm}`);
  } else if (/\bsetcpm\(/.test(next)) {
    next = next.replace(/(\bsetcpm\(\s*)[^)]*(\))/, `$1${bpm} / 4$2`);
  } else if (/\bsetcps\(/.test(next)) {
    next = next.replace(/(\bsetcps\(\s*)[^)]*(\))/, `$1${bpm} / 240$2`);
  } else {
    next = `setcpm(${bpm} / 4)\n` + next;
  }
  if (next === src) return;
  const ed = mirror?.editor;
  if (!ed) return;
  ed.dispatch({ changes: { from: 0, to: ed.state.doc.length, insert: next } });
  setStatus(`tempo: ${bpm} BPM`);
  mirror.evaluate?.().catch((err) => setStatus(err.message, true));
}

// Заголовок и подпись — из самого файла: BPM берём из кода, а не из константы
// в панели, иначе при смене трека шапка врёт. Время — после BPM.
const TITLE_MAX = 30;
function setHeaderTitle(text) {
  const el = $('title');
  if (!el) return;
  const s = String(text ?? '');
  // Always cap the label at 30 chars; the CSS ellipsis still handles a narrow header.
  el.textContent = s.length > TITLE_MAX ? s.slice(0, TITLE_MAX).trimEnd() + '…' : s;
}
function showTrackInfo(p, src) {
  const info = trackHeaderInfo(p, src);
  setHeaderTitle(info.title);
  const tp = $('trackPath');
  if (tp) tp.textContent = trackName(p) + '.js';
  const parsedBpm = bpmFromCode(src);
  const commentBpm = info.bpm ? info.bpm.match(/\d+(?:\.\d+)?/) : null;
  const importedBpm = !parsedBpm && !commentBpm ? parseArrangeTrack(src)?.bpm : null;
  const bpm = parsedBpm ? parsedBpm.bpm : (commentBpm ? Number(commentBpm[0]) : (importedBpm || 0));
  const bpmEl = $('tlBpm');
  if (bpmEl && document.activeElement !== bpmEl) bpmEl.value = bpm ? String(Math.round(bpm * 10) / 10) : '';
  const parts = [];
  if (info.style) parts.push(info.style);
  if (parsedBpm) parts.push(`${Math.round(bpm * 10) / 10} BPM`);
  else if (info.bpm) parts.push(info.bpm);
  else if (importedBpm) parts.push(`${Math.round(importedBpm)} BPM`);
  const dur = trackDuration(src, bpm);
  if (dur) parts.push(dur);
  $('sub').textContent = parts.join(' · ');
}

// Live sessions open with the FORM panel collapsed; leaving one restores it.
function syncLiveFormDefault(src) {
  const rp = $('rigPanel');
  if (!rp) return;
  const liveSession = /^\/\/\s*live session\b/m.test(String(src || ''));
  if (liveSession) {
    rp.open = false;
    rp.dataset.liveCollapsed = '1';
  } else if (rp.dataset.liveCollapsed) {
    rp.open = true;
    delete rp.dataset.liveCollapsed;
  }
}

// `silent` skips the unsaved-changes prompt: the PLAYER already warned once
// about that track (playerDirtyPrompt) and must never stop the set with a modal.
async function loadTrack(p, opts = {}) {
  if (!mirror || p === track) return;
  if (!opts.silent && isDirty()) {
    const ok = await unsavedPrompt(p);
    if (!ok) {
      const sel = $('track');
      if (sel) sel.value = track;
      return;
    }
  }
  setStatus('reading track…');
  const fileSrc = await readTrack(p);
  baseCode = fileSrc;
  const saved = readAutosave(p);
  const savedCode = saved && saved.base === fileSrc ? saved.code : null;
  const src = repairGeneratedRegions(savedCode && savedCode !== fileSrc ? savedCode : fileSrc);
  stop(); // старый паттерн глушим: иначе два трека играют разом
  soloed.clear();
  muted.clear();
  subSoloed.clear();
  subMuted.clear();
  defaultMutesApplied = false;
  switchPanelAutoToken += 1;
  switchPanelAutoDoneToken = -1;
  const swToken = switchPanelAutoToken;
  // A new track loops unless the PLAYER is on: the player needs an end.
  timelineLoop = !playerOn;
  pendingSeek = null;
  $('tlLoop')?.classList.toggle('on', timelineLoop);
  timelineSel = -1;
  resetSessionKey(); // a different track starts without a session key
  track = p;
  paramSlots = readMods(src); // unbake list comes from the track's @mods marker
  playerWarned = false; // a new track gets its own notice
  code = src;
  lastAutosaveCode = src;
  writeAutosave(p, src);
  scenes = scanScenes(src, scanUI(src));
  renderScenes();
  mirror.setCode(src);
  syncLiveFormDefault(src);
  showTrackInfo(p, src);
  // a different track uses different maps: reset the sample status
  const sOut = $('sampleStatus');
  if (sOut) sOut.textContent = '';
  history.replaceState(null, '', '#' + p);
  updateEditedFlag();
  // даём CodeMirror разложить документ: evaluate() читает this.code, который
  // обновляет его же слушатель изменений
  await new Promise((r) => setTimeout(r, 0));
  try {
    await play(); // выбор в меню — это жест пользователя, звук уже разрешён
  } catch (err) {
    dropStaleMixer(err);
  }
  scheduleSwitchPanelAuto(swToken);
  void loadArc(p);
}

// ── PLAYER: the intro screen as a playlist (dev only) ────────────
// The playlist is the intro's curated array and NOTHING else (introTrackOrder
// flattens `TRACK_GROUPS` column by column). No /api/tracks, no extras: a file
// that is not on the welcome screen can never end up in the set.
// While it is on, the timeline runs without loop: a finished track is the cue
// for the next one. Turning the player off restores the loop state.
function playerSupported() {
  return typeof panelFeature === 'function' && panelFeature('player');
}

// The set, exactly as shown on the intro screen.
function playerOrder() {
  return introTrackOrder();
}

// One notice per track, the first time the player meets unsaved edits.
// Resolves `true` = carry on with the player, `false` = leave it.
// `kind` only picks the wording: an edit mid-set, or turning the player on
// while the loaded track is already dirty.
let playerWarnResolve = null;
let playerWarnSafe = true; // what Escape / a backdrop click means here
function playerDirtyPrompt(kind) {
  const el = $('playerWarn');
  if (!el) return Promise.resolve(true);
  const editing = kind !== 'start';
  // Escape and a click outside are never destructive: an edit notice keeps the
  // set running, a start notice simply does not start the player.
  playerWarnSafe = editing;
  $('pwText').textContent = editing
    ? 'Changes made in player mode are live only: they are not written to the track, ' +
      'and the set moves on to the next track when this one ends. ' +
      'Leave player mode if you want to keep editing.'
    : 'This track has unsaved changes. In player mode the set moves on when the track ends, ' +
      'and the next track takes the single autosave slot — these changes will be lost.';
  $('pwExit').textContent = editing ? 'EXIT PLAYER' : 'CANCEL';
  $('pwStay').textContent = editing ? 'KEEP LISTENING' : 'START ANYWAY';
  el.hidden = false;
  return new Promise((resolve) => { playerWarnResolve = resolve; });
}
function closePlayerWarn(proceed) {
  const el = $('playerWarn');
  if (el) el.hidden = true;
  const resolve = playerWarnResolve;
  playerWarnResolve = null;
  if (resolve) resolve(!!proceed);
}

async function setPlayer(on) {
  if (!playerSupported()) return;
  if (!on) {
    playerOn = false;
    const btn = $('playerBtn');
    btn?.classList.toggle('on', false);
    btn?.setAttribute('aria-pressed', 'false');
    timelineLoop = playerLoopBefore;
    $('tlLoop')?.classList.toggle('on', timelineLoop);
    setStatus('player off');
    return;
  }
  if (playerOn) return;
  // Turning the set on over unsaved edits: say what will happen to them once.
  if (isDirty()) {
    playerWarned = true;
    const proceed = await playerDirtyPrompt('start');
    if (!proceed) return;
  } else {
    playerWarned = false;
  }
  playerOn = true;
  const btn = $('playerBtn');
  btn?.classList.add('on');
  btn?.setAttribute('aria-pressed', 'true');
  playerLoopBefore = timelineLoop;
  timelineLoop = false;
  $('tlLoop')?.classList.remove('on');
  setStatus('player on — intro order');
  const order = playerOrder();
  if (!order.length) {
    setStatus('player: intro list is empty', true);
    return;
  }
  // The set starts at its own first track: if the panel is sitting on some
  // other file (boot default, saved track, shared link), it is not part of it.
  if (!order.includes(track)) {
    playerSwitching = true;
    try {
      await window.__strudelPickTrack?.(order[0], { silent: true });
    } finally {
      playerSwitching = false;
    }
    return;
  }
  if (!playing) await play().catch((err) => setStatus(err.message, true));
}

// Which file comes next (+1) or before (-1) on the intro list. A track that is
// not on the list enters at the start (next) or the end (prev); the list wraps.
function playerTarget(dir) {
  const order = playerOrder();
  if (!order.length) return null;
  const at = order.indexOf(track);
  if (at < 0) return dir > 0 ? order[0] : order[order.length - 1];
  return order[(at + dir + order.length) % order.length];
}

// Manual skip (PREV / NEXT in the header). Works with the player off too — it is
// just "load that track"; the unsaved prompt stays on unless the player already
// warned about this track.
async function playerStep(dir) {
  if (playerSwitching) return;
  const next = playerTarget(dir);
  if (!next) {
    setStatus('player: intro list is empty', true);
    return;
  }
  playerSwitching = true;
  try {
    await window.__strudelPickTrack?.(next, { silent: playerOn });
  } catch (err) {
    setStatus(err.message, true);
  } finally {
    playerSwitching = false;
  }
}

// Called from timelineTick when a track reaches its end. Edits are no reason to
// stop the set: the notice already went out when the edit happened, and
// looping the track back here is exactly the surprise to avoid.
async function playerAdvance() {
  if (!playerOn || playerSwitching) return;
  if (!$('playerWarn')?.hidden) closePlayerWarn(true); // an open notice is not a veto
  stop();
  await playerStep(1);
}

$('playerBtn')?.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  setPlayer(!playerOn).catch((err) => setStatus(err.message, true));
});
$('pwExit')?.addEventListener('click', () => closePlayerWarn(false));
$('pwStay')?.addEventListener('click', () => closePlayerWarn(true));
$('playerWarn')?.addEventListener('click', (e) => {
  if (e.target === $('playerWarn')) closePlayerWarn(playerWarnSafe);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('playerWarn')?.hidden) {
    e.preventDefault();
    closePlayerWarn(playerWarnSafe);
  }
});
$('prevTrack')?.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  playerStep(-1);
});
$('nextTrack')?.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  playerStep(1);
});
if (!playerSupported()) {
  $('playerBtn')?.remove();
  $('prevTrack')?.remove();
  $('nextTrack')?.remove();
}

async function boot() {
  setStatus('loading engine…');
  // Registers Strudel's own first-click unlock listener; our capture handler
  // below is a belt-and-braces resume that also survives stopPropagation.
  wa.initAudioOnFirstClick();
  // Mobile (iOS especially) needs the AudioContext resumed inside the very
  // first trusted gesture. Listen in the capture phase so a button that calls
  // stopPropagation (play) still unlocks audio.
  const unlockAudio = () => {
    try {
      const ac = wa.getAudioContext();
      if (ac.state !== 'running') ac.resume().catch(() => {});
    } catch {}
  };
  for (const ev of ['pointerdown', 'touchstart', 'keydown']) {
    window.addEventListener(ev, unlockAudio, { once: true, capture: true });
  }
  let preloadGesture = false;
  const kickPreload = async () => {
    if (preloadGesture) return;
    preloadGesture = true;
    try {
      await wa.getAudioContext().resume();
    } catch {}
    downloadAllSamples();
  };
  window.addEventListener('pointerdown', kickPreload, { once: true, capture: true });
  window.addEventListener('keydown', kickPreload, { once: true, capture: true });
  mini.miniAllStrings();
  await externalInstruments.loadStored();

  setStatus('reading track…');
  track = await fillTrackSelect();
  const fileSrc = await readTrack(track);
  baseCode = fileSrc;
  const saved = readAutosave(track);
  const savedCode = saved && saved.base === fileSrc ? saved.code : null;
  const rawCode = savedCode && savedCode !== fileSrc ? savedCode : fileSrc;
  code = repairGeneratedRegions(rawCode);
  if (code !== rawCode) writeAutosave(track, code);
  paramSlots = readMods(code);
  lastAutosaveCode = code;
  scenes = scanScenes(code);
  renderScenes();
  showTrackInfo(track, code);
  syncLiveFormDefault(code);

  // like loadModules() in strudel.cc: everything that must be visible in eval
  await core.evalScope(core, mini, tonal, wa, cm, { sliderWithID, slider, akkordMachine, minimalist, birds, sakamoto, windchimes, idmDrummer, baliDrummer, khmerDrummer, koreanDrummer, eweDrummer, thaiDrummer, dnbDrummer, jungleDrummer, dubstep, psy, robots, aliens, insects, inferno, dub, testsignal, hakken, gabber, amon, chopper, morphTable, breaksDrummer, jazzPad, jazzBass, jazzSolo, jazzDrummer, technoRiff, technoPhrase, grids, benjolin, rings, marbles, marblesCv, aetherPads, fm6Synth, drone, darkDrone, granular, glassHat, ghostWood, foleyBed });
  registerInlineViz(); // _pianoroll / _spiral / ... на нашем Pattern.prototype

  const CDN = 'https://strudel.b-cdn.net';
  mirror = new cm.StrudelMirror({
    root: $('root'),
    initialCode: code,
    // autodraw — это цикл отрисовки редактора: он каждый кадр зовёт painter'ы
    // всех паттернов. Нужен для _punchcard/_spiral/_pitchwheel (они копят
    // painter'ы через onPaint). _pianoroll рисует сам, через Pattern.draw.
    autodraw: true,
    drawTime: [-2, 2],
    // не getDrawContext() без аргумента: тот создаёт СВОЙ canvas во весь экран и
    // вставляет первым в body. У нас в разметке есть скрытый #test-canvas —
    // движок находит его и никуда не лезет.
    drawContext: draw.getDrawContext('test-canvas'),
    pattern: core.silence,
    defaultOutput: meteredOutput,
    getTime: wa.getAudioContextCurrentTime,
    transpiler: panelTranspiler,
    prebake: async () => {
      setStatus('samples…');
      // bank like strudel.cc: without uzu-drumkit there is no sh/oh/rim — three
      // tracks then quietly complain "sound not found", audible as empty hats
      await Promise.all([
        wa.registerSynthSounds(),
        // piano and mallets for Minimalist Machine (audio loads on first use)
        wa.samples('https://raw.githubusercontent.com/felixroos/dough-samples/main/piano.json'),
        wa.samples('https://raw.githubusercontent.com/felixroos/dough-samples/main/vcsl.json'),
        wa.samples('github:tidalcycles/dirt-samples'),
        wa.samples(`${CDN}/uzu-drumkit.json`, `${CDN}/uzu-drumkit/`, { tag: 'drum-machines' }),
        wa.samples(`${CDN}/tidal-drum-machines.json`, `${CDN}/tidal-drum-machines/machines/`, {
          tag: 'drum-machines',
        }),
      ]);
      await wa.aliasBank(`${CDN}/tidal-drum-machines-alias.json`);
    },
    // Ctrl+Enter / Ctrl+. are handled by @strudel/codemirror itself and never
    // go through our play()/stop(). Without this the sound starts but the
    // panel stays frozen: no playhead, no automation, no activity lamps.
    onToggle: (on) => {
      playing = !!on;
      $('play')?.classList.toggle('on', playing);
      if (playing) {
        startTimeline();
        startActivity();
      } else {
        stopTimeline();
        stopActivity();
      }
    },
    beforeEval: () => {
      clearBuses();
      const src = mirror?.editor?.state?.doc?.toString();
      if (src) publishTrackHarmony({ core, mini, src });
      initOverrides = src ? computeInitOverrides(src) : new Map();
      if (src) {
        holdBarInitOverride(src, initOverrides);
        syncActivitySource(src);
      }
    },
    onUpdateState: (s) => {
      if (s?.evalError) setStatus(s.evalError.message, true);
    },
    // after any eval (PLAY or Ctrl+Enter) the widgets are rebuilt — so the slider
    // ids are new and the knobs must be rebuilt, otherwise they turn old ids and
    // the sound stops listening
    afterEval: () => {
      if (!mirror) return;
      buildKnobs();
      syncDrawer(editorCode());
      refreshRigEditor();
      refreshPercPanel();
      refreshComposer();
    },
  });

  // StrudelMirror пишет на root ИНЛАЙН-стили:
  //   display:block; background-color: var(--background); font-size: 18px;
  // font-family: monospace
  // Инлайн сильнее любого нашего селектора (кроме !important), и это ровно два
  // наших симптома: фон перекрывал что угодно под редактором, а 18px — тот
  // самый крупный шрифт кода. Снимаем оба руками.
  const rootEl = $('root');
  rootEl.style.backgroundColor = 'transparent';
  rootEl.style.fontSize = '13px';

  // the track itself syncs sliders through window.strudelMirror
  syncDrawer(code);
  window.strudelMirror = mirror;
  window.__mirror = mirror;
  window.__cm = cm;
  startAutosave();
  updateEditedFlag();

  fillThemes();
  requestAnimationFrame(drawSpectrum);
  setStatus('ready — hit PLAY');
  warmSampleNetwork();
  void loadArc(track);
}

let audioReady;
async function play() {
  if (!mirror) return;
  try {
    const ac = wa.getAudioContext();
    if (ac.state !== 'running') await ac.resume();
  } catch {}
  await audioReady;
  if (!eq) buildMasterChain();
  setStatus('starting…');
  stopVizDraws();
  startingPlay = true;
  try {
    await mirror.evaluate();
  } finally {
    startingPlay = false;
  }
  // The engine swallows eval errors: evaluate() resolves and keeps the previous
  // pattern (if any). Without this check the panel goes on to rebuild the mixer
  // from the NEW text against the OLD widgets — values land on wrong knobs.
  const evalError = mirror.repl?.state?.evalError;
  if (evalError) {
    playing = false;
    stopVizDraws();
    $('play')?.classList.remove('on');
    throw evalError;
  }
  playing = true;
  paused = false;
  $('pause')?.classList.remove('on');
  $('play').classList.add('on');
  buildKnobs();
  startTimeline();
  startActivity();
  if (pendingSeek != null) {
    const target = pendingSeek;
    pendingSeek = null;
    setTimeout(() => seekTimeline(target), 300);
  }
  showTrackInfo(track, editorCode());
  setStatus(`${knobs.length} knobs · playing`);
  writeAutosave(track, editorCode());
  updateEditedFlag();
  // Warm the sample cache after the user gesture: loadBuffer needs a running
  // audio context, and the first break/sample should not wait for the network.
  downloadAllSamples();
}

// Stopping the scheduler does not cancel notes it has already started, and a
// drone note can be half a minute long. Fade and drop the drone orbits (their
// reverb and delay included); the engine rebuilds them on the next note.
const DRONE_ORBITS = [7, 8, 9, 10, 11]; // 9-11: Sakamoto Machine
function cutDroneTails() {
  const nodes = masterChain?.controller?.nodes;
  if (!nodes) return;
  for (const id of DRONE_ORBITS) {
    const orbit = nodes[id];
    if (!orbit) continue;
    delete nodes[id];
    const gain = orbit.output.gain;
    const now = masterChain.ctx.currentTime;
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(0, now + 0.25);
    setTimeout(() => orbit.disconnect(), 400);
  }
}

function stop() {
  if (!mirror) return;
  cutDroneTails();
  stopTimeline();
  stopActivity();
  stopVizDraws();
  try { applySfxAutomationAt(null); } catch {}
  mirror.stop();
  playing = false;
  paused = false;
  $('pause')?.classList.remove('on');
  $('play').classList.remove('on');
  setStatus(`${knobs.length} knobs · stopped`);
}

// Pause keeps the pattern and the playhead position: the scheduler clock
// stops, play resumes it instead of re-evaluating.
async function pause() {
  if (!mirror || !playing || paused) return;
  try { await mirror.repl?.scheduler?.pause?.(); } catch {}
  cutDroneTails();
  paused = true;
  $('pause')?.classList.add('on');
  setStatus(`${knobs.length} knobs · paused`);
}

async function resume() {
  if (!mirror || !paused) return;
  try { await mirror.repl?.scheduler?.start?.(); } catch {}
  paused = false;
  $('pause')?.classList.remove('on');
  setStatus(`${knobs.length} knobs · playing`);
}

// Re-evaluate the document without waking the scheduler when the engine is
// stopped or paused. Adding/removing an instrument must never start playback
// from a stopped engine; afterEval still rebuilds knobs and the composer map.
async function evaluatePreservingTransport({ viaPlay = false } = {}) {
  if (!mirror) return;
  if (playing && !paused) {
    if (viaPlay) { await play(); return; }
    await mirror.evaluate();
    const err = mirror.repl?.state?.evalError;
    if (err) throw err;
    return;
  }
  await mirror.evaluate(false);
  const err = mirror.repl?.state?.evalError;
  if (err) throw err;
  updateEditedFlag();
  writeAutosave(track, editorCode());
  setStatus(`${knobs.length} knobs · ${paused ? 'paused' : 'stopped'}`);
}

// A load replaces the document and stops the previous pattern. If the new code
// throws, the old mixer must go too: its anchors point into the old text, so a
// stale drag would rewrite an unrelated number in the new file.
function dropStaleMixer(err) {
  knobs = [];
  render();
  setStatus(err?.message || 'track did not evaluate', true);
}

$('play').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); (paused ? resume() : play()).catch((err) => setStatus(err.message, true)); });
$('pause').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); pause().catch(() => {}); });
$('stop').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); stop(); });

// ── TRACK CODE export/import (same idea as JSON scenes) ──────────
function exportTrack() {
  if (!mirror?.editor) return;
  const code = mirror.editor.state.doc.toString();
  const name = (track.split('/').pop() || 'track.js').replace(/[^\w.-]/g, '_');
  const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setSceneStatus(`track exported: ${name}`);
}

async function importTrack(file) {
  if (!mirror?.editor || !file) return;
  const code = await file.text();
  stop();
  mirror.editor.dispatch({ changes: { from: 0, to: mirror.editor.state.doc.length, insert: code } });
  await mirror.evaluate();
  const evalError = mirror.repl?.state?.evalError;
  if (evalError) {
    dropStaleMixer(evalError);
    return;
  }
  buildKnobs();
  showTrackInfo(track, editorCode());
  setSceneStatus(`track imported: ${file.name}`);
}

$('trackExport')?.addEventListener('click', (e) => { e.preventDefault(); exportTrack(); });
$('trackImport')?.addEventListener('click', (e) => { e.preventDefault(); $('trackFile')?.click(); });
$('trackFile')?.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  importTrack(file).catch((err) => setStatus(err.message, true));
  e.target.value = '';
});
$('track').addEventListener('change', (e) => {
  loadTrack(e.target.value).catch((err) => setStatus(err.message, true));
});

// The intro popup can pick a track before the engine is ready — wait for boot
// and then load it exactly like the header menu does. `opts` goes straight to
// loadTrack (the PLAYER passes `{ silent: true }`).
window.__strudelPickTrack = async (p, opts) => {
  try {
    await audioReady;
  } catch {}
  if (!mirror) return false;
  const sel = $('track');
  if (![...sel.options].some((o) => o.value === p)) {
    const o = document.createElement('option');
    o.value = p;
    o.textContent = trackName(p);
    sel.appendChild(o);
  }
  sel.value = p;
  if (p === track) {
    if (!playing) {
      try { await play(); } catch { /* status is already set */ }
    }
  } else {
    await loadTrack(p, opts);
  }
  return true;
};

// @strudel/codemirror binds exactly `Ctrl-Enter` / `Ctrl-.` (not Mod), so the
// usual Cmd+Enter is silent on a mac. Add Cmd only: Ctrl stays with the editor,
// no double eval.
$('root').addEventListener(
  'keydown',
  (e) => {
    if (!e.metaKey) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      play().catch((err) => setStatus(err.message, true));
    } else if (e.key === '.') {
      e.preventDefault();
      stop();
    }
  },
  true,
);

// ── mobile header menu + copy-code button ────────────────────────
function bindArcBake() {
  const btn = $('arcBake');
  if (!btn) return;
  btn.addEventListener('click', async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!mirror || !track || track.startsWith('untitled')) return;
    btn.disabled = true;
    setStatus('baking arc…');
    try {
      const res = await fetch('/api/arc/bake', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ file: track, code: editorCode() }),
      });
      if (!res.ok) throw new Error((await res.text()) || String(res.status));
      const data = await res.json();
      if (data.changed) {
        mirror.editor.dispatch({ changes: { from: 0, to: mirror.editor.state.doc.length, insert: data.code } });
        updateEditedFlag();
        setStatus(`arc baked (${data.bars} bars) — Ctrl+Enter to apply`);
      } else {
        setStatus('arc already up to date');
      }
    } catch (err) {
      setStatus('arc bake: ' + (err?.message || 'failed'), true);
    } finally {
      btn.disabled = false;
    }
  });
}

function bindVizToggle() {
  const cb = $('vizToggle');
  if (!cb) return;
  cb.checked = vizEnabled;
  document.body.classList.toggle('viz-off', !vizEnabled);
  cb.addEventListener('change', () => {
    vizEnabled = cb.checked;
    document.body.classList.toggle('viz-off', !vizEnabled);
    try { localStorage.setItem('strudex:viz', vizEnabled ? '1' : '0'); } catch {}
    stopVizDraws();
    syncDrawer(editorCode());
  });
}

const TONE_STYLES = new Set(['sliders', 'flat', '3d']);
function applyToneStyle(style) {
  toneStyle = TONE_STYLES.has(style) ? style : 'sliders';
  document.body.dataset.toneStyle = toneStyle;
  for (const r of document.querySelectorAll('#toneMode input[name="toneStyle"]')) {
    r.checked = r.value === toneStyle;
  }
}
function bindToneStyle() {
  const radios = document.querySelectorAll('#toneMode input[name="toneStyle"]');
  let saved = 'sliders';
  try {
    saved = localStorage.getItem('strudex:tone-style') || '';
    if (!TONE_STYLES.has(saved)) saved = localStorage.getItem('strudex:round-knobs') === '1' ? 'flat' : 'sliders';
  } catch {}
  applyToneStyle(saved);
  for (const r of radios) {
    r.addEventListener('change', () => {
      if (!r.checked) return;
      applyToneStyle(r.value);
      try { localStorage.setItem('strudex:tone-style', toneStyle); } catch {}
      render();
    });
  }
  if (toneStyle !== 'sliders') render();
}

function bindFlyoutBar() {
  $('flyoutCollapseAll')?.addEventListener('click', (e) => {
    e.preventDefault();
    collapseAllFlyouts();
  });
  $('flyoutExpandAll')?.addEventListener('click', (e) => {
    e.preventDefault();
    expandAllFlyouts();
  });
}

function bindGrainVizToggle() {
  const cb = $('grainViz');
  if (!cb) return;
  try { grainVizOn = localStorage.getItem('strudex:grain-viz') !== '0'; } catch {}
  cb.checked = grainVizOn;
  cb.addEventListener('change', () => {
    grainVizOn = cb.checked;
    try { localStorage.setItem('strudex:grain-viz', grainVizOn ? '1' : '0'); } catch {}
    render();
  });
  if (!grainVizOn) render();
}

const SLIDER_THEMES = new Set(['lime', 'herb', 'mono', 'colorful']);
function applySliderTheme(theme) {
  const t = SLIDER_THEMES.has(theme) ? theme : 'lime';
  sliderTheme = t;
  document.body.dataset.sliderTheme = t;
  document.body.classList.add('sl-themed');
  for (const b of document.querySelectorAll('#sliderTheme .sl-sw')) {
    b.setAttribute('aria-pressed', String(b.dataset.sliderTheme === t));
  }
}

function bindSliderTheme() {
  let theme = 'lime';
  try { theme = localStorage.getItem('strudex:slider-theme') || 'lime'; } catch {}
  applySliderTheme(theme);
  for (const b of document.querySelectorAll('#sliderTheme .sl-sw')) {
    b.addEventListener('click', () => {
      const wasColorful = sliderTheme === 'colorful';
      applySliderTheme(b.dataset.sliderTheme);
      try { localStorage.setItem('strudex:slider-theme', b.dataset.sliderTheme); } catch {}
      // Colourful is the only theme that regroups rows by kind.
      if (wasColorful || sliderTheme === 'colorful') render();
    });
  }
}

function bindHeaderMenu() {
  const btn = $('menuBtn');
  const headerEl = document.querySelector('header');
  if (!btn || !headerEl) return;
  const setOpen = (open) => {
    headerEl.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
  };
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(!headerEl.classList.contains('menu-open'));
  });
  document.addEventListener('pointerdown', (e) => {
    if (!headerEl.classList.contains('menu-open')) return;
    if ($('hdrMenu')?.contains(e.target) || btn.contains(e.target)) return;
    setOpen(false);
  });
}

// Switches/scenes panel: on a fresh track decide whether it fits expanded.
// If the mixer rows still fit without scrolling, open it; a long mixer keeps
// it collapsed. A manual toggle lasts until the next track load.
let switchPanelAutoToken = 0;
let switchPanelAutoDoneToken = -1;
function fitSwitchPanel(token) {
  if (token !== switchPanelAutoToken) return; // another track has loaded
  if (token === switchPanelAutoDoneToken) return; // already decided for this track
  const panel = $('switchPanel');
  const list = $('mixlist');
  if (!panel || !list || panel.hidden) return; // retry when it becomes visible
  const src = mirror?.editor?.state?.doc?.toString?.() ?? '';
  const ui = src ? scanUI(src) : null;
  if (ui?.switchPanelOpen === true || ui?.switchesOpen === true) {
    panel.open = true; // explicit track setting wins over the fit heuristic
    switchPanelAutoDoneToken = token;
    return;
  }
  panel.open = true; // measure the expanded layout
  const available = list.clientHeight;
  const needed = list.scrollHeight;
  panel.open = needed <= available + 1;
  switchPanelAutoDoneToken = token;
}
function scheduleSwitchPanelAuto(token) {
  requestAnimationFrame(() => fitSwitchPanel(token));
  // row heights depend on the loaded font: re-check once it is ready
  if (document.fonts?.ready) document.fonts.ready.then(() => fitSwitchPanel(token));
  setTimeout(() => fitSwitchPanel(token), 400);
}

function bindCopyCode() {
  const btn = $('copyCode');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    if (!mirror?.editor) return;
    const code = mirror.editor.state.doc.toString();
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = code;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch {}
      ta.remove();
    }
    btn.classList.add('copied');
    setTimeout(() => btn.classList.remove('copied'), 900);
  });
}

function bindNewTrack() {
  $('newTrack')?.addEventListener('click', (e) => {
    e.preventDefault();
    window.__strudelPickTrack?.('/tracks/_selected/new-track.js')
      .catch((err) => setStatus(err.message, true));
  });
  $('newLive')?.addEventListener('click', (e) => {
    e.preventDefault();
    window.__strudelPickTrack?.('/tracks/_selected/new-live.js')
      .catch((err) => setStatus(err.message, true));
  });
}

function windchimesBlock() {
  const params = windchimes?.params || [];
  const lines = ['$: windchimes({', "  name: 'Windchimes',", "  label: 'windchimes.bells',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function idmDrummerBlock() {
  const params = idmDrummer?.params || [];
  const lines = ['$: idmDrummer({', "  label: 'idm.drums',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function baliDrummerBlock() {
  const params = baliDrummer?.params || [];
  const lines = ['$: baliDrummer({', "  label: 'bali.drums',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function khmerDrummerBlock() {
  const params = khmerDrummer?.params || [];
  const lines = ['$: khmerDrummer({', "  label: 'pinpeat.drums',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function koreanDrummerBlock() {
  const params = koreanDrummer?.params || [];
  const lines = ['$: koreanDrummer({', "  label: 'korean.drums',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function eweDrummerBlock() {
  const params = eweDrummer?.params || [];
  const lines = ['$: eweDrummer({', "  label: 'ewe.drums',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function thaiDrummerBlock() {
  const params = thaiDrummer?.params || [];
  const lines = ['$: thaiDrummer({', "  label: 'thai.drums',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function technoRiffBlock() {
  const params = technoRiff?.params || [];
  const sel = technoRiff?.voiceSelector;
  const kits = sel?.kits?.() || [];
  const kit = kits.find((k) => k.id === sel?.defaultVoice) || kits[0];
  const lines = ['$: technoRiff({'];
  if (kit) lines.push(`  voice: '${kit.id}',`);
  lines.push("  label: 'riff.riff',");
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  if (kit) {
    const defaults = voiceDefaultsFromKit(kit);
    lines.push(`  voiceParams: ${formatHelperParams(defaults)},`);
  }
  lines.push('})');
  return lines.join('\n');
}

function technoPhraseBlock() {
  const lines = ['$: technoPhrase({', "  label: 'tphrase.phrase',"];
  for (const p of technoPhrase?.params || []) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function minimalistBlock() {
  const lines = ['$: minimalist({', "  label: 'mini.machine',"];
  for (const p of minimalist?.params || []) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function birdsBlock() {
  const lines = ['$: birds({', "  label: 'birds.main',"];
  for (const p of birds?.params || []) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function gridsBlock() {
  const params = grids?.params || [];
  const lines = ['$: grids({', "  label: 'grids.drums',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function benjolinBlock() {
  const params = benjolin?.params || [];
  const lines = ['$: benjolin({', "  label: 'benjolin.machine',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function ringsBlock() {
  const params = rings?.params || [];
  const lines = ['$: rings({', "  label: 'rings.pluck',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('  // optional CV router: cv: CV or cvBus: \'A\', cvPitch: 0.8, cvMod: 0.5, cvGate: 0.7, cvMode: 0');
  lines.push('})');
  return lines.join('\n');
}

function marblesBlock() {
  const params = marbles?.params || [];
  const lines = ['$: marbles({', "  label: 'marbles.machine',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function granularBlock() {
  const params = granular?.params || [];
  const lines = ['$: granular({', "  label: 'grain.trio',"];
  for (const p of params) {
    const vm = /^(g[123])_src$/.exec(p.key);
    if (vm) lines.push(`  // ${vm[1]}`);
    lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  }
  lines.push('})');
  return lines.join('\n');
}

function dnbDrummerBlock() {
  const params = dnbDrummer?.params || [];
  const lines = ['$: dnbDrummer({', "  label: 'dnb.drums',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function jungleDrummerBlock() {
  const params = jungleDrummer?.params || [];
  const lines = ['$: jungleDrummer({', "  label: 'jungle.drums',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function breaksDrummerBlock() {
  const params = breaksDrummer?.params || [];
  const lines = [
    '// breaks drummer: classic break samples (clean-breaks + Dirt-Samples)',
    "if (typeof samples === 'function') samples('github:yaxu/clean-breaks/main')",
    '$: breaksDrummer({',
    "  label: 'breaks.drums',",
  ];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function robotsBlock() {
  const params = robots?.params || [];
  const lines = ['$: robots({', "  label: 'robots.machine',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function aliensBlock() {
  const lines = ['$: aliens({', "  label: 'aliens.contact',"];
  for (const p of aliens?.params || []) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function insectsBlock() {
  const lines = ['$: insects({', "  label: 'insects.swarm',"];
  for (const p of insects?.params || []) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function infernoBlock() {
  const lines = ['$: inferno({', "  label: 'inferno.gate',"];
  for (const p of inferno?.params || []) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function dubBlock() {
  // mult = dub tempo / track tempo (typed by hand): 0.5, 7 / 12, 2 ...
  const lines = ['$: dub({', "  label: 'dubmachine.machine',", '  mult: 1,'];
  for (const q of dub?.params || []) lines.push(`  ${q.key}: slider(${q.def}, ${q.min}, ${q.max}, ${q.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function testSignalBlock() {
  const lines = ['$: testsignal({', "  label: 'testsignal.machine',"];
  for (const p of testsignal?.params || []) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function dubstepBlock() {
  const params = dubstep?.params || [];
  const lines = ['$: dubstep({', "  label: 'dub.machine',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function psyBlock() {
  const params = psy?.params || [];
  const lines = ['$: psy({', "  label: 'psy.machine',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function morphTableBlock() {
  const params = morphTable?.params || [];
  const lines = ['$: morphTable({', "  label: 'morph.table',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function chopperBlock() {
  const lines = [...AMON_SAMPLES, '$: chopper({', "  label: 'chopper.machine',", "  url: '',", "  sets: '16;0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15',"];
  for (const q of chopper?.params || []) lines.push(`  ${q.key}: slider(${q.def}, ${q.min}, ${q.max}, ${q.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function gabberBlock() {
  const lines = ['setcpm(180 / 4)', '$: gabber({', "  label: 'gabm.machine',"];
  for (const q of gabber?.params || []) lines.push(`  ${q.key}: slider(${q.def}, ${q.min}, ${q.max}, ${q.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function amonBlock() {
  const lines = ['setcpm(92 / 4)', ...AMON_SAMPLES, '$: amon({', "  label: 'amon.machine',"];
  for (const q of amon?.params || []) lines.push(`  ${q.key}: slider(${q.def}, ${q.min}, ${q.max}, ${q.step}),`);
  lines.push('})');
  return lines.join('\n');
}

const AMON_SAMPLES = ["if (typeof samples === 'function') {", "samples({", "    am_kick: ['clubkick/1.wav', 'clubkick/3.wav'],", "    am_crack: ['sn/ST0T0S0.wav', 'sn/ST3T0SA.wav'],", "    am_iron: ['industrial/003_04.wav', 'industrial/005_06.wav', 'industrial/012_13.wav', 'industrial/017_18.wav', 'industrial/008_09.wav'],", "    am_plate: ['metal/000_0.wav', 'metal/003_3.wav', 'metal/006_6.wav'],", "    am_tin: ['can/000_1.wav', 'can/009_5.wav', 'can/004_13.wav'],", "    am_glass: ['glasstap/000_0.wav', 'glasstap/001_1.wav', 'bottle/000_1.wav', 'bottle/005_2.wav'],", "    am_wood: ['east/000_nipon_wood_block.wav', 'rm/RIMA.wav'],", "    am_skin: ['tabla/019_lower1_hit.wav', 'tabla/021_lower3_hit.wav', 'tabla/023_lower5_hit.wav'],", "    am_hard: 'hardkick/VEC1%20BD%20Distortion%2039.wav',", "    am_toms: ['incoming/001_Mattel%20%20Tom%20VHigh.wav', 'incoming/005_Mattel%20Tom%20High.wav', 'incoming/006_Mattel%20Tom%20Low.wav', 'incoming/007_Mattel%20Tom%20VLow.wav'],", "    am_rim: 'drumtraks/008_DT%20Rimshot.wav',", "    am_bit: ['glitch/001_CB.wav', 'glitch/002_FX.wav', 'glitch/003_HH.wav', 'glitch/005_P1.wav', 'glitch/006_P2.wav'],", "    am_slab: ['industrial/000_01.wav', 'industrial/006_07.wav', 'industrial/010_11.wav'],", "    am_bug: ['insect/000_everglades_conehead.wav', 'insect/001_robust_shieldback.wav'],", "    am_gust: ['wind/000_wind1.wav', 'wind/004_wind4.wav'],", "    am_gravel: ['pebbles/90788__kmoon__pebbles-scrape-drag-foot.wav'],", "}, 'https://cdn.jsdelivr.net/gh/tidalcycles/Dirt-Samples@master/')", "samples({", "    am_action: ['sounds/Orange_Krush_-_Action%20%5B2019-03-04%20124551%5D.wav'],", "    am_amen: ['sounds/The_Winstons_-_Amen_Brother%20%5B2019-03-04%20124550%5D.wav'],", "    am_apache: ['sounds/Michael_Viner%27s_Incredible_Bongo_Band_-_Apache_(1)(Fixed-End)%20%5B2019-03-04%20124550%5D.wav'],", "    am_do: ['sounds/Bobby_Byrd_Feat._The_J.B%27s_-_Doin%27_The_Do%20%5B2019-03-04%20124553%5D.wav'],", "    am_eeloil: ['sounds/The_Bamboos_-_Eel_Oil%20%5B2019-03-04%20124549%5D.wav'],", "    am_funkydrummer: ['sounds/James_Brown_-_Funky_Drummer_(2)%20%5B2019-03-04%20124553%5D.wav'],", "    am_impeach: ['sounds/The_Honeydrippers_-_Impeach_The_President%20%5B2019-03-04%20124550%5D.wav'],", "    am_movement: ['sounds/SL_Troopers_-_Movement_(2)%20%5B2019-03-04%20124549%5D.wav'],", "    am_newday: ['sounds/Skull_Snaps_-_Its_A_New_Day%20%5B2019-03-04%20124549%5D.wav'],", "    am_neworleans: ['sounds/Nat_Adderley_-_New_Orleans%20%5B2019-03-04%20124550%5D.wav'],", "    am_riffin: ['sounds/M.c_Duke_-_I%27m_Riffin_(Smokin%27_Beats_Small_Edit)%20%5B2019-03-04%20124552%5D.wav'],", "    am_sport: ['sounds/Lightnin%27_Rod_-_Sport%20%5B2019-03-04%20124552%5D.wav'],", "    am_squib: ['sounds/Tower_Of_Power_-_Squib_Cakes%20%5B2019-03-04%20124552%5D.wav'],", "    am_think: ['sounds/Lyn_Collins_-_Think_(4)%20%5B2019-03-04%20124551%5D.wav'],", "}, 'https://cdn.jsdelivr.net/gh/yaxu/clean-breaks@main/')", "}"];

function hakkenBlock() {
  const params = hakken?.params || [];
  const lines = ["if (typeof samples === 'function') samples('github:tidalcycles/dirt-samples')", '$: hakken({', "  label: 'hkn.machine',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function aetherPadsBlock() {
  const params = aetherPads?.params || [];
  const lines = ['$: aetherPads({', "  label: 'aether.pads',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

const fm6PresetMap = () => ({ ...stockPresetMap(), ...libraryPresetMap(fm6Library) });

function fm6Block(presetName = '') {
  const params = fm6Synth?.params || [];
  const presetMap = fm6PresetMap();
  const values = presetName ? presetMap[presetName] || null : null;
  const lines = ['$: fm6Synth({', "  label: 'fm6.main',"];
  for (const p of params) {
    const v = values && Object.prototype.hasOwnProperty.call(values, p.key) ? values[p.key] : p.def;
    lines.push(`  ${p.key}: slider(${v}, ${p.min}, ${p.max}, ${p.step}),`);
  }
  lines.push('})');
  return lines.join('\n');
}

function droneBlock() {
  const params = drone?.params || [];
  const lines = ['$: drone({', "  label: 'drone.machine',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function sakamotoBlock() {
  const params = sakamoto?.params || [];
  const lines = ['$: sakamoto({', "  label: 'sakamoto.machine',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function akkordMachineBlock() {
  const lines = ['$: akkordMachine({', "  label: 'akkord.machine',"];
  lines.push("  p1: '...1.......1..4....1......1..6..',");
  lines.push("  p2: '..1....1..1........4....4..3....',");
  lines.push("  p3: '1.....1.......4.1.....1...5.....',");
  lines.push("  p4: '....1.......6.......1.......7...',");
  lines.push("  p5: '1..1..1.....4..4....3..3....5...',");
  lines.push("  p6: '...a.......a..d....a.......f..d.',");
  lines.push("  p7: '1...............6...............',");
  lines.push("  p8: '..a...a...c...a...a...a...f...h.',");
  for (const p of akkordMachine.params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function darkDroneBlock() {
  const params = darkDrone?.params || [];
  const lines = ['$: darkDrone({', "  label: 'dark.machine',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function jazzPadBlock() {
  const params = jazzPad?.params || [];
  const lines = ['$: jazzPad({', "  label: 'jazzpad.pad',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function jazzBassBlock() {
  const params = jazzBass?.params || [];
  const lines = ['$: jazzBass({', "  label: 'jazzbass.bass',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function jazzSoloBlock() {
  const params = jazzSolo?.params || [];
  const lines = ['$: jazzSolo({', "  label: 'jazzsolo.solo',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

function jazzDrummerBlock() {
  const params = jazzDrummer?.params || [];
  const lines = ['$: jazzDrummer({', "  label: 'jazzdr.drums',"];
  for (const p of params) lines.push(`  ${p.key}: slider(${p.def}, ${p.min}, ${p.max}, ${p.step}),`);
  lines.push('})');
  return lines.join('\n');
}

const COMPLEX_INSTRUMENTS = {
  windchimes: {
    title: 'Windchimes',
    call: 'windchimes',
    available: () => !!windchimes?.params?.length,
    block: () => windchimesBlock(),
  },
  idmdrummer: {
    title: 'IDM Drummer',
    call: 'idmDrummer',
    available: () => !!idmDrummer?.params?.length,
    block: () => idmDrummerBlock(),
  },
  balidrummer: {
    title: 'Bali Drummer',
    call: 'baliDrummer',
    available: () => !!baliDrummer?.params?.length,
    block: () => baliDrummerBlock(),
  },
  khmerdrummer: {
    title: 'Khmer Drummer',
    call: 'khmerDrummer',
    available: () => !!khmerDrummer?.params?.length,
    block: () => khmerDrummerBlock(),
  },
  koreandrummer: {
    title: 'Korean Drummer',
    call: 'koreanDrummer',
    available: () => !!koreanDrummer?.params?.length,
    block: () => koreanDrummerBlock(),
  },
  ewedrummer: {
    title: 'Ewe Drummer',
    call: 'eweDrummer',
    available: () => !!eweDrummer?.params?.length,
    block: () => eweDrummerBlock(),
  },
  thaidrummer: {
    title: 'Thai Drummer',
    call: 'thaiDrummer',
    available: () => !!thaiDrummer?.params?.length,
    block: () => thaiDrummerBlock(),
  },
  dnbdrummer: {
    title: 'DnB Drummer',
    call: 'dnbDrummer',
    available: () => !!dnbDrummer?.params?.length,
    block: () => dnbDrummerBlock(),
  },
  jungledrummer: {
    title: 'Jungle Drummer',
    call: 'jungleDrummer',
    available: () => !!jungleDrummer?.params?.length,
    block: () => jungleDrummerBlock(),
  },
  breaksdrummer: {
    title: 'Breaks Drummer',
    call: 'breaksDrummer',
    available: () => !!breaksDrummer?.params?.length,
    block: () => breaksDrummerBlock(),
  },
  dubstep: {
    title: 'Dubstep Machine',
    call: 'dubstep',
    available: () => !!dubstep?.params?.length,
    block: () => dubstepBlock(),
  },
  psy: {
    title: 'Psy Machine',
    call: 'psy',
    available: () => !!psy?.params?.length,
    block: () => psyBlock(),
  },
  morphTable: {
    title: 'Morph Table',
    call: 'morphTable',
    available: () => !!morphTable?.params?.length,
    block: () => morphTableBlock(),
  },
  chopper: {
    title: 'Chopper',
    call: 'chopper',
    available: () => !!chopper?.params?.length,
    block: () => chopperBlock(),
  },
  gabber: {
    title: 'Gabber Machine',
    call: 'gabber',
    available: () => !!gabber?.params?.length,
    block: () => gabberBlock(),
  },
  amon: {
    title: 'Amon Machine',
    call: 'amon',
    available: () => !!amon?.params?.length,
    block: () => amonBlock(),
  },
  robots: {
    title: 'Robot Works',
    call: 'robots',
    available: () => !!robots?.params?.length,
    block: () => robotsBlock(),
  },
  aliens: {
    title: 'Alien Contact',
    call: 'aliens',
    available: () => !!aliens?.params?.length,
    block: () => aliensBlock(),
  },
  insects: {
    title: 'Insect Planet',
    call: 'insects',
    available: () => !!insects?.params?.length,
    block: () => insectsBlock(),
  },
  inferno: {
    title: 'Abyss Gate',
    call: 'inferno',
    available: () => !!inferno?.params?.length,
    block: () => infernoBlock(),
  },
  dub: {
    title: 'Dub Machine',
    call: 'dub',
    available: () => !!dub?.params?.length,
    block: () => dubBlock(),
  },
  testsignal: {
    title: 'Test Signal',
    call: 'testsignal',
    available: () => !!testsignal?.params?.length,
    block: () => testSignalBlock(),
  },
  hakken: {
    title: 'Hakken Machine',
    call: 'hakken',
    available: () => !!hakken?.params?.length,
    block: () => hakkenBlock(),
  },
  technoriff: {
    title: 'Techno Riff',
    call: 'technoRiff',
    available: () => !!technoRiff?.params?.length,
    block: () => technoRiffBlock(),
  },
  technophrase: {
    title: 'Techno Phrase',
    call: 'technoPhrase',
    available: () => !!technoPhrase?.params?.length,
    block: () => technoPhraseBlock(),
  },
  minimalist: {
    title: 'Minimalist Machine',
    call: 'minimalist',
    available: () => !!minimalist?.params?.length,
    block: () => minimalistBlock(),
  },
  birds: {
    title: 'Birds',
    call: 'birds',
    available: () => !!birds?.params?.length,
    block: () => birdsBlock(),
  },
  grids: {
    title: 'Grids',
    call: 'grids',
    available: () => !!grids?.params?.length,
    block: () => gridsBlock(),
  },
  benjolin: {
    title: 'Benjolin',
    call: 'benjolin',
    available: () => !!benjolin?.params?.length,
    block: () => benjolinBlock(),
  },
  rings: {
    title: 'Rings',
    call: 'rings',
    available: () => !!rings?.params?.length,
    block: () => ringsBlock(),
  },
  marbles: {
    title: 'Marbles',
    call: 'marbles',
    available: () => !!marbles?.params?.length,
    block: () => marblesBlock(),
  },
  granular: {
    title: 'Granular Trio',
    call: 'granular',
    available: () => !!granular?.params?.length,
    block: () => granularBlock(),
  },
  akkordmachine: {
    title: 'Akkord Machine',
    call: 'akkordMachine',
    available: () => !!akkordMachine?.params?.length,
    block: () => akkordMachineBlock(),
  },
  darkdrone: {
    title: 'Dark Drone',
    call: 'darkDrone',
    available: () => !!darkDrone?.params?.length,
    block: () => darkDroneBlock(),
  },
  drone: {
    title: 'Drone Machine',
    call: 'drone',
    available: () => !!drone?.params?.length,
    block: () => droneBlock(),
  },
  sakamoto: {
    title: 'Sakamoto Machine',
    call: 'sakamoto',
    available: () => !!sakamoto?.params?.length,
    block: () => sakamotoBlock(),
  },
  aetherpads: {
    title: 'Aether Pads',
    call: 'aetherPads',
    available: () => !!aetherPads?.params?.length,
    block: () => aetherPadsBlock(),
  },
  fm6synth: {
    title: 'FM6 Synth',
    call: 'fm6Synth',
    available: () => !!fm6Synth?.params?.length,
    block: (preset) => fm6Block(preset),
    presets: () => Object.keys(fm6PresetMap()),
    presetMap: () => fm6PresetMap(),
  },
  jazzpad: {
    title: 'Jazz Pad',
    call: 'jazzPad',
    available: () => !!jazzPad?.params?.length,
    block: () => jazzPadBlock(),
  },
  jazzbass: {
    title: 'Jazz Bass',
    call: 'jazzBass',
    available: () => !!jazzBass?.params?.length,
    block: () => jazzBassBlock(),
  },
  jazzsolo: {
    title: 'Jazz Solo',
    call: 'jazzSolo',
    available: () => !!jazzSolo?.params?.length,
    block: () => jazzSoloBlock(),
  },
  jazzdrummer: {
    title: 'Jazz Drummer',
    call: 'jazzDrummer',
    available: () => !!jazzDrummer?.params?.length,
    block: () => jazzDrummerBlock(),
  },
};

async function addComplexInstrument(kind, stack = 0, presetName = '') {
  const spec = COMPLEX_INSTRUMENTS[kind];
  if (!spec || !mirror?.editor) return;
  if (!spec.available()) {
    setStatus(`${spec.title} helper is not loaded`, true);
    return;
  }
  const src = mirror.editor.state.doc.toString();
  const hit = new RegExp(`\\b${spec.call}\\s*\\(`).exec(src);
  if (hit) {
    const body = src.slice(hit.index, hit.index + 12000);
    if (!body.includes('slider(')) {
      setStatus(`${spec.title} already present — wrap its options in slider(...) for TONE knobs`);
      return;
    }
    // The instrument is already in the track: a preset picked in this menu
    // loads into its existing sliders instead of being silently dropped.
    const helperSpec = HELPER_INSTRUMENTS[spec.call];
    const presetValues = presetName ? spec.presetMap?.()?.[presetName] : null;
    if (presetValues && helperSpec?.group) {
      const g = helperSpec.group;
      const values = {};
      for (const [k, val] of Object.entries(presetValues)) {
        const target = helperSpec.instFor?.(k) || helperSpec.inst;
        values[`${g}.${target}.${k}`] = val;
      }
      presetSelection.set(`${g}.${helperSpec.presetInst || helperSpec.inst}`, presetName);
      const n = applyValues(values, `preset ${presetName}`);
      setStatus(n ? `${spec.title}: preset ${presetName} loaded (${n} values)` : `${spec.title}: preset ${presetName} matched no knobs`, !n);
      return;
    }
    setStatus(`${spec.title} is already in this track`);
    return;
  }
  const group = HELPER_INSTRUMENTS[spec.call]?.group;
  if (group) stackOfGroup.set(group, clamp(stack, 0, 2));
  if (group && presetName && spec.presetMap?.()?.[presetName]) {
    const hs = HELPER_INSTRUMENTS[spec.call];
    presetSelection.set(`${group}.${hs?.presetInst || hs?.inst}`, presetName);
  }
  const sep = src.length ? (src.endsWith('\n') ? '\n' : '\n\n') : '';
  mirror.editor.dispatch({ changes: { from: src.length, to: src.length, insert: sep + spec.block(presetName) + '\n' } });
  if (group) writeToneLayout();
  await new Promise((r) => setTimeout(r, 0));
  try {
    await evaluatePreservingTransport({ viaPlay: true });
  } catch (err) {
    setStatus(err.message, true);
  }
}

// "×" on a complex-instrument group: cut the helper call out of the code. The
// TONE group, MIXER row and an open flyout disappear on the next evaluation.
function removeComplexInstrument(call, group) {
  const ed = mirror?.editor;
  if (!ed) return;
  const src = ed.state.doc.toString();
  const hit = new RegExp(`\\b${call}\\s*\\(`).exec(src);
  if (!hit) {
    setStatus(`${call} is not in this track`, true);
    return;
  }
  const open = hit.index + hit[0].length - 1;
  const close = callEnd(src, open);
  if (close <= open) {
    setStatus(`could not parse ${call}(`, true);
    return;
  }
  let from = hit.index;
  let to = close + 1;
  const ls = src.lastIndexOf('\n', from - 1) + 1;
  // Whole statement? `$: helper(...)` or `const x = helper(...)`.
  if (/^\s*(\$:\s*)?(const\s+\w+\s*=\s*)?$/.test(src.slice(ls, from))) from = ls;
  // A complex block can be preceded by its own sample loader; leave no bare
  // `if (...) samples(...)` behind, which the transpiler rejects at EOF.
  while (from > 0) {
    const p = src.lastIndexOf('\n', from - 2) + 1;
    const line = src.slice(p, from - 1);
    if (/^\s*(?:if\s*\(\s*typeof\s+samples\s*===\s*['"]function['"]\s*\)\s*)?samples\s*\(/.test(line)) from = p;
    else if (!line.trim()) from = p;
    else break;
  }
  while (to < src.length && /[ \t]/.test(src[to])) to++;
  if (src[to] === ';') to++;
  if (src[to] === '\r') to++;
  if (src[to] === '\n') to++;
  ed.dispatch({ changes: { from, to, insert: '' } });
  stackOfGroup.delete(group);
  for (const arr of stackOrder) {
    const i = arr.indexOf(group);
    if (i >= 0) arr.splice(i, 1);
  }
  writeToneLayout();
  const next = ed.state.doc.toString();
  if (/^\s*\$:/m.test(next)) {
    evaluatePreservingTransport().catch((err) => setStatus(err.message, true));
  } else {
    // Last lane gone: an empty track has no pattern to evaluate, so rebuild
    // the panel straight from the code instead of leaving the old widgets.
    stop();
    buildKnobs();
    render();
  }
  setStatus(`removed ${group}`);
}

// The four ADD buttons in each TONE column share one menu, each showing an
// alphabetised slice of COMPLEX_INSTRUMENTS. "env" holds ambient/environment
// instruments by kind; "module" is the catch-all for everything else that is
// not a drummer, a machine or an env (to be refined later).
const ENV_KINDS = new Set(['robots', 'aliens', 'insects', 'inferno', 'testsignal']);
const COMPLEX_CATEGORIES = {
  module: (kind, title) => !ENV_KINDS.has(kind) && !/drummer|machine/i.test(title),
  drummer: (kind, title) => /drummer/i.test(title),
  machine: (kind, title) => /machine/i.test(title),
  env: (kind) => ENV_KINDS.has(kind),
};

let complexMenu = null;
function closeComplexMenu() {
  if (complexMenu) complexMenu.hidden = true;
}

function openComplexMenu(anchor, stack = 0, cat = 'module') {
  if (!complexMenu) {
    complexMenu = document.createElement('div');
    complexMenu.id = 'addComplexMenu';
    complexMenu.className = 'sfx-menu';
    complexMenu.hidden = true;
    document.body.appendChild(complexMenu);
    document.addEventListener('click', (e) => {
      if (!complexMenu || complexMenu.hidden) return;
      if (complexMenu.contains(e.target) || e.target.closest?.('.add-complex')) return;
      complexMenu.hidden = true;
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeComplexMenu();
    });
  }
  complexMenu.innerHTML = '';
  const matchCat = COMPLEX_CATEGORIES[cat] || COMPLEX_CATEGORIES.module;
  const head = document.createElement('div');
  head.className = 'sfx-menu-head';
  head.textContent = `Add ${cat}`;
  complexMenu.append(head);
  const entries = Object.entries(COMPLEX_INSTRUMENTS)
    .filter(([kind, spec]) => matchCat(kind, spec.title))
    .sort((a, b) => a[1].title.localeCompare(b[1].title, 'en', { sensitivity: 'base' }));
  for (const [kind, spec] of entries) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sfx-menu-item';
    b.dataset.complex = kind;
    b.textContent = `+ ${spec.title}`;
    b.title = spec.available() ? `insert ${spec.title} into the track` : `${spec.title} helper failed to load`;
    b.disabled = !spec.available();
    let presetSel = null;
    if (spec.presets && spec.available()) {
      const names = spec.presets();
      if (names.length) {
        presetSel = document.createElement('select');
        presetSel.className = 'sfx-menu-preset';
        presetSel.title = `pre-fill ${spec.title} from a preset`;
        const def = document.createElement('option');
        def.value = '';
        def.textContent = 'default patch';
        presetSel.appendChild(def);
        for (const name of names) {
          const op = document.createElement('option');
          op.value = name;
          op.textContent = name;
          presetSel.appendChild(op);
        }
        presetSel.addEventListener('click', (e) => e.stopPropagation());
      }
    }
    b.addEventListener('click', () => {
      closeComplexMenu();
      void addComplexInstrument(kind, stack, presetSel?.value || '');
    });
    if (presetSel) {
      const wrap = document.createElement('div');
      wrap.className = 'sfx-menu-row';
      wrap.append(b, presetSel);
      complexMenu.append(wrap);
    } else {
      complexMenu.append(b);
    }
  }
  complexMenu.hidden = false;
  complexMenu.style.left = '0px';
  complexMenu.style.top = '0px';
  const rect = anchor.getBoundingClientRect();
  const w = complexMenu.offsetWidth || 200;
  const left = Math.min(window.innerWidth - w - 8, Math.max(8, rect.left));
  const top = Math.min(window.innerHeight - (complexMenu.offsetHeight || 100) - 8, rect.bottom + 4);
  complexMenu.style.left = `${left}px`;
  complexMenu.style.top = `${top}px`;
}

function bindAddComplex() {
  for (const [id, stack] of [['addComplex', 0], ['addComplex2', 1], ['addComplex3', 2]]) {
    const bar = $(id)?.closest('.add-complex-bar');
    if (!bar) continue;
    for (const btn of bar.querySelectorAll('.add-complex')) {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        if (complexMenu && !complexMenu.hidden) {
          closeComplexMenu();
          return;
        }
        openComplexMenu(btn, stack, btn.dataset.complexCat || 'module');
      });
    }
  }
}

// Bridge for the overlay modules: they drive the editor and audio through
// this object instead of reaching into panel.js internals.
const studioBridge = {
  getCode: () => editorCode(),
  getTrack: () => track,
  getPattern: () => mirror?.repl?.state?.pattern ?? mirror?.state?.pattern,
  getCps: () => mirror?.repl?.scheduler?.cps,
  isPlaying: () => !!playing,
  status: (text, err) => setStatus(text, err),
  stop: () => stop(),
  play: () => play(),
  resetAudio: () => { ctx = null; masterGain = null; analyser = null; eq = null; masterChain = null; },
  ensureAudio: async () => {
    const ac = wa.getAudioContext();
    if (ac.state !== 'running') await ac.resume();
    await audioReady;
    if (!eq) buildMasterChain();
    return masterChain;
  },
  // Offline WAV export: same master chain (EQ + master volume) and the same
  // WASM SFX assignments, rebuilt on the OfflineAudioContext. Awaiting this
  // guarantees SFX modules are instantiated and routed before rendering.
  buildOfflineChain: async (ac, controller) => {
    const numOr = (id, fallback) => {
      const v = Number($(id)?.value);
      return Number.isFinite(v) ? v : fallback;
    };
    const preEq = new GainNode(ac, { gain: 1 });
    const eqIn = new GainNode(ac, { gain: 1 });
    const low = new BiquadFilterNode(ac, { type: 'lowshelf', frequency: 120, gain: numOr('eqLow', 0) });
    const mid = new BiquadFilterNode(ac, { type: 'peaking', frequency: 900, Q: 0.9, gain: numOr('eqMid', 0) });
    const high = new BiquadFilterNode(ac, { type: 'highshelf', frequency: 5000, gain: numOr('eqHigh', 0) });
    const mg = new GainNode(ac, { gain: numOr('out', 0.9) });
    eqIn.connect(low);
    low.connect(mid);
    mid.connect(high);
    high.connect(mg);
    mg.connect(ac.destination);
    const out = controller?.output;
    if (out?.destinationGain) {
      try { out.destinationGain.disconnect(); } catch {}
      out.destinationGain.connect(preEq);
      preEq.connect(eqIn);
    }
    await prepareWasmSfxOffline({ ctx: ac, controller, preEq, eqIn });
  },
  // Per-instrument SFX route haps into a private orbit. Live playback does
  // this in meteredOutput; the offline renderer calls this for each hap.
  transformOfflineHap: (hap, value) => {
    if (!value || typeof value !== 'object') return value;
    try {
      const ids = matchHapInsts(hap);
      if (!ids.length) return value;
      const sfxOrbit = sfxOrbitFor(sfxIdsFor(ids));
      return sfxOrbit == null ? value : { ...value, orbit: sfxOrbit };
    } catch {
      return value;
    }
  },
  setCode: async (src, label) => {
    if (!mirror) throw new Error('engine not ready');
    stop();
    mirror.setCode(String(src));
    // CodeMirror updates its document listener on the next tick.
    await new Promise((r) => setTimeout(r, 0));
    await play();
    if (label) {
      setHeaderTitle(label);
      const tp = $('trackPath');
      if (tp) tp.textContent = label.replace(/\.js$/i, '') + '.js';
    }
    writeAutosave(track, editorCode());
  },
};

const EXTERNAL_COMPLEX = new Map(); // call -> kind in COMPLEX_INSTRUMENTS

function reservedCallName(call) {
  if (BUILTIN_HELPER_CALLS.has(call) || RESERVED_PANEL_CALLS.has(call)) return true;
  for (const mod of [core, mini, tonal, wa, cm]) {
    if (mod && typeof mod === 'object' && call in mod) return true;
  }
  return !EXTERNAL_COMPLEX.has(call) && typeof globalThis[call] !== 'undefined';
}

async function registerExternalInstrument(inst) {
  const { call, fn, title, group, inst: instName } = inst;
  if (reservedCallName(call)) {
    throw new Error(`"${call}" is already a built-in or reserved name — set INSTRUMENT.call to another identifier`);
  }
  await core.evalScope({ [call]: fn });
  const kind = `ext:${call}`;
  HELPER_INSTRUMENTS[call] = {
    group,
    inst: instName,
    labels: { [group]: title, [`${group}.${instName}`]: title },
  };
  externalHelperFactories[call] = fn;
  COMPLEX_INSTRUMENTS[kind] = {
    title,
    call,
    available: () => !!fn?.params?.length,
    block: () => buildExternalInstrumentBlock({
      params: fn.params, call, group, inst: instName,
    }),
  };
  EXTERNAL_COMPLEX.set(call, kind);
  const src = mirror?.editor?.state?.doc?.toString?.() || '';
  if (mirror?.evaluate && new RegExp(`\\b${call}\\s*\\(`).test(src)) {
    await mirror.evaluate().catch((err) => setStatus(err.message, true));
  }
}

async function unregisterExternalInstrument(call) {
  const kind = EXTERNAL_COMPLEX.get(call);
  if (kind) delete COMPLEX_INSTRUMENTS[kind];
  EXTERNAL_COMPLEX.delete(call);
  delete HELPER_INSTRUMENTS[call];
  delete externalHelperFactories[call];
  try {
    await core.evalScope({ [call]: undefined });
  } catch {}
}

const externalInstruments = initExternalInstruments({
  core,
  mini,
  wa,
  register: registerExternalInstrument,
  unregister: unregisterExternalInstrument,
});

initAppMenu();
initPatternLibrary();
initWavExport(studioBridge);
initSavedTracks(studioBridge);
initWasmRack(studioBridge);
initWasmSfx({ wa, core, bridge: studioBridge, getAutomation: () => automation, writeSfx: writeTrackSfx });
initShare(studioBridge);
bindPadKeys();
bindVizToggle();
bindArcBake();
bindToneStyle();
syncRangeFill($('out'));
bindGrainVizToggle();
bindSliderTheme();
bindFlyoutBar();
bindHeaderMenu();
bindCopyCode();
bindNewTrack();
bindAddComplex();
initComposer({
  getGraph: () => {
    const activeGroups = new Set();
    for (const k of knobs) if (Array.isArray(k.path) && k.path[0]) activeGroups.add(k.path[0]);
    const helperByGroup = {};
    for (const [call, spec] of Object.entries(HELPER_INSTRUMENTS)) helperByGroup[spec.group] = call;
    const now = mirror?.repl?.scheduler?.now?.() ?? 0;
    const bar = Math.floor(now);
    // Roles are derived LIVE from knobs on every call — harmonyInfoCache is
    // only rebuilt by render(), which does not run on a harmonyRole change.
    const hInfo = new Map();
    for (const g of activeGroups) {
      const info = harmonyGroupInfo(g);
      if (info) hInfo.set(g, { ...info, status: harmonyStatusText(info) });
    }
    return buildComposerGraph({
      activeGroups,
      helperByGroup,
      harmonyInfo: hInfo,
      busState: {
        Harmony: readActiveHarmony(bar, 'Harmony'),
        HarmonyDirect: readHarmonyLeader('Harmony', bar),
        Jazz: readHarmonyState('Jazz', bar),
      },
    });
  },
  getKey: () => {
    const bar = Math.floor(mirror?.repl?.scheduler?.now?.() ?? 0);
    const src = mirror?.editor?.state?.doc?.toString?.() ?? '';
    const leader = leaderLine(src);
    const explicit = readExplicitKey();
    if (explicit) return { explicit, effective: explicit, source: 'set here', leader };
    const act = readActiveHarmony(bar, 'Harmony');
    if (act && act.key && Number.isFinite(Number(act.key.root))) {
      return { explicit: null, effective: { root: act.key.root, mode: act.key.mode }, source: 'leader', leader };
    }
    const sticky = readStickyKey();
    if (sticky) return { explicit: null, effective: { root: sticky.root, mode: sticky.mode }, source: 'session', leader };
    return { explicit: null, effective: null, source: '', leader };
  },
  onKeyChange: (key) => {
    setExplicitKey(key);
    evaluatePreservingTransport().then(() => refreshComposer(true)).catch((err) => setStatus(err.message, true));
  },
  bindParamTip,
  hideParamTip,
});
// Which phrase constant is playing for an instrument in a section.
// Detects `const pickVar = tlOr('key', …)` and `const LANE = pickVar.pick([PHRASE_A, …])`,
// then maps the LANE name to the section value key (`ACID` → `acid`, `MEL` → `ghost`).
let phraseBars = new Map();
let phrasePicks = [];
let phraseStatics = new Map();
let phraseDerived = [];
const PHRASE_LANE = { acid: 'acid', bass: 'bass', sub: 'sub', mel: 'ghost', ghost: 'ghost', stab: 'stab', pad: 'pad', solo: 'solo' };

function rebuildPhraseMap(src) {
  phraseBars = new Map();
  phrasePicks = [];
  phraseStatics = new Map();
  phraseDerived = [];
  try {
    for (const p of scanPhrases(src)) phraseBars.set(p.name, Math.max(1, p.bars.length));
  } catch {}
  const keys = new Map();
  const rebind = /const\s+(\w+)\s*=\s*[^\n;]*?\b(?:tlOr|tlCurve|sectionValue)\s*\(\s*['"](\w+)['"]/g;
  let m;
  while ((m = rebind.exec(src))) keys.set(m[1], m[2]);
  const repick = /const\s+(\w+)\s*=\s*(\w+)\.pick\s*\(\s*\[([\s\S]*?)\]\s*\)/g;
  while ((m = repick.exec(src))) {
    const key = keys.get(m[2]);
    if (!key) continue;
    const names = [];
    for (const id of m[3].matchAll(/[A-Za-z_$][\w$]*/g)) {
      if (phraseBars.has(id[0]) && !names.includes(id[0])) names.push(id[0]);
    }
    if (names.length) phrasePicks.push({ varName: m[1], key, names });
  }
  // `const STAB = note(STAB_A)` — a phrase that never changes with the section.
  const restat = /const\s+(\w+)\s*=\s*note\s*\(\s*([A-Za-z_$][\w$]*)\s*\)/g;
  while ((m = restat.exec(src))) {
    const lane = PHRASE_LANE[m[1].toLowerCase()];
    if (lane && phraseBars.has(m[2])) phraseStatics.set(lane, m[2]);
  }
  // `const SUB = BASS.ctranspose(-12)` — same phrase line, one octave down.
  const rederive = /const\s+(\w+)\s*=\s*(\w+)\.ctranspose\(\s*-?\d+\s*\)/g;
  while ((m = rederive.exec(src))) {
    const lane = PHRASE_LANE[m[1].toLowerCase()];
    const from = PHRASE_LANE[m[2].toLowerCase()] || m[2].toLowerCase();
    if (lane && from) phraseDerived.push({ lane, from });
  }
}

function phraseMapFor(sec) {
  const out = {};
  for (const pick of phrasePicks) {
    const raw = sec.values?.[pick.key];
    if (raw == null) continue;
    const idx = clamp(Math.round(Number(raw)), 0, pick.names.length - 1);
    const name = pick.names[idx];
    if (!name) continue;
    const bars = phraseBars.get(name) || 1;
    const lane = PHRASE_LANE[pick.varName.toLowerCase()] || pick.varName.toLowerCase();
    out[lane] = {
      name,
      bar: (Math.max(0, sec.at) % bars) + 1,
      key: pick.key,
      names: pick.names,
      index: idx,
    };
  }
  for (const [lane, name] of phraseStatics) {
    if (out[lane]) continue;
    const bars = phraseBars.get(name) || 1;
    out[lane] = { name, bar: (Math.max(0, sec.at) % bars) + 1 };
  }
  for (const d of phraseDerived) {
    if (!out[d.lane] && out[d.from]) {
      out[d.lane] = { name: out[d.from].name, bar: out[d.from].bar };
    }
  }
  return out;
}

// Section values are lane keys (`kick`, `acid`, `riffStage`). Resolve them to
// the instrument's own `name:` and group, so the section popup reads as
// "Drums · Kick ×1" instead of raw keys. Selector keys fall back to the switch
// captions or a humanized key.
const sectionValueLabel = (key) => {
  const knob = knobs.find((k) => k.path.length >= 3 && k.path[k.path.length - 2] === key)
    || knobs.find((k) => k.path.length >= 2 && k.path[k.path.length - 1] === key);
  if (knob) {
    const g = knob.path[0];
    return {
      group: labels[g] || cap(g),
      label: labels[`${g}.${key}`] || cap(key),
      kind: 'instrument',
    };
  }
  if (switchCaps && Object.prototype.hasOwnProperty.call(switchCaps, key)) {
    return { group: 'switches', label: pretty(key), kind: 'switch' };
  }
  return { group: '', label: pretty(key), kind: 'other' };
};

const drumVolControl = (inst) => {
  const k = knobByPath(`${DRUM_GROUP}.${inst}.vol`);
  return k ? {
    min: k.min, max: k.max, step: k.step, value: Number(k.value),
    set: (v) => setKnob(k, v),
  } : null;
};
if (panelFeature('phraseEditor')) {
  initPhraseEditor({
    getMirror: () => mirror,
    status: (t, e) => setStatus(t, e),
    getTrack: () => track,
    isPlaying: () => playing,
    getBpm: () => bpmFromCode(editorCode())?.bpm || 0,
    refreshRig: () => refreshRigEditor(),
    getVol: drumVolControl,
  });
}
if (panelFeature('drumEditor')) {
  initDrumEditor({
    getMirror: () => mirror,
    status: (t, e) => setStatus(t, e),
    getVol: drumVolControl,
  });
}
// Catalog of complex instruments that fit the simple inline-helper shape
// (label + slider options only). Blocks with sample setup / voice objects
// stay legacy ADD COMPLEX INSTRUMENT for now.
function rigModuleCatalog() {
  const out = [];
  for (const [kind, spec] of Object.entries(COMPLEX_INSTRUMENTS)) {
    if (!spec.available()) continue;
    let block = '';
    try { block = spec.block(); } catch { continue; }
    const lines = block.split('\n');
    const start = lines.findIndex((l) => /^\$:\s*\w+\(\{\s*$/.test(l));
    if (start < 0) continue;
    if (lines.slice(0, start).some((l) => l.trim() && !l.trim().startsWith('//'))) continue;
    const call = /^\$:\s*(\w+)\(\{\s*$/.exec(lines[start])[1];
    const params = [];
    let label = '';
    let ok = true;
    for (let i = start + 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (line === '})') break;
      if (!line || line.startsWith('//')) continue;
      let m = /^label:\s*'([^']*)'/.exec(line);
      if (m) { label = m[1]; continue; }
      m = /^([A-Za-z_$][\w$]*):\s*slider\(\s*(-?(?:\d+\.?\d*|\.\d+)),\s*(-?(?:\d+\.?\d*|\.\d+)),\s*(-?(?:\d+\.?\d*|\.\d+)),\s*(-?(?:\d+\.?\d*|\.\d+))\s*\),?$/.exec(line);
      if (m) {
        params.push({
          key: m[1], def: Number(m[2]), min: Number(m[3]), max: Number(m[4]), step: Number(m[5]),
        });
        continue;
      }
      ok = false;
      break;
    }
    if (!ok || !params.length) continue;
    out.push({ kind, call, title: spec.title, label, params });
  }
  return out;
}

if (panelFeature('formEditor')) {
  initRigEditor({
    getMirror: () => mirror,
    status: (t, e) => setStatus(t, e),
    getModuleCatalog: () => rigModuleCatalog(),
    isRunning: () => playing && !paused,
    setTimelineSelection: (i) => {
      if (i === timelineSel) return;
      timelineSel = i;
      renderTimeline();
    },
    getSelectedTimeline: () => timelineSel,
  });
}
// Unified Automation block: the `+ LANE` row for RIG tracks adds lanes to
// RIG.automation through the same yellow-lines editor native tracks use.
$('autoAddTarget')?.addEventListener('change', () => {
  const btn = $('autoAddBtn');
  if (btn) btn.disabled = !$('autoAddTarget')?.value;
});
$('autoAddBtn')?.addEventListener('click', async () => {
  const target = $('autoAddTarget')?.value;
  if (!target) return;
  await addRigAutomationLane(target);
});
if (panelFeature('sectionDetails')) {
  initSectionEditor({
    getTimeline: () => timeline,
    getSelected: () => timelineSel,
    setSelected: (i) => { timelineSel = i; },
    commit: commitTimeline,
    lanes: () => [...new Set(timeline.flatMap((s) => Object.keys(s.values || {})))],
    labelFor: sectionValueLabel,
    phrasesFor: phraseMapFor,
    apply: applyTimeline,
    status: (t, e) => setStatus(t, e),
  });
}
initPercPanel({
  getSource: () => mirror?.editor?.state?.doc?.toString?.() || '',
  getTimeline: () => timeline.map((s) => ({ at: s.at, length: s.length, name: s.name, values: s.values })),
  getKnobs: () => knobs.map((k) => ({
    path: k.path.join('.'),
    value: k.value,
    min: k.min,
    max: k.max,
    step: k.step,
    label: k.label || k.name,
  })),
  getPattern: () => mirror?.repl?.state?.pattern || mirror?.repl?.scheduler?.pattern || null,
  getLabels: () => labels,
  toggleMs: (scope, id, which) => toggleMs(scope, id, which),
  msOn: (scope, id, which) => msIsOn(scope, id, which),
  setKnobPath: (path, value) => {
    const k = knobs.find((x) => x.path.join('.') === path);
    if (k) queueKnob(k, value);
  },
  openLine: (line) => {
    scrollEditorToLine(line);
    mirror?.editor?.focus?.();
  },
});

audioReady = boot().catch((e) => {
  console.error(e);
  setStatus(e.message, true);
});

// A bare base64 fragment is a shared track (track paths use #/tracks/...).
// Load the code but do NOT auto-play: browsers without a user gesture can hang
// on AudioContext.resume(), and play() itself awaits audioReady.
audioReady.then(() => {
  const shared = readSharedCode();
  if (!shared || !mirror) return;
  mirror.setCode(shared);
  setHeaderTitle('shared track');
  const tp = $('trackPath');
  if (tp) tp.textContent = 'shared track.js';
  writeAutosave(track, shared);
  setStatus('shared track loaded — press PLAY');
}).catch(() => {});

// ── LIVE / STATIC layout ─────────────────────────────────────────
function applyCodeWidth(w) {
  const el = $('right');
  if (!el || !(w > 0)) return;
  codeW = clamp(w, 320, window.innerWidth);
  el.style.width = codeW + 'px';
  try { localStorage.setItem('strudex:codeW', String(Math.round(codeW))); } catch {}
}

function applyUiMode(mode, { persist = true, renderNow = true } = {}) {
  uiMode = mode === 'live' ? 'live' : 'static';
  document.documentElement.dataset.uiMode = uiMode;
  const sw = $('uiMode');
  if (sw) {
    sw.setAttribute('aria-checked', uiMode === 'live' ? 'true' : 'false');
    const lab = sw.querySelector('.um-label');
    if (lab) lab.textContent = uiMode === 'live' ? 'LIVE' : 'STATIC';
  }
  if (persist) { try { localStorage.setItem('strudex:uiMode', uiMode); } catch {} }
  if (uiMode === 'live') {
    if (liveSnapshot) {
      stackOrder = liveSnapshot.map((a) => a.slice());
      liveSnapshot = null;
      for (let s = 0; s < 3; s++) for (const g of stackOrder[s]) stackOfGroup.set(g, s);
    }
    applyCodeWidth(codeW);
    if ($('showTensions')) $('showTensions').checked = $('arcStrip')?.classList.contains('force-show') ?? false;
    if ($('showAutomation')) $('showAutomation').checked = $('automation')?.classList.contains('force-show') ?? false;
  } else {
    releaseAllRigLive();
    $('right')?.classList.remove('code-open');
    $('arcStrip')?.classList.remove('force-show');
    $('automation')?.classList.remove('force-show');
    // STATIC has one TONE column: keep the live order, stacks 2 and 3 after 1.
    liveSnapshot = stackOrder.map((a) => a.slice());
    const merged = [...stackOrder[0], ...stackOrder[1], ...stackOrder[2]];
    stackOrder = [merged, [], []];
    for (const g of merged) stackOfGroup.set(g, 0);
  }
  if (renderNow) render();
}

// ── drag & drop of TONE instrument groups ─────────────────────────
let dragGroup = null;
let dropTarget = null; // { stack, before }

function clearDropMarks() {
  document.querySelectorAll('.grp.drop-before, .grp.drop-after')
    .forEach((el) => el.classList.remove('drop-before', 'drop-after'));
  for (const id of ['tonelist', 'tonelist2', 'tonelist3']) $(id)?.classList.remove('drop-end');
}

function bindGroupDrag(gd, gs, g) {
  gs.draggable = true;
  gs.addEventListener('dragstart', (e) => {
    dragGroup = g;
    dropTarget = null;
    gd.classList.add('dragging');
    try {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', g);
    } catch {}
  });
  gs.addEventListener('dragend', () => {
    dragGroup = null;
    dropTarget = null;
    gd.classList.remove('dragging');
    clearDropMarks();
  });
}

function moveGroupTo(g, stack, before) {
  if (before === g) return;
  for (const arr of stackOrder) {
    const i = arr.indexOf(g);
    if (i >= 0) arr.splice(i, 1);
  }
  const arr = stackOrder[stack];
  let idx = arr.length;
  if (before) {
    const b = arr.indexOf(before);
    if (b >= 0) idx = b;
  }
  arr.splice(idx, 0, g);
  stackOfGroup.set(g, stack);
}

function bindToneDrop(list, stack) {
  if (!list) return;
  list.addEventListener('dragover', (e) => {
    if (!dragGroup) return;
    e.preventDefault();
    try { e.dataTransfer.dropEffect = 'move'; } catch {}
    clearDropMarks();
    const target = e.target.closest?.('.grp');
    if (!target) {
      dropTarget = { stack, before: null };
      list.classList.add('drop-end');
      return;
    }
    if (target.dataset.group === dragGroup) {
      dropTarget = { stack, before: dragGroup };
      return;
    }
    const r = target.getBoundingClientRect();
    const after = e.clientY > r.top + r.height / 2;
    target.classList.add(after ? 'drop-after' : 'drop-before');
    dropTarget = {
      stack,
      before: after ? (target.nextElementSibling?.dataset?.group ?? null) : target.dataset.group,
    };
  });
  list.addEventListener('dragleave', (e) => {
    if (!list.contains(e.relatedTarget)) clearDropMarks();
  });
  list.addEventListener('drop', (e) => {
    if (!dragGroup) return;
    e.preventDefault();
    const g = dragGroup;
    const dt = dropTarget || { stack, before: null };
    moveGroupTo(g, dt.stack, dt.before);
    if (uiMode === 'live') writeToneLayout();
    dragGroup = null;
    dropTarget = null;
    clearDropMarks();
    render();
  });
}

bindToneDrop($('tonelist'), 0);
bindToneDrop($('tonelist2'), 1);
bindToneDrop($('tonelist3'), 2);

function applyScreenX2(on, { persist = true } = {}) {
  screenX2 = !!on;
  document.documentElement.dataset.screenX2 = screenX2 ? '2' : '1';
  const sw = $('screenX2');
  if (sw) {
    sw.setAttribute('aria-checked', screenX2 ? 'true' : 'false');
    const lab = sw.querySelector('.um-label');
    if (lab) lab.textContent = screenX2 ? '×2' : '×1';
  }
  if (persist) { try { localStorage.setItem('strudex:screenX2', screenX2 ? '2' : '1'); } catch {} }
}
$('uiMode')?.addEventListener('click', () => applyUiMode(uiMode === 'live' ? 'static' : 'live'));
$('screenX2')?.addEventListener('click', () => applyScreenX2(!screenX2));
applyScreenX2(screenX2, { persist: false });
$('codeBtn')?.addEventListener('click', () => $('right')?.classList.add('code-open'));
$('codeClose')?.addEventListener('click', () => $('right')?.classList.remove('code-open'));
$('showTensions')?.addEventListener('change', (e) => $('arcStrip')?.classList.toggle('force-show', e.target.checked));
$('showAutomation')?.addEventListener('change', (e) => $('automation')?.classList.toggle('force-show', e.target.checked));
$('tlBpm')?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    e.stopPropagation();
    applyTempoInput();
  } else if (e.key === 'Escape') {
    e.currentTarget.blur();
    showTrackInfo(track, editorCode());
  }
});
$('codeResize')?.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const grip = e.currentTarget;
  try { grip.setPointerCapture(e.pointerId); } catch {}
  const move = (ev) => applyCodeWidth(window.innerWidth - ev.clientX);
  const up = () => {
    grip.removeEventListener('pointermove', move);
    grip.removeEventListener('pointerup', up);
    grip.removeEventListener('pointercancel', up);
  };
  grip.addEventListener('pointermove', move);
  grip.addEventListener('pointerup', up);
  grip.addEventListener('pointercancel', up);
});
applyUiMode(uiMode, { persist: false, renderNow: false });

// ── agent API: window.strudex ────────────────────────────────────
// Stable entry points for a browser-driving AI. Documented in /llms.txt.
window.strudex = {
  ready: () => audioReady,
  closeIntro: () => (window.__strudelCloseIntro ? window.__strudelCloseIntro() : true),
  openMenu: (tab) => openAppMenu(tab),
  listTracks: async () => (await (await fetch('/api/tracks')).json()),
  getCode: () => mirror?.editor?.state?.doc?.toString() ?? '',
  setCode: async (code) => {
    if (!mirror) { try { await audioReady; } catch {} }
    if (!mirror) throw new Error('engine not ready');
    const src = String(code);
    mirror.setCode(src);
    try {
      await play();
    } catch (err) {
      stop();
      dropStaleMixer(err);
      throw err;
    }
    showTrackInfo(track, src);
    return true;
  },
  loadTrack: (p) => window.__strudelPickTrack(p),
  newTrack: () => window.__strudelPickTrack('/tracks/_selected/new-track.js'),
  newLive: () => window.__strudelPickTrack('/tracks/_selected/new-live.js'),
  player: {
    on: () => setPlayer(true),
    off: () => setPlayer(false),
    isOn: () => playerOn,
    order: () => playerOrder(),
    next: () => playerStep(1),
    prev: () => playerStep(-1),
  },
  play: () => play(),
  stop: () => stop(),
  getTrack: () => track,
  getStatus: () => $('status')?.textContent ?? '',
};
