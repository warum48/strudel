// Минимальный статический сервер для панели: node tools/serve.mjs [порт]
// Нужен потому, что панель тянет трек через fetch — с file:// браузер это
// запрещает. Ничего кроме чтения файлов из репозитория не делает.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { loadSource, buildRows } from './arc.mjs';
import { parseTimeline, buildArcSvg, detectPhases, stripConductBlock, arcSourceHash, formatConductBlock, upsertArcCode } from './arc-lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const gzipCache = new Map(); // "file:size:mtime:encoding" → compressed bytes
// HOST/PORT для контейнера на VPS: там панель должна слушать 0.0.0.0.
// Локально по умолчанию всё как раньше — 127.0.0.1:8080.
const port = Number(process.argv[2] ?? process.env.PORT ?? 8080);
const host = process.argv[3] ?? process.env.HOST ?? '127.0.0.1';

// Public hosts serve `_selected/` plus every track the intro lists explicitly.
// `web/intro.js` is the single source of truth for the menu: add a `path` there
// and the file becomes fetchable in production, without copying it into
// `_selected/`. Comments are stripped so a commented-out row stays out.
let introTracksCache = { mtimeMs: -1, set: new Set() };
function introTracks() {
  const file = path.join(root, 'web', 'intro.js');
  try {
    const st = fs.statSync(file);
    if (st.mtimeMs !== introTracksCache.mtimeMs) {
      const src = fs
        .readFileSync(file, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '') // block comments
        .replace(/(^|[^:])\/\/[^\n]*/g, '$1'); // line comments (keep https://)
      const set = new Set();
      for (const m of src.matchAll(/path\s*:\s*["'](\/(?:tracks|instruments)\/[^"']+)["']/g)) {
        const p = m[1].split('?')[0].split('#')[0];
        if (p.endsWith('.js')) set.add(p);
      }
      introTracksCache = { mtimeMs: st.mtimeMs, set };
    }
  } catch {
    // no intro -> public stays `_selected/` only
  }
  return introTracksCache.set;
}

// Hidden dev tracks: fetchable on the public host (direct link/testing) but
// never listed in the intro or /api/tracks. Separate file keeps the visible
// menu and the allowlist independent.
let hiddenTracksCache = { mtimeMs: -1, set: new Set() };
function hiddenTracks() {
  const file = path.join(root, 'web', 'hidden-tracks.js');
  try {
    const st = fs.statSync(file);
    if (st.mtimeMs !== hiddenTracksCache.mtimeMs) {
      const src = fs
        .readFileSync(file, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/(^|[^:])\/\/[^\n]*/g, '$1');
      const set = new Set();
      for (const m of src.matchAll(/path\s*:\s*["'](\/(?:tracks|instruments)\/[^"']+)["']/g)) {
        const p = m[1].split('?')[0].split('#')[0];
        if (p.endsWith('.js')) set.add(p);
      }
      hiddenTracksCache = { mtimeMs: st.mtimeMs, set };
    }
  } catch {
    // no hidden list -> nothing extra
  }
  return hiddenTracksCache.set;
}
const publicTrackAllowed = (p) => introTracks().has(p) || hiddenTracks().has(p);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
};

