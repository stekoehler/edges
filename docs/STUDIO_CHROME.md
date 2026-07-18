# Studio chrome & rink glyph map

Reference for the Studio shell layout shipped 2026-07-18. Complements `docs/DESIGN_STUDIO.md` (design intent) and `docs/PACKAGE.md` (export).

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
