# Document package — architecture contract

*Phase 0 of WP-01 (`store.ts` refactor). Living contract for `app/src/lib/document/`.*

**Status:** Phase 3 shipped (2026-07-22) — `store.ts` is a thin re-export facade (~156 lines). Domains + `studioSession` + `read` / `mutations` barrels.

---

## Rinkside read seam (`read.ts` vs `mutations.ts`)

**What shipped:** The **mutability boundary** Rinkside needs is in place.

| Import | May mutate document? | Role |
|--------|----------------------|------|
| `document/read.ts` | **No** — pure functions on `ProgramDocument \| null` | Projections only (`getProgramEvents`, `getChapterizedSequence`, etc.) |
| `document/subscribe.ts` | **Subscribe only** — re-exports `program` / `loaded` stores | Read subscription seam; no mutation spine re-exported |
| `document/mutations.ts` | **Yes** — re-exports domain write APIs | Explicit opt-in to editing |
| `document/core.ts` | **Yes** — spine + `program` / `loaded` writables | Load/save; Studio and lifecycle only — Rinkside imports `subscribe.ts` instead |
| `document/lifecycle.ts` | **Load only** — calls `setPackage` internally | Dev/program open path for Rinkside RS-1 (RS-6 handoff later) |

A Rinkside surface that imports **`read.ts` + `subscribe.ts`** (and `lifecycle` for load) **cannot** call `updateProgram` or domain mutators unless it also imports `mutations.ts` or `core.ts` directly (CI-forbidden). R4 forbids `read.ts` from importing mutations or core writables.

**Reactive reads (RS-1 shipped):** `read.ts` is pure-on-snapshot; `app/src/rinkside/projection.ts` subscribes to `program` (`subscribe.ts`) and `currentTime` (`transportStore`), passing snapshots into `read.ts` helpers.

**Editing later:** Rinkside edit mode adds `import { … } from 'document/mutations'` — separate import, same spine as Studio.

---

## Principle

> **The document is what a coach recognizes as their program. Everything else is the app's feelings about the document.**

| Layer | Owns | Examples |
|-------|------|----------|
| **Document** | `ProgramDocument`, package I/O, mutations spine | `core.ts`, `storage/`, `mutations.ts` |
| **App session** | Selection, menus, transport, placement ghost, path draw | `domains/*` |
| **Local profile** | Athlete roster (not in `.edges`) | `domains/athleteStore.ts` |
| **Studio chrome** | Theme, pane layout, prefs | `studio/studioTheme.ts`, `studio/layout.ts` |

---

## Layer model

```text
Surfaces (Studio components, App.svelte, future Rinkside)
    ↓
store.ts barrel  OR  document/read  OR  document/mutations
    ↓
document/domains/*
    ↓
document/core.ts          document/storage/*
    ↓
engine/, studio/* helpers, package/edges.ts, studio/documentAutosave.ts
```

---

## Hard rules (CI-gated)

| ID | Rule | Enforcement |
|----|------|-------------|
| **R1** | Only `core.ts` may call `program.set()` / `loaded.set()` | `scan_document_modularity` — `core.ts` only |
| **R2** | Document mutations go through `updateProgram` spine | Same scan; ban direct `program.update` outside allowlist |
| **R3** | `document/**` must not import `store.ts` barrel | Scan all `document/**/*.ts` |
| **R4** | `read.ts` must not import mutations or core writables | Scan `document/read.ts` when it exists |
| **R5** | Persistence only via `DocumentStorage` | Ban direct `documentAutosave` / `edges` pack-unpack except `storage/browser.ts`, `lifecycle.ts` |
| **R6** | Athlete, theme, layout, transport, selection never in `core` or `read` | Review + scan heuristics |
| **R7** | Domain modules don't cross-import each other | Scan `document/domains/**` |

---

## Reset registry

`setPackage` and `restoreProgramVersion` must clear Studio session state without `core.ts` importing every domain.

**API:** [`resetRegistry.ts`](resetRegistry.ts) — `registerUiReset(fn)`, `runUiResets()`.

