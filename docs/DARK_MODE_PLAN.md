# Dark mode — transition plan

*Status: foundation shipped + material v2 + showcase bundles. Replaces stale `DARK_MODE.md`. Last updated: 2026-07-22.*

## Goal

Dark mode is **not** color inversion. It requires a `ThemeMode` parameter on the existing anchor → OKLCH derivation pipeline so glass, surfaces, and elevation resolve differently per mode while the 8 program/chrome anchors stay author-set.

## Mode axis

```
StudioThemePrefs → ThemeInput { anchors, glass, system, mode, derive }
  → deriveThemeSpec(mode, derive) → deriveGlass / deriveSurfaces
  → buildTheme → buildChromeTokens(scrim) + buildElevationTokens(mode)
  → applyThemeCssVars on :root
```

| Layer | Mode behavior |
|-------|----------------|
| **Author-set** | 8 anchors, warn/success, glass opacity knobs, lane clip alphas |
| **Mode-aware** | Scrim base, glass rgba, input/popover surfaces, ice depth, shadows/glows |
| **Invariant math** | Palette ladder, blade/annotation families, lanes, rink lines, status chrome |

### Types

- `ThemeMode`: `'light' | 'dark'`
- `ThemeDeriveConfig`: `veilStrength`, `iceDepth`, `elevationStyle` (`auto` \| `shadow` \| `glow`), `glowStrength`

### Defaults

| Context | Light | Dark |
|---------|-------|------|
| First load | `mode: 'light'` | — |
| Veil tint | 0.12 | 0.30 |
| Ice surface depth | 0 (generic) / **0.8 (Ice preset)** | 0 |
| Elevation | auto | auto |
| Pane glow | 0 | 0 |

- **No `prefers-color-scheme`** this pass — explicit Light/Dark toggle only.
- **Ice default anchors:** `anchors.default.json` (tint `#7892b0`, pane fill `0`).
- **Static build parity:** `theme:build` applies `defaultDeriveForPreset('ice', 'light')` so generated CSS matches runtime Ice.

### Preset bundles

| Preset group | `darkAnchors` | `darkMaterialBundle` |
|--------------|---------------|----------------------|
| Ice (shipped) | `anchors.dark.json` | — |
| Frost, Ember, Slate (shipped) | Hand-tuned in `themePresets.ts` | — |
| Tangerine (shipped) | Warm orange UI; cool teal content | — |
| Catppuccin (community) | Latte / Mocha published palette | — |
| Palette proposals (6) | `paletteProposalDark.ts` | — |
| Glass (showcase) | Cool grey anchors | `glassLightMaterial` — prismatic lens + vibrancy |
| Smoked Glass (showcase) | Cool grey anchors | `smokedGlassMaterial` (blur, saturation, pane opacity) |
| Quicksilver / Prism (showcase) | Paired dark anchors | Optional material overrides |

Legacy chip ids (`dark-proof`, `*-night`) redirect via `LEGACY_PRESET_REDIRECT`.

## Runtime prefs (`studioTheme.ts`)

- **Storage:** `edges.studio.theme.v3` (v2/v1 migrated on read).
- **`presetId`:** Drives chip highlight; reconciled on load and every prefs save — cleared when anchors/glass no longer match the preset bundle.
- **Mode toggle:** Swaps paired `darkAnchors` and optional `darkMaterialBundle` when prefs still match the active preset; **derive knobs preserved** across light/dark.
- **Derive on reload:** `defaultDeriveForPreset(presetId, mode)` + `chromaDeriveForPreset()` fill missing fields (Ice light → `iceDepth: 0.8`).
- **Material radius:** `material.radius.window` / `control` (defaults 20px / 12px) persist in prefs; independent of chroma preset match.

## Scrim model

Light scrim endpoint: `mixOklch(surface, '#ffffff', t_light)` then `tintWashOklch(..., surface, veilStrength)`.

Dark scrim endpoint: `mixOklch(ink, surface, t_dark)` then surface tint wash.

Implementation: [`scrim.ts`](../app/src/lib/theme/scrim.ts). All former `rgba(255,255,255,α)` glass/input/popover tokens use `scrimRgba(scrimHex, α)`.

## Elevation

| Style | Tokens |
|-------|--------|
| Light / shadow | Ink drop-shadows (`--shadow-ink-pane*`, etc.) |
| Dark / glow | Frost border + accent glow (no drop shadow) |
| auto | shadow when light, glow when dark |

**Pane glow** slider visible only in dark mode or when Elevation is set to Glow.

## Appearance UI

- **Top:** Light / Dark toggle (filters theme chip pool)
- **Themes:** flat shipping pool — 8 light / 8 dark chips; see [`APPEARANCE_PANEL.md`](APPEARANCE_PANEL.md) for matrix (Quicksilver + Nocturne + **Smoked Glass** dark-only; Lavender + Lume Slate + **Glass** light-only)
- **Advanced:** swatches, saved appearances, corners, Theme developer (WIP + archived lab presets)
- **Corners:** Window (pane shell) + Control (buttons/inputs/chips) — coach tier
- **Glass grid (dev):** blur, saturation, pane controls, veil, ice depth, elevation tri-toggle; pane glow when applicable
- **Reset:** restores Ice defaults including `iceDepth: 0.8`, window 20px, control 12px

## Deferred

- `shadowStrength` — continuous light-mode shadow intensity
- Per-preset dark **glass** overrides (border lock only today)
- `prefers-color-scheme` auto-detect
- Production polish pass on shipped dark palettes (visual review)

## References

- Anchors (light): [`anchors.default.json`](../app/src/lib/theme/anchors.default.json)
- Anchors (Ice dark): [`anchors.dark.json`](../app/src/lib/theme/anchors.dark.json)
- Proposal dark bundles: [`paletteProposalDark.ts`](../app/src/lib/theme/paletteProposalDark.ts)
- Showcase bundles: [`showcasePresets.ts`](../app/src/lib/theme/showcasePresets.ts)
- Presets: [`themePresets.ts`](../app/src/lib/theme/themePresets.ts)
- Material pipeline: [`materialPipeline.ts`](../app/src/lib/theme/materialPipeline.ts), [`MATERIAL_LAYER.md`](MATERIAL_LAYER.md)
- Derivation: [`deriveTheme.ts`](../app/src/lib/theme/deriveTheme.ts), [`buildTheme.ts`](../app/src/lib/theme/buildTheme.ts)
- Runtime: [`studioTheme.ts`](../app/src/lib/studio/studioTheme.ts)
- Portable architecture: [`DESIGN_SYSTEM_ARCHITECTURE.md`](DESIGN_SYSTEM_ARCHITECTURE.md)
- Baseline: [`theme-baseline.json`](theme-baseline.json)
