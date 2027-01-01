// Build the help pages from Markdown.
//
//   docs/help/official.en.md  -> web/help.html          (public, browser-only, Intro)
//   docs/help/pages/**        -> web/help/<slug>.html   (public module guides)
//   docs/help/internal.en.md  -> web/help-internal.html (source users, unlinked)
//
// Markdown is the single source of truth; shared sections live in
// docs/help/_shared/ and are pulled in with <!-- include: _shared/... -->.
// No dependencies: headings, paragraphs, lists, tables, fenced code, inline
// code, bold, links, blockquotes and ::: class blocks.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const helpDir = path.join(root, 'docs', 'help');
const shell = fs.readFileSync(path.join(helpDir, 'shell.html'), 'utf8');

const PUBLIC_NAV = [
  { slug: 'intro', label: 'Intro', href: '/web/help.html', src: 'official.en.md', dest: 'web/help.html' },
  {
    section: 'OSCILLATORS',
    items: [
      { slug: 'akkord-machine', label: 'Akkord Machine', src: 'pages/instruments/akkord-machine.md', dest: 'web/help/akkord-machine.html' },
      { slug: 'dark-drone', label: 'Dark Drone', src: 'pages/instruments/dark-drone.md', dest: 'web/help/dark-drone.html' },
      { slug: 'sakamoto-machine', label: 'Sakamoto Machine', src: 'pages/instruments/sakamoto-machine.md', dest: 'web/help/sakamoto-machine.html' },
      { slug: 'drone-machine', label: 'Drone Machine', src: 'pages/instruments/drone-machine.md', dest: 'web/help/drone-machine.html' },
      { slug: 'acid-303', label: 'Acid 303', src: 'pages/instruments/acid-303.md' },
      { slug: 'bia-strudel', label: 'BIA · Strudel', src: 'pages/instruments/bia-strudel.md' },
      { slug: 'bia-wasm', label: 'BIA · WASM', src: 'pages/instruments/bia-wasm.md' },
      { slug: 'plaits-strudel', label: 'Plaits · Strudel', src: 'pages/instruments/plaits-strudel.md' },
      { slug: 'plaits-wasm', label: 'Plaits · WASM', src: 'pages/instruments/plaits-wasm.md' },
      { slug: 'braids-strudel', label: 'Braids · Strudel', src: 'pages/instruments/braids-strudel.md' },
      { slug: 'braids-wasm', label: 'Braids · WASM', src: 'pages/instruments/braids-wasm.md' },
      { slug: 'buchla-strudel', label: 'Buchla 259 · Strudel', src: 'pages/instruments/buchla-strudel.md' },
      { slug: 'buchla-wasm', label: 'Buchla 259 · WASM', src: 'pages/instruments/buchla-wasm.md' },
      { slug: 'moog-model-d', label: 'Moog Model D · Strudel', src: 'pages/instruments/moog-model-d.md' },
      { slug: 'moog-model-d-kabel', label: 'Moog Model D · Kabel', src: 'pages/instruments/moog-model-d-kabel.md' },
      { slug: 'cs80-strudel', label: 'CS-80 · Strudel', src: 'pages/instruments/cs80-strudel.md' },
      { slug: 'elements-strudel', label: 'Elements · Strudel', src: 'pages/instruments/elements-strudel.md' },
    ],
  },
  {
    section: 'COMPLEX INSTRUMENTS',
    items: [
      { slug: 'windchimes', label: 'Windchimes', src: 'pages/instruments/windchimes.md' },
      { slug: 'idm-drummer', label: 'IDM Drummer', src: 'pages/instruments/idm-drummer.md' },
      { slug: 'bali-drummer', label: 'Bali Drummer', src: 'pages/instruments/bali-drummer.md' },
      { slug: 'khmer-drummer', label: 'Khmer Drummer', src: 'pages/instruments/khmer-drummer.md' },
      { slug: 'korean-drummer', label: 'Korean Drummer', src: 'pages/instruments/korean-drummer.md' },
      { slug: 'ewe-drummer', label: 'Ewe Drummer', src: 'pages/instruments/ewe-drummer.md' },
      { slug: 'thai-drummer', label: 'Thai Drummer', src: 'pages/instruments/thai-drummer.md' },
      { slug: 'techno-riff', label: 'Techno Riff', src: 'pages/instruments/techno-riff.md' },
      { slug: 'techno-phrase', label: 'Techno Phrase', src: 'pages/instruments/techno-phrase.md' },
      { slug: 'minimalist-machine', label: 'Minimalist Machine', src: 'pages/instruments/minimalist-machine.md' },
      { slug: 'birds', label: 'Birds', src: 'pages/instruments/birds.md' },
      { slug: 'aether-pads', label: 'Aether Pads', src: 'pages/instruments/aether-pads.md' },
      { slug: 'fm6-synth', label: 'FM6 Synth', src: 'pages/instruments/fm6-synth.md' },
      { slug: 'grids', label: 'Grids', src: 'pages/instruments/grids.md' },
      { slug: 'benjolin', label: 'Benjolin', src: 'pages/instruments/benjolin.md' },
      { slug: 'rings', label: 'Rings', src: 'pages/instruments/rings.md' },
      { slug: 'marbles', label: 'Marbles', src: 'pages/instruments/marbles.md' },
      { slug: 'granular', label: 'Granular Trio', src: 'pages/instruments/granular.md' },
      { slug: 'dnb-drummer', label: 'DnB Drummer', src: 'pages/instruments/dnb-drummer.md' },
      { slug: 'jungle-drummer', label: 'Jungle Drummer', src: 'pages/instruments/jungle-drummer.md' },
      { slug: 'dubstep-machine', label: 'Dubstep Machine', src: 'pages/instruments/dubstep-machine.md' },
      { slug: 'psy-machine', label: 'Psy Machine', src: 'pages/instruments/psy-machine.md' },
      { slug: 'hakken-machine', label: 'Hakken Machine', src: 'pages/instruments/hakken-machine.md' },
      { slug: 'gabber-machine-v03', label: 'Gabber Machine', src: 'pages/instruments/gabber-machine-v03.md' },
      { slug: 'morph-table', label: 'Morph Table', src: 'pages/instruments/morph-table.md' },
      { slug: 'breaks-drummer', label: 'Breaks Drummer', src: 'pages/instruments/breaks-drummer.md' },
      { slug: 'robot-works', label: 'Robot Works', src: 'pages/instruments/robot-works.md' },
      { slug: 'alien-contact', label: 'Alien Contact', src: 'pages/instruments/alien-contact.md' },
      { slug: 'insect-planet', label: 'Insect Planet', src: 'pages/instruments/insect-planet.md' },
      { slug: 'abyss-gate', label: 'Abyss Gate', src: 'pages/instruments/abyss-gate.md' },
      { slug: 'test-signal', label: 'Test Signal', src: 'pages/instruments/test-signal.md' },
      { slug: 'jazz-pad', label: 'Jazz Pad', src: 'pages/instruments/jazz-pad.md' },
      { slug: 'jazz-bass', label: 'Jazz Bass', src: 'pages/instruments/jazz-bass.md' },
      { slug: 'jazz-solo', label: 'Jazz Solo', src: 'pages/instruments/jazz-solo.md' },
      { slug: 'jazz-drummer', label: 'Jazz Drummer', src: 'pages/instruments/jazz-drummer.md' },
    ],
  },
  {
    section: 'GUIDES',
    items: [
      { slug: 'external-instruments', label: 'External Instruments', src: 'pages/guides/external-instruments.md' },
      { slug: 'harmony', label: 'Harmony Bus', src: 'pages/guides/harmony.md' },
    ],
  },
  {
    section: 'COMPLEX EFFECTS',
    items: [
      { slug: 'clouds-strudel', label: 'Clouds · Strudel', src: 'pages/effects/clouds-strudel.md' },
      { slug: 'clouds-wasm', label: 'Clouds · WASM (SFX)', src: 'pages/effects/clouds-wasm.md' },
      { slug: 'monsoon-strudel', label: 'Monsoon · Strudel', src: 'pages/effects/monsoon-strudel.md' },
      { slug: 'monsoon-wasm', label: 'Parasites Monsoon · WASM (SFX)', src: 'pages/effects/monsoon-wasm.md' },
      { slug: 'glitch-master', label: 'Glitch Master (SFX)', src: 'pages/effects/glitch-master.md' },
      { slug: 'superverb', label: 'Superverb (SFX)', src: 'pages/effects/superverb.md' },
      { slug: 'shimmer', label: 'Shimmer (SFX)', src: 'pages/effects/shimmer.md' },
      { slug: 'rainbow', label: 'Rainbow (SFX)', src: 'pages/effects/rainbow.md' },
      { slug: 'avalanche', label: 'Avalanche (SFX)', src: 'pages/effects/avalanche.md' },
      { slug: 'phase', label: 'Phase (SFX)', src: 'pages/effects/phase.md' },
      { slug: 'phase12', label: 'Phase 12 (SFX)', src: 'pages/effects/phase12.md' },
      { slug: 'chorus', label: 'Chorus (SFX)', src: 'pages/effects/chorus.md' },
      { slug: 'envelope-filter', label: 'Envelope Filter (SFX)', src: 'pages/effects/envelope-filter.md' },
      { slug: 'filter-bank', label: 'Filter Bank (SFX)', src: 'pages/effects/filter-bank.md' },
      { slug: 'afterneath', label: 'Afterneath (SFX)', src: 'pages/effects/afterneath.md' },
      { slug: 'noise-shredder', label: 'Noise Shredder (SFX)', src: 'pages/effects/noise-shredder.md' },
      { slug: 'data-scar', label: 'Data Scar (SFX)', src: 'pages/effects/data-scar.md' },
    ],
  },
];

