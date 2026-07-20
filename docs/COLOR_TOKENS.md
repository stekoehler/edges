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
| D7 | Parity test: exact match vs `theme-baseline.json` (re-sync after anchor/derivation edits) |
| D9 | `slate` anchor (`#646d78`) = neutral grey axis; not derived from accent |
| D8 | Literal-color guard: **enforce** — fails CI above 50 component literals |

---

## Anchors (inputs — coaches edit these in Phase 4)

| Anchor | Hex | Role |
|--------|-----|------|
| `surface` | `#f7fbfc` | App body, ice field base |
| `ink` | `#2e4a63` | Primary text, blade traces |
| `accent` | `#769fcd` | Selection, jumps, element semantic |
| `slate` | `#646d78` | Neutral grey — muted text, ruler/music lanes, grids |
| `warm` | `#cc584a` | Playhead, pins, warnings, ember |
| `movement` | `#bfcc76` | Steps/choreo semantic |
| `depth` | `#01403a` | Forest / theatrical semantic |
| `teal` | `#04bfad` | Path-draw, skater, theatrical clip |
| `chapters` | `#6b5b95` | Chapter lane |

### Glass config (`glass` in anchors file)

Opacity knobs (0–1); white fill + frost-tinted edge computed at build time.

| Key | Default | Maps to |
|-----|---------|---------|
| `paneBg` | `0.12` | `--glass-bg` |
| `paneHeader` | `0.20` | `--glass-bg-header` |
| `border` | `0.42` | `--glass-border` |
| `edge` | `0.28` | `--glass-edge` (frost RGB) |
| `highlight` | `0.55` | `--glass-highlight` |
| `veil` | `paneBg + 0.02` | `--surface-glass-veil` |
| `faint` | `paneBg × 0.67` | `--surface-glass-faint` |
| `insetHighlight` | `0.85` | `--inset-glass-highlight` |

---

## Derived roles (generated — do not hand-edit)

| Family | CSS tokens | Source |
|--------|------------|--------|
| Palette | `--palette-100`…`400` | OKLCH: `surface` → `slate` frost → light `accent` kiss at 300 |
| Surfaces | `--ice`, `--ice-surface`, `--canvas-void`, `--frost`, … | Derived from palette (`deriveSurfaces`) |
| Ink | `--ink`, `--blade`, `--edge` | ink.* |
| RGB companions | `--frost-rgb`, `--accent-rgb`, `--ink-rgb`, `--slate-rgb` | Derived from palette/ink |
| Chrome borders | `--border-frost`, `--border-frost-subtle`, `--border-accent`, … | frost/accent RGB + opacity |
| Chrome surfaces | `--surface-input`, `--surface-popover`, `--surface-frost`, … | white/frost alpha stacks |
| Chrome interaction | `--hover-accent`, `--active-accent-border`, `--focus-accent-ring` | accent RGB |
| Chrome shadow | `--shadow-ink`, `--shadow-ink-pane`, `--shadow-ink-clip` | ink RGB |
| Grid lines | `--grid-major` … `--grid-fine` | slate RGB |
| Accents | `--accent-sage`, `--accent-coral`, `--accent-teal`, … | anchor mapping |
| Lanes | `--track-*` | `TRACK_LANES.*.color` |
| Glass | `--glass-*`, `--surface-glass-*` | `glass` opacity config in anchors file → `deriveGlass()` |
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

Phase **2** complete — `color-literals-guard.ts` enforces cap (0 literals).  
Phase **3** — palette/surfaces/lanes derived in `deriveTheme.ts` + `oklch.ts`; contrast in `theme-derivation-test.ts`.

---

## Related

- [`DESIGN_IDENTITY.md`](DESIGN_IDENTITY.md) — principles (defers here for hex)
- [`DARK_MODE.md`](DARK_MODE.md) — Phase 5 dark anchors
- [`data/render-themes/default.studio.json`](../data/render-themes/default.studio.json) — regenerated on theme build
