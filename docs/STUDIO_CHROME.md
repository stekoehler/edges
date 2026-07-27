# Studio chrome & rink glyph map

Reference for the Studio shell layout shipped 2026-07-18. Complements `docs/DESIGN_STUDIO.md` (design intent), `docs/DESIGN_CONTROLS.md` (control tiers + interaction grammar), and `docs/PACKAGE.md` (export).

## Top bar

| Zone | Contents |
|------|----------|
| Left | `EDGES` · program title · **Short \| Free** · **Fixed \| Floating** · autosave · mode hints |
| Right | **[Undo · Redo · File · Edit]** (icon cluster) · Settings |

File, Edit, and Settings use **icon-only** Material triggers (no visible label; tooltip + `aria-label` carry the name). Undo/redo share the same square `icon-btn` grammar. The four sit in a light `.chrome-cluster` strip; Settings stays separate as a utility control.

### File ▾

1. New program… (⌘N)
2. Open .edges…
3. Export block: **Include music** / **Include athlete** toggles · **Share .edges** · **Download** (enabled only when export matches current toggles)
4. Versions…
5. Clear program…

### Edit ▾

Undo · Redo · Clear ice · Deselect

### Settings

Top-bar **settings** Material Symbol opens the Settings overlay. **⌘,** toggles it;
**Escape** or **Done** closes. Panes stay mounted underneath.

**Personalization tab** — timeline glide-overlap blocking; rink path markers, element numbering, and
chapter marker rings; coverage heatmap toggle; stretch floor steppers (consent-gated). Glide speed and
default success rate live on **Context → Athlete** (`AthletePathRosterPanel`), not Settings.

**Timeline** label on the left; **Ripple** chip immediately after the title; transport controls right-aligned in the same header row:

`Ripple` · `timecode` · scrolling track title · ▶/⏸ · **Music** (icon)

Ripple toggles `rippleTimelineMoves` (same pref as Personalization). **Space** play/pause; **,** / **.** nudge
playhead ±1 beat. Full shortcut list: `docs/STUDIO_SHORTCUTS.md`. The pane title hides only when the
header is narrower than ~340px (container query), so music controls keep space on a squeezed pane.

**Music** (ghost transport control — no frosted pill): Attach… · Remove · Beats…

`MenuButton` supports `iconOnly` with `appearance`: **`icon`** (top-bar square) or **`ghost`** (timeline transport row).

## Docked pane layout (default)

Flush **4-pane grid** below the top bar: Context | Design + rink | Protocol over Timeline. No gaps between panes; **internal corners are square**; **outer corners only** use `--material-pane-radius` (Design pane has no dock corner radius). Liquid-glass themes add `--material-pane-inset-highlight` bevel on exterior dock corners only (`dock-corners-*` on Context, Protocol, Timeline).

| Area | Pane | Notes |
|------|------|--------|
| Left column | Context | Spans rows 1–2 |
| Top center | Design | Builder bar |
| Center | Rink canvas | `InfiniteCanvas` in grid cell — not under side panes |
| Right column | Protocol | Spans rows 1–2 |
| Bottom | Timeline | Full width |

**Splitters:** four draggable gutters (6px hit target); ratios persist in `edges.studio.dock.v1`. Hidden when the adjacent pane is minimized.

**First-open splits (no saved `dock.v1`):** `dockLayout.ts` scales pixel targets from a **1200×800 reference** to the current studio viewport (side columns, Design bar, Timeline row), then stores ratios only after the coach drags a gutter. Floating → Fixed and **Reset dock splits & floating positions** recompute from the live viewport (reset clears saved dock geometry first). Saved ratios from a prior session are unchanged on reload.

**Minimize:** every pane header has a **right-aligned** minimize control (`_` expanded · `+` minimized) in **docked and floating** modes. Docked side panes (Context/Protocol) minimize to a **34px vertical strip** with rotated title. **Floating** mode minimizes panes to a **36px icon** on the **left edge** (fixed column: Context → Design → Timeline → Protocol top-to-bottom) with a **distance-scaled shrink-to-rail animation** (380–680ms geometry by horizontal travel; left-edge panes stay at the minimum; `prefers-reduced-motion` skips the tween). The rail is **hidden when all panes are expanded**; click an icon to restore the pane’s previous position and size (`floatRects` in `dock.v1`). When the rail is active, **upper panes** that vertically overlap the icon column bump right (~60px from studio left); **timeline and other lower bands** keep full width. **Context menus** use the same left gutter when the rail is active.

#### Floating rail icons (interim → Material Symbols)

