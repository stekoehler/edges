# EDGES Library

Coach-facing program list shown at launch and via **File → Library…**. Replaces the old welcome screen.

## What it does

- **Master–detail list** grouped by skater; click a row to preview, **Open** or double-click to enter Studio.
- **Vault folder** (Chromium/Edge): scan `.edges` files in one chosen folder; first-run prompt is dismissible.
- **Vault permission on reload** — library boot only **queries** folder read access (never calls `requestPermission` without a click). If permission expired after reload, vault rows are skipped until the coach clicks **Rescan** or **Choose folder…** (same rule as autosave: user-gesture only). Recents and recovery rows still load.
- **Recents** for files opened outside the vault; merged and deduped by `documentId`.
- **Recovery-only** rows appear when autosave has a working copy but no file binding.
- **Continue** card at top of the program list — resumes the **last worked-on** program in this browser (newest recovery cache entry). Does not imply unsaved work.
- **Demo row** — bundled sample program at the top when the library has no coach programs (`Sample — Junior Ladies SP (demo)`). Opens the public demo fixture; **Remove from library** dismisses it permanently.
- **Stale file** rows use the existing relocate flow (“Can’t find your file”).
- **Returning to the library** checkpoints the open program (same safety as File → Open).

Safari/Firefox: recents-only (no vault folder picker).

## Layout & chrome

| Zone | Contents |
|------|----------|
| **Top bar (library mode)** | `EDGES` · **LIBRARY** \| vault path · Choose folder / Rescan · **New program** · File ▾ · Settings |
| **Left rail** | Programs by skater filter (All + per-skater counts) |
| **Center** | Program list grouped by skater (or flat when a skater filter is active); shares Studio **void + dot grid** field via `studio-field` on the launch shell |
| **Right** | Preview pane — preview defaults, forecast, compliance summary, sticky **Open** (hidden &lt;960px width) |

Studio chrome (Undo, Edit, program title) is hidden in library mode. Primary actions stay in the header.

**Library ↔ Studio:** opening a program plays a short **blade-trace handoff** — the EDGES wordmark centerline draws on over a frosted veil while Studio surfaces ease in underneath. **File → Library…** plays the same draw as Studio appears underneath. Respects `prefers-reduced-motion`.

**Handoff path (maintainer):** stroke data from Stefan's manual trace in `samples/paths.svg` → `app/src/lib/brand/wordmarkHandoffPaths.ts`. Re-import after edits: `uv run python scripts/import_handoff_paths.py`. Preview at `app/public/brand/wordmark-handoff-paths.svg`. Auto trace (`scripts/trace_wordmark_path.py` → `wordmarkTracePath.ts`) is reference only.

**Favicon (maintainer):** dedicated opening-**e** in `samples/favicon-e.svg` → `uv run python scripts/generate_favicon.py` → `app/public/favicon.svg` (black on white, width-fill crop).

**App icon (glass):** renderer handoff at `docs/handoff/APP_ICON_RENDERER_HANDOFF.md` — assets in `docs/handoff/app-icon/`.

## Row badges

| Badge | Meaning |
|-------|---------|
| Ruleset chip | Friendly label, e.g. `Junior · Women · Short Program · 26/27` — not technical profile ids |
| TSS | From recovery overlay when cached, else `manifest.library` stamp; `—` on older files until opened or re-saved |
| Compliance | Pass / Review / Issues / **Incomplete** (elements not all on ice) / `—` |
| Unsaved changes | Recovery cache differs from last file save (`dirty`) — independent of Continue |
| Durability | Saved to file / Not saved / Recovery only / File not found |

## Manifest stamp (`manifest.library`)

Written on pack/save/export. Fields: `tss`, `tes`, `pcs`, `rulesetLabel`, `complianceStatus`, `topFindings`, `stampedAt`. Legacy packages without the block show dashes until the next save.

**PCS in library preview:** file write-through passes the coach’s local athlete profile when stamping. While a program is in the recovery cache, the library list overlays a live forecast from that cache (so preview matches Studio without requiring a re-save).

## Continue vs unsaved

| Surface | Meaning |
|---------|---------|
| **Continue** card | Newest recovery session — “last worked on” in this browser |
| **Unsaved changes** row chip | Recovery cache has edits not yet reflected in the bound file (`dirty`) |
| **Saved to file** durability | Last file write succeeded; recovery may still exist as crash buffer |

## Athlete metadata in library rows

- **Skater name** on a row comes from the `.edges` **manifest** (`manifest.program.skater`), not from the local Context → Athlete profile.
- Autosave and ordinary file write-through **never** embed athlete data (`embedAthlete: false`).
- Athlete data is written to a file only when the coach uses **File → Share .edges** with **Include athlete** checked (`athlete.json` + `meta.skater` / `meta.athleteId`).
- Fixture/sample files may still show the `[skater]` placeholder until re-exported with Include athlete.

## Recents index (IndexedDB)