**Today (`resetStudioUiState` in `store.ts`) — migrated to `registerUiReset` in Phase 1:**

| Store / action | Target module |
|----------------|---------------|
| `selectedId.set(null)` | `domains/selectionStore.ts` |
| `movementSelect.ids` cleared | `domains/movementSelection.svelte.ts` via `clearMovementSelection()` |
| `selectedAnnotationId.set(null)` | `domains/selectionStore.ts` |
| `pendingPlacement.set(null)` | `domains/placementStore.ts` |
| `builderPreview.set(null)` | `domains/placementStore.ts` |
| `clearBuilderReplace()` | `domains/placementStore.ts` |
| `rinkMenu.set(null)` | `domains/contextMenuStore.ts` |
| `chapterMenu.set(null)` | `domains/contextMenuStore.ts` |
| `annotationMenu.set(null)` | `domains/contextMenuStore.ts` |
| `placementGhost.set(null)` | `domains/placementStore.ts` |
| `pathDrawSession.set(null)` | `domains/pathDrawStore.ts` |
| `drawMode.set(false)` | `domains/pathDrawStore.ts` |
| `activeChapterId.set(null)` | `domains/chapterUiStore.ts` |

**Also cleared in `setPackage` but not in `resetStudioUiState`:**

| Store / action | Target module |
|----------------|---------------|
| `audioUrl` revoke + set | `domains/musicStore.ts` |
| `musicNotice.set(...)` | `domains/musicStore.ts` |
| `currentTime.set(0)` | `domains/transportStore.ts` |
| `isPlaying.set(false)` | `domains/transportStore.ts` |
| `resetProgramHistory()` | `core.ts` (document) |
| `canvasZoom.set(1)` | `studio/canvasView.ts` (studio chrome) |

---

## Persistence call-site map

All paths route through [`documentStorage`](storage/browser.ts) and [`lifecycle.ts`](lifecycle.ts) (Phase 1).

| Operation | Location | Routed via storage? |
|-----------|----------|---------------------|
| Boot recovery prompt | `lifecycle.listRecoverablePrograms` / `restoreFromRecovery` ← `App.svelte` | Yes |
| FSAA open / new program bind | `lifecycle.openEdgesViaNativePicker` / `createNewProgramWithOptionalBinding` | Yes |
| File save consent (FSAA write) | `fileAccessConsent.ts` + `FileSaveConsentDialog.svelte` ← `App.svelte` | Yes |
| File relocate (missing/moved) | `fileAccessConsent.relocateBoundFile` + `FileSaveConsentDialog` relocate mode | Yes |
| Write-through autosave | `orchestratedAutosave` → `writeThrough` (Chromium + binding) | Yes |
| `initDocumentAutosave` | `documentStorage.initAutosave` ← `App.svelte` | Yes |
| Open `.edges` file | `lifecycle.openEdgesFile` ← `App.svelte` | Yes |
| Open sample | `lifecycle.openSampleProgram` ← `App.svelte` | Yes |
| Checkpoint before open/sample | `lifecycle.*` | Yes |
| `setPackage` checkpoint on open | `core.setPackage` → `documentStorage` | Yes |
| `createNewProgram` checkpoint | `studioSession.ts` → `lifecycle.checkpointCurrentProgram` | Yes |
| `restoreProgramVersion` checkpoint | `core.restoreProgramVersion` | Yes |
| `attachMusic` cache + reload | `store.ts` → `documentStorage` | Yes |
| `clearMusic` workspace reload | `store.ts` → `documentStorage` | Yes |
| Share export pack | `shareExport.ts` → `documentStorage.prepareProgramExport` | Yes |
| Version list / restore UI | `VersionHistoryPanel` → `documentStorage` | Yes |
| Autosave on program subscribe | `documentAutosave.ts` | Impl behind storage |
| Pack/unpack bytes | `package/edges.ts` | Impl behind storage |

**Not document storage (stay separate):** athlete `localStorage`, theme, pane layout, governance attestor id.