// /api/arc: compute the tension arc for a track file and return SVG. Cached by
// mtime so reloading the same file does not re-evaluate it.
const arcCache = new Map();
async function arcSvgFor(abs) {
  const st = fs.statSync(abs);
  const hit = arcCache.get(abs);
  if (hit && hit.mtimeMs === st.mtimeMs && hit.size === st.size) return hit;
  const baseline = stripConductBlock(fs.readFileSync(abs, 'utf8'));
  const { original, pats } = await loadSource(baseline, path.basename(abs), false);
  if (!pats.length) return { svg: '', timeline: false };
  const { sections, total } = parseTimeline(original);
  // Tracks without TIMELINE still get a curve: analyze a fixed window instead
  // of hiding the strip entirely.
  const bars = total || 64;
  const rows = buildRows(pats, sections, bars);
  const phases = detectPhases(rows, { smoothWindow: 3 });
  const bpm = /setcpm\(\s*([0-9.]+)\s*\/\s*4\s*\)/.exec(original)?.[1];
  const svg = buildArcSvg({
    rows,
    sections,
    phases,
    title: path.basename(abs),
    subtitle: `lanes ${pats.length} · bars ${bars}${bpm ? ` · ~${bpm} BPM` : ''}`,
    smoothWindow: 3,
    width: 1200,
    height: 128,
    compact: true,
  });
  const out = { mtimeMs: st.mtimeMs, size: st.size, svg, timeline: sections.length > 0 };
  arcCache.set(abs, out);
  return out;
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 2_000_000) {
        reject(new Error('body too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); } catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  // new URL(...).pathname, а не split: за прокси браузер вправе прислать
  // absolute-form ("GET http://host/web/x.js HTTP/1.1", RFC 7230 §5.3.2), и
  // path.join(root, 'http://host/web/x.js') давал ENOENT → 404 на живых файлах.
  const url = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  if (process.env.LOG_REQ) console.log(req.method, req.url, req.headers['user-agent']?.slice(0, 30));

  // Localhost gets the full local library; any other host is the public
  // deployment and only exposes the curated `_selected/` set.
  const hostName = String(req.headers.host ?? '')
    .toLowerCase()
    .replace(/:\d+$/, '')
    .replace(/^\[|\]$/g, '');
  const isLocal =
    hostName === '' ||
    hostName === 'localhost' ||
    hostName === '127.0.0.1' ||
    hostName === '0.0.0.0' ||
    hostName === '::1' ||
    hostName.endsWith('.local');

  // Plain-text / LLM clients asking for the root get the single-file context
  // instead of the JavaScript app shell. The HTML also carries a <noscript>
  // block with the same links for clients that only fetch the page.
  if (url === '/' && req.method === 'GET' && !isLocal) {
    const accept = String(req.headers.accept || '');
    const ua = String(req.headers['user-agent'] || '');
    const wantsText = /text\/markdown|text\/plain/i.test(accept) && !/text\/html/i.test(accept);
    const isBot = /bot|crawler|spider|gpt|claude|anthropic|openai|perplexity|cohere|llm/i.test(ua);
    if (wantsText || isBot) {
      const full = path.join(root, 'llms-full.txt');
      if (fs.existsSync(full)) {
        res.writeHead(200, {
          'content-type': 'text/plain; charset=utf-8',
          'cache-control': 'no-store',
        });
        fs.createReadStream(full).pipe(res);
        return;
      }
    }
  }

  // Список треков и инструментов для выпадающего меню в шапке панели. Панель
  // не хранит имён файлов: положил новый .js в tracks/ или instruments/ — он
  // появился в меню.
  if (url === '/api/tracks') {
    const out = [];
    const walk = (dir, prefix, base = '/tracks/') => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        if (e.name.startsWith('.')) continue;
        // Video-derived study material is not part of the curated menu.
        // It stays loadable directly via #/tracks/refs/... on localhost.
        if (e.isDirectory() && prefix === '' && e.name === 'refs') continue;
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p, `${prefix}${e.name}/`, base);
        else if (e.name.endsWith('.js')) out.push(`${base}${prefix}${e.name}`);
      }
    };
    if (isLocal) {
      walk(path.join(root, 'tracks'), '', '/tracks/');
      walk(path.join(root, 'instruments'), '', '/instruments/');
    } else {
      walk(path.join(root, 'tracks', '_selected'), '_selected/', '/tracks/');
      // Everything the intro lists is public too (the intro is the menu).
      for (const p of introTracks()) {
        const abs = path.join(root, p.replace(/^\/+/, ''));
        if (fs.existsSync(abs) && abs.endsWith('.js')) out.push(p);
      }
    }
    out.sort();
    const unique = [...new Set(out)];
    out.length = 0;
    out.push(...unique);
    res.writeHead(200, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    });
    res.end(JSON.stringify(out));
    return;
  }

  // Local reference scripts (git-ignored): loadable/listenable from the panel.
  if (url === '/api/refs') {
    const out = [];
    const base = path.join(root, 'refs', 'strudel');
    let ignored = [];
    try {
      ignored = fs
        .readFileSync(path.join(root, 'refs-ignore.txt'), 'utf8')
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith('#'));
    } catch {}
    const isIgnored = (rel) =>
      ignored.some((l) => rel === l || rel.startsWith(l.endsWith('/') ? l : l + '/') || rel.startsWith(l));
    const walk = (dir) => {
      if (!fs.existsSync(dir)) return;
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        if (e.name.startsWith('.')) continue;
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.(js|strudel|mjs)$/.test(e.name)) {
          const rel = path.relative(root, p).split(path.sep).join('/');
          if (!isIgnored(rel)) out.push('/' + rel);
        }
      }
    };
    walk(base);
    out.sort();
    res.writeHead(200, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    });
    res.end(JSON.stringify(out));
    return;
  }

  // Tension arc SVG for the panel strip (see docs/tension-arc.en.md).
  if (url === '/api/arc') {
    try {
      const file = new URL(req.url ?? '/', 'http://localhost').searchParams.get('file') || '';
      const relTrack = decodeURIComponent(file).replace(/^\/+/, '');
      const abs = path.resolve(root, relTrack);
      const tracksRoot = path.join(root, 'tracks');
      const selectedRoot = path.join(tracksRoot, '_selected');
      const inTracks = abs.startsWith(tracksRoot + path.sep) && abs.endsWith('.js');
      const introOk = publicTrackAllowed('/' + relTrack.replace(/\\/g, '/'));
      const allowed = isLocal || abs.startsWith(selectedRoot + path.sep) || introOk;
      if (!inTracks || !allowed || !fs.existsSync(abs)) {
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }).end('no track');
        return;
      }
      const arc = await arcSvgFor(abs);
      if (!arc.svg) {
        res.writeHead(204, { 'cache-control': 'no-store' }).end();
        return;
      }
      res.writeHead(200, {
        'content-type': 'image/svg+xml; charset=utf-8',
        'cache-control': 'no-store',
        'x-arc-timeline': arc.timeline ? '1' : '0',
        'x-arc-bake': isLocal ? '1' : '0',
      });
      res.end(arc.svg);
    } catch (e) {
      res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }).end('arc failed: ' + e.message);
    }
    return;
  }

  // Bake A/I into a portable, marked CONDUCT block. The request carries the
  // current editor code, so unsaved edits are included. Local panel only.
  if (url === '/api/arc/bake' && req.method === 'POST') {
    if (!isLocal) {
      res.writeHead(403, { 'cache-control': 'no-store' }).end('local only');
      return;
    }
    try {
      const data = await readJson(req);
      const relTrack = String(data.file || '').replace(/^\/+/, '');
      const abs = path.resolve(root, relTrack);
      const tracksRoot = path.join(root, 'tracks');
      if (!abs.startsWith(tracksRoot + path.sep) || !abs.endsWith('.js') || !fs.existsSync(abs)) {
        res.writeHead(400, { 'cache-control': 'no-store' }).end('no track');
        return;
      }
      const code = String(data.code || '');
      const baseline = stripConductBlock(code);
      const { original, pats } = await loadSource(baseline, path.basename(abs), false);
      const { sections, total } = parseTimeline(original);
      if (!sections.length) {
        res.writeHead(400, { 'cache-control': 'no-store' }).end('bake needs a TIMELINE');
        return;
      }
      const rows = buildRows(pats, sections, total);
      const hash = arcSourceHash(baseline);
      const block = formatConductBlock(rows, hash);
      const next = upsertArcCode(code, block);
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      res.end(JSON.stringify({ code: next, hash, bars: total, lanes: pats.length, changed: next !== code }));
      return;
    } catch (e) {
      res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }).end('bake failed: ' + e.message);
      return;
    }
  }

  let rel = url === '/' ? '/web/index.html' : url;
  // Public hosts can read `_selected/` plus every track listed in the intro.
  // The rest of the local library stays on the box, unreachable from the internet.
  if (
    !isLocal &&
    rel.startsWith('/tracks/') &&
    !rel.startsWith('/tracks/_selected/') &&
    !publicTrackAllowed(rel)
  ) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }).end('нет файла: ' + rel);
    return;
  }
  const full = path.join(root, rel);
  // никакого выхода за пределы репозитория
  if (!full.startsWith(root)) {
    res.writeHead(403, { 'cache-control': 'no-store' }).end('forbidden');
    return;
  }
  const ext = path.extname(full).toLowerCase();
  const isText = /\.(js|mjs|css|html|json|svg|txt|md)$/.test(ext);
  const notFound = () => {
    if (process.env.LOG_REQ) console.log('404', rel);
    // no-store обязателен и здесь: без него браузер кеширует 404 по эвристике
    // и файл, появившийся после редеплоя, остаётся «отсутствующим» до сброса кеша.
    res
      .writeHead(404, {
        'content-type': 'text/plain; charset=utf-8',
        'cache-control': 'no-store',
      })
      .end('нет файла: ' + rel);
  };
  fs.stat(full, (statErr, st) => {
    if (statErr) return notFound();
    const etag = `"${st.size}-${Math.floor(st.mtimeMs)}"`;
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, { etag, 'cache-control': 'no-cache' }).end();
      return;
    }
    fs.readFile(full, (err, buf) => {
      if (err) return notFound();
      const headers = {
        'content-type': MIME[ext] ?? 'application/octet-stream',
        // Cache but always revalidate: a redeploy changes mtime/size and the
        // ETag, so no stale file can survive, while repeat loads are fast 304s.
        'cache-control': 'no-cache',
        etag,
        'last-modified': st.mtime.toUTCString(),
        vary: 'Accept-Encoding',
      };
      let out = buf;
      if (isText && buf.length > 1024) {
        const ae = String(req.headers['accept-encoding'] || '');
        const encoding = /\bbr\b/.test(ae) ? 'br' : /\bgzip\b/.test(ae) ? 'gzip' : '';
        if (encoding) {
          const key = `${full}:${st.size}:${Math.floor(st.mtimeMs)}:${encoding}`;
          let cached = gzipCache.get(key);
          if (!cached) {
            cached = encoding === 'br' ? zlib.brotliCompressSync(buf) : zlib.gzipSync(buf);
            if (gzipCache.size > 300) gzipCache.clear();
            gzipCache.set(key, cached);
          }
          out = cached;
          headers['content-encoding'] = encoding;
        }
      }
      headers['content-length'] = out.length;
      res.writeHead(200, headers);
      res.end(out);
    });
  });
});

server.listen(port, host, () => {
  console.log(`панель: http://${host}:${port}/`);
});
