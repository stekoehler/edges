# Appearance panel

Coach vs developer tiers for Studio theme editing.

## Coach tier (default)

1. Light / Dark
2. Chroma presets (Ice default + shipped / proposal / showcase groups)
3. Program swatches (ice, text, neutral, elements, blade, notes)
4. Studio chrome swatches (UI tint, UI accent, warn, good)
5. **My appearances** — saved chips; apply on click; highlight when active prefs match
6. **Save appearance…** — inline name field + Save
7. **Window corners** — `material.radius.window` (0–20px, default 20px); does not clear preset or material chips
8. **Control corners** — `material.radius.control` (0–12px, default 12px); emits `--control-radius` + `--control-radius-inner`
9. Reset to Ice

Glass steppers and material presets are **not** in the coach tier.

## Developer tier (collapsed “Theme developer”)

Persisted open state: `edges.studio.appearanceDevOpen` in localStorage.

1. Authoring: Duplicate current · Export JSON · Import JSON
2. Material presets: Default · Liquid metal · Iridescent · Smoked Glass · …
3. Material tuning: glass steppers, veil, ice depth, elevation, glow
4. Gradient kind + params (metal / iridescent)
5. Grain, specular, edge rim
6. Pointer + ambient motion
7. Delete (×) on saved appearance chips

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

## Showcase presets (material bundles)

| Preset | Light character | Dark character |
|--------|-----------------|----------------|
| Quicksilver | Brushed liquid metal, pointer sheen | Metal plate, low blur |
| Prism | Spectral iridescent edges | Calmer static spectral |
| Smoked Glass | Neutral grey frost, minimal blur | Apple-style liquid glass (higher blur/saturation via `darkMaterialBundle`) |

Program lane colors and rink field remain chroma-anchored — material presets affect frame only.
See `docs/MATERIAL_LAYER.md` and `docs/DESIGN_SYSTEM_ARCHITECTURE.md` §1.

## Related

- `docs/DESIGN_CONTROLS.md` — control tier grammar + corner tokens
- `docs/COLOR_TOKENS.md` — anchor / role token map
- `docs/MATERIAL_ACCEPTANCE.md` — manual sign-off checklist
