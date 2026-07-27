# UI scale — coach density presets

*Last updated: 2026-07-26*

Coach-facing **Default** and **Large** density presets scale typography, spacing, control geometry, material radii, and timeline lane heights via a single `--ui-scale` multiplier on `:root`.

**Related:** `docs/DESIGN_CONTROLS.md` §7, `docs/SETTINGS_SURFACE.md` (Accessibility tab), `app/src/lib/theme/uiScale.css`, `app/src/lib/studio/uiScale.ts`.

---

## Presets

| Preset | `--ui-scale` | Body (`--type-base`) | Notes |
|--------|--------------|----------------------|-------|
| **Default** | `1` | 13px | Today's compact Studio |
| **Large** | `1.35` (tunable) | ~17.5px | Target 25–40% readability bump |

No continuous slider. Lock `UI_SCALE_LARGE` in `uiScale.ts` after visual QA.

---

## Storage and UI

- **Pref:** `coachPrefs.v1` → `studio.uiScale: 'default' | 'large'`
- **Settings:** **Accessibility** tab — segment control Default | Large
- **Apply:** `data-ui-scale` on `document.documentElement`; all tokens derive from `--ui-scale`

---

## Rink glyph coupling

Switching preset **recommends** `glyphScale`:

| UI preset | Recommended `glyphScale` |
|-----------|--------------------------|
| `default` | `1.0` (`GLYPH_SIZE_DEFAULT`) |
| `large` | `1.0` (neutral — UI scale already enlarges rink fonts) |

Coaches can override under Settings → Glyphs immediately after.

**Runtime:** `effectiveRinkFont = baseFont × glyphScale × uiScaleMultiplier(uiScale)`

---

## Token ladder

Defined in `app/src/lib/theme/uiScale.css`. Components must use `var(--type-*)` — no bare `font-size: Npx` outside that file (enforced by CI).

| Token | Base px |
|-------|---------|
| `--type-2xs` | 7 |
| `--type-micro` | 8 |
| `--type-caption` | 9 |
| `--type-sm` | 10 |
| `--type-md` | 11 |
| `--type-md-plus` | 12 |
| `--type-base` | 13 |
| `--type-lg` | 14 |
| `--type-xl` | 16 |
| `--type-display` | 22 |

Geometry tokens (`--control-height-*`, `--space-*`, `--timeline-lane-*`, etc.) use `calc(Npx * var(--ui-scale))`.

---

## Manual QA checklist

- [ ] Default preset matches pre-change Studio (regression)
- [ ] Large: readable without horizontal scroll in docked Context + Design
- [ ] Inputs/steppers/chips scale; no vertical clip
- [ ] Timeline lanes grow; clip labels obey full-label rule
- [ ] Protocol panel legible
- [ ] Settings Accessibility tab; studio reset restores default
- [ ] Default↔Large: glyphScale 1.0↔1.0 round-trip (both presets recommend 1.0×; UI scale carries density)
- [ ] Float panes + icon rail unchanged in behaviour
- [ ] Appearance corners scale with Large
- [ ] Focus ring offset scales with Large (`--focus-ring-offset`); lane label contrast unchanged — see [`COLOR_TOKENS.md`](COLOR_TOKENS.md) §UI scale and contrast

---

## Tuning procedure

1. Set `UI_SCALE_LARGE` in `uiScale.ts` (start `1.35`)
2. Toggle Large in Settings → Accessibility
3. Spot-check docked 1280×800, floating + rail, 1024×768
4. Adjust constant; re-run `uv run python scripts/ci_gate.py`
