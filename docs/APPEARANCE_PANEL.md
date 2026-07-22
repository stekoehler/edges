# Appearance panel

Coach vs developer tiers for Studio theme editing.

## Coach tier (default)

1. Light / Dark
2. Chroma presets (Ice default + shipped / proposal groups)
3. Program swatches (ice, text, neutral, elements, blade, notes)
4. Studio chrome swatches (UI tint, UI accent, warn, good)
5. **My appearances** — saved chips; apply on click; highlight when active prefs match
6. **Save appearance…** — inline name field + Save
7. **Window corners** — `material.radius.window` (0–20px); does not clear preset or material chips
8. Reset to Ice

Glass steppers and material presets are **not** in the coach tier.

## Developer tier (collapsed “Theme developer”)

Persisted open state: `edges.studio.appearanceDevOpen` in localStorage.

1. Authoring: Duplicate current · Export JSON · Import JSON
2. Material presets: Default · Liquid metal · Iridescent
3. Material tuning: glass steppers, veil, ice depth, elevation, glow
4. Gradient kind + params (metal / iridescent)
5. Grain, specular, edge rim
6. Pointer + ambient motion
4. Delete (×) on saved appearance chips

## Persistence

| Key | Content |
|-----|---------|
| `edges.studio.theme.v3` | Active `StudioThemePrefs` (`material` + `chromaDerive`) |
| `edges.studio.userThemes.v1` | Up to 12 saved `ThemeBundle` records |

v2 prefs migrate automatically on load (`glass` + `derive` → `material` + `chromaDerive`).

## Chip gating

| Edit | Clears `presetId` | Clears `materialId` |
|------|-------------------|---------------------|
| Chroma swatch | yes | no |
| Material / glass dev knob | yes | yes |
| Window corners | no | no |
| Save appearance | no | no |
