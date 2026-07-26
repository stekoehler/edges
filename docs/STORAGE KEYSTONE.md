# Composer work-package — Storage-model keystone (file-primary vault)

**Goal: change EDGES from a single-workspace-slot model to a file-primary, multi-program model, so
that (a) a coach can no longer silently lose a program by switching to another, and (b) the "Saved"
indicator honestly reflects durable storage. This is the keystone that unblocks both durability and
the future library screen.**

**This changes behaviour deliberately** (unlike the store refactor). But the guiding invariant below is
absolute and everything else serves it.

---

## The invariant (the single most important thing in this document)

**The file is always the source of truth. IndexedDB is a recovery cache only — never the system of
record.**

Concretely:
- Where the browser supports it (Chromium/File System Access API), a program **is** a real `.edges`
  file on disk, and autosave **writes through** to that file.
- IndexedDB may hold a copy **only** as a crash-recovery buffer, and any UI referring to it must say so
  — never present browser-cached state as "saved."
- The word "Saved" (or equivalent) in the UI must mean **saved to the file**, not saved to IndexedDB.
  If the durable file hasn't been written, the state is "not saved to your file yet" — say that.

If any step would make IndexedDB the authoritative store, stop and report instead.

---

## Why this, why now

The productization audit found two live problems in the current single-slot model:
1. **"Saved" means IndexedDB, not disk.** Autosave never writes a file; the only path to a real
   `.edges` is manual File → Share → Download. A coach who never exports can lose everything to a
   browser-data clear, device switch, or eviction — while the UI says "Saved."
2. **One workspace slot** (`WORKSPACE_KEY = 'current'` in `documentAutosave.ts`). Switching or creating
   a program overwrites the previous program's autosave, and version history isn't scoped per program.
   **A coach who builds program A, then starts B without exporting A, can silently lose A.**

The `documentStorage` seam (`app/src/lib/document/storage/browser.ts`) is the correct extension point;
WP-01 already cleared the way. This work adds a file-backed adapter behind that seam and moves the app
off the single slot.

---

## Decided model: A-hybrid (file-primary, cross-browser fork)

- **Chromium (FSAA available):** a program is a real `.edges` file the coach chose a location for (or
  that lives in their vault folder). Autosave writes through to that file via a `FileSystemFileHandle`.
  IndexedDB is a recovery cache only.
- **Safari/Firefox (no FSAA):** the coach works against a file they opened or will download; there is
  no silent write-through, so the honest state is "not saved to your file" until they save/download.
  IndexedDB is a crash-recovery buffer, explicitly labeled as not the durable copy. A **gentle,
  non-blocking** nudge may note that Chrome/Edge enables automatic saving — do not gate or wall anything.
- Feature-detect FSAA; never assume it. The fallback path must be fully functional, just weaker.

This package establishes the **file-primary multi-program foundation**. It does **not** build the
library/vault-browsing UI (that's the next package) — but it must make that UI possible.

---

## What to build

### 1. A file-backed storage adapter behind the seam
- Add a `NativeFileStorage` (FSAA) adapter alongside the existing IndexedDB adapter, behind the
  `documentStorage` seam. Do not bypass the seam; do not scatter FSAA calls through components.
- Persist `FileSystemFileHandle`s (in IndexedDB, which is the supported way) so a program's file
  association survives reload — with permission re-request handling on return.
- Handle the **file moved/deleted/permission-revoked** cases as first-class, recoverable states, not
  crashes: clear message, offer to relocate or re-pick.

### 2. Write-through autosave
- Autosave writes through to the associated file where a handle exists. Preserve the existing debounce
  and status semantics, but the status must now reflect **file** durability.
- Keep IndexedDB autosave as the **recovery cache** underneath — but re-label its meaning. Never show
  "Saved" for a cache-only write.
- Honor the locked recovery contract: never write a partial file (write-and-replace, not truncate-in-
  place); keep a last-known-good; a crash mid-write must not corrupt the durable file.

### 3. End the single-slot overwrite
- Programs must be individually addressable by `documentId` (which exists — assigned on load). Opening
  or creating a program must **not** overwrite another program's persisted state.
- **Version history scoped per `documentId`** — the audit found it's currently global and can surface
  another program's snapshots. Fix that as part of this.
- The recovery cache may hold multiple programs keyed by `documentId`; it must not be a single slot.

### 4. Honest save-state UI
- Replace the misleading "Saved" semantics. Distinguish, in plain language a non-engineer reads
  correctly: **saved to your file** vs. **recovering in browser only / not yet saved to a file**.
- This is a data-safety fix, not cosmetic — it's part of the invariant. Get the copy right (coordinate
  with the copy catalog if one governs these strings).

