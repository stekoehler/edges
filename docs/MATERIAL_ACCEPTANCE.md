# Material acceptance checklist (v2)

Manual sign-off after Material v2 shell lighting. **Success = chrome spectacle + program identity unchanged.**

## Default / Ice regression

- [ ] Default (Ice + Frosted glass) visually unchanged vs pre-v2 baseline
- [ ] `theme-parity-test` + Default `material-snapshot-test` pass
- [ ] Default window 20px / control 12px corners read intentional on panes and dense controls

## Control corners

- [ ] Appearance **Control corners** slider moves chips, selects, inputs, segment buttons, steppers
- [ ] **Window corners** slider moves floating pane shells only (not lane clips)

## Quicksilver (light)

- [ ] Metal band visible on design bar + pane header — not flat gray wallpaper
- [ ] Pointer-tracked linear sheen; no double static + pointer highlight
- [ ] Rink, lane clip colors, waveform unchanged vs Ice

## Prism (light)

- [ ] Spectral edges on pane header + Stage/Save / active chips
- [ ] Rink and timeline clips unchanged; not lavender wallpaper on program field

## Glass (shipping — light liquid glass)

Signed off 2026-07-24 (docked Fixed layout). **Locked** — see `docs/GLASS_THEME.md`.

- [x] **Frost + lens** — vibrancy blur; unified pane crown/wash; void bleeds through body
- [x] **Prismatic edge** — conic ring + dark bevel pool on exterior panes (not timeline)
- [x] **Elevation** — `glow` style, `glowStrength: 0` (no drop shadow, no pane halo)
- [x] **Shell gate** — `data-material-gradient` on `.studio-root` via `syncStudioMaterialShell`
- [x] **Rink glow** off; program field identity unchanged

## Smoked Glass (shipping — dark liquid glass)

Signed off 2026-07-23 (dark); re-affirmed 2026-07-24 after light/dark split. **Locked** — see `docs/GLASS_THEME.md`.

- [x] **Dark:** liquid glass (blur + vibrancy + dual-edge rim); pane body/header depth readable
- [x] **Docked Fixed mode:** unified pane lens; timeline flat data plane (no per-lane glow)
- [x] **Rink glow** independent knob; preset ships at 0
- [x] Program field identity unchanged

## Deepwater (dark)

- [ ] Glow + metal read as transformative in dark mode

## Destructive actions

- [ ] Clear / Delete / menu danger use error red (`btn-error-outline`), not warn orange

## Full pane (Context / Design / Protocol / Timeline)

- [ ] Header + body + inner rails (tabs, design bar, timeline gutter) read as glass
- [ ] Form fields, protocol table rows, swatches remain crisp

## Context Athlete tab

- [ ] Single scroll (no nested profile + roster scrollbars)
- [ ] **Known elements** collapsible section; badge shows known/total

## Automated gates

- `material-token-schema-test.ts` — schema v2 key set
- `material-layers-test.ts` — per-tier tokens, specular/rim wired, mode scaling
- `liquid-glass-test.ts` — Glass / Smoked Glass token hashes + shell tokens
- `material-token-guard.ts` — no `--material-` in `.svelte` files
- `surface-class-test.ts` — registry parity
- `showcase-presets-test.ts` — header vs body tokens differ
- `theme-parity-test.ts` — Default chroma unchanged
- `uv run python scripts/ci_gate.py`
