# Keystone verification report

**Date:** 2026-07-26  
**Authority:** [`KEYSTONE VERIFICATION.md`](KEYSTONE%20VERIFICATION.md)  
**Baseline:** [`STORAGE_KEYSTONE_REPORT.md`](STORAGE_KEYSTONE_REPORT.md)

---

## Executive summary

The three data-safety cases flagged as “implemented but not verified” now have automated coverage in CI, plus a manual Safari/Firefox checklist. One real gap was found and fixed: **last-known-good restore was saved but never invoked on write failure** — now wired in `writeThrough.ts`.

**Deploy gate recommendation:** **Pass** for automated verification. Complete [`KEYSTONE_VERIFICATION_MANUAL.md`](KEYSTONE_VERIFICATION_MANUAL.md) once on Safari and Firefox before static deploy.

---

## What’s automatically covered

| Script | Proves |
|--------|--------|
| `storage-write-crash-injection-test.ts` | Commit-on-close mock writes; failure at `mid_write`, `before_close`, `after_createWritable` leaves old bytes; success path writes new bytes; LKG saved before write; LKG restore on failure |
| `storage-file-relocate-test.ts` | `NotFoundError` → `file_missing`; autosave `query` only (no `requestPermission`) → `file_permission_needed`; `relocatePrompt` shape; `relocateBoundFile` rebinds handle |
| `storage-fsaa-fallback-test.ts` | `fsaaAvailable` false + binding → `file_unsaved`; cache never maps to legacy `saved`; durability copy strings; Share path isolation |
| Existing storage tests | Recovery cache, native file errors, share isolation, tab lock, durability mapping |

---

## What each test proves vs cannot simulate

### Crash mid-write

**Proves:** Application-level ordering — LKG snapshot before write attempt; mock handle commits only on successful `close()`; injected failures leave committed bytes unchanged; on failure, `restoreLastKnownGoodToFile` writes LKG back.

**Cannot simulate:** OS power loss, browser crash, or real Chromium swap-file behaviour on `createWritable()`. One optional manual Chrome test: kill tab mid-save and confirm file opens in another app. If truncation appears there, it is a **browser-level** gap requiring a different write strategy (temp-then-swap), not more app-level LKG.

### File moved / permission

**Proves:** Error mapping, autosave permission discipline, relocate rebind with mocked picker.

**Cannot simulate:** Physical Finder move/delete. Manual step 5 in [`KEYSTONE_VERIFICATION_MANUAL.md`](KEYSTONE_VERIFICATION_MANUAL.md).

### Safari / Firefox

**Proves:** Honest `file_unsaved` when FSAA forced off; copy strings; no cache→saved shim leak.

**Cannot simulate:** Real Safari/Firefox UI session. Manual checklist required.

---

## Bug found and fixed

| Issue | Fix |
|-------|-----|
| `saveLastKnownGood` ran before writes but `loadLastKnownGood` was never called on failure | Added `restoreLastKnownGoodToFile` in `lastKnownGood.ts`; called from `writeThrough.ts` catch; successful restore → `file_saved` with `restored: true` |

---

## Manual checks still required

1. Safari — steps 1–3 in [`KEYSTONE_VERIFICATION_MANUAL.md`](KEYSTONE_VERIFICATION_MANUAL.md)
2. Firefox — same
3. Chrome (optional, per release) — real file move step 5

**Not shipped (documented, not a regression):** Chrome/Edge gentle nudge when FSAA available but no file linked.

---

## CI

All new scripts registered in `scripts/ci_gate.py`. Run:

```bash
cd app && npm run check
uv run python scripts/ci_gate.py
```

---

## Files changed (verification package)

| Area | Files |
|------|-------|
| Test seam | `nativeFile.ts` — mock handles, failure injection, FSAA override |
| LKG restore | `lastKnownGood.ts`, `writeThrough.ts` |
| Test bindings | `fileBindings.ts`, `orchestratedAutosave.ts` (FSAA guard + test flush) |
| Tests | `storage-write-crash-injection-test.ts`, `storage-file-relocate-test.ts`, `storage-fsaa-fallback-test.ts` |
| Docs | This report, `KEYSTONE_VERIFICATION_MANUAL.md` |
