# Help pages

The help pages are generated from Markdown. Edit the `.md` files here, then run:

```bash
npm run build:help
```

| source | output | audience |
|---|---|---|
| `official.en.md` | `web/help.html` | public, browser-only users — Intro page (linked from the app) |
| `pages/instruments/*.md` | `web/help/<slug>.html` | public Complex Instruments guides |
| `pages/effects/*.md` | `web/help/<slug>.html` | public Complex Effects guides |
| `internal.en.md` | `web/help-internal.html` | source users, AI, friends (unlinked) |
| `_shared/*.md` | included into both | common sections |
| `shell.html` | page shell | both outputs |
| `help.css` | `web/help.css` | shared styles |

The sidebar navigation and page list live in `tools/build-help.mjs` (`PUBLIC_NAV`, `INTERNAL_NAV`). The build writes the sidebar data to `web/help-nav.js` and the pages render it client-side, so changing a link only touches the build script and `web/help-nav.js` — existing pages are not rewritten. To add a page, create `docs/help/pages/...`, add an entry to `PUBLIC_NAV`, then rerun the build.

Do not edit the generated HTML or `/web/help-nav.js`. Shared sections are pulled in with:

```md
<!-- include: _shared/transport.md -->
```

The build has no dependencies and supports the subset used here: headings,
paragraphs, lists, tables, fenced code, inline code, bold, links, blockquotes
and `::: class` blocks (`lead`, `note`, `warn`).
