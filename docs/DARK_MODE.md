# Dark mode — exploration (deferred)

*Status: documented only — not implemented. Last reviewed: 2026-07-18.*

## Why consider it

Light Studio chrome reads as calm but bland to some users. A dark palette anchored on deep navy + teal could make blade traces and program content pop while keeping the tool quiet (see `DESIGN_IDENTITY.md` principle #2: *the program is vivid; the tool is quiet*).

This does **not** replace the light identity — dark would be an optional Studio preference. Light remains the default until Rinkside is designed and we know glance/contrast needs at the boards.

## Anchor palette (user-provided)

| Swatch | Hex | Proposed role |
|--------|-----|----------------|
| Void | `#121358` | App canvas, deepest background |
| Surface | `#232F72` | Panes, timeline bar, floating panels |
| Muted | `#2F578A` | Borders, grid, secondary labels |
| Accent | `#36ADA3` | Selection, paths, active states, brand tick |

`#36ADA3` is close to the current `--accent-teal` (`#04bfad`) — path drawing and blade-tracing semantics carry over.

## Derived tokens (not in anchor set)

The rink **cannot** use `#121358` as ice — choreography would disappear. Proposed rink field:

- `--ice` / rink sheet: `#1a2f52` → `#1e3660` (lifted “night ice” gradient)
- `--ink` / primary text: `#e8f2fa`
- `--blade`: `#f0f7fc` (path strokes, marker glyphs)
- `--edge` / muted text: `#8eb4d4`
- Warm counter-accent (jumps, warnings): keep one coral (`#e07a5f`) so the UI isn’t all teal-on-navy

## Visual mockup

Static exploration: **`mockups/dark-mode-explore.html`** — open in a browser. Shows rink + timeline + protocol pane with the proposed mapping. Not wired to the app.

## Feasibility (high)

| Layer | Effort | Notes |
|-------|--------|-------|
| Chrome (panes, protocol, inspector) | Low | Tokens live in `app/src/app.css`; components use `var(--…)` |
| Rink (ice, grid, paths) | Medium | Ice tint + a few hardcoded `#fff` / `rgba` in `ProgramMap.svelte` |
| Timeline clip fills | Medium | `app/src/lib/studio/colors.ts` mirrors CSS with hardcoded hex |
| Glass / context menus | Medium | Current glass uses `rgba(255,…)` — needs dark glass tokens |
| Edge audit | Low–medium | ~120 hardcoded colors across ~45 Svelte files; mostly one-liners |

**No theme system exists today** — no `prefers-color-scheme`, no `data-theme`. Implementation is additive.

Rough estimate when we pick it up: **~1 day** for token block + toggle + chrome; **+1 day** for rink, waveform, heatmap, roster grids.

## Implementation sketch (when ready)

1. Add `[data-theme="dark"]` block in `app/src/app.css` mirroring `:root` structure.
2. Toggle: `localStorage` + `document.documentElement.dataset.theme`; optional `prefers-color-scheme` as default.
3. `colors.ts`: dark `TRACK_LANES` / `PROGRESS_FILLS` or read computed CSS variables for canvas timeline.
4. Audit pass on hardcoded light `rgba(255,…)` in rink SVG and menus.
5. Visual loop: screenshot rink + timeline + protocol against `mockups/dark-mode-explore.html`.

## Open questions (decide before build)

1. **Default** — dark only when chosen, or follow system?
2. **Rink ice** — darker “arena at night” (mockup) vs slightly lighter sheet (closer to real ice under lights)?
3. **Scope** — full app in v1, or Studio chrome first and rink/timeline in v2?
4. **Rinkside** — separate high-contrast palette later, or same dark theme?

## Relationship to design identity

`DESIGN_IDENTITY.md` anchors on cool ice-white and blade tracing on light. Dark mode inverts the field, not the signature: **teal blade traces on a deep ice tint** may read *more* characteristic than pale ice. Update identity doc when we ship, not before.

## References

- Tokens (light): `app/src/app.css`
- Timeline palette (TS): `app/src/lib/studio/colors.ts`
- Design principles: `docs/DESIGN_IDENTITY.md`
