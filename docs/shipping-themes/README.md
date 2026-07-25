# Shipping theme review kit

Pair **code/JSON** with **screenshots** when reviewing each coach shipping theme with another agent.

**Git:** `bundles/`, `manifest.json`, and `screenshots/*.png` are gitignored — regenerate and capture locally.

## Quick start

```bash
cd app && npx vite-node scripts/export-shipping-theme-bundles.ts
```

This refreshes `bundles/*.json` and `manifest.json`. Drop PNGs in `screenshots/` using the filenames in the manifest (e.g. `ice-light.png`).

## Coach pool (8 light / 8 dark)

| Light | Dark |
|-------|------|
| Ice | Ice |
| Frost | Frost |
| Slate | Slate |
| Lavender | — |
| Catppuccin | Catppuccin |
| Lume Slate | — |
| Prism | Prism |
| Glass | Smoked Glass |
| — | Nocturne |
| — | Quicksilver |

**16 review units** total (one JSON + one screenshot per applicable mode).

## Screenshot frame (visual layer)

Use the same crop for every theme so comparisons are fair:

1. Apply the theme chip in **Appearance** (correct light/dark mode).
2. Open a representative program (short program with elements on timeline is fine).
3. Capture **full Studio** — top bar, rink, timeline, and at least one side pane (Athlete or Design).
4. Save as `screenshots/{preset-id}-{mode}.png` (see `manifest.json`).

Optional second shot per theme: Appearance panel open on the active chip (only if you want material/chip fidelity called out separately).

## JSON bundle shape (code layer)

Each `bundles/{id}-{mode}.json` contains:

| Section | Purpose |
|---------|---------|
| `sourceFiles` | Where to edit anchors/material in git |
| `authoring` | Preset definition as stored in code |
| `runtime.prefs` | Resolved `StudioThemePrefs` after apply (what localStorage holds) |
| `runtime.cssVars` | Key derived CSS tokens (surfaces, glass, material, rink) |
| `runtime.trackLanes` | Lane colours for timeline review |
| `screenshot` | Expected PNG path |

## Agent handoff prompt (copy/paste)

```
Review shipping theme: {label} ({mode})

1. Code: read docs/shipping-themes/bundles/{slug}.json
   - authoring = source-of-truth knobs
   - runtime = what the app actually renders
   - sourceFiles = files to change

2. Visual: inspect docs/shipping-themes/screenshots/{slug}.png

3. Report:
   - Coherence with EDGES design language (ice field, blade traces, video-editor density)
   - Contrast / legibility (ink on ice, edge on ice, lane separation)
   - Material character (glass vs flat vs iridescent vs metal)
   - Any mismatch between JSON intent and screenshot
   - Concrete change list (anchor hex, material knob, or derive value)
```

## Source map

| Preset ids | Primary source |
|------------|----------------|
| ice, frost, slate, lavender | `app/src/lib/theme/themePresets.ts` |
| catppuccin | `app/src/lib/theme/themePresets.ts` (COMMUNITY_PRESETS) |
| prism, lumeslate, glass, smoked-glass, quicksilver | `app/src/lib/theme/showcasePresets.ts` |
| nocturne | `paletteProposalTemplates.ts` + `paletteProposalDark.ts` |

Locked pairs: see [`GLASS_THEME.md`](../GLASS_THEME.md) (Glass / Smoked Glass).

## Related

- [`APPEARANCE_PANEL.md`](../APPEARANCE_PANEL.md) — coach chip matrix
- [`COLOR_TOKENS.md`](../COLOR_TOKENS.md) — token glossary
- [`MATERIAL_ACCEPTANCE.md`](../MATERIAL_ACCEPTANCE.md) — manual material checklist
