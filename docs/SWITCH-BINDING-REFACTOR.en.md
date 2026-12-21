# Refactor: instrument-owned switches (`switchTargets`)

Status: implementation brief for another agent. Read this file completely, then
work in the order below. Do not redesign the panel; keep the change small.

## Goal

Top-level switches (`const foo = slider(0, 0, N, 1)` + `UI.switches` / legacy
`@switches`) currently always land in the global **Switches** panel under Tone 1.
Some are truly global (`mode`, `harmony`, `song`, `scene`), but many belong to
one instrument card (e.g. `voiceCut` -> `atmos.voice`, `model` -> `braids.br`).

Required result:

1. A switch can be explicitly bound to a TONE instrument card.
2. Bound switches render at the **bottom** of that `details.inst` card, after
   all its parameter rows, inside the card body.
3. Collapsing the instrument collapses its switches; flyout/LIVE/move-between-
   stacks carries them with the card.
4. Unbound switches stay in the existing `#switchPanel` (Tone 1), unchanged.
5. Refactor the complex instruments (highest priority) and clear track cases.

Out of scope: rewriting the audio/pattern code, changing switch slider values,
changing `TIMELINE`/`AUTOMATION` semantics, touching `tracks/external/**` or
`tracks/refs/**`.

> Working tree already contains uncommitted work: TONE M/S buttons, SFX sharing,
> slider themes/fill, and the Bali aggregate-gain fix in `HELPER_INSTRUMENTS`.
> Do not revert or overwrite those changes.

## Manifest API

Support both forms (UI manifest wins; legacy comment is the minimal fallback):

```js
const UI = {
  switches: {
    voiceCut: ['short', 'long', 'full'],
    mode: ['dub', 'strip', 'pressure', 'click'], // stays global
  },
  switchTargets: {
    voiceCut: 'atmos.voice', // exact group.inst path
  },
}
```

Legacy comment for files that still use `// @switches`:

```js
// @switchTargets voiceCut=atmos.voice breakSel=drums.break
```

Target format is always the TONE card key `group.inst` (the same string used in
`details.inst[data-inst]`, e.g. `clouds.cl`, `buchla.p259`, `grain.g1`). Never
use a group name alone. Unparseable/unknown targets fall back to the global
Switches panel so a switch never disappears.

## Panel implementation (`web/panel.js`, `web/index.html`)

1. Add state near `switchCaps` / `timelineSwitches`:
   `let switchTargets = new Map();`
2. Add `scanSwitchTargets(src, ui)`:
   - parse `// @switchTargets key=target ...` (whitespace-separated pairs,
     split on first `=`);
   - merge `ui.switchTargets` entries where value is a string containing `.`.
   - Call it in `buildKnobs()` after `scanSwitchCaps`/UI parsing.
3. In `render()`'s top-level knob branch (`k.path.length === 0` -> `isSwitch(k)`):
   - Keep existing `hasVariants` (`!caps || caps.length >= 2`) and
     `timelineDriven` (`timelineSwitches.has(k.name) && playState() !== 0`)
     gating. Timeline-driven switches stay hidden in SONG/HOLD as today.
   - Existing `UI.voice.switches` behavior stays: inactive voice switches are
     skipped; active voice switches go to `voiceTarget` (`internalSwitches`).
   - Otherwise, if `switchTargets.get(k.name)` exists, put the knob into
     `internalSwitches` under that target key instead of `switches`.
   - If the target card will not render (no group/instrument, only `vol`, or
     filtered out by `voiceFilter`), move its switches back into `switches`
     (global) before `renderSwitches`. Precompute renderable card keys or
     consume leftovers after grouping; never drop a switch.
4. In `renderTone()`:
   - Remove the old `voice-switches` block that currently appends `inner` right
     after `<summary>`.
   - After the instrument's `.rows` body has been built (after all `makeRow`
     calls, including preset select), append:
     ```js
     const inner = internalSwitches.get(key);
     if (inner?.length) {
       const box = document.createElement('div');
       box.className = 'inst-switches';
       for (const k of inner) box.appendChild(buildSwitchBox(k));
       body.appendChild(box);
     }
     ```
   - This applies to both mapped switches and existing `UI.voice.switches`.