const INTERNAL_NAV = [
  { slug: 'internal', label: 'Internal help', href: '/web/help-internal.html' },
  { slug: 'public', label: 'Official help', href: '/web/help.html' },
  {
    section: 'DOCS',
    items: [
      { label: 'WASM plugins & voices', href: '/docs/WASM-PLUGINS.en.md' },
      { label: 'Track rules', href: '/docs/rules.en.md' },
      { label: 'Pitfalls', href: '/docs/pitfalls.en.md' },
      { label: 'AI index', href: '/llms.txt' },
    ],
  },
];

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function inline(s) {
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (_, code) => {
    codes.push('<code>' + esc(code) + '</code>');
    return '\u0000' + (codes.length - 1) + '\u0000';
  });
  s = esc(s);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  s = s.replace(/\u0000(\d+)\u0000/g, (_, n) => codes[Number(n)]);
  return s;
}

function splitRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
}

function isTableStart(lines, i) {
  return /^\s*\|/.test(lines[i] || '') && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1] || '');
}

function isList(line) {
  return /^\s*[-*]\s+/.test(line) || /^\s*\d+\.\s+/.test(line);
}

function isBlockStart(line) {
  return (
    !line.trim() ||
    /^#{1,6}\s/.test(line) ||
    /^\s*```/.test(line) ||
    /^\s*:::/.test(line) ||
    /^\s*>/.test(line) ||
    /^\s*\|/.test(line) ||
    isList(line)
  );
}

function mdToHtml(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) { i++; continue; }

    if (/^\s*```/.test(line)) {
      const code = [];
      i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) code.push(lines[i++]);
      i++;
      out.push('<pre><code>' + esc(code.join('\n')) + '</code></pre>');
      continue;
    }

    const dir = /^\s*:::\s*([\w-]+)\s*$/.exec(line);
    if (dir) {
      const inner = [];
      i++;
      while (i < lines.length && !/^\s*:::\s*$/.test(lines[i])) inner.push(lines[i++]);
      i++;
      out.push('<div class="' + dir[1] + '">' + mdToHtml(inner.join('\n')) + '</div>');
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      i++;
      continue;
    }

    if (isTableStart(lines, i)) {
      const head = splitRow(lines[i]);
      i += 2;
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(splitRow(lines[i++]));
      const th = head.map((c) => `<th>${inline(c)}</th>`).join('');
      const tr = rows.map((r) => '<tr>' + r.map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>').join('');
      out.push(`<table><tr>${th}</tr>${tr}</table>`);
      continue;
    }

    if (isList(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line);
      const items = [];
      while (i < lines.length) {
        if (isList(lines[i])) {
          items.push(inline(lines[i].replace(/^\s*(?:[-*]|\d+\.)\s+/, '')));
          i++;
        } else if (items.length && /^\s+\S/.test(lines[i])) {
          items[items.length - 1] += ' ' + inline(lines[i].trim());
          i++;
        } else break;
      }
      out.push(ordered ? `<ol>${items.map((t) => `<li>${t}</li>`).join('')}</ol>` : `<ul>${items.map((t) => `<li>${t}</li>`).join('')}</ul>`);
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quote = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) quote.push(lines[i++].replace(/^\s*>\s?/, ''));
      out.push('<div class="note">' + mdToHtml(quote.join('\n')) + '</div>');
      continue;
    }

    const para = [];
    while (i < lines.length && !isBlockStart(lines[i])) para.push(lines[i++].trim());
    out.push('<p>' + inline(para.join(' ')) + '</p>');
  }

  return out.join('\n');
}

