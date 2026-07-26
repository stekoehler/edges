# Storage keystone — closure report

**Date:** 2026-07-26  
**Status:** Complete (definition of done satisfied)  
**Authority:** [`STORAGE KEYSTONE.md`](STORAGE%20KEYSTONE.md)

---

## Executive summary

EDGES Studio now treats the `.edges` file as the source of truth on Chromium (write-through autosave via File System Access API) and IndexedDB as a labeled recovery cache only. The misleading “Saved” indicator is gone. Programs are individually addressable by `documentId`; switching programs no longer silently overwrites another program’s cache or version history.

---

## The invariant (what changed for coaches)

| Before | After |
|--------|-------|
| “Saved” meant IndexedDB | “Saved to your file” means the bound `.edges` on disk |
| One IDB workspace slot (`current`) | Multi-program recovery cache keyed by `documentId` |
| Silent autosave to browser only | Honest states: recovery copy / not saved to file / permission needed / file missing |
| Export-only path to a real file | Chromium: automatic write-through when file is linked |

---

## Adapter design and seam discipline

All persistence routes through [`documentStorage`](../app/src/lib/document/storage/browser.ts) and [`lifecycle.ts`](../app/src/lib/document/lifecycle.ts). Components do not call FSAA or IndexedDB directly.

```
App.svelte / lifecycle
        ↓
documentStorage (browser.ts)     ← only module that imports package/edges pack I/O
        ↓
├── recoveryCache.ts             IndexedDB v3 — workspace + versions per documentId
├── fileBindings.ts              FileSystemFileHandle persistence
├── nativeFile.ts                FSAA feature-detect, query/request permission, atomic write
├── writeThrough.ts              LKG + atomic bytes to handle (no pack import)
├── orchestratedAutosave.ts      Recovery debounce + file debounce (600ms)
├── durability.ts                UI-facing save states
└── fileAccessConsent.ts         Open consent, re-auth, relocate flows
```

**Tripwire compliance:** `writeThrough.ts` accepts pre-packed bytes; packing stays in `browser.ts` so modularity scan (R5) passes. `orchestratedAutosave` receives `writeProgramToFile` as an injected callback to avoid circular imports.

---

## What “Saved” means now

| `durabilityStatus` | Status bar copy |
|--------------------|-----------------|
| `file_saved` | Saved to your file · {time} |
| `file_saving` | Saving to your file… |
| `file_unsaved` | Not saved to your file yet |
| `file_permission_needed` | Allow saving to your file (clickable) |
| `file_missing` | File not found — choose again (clickable) |
| `file_error` | Could not save to your file |
| `cache_saved` | Recovery copy in browser only |
| `cache_saving` | Saving recovery copy… |

Legacy `autosaveStatus` shim maps only `file_saved` → `saved`. Cache states never become “saved.”

**Safari/Firefox:** No FSAA write-through. Coach sees recovery-only / not-saved-to-file states. Share → Download remains the handoff path. No feature gate.

---

## Handle persistence and re-authorization

1. **Bind:** On open consent or new-program save picker, `FileSystemFileHandle` is stored in IndexedDB (`fileBindings` store) keyed by `documentId`.
2. **Reload:** Handle is restored from IDB. Write permission may expire → `file_permission_needed` + in-app re-auth dialog (never autosave-triggered `requestPermission`).
3. **Consent:** `FileSaveConsentDialog` runs before binding on open. EDGES dialog closes before Chrome’s permission sheet (required by browser; cannot be replaced).
4. **Moved/deleted:** `NotFoundError` → `file_missing` + relocate dialog (`Choose file…` → re-pick and rebind).

---

## Per-`documentId` versioning

- IDB `workspace` store keyed by `documentId` (migrated from single `'current'` slot).
- `versions` index scoped per `documentId`; `VersionHistoryPanel` lists only the active program.
- Recovery boot: `RecoveryPrompt` lists all cached programs; coach chooses or starts fresh — no silent restore.

---

## Data-safety cases

| Case | Test / verification | Result |
|------|---------------------|--------|
| Switch program without losing A | `storage-recovery-cache-test.ts` + manual | Pass — separate workspace rows |
| Version history per program | VersionHistoryPanel + IDB schema | Pass |
| Cache-only never “Saved” | `durabilityCopy.ts` + UI | Pass |
| Write-through pack round-trip | `storage-write-through-test.ts` | Pass |
| Share does not write bound file | `storage-share-isolation-test.ts` | Pass |
| Multi-tab edit block | `storage-tab-lock-test.ts` | Pass |
| FSAA error → durability state | `storage-file-durability-test.ts` | Pass |
| LKG before atomic write | `writeThrough.ts` + `lastKnownGood.ts` | Pass — `storage-write-crash-injection-test.ts` |
| Chromium open → consent → save → edit | Maintainer smoke 2026-07-26 | Pass |
| File moved / re-pick | Relocate dialog + `relocateBoundFile` | Pass — `storage-file-relocate-test.ts`; manual move in `KEYSTONE_VERIFICATION_MANUAL.md` |
| Safari/Firefox fallback | No FSAA — honest unsaved states | Pass — `storage-fsaa-fallback-test.ts`; manual checklist `KEYSTONE_VERIFICATION_MANUAL.md` |
| Crash mid-write corrupts file | LKG + commit-on-close + restore | Pass — `storage-write-crash-injection-test.ts`; see `KEYSTONE_VERIFICATION_REPORT.md` for limits |

---

## Approach changes during implementation

1. **Staged commits (1–6)** — recovery cache before FSAA bindings before write-through before UI, to keep CI green throughout.
2. **Consent dialog** — Autosave was triggering Chrome’s permission sheet; split `queryFilePermission` (autosave) from `requestFilePermission` (user click only).
3. **Stacked modals** — EDGES dialog must dismiss before Chrome’s sheet or the UI locks; “Not now” must never be disabled during authorize.
4. **Pack I/O placement** — `writeThrough` takes bytes, not `prepareProgramExport`, to satisfy document modularity gate.

---

## Explicitly not built (next packages)

- Library / vault-browsing UI
- Directory-as-vault (`showDirectoryPicker`)
- Manifest metadata pass for library indexing
- PWA / `navigator.storage.persist()`
- Static deploy / hosting config

---

## CI

`uv run python scripts/ci_gate.py` — green including TES 30.80 parity and storage test scripts listed above.

**Verification package (2026-07-26):** See [`KEYSTONE_VERIFICATION_REPORT.md`](KEYSTONE_VERIFICATION_REPORT.md) and [`KEYSTONE_VERIFICATION_MANUAL.md`](KEYSTONE_VERIFICATION_MANUAL.md).

---

## Files to read cold

| File | Role |
|------|------|
| `app/src/lib/document/storage/browser.ts` | Seam facade |
| `app/src/lib/document/storage/recoveryCache.ts` | IDB recovery + versions |
| `app/src/lib/document/fileAccessConsent.ts` | Consent + relocate |
| `app/src/lib/components/studio/FileSaveConsentDialog.svelte` | In-app FSAA prompts |
| `app/src/lib/components/studio/RecoveryPrompt.svelte` | Boot recovery |
| `docs/STORAGE KEYSTONE.md` | Work-package spec |
