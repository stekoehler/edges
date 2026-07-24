# Appearance panel

Coach vs developer tiers for Studio theme editing.

## Coach tier (default)

1. Light / Dark — filters the theme chip pool
2. **Themes** — flat shipping pool (**8 light / 8 dark**); Ice (default) first; unsupported mode → Ice fallback

### Shipping themes (coach chips)

| Theme | Light | Dark | Notes |
|-------|-------|------|-------|
| Ice | yes | yes | Default |
| Frost | yes | yes | |
| Slate | yes | yes | |
| Lavender | yes | no | Light-only |
| Catppuccin | yes | yes | |
| Lume Slate | yes | no | Light-only |
| Prism | yes | yes | Iridescent material |
| Glass | yes | no | Liquid glass — prismatic frost (light) |
| Smoked Glass | no | yes | Liquid glass — vibrancy blur (dark) |
| Nocturne | no | yes | Dark-only |
| Quicksilver | no | yes | Dark-only; liquid metal material |

WIP (dev panel only): Aurora, Tangerine. Archived (dev lab): Copperlight, Deepwater, Glacier, …
3. **Advanced** (collapsed) — Program swatches, Studio chrome, Saved appearances, Window/Control corners, Reset to Ice, Theme developer

Glass steppers and material presets are **not** in the coach tier.

**Liquid glass pair (locked):** see [`GLASS_THEME.md`](GLASS_THEME.md).

## Developer tier (inside Advanced → “Theme developer”)

Persisted open state: `edges.studio.appearanceDevOpen` in localStorage.

1. **Archived themes** — Copperlight, Deepwater, Glacier, … (mode-filtered; dev lab only)
2. **WIP themes** — Aurora, Tangerine (mode-filtered)
3. Authoring: Duplicate current · Export JSON · Import JSON
4. Material presets: Default · Liquid metal · Iridescent · Grey frost · …
5. Material tuning: glass steppers, veil, ice depth, elevation, glow
6. Gradient kind + params (glass / metal / iridescent)
7. Grain, specular, edge rim
8. Pointer + ambient motion
9. Delete (×) on saved appearance chips

## Persistence

| Key | Content |
|-----|---------|
| `edges.studio.theme.v3` | Active `StudioThemePrefs` (`material` + `chromaDerive` + `presetId` + `materialId`) |
| `edges.studio.userThemes.v1` | Up to 12 saved `ThemeBundle` records |

v2 prefs migrate automatically on load (`glass` + `derive` → `material` + `chromaDerive`).

## Chip gating

| Edit | Clears `presetId` | Clears `materialId` |
|------|-------------------|---------------------|
| Chroma swatch | yes | no |
| Material / glass dev knob | yes | yes |
| Window corners | no | no |
| Control corners | no | no |
| Save appearance | no | no |

## Material showcase reference

| Preset | Tier | Light character | Dark character |
|--------|------|-----------------|----------------|
| Quicksilver | **shipping (dark)** | — | Liquid metal, pointer sheen |
| Prism | shipping | Spectral iridescent edges | Calmer static spectral |
| Glass | **shipping (light)** | Prismatic frost + vibrancy lens (blur 40) | — |
| Smoked Glass | **shipping (dark)** | — | Liquid glass + vibrancy blur |

Program lane colors and rink field remain chroma-anchored — material presets affect frame only.
See `docs/MATERIAL_LAYER.md` and `docs/DESIGN_SYSTEM_ARCHITECTURE.md` §1.

## Related

- `docs/DESIGN_CONTROLS.md` — control tier grammar + corner tokens
- `docs/COLOR_TOKENS.md` — anchor / role token map
- `docs/MATERIAL_ACCEPTANCE.md` — manual sign-off checklist
