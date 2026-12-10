# Help pages

The help pages are generated from Markdown. Edit the `.md` files here, then run:

```bash
npm run build:help
```

| source | output | audience |
|---|---|---|
| `official.en.md` | `web/help.html` | public, browser-only users (linked from the app) |
| `internal.en.md` | `web/help-internal.html` | source users, AI, friends (unlinked) |
| `_shared/*.md` | included into both | common sections |
| `shell.html` | page shell and styles | both outputs |

Do not edit the generated HTML. Shared sections are pulled in with:

```md
<!-- include: _shared/transport.md -->
```

The build has no dependencies and supports the subset used here: headings,
paragraphs, lists, tables, fenced code, inline code, bold, links, blockquotes
and `::: class` blocks (`lead`, `note`, `warn`).
