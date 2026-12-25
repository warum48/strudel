// Ported from strudel.cc: packages/webaudio/webaudio.mjs + util.mjs
// https://codeberg.org/uzu/strudel/src/branch/main/packages/webaudio
// Copyright (C) 2022 Strudel contributors, GNU AGPL v3 or later.
//
// The old renderer in our vendored bundle renders the whole range in one
// graph: slow, and with enough haps it silently drops sounds. The current
// upstream renderer splits the export into 1-cycle chunks by suspending the
// OfflineAudioContext, and follows cps changes. This module is that renderer,
// adapted to the single `wa` / `core` namespace in web/vendor/strudel.js.
import { core, wa } from '/web/vendor/strudel.js';
import { clamp } from '/web/dom.js';

const logger = (...args) => {
  if (typeof core.logger === 'function') core.logger(...args);
  else console.log(...args);
};
const warn = (...args) => {
  if (typeof core.errorLogger === 'function') core.errorLogger(...args);
  else console.warn(...args);
};

const hap2value = (hap) => {
  if (typeof hap.ensureObjectValue === 'function') hap.ensureObjectValue();
  return hap.value;
};

/**
 * @typedef {{ cycle: number, cps: number }} ExportCheckpoint
 */

/** @returns {ExportCheckpoint[]} */
export function getExportCheckpoints(pattern, cps, begin, end, maxCheckpointDuration = Number.MAX_VALUE) {
  const cpsHaps = pattern
    .queryArc(0, end, { _cps: cps })
    .filter((hap) => hap.value.cps !== undefined)
    .sort((a, b) => {
      const aBegin = a.whole.begin.valueOf();
      const bBegin = b.whole.begin.valueOf();
      if (aBegin === bBegin) return a.value.cps - b.value.cps;
      return aBegin - bBegin;
    })
    .map((hap) => ({ cycle: hap.whole.begin.valueOf(), cps: hap.value.cps }));

  cpsHaps.splice(0, 0, { cycle: 0, cps });
  cpsHaps.push({ cycle: end + 1, cps });

  const checkpoints = [];
  for (let i = 0; i < cpsHaps.length - 1; i++) {
    const a = cpsHaps[i];
    const b = cpsHaps[i + 1];
    if (a.cycle === b.cycle || b.cycle < begin) continue;
    let next;
    if (a.cycle <= begin && begin < b.cycle) {
      next = { cycle: begin, cps: a.cps };
      checkpoints.push(next);
    } else if (begin <= a.cycle) {
      next = { cycle: a.cycle, cps: a.cps };
      checkpoints.push(next);
    }
    if (next !== undefined) {
      while (maxCheckpointDuration < Math.min(b.cycle, end) - next.cycle) {
        next = { cycle: next.cycle + maxCheckpointDuration, cps: next.cps };
        checkpoints.push(next);
      }
    }
    if (end <= b.cycle) checkpoints.push({ cycle: end, cps: b.cps });
  }
  return checkpoints;
}

export function calculateContextLength(checkpoints, sampleRate) {
  console.assert(checkpoints.length >= 2, 'checkpoints must contain at least two entries');
  let total = 0;
  for (let i = 0; i < checkpoints.length - 1; i++) {
    const a = checkpoints[i];
    const b = checkpoints[i + 1];
    total += (b.cycle - a.cycle) / a.cps;
  }
  return total * sampleRate;
}

async function scheduleHapsChunk(pattern, chunkStartTime, checkpointA, checkpointB, transformValue = null) {
  // Superdough in ascending onset order: controls like `cut` rely on graph state.
  const haps = pattern
    .queryArc(checkpointA.cycle, checkpointB.cycle, { _cps: checkpointA.cps })
    .filter((hap) => hap.hasOnset())
    .sort((a, b) => a.whole.begin.valueOf() - b.whole.begin.valueOf());

  for (const hap of haps) {
    try {
      const begin = (hap.whole.begin.valueOf() - checkpointA.cycle) / checkpointA.cps + chunkStartTime;
      let value = hap2value(hap);
      if (transformValue) {
        try { value = transformValue(hap, value) ?? value; } catch {}
      }
      await wa.superdough(
        value,
        begin,
        hap.duration / checkpointA.cps,
        checkpointA.cps,
        (hap.whole?.begin.valueOf() - checkpointA.cycle) / checkpointA.cps + chunkStartTime,
      );
    } catch (err) {
      warn(err, 'webaudio');
    }
  }
  return (checkpointB.cycle - checkpointA.cycle) / checkpointA.cps;
}

