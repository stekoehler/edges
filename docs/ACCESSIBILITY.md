# Accessibility — north star and roadmap

*Last updated: 2026-07-26*

**North star:** EDGES ships **accessible by default**. New surfaces and changes are held to **WCAG 2.2 Level AA** (or documented equivalent where canvas/SVG constraints require adaptation). Accessibility is a completion criterion alongside visual coherence and data safety.

**Coach prefs home:** Settings → **Accessibility** (UI scale today; motion/contrast prefs planned).

**Related:** `docs/UI_SCALE.md`, `docs/STUDIO_SHORTCUTS.md`, `docs/DESIGN_CONTROLS.md`.

**Audit (2026-07-26):** Gap analysis and findings register — [`ACCESSIBILITY_AUDIT.md`](ACCESSIBILITY_AUDIT.md). Remediation not started; review findings before implementation.

---

## Policy

| Policy | Detail |
|--------|--------|
| **Bar** | WCAG 2.2 AA for Studio v1; Rinkside TBD when designed |
| **New work** | Every PR touching UI must not regress a11y; new components ship with keyboard + label + focus path |
| **Existing debt** | Inventory → prioritize by coach workflow (File, timeline, Design builder, Settings) |
| **Exceptions** | Canvas rink + timeline waveform may need **text alternatives / keyboard parallels** — document each exception below with mitigation |

---

## Scope pillars

### Perceivable

- Color contrast audit on semantic tokens at Default **and** Large UI scale
- Non-color cues for state (focus rings, icons, patterns)
- `prefers-reduced-motion` — pane collapse, transport, path draw HUD
- `prefers-contrast` (future Accessibility pref)
- Text scaling: UI scale presets; `prefers-font-size` (future)

### Operable

- Full keyboard map — extend `STUDIO_SHORTCUTS.md` to all interactive surfaces
- Focus management: Settings overlay trap, dialog restore, rail icon focus
- Touch targets: minimum hit area at Large scale (~44×44 CSS px guideline)
- Visible `:focus-visible` on every interactive control
- Skip link / landmark regions for docked layout

### Understandable

- Label association (`for`/`id`, `aria-labelledby`) in Context + Settings
- Error messages and consent gates readable by screen readers

### Robust

- Semantic HTML pass on Settings, menus, timeline
- ARIA only where native semantics insufficient
- **Canvas / SVG rink:** Protocol panel + element list as primary AT path; keyboard parallels where feasible
- **Timeline clips:** roving tabindex or arrow-key navigation

---

## Known exceptions (canvas tier)

| Surface | Constraint | Mitigation |
|---------|------------|------------|
| Rink SVG markers | Pixel placement | Protocol + Context program list; keyboard element selection (future A11y-D) |
| Waveform canvas | No DOM text | Placeholder messages; beat grid is visual-only |
| Dense Design tier | Small controls at Default | Large UI scale preset; touch target audit at Large |

---

## CI policy (future)

- Static: Svelte a11y lint rules in `ci_gate.py`
- Component: focus-order tests for Settings, File menu, transport
- E2E: Playwright + axe-core smoke on docked Studio load
- Contrast: token-pair ratio script (warn → fail)

Phased rollout: **warn-only → fail** per rule (same pattern as color-literals guard).

---

## Phased program (after UI scale ships)

| Phase | Focus | Exit criterion |
|-------|--------|----------------|
| **A11y-A — Foundation** | Contrast audit, `prefers-reduced-motion`, focus-visible sweep | Doc + motion + focus rings |
| **A11y-B — Keyboard** | Timeline clips, context menus, roster matrix | Keyboard-only: open → place → PCS → export |
| **A11y-C — Settings + forms** | Overlay trap, toggle labels, compliance grids | axe smoke clean on all Settings tabs |
| **A11y-D — Canvas parallel paths** | Rink selection via list/protocol; path draw HUD announcements | AT can review program without pointing device |
| **A11y-E — CI hard gate** | axe + contrast in `ci_gate.py` | New UI PRs fail on critical violations |

**v1 posture:** Audit complete — remediation **deferred post–v1**. See [`ACCESSIBILITY_AUDIT.md`](ACCESSIBILITY_AUDIT.md) §13–14 for shipping stance, stage sizing, and implications.

---

## Deferred (not UI scale v1)

- `prefers-reduced-motion` / `prefers-contrast` prefs
- `prefers-font-size` / system text-size respect
- Screen-reader announcements for timeline edits, path draw, optimizer
- WCAG contrast certification on all anchor-derived colors
- Rinkside glanceable mode a11y
