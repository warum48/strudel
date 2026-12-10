// Build the two help pages from Markdown.
//
//   docs/help/official.en.md  -> web/help.html          (public, browser-only)
//   docs/help/internal.en.md  -> web/help-internal.html (source users, unlinked)
//
// Markdown is the single source of truth; shared sections live in
// docs/help/_shared/ and are pulled in with:
//
//   <!-- include: _shared/transport.md -->
//
// No dependencies: the converter covers the subset used by the help pages
// (headings, paragraphs, lists, tables, fenced code, inline code, bold, links,
// blockquotes and ::: class blocks).
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const helpDir = path.join(root, 'docs', 'help');
const shell = fs.readFileSync(path.join(helpDir, 'shell.html'), 'utf8');

const sources = [
  ['official.en.md', 'web/help.html', '', '<!-- Generated file. Do not edit. -->\n'],
  [
    'internal.en.md',
    'web/help-internal.html',
    '<meta name="robots" content="noindex" />\n',
    '<!-- Generated from docs/help/internal.en.md; run npm run build:help after editing. -->\n',
  ],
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
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isTableStart(lines, i) {
  return (
    /^\s*\|/.test(lines[i] || '') &&
    /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1] || '')
  );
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

    if (!line.trim()) {
      i++;
      continue;
    }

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
      const tr = rows
        .map((r) => '<tr>' + r.map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>')
        .join('');
      out.push(`<table><tr>${th}</tr>${tr}</table>`);
      continue;
    }

    if (isList(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line);
      const items = [];
      while (i < lines.length) {
        if (isList(lines[i])) {
          const text = lines[i].replace(/^\s*(?:[-*]|\d+\.)\s+/, '');
          items.push(inline(text));
          i++;
        } else if (items.length && /^\s+\S/.test(lines[i])) {
          items[items.length - 1] += ' ' + inline(lines[i].trim());
          i++;
        } else {
          break;
        }
      }
      out.push(ordered ? `<ol>${items.map((t) => `<li>${t}</li>`).join('')}</ol>` : `<ul>${items.map((t) => `<li>${t}</li>`).join('')}</ul>`);
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quote = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        quote.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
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

for (const [src, dest, meta, gen] of sources) {
  const raw = expandIncludes(fs.readFileSync(path.join(helpDir, src), 'utf8'));
  const { title, body } = frontMatter(raw);
  const html = shell
    .replaceAll('{{TITLE}}', () => title)
    .replace('{{META}}', () => meta).replace('{{GEN}}', () => gen)
    .replace('{{BODY}}', () => mdToHtml(body));
  const out = path.join(root, dest);
  fs.writeFileSync(out, html);
  console.log('help:', dest, '<-', path.relative(root, path.join(helpDir, src)));
}
