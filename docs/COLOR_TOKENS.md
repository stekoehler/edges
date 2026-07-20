# Color tokens — anchor / role system

*Authoritative input: [`app/src/lib/theme/anchors.default.json`](../app/src/lib/theme/anchors.default.json)*  
*Generated output: [`app/src/generated/theme.css`](../app/src/generated/theme.css) + [`theme.ts`](../app/src/generated/theme.ts)*  
*Frozen parity reference: [`theme-baseline.json`](theme-baseline.json)*  
*Last updated: 2026-07-20*

Run `npm run theme:build` (from `app/`) after editing anchors. `ci_gate.py` runs build + parity test.

---

## Decisions (locked 2026-07-20)

| ID | Decision |
|----|----------|
| D1 | Notes lane label `#e85d4a` = derived `laneNotes` (brighter than `warm` anchor `#cc584a`) |
| D2 | `--status-info` / `--success` = blue `#769fcd`; green checkmarks use `--status-success-text` |
| D3 | `teal` is a semantic anchor (`#04bfad`); theatrical **clip** uses teal RGB, label uses `#028a7d` |
| D4 | `chapters` purple `#6b5b95` stays a named anchor |
| D5 | Elements lane `#3d7dd6` = derived `laneElements` off `accent` |
| D6 | `buildTheme.ts` is pure TS (build-time + future client-side) |
| D7 | Parity test: exact match vs `theme-baseline.json` |
| D8 | Literal-color guard: report-only until Phase 2 complete |

---

## Anchors (inputs — coaches edit these in Phase 4)

| Anchor | Hex | Role |
|--------|-----|------|
| `surface` | `#f7fbfc` | App body, ice field base |
| `ink` | `#2e4a63` | Primary text, blade traces |
| `accent` | `#769fcd` | Selection, jumps, element semantic |
| `warm` | `#cc584a` | Playhead, pins, warnings, ember |
| `movement` | `#bfcc76` | Steps/choreo semantic |
| `depth` | `#01403a` | Forest / theatrical semantic |
| `teal` | `#04bfad` | Path-draw, skater, theatrical clip |
| `chapters` | `#6b5b95` | Chapter lane |

---

## Derived roles (generated — do not hand-edit)

| Family | CSS tokens | Source |
|--------|------------|--------|
| Palette | `--palette-100`…`400` | Explicit in anchors file (Phase 3: surface↔accent ladder) |
| Surfaces | `--ice`, `--ice-surface`, `--canvas-void`, `--frost`, … | surfaces.* in anchors file |
| Ink | `--ink`, `--blade`, `--edge` | ink.* |
| RGB companions | `--frost-rgb`, `--accent-rgb`, `--ink-rgb`, `--slate-rgb` | Derived from palette/ink |
| Chrome borders | `--border-frost`, `--border-frost-subtle`, `--border-accent`, … | frost/accent RGB + opacity |
| Chrome surfaces | `--surface-input`, `--surface-popover`, `--surface-frost`, … | white/frost alpha stacks |
| Chrome interaction | `--hover-accent`, `--active-accent-border`, `--focus-accent-ring` | accent RGB |
| Chrome shadow | `--shadow-ink`, `--shadow-ink-pane`, `--shadow-ink-clip` | ink RGB |
| Grid lines | `--grid-major` … `--grid-fine` | slate RGB |
| Accents | `--accent-sage`, `--accent-coral`, `--accent-teal`, … | anchor mapping |
| Lanes | `--track-*` | `TRACK_LANES.*.color` |
| Glass | `--glass-*` | glass.* |
| Rink | `--rink-*` | rink.* |
| Status | `--warn`, `--status-error`, `--status-success-text`, … | status.* (fixed hues) |

Legacy alias: `--success` → `--status-info` (blue).

---

## Timeline lanes (`TRACK_LANES`)

| Lane | Label color | Clip fill |
|------|-------------|-----------|
| ruler | `#4a6278` | `rgba(74,98,120,0.3)` |
| elements | `#3d7dd6` | `rgba(61,125,214,0.78)` |
| steps | `#7fa318` | `rgba(127,163,24,0.82)` |
| music | `#5c6b7a` | `rgba(92,107,122,0.58)` |
| expression (Notes) | `#e85d4a` | `rgba(232,93,74,0.75)` |
| theatrical (Expression) | `#028a7d` | `rgba(4,191,173,0.68)` — clip uses teal |
| chapters | `#6b5b95` | `rgba(107,91,149,0.58)` |

Clips computed by `clipRgba(clipColor ?? color, clipAlpha)` in `buildTheme.ts`.

---

## Progress fills (rink element badges)

`#eef6fc` → `#2e4a63` (8 steps). `ringColorForProgress()` uses `ACCENTS.slate` on the three palest fills.

---

## Literal migration status

Phase **2a** migrated chrome in: `FloatingPane`, `TrackTimeline`, `TimelineSecGrid`, `DecimalStepper`, context menus, `ChapterCreateDialog`, `TimelineZoomControls`, global `ui-select` / `.btn-secondary`.

Run `color-literals-guard.ts` for current count. Phase 2b–2d: status colors, rink/path literals, builders.

---

## Related

- [`DESIGN_IDENTITY.md`](DESIGN_IDENTITY.md) — principles (defers here for hex)
- [`DARK_MODE.md`](DARK_MODE.md) — Phase 5 dark anchors
- [`data/render-themes/default.studio.json`](../data/render-themes/default.studio.json) — regenerated on theme build
