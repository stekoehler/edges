# Store refactor plan (`store.ts`)

*Status: **Phase 3 shipped** (2026-07-22) — `store.ts` is a ~184-line facade re-exporting `document/core.ts` + 14 domain modules. Open P2 items in `docs/WP01_KNOWN_ISSUES.md`. Living contract: `app/src/lib/document/ARCHITECTURE.md`.*

## Why this exists

`app/src/lib/store.ts` (~1,965 lines, ~113 exports) is the central mutation hub for Studio. The app works because every edit funnels through one spine — **do not change that contract** when extracting code.

## The spine (never split)

```text
updateProgram(mutator)
  → pushProgramHistory (optional)
  → applyChoreoSequenceSync
  → applyStepSequenceSync
  → repairPathLegs
  → program.set(...)
```

`program` writable and `updateProgram` stay together in a small **document core** module. All other stores call `updateProgram`; nothing writes `program` directly except core load/save paths (`setPackage`, `restoreProgramVersion`, undo/redo).

## Pattern already proven in this repo

These were extracted without changing component imports:

| Module | Re-exported from `store.ts` |
|--------|------------------------------|
| `studio/programHistory.ts` | `canUndo`, `canRedo`, `undo`, `redo` |
| `studio/documentAutosave.ts` | checkpoint / autosave hooks |
| `studio/canvasView.ts` | `canvasZoom` |
| `studio/studioConfig.ts` | `studioConfig`, `setStudioConfig` |

Components always `import { … } from '$lib/store'` (or `../../store`). **That import path must not change.**

## Safe approach: facade + strangler

**Living contract:** [`app/src/lib/document/ARCHITECTURE.md`](../app/src/lib/document/ARCHITECTURE.md) — export inventory, persistence map, rules R1–R7, CI `scan_document_modularity`.

```text
Components (unchanged imports)
        ↓
   store.ts          ← thin barrel; re-exports only
        ↓
  documentCore.ts   ← program, loaded, updateProgram, setPackage, applySequenceSync
        ↓
  rosterStore.ts, chapterStore.ts, pathStore.ts, …
```

### Rules

1. **Zero component import changes** per extraction step.
2. **One domain per PR/session** — run `uv run python scripts/ci_gate.py` after each.
3. **Mechanical moves only** — no behavior edits in the same change as an extraction.
4. **Internal modules import `documentCore` directly** — not the barrel — to avoid circular deps.
5. **Stop if anything feels wobbly** — partial extraction is fine indefinitely.

## Extraction order (lowest risk first)

| Step | Target | Risk | Notes |
|------|--------|------|-------|
| 1 | Roster / athlete | Very low | `athleteProfile`, roster toggles |
| 2 | Chapters | Very low | CRUD + `activeChapter` filter |
| 3 | Context menus | Very low | `rinkMenu`, `chapterMenu`, `annotationMenu` |
| 4 | Clipboard | Low | copy / paste / duplicate |
| 5 | Music | Low | `attachMusic`, `audioUrl`, `musicNotice` — retest open/export |
| 6 | Annotations | Medium | timeline coupling |
| 7 | Placement ghost | Medium | physics + timeline feedback |
| 8 | Path draw session | Higher | heavy `get(program)` usage |
| 9 | Sequence compile | Higher | StSq/ChSq compile blocks |

**Recommendation:** stop after step 5 unless maintenance pain is real. Steps 8–9 only when a new surface (e.g. Rinkside) needs a clear read-only slice.

## What would break the app

- Alternate mutation paths that skip sequence sync or path repair.
- Splitting `program` so some modules call `.set()` without `updateProgram`.
- Big-bang refactors touching all ~30 import sites at once.
- Mixing behavior changes into extraction PRs.

## When to start

- Merge conflicts or lost-in-file pain in `store.ts` during active feature work.
- **Not** preemptively while Studio is stabilizing — dead-code removal is safe; spine surgery is not urgent.
