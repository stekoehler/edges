# Material layer (schema v2)

> **Architecture frozen** at `MATERIAL_TOKEN_SCHEMA = 2`. Post-v2 changes: preset values, strategy alphas, blend modes, registry rows — not pipeline stages or token names.

Studio chrome material contract: `{ chroma, material }` prefs → `composeMaterialTokens()` → CSS vars → `materialShell.css` → components (`shellClass` + `data-surface` only).

## Chroma vs material

| Layer | Owns |
|-------|------|
| **Chroma** | Rink, lane clips, waveform, element/path/note colors (`anchors` + `chromaDerive`) |
| **Material** | Studio frame: top bar, pane header/body, chrome rails, accents |

Showcase presets bundle both via `materialBundle` on `ThemePreset`.

## Pipeline

```
StudioThemePrefs + ChromaContext
  → gradientStrategies (metalSweep | iridescent | liquidGlass | none)
  → materialPipeline.composeMaterialTokens()
  → MaterialTokenSet (--material-*)
  → materialShell.css tier classes
  → components (no inline --material-*)
```

Runtime (`materialRuntime.ts`) sets pointer/ambient vars only — never calls `buildTheme`.

## MaterialTier (rendering axis)

| Tier | Shell class | Passes |
|------|-------------|--------|
| `chrome` | `.material-shell-chrome` | sheen, specular, rim, grain |
| `paneHeader` | `.material-shell-pane-header` | sheen, specular, rim |
| `paneBody` | `.material-shell-pane-body` | sheen (lower peak) |
| `accent` | `.material-shell-accent` | accent sheen / spectral |
| `overlay` | `.material-shell-overlay` | sheen (lighter) |
| `plain` | *(none)* | program-sacred — rink, lane clips |

`MaterialClass` (`enabledOn`) maps to tiers via `materialTiers.classToTier()`.

## Token schema v2

Defined in `app/src/lib/theme/materialTokenSchema.ts`.

Per tier `T` ∈ {chrome, paneHeader, paneBody, accent, overlay}:

- `--material-{T}-sheen`
- `--material-{T}-specular`
- `--material-{T}-rim`

Global: grain, sweep-angle, hue-shift, ambient-phase, pointer-x/y.

**Geometry (coach-tunable, not tier lighting):**

| Token | Default | Role |
|-------|---------|------|
| `--material-pane-radius` | 20px | Floating pane / HUD shell corners |
| `--material-overlay-radius` | 20px | Overlay shells (alias of pane) |
| `--material-control-radius` | 12px | Buttons, inputs, selects, chips |
| `--control-radius` | alias | App-wide control surfaces |
| `--control-radius-inner` | control − 2px | Inset segment children |

**Pointer sheen:** when `gradientStrategies.tracksPositionPointer()` is true for metal/iridescent,
static baked header sheen/specular is suppressed — runtime linear sheen on `::before` owns lighting.

**Legacy v1 (emit, do not consume in new code):**

| Legacy | Maps to |
|--------|---------|
| `--material-pane-gradient` | `paneBody` sheen (or `none`) |
| `--material-accent-gradient` | `accent` sheen |

## Surface registry

`app/src/lib/theme/materialSurfaces.ts` — single source of truth for glass/backdrop consumers. New surfaces = one registry row + shell class on component.

## Mode profiles

`TIER_MODE_PROFILE` in `materialTiers.ts` — per-tier sheen/specular/rim multipliers for light vs dark. Compositor applies after strategy derivation.

## Runtime contract

| Var | Affects |
|-----|---------|
| `--material-sweep-angle` | Sheen + specular angle on chrome, paneHeader |
| `--material-hue-shift` | Iridescent accent + chrome rim |
| `--material-ambient-phase` | Iridescent spectral stops |
| `--material-pointer-x/y` | Reserved; linear sheen uses pointer on metal/iridescent when enabled |

## Related

- [`DESIGN_SYSTEM_ARCHITECTURE.md`](DESIGN_SYSTEM_ARCHITECTURE.md) — portable pattern (content vs material, tiers, CI)
- [`DESIGN_CONTROLS.md`](DESIGN_CONTROLS.md) — control corner tokens + pane tiers
- [`APPEARANCE_PANEL.md`](APPEARANCE_PANEL.md) — coach vs dev UI
- [`MATERIAL_ACCEPTANCE.md`](MATERIAL_ACCEPTANCE.md) — sign-off checklist