function expandIncludes(text, depth = 0) {
  if (depth > 8) throw new Error('include depth exceeded');
  return text.replace(/<!--\s*include:\s*([^\s>]+)\s*-->/g, (_, rel) => {
    const abs = path.resolve(helpDir, rel);
    if (!abs.startsWith(helpDir + path.sep)) throw new Error('include outside docs/help: ' + rel);
    return expandIncludes(fs.readFileSync(abs, 'utf8'), depth + 1);
  });
}

function frontMatter(text) {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!m) return { title: 'STRUDEX · Help', body: text };
  const title = (/^title:\s*(.+)$/m.exec(m[1]) || [])[1] || 'STRUDEX · Help';
  return { title: title.trim(), body: text.slice(m[0].length) };
}

function linkFor(item) {
  return item.href || `/web/help/${item.slug}.html`;
}

function navData(nav) {
  return nav.map((entry) =>
    entry.section
      ? {
          section: entry.section,
          items: entry.items.map((item) => ({ label: item.label, href: linkFor(item) })),
        }
      : { label: entry.label, href: linkFor(entry) },
  );
}

// The sidebar is shipped once as shared assets, not baked into every page:
// adding or reordering a link never rewrites the generated HTML pages.
function writeNavAssets() {
  const nav = { public: navData(PUBLIC_NAV), internal: navData(INTERNAL_NAV) };
  const script = `// Generated by tools/build-help.mjs from PUBLIC_NAV / INTERNAL_NAV. Do not edit.
(function () {
  const NAV = ${JSON.stringify(nav, null, 2)};
  const entries = NAV[document.body.dataset.nav || 'public'];
  const aside = document.querySelector('.sidebar');
  if (!aside || !entries) return;
  const here = location.pathname.replace(/\\/+$/, '');
  const addLink = (parent, item) => {
    const a = document.createElement('a');
    a.className = 'nav-link';
    if (item.href && here.endsWith(item.href)) a.classList.add('active');
    a.href = item.href;
    a.textContent = item.label;
    parent.appendChild(a);
  };
  const brand = document.createElement('a');
  brand.className = 'side-brand';
  brand.href = '/web/help.html';
  brand.textContent = 'STRUDEX · Help';
  aside.appendChild(brand);
  for (const entry of entries) {
    if (entry.section) {
      const title = document.createElement('div');
      title.className = 'nav-section';
      title.textContent = entry.section;
      aside.appendChild(title);
      const sub = document.createElement('div');
      sub.className = 'nav-sub';
      for (const item of entry.items) addLink(sub, item);
      aside.appendChild(sub);
    } else {
      addLink(aside, entry);
    }
  }
})();
`;
  fs.writeFileSync(path.join(root, 'web', 'help-nav.js'), script);
  fs.copyFileSync(path.join(helpDir, 'help.css'), path.join(root, 'web', 'help.css'));
  console.log('help: web/help.css + web/help-nav.js');
}