**Shipped:** Google **Material Symbols** inline SVGs (`materialSymbols.ts` + `MaterialSymbol.svelte`) — Apache 2.0. `fill="currentColor"` inherits **`--text`** (Appearance → Text swatch); **`--accent`** on hover/highlight. Default render is softened (~74% icon opacity, slightly smaller than 24px nominal) so chrome stays light; hover restores full weight.

| Pane | Material symbol | Status |
|------|-----------------|--------|
| Context | `person` | shipped |
| Design | `draw` | shipped |
| Timeline | `timer` | shipped |
| Protocol | `assignment_turned_in` | shipped |

Also shipped on the same path data: top-bar **Settings** (`settings`), **Undo** / **Redo** (`undo` / `redo`), **File** / **Edit** menus (`folder`, `edit_document`), timeline **Music** menu (`audio_file`), transport **Play/Pause** (`play_circle` / `pause_circle`).

**Licensing (Material Symbols / Material Icons):** Apache License 2.0. Free for commercial and open-source use; modification allowed; **attribution appreciated but not required** per [Google’s Material Symbols guide](https://developers.google.com/fonts/docs/material_symbols). Compatible with EDGES AGPL core and the commercial layer (icons are embedded assets, not a separate licensed product). Do **not** imply Google endorses EDGES. If we accumulate many third-party assets, add a one-line credit in `NOTICE` (not required for a handful of inlined paths).

**Implementation:**

1. Paths live in `app/src/lib/studio/materialSymbols.ts` (comment: Apache 2.0 + [Material Symbols](https://fonts.google.com/icons)).
2. Render via `MaterialSymbol.svelte` (`viewBox="0 -960 960 960"`, `currentColor`).
3. Pane map: `PANE_RAIL_SYMBOLS` in `materialSymbols.ts`; rail uses `FloatingPaneRail.svelte`.

**Avoid:** Google Fonts CDN / variable icon font for the rail — conflicts with local-first delivery.

**Code:** `materialSymbols.ts`, `MaterialSymbol.svelte`, `floatPaneRail.ts`, `FloatingPaneRail.svelte`, `menuPosition.ts` (context-menu gutter).

**Float panes:** Top bar **Fixed \| Floating** segment control (same grammar as Short \| Free) or Settings → Layout → **Float panes**. Both call `setPaneLayoutMode()` and stay in sync. **Fixed** sets `dockPanesManual` (blocks auto-float on narrow viewports); **Floating** sets `floatPanesManual` (blocks auto-dock on wide). Below **960px** studio width, layout auto-floats only when neither manual flag is set.

**Persistence:** dock splits + minimize → `edges.studio.dock.v1`; floating positions → `edges.studio.panes.v5` (written only while floating).

**Element staging:** new rink placements without an explicit click position land at the unobscured viewport center (`rinkViewport.ts`), not a fixed top-left band.

**Field tint:** `.studio-field` on the studio root applies `--canvas-void` + spotlight/dot grid behind **all** panes in both Fixed and Floating modes (not only the rink cell).

**Chapters:** `+` opens anchored popover (name · start/end steppers · `Enter`/`Escape`) → focuses new chapter.

Timeline zoom: **0.25×–32×** (`−` / editable `×` readout / `+` stepper in ruler row + ⌘/Ctrl+scroll). `1×` = full program in view; double-click readout resets to `1×`. Type any value in range for fine control; ± uses multiplicative steps.

**Config → Timeline → Timeline Lanes:** hide Chapters or Notes lanes during authoring; minimize music row to standard lane height.

**Clip labels:** full text or hidden (no truncated fragments). Draggable clips left-align the label; narrow clips show color only. Logic: `timelineClipLabels.ts`.

### Timeline clip labels

| Lane | Label | Narrow clip |
|------|--------|-------------|
| Elements | ISU `element.code` | hide text (color only) |
| Movement — events | turn/step code or name | hide text |
| Movement — paths | `{m} m · ~{s} s` | hide text (dashed path style) |
| Theatrical | intent / label | hide text |
| Expression | note label (snippet) | hide text — coral block |

Rule: **full label or nothing** — never a truncated fragment (e.g. lone `15`). Full text remains in `title` on hover. Lane row labels are neutral dividers (no colored left-edge ticks).

**Notes lane:** block clips span min **1s**; element-linked notes match element duration until End is edited. `+` / double-click lane / rink **Add note…** open the note popover (Start/End steppers).

**Ruler:** hierarchical grain via `rulerTickPlan` in `timelineView.ts`:

| Zoom | Labels | Ticks |
|------|--------|-------|
| Full program | 10 s + 5 s | faint 1 s (unlabeled) |
| Medium | 10 s + 5 s + 1 s labels | optional 0.5 s half-ticks |
| High | 1 s labels (tier A) | 0.5 s tier B + 0.1 s tier C |
| Extreme | 1 s labels (tier A) | + 0.05 s tier C |

**Tier remap:** full view → 10 s / 5 s / 1 s use tiers A / B / C. High zoom → 1 s / 0.5 s / 0.1 s use the same three tiers (marks only below 1 s).

**Lane grid:** faint vertical lines (`TimelineSecGrid`) mirror the ruler tiers through every lane — 10 s / 5 s / 1 s at full view, stepping down to 0.5 s and sub-second at high zoom. Pointer-events off; major lines slightly stronger than sub-second grain.

Logic: `app/src/lib/studio/timelineClipLabels.ts` · `timeline-clip-labels-test.ts`.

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

Tabs: **Athlete** (identity + collapsible **Known elements** roster + path/roster) · **Program** (competition context + ruleset resolution + overlay attach). Settings (⚙) holds studio prefs, appearance, glyphs, compliance catalogue — see `docs/SETTINGS_SURFACE.md`. Athlete tab uses a **single scroll** (identity grid + roster section). See `docs/PROGRAM_CONTEXT.md`.

## Rink map glyphs

**WP-E (shipped):** data-driven markers via `glyphRegistry.ts` → `resolveGlyphSpec()` →
`RinkGlyphMarker.svelte`. Coach overrides live in `glyphPrefs.ts` (`coachPrefs.v1`); **Settings →
Glyphs** edits per-type shape/symbol/colors plus global size, outline, and glow.

| Kind | Default mark | Default container |
|------|--------------|-------------------|
| Jump | ▲ | Symbol only |
| Spin | ↻ | Circle on ice |
| Step / StSq / turn | ● | Circle (blade swatch) |
| Expression / ChSq / Cho / `choreo` | ■ | Square |
| Pose | ▽ | Circle on ice |
| Generic element | ● | Circle |
| Coach annotation | `*` | Circle (notes swatch) |
| Transition | *(none)* | Path only |

**Global display prefs (coach-local):** marker size **0.75×–2.00×** (0.05 step, default **1.0×**);
optional outline stroke from theme swatches; marker glow on/off (path-anchor teal during draw is separate).

Colors resolve through **Appearance swatch ids** (`elements`, `path`, `ice`, …) so markers track theme
changes. Progress-based fill washout removed — markers always render at chosen swatch colors.

**Zoom coupling (Personalization → Rink settings):** **Marker zoom coupling** stepper **0–1** in **0.1**
steps (`zoom^coupling`) — 0 keeps fixed screen-pixel size; 1 scales glyphs and labels with rink zoom;
0.5 is half coupling. Default **0.3**.

Unicode constants: `app/src/lib/studio/glyphs.ts` · event→kind: `markerGlyphForEvent()` in
`placement.ts` · legacy badge helper: `RinkGlyphBadge.svelte` (superseded on rink by
`RinkGlyphMarker.svelte`).

**Shape catalog (Settings → Glyphs → Shape):** visual SVG grid picker (`GlyphShapeSelect.svelte`);
catalog in `glyphShapeCatalog.ts` + `glyphShapeRender.ts` — **36** container shapes:

| Group | Shapes |
|-------|--------|
| Basic | Symbol only, circle, square, triangles, diamond, pentagon, hexagon |
| Stars | 5 / 4 / 6 / 8 / 12 / 16-point |
| Half-fill | Circle halves, square halves + diagonals |
| Icons | Ice skate, Cham spiral, circle X, square frame, lightning, teardrop, heart, cross, spin, arrows (4) |

Complex icons use Material path data (960×960 viewBox), scaled at render. **Symbol** column is a
separate curated Unicode picker (`GlyphSymbolSelect.svelte`) — optional mark inside the container.

## Key modules

| Module | Role |
|--------|------|
| `StudioTopBar.svelte` | Shell row |
| `ProgramMenu.svelte` | File I/O + share export |
| `EditMenu.svelte` | Spatial + history actions |
| `TimelineTransportBar.svelte` | Transport strip |
| `TimelineRippleToggle.svelte` | Ripple edit chip in Timeline pane header |
| `MusicManageMenu.svelte` | Attach / remove / beats |
| `shareExport.ts` | Headless Share .edges |
| `programFactory.ts` | Blank program defaults |
| `timelineView.ts` | Zoom 0.25–32, pan, playhead anchor |

## Verification

```bash
cd app && npm run check
uv run python scripts/ci_gate.py
```

Targeted TS checks: `program-factory-test.ts`, `timeline-zoom-test.ts`, `placement-glyph-test.ts`,
`glyph-registry-test.ts`.

## Known limits (v1)

- File menu export blob is revoked on document change / unmount; re-Share after Open/New.
- **Download** disables when Include music/athlete toggles change after Share — click **Share .edges** again to refresh the package.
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
