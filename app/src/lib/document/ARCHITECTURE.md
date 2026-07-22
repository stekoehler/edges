# Document package — architecture contract

*Phase 0 of WP-01 (`store.ts` refactor). Living contract for `app/src/lib/document/`.*

**Status:** Phase 2 step 7 shipped — `placementStore`. Path draw (step 8) next.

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
| **R1** | Only `core.ts` may call `program.set()` / `loaded.set()` | `scan_document_modularity` — allowlist `store.ts` until Phase 1; then `core.ts` only |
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
| `selectedMovementIds.set([])` | `domains/selectionStore.ts` |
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
| Boot workspace restore | `lifecycle.bootFromWorkspace` ← `App.svelte` | Yes |
| `initDocumentAutosave` | `documentStorage.initAutosave` ← `App.svelte` | Yes |
| Open `.edges` file | `lifecycle.openEdgesFile` ← `App.svelte` | Yes |
| Open sample | `lifecycle.openSampleProgram` ← `App.svelte` | Yes |
| Checkpoint before open/sample | `lifecycle.*` | Yes |
| `setPackage` checkpoint on open | `core.setPackage` → `documentStorage` | Yes |
| `createNewProgram` checkpoint | `store.ts` → `lifecycle.checkpointCurrentProgram` | Yes |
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

`program`, `loaded`, `updateProgram`, `setProgramTitle`, `updateProgramContext`, `setProgramSegment`, `beginSpatialEdit`, `undo`, `redo`, `setPackage`, `restoreProgramVersion`, `createNewProgram`, `canUndo`, `canRedo` (re-export history)

### `document/mutations.ts` (barrel)

`updateEvent`, `updateElement`, `updateTurnCode`, `deleteEvent`, `moveEventStart`, `moveEventOnRink`, `finishRinkElementDrag`, `clearIce`, `clearCanvas`, `clearProgram`, `restorePlanItem`, `syncProgramIceCoverage`, `addChapter`, `updateChapter`, `deleteChapter`, `renameChapter`, `addAnnotation`, `updateAnnotation`, `deleteAnnotation`, `compileStepSequence`, `addTurnsToStepSequence`, `compileChoreoSequence`, `addChoreoMovesToSequence`, `refreshChoreoSequenceContainer`, `refreshStepSequenceContainer`, `applyBuilderToSelected`, `placeElementAt`, `clearEventPath`, `moveEventToPlayhead`, `addPathPoint`, `addBezierPathPoint`, `beginPathDrawSession`, `cancelPathDrawSession`, `savePathDrawSession`, `undoPathDrawPoint`, `draftPathDrawPoint`, `updatePathDrawHandle`

### `document/read.ts`

Readonly `program`, `loaded`, derived `programEvents`, `programAnnotations`, `programChapters`, `programContext`, `getProgram()`, `getLoaded()`

### `document/domains/athleteStore.ts`

`athleteProfile`, `glideSpeedMps`, `setAthleteProfile`, `loadAthleteProfile`, `syncProgramCategoryFromAthlete`, `toggleRosterCode`, `toggleRosterKnown`, `addRosterEntry`, `disableRosterEntry`, `removeRosterEntry`, `cycleRosterEntry`, `setRosterSuccessRate`, `setRosterLandRate`, `importAthleteProfile`, `ensureAthleteProfile`

### `document/domains/chapterUiStore.ts`

`activeChapterId`, `activeChapter`, `setActiveChapter`, `toggleActiveChapter`, `clearChapterFilter`, `chapterCreateDialog`, `openChapterCreateDialog`, `closeChapterCreateDialog`

### `document/domains/contextMenuStore.ts`

`rinkMenu`, `chapterMenu`, `annotationMenu`, `openElementMenu`, `openChapterMenu`, `openAnnotationMenu`

### `document/domains/placementStore.ts`

`placementNotice`, `timelineNotice`, `flashPlacementNotice`, `flashTimelineNotice`, `builderPreview`, `builderReplaceTargetId`, `BuilderReplaceTab`, `clearBuilderReplace`, `armBuilderReplace`, `pendingPlacement`, `placementGhost`, `placementPhysicsHint`, `nextInsertSec`, `setBuilderPreview`, `armPlacement`, `beginPlacementGhost`, `movePlacementGhost`, `commitPlacementGhost`, `clearPlacement`, `beginPlaceExistingEvent`, `placeElementAt`, `applyBuilderToSelected`, `reportTimelinePlacementFeedback`

### `document/domains/annotationStore.ts`

`addAnnotation`, `updateAnnotation`, `deleteAnnotation`

### `document/domains/selectionStore.ts`

`selectedId`, `selectedMovementIds`, `selectedAnnotationId`, `deselectAll`, `toggleMovementSelection`, `clearMovementSelection`

### `document/domains/clipboardStore.ts`

`eventClipboard`, `pasteRinkAnchor`, `copyEvent`, `pasteEvent`, `duplicateEvent`

### `document/domains/musicStore.ts`

`audioUrl`, `musicNotice`, `attachMusic`, `clearMusic`, `getLoadedAudioBytes`, `getLoadedAudioMime`

### `document/domains/transportStore.ts`

`currentTime`, `isPlaying`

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

- [docs/STORE_REFACTOR.md](../../../docs/STORE_REFACTOR.md) — extraction order
- [docs/RUNTIME.md](../../../docs/RUNTIME.md) — engine vs document boundary