---

## Export inventory (`store.ts` → target module)

*~113 exports. Studio components keep importing `store.ts` until deliberate migration.*

### `document/core.ts`

`program`, `loaded`, `updateProgram`, `setProgramTitle`, `updateProgramContext`, `setProgramSegment`, `beginSpatialEdit`, `setPackage`, `restoreProgramVersion`, `applySequenceSync`

### `document/studioSession.ts`

`undo`, `redo`, `deselectAll`, `createNewProgram`, `canUndo`, `canRedo` (re-export history)

### `document/mutations.ts` (barrel)

`updateEvent`, `updateElement`, `updateTurnCode`, `deleteEvent`, `moveEventStart`, `moveEventOnRink`, `finishRinkElementDrag`, `clearIce`, `clearCanvas`, `clearProgram`, `restorePlanItem`, `addChapter`, `updateChapter`, `deleteChapter`, `renameChapter`, `addAnnotation`, `updateAnnotation`, `deleteAnnotation`, `compileStepSequence`, `addTurnsToStepSequence`, `compileChoreoSequence`, `addChoreoMovesToSequence`, `refreshChoreoSequenceContainer`, `refreshStepSequenceContainer`, `applyBuilderToSelected`, `placeElementAt`, `clearEventPath`, `moveEventToPlayhead`, `addPathPoint`, `addBezierPathPoint`, `beginPathDrawSession`, `cancelPathDrawSession`, `savePathDrawSession`, `undoPathDrawPoint`, `draftPathDrawPoint`, `updatePathDrawHandle`

`syncProgramIceCoverage` is **not** in this barrel despite editing the document — `store.ts`
re-exports it directly from `studio/syncProgramIceCoverage.ts` (a studio helper, not a
`document/domains/*` module).

### `document/read.ts`

Pure projections on `ProgramDocument | null` (no store imports; R4-safe):

`getProgramEvents`, `getProgramAnnotations`, `getProgramChapters`, `getProgramContext`, `getProgramTitle`, `getProgramNotes`, `getProgramMusicDuration`, `getSortedEvents`, `getChapterizedSequence`, `findEventAtPlayhead`, `findGlideContextAtPlayhead`, `buildPlaybackNowLabel`, `getBoardsLiveNotes`, `isBoardsLiveNote`, `getMapPaths`

### `document/subscribe.ts`

Read subscription seam (Rinkside RS-1): `program`, `loaded` — re-exported from `core.ts` without mutation spine APIs.

Reactive playback: subscribe via `subscribe.ts` + `transportStore.currentTime`, pass snapshot into `read.ts` helpers (see `app/src/rinkside/projection.ts`).

### `document/domains/athleteStore.ts`

`athleteProfile`, `glideSpeedMps`, `setAthleteProfile`, `syncProgramCategoryFromAthlete`, `pendingCategorySync`, `confirmPendingCategorySync`, `cancelPendingCategorySync`, `toggleRosterCode`, `toggleRosterKnown`, `addRosterEntry`, `disableRosterEntry`, `removeRosterEntry`, `cycleRosterEntry`, `setRosterSuccessRate`, `setRosterLandRate`, `importAthleteProfile`, `ensureAthleteProfile`

`athleteProfile` is per-program, not per-session: it's keyed by `program.meta.athleteId` in a
local dictionary (`preferences/athletePrefs.ts`), and switching which program is open (any
`documentId` change on the `program` store) swaps in that program's own linked profile — see the
`program.subscribe` in `athleteStore.ts`. `importAthleteProfile`/`ensureAthleteProfile` are the
only paths that link a profile to the *currently open* program; plain `setAthleteProfile` (roster
edits, etc.) never does.

### `document/domains/chapterUiStore.ts`

`activeChapterId`, `activeChapter`, `setActiveChapter`, `toggleActiveChapter`, `clearChapterFilter`, `chapterCreateDialog`, `openChapterCreateDialog`, `closeChapterCreateDialog`

### `document/domains/contextMenuStore.ts`