## Files

| File | Role |
|------|------|
| `material.ts` | `Material` prefs type |
| `materialTiers.ts` | Tier model + mode profiles |
| `materialTokenSchema.ts` | Token name constants |
| `materialSurfaces.ts` | Surface registry |
| `gradientStrategies.ts` | Extensible gradient kinds |
| `paneStrategies.ts` | Pane border strategies (solid vs glass) |
| `materialPipeline.ts` | Compositor |
| `emitMaterialTokens.ts` | Thin export / glass slice |
| `materialShell.css` | Sole CSS consumer of tier tokens |
| `materialRuntime.ts` | Pointer + ambient loop |

## Glass card surfaces (library + panes)

`.glass-card` — soft frosted list/card shell: transparent border, `--surface-glass-faint` fill, paneBody sheen + rim. Under **liquidGlass**, optional prismatic edge ring via `::after` (same family as `.pane`). Used on athlete rail, overlays, and library list/detail shells — **not** on nested inset sections inside the detail pane (those use frost chip border + faint fill only). **Not** on `FloatingPane` (pane shell is driven by pane border strategy below).

`.glass-bounded` — modifier on `.glass-card` for shells that sit on the void and need a readable edge (library program rows, Continue card, detail panel). Uses **`--material-list-border`** / **`--material-list-highlight`** (frost-derived, always visible — not zeroed like pane borders under liquidGlass) plus **`--material-list-rim`** (liquidGlass exterior rim stack; `none` otherwise). Studio panes keep their own `.pane` shell tokens; this is the library/list analogue.

## Pane border strategy

| Kind | Role |
|------|------|
| `solid` | Default Studio pane chrome — pipeline `--material-pane-border` / highlight from glass derivation |
| `glass` | Library frost vocabulary on floating/docked panes: `--surface-glass-faint` fill, `--material-list-border` stroke, paneBody sheen via shell CSS |

**Material field:** `material.pane.kind` (`solid` \| `glass`). Merges on load via `normalizeMaterial` (missing → `solid`).

**Shell gate:** `.studio-root[data-pane-strategy='glass']` in `materialShell.css`. Set by `syncStudioMaterialShell()` alongside `data-material-gradient`.

**Pipeline:** `paneStrategies.ts` applies token overrides after gradient/liquidGlass blocks in `materialPipeline.ts`.

**Dev UI:** Settings → Appearance → Advanced → **Pane border** (Solid \| Glass). Coach tier does not expose this yet.

**Preset defaults:** **Glass** (light liquid glass), **Prism**, and **Catppuccin** (Latte + Mocha) ship with `pane.kind: 'glass'`. Other shipped themes remain `solid` unless the dev control is changed.

## Gradient kinds (v2)

| Kind | Role |
|------|------|
| `none` | Default frosted glass |
| `metalSweep` | Quicksilver liquid metal |
| `iridescent` | Prism spectral sheen |
| `liquidGlass` | **Glass** (light) / **Smoked Glass** (dark) — unified pane lens, prismatic edge (light), `--material-pane-inset-highlight` bevel |

**Shell gate:** `materialShell.css` rules require `.studio-root[data-material-gradient='liquidGlass']`. Set by `syncStudioMaterialShell()` on theme apply + `studioMaterialShellMount` on studio DOM mount. See `docs/GLASS_THEME.md`.

**Pane shell bevel:** `FloatingPane` composes `--material-pane-inset-highlight` on floating shells and on docked panes with exterior `dock-corners-*` only.

## Adding a new gradient kind

1. Implement `GradientStrategy` in `gradientStrategies.ts`
2. Register in `GRADIENT_STRATEGIES`
3. Add material preset or showcase bundle — no component or shell CSS changes

## Adding a new surface

1. Row in `SURFACE_REGISTRY`
2. Component: `class="{shellClass}"` + `data-surface`
3. Update `surface-class-test.ts` if needed