5. `buildSwitchBox(k)`: optionally add `box.dataset.switch = k.name;` (useful
   for probes). Keep `setKnob` behavior; `renderSwitches` stays for global
   switches and scenes. `syncSwitchPanel`/`fitSwitchPanel` continue to count
   only `#switches` + `#scenes`.
6. `web/index.html`: replace `.voice-switches` CSS with `.inst-switches`:
   ```css
   .inst-switches {
     display: grid; gap: 5px; padding: 7px 0 2px; margin-top: 4px;
     border-top: 1px solid var(--line);
   }
   ```
   No other layout changes needed; details collapse and flyout already move the
   whole instrument node.
7. Update `docs/PANEL.md` (new manifest field + behavior). Optionally update
   `docs/help/_shared/tone.md`; run `npm run build:help` only if you change help
   markdown.

## Priority 1 — complex instruments (be careful)

### 1a. Helper complex instruments (`web/*.js` + `web/panel.js`)

Audit result: helper option sliders are already mapped to sub-cards by
`HELPER_INSTRUMENTS[*].instFor`; do not disturb working mappings. Preserve the
already-present Bali `gainKeys` / aggregate-gain fix.

One real misplacement must be fixed:

- **TechnoRiff voice selector**: in `initRiffVoiceState()` (`web/panel.js`) the
  virtual select knob is created with path `['riff', 'brain', 'voice']`, so it
  appears in **Riff Brain** while the kit params are in **riff.voice**.
  Change the path to `['riff', 'voice', 'voice']`. Verify the selector renders
  inside the `riff.voice` card (label comes from `labels['riff.voice']`), the
  brain card keeps the brain sliders, and voice switching still works.

Spot-check helper option routing before finishing:
`baliDrummer` style/kotekan/pace -> brain; `khmerDrummer` mode/choan/pace ->
brain; `koreanDrummer` jangdan -> brain; `eweDrummer` style -> brain;
`thaiDrummer` chan -> brain; `dubstep` style/key/scale/oct -> brain, bass
selectors -> bass, kit selectors/muteMode -> kit; `aetherPads` mode/scale ->
harmony, preset -> voice; `gabber` scene -> arrange; `morphTable` bank -> morph,
scale/oct -> seq; `jazz*` form/voicing/follow/half/voice/link -> brain. No
helper has top-level global switches.

### 1b. Standalone instrument demos (`instruments/strudel/**`, `instruments/wasm/**`)

These files define top-level switches that are actually one instrument's
parameters. Add `switchTargets` to their existing `const UI` (preferred), or a
single `// @switchTargets ...` line if they only have legacy `@switches`.

| File(s) | Switch(es) | Target card |
|---|---|---|
| `instruments/strudel/clouds/clouds-module-100.js` | `src`, `mode`, `quality`, `freeze` | `clouds.cl` |
| `instruments/strudel/clouds/clouds-module-100-v2.js` | `mode`, `quality`, `freeze` (`preset` already via `UI.voice` -> `cs80.v`) | `clouds.cl` |
| `instruments/strudel/clouds/monsoon-100.js` | `mode`, `quality`, `freeze` (`preset` already via `UI.voice` -> `cs80.v`) | `monsoon.ms` |
| `instruments/strudel/buchla/buchla-259-100.js` | `mrange`, `mwave`, `shaper` | `buchla.p259` |
| `instruments/wasm/buchla/buchla-259-wasm-100.js` | `mod_track`, `mod_wave`, `lpg_mode` | `buchla.p259` |
| `instruments/strudel/braids/braids-module-100.js` | `model` (v2 already has `UI.voice`) | `braids.br` |
| `instruments/strudel/granular/granular-trio.js` and `granular-trio-animated.js` | `src1`, `rev1`, `gate1`; `src2`, `rev2`, `gate2`; `src3`, `rev3`, `gate3` | `grain.g1`; `grain.g2`; `grain.g3` |
| `instruments/strudel/loquelic/li-duo-138.js` | `droneAlgo`; `leadAlgo` (`song`, `quality` stay global) | `low.li`; `lead.li` |
| `instruments/strudel/bia/bia-duo-138.js` and `bia-duo-138_better_fold.js` | `bassMode`, `bassRange`; `drumMode`, `drumRange` (`song`, `quality` stay global) | `low.bia`; `perc.bia` |
| `instruments/strudel/studies/voice-switch.js` | `voice` (the selector itself; active voice switches already use `UI.voice.switches`) | `lead.voice` |