async function renderWhole(audioContext, pattern, checkpoints, transformValue = null) {
  logger('[webaudio] preloading');
  let seconds = 0;
  for (let i = 0; i < checkpoints.length - 1; i++) {
    seconds += await scheduleHapsChunk(pattern, seconds, checkpoints[i], checkpoints[i + 1], transformValue);
  }
  logger('[webaudio] start rendering');
  return audioContext.startRendering();
}

async function renderInChunks(audioContext, pattern, checkpoints, transformValue = null) {
  let renderPromise;
  const gracePeriod = 1;
  let lastSuspend = 0;
  let seconds = 0;
  logger('[webaudio] start rendering');

  for (let i = 0; i < checkpoints.length - 1; i++) {
    const a = checkpoints[i];
    const b = checkpoints[i + 1];
    logger(`[webaudio] preloading cycles ${a.cycle} - ${b.cycle}`);
    seconds += await scheduleHapsChunk(pattern, seconds, a, b, transformValue);

    const lastChunk = i === checkpoints.length - 2;
    if (lastSuspend < seconds - gracePeriod || lastChunk) {
      if (lastChunk) logger(`[webaudio] rendering seconds ${lastSuspend} - ${seconds}`);
      else logger(`[webaudio] rendering seconds ${lastSuspend} - ${seconds - gracePeriod}`);

      let suspendPromise;
      if (!lastChunk) {
        suspendPromise = audioContext.suspend(seconds - gracePeriod);
        lastSuspend = seconds - gracePeriod;
      }
      if (renderPromise === undefined) renderPromise = audioContext.startRendering();
      else await audioContext.resume();
      if (suspendPromise !== undefined) await suspendPromise;
    }
  }
  logger('[webaudio] finish rendering');
  return renderPromise;
}

function audioBufferToWav(buffer) {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1; // PCM 16-bit, same as upstream default
  const bitDepth = 16;
  const samples = numChannels === 2
    ? interleave(buffer.getChannelData(0), buffer.getChannelData(1))
    : buffer.getChannelData(0);
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;
  const out = new ArrayBuffer(44 + samples.length * bytesPerSample);
  const view = new DataView(out);
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + samples.length * bytesPerSample, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeString(view, 36, 'data');
  view.setUint32(40, samples.length * bytesPerSample, true);
  floatTo16BitPCM(view, 44, samples);
  return out;
}

function interleave(left, right) {
  const result = new Float32Array(left.length + right.length);
  let i = 0;
  let j = 0;
  while (i < result.length) {
    result[i++] = left[j];
    result[i++] = right[j];
    j++;
  }
  return result;
}

function floatTo16BitPCM(view, offset, input) {
  for (let i = 0; i < input.length; i++, offset += 2) {
    const s = clamp(input[i], -1, 1);
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
}

function writeString(view, offset, string) {
  for (let i = 0; i < string.length; i++) view.setUint8(offset + i, string.charCodeAt(i));
}

export async function renderPatternAudio(
  pattern,
  cps,
  begin,
  end,
  sampleRate,
  maxPolyphony,
  multiChannelOrbits,
  downloadName = undefined,
  hooks = {},
) {
  let audioContext = wa.getAudioContext();
  await audioContext.close();

  const checkpoints = getExportCheckpoints(pattern, cps, begin, end, 1);
  const contextLength = calculateContextLength(checkpoints, sampleRate);

  audioContext = new OfflineAudioContext(2, contextLength, sampleRate);
  wa.setAudioContext(audioContext);
  // The controller is created lazily from the CURRENT context. Our vendored
  // bundle does not export SuperdoughAudioController, so null is the portable
  // way to make it pick up this offline context.
  wa.setSuperdoughAudioController(null);
  await wa.initAudio({ maxPolyphony, multiChannelOrbits });

  // Panel master chain (EQ + master volume) and WASM SFX inserts live outside
  // the engine's controller; rebuild them on the offline context so the export
  // matches what is heard live (dry engine output would skip every SFX).
  const transformValue = typeof hooks.transformValue === 'function' ? hooks.transformValue : null;
  if (typeof hooks.buildMasterChain === 'function') {
    try {
      await hooks.buildMasterChain(audioContext, wa.getSuperdoughAudioController());
    } catch (err) {
      warn(err, 'webaudio');
    }
  }

  return (
    audioContext.suspend === undefined
      ? renderWhole(audioContext, pattern, checkpoints, transformValue)
      : renderInChunks(audioContext, pattern, checkpoints, transformValue)
  )
    .then((renderedBuffer) => {
      const blob = new Blob([audioBufferToWav(renderedBuffer)], { type: 'audio/wav' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = downloadName ? `${downloadName}.wav` : `${new Date().toISOString()}.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    })
    .finally(async () => {
      wa.setAudioContext(null);
      wa.setSuperdoughAudioController(null);
      wa.resetGlobalEffects();
    });
}
