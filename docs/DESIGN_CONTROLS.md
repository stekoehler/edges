# Studio control grammar & pane tiers

*Complements `docs/DESIGN_IDENTITY.md` (product UX) and `docs/STUDIO_CHROME.md` (shell layout).
Canonical token values live in `app/src/app.css`; runtime re-exports in `app/src/lib/studio/uiTokens.ts`.*

**Principle:** tokenize to **preserve the look**, not to flatten panes. Match tier **within a row**;
do not cross-tier unless designing a new row layout.

---

## Pane control tiers

| Tier | Where | Key tokens / classes | Role |
|------|--------|----------------------|------|
| **Chrome** | Top bar, floating pane headers, transport, design bar, timeline row labels | Top bar padding; `FloatingPane` header ~34px; `.material-shell-chrome` on shell rails | Shell breathing room — material v2 lighting; see `docs/MATERIAL_LAYER.md` |
| **Design dense** | Builder / Edit / PCS / Expression / Roster filter | `--control-height-input` (28px), `--design-labeled-row`, `.design-segment-control`, `.design-filter-btn`, `.decimal-stepper` | Precision authoring — controls in one row must share input/chip height |
| **Design bar** | `BuilderPane` tab strip | `--design-bar-height` (36px); tab buttons padding-sized; bar chips `--control-height-chip` | Taller bar; chips align to each other, tabs float inside bar |
| **Context form** | Context → Athlete / Program / Roster / Path | Padding-sized `.ui-select`; `.switch` 18×34px; stacked label rows; `CollapsibleSection` for **Known elements** + **Appearance** | Settings density — toggles intentionally compact |
| **Timeline** | Track lanes | Lane `min-height` 22 / 28 / 44px | Independent geometry — do not unify with form controls |
| **Overlays** | Menus, HUD, beat panel | `.overlay-shell` + `--material-overlay-*` | Material tier; window corners |

---

## Interaction grammar (locked)

### 1 — Numeric fields → `DecimalStepper`

Use `DecimalStepper` for bounded numerics with step semantics: GOE, duration, age, PCS components,
custom glide speed, rotation count, etc.

- Nullable values: `emptyLabel="—"` + `onClear` when unset is valid.
- Do not add a second numeric pattern (plain `<input type="number">` in a dense row) unless the field
  is free-form text with no step contract.

### 3 — Footnote strip (`design-tab-foot`)

One line of **state-dependent** guidance at the bottom of Design tabs.

- **Building:** what to do next (pick type, complete code).
- **Ready:** what will happen on commit (stage / replace preview `from → to`).
- Physics warnings use `.physics-warn` / `.physics-block`.
- Do not duplicate bar actions in the footnote (Cancel lives in the bar for replace mode).

### 4 — Inline satellite controls

When a select enables a dependent value, put the satellite **beside** the parent in the same row
(e.g. Custom glide preset → `DecimalStepper`), not on a second labeled row.

- Parent flexes; satellite gets a fixed flex basis (e.g. 76px for steppers).
- Both must use **Design dense** height when they share a row.

### 5 — Action vocabulary (Design pane)

| Class / pattern | Meaning |
|-----------------|--------|
| `.inline-btn.add` | Stage / commit to program |
| `.inline-btn.replace` (+ `.armed`) | Arm builder replace handoff |
| `.inline-btn.clear` | Clear builder draft (not cancel replace) |
| `.path-btn` | Path geometry actions (draw / delete path) |
| `PathDrawHud` embedded in `BuilderPane` | Path draw/edit session UI — flat bar tier inside Design pane (no overlay glass) |
| Bar `.replace-chip` + `.cancel-replace` | Armed replace mode in `BuilderPane` header |

**Path draw row** (embedded `PathDrawHud`): anchor pills left; **Cancel · Save · Undo** right —
same color roles as **Clear · Stage · Replace** (`btn-error-outline` / `btn-affirm` / `.replace`).

**Placement anchor:** blank-ice **Place element…** sets `placementAnchorPos`; Roster pick or builder
**Stage** calls `placeElementAt` immediately (no ghost) while anchor is active.

**Empty note clips:** keep notes lane color at lower opacity + dashed border (movement vs path analogy).

Left-align actions in labeled rows; use `.sep` at chip height between groups.

### 6 — Corner radius tokens

Coach-tunable in **Settings → Appearance** (**Window corners** / **Control corners**).

| Token | Default | Applies to |
|-------|---------|------------|
| `--material-pane-radius` / window | 20px | Floating panes, HUD shells |
| `--material-overlay-radius` | 60% of window (rounded) | Menus, popovers, context menus — linked to window, tighter for spatial economy |
| `--material-control-radius` / `--control-radius` | 12px | Buttons, inputs, selects, chips, segment controls, menu rows |
| `--control-radius-inner` | control − 2px | Inset children inside `.design-segment-control` |

