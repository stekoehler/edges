# WP-01 — known issues (post Phase 3)

*Scan date: 2026-07-22. Updated 2026-08-03 (P2-3, P2-4 closed; P2-5 re-synced). Refactor commits through `549c65a`. CI green at scan time.*

## P0 — build / runtime breakers

**None.** Store facade exports complete; R1 (`program.set/update` only in `core.ts`); typecheck and production build pass.

---

## P1 — functional (fix before heavy undo/clear/multi-select use)

### P1-1 — Undo during path draw can orphan partial paths

**Files:** `document/studioSession.ts`, `document/domains/pathDrawStore.ts`

`undo()` / `redo()` called `clearPathDrawState()` (drops session snapshots), not `cancelPathDrawSession()` (restores `savedByEventId`).

While drawing, `draftPathDrawPoint()` can call `updateProgram(..., { recordHistory: false })` when succession switches path owners, baking partial paths into the document without a history entry.

**Repro:**
1. Fresh program (empty undo stack after `setPackage`).
2. Start path draw; extend across anchors so owner-switch writes land in the document.
3. Cmd+Z.
4. Session cleared; undo stack empty → document unchanged → **partial paths remain with no draw session**.

**Status:** Fixed 2026-07-22 — `undo`/`redo` call `cancelPathDrawSession()` when `pathDrawSession` is active.

---

### P1-2 — Undo/redo leave stale selection / multi-select

**Files:** `document/studioSession.ts`, `document/domains/movementSelection.svelte.ts`, `selectionStore.ts`

`undo()` / `redo()` did not clear `selectedId`, `selectedAnnotationId`, or `movementSelect.ids`.

**Repro:**
- Select event → undo its creation → Delete/Copy target ghost id.
- Shift-select clips → undo removal of one → dashed outlines / StSq chip disagree with document.

**Status:** Fixed 2026-07-22 — selection cleared after document undo/redo.

---

### P1-3 — `clearIce` / `clearProgram` don't clear multi-select

**Files:** `document/domains/eventStore.ts`

In-place clears set `selectedId` to null but did not call `clearMovementSelection()`. `setPackage` / `runUiResets()` still cleared movement selection on package replace.

**Repro:** Shift-select clips → Clear program → events gone but `movementSelect.ids` still populated until next click or package load.

**Status:** Fixed 2026-07-22 — `clearIce` / `clearProgram` call `clearMovementSelection()`.

---

## P2 — debt / docs / dev-only (open)

| ID | Issue | Notes |
|----|-------|-------|
| P2-1 | Domain import cycles | **Fixed** 2026-08-01 — `pasteRinkAnchor` moved from `clipboardStore` to `contextMenuStore` (it's context-menu anchor state, not clipboard data); `contextMenuStore` now imports neither `clipboardStore` nor `placementStore`, both depend on it one-way only. |
| P2-2 | HMR + `registerPackageLoadEffect` | Effects append with no dedup; hot reload may double-fire canvas zoom / transport reset. Dev-only. |
| P2-3 | `mutations.ts` vs ARCHITECTURE inventory | **Fixed** 2026-08-03 — `syncProgramIceCoverage` was listed under the `mutations.ts` barrel in `ARCHITECTURE.md` but was never actually in that file; corrected the doc to say where it really lives (`store.ts` direct re-export from `studio/syncProgramIceCoverage.ts`). |
| P2-4 | `path-draw-cancel-test.ts` | **Fixed** 2026-08-03 — now loads via `setPackage(await workspaceLoadedPackage(createBlankProgram(...)))` like the other domain-store tests, instead of a raw `program.set()`, so it exercises the real load path (`applySequenceSync`, `normalizeLoadedProgram`) a regression could actually break. |
| P2-5 | `ARCHITECTURE.md` drift | Partially addressed 2026-07-22; kept in sync 2026-08-03 with the per-athlete-id profile store (`athleteStore.ts` section) and the `mutations.ts` inventory fix above. |
| P2-6 | `clearProgram` omits `annotations` | **Fixed** 2026-07-25 — `clearProgram()` clears `annotations`; covered in `event-store-test`. |

---

## Verification

- Import audit: no missing `$lib/store` exports.
- `uv run python scripts/ci_gate.py`
- `cd app && npm run check`
