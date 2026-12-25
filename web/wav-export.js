// UI for WAV export. The renderer itself is a port of the current strudel.cc
// implementation (chunked offline rendering) in web/wav-render.js.
import { wa } from '/web/vendor/strudel.js';
import { renderPatternAudio } from '/web/wav-render.js';

import { $ } from '/web/dom.js';
const num = (id, fallback) => {
  const v = Number($(id)?.value);
  return Number.isFinite(v) ? v : fallback;
};

let busy = false;

function setBusy(on) {
  busy = on;
  const run = $('wavRun');
  if (run) {
    run.disabled = on;
    run.textContent = on ? 'RENDERING…' : 'EXPORT TO WAV';
  }
}

function fallbackCps(bridge) {
  const bpm = Number(/const\s+BPM\s*=\s*(\d+(?:\.\d+)?)/.exec(bridge?.getCode?.() ?? '')?.[1]);
  return bpm > 0 ? bpm / 4 / 60 : 0.5;
}

export async function exportWav(bridge) {
  if (busy) return;
  const pattern = bridge?.getPattern?.();
  if (!pattern) {
    bridge?.status?.('nothing to export - press PLAY first', true);
    return;
  }
  const begin = Math.max(0, num('wavStart', 0));
  const end = Math.max(begin + 0.25, num('wavEnd', begin + 1));
  const sampleRate = Math.max(8000, num('wavRate', 48000));
  const polyphony = Math.max(1, Math.round(num('wavPoly', 1024)));
  const multi = !!$('wavMulti')?.checked;
  const rawName = ($('wavName')?.value ?? '').trim();
  const name = rawName.replace(/[^\w.-]+/g, '_') || undefined;
  const cps = Number(bridge?.getCps?.()) || fallbackCps(bridge);

  const wasPlaying = !!bridge?.isPlaying?.();
  if (wasPlaying) bridge.stop?.();
  setBusy(true);
  let timer = null;
  const progress = $('wavProgress');
  const say = progress ? (t) => { progress.textContent = t; } : () => {};
  say(`rendering ${end - begin} cycle(s)…`);

  try {
    const render = renderPatternAudio(pattern, cps, begin, end, sampleRate, polyphony, multi, name, {
      buildMasterChain: bridge?.buildOfflineChain,
      transformValue: bridge?.transformOfflineHap,
    });
    timer = setInterval(() => {
      try {
        const ac = wa.getAudioContext();
        if (ac instanceof OfflineAudioContext) {
          say(`rendering ${ac.currentTime.toFixed(1)} / ${(ac.length / sampleRate).toFixed(1)} s…`);
        }
      } catch {}
    }, 100);
    await render;
    say(`exported ${name ?? 'track'}.wav`);
    bridge?.status?.(`wav exported: ${name ?? 'track'}.wav`);
  } catch (err) {
    say(`export failed: ${err?.message ?? err}`);
    bridge?.status?.(`wav export failed: ${err?.message ?? err}`, true);
  } finally {
    if (timer) clearInterval(timer);
    // renderPatternAudio closes the live context and resets the engine's
    // context to null. Rebuild worklets and our master EQ before playing again.
    try { await wa.initAudio(); } catch {}
    bridge?.resetAudio?.();
    setBusy(false);
    if (wasPlaying) {
      try { await bridge.play?.(); } catch {}
    }
  }
}

export function initWavExport(bridge) {
  $('wavRun')?.addEventListener('click', (e) => {
    e.preventDefault();
    exportWav(bridge).catch((err) => bridge?.status?.(err?.message ?? String(err), true));
  });
  $('wavName')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); $('wavRun')?.click(); }
  });
}