Overlay shells use global `.overlay-shell` + `material-shell-overlay` (`--material-overlay-bg`, blur, border, sheen). Coach-tunable via **Window corners** only.

**Overlay blur:** `--material-overlay-blur` = `max(4px, pane blur)` — same strength as pane glass, with a 4px floor.

**Overlay fill:** `--material-overlay-bg` is slightly more opaque than pane body (theme-linked increment); dropdowns use `--material-overlay-bg-strong`.

**Dropdowns inside panes:** `MenuButton` portals its panel to `document.body` so backdrop-filter works and timeline scrub cannot steal clicks (nested pane stacks break both).

**Modals:** `MusicBeatPanel`, `VersionHistoryPanel` use the same overlay shell as context menus.

Use `var(--control-radius)` in component CSS — do not hardcode `2–4px` on dense controls.

**Destructive outline:** `.btn-error-outline` uses fixed `--status-error` (not warn orange).

**Button text:** Global `button` reset in `app.css` sets `color: var(--text)` (same role as `input` / `select` / `textarea`). Surface-backed chip rows (optimizer proposal buttons, etc.) must not rely on UA `ButtonText` — use `--text` or inherit from a parent that sets it.

---

## Phase 0 inventory (classification)

Tag: **I** intentional · **A** accidental (same-row mismatch) · **M** maintenance-only (drift risk, no visual bug)

### Chrome

| Control | Sizing | Tag | Notes |
|---------|--------|-----|-------|
| `ProgramSegmentControl` | Padding-derived (~22px) | **I** | Top bar density; not Design segment control |
| `UndoRedoButtons` | `var(--control-height-button)` | **I** | Chrome tier |
| `StudioTopBar` | Flex + padding | **I** | No fixed control row |
| `FloatingPane` header | `min-height: 34px` | **I** | Chrome tier |
| `pane-collapse-btn` | `28×28px` hit target | **I** | Rightmost in pane headers (docked + floating); `_` minimize · `+` expand |
| `PaneLayoutSegmentControl` | `design-segment-control` | **I** | Top bar **Fixed \| Floating**; mirrors Short \| Free |

### Design pane

| Control | Sizing | Tag | Notes |
|---------|--------|-----|-------|
| `DecimalStepper` | `--control-height-input` | **I** | Reference for dense rows |
| `ElementEditor` inputs / selects | `--control-height-input` | **I** | |
| `ExpressionBuilder` `.token-select` | `--control-height-chip` | **I** | Same 28px as input token |
| `ElementBuilder` jump type chips | `.feat-btn` row | — | Matches spin builder; segment clusters per combo leg |
| `.design-segment-control` | `--control-height-chip` | **I** | |
| `BuilderPane` tab buttons | Padding in 36px bar | **I** | |
| `BuilderPane` draw-path / replace chip | `--control-height-chip` | **I** | |
| `PcsTab` factor input + stepper | `--control-height-input` | **I** | |

### Context pane

| Control | Sizing | Tag | Notes |
|---------|--------|-----|-------|
| Profile / Context `.ui-select` | `padding: 5px 7px` | **I** | Stacked label rows — Context form tier |
| Glide preset + speed row | 2-col grid, same row | **I** | Preset and speed share one grid row (Context form tier) |
| `.switch` | `app.css` + switch tokens | **I** | Context tier; was duplicated in AthletePane + ProgramMenu — unified Phase 3 |
| `UndoRedoButtons` | `var(--control-height-button)` | **I** | Phase 3 |
| Age `DecimalStepper` | `--control-height-input` | **I** | Own labeled cell in grid |
| Athlete success rate / stretch floors | `DecimalStepper` | **I** | Bounded numerics; success rate satellite width ~80px |
| `consent-grant` button | Padding-derived | **I** | Standalone action, not inline row |

### Timeline & overlays

| Control | Sizing | Tag | Notes |
|---------|--------|-----|-------|
| Track lane rows | 22 / 28 / 44px | **I** | Timeline tier |
| Context menus | Ad hoc | **I** | Defer |

---

## Roster matrices (Context pane)

Known-element grids (Jumps / Spins / Steps) use `table-layout: fixed`. **Column widths are set in the header row** — the empty `th.corner` must share the same width as `th.row-head` or the label column over-allocates (especially bad on 3-column spin grids).

