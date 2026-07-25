# Glass theme (locked)

*Last updated: 2026-07-24 — Light **Glass** + dark **Smoked Glass** signed off.*

Coach-facing liquid-glass pair. **Do not change preset bundles or shell wiring without updating `liquid-glass-test.ts` lock hashes and manual sign-off.**

## Presets

| Chip | Preset id | Mode | Material bundle |
|------|-----------|------|-----------------|
| **Glass** | `glass` | light only | `glassLightMaterial` |
| **Smoked Glass** | `smoked-glass` | dark only | `smokedGlassMaterial` |

- Still **8 light / 8 dark** coach chips (Glass and Smoked Glass are mode-exclusive siblings).
- **Mode toggle** swaps `glass` ↔ `smoked-glass` via `THEME_MODE_PAIRS` in `studioTheme.ts` (not Ice fallback).
- Stored prefs migrate: `glass` in dark → `smoked-glass`; `smoked-glass` in light → `glass`.

## Glass light — locked bundle

| Knob | Value | Notes |
|------|-------|-------|
| `paneBg` / `paneHeader` | 0 / 0 | No pane fill — blur + saturation only |
| `blur` / `saturation` | 4 / 2 | Light vibrancy frost (max saturation) |
| `elevationStyle` | `glow` | Hairline border — **not** drop shadow |
| `glowStrength` | 0 | Pane glow off (dev slider at 0) |
| `edgeRim.strength` | 0.52 | Near-side rim |
| `gradient.kind` | `liquidGlass` | Unified pane lens |
| `chromaDerive` | `iceDepth: 1`, `rinkGlowStrength: 0` | Full ice field |

**Light-only shell tokens:** `--material-pane-prism-ring` (conic spectral edge), `--material-pane-bevel-shade` (bottom thickness pool).

## Smoked Glass dark — locked bundle

| Knob | Value | Notes |
|------|-------|-------|
| `paneBg` / `paneHeader` | 0.055 / 0.058 | Smoked lens |
| `blur` / `saturation` | 20 / 1.62 | Vibrancy |
| `elevationStyle` | `auto` | Resolves to glow in dark; `glowStrength: 0` |
| `chromaDerive` | `iceDepth: 0.35`, `rinkGlowStrength: 0` | Dimmed rink |

No prismatic ring / bevel-shade tokens in dark (light-only pipeline branch).

## Shell wiring (critical)

Liquid-glass CSS in `materialShell.css` is gated on:

```html
<div class="studio-root" data-material-gradient="liquidGlass">
```

**`syncStudioMaterialShell()`** sets `data-material-gradient` on `.studio-root` and `.studio`. Called on every theme apply and when the studio mounts via **`studioMaterialShellMount`** (`DockStudioShell` + floating `.studio` in `App.svelte`).

If panes look flat/opaque, verify `data-material-gradient="liquidGlass"` on `.studio-root` in devtools.

## Timeline

Under liquid glass, timeline keeps **pane backdrop frost** but disables **pane lens** (`::before` / `::after`) so lanes stay flat (no per-lane glow).

## CI lock hashes

`liquid-glass-test.ts` pins SHA-256 of material + glass + pane shadow tokens:

| Bundle | Hash (prefix) |
|--------|----------------|
| Glass light | `2b75b4eec830…` |
| Smoked Glass dark | `2fdc4b7292f1…` |

Changing `showcasePresets.ts` bundles or `materialPipeline.ts` liquid-glass branch requires recomputing hashes (see test file comment).

## Related

- `docs/MATERIAL_ACCEPTANCE.md` — manual checklist (signed off 2026-07-24)
- `docs/APPEARANCE_PANEL.md` — coach chip matrix
- `docs/MATERIAL_LAYER.md` — pipeline + `liquidGlass` strategy
