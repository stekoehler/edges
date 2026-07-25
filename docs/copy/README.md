# Copy audit

User-facing strings extracted from `app/src` for voice, consistency, and stale-reference review.

## Regenerate

```bash
cd app && npx vite-node scripts/export-copy-catalog.ts
```

Writes:

| File | Use |
|------|-----|
| `COPY_CATALOG.tsv` | **Edit here** — open in Numbers/Excel/Sheets |
| `COPY_CATALOG.md` | Read-only grouped view (do not hand-edit) |

## Review columns (TSV)

| Column | Purpose |
|--------|---------|
| `id` | Stable row id (`C0001`…) |
| `surface` | UI area (chrome, context-program, settings, …) |
| `kind` | placeholder, hint, menu, dialog, config, … |
| `source` | `app/src/…` path |
| `line` | Line number in source |
| `text` | Current string |
| `reviewed` | Mark `y` when checked |
| `proposed_replacement` | New copy — apply manually in source for now |

## Voice targets (draft)

- **Coach-facing** — domain terms OK (SP, FS, StSq); avoid engineer jargon in chrome
- **Succinct** — hints one line where possible; footnotes for state-dependent detail
- **Surface-consistent** — “program” = document content; “file” / `.edges` = container (File menu)
- **No prescriptive placeholders** — neutral defaults (“Add notes…”) unless teaching a pattern

## Known gaps (extractor)

- Dynamic strings built in code (`${…}` templates) may be partial or missing
- Compliance finding messages from engine may not appear
- Welcome / error paths in `shareExport.ts` — scan `lib/studio/` manually if needed
- Re-run after any copy pass to catch drift

## Apply workflow (phase 1)

1. Regenerate catalog
2. Review by **surface** (start: chrome → context → settings → protocol)
3. Fill `proposed_replacement` in TSV
4. Apply edits in `app/src` (search by `source` + `line`)
5. Regenerate and confirm rows cleared or updated

Phase 2 (later): apply script from TSV → patch (not built yet).
