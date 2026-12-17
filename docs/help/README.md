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

The sidebar navigation and page list live in `tools/build-help.mjs` (`PUBLIC_NAV`). Add a page file in `docs/help/pages/...` and an entry there, then rerun the build.
| `_shared/*.md` | included into both | common sections |
| `shell.html` | page shell and styles | both outputs |

Do not edit the generated HTML. Shared sections are pulled in with:

```md
<!-- include: _shared/transport.md -->
```

The build has no dependencies and supports the subset used here: headings,
paragraphs, lists, tables, fenced code, inline code, bold, links, blockquotes
and `::: class` blocks (`lead`, `note`, `warn`).