function writePage({ src, dest, title, nav, meta = '', gen = '' }) {
  const raw = expandIncludes(fs.readFileSync(path.join(helpDir, src), 'utf8'));
  const fm = frontMatter(raw);
  const pageTitle = title || fm.title;
  const body = mdToHtml(fm.body);
  const html = shell
    .replaceAll('{{TITLE}}', () => pageTitle)
    .replace('{{META}}', () => meta)
    .replace('{{GEN}}', () => gen)
    .replaceAll('{{NAV}}', () => nav)
    .replace('{{BODY}}', () => body);
  const out = path.join(root, dest);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  console.log('help:', dest, '<-', path.relative(root, path.join(helpDir, src)));
}

writeNavAssets();

// Intro keeps its original URL /web/help.html.
writePage({
  src: 'official.en.md',
  dest: 'web/help.html',
  nav: 'public',
  meta: '',
  gen: '<!-- Generated file. Do not edit. -->\n',
});

// Module guides under /web/help/<slug>.html
for (const entry of PUBLIC_NAV) {
  if (!entry.section) continue;
  for (const item of entry.items) {
    writePage({
      src: item.src,
      dest: `web/help/${item.slug}.html`,
      nav: 'public',
      meta: '',
      gen: '<!-- Generated from docs/help/pages; run npm run build:help after editing. -->\n',
    });
  }
}

// Internal help (unlinked source users / AI page).
writePage({
  src: 'internal.en.md',
  dest: 'web/help-internal.html',
  nav: 'internal',
  meta: '<meta name="robots" content="noindex" />\n',
  gen: '<!-- Generated from docs/help/internal.en.md; run npm run build:help after editing. -->\n',
});
