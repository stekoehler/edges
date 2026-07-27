# Appearance panel

Coach vs developer tiers for Studio theme editing.

## Coach tier (default)

1. Light / Dark — filters the theme chip pool
2. **Themes** — flat shipping pool (**8 light / 8 dark**); chips use full Appearance pane width and **wrap** like tags (no artificial narrow column)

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

WIP (dev panel only): Aurora, Tangerine. Archived (dev lab): Copperlight, Deepwater, Glacier, … — combined as **Lab themes** in the developer panel.

**Review kit:** export JSON bundles + screenshot pairs for agent/human sign-off — see [`shipping-themes/README.md`](shipping-themes/README.md).

3. **Colors** — **Program** + **Studio UI** swatches in one flex-wrap flow (4.25rem cells; subgroup labels break rows); not a fixed 3×2 grid
4. **Saved appearances**
5. **Corners** — Window corners + Control corners steppers
6. **Advanced** (collapsed) — Theme developer with ▸/▾ expand indicator; **Reset to Ice** + **Reset Appearance section** at bottom

Glass steppers and material presets are **not** in the coach tier.

**Liquid glass pair (locked):** see [`GLASS_THEME.md`](GLASS_THEME.md).

## Developer tier (inside Advanced → “Theme developer”)

Persisted open state: `edges.studio.appearanceDevOpen` in localStorage.

1. **Lab themes** — archived + WIP presets (mode-filtered; hint: “Archived and work-in-progress presets”)
2. Authoring: Duplicate current · Export JSON · Import JSON
3. **Material presets** — single-row chip strip (horizontal scroll when needed)
4. **Glass** — link toggles in a 1-column `SettingsFieldGrid` (label + switch on shared field rails), then 3-column stepper grid; **Elevation** subsection (Auto · Shadow · Glow) below
5. **Gradient strategy** — kind segment under section header; **Metal sweep** / **Iridescent** subsection + 3-column params when active
6. **Pane border** — Solid \| Glass segment (Studio panes only; library list rows unchanged)
7. **Chrome / header passes** — grain, specular, edge rim (3-column grid); **Rim side** subsection below
8. **Motion** — pointer + ambient steppers; **Pointer axis** subsection below
9. Delete (×) on saved appearance chips

**UX debt:** advanced material controls are not self-explanatory. Likely needs section tooltips or a companion explainer panel (e.g. right-rail section docs) before wider exposure.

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
