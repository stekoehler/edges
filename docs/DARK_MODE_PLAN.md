# Dark mode — transition plan

*Status: foundation shipped + prefs hardening. Replaces stale `DARK_MODE.md`. Last updated: 2026-07-20.*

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

| Preset group | `darkAnchors` |
|--------------|---------------|
| Ice (shipped) | `anchors.dark.json` |
| Frost, Ember, Slate (shipped) | Hand-tuned in `themePresets.ts` |
| Tangerine (shipped) | Warm orange UI; cool teal content |
| Catppuccin (community) | Latte / Mocha published palette |
| Palette proposals (6) | `paletteProposalDark.ts` |

Legacy chip ids (`dark-proof`, `*-night`) redirect via `LEGACY_PRESET_REDIRECT`.

## Runtime prefs (`studioTheme.ts`)

- **Storage:** `edges.studio.theme.v2` (v1 migrated on read).
- **`presetId`:** Drives chip highlight; reconciled on load and every prefs save — cleared when anchors/glass no longer match the preset bundle.
- **Mode toggle:** Swaps paired `darkAnchors` only when prefs still match the active preset; **derive knobs are preserved** across light/dark.
- **Derive on reload:** `defaultDeriveForPreset(presetId, mode)` fills missing derive fields (Ice light → `iceDepth: 0.8`).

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

- **Top:** Light / Dark toggle
- **Themes:** Ice (default) + proposals A–Z (single chip per palette)
- **Glass grid:** blur, saturation, pane controls, veil, ice depth, elevation tri-toggle; pane glow when applicable
- **Reset:** restores Ice defaults including `iceDepth: 0.8`

## Deferred

- `shadowStrength` — continuous light-mode shadow intensity
- Per-preset dark **glass** overrides (border lock only today)
- `prefers-color-scheme` auto-detect
- Production polish pass on shipped dark palettes (visual review)

## References

- Anchors (light): [`anchors.default.json`](../app/src/lib/theme/anchors.default.json)
- Anchors (Ice dark): [`anchors.dark.json`](../app/src/lib/theme/anchors.dark.json)
- Proposal dark bundles: [`paletteProposalDark.ts`](../app/src/lib/theme/paletteProposalDark.ts)
- Presets: [`themePresets.ts`](../app/src/lib/theme/themePresets.ts)
- Derivation: [`deriveTheme.ts`](../app/src/lib/theme/deriveTheme.ts), [`buildTheme.ts`](../app/src/lib/theme/buildTheme.ts)
- Runtime: [`studioTheme.ts`](../app/src/lib/studio/studioTheme.ts)
- Baseline: [`theme-baseline.json`](theme-baseline.json)
