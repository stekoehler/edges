# Design system architecture — portable pattern

*Generalizable architecture extracted from EDGES Studio (2026-07-22). Copy, adapt, and link from
product-specific docs (`DESIGN_IDENTITY.md`, `COLOR_TOKENS.md`, etc.) in any repo.*

This document describes **how to structure** a design system for a complex, multi-pane creative tool —
not which hex values to use. The goal is a system that stays coherent under theme editing, dark mode,
and dense authoring UI without flattening every control to one height or one corner radius.

---

## 1. Thesis: sacred content vs instrument chrome

Split the UI into two color/material domains:

| Domain | Owns | Must never |
|--------|------|------------|
| **Content chroma** | The user's work — canvas field, data lanes, clips, traces, semantic marks | Pick up pane glass tint as its background |
| **Studio material** | Frame — top bar, pane shells, tabs, rails, overlays, accent chips | Recolor program lanes to match a showcase preset |

**Rule:** A showcase theme may make chrome spectacular; program identity (lanes, rink, waveform) stays
anchored to coach-edited semantic colors.

In EDGES: `anchors` + `chromaDerive` = content; `material` + `materialPipeline` = frame.

---

## 2. Layer stack (bottom → top)

```
Author anchors (small picker set)
  → mode-aware derivation (OKLCH / perceptual mix)
    → role tokens (--ice, --border-frost, --track-elements, …)
      → material compositor (per-tier sheen / specular / rim)
        → control grammar (pane-tier heights + corner radii)
          → components (consume tokens only; no literals)
```

### 2a. Anchors (inputs)

- **Small, labeled picker set** (6–10) — ice/surface, ink, neutral, accent families.
- Coaches edit anchors; everything else derives.
- **Fixed semantic status hues** (error, warn, success) stay out of anchor pickers when regulatory
  clarity matters (e.g. destructive = error red, not warn orange).

### 2b. Derivation (mode axis)

- Same anchors, different **light/dark resolve** for scrim, glass rgba, elevation, ice depth.
- Derivation knobs (`veilStrength`, `iceDepth`, `elevationStyle`, `glowStrength`) are **prefs**, not
  anchors — preserved across light/dark toggle when still on a named preset.
- **No `prefers-color-scheme` auto** until product explicitly wants it; explicit toggle is easier to
  test and coach-train.

### 2c. Role tokens (generated CSS)

- Build step (`theme:build` or runtime `buildTheme`) emits `--*` variables.
- Components reference roles (`--surface-input`, `--border-frost`), never anchor hex.
- **CI literal guard** — cap or ban raw `#` / `rgba(` in components; forces token discipline.

### 2d. Material (frame lighting)

Separate prefs object from chroma:

| Concern | Examples |
|---------|----------|
| Glass opacity | pane body/header fill |
| Blur / saturation | backdrop-filter |
| Gradient strategy | none, metal sweep, iridescent spectral |
| Motion | pointer-tracked sheen, ambient phase |
| Radius | window (pane shell) vs control (buttons/inputs) |
| Tier enablement | which surfaces get sheen/specular/rim |

**Pipeline:** `prefs → gradientStrategies → materialPipeline.composeMaterialTokens() → CSS vars → materialShell.css → shell classes on components`.

**Frozen contract:** token *names* and pipeline *stages* version together (`MATERIAL_TOKEN_SCHEMA`).
Preset *values* may change freely.

### 2e. Control grammar (density tiers)

Not one global control height. **Tier = pane job:**

| Tier | Typical surfaces | Height contract |
|------|------------------|-----------------|
| Chrome | Top bar, pane headers, transport | Padding-sized; breathing room |
| Design dense | Builder rows, steppers, segment chips | Shared `--control-height-input` / chip height **within a row** |
| Context form | Settings stacks, toggles | Compact selects; labeled rows |
| Timeline | Lanes | Independent geometry — do not unify with forms |
| Overlays | Menus, HUD | Ad hoc; lower priority |

**Within-row rule:** controls in the same horizontal row share one tier height. **Cross-pane rule:** do
not force timeline lane height = form input height.

**Corner radii (two knobs):**

| Token | Typical use |
|-------|-------------|
| Window / pane radius | Floating shells, HUD, modals |
| Control radius | Buttons, inputs, selects, chips, segment insets |
| Control radius inner | Inset children (segment buttons inside segment track) |

Defaults are product choices (EDGES: 20px / 12px); coach-tunable in Appearance.

---

## 3. Material tier model (rendering axis)

Map UI regions to **MaterialTier** for lighting passes:

| Tier | Passes | Examples |
|------|--------|----------|
| `chrome` | sheen, specular, rim, grain | Top bar, design bar |
| `paneHeader` | sheen, specular, rim | Floating pane title row |
| `paneBody` | sheen (lower peak) | Pane content well |
| `accent` | accent sheen / spectral | Active chips, preset swatches |
| `overlay` | light sheen | Popovers |
| `plain` | *none* | Canvas, lane clips, waveform |

**Surface registry:** one row per shell consumer → `shellClass` + `data-surface`. New pane chrome =
one registry row, not a new inline gradient in the component.

**CSS rule:** only `materialShell.css` reads `--material-{tier}-*` tokens. Components use tier shell
classes; **no `--material-*` in `.svelte` files** (enforce with CI guard).

---

## 4. Gradient strategies (extensibility)

Register strategies by `kind`:

```text
Material.gradient.kind → GradientStrategy.derive(context) → per-tier sheen/specular strings
```

Adding a look (e.g. brushed metal, iridescent):

1. Implement strategy module
2. Register in strategy map
3. Add preset bundle — **no component or shell CSS changes**

**Pointer ownership:** when runtime pointer drives sheen angle, **suppress static baked header
gradients** for that strategy — avoid double lighting.

---

## 5. Runtime vs build-time

| Concern | When |
|---------|------|
| Anchor → role tokens | Build (`theme:build`) + runtime override on `:root` |
| Material compositor | Runtime on prefs change |
| Pointer / ambient vars | Runtime loop (`materialRuntime`) — never calls full `buildTheme` |
| User prefs persistence | localStorage versioned key; migrate vN→vN+1 on load |

**Preset reconciliation:** `presetId` highlights active chip; cleared when manual edit diverges from
bundle (anchors or material).

---

## 6. Appearance UI tiers

Split coach-facing from developer-facing:

| Coach tier | Developer tier (collapsed) |
|------------|----------------------------|
| Light / Dark | Export / import JSON |
| Named presets | Material preset chips (Default, Metal, Iridescent, …) |
| Program + chrome swatches | Glass steppers, grain, specular, rim |
| Saved appearances | Gradient params, pointer/ambient motion |
| Window + control corners | Delete saved chips |
| Reset to default | |

**Gating:** chroma swatch edits clear preset match; material dev knobs clear material chip match;
corner radius edits do **not** clear preset (geometry ≠ palette).

---

## 7. Interaction vocabulary (action grammar)

Stabilize **class names = meaning** across panes:

| Pattern | Meaning |
|---------|---------|
| Affirmative outline / fill | Commit, save, grant |
| Error outline | Clear, delete, menu danger |
| Replace + armed state | Handoff mode (builder → timeline) |
| Inline satellite | Dependent control beside parent (preset → stepper) |
| DecimalStepper | Bounded numeric with step semantics — not raw `type=number` in dense rows |
| Footnote strip | One line state-dependent guidance at tab bottom |

Destructive actions use **error** tokens, not warn — warn is caution, not deletion.

---

## 8. Layout patterns for settings panes

- **Single scroll** per tab body — avoid nested scroll areas (identity block + roster sharing one
  `overflow-y: auto` container).
- **Collapsible sections** for large secondary blocks (Appearance, Known repertoire) with optional
  badge (custom / count).
- **Segment controls:** shared `.segment-control` outer + `.segment-btn` inner radius pattern.

---

## 9. Verification discipline

Minimum gates for a material/theme change:

| Gate | Proves |
|------|--------|
| Token schema test | Emitted keys match frozen schema version |
| Material snapshot hash | Strategy output stable per preset |
| Theme parity test | Default chroma unchanged when material changes |
| Token guard (grep/AST) | No `--material-*` in components |
| Literal color guard | No drift back to hardcoded hex |
| Production build + typecheck | CSS vars resolve |

**Manual acceptance:** per showcase preset — chrome transformed, program field unchanged; full-pane
read (header + body + inner rails); form fields stay crisp.

---

## 10. Adoption checklist (new repo)

1. **Name the sacred surface** — what must not be recolored by chrome presets?
2. **Define anchor pickers** (≤10) + fixed status hues.
3. **Implement derivation** with explicit `light | dark` — document scrim model.
4. **Split `material` from `chroma`** in prefs type.
5. **Emit role tokens** to generated CSS; ban literals in components.
6. **Add material pipeline** + `materialShell.css` + tier registry before styling panes.
7. **Define control tiers** in a `DESIGN_CONTROLS.md` equivalent — heights and radii per tier.
8. **Ship Appearance** coach tier first; dev tier behind collapse + localStorage flag.
9. **Wire CI gates** before adding showcase presets.
10. **Write product identity doc** that links here for architecture, there for hex/roles.

---

## 11. Anti-patterns

| Anti-pattern | Why it fails |
|--------------|--------------|
| One global control height | Breaks chrome vs dense vs timeline |
| Hardcoded `border-radius: 3px` on chips | Corner prefs become lies |
| Inline `--material-gradient` on components | Un-governable; blocks strategy registry |
| Inverting colors for dark mode | Glass and elevation need their own resolve |
| Showcase preset that tints lane clips | Coaches lose program legibility |
| Nested scroll in one tab | Double scrollbar UX debt |
| Warn color for delete | Semantic confusion under stress |

---

## 12. EDGES reference map

| Portable concept | EDGES implementation |
|------------------|----------------------|
| Content chroma | `anchors`, `chromaDerive`, `buildTheme.ts` |
| Studio material | `material.ts`, `materialPipeline.ts`, `materialShell.css` |
| Strategies | `gradientStrategies.ts` |
| Control tiers | `docs/DESIGN_CONTROLS.md` |
| Identity / UX principles | `docs/DESIGN_IDENTITY.md` |
| Token inventory | `docs/COLOR_TOKENS.md` |
| Material contract | `docs/MATERIAL_LAYER.md` |
| Acceptance | `docs/MATERIAL_ACCEPTANCE.md` |
| Shell layout | `docs/STUDIO_CHROME.md` |

---

*When porting: keep this file product-agnostic; put sport- or domain-specific aesthetic choices in the
product's `DESIGN_IDENTITY.md`.*