Already correctly attached via `UI.voice` — leave as-is: `acid-engine*` (`wave`),
`bia-lite*` (`mode`, `range`), `braids-wasm-100` (`model`, `vca_mode`),
`cs80-engine` (`preset`), `elements-engine` (`model`), `plaits-*` (`model` /
`engine`), `vox` (`vowel`), `braids-module-100-v2` (`model`).

## Priority 2 — tracks (`tracks/**`, exclude `external/` and `refs/`)

Inventory: 165 active tracks, 92 with switches, 215 switch controls; roughly
120 are global/multi-layer (`mode` 61, `harmony` 30, `song` 16, `scene` 6,
`variant` 5, ...). Keep those in `#switchPanel`. Bind only switches that clearly
belong to one instrument card; when a switch drives several cards (e.g.
`figure` drives `voices.acid`, `voices.acidTail`, `voices.acid2`), leave it
global or stop and note it.

### 2a. Helper track to refactor first

`tracks/ambient/aether-pads-demo-84.js`: top-level `preset` and `mode` are
passed into `aetherPads({ mode: mode, preset: preset })`. Replace them with
helper option sliders (`mode: slider(2, 0, 4, 1)`,
`preset: slider(1, 0, 6, 1)`) and delete the top-level constants / `@switches`
lines if nothing else uses them. Panel then renders them as selects inside
`aether.harmony` and `aether.voice` automatically; no `switchTargets` needed.

### 2b. Verified local-switch examples

Add `switchTargets` to existing `const UI` (or `// @switchTargets` if the file
uses only legacy `@switches`). Verify with `rg` that the switch variable is
used only in lanes of that card before binding.

| Track | Switch(es) | Target card |
|---|---|---|
| `tracks/bigbeat/08-dissonant-hang-v4.js` | `voiceCut`, `breakSel` | `atmos.voice`, `drums.break` |
| `tracks/bigbeat/01-acid-breaks.js`, `02-acid-breaks-v2.js`, `03-acid-breaks-v3.js` | `breakSel` | `drums.break` (verify group path per file) |
| `tracks/dubstep/dubstep_140.js`, `dubstep_140-v2.js` | `hatMode` | `drums.hats` |
| `tracks/darkwave/01-static-confession.js` | `arpVar`, `leadVar` (`mode` global) | `keys.arp`, `keys.lead` |
| `tracks/trip-hop/02-acid-jazz-v3.js` | `lead`, `vibes` (`mode`/`harmony` global) | `moog.lead`, `keys.vibes` |
| `tracks/ambient/06-acid-haze-v2.js` | `colour` (`figure` spans three acid cards -> global) | `body.halo` |

Then do a focused pass over the remaining active tracks: for each local switch
(`breakSel`, `riff`, `leadVar`, `arpVar`, `bassVar`, `bassmode`, `gritlvl`,
`hatMode`, `grainMode`/`grainSrc` where one card, `acidMode` where one card,
`voxMode`, `lead`, `vibes`, `drum`, `gtr`, `arp`, `bassMode`/`bassRange`,
`drumMode`/`drumRange`, `chopMode`, `pluckVar`, `perc`, `kick`, `char`, etc.),
find the card path and add a mapping. If ambiguous or multi-card, leave it
global. Do not mass-edit blindly.