- Recents store **cloneable metadata only** — no file handles (bindings live in `fileBindings`).
- Writes are **best-effort**; a failed recents put must not block opening a program or surface in the top bar.
- Skater is recorded in recents only when the opened package had embedded athlete (`athlete.json`).

## Stale recents

When a program was saved to file but the `.edges` file was moved or deleted outside EDGES, the library row is marked **stale** (`staleRows.ts` probes file bindings after merge). Stale rows are greyed out, **Open** is disabled, durability shows **File not found**, and **Choose file…** in Program actions runs the existing relocate flow.

Vault-scanned rows are never marked stale from binding probes — the folder scan is authoritative.

## Preview defaults (desk profile)

The preview pane shows **Preview defaults** — your local athlete profile on this device (PCS estimates, new-program suggestions). It is **not** the skater name on the selected `.edges` file (that comes from each file’s manifest). When they differ, the preview notes both. **Change…** opens Settings → Data; level and roster also live under Context → Athlete after you open a program.

## Remove from library

Program actions → **Remove from library** drops the row from this browser’s library list: recents entry, file binding, and browser recovery copy (IndexedDB). It does **not** delete the `.edges` file on disk. Use after moving programs out of your vault folder or to clear stale **Recovery only** / **File not found** rows.

## Vault QA corpus

Synthetic vault for realistic library testing (13 packed programs + 1 manual recovery-only case).

**Generate the vault folder:**

```bash
uv run python scripts/seed_library_vault.py --clean
```

Output: `data/outputs/library-vault/` (gitignored). Bind that folder in the library header (Chromium/Edge).

**Fixture sources:** `data/fixtures/library-vault/catalog.json` + per-program patches under `patches/`. Scenarios include three named skaters, Unassigned, `[skater]` placeholder, legacy manifest (no library stamp), compliance pass/warn/fail/deferred, and embedded-athlete share package.

**Automated checks:** `app/scripts/library-list-fixture-test.ts` (merge, grouping, durability, stale rows); seed script runs in `ci_gate.py`.

### Vault QA checklist (Chromium)

1. Cold start → all vault programs appear, grouped by skater (Alex R., Jordan T., Sam L., Unassigned, `[skater]`).
2. Athlete rail filters → flat list when one skater selected; counts match.
3. Preview pane → TSS/compliance for stamped rows; dashes for **legacy-sp**.
4. Double-click opens a program; **embedded-athlete-sp** shows Jordan T. in manifest when opened.
5. **Saved to file:** open a vault program, save to file → durability **Saved to file**.
6. **Recovery only:** open a program without saving, return to library → **Recovery only** row alongside saved programs.
7. **Moved file:** save program A to file, move/delete the `.edges` outside EDGES, rescan → stale row, **Choose file…** in menu, **File not found** chip.
8. **Unassigned** group shows program with no skater name.
9. Remove from recents → row remains if still in vault; disappears if vault-only recent.
10. Narrow window (&lt;960px) → preview pane hides; rail collapses (&lt;720px).
11. Add a new `.edges` to the vault folder → **Rescan** picks it up.
12. Move a vault program out of the folder → **Rescan** updates the list; use Program actions → **Remove from library** to drop stale rows.
13. Log any UI/copy issues for follow-up.

## Manual smoke checklist

1. Cold start → library list (or recovery prompt first).
2. Chromium: bind vault folder; programs from folder appear grouped by skater.
3. Open a program → Studio; File → Library… returns to list with checkpoint.
4. Remove a bound file in Finder → relocate from library row menu.
5. Context menu: Open, Choose file…, Show filename, **Remove from library**.

## Code map

| Area | Path |
|------|------|
| Screen | `app/src/lib/components/studio/LibraryScreen.svelte` |
| Athlete rail | `app/src/lib/components/studio/LibraryAthleteRail.svelte` |
| Library top bar | `app/src/lib/components/studio/StudioTopBar.svelte` (`libraryMode`) |
| List merge | `app/src/lib/document/library/libraryList.ts` |
| Demo row | `app/src/lib/document/library/libraryDemo.ts` |
| Remove from library | `documentStorage.removeLibraryProgram` · Program actions menu |
| Continue row | `app/src/lib/document/library/libraryContinue.ts` |
| Forecast overlay | `app/src/lib/document/library/libraryForecast.ts` · `app/src/lib/studio/athleteProfileForProgram.ts` |
| Stale rows | `app/src/lib/document/library/staleRows.ts` |
| Vault seed | `scripts/seed_library_vault.py` · `data/fixtures/library-vault/` |
| Vault | `app/src/lib/document/library/vault.ts` |
| Recents IDB | `app/src/lib/document/library/recentsIndex.ts` |
| Manifest read | `app/src/lib/package/readManifest.ts` |
| Stamp | `app/src/lib/package/libraryStamp.ts` |
| Friendly labels | `app/src/lib/studio/profileLabels.ts` |
