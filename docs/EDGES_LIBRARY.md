# EDGES Library

Coach-facing program list shown at launch and via **File → Library…**. Replaces the old welcome screen.

## What it does

- **Master–detail list** grouped by skater; click a row to preview, **Open** or double-click to enter Studio.
- **Vault folder** (Chromium/Edge): scan `.edges` files in one chosen folder; first-run prompt is dismissible.
- **Recents** for files opened outside the vault; merged and deduped by `documentId`.
- **Recovery-only** rows appear when autosave has a working copy but no file binding.
- **Stale file** rows use the existing relocate flow (“Can’t find your file”).
- **Returning to the library** checkpoints the open program (same safety as File → Open).

Safari/Firefox: recents-only (no vault folder picker).

## Row badges

| Badge | Meaning |
|-------|---------|
| Ruleset chip | Friendly label, e.g. `Junior · Women · Short Program · 26/27` — not technical profile ids |
| TSS | From `manifest.library` stamp; `—` on older files until re-saved |
| Compliance | Pass / Review / Issues / **Incomplete** (elements not all on ice) / `—` |
| Durability | Saved to file / Not saved / Recovery only / File not found |

## Manifest stamp (`manifest.library`)

Written on pack/save/export. Fields: `tss`, `tes`, `pcs`, `rulesetLabel`, `complianceStatus`, `topFindings`, `stampedAt`. Legacy packages without the block show dashes until the next save.

## Manual smoke checklist

1. Cold start → library list (or recovery prompt first).
2. Chromium: bind vault folder; programs from folder appear grouped by skater.
3. Open a program → Studio; File → Library… returns to list with checkpoint.
4. Remove a bound file in Finder → relocate from library row menu.
5. Context menu: Open, Choose file…, Show filename, Remove from recents.

## Code map

| Area | Path |
|------|------|
| UI | `app/src/lib/components/studio/LibraryScreen.svelte` |
| List merge | `app/src/lib/document/library/libraryList.ts` |
| Vault | `app/src/lib/document/library/vault.ts` |
| Recents IDB | `app/src/lib/document/library/recentsIndex.ts` |
| Manifest read | `app/src/lib/package/readManifest.ts` |
| Stamp | `app/src/lib/package/libraryStamp.ts` |
| Friendly labels | `app/src/lib/studio/profileLabels.ts` |
