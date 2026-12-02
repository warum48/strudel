// Share links: the same scheme strudel.cc uses.
// The whole track is base64-encoded into the URL fragment - no server, no DB.
import { core } from '/web/vendor/strudel.js';

const $ = (id) => document.getElementById(id);

export function encodeCode(code) {
  return core.code2hash(String(code));
}

export function decodeCode(hash) {
  return core.hash2code(String(hash).replace(/^#/, ''));
}

export function shareUrl(code) {
  return `${location.origin}${location.pathname}#${encodeCode(code)}`;
}

// Our own track paths also live in the hash (#/tracks/...), so only treat a
// non-path fragment as a shared track.
export function readSharedCode() {
  let hash = '';
  try {
    hash = decodeURIComponent(location.hash.slice(1));
  } catch {
    return null;
  }
  if (!hash || hash.startsWith('/')) return null;
  try {
    const code = decodeCode(hash);
    return typeof code === 'string' && code.trim() ? code : null;
  } catch {
    return null;
  }
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    ta.remove();
    return ok;
  }
}

export function initShare(bridge) {
  const make = $('shareMake');
  const copy = $('shareCopy');
  const out = $('shareUrl');
  const note = $('shareStatus');
  const say = (text, err) => {
    if (note) note.textContent = text;
    bridge?.status?.(text, err);
  };

  make?.addEventListener('click', async () => {
    const code = bridge?.getCode?.() ?? '';
    if (!code.trim()) {
      say('nothing to share - load a track first', true);
      return;
    }
    const url = shareUrl(code);
    if (out) out.value = url;
    const ok = await copyText(url);
    say(ok ? 'link copied to clipboard' : 'link generated - select it and copy manually', !ok);
  });

  copy?.addEventListener('click', async () => {
    const url = out?.value?.trim();
    if (!url) {
      say('generate a link first', true);
      return;
    }
    const ok = await copyText(url);
    say(ok ? 'link copied to clipboard' : 'select the link and copy it manually', !ok);
  });

  out?.addEventListener('focus', () => out.select());
}