Production copies: if a source track changed here has a `_selected` copy in
`docs/TRACKS.md` / `AGENTS.md` (`00-jazzy-breaks`, `01-mekong-sunrise`,
`02-bodhi`, `03-cold-rooms`, `04-ein-fest`, `05-bright-road`), port the same
code change to its `_selected` copy; keep curated comments.

## Examples

### Example A — helper track (`tracks/ambient/aether-pads-demo-84.js`)

Before:
```js
// @switches preset=juno,ice,rhodes,glass,strings,tape,air
const preset = slider(1, 0, 6, 1)
// @switches mode=blocks,led,drift,pedal,riff
const mode = slider(2, 0, 4, 1)

$: aetherPads({
  label: 'aether.pads',
  vol: slider(0.7, 0, 1.5, 0.01),
  mode: mode,
  preset: preset,
  // ...
})
```

After (remove the two top-level switches and `@switches` lines):
```js
$: aetherPads({
  label: 'aether.pads',
  vol: slider(0.7, 0, 1.5, 0.01),
  mode: slider(2, 0, 4, 1),
  preset: slider(1, 0, 6, 1),
  // ...
})
```

### Example B — standalone instrument (`instruments/wasm/buchla/buchla-259-wasm-100.js`)

Before:
```js
const UI = {
  switches: {
    mod_track: ['free (Hz)', 'ratio'],
    mod_wave: ['sine', 'triangle', 'square', 'saw'],
    lpg_mode: ['off (drone)', 'vca', 'low pass', 'vca + low pass'],
  },
  scenes: { /* ... */ },
}
```

After:
```js
const UI = {
  switches: {
    mod_track: ['free (Hz)', 'ratio'],
    mod_wave: ['sine', 'triangle', 'square', 'saw'],
    lpg_mode: ['off (drone)', 'vca', 'low pass', 'vca + low pass'],
  },
  switchTargets: {
    mod_track: 'buchla.p259',
    mod_wave: 'buchla.p259',
    lpg_mode: 'buchla.p259',
  },
  scenes: { /* ... */ },
}
```

### Example C — legacy-comment instrument (`instruments/strudel/granular/granular-trio.js`)

Add one line next to the existing `@switches`:
```js
// @switchTargets src1=grain.g1 rev1=grain.g1 gate1=grain.g1 src2=grain.g2 rev2=grain.g2 gate2=grain.g2 src3=grain.g3 rev3=grain.g3 gate3=grain.g3
```
All nine switches then render at the bottom of `grain.g1`, `grain.g2`,
`grain.g3` respectively and collapse with those cards.

## Verification (required)

1. Static: `node --check web/panel.js` and `node --check` on changed helper JS.
2. Tracks/instruments changed: `npm run verify -- <file>` and `npm run arc -- <file>`
   where applicable; ensure no `evalError` and no changed audio/render levels.
   `npm run test:helpers` for helper tests.
3. Headless panel probe (see `docs/agent-browser.en.md` / existing probe pattern):
   - open a track with mapped switch (e.g. `tracks/bigbeat/08-dissonant-hang-v4.js`);
   - assert `details.inst[data-inst="atmos.voice"] .inst-switches [data-switch="voiceCut"]`
     exists, while `#switches` does **not** contain `voiceCut`;
   - assert global `mode` still lives in `#switches`;
   - click a mapped switch -> document `slider(...)` value changes and engine
     `evalError` stays null;
   - collapse the instrument (`details.inst.open = false`) -> switch block is
     hidden inside the card;
   - repeat one check on a standalone instrument with `switchTargets` (e.g.
     `instruments/wasm/buchla/buchla-259-wasm-100.js`) and on TechnoRiff
     (`riff.voice` contains the voice select, not `riff.brain`);
   - no console errors/warnings.
4. Check `git diff` only touches intended files; do not revert existing
   uncommitted changes (TONE M/S, SFX sharing, slider themes, Bali gain fix).