### 5. Open / create / switch flows
- Opening a file associates its handle (Chromium) so subsequent autosave writes through.
- Creating a new program prompts for a save location (Chromium) or makes the unsaved state honest
  (fallback). Switching away from an unsaved program must not silently destroy it — warn, or ensure the
  recovery cache retains it keyed by `documentId`.

### 5a. File save consent (Chromium FSAA — shipped 2026-07-26)

Write permission must never be requested from autosave timers — only from an explicit coach action.

| Step | Behaviour |
|------|-----------|
| Open `.edges` (FSAA) | Program loads; `FileSaveConsentDialog` asks whether to link automatic saving to this file. |
| **Save to this file** | EDGES dialog closes first (avoids stacked modals), then `requestPermission({ readwrite })` runs. Chromium shows its own sheet — **cannot be replaced**; required for disk write. On grant: bind handle + initial write-through. |
| **Open without file saving** / **Not now** | No file binding; durability shows recovery-only / not saved to file. Session dismisses re-prompt for that `documentId`. |
| Reload with bound file, permission expired | `file_permission_needed` in status bar; coach can re-open consent via **Allow saving to your file**. |
| Autosave | `queryFilePermission` only — if not `granted`, set `file_permission_needed`; never call `requestPermission`. |

Implementation: `fileAccessConsent.ts`, `FileSaveConsentDialog.svelte`, `lifecycle.openEdgesFile` returns optional `consent`; `nativeFile.queryFilePermission` / `requestFilePermission`.

### 5b. File moved / deleted (Chromium FSAA — shipped 2026-07-26)

| Trigger | Behaviour |
|---------|-----------|
| Write/read hits `NotFoundError` | Durability → `file_missing`; status bar **File not found — choose again**. |
| Auto-prompt | `FileSaveConsentDialog` in `relocate` mode explains the file may have moved; recovery cache is safe. |
| **Choose file…** | `pickOpenFilePicker` → rebind handle → write-through resume. |
| **Not now** | Dismiss for session; status bar link remains. |

Implementation: `syncDurabilityFromStorageError`, `relocateBoundFile`, `relocatePromptIfBound`.

**Closure report:** `docs/STORAGE_KEYSTONE_REPORT.md`

---

## Explicitly OUT of scope (next packages, not this one)

- The **library / vault-browsing UI** (the screen listing programs grouped by skater). This package
  makes it possible; it does not build it.
- **Directory / folder-as-vault** picking (`showDirectoryPicker`) and manifest-only directory indexing.
  This package is per-file handles; the folder-level vault is the library package.
- The **manifest metadata pass** (skater/season readable without full parse) — needed by the library,
  not by this. Do not fold it in.
- The static-deploy config (Vite `base`, fonts).
- `navigator.storage.persist()`, PWA, coach-settings export, error boundary — all separate.
- Any backend, sync, or accounts.

If any of these seems required to finish, **stop and report** rather than expanding scope.

---

## Working method

- Small, individually-green commits. **CI green throughout, including TES 30.80 parity.**
- **Cross-browser is a first-class test axis:** every flow must be verified (or explicitly reasoned
  about) for both the FSAA path and the fallback path. Where the harness can't test a real browser, say
  so and describe the manual check needed.
- **Data-safety tests are the core deliverable:** switch-program-without-losing-A; crash/reload recovery
  from cache; file-moved recovery; partial-write safety. If a case can't be tested, say so.
- Move before you rewrite; report-don't-fix anything out of scope; stop-and-report over silent
  workarounds. Respect the architecture doctrine (storage seam, one-way layer direction, capability-as-
  import).

---

## Definition of done

1. A program is a real `.edges` file with write-through autosave on Chromium; a functional, honestly-
   labeled fallback on Safari/Firefox.
2. IndexedDB is demonstrably a recovery cache only — nothing treats it as the source of truth, and no UI
   calls a cache-only state "Saved."
3. Switching or creating programs cannot silently lose another program; version history is per-
   `documentId`.
4. File moved/deleted/permission-revoked are handled, recoverable, non-crashing states.
5. Partial-write/crash safety honored per the recovery contract.
6. CI green including TES parity.
7. A written report covering: the adapter design and how the seam stayed clean; exactly what "Saved"
   now means and the fallback wording; how handles persist and re-authorize; the per-`documentId`
   versioning change; every data-safety case tested and any that couldn't be; and anything that changed
   your approach.

---

## A note on judgement

This is the biggest single change in the productization phase and it touches the thing coaches can least
afford to lose. If any part of this brief turns out to be wrong or unsafe in the actual code, **stop and
explain with options** rather than working around it. A file-primary model that quietly leaks back into
browser-primary is worse than no change at all — the invariant is the whole point.