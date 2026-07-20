# Studio chrome & rink glyph map

Reference for the Studio shell layout shipped 2026-07-18. Complements `docs/DESIGN_STUDIO.md` (design intent), `docs/DESIGN_CONTROLS.md` (control tiers + interaction grammar), and `docs/PACKAGE.md` (export).

## Top bar

| Zone | Contents |
|------|----------|
| Left | `EDGES` · program title · **Short \| Free** · autosave · mode hints |
| Right | Undo · Redo · **Program ▾** · **Edit ▾** |

### Program ▾

1. New program… (⌘N)
2. Open .edges…
3. Export block: **Include music** toggle switch · **Share .edges** · Download (when ready)
4. Versions…
5. Clear program…

### Edit ▾

Undo · Redo · Clear ice · Deselect

## Timeline pane header (transport)

**Timeline** label on the left; transport controls right-aligned in the same header row:

`timecode` · scrolling track title · ▶/⏸ · **Music ▾**

The pane title hides only when the header is narrower than ~340px (container query), so music controls keep space on a squeezed pane.

**Music ▾:** Attach… · Remove · Beats…

Timeline zoom: **0.25×–32×** (log slider + ⌘/Ctrl+scroll). At 0.25× the visible window is 4× program duration.

## Design pane

**Draw path** / **Cancel draw** toggle in `BuilderPane` header (+ rink context menu).

## Welcome / boot

| Priority | Behaviour |
|----------|-----------|
| 1 | Workspace autosave snapshot → resume |
| 2 | No snapshot → welcome screen (no silent demo load) |

Welcome: **New program** · **Open .edges…** · *Open sample program* (tertiary).

`createBlankProgram()` → format 0.4, empty events, competition context seeded from athlete profile; ruleset auto-derived via `rulesetResolver.ts`.

## Context pane (floating)

Tabs: **Skater** (identity + roster) · **Program** (competition context + ruleset resolution) · **Config** (consent, glide speed, studio prefs). See `docs/PROGRAM_CONTEXT.md`.

## Rink map glyphs

| Kind | Mark | Progress colour |
|------|------|-----------------|
| Jump | ▲ triangle | Fill |
| Spin | ↻ in white circle | Ring stroke (`ringColorForProgress`) |
| Step / StSq / turn | ● filled circle | Fill |
| Expression / ChSq / Cho / `choreo` | ■ filled square | Fixed forest green |
| Pose | ▽ in white circle | Ring stroke |
| Coach annotation | `*` in white circle | Coral glyph |
| Transition | *(none)* | Path only |

Unicode badges (`RinkGlyphBadge.svelte`): glyph ink is **fixed** for contrast; early program progress no longer washes out ↻ on white ice.

Constants: `app/src/lib/studio/glyphs.ts` · logic: `markerGlyphForEvent()` in `placement.ts`.

## Key modules

| Module | Role |
|--------|------|
| `StudioTopBar.svelte` | Shell row |
| `ProgramMenu.svelte` | File I/O + share export |
| `EditMenu.svelte` | Spatial + history actions |
| `TimelineTransportBar.svelte` | Transport strip |
| `MusicManageMenu.svelte` | Attach / remove / beats |
| `shareExport.ts` | Headless Share .edges |
| `programFactory.ts` | Blank program defaults |
| `timelineView.ts` | Zoom 0.25–32, pan, playhead anchor |

## Verification

```bash
cd app && npm run check
uv run python scripts/ci_gate.py
```

Targeted TS checks: `program-factory-test.ts`, `timeline-zoom-test.ts`, `placement-glyph-test.ts`.

## Known limits (v1)

- Program menu export blob is revoked on document change / unmount; re-Share after Open/New.
- Share in flight is discarded if the document changes before export completes.
- Boot: explicit New/Open/Sample during snapshot load wins over late autosave restore.
- Pan wheel on timeline only when zoom > 0.25×.
- `kind=pose` renders when placed; no builder tab yet.
- Pairs second-skater glyph deferred.

## Stretch goals (AI / future sessions)

### Responsive pane layout

**Problem:** Floating panes are manually positioned; inside a pane, form grids can clip (narrow) or waste height (wide). Roster matrices use fixed row-label column widths (`docs/DESIGN_CONTROLS.md`); field grids use `minmax(0, 1fr)` + container breakpoints.

**Not in scope:** Auto rearranging *inter-pane* positions on the canvas (would fight saved layouts and muscle memory).

**Phased approach:**

| Phase | Scope | Effort | Outcome |
|-------|--------|--------|---------|
| **A — Density contract** | Shared `@container` recipes on `.pane-fill` / `.pane-responsive` | ~½ day | Context, Program, PCS, Protocol detail reflow at 1/2/3/4 columns without clipping |
| **B — Context wide mode** | Structural split: skater column + roster column when pane inline size > ~480px | ~1 day | Shorter Context on ultrawide; validate with choreographer |
| **C — Protocol / Design wide** | Protocol: table + detail side-by-side; Design: builder tabs + preview row | ~1–2 days | Only if B proves useful |

**Implementation notes:**
- Use `container-type: inline-size` on pane body (not window breakpoints).
- Keep HTML stable in Phase A (CSS only); Phase B needs optional wrapper skeletons per pane.
- Do not auto-change user's saved `paneLayout` JSON — layout mode follows **measured pane size** only.

**Acceptance (Phase A):** resize Context to 240px / 400px / 600px — no horizontal clip; grids step down columns; no regression to pane drag/z-index stack.