`rinkMenu`, `chapterMenu`, `annotationMenu`, `pasteRinkAnchor`, `openElementMenu`, `openChapterMenu`, `openAnnotationMenu`

### `document/domains/placementStore.ts`

`placementNotice`, `timelineNotice`, `flashPlacementNotice`, `flashTimelineNotice`, `builderPreview`, `builderReplaceTargetId`, `BuilderReplaceTab`, `clearBuilderReplace`, `armBuilderReplace`, `pendingPlacement`, `placementGhost`, `placementPhysicsHint`, `nextInsertSec`, `setBuilderPreview`, `armPlacement`, `beginPlacementGhost`, `movePlacementGhost`, `commitPlacementGhost`, `clearPlacement`, `beginPlaceExistingEvent`, `placeElementAt`, `applyBuilderToSelected`, `reportTimelinePlacementFeedback`

### `document/domains/annotationStore.ts`

`addAnnotation`, `updateAnnotation`, `deleteAnnotation`

### `document/domains/selectionStore.ts`

`selectedId`, `selectedAnnotationId`, `movementSelect`, `toggleMovementSelection`, `shiftExtendMovementSelection`, `clearMovementSelection` — `deselectAll` lives in `studioSession.ts`

### `document/domains/clipboardStore.ts`

`eventClipboard`, `copyEvent`, `pasteEvent`, `duplicateEvent`

### `document/domains/musicStore.ts`

`audioUrl`, `musicNotice`, `attachMusic`, `clearMusic`, `getLoadedAudioBytes`, `getLoadedAudioMime`

### `document/domains/transportStore.ts`

`currentTime`, `isPlaying`

### `document/domains/transportControl.ts`

AGPL playback seam — `seekTransport`, `toggleTransportPlayback`, `registerTransportAudioElement`, `handleTransportTimeUpdate`. Used by Studio and Rinkside; commercial shell must not call `currentTime.set` directly (CI).

### `document/domains/boardsNotesControl.ts`

RS-5 boards live-notes seam — `appendBoardsNote` only (append-only). Roles `boards_general` / `boards_timed` on `annotations[]`. Commercial Rinkside imports this module, not `annotationStore` or `document/mutations`.

### `document/domains/placementStore.ts`

`placementNotice`, `timelineNotice`, `flashPlacementNotice`, `flashTimelineNotice`, `builderPreview`, `builderReplaceTargetId`, `BuilderReplaceTab`, `clearBuilderReplace`, `armBuilderReplace`, `pendingPlacement`, `placementGhost`, `placementPhysicsHint`, `nextInsertSec`, `setBuilderPreview`, `armPlacement`, `beginPlacementGhost`, `movePlacementGhost`, `commitPlacementGhost`, `clearPlacement`, `beginPlaceExistingEvent`

### `document/domains/pathDrawStore.ts`

`SavedEventPath`, `PathDrawSession`, `pathDrawSession`, `drawMode`

### Re-export only (stay in `store.ts` barrel)

`studioConfig`, `setStudioConfig`, `studioTheme`, `setStudioThemePrefs`, `initStudioTheme`, `resetStudioThemePrefs` — from `studio/studioConfig.ts` / `studio/studioTheme.ts`

### Types/interfaces exported with domains

`SavedEventPath`, `PathDrawSession`, `BuilderReplaceTab` — co-locate with owning domain.

---

## Where to add new code

```text
New field on ProgramDocument?
  → types.ts + mutation in appropriate domain → updateProgram spine

New persistence backend?
  → implement DocumentStorage → swap documentStorage singleton

New Rinkside read-only view?
  → import document/read + studio/* pure helpers

New Rinkside edit?
  → add document/mutations import to that surface only

New Studio-only UI state?
  → document/domains/* — never core.ts
```

---

## Related docs

- [docs/STORE_REFACTOR.md](../../../../docs/STORE_REFACTOR.md) — extraction order
- [docs/RUNTIME.md](../../../../docs/RUNTIME.md) — engine vs document boundary