| Modifier | Tables | Label column |
|----------|--------|--------------|
| `roster-matrix--narrow-label` | Jumps | 18px rotation digits |
| `roster-matrix--wide-label` | Spins, Steps | 28px type labels (USp, …) |

Tokens: `--roster-matrix-gap` (3px), `--roster-matrix-row-head-narrow`, `--roster-matrix-row-head-wide`, `--roster-matrix-row-head-pad`.

Do not use `width: 1%` on the first column or `cqi` border-spacing without explicit corner widths — both caused label/value overlap or huge gaps.

---

## Pane layout library (canonical)

**Principle:** each pane tier picks **one layout module**. New Context form surfaces must compose from `contextForm.css` or `settingsForm.css` — not invent local grids, padding, or select fills.

| Module | File | Tier | Use for |
|--------|------|------|---------|
| **Context form** | `app/src/lib/components/contextForm.css` | Context pane | Athlete tab, Program tab — `.context-form-grid`, `.context-field`, `.context-form-stack` |
| **Settings form** | `settings/settingsForm.css` | Settings overlay | `.settings-form`, `.settings-inline-field`, `.settings-control-grid`, `SettingsCollapsibleSection` |
| **Field grid** | `settings/fieldGrid.css` | Settings dense numerics | Multi-column `DecimalStepper` rows (Appearance dev, timeline durations) |
| **Design actions** | `app.css` `.inline-btn` | Design dense | Clear / Stage / Replace row beside builder |
| **Roster accordion** | `athlete/RosterAccordionSection.svelte` | Context sub-sections | Jumps / Spins / Steps collapsibles inside roster — **canonical for sub-section collapsibles** |
| **Settings collapsible** | `settings/SettingsCollapsibleSection.svelte` | Settings overlay | Compliance, duration overrides — flat settings chrome |
| **Context collapsible** | `studio/CollapsibleSection.svelte` | Context pane | Known elements, consent, Appearance advanced in pane |

**Collapsible rule:** sub-section grouping inside a pane body → **Roster accordion** pattern. Settings overlay sections → **Settings collapsible**. Do not cross-migrate without a design pass.

**Padding tokens (Context):** `--context-form-pad-x` (12px), `--context-form-pad-block` (8px 12px 12px), `--context-form-gap` (8px). Change tokens, not per-component padding.

---

## Change discipline (blast radius)

| Action | Risk | Policy |
|--------|------|--------|
| Scoped height on a **same-row** neighbor | Low | Tier **A** — fix when identified |
| Global `.ui-select` height | **High** | Do not — breaks Context form tier |
| Unify `ProgramSegmentControl` → `.design-segment-control` | Medium | Do not without top-bar visual review |
| SWEEP Batch 2 “one height everywhere” | **Very high** | Defer — contradicts pane tiers |
| Extract `.switch` to `app.css` | Low | **Done** (Phase 3) — switch tokens in `app.css` |
| CI grep for new literal `height: Npx` | Low | **Done** (Phase 4) — `scripts/height-literals-guard.ts`, cap at today's count (28) |

**Verification after Tier A fix:** resize target pane to ~240 / 400 / 600px inline width; confirm
row controls pixel-align and no clipping.

---

## Deferred

- Global select height / Context tier changes
- Top-bar segment control unification
- Full SWEEP Batch 2 conformance

See also: `docs/SWEEP_IMPLEMENTATION_PROMPTS.md` (aggressive; use with caution).
`docs/DESIGN_SYSTEM_ARCHITECTURE.md` — portable design-system pattern for other repos.

---

## 7 — UI scale (density presets)

Coach **Default | Large** presets via `--ui-scale` on `:root` (`data-ui-scale` attribute). See `docs/UI_SCALE.md`.

| Layer | Tokens | Scales? |
|-------|--------|---------|
| Typography | `--type-2xs` … `--type-display` | yes |
| Spacing | `--space-1` … `--space-4` | yes |
| Control geometry | `--control-height-*`, switch dims | yes |
| Design chrome | `--design-bar-height`, `--design-labeled-row` | yes |
| Timeline lanes | `--timeline-lane-compact/standard/tall` | yes |
| Pane chrome | `--pane-header-min-height`, `--pane-collapse-btn-size` | yes |
| Radii | `--control-radius` = `calc(material × ui-scale)` | yes |

**Rule:** no bare `font-size: Npx` outside `app/src/lib/theme/uiScale.css` — CI `font-size-literals-guard.ts`.

**Settings:** Accessibility tab. Rink `glyphScale` gets a recommended value on preset switch (see `UI_SCALE.md`).

**Pane tiers still apply** — Large scales each tier proportionally; do not flatten Chrome vs Design dense vs Timeline.
