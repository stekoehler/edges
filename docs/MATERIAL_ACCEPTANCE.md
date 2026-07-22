# Material acceptance checklist (v2)

Manual sign-off after Material v2 shell lighting. **Success = chrome spectacle + program identity unchanged.**

## Default / Ice regression

- [ ] Default (Ice + Frosted glass) visually unchanged vs pre-v2 baseline
- [ ] `theme-parity-test` + Default `material-snapshot-test` pass

## Quicksilver (light)

- [ ] Metal band visible on design bar + pane header — not flat gray wallpaper
- [ ] Rink, lane clip colors, waveform unchanged vs Ice

## Prism (light)

- [ ] Spectral edges on pane header + Stage/Save / active chips
- [ ] Rink and timeline clips unchanged; not lavender wallpaper on program field

## Deepwater (dark)

- [ ] Glow + metal read as transformative in dark mode

## Full pane (Context / Design / Protocol / Timeline)

- [ ] Header + body + inner rails (tabs, design bar, timeline gutter) read as glass
- [ ] Form fields, protocol table rows, swatches remain crisp

## Automated gates

- `material-token-schema-test.ts` — schema v2 key set
- `material-layers-test.ts` — per-tier tokens, specular/rim wired, mode scaling
- `material-snapshot-test.ts` — liquidMetal / iridescent hashes
- `material-token-guard.ts` — no `--material-` in `.svelte` files
- `surface-class-test.ts` — registry parity
- `showcase-presets-test.ts` — header vs body tokens differ
- `theme-parity-test.ts` — Default chroma unchanged
- `uv run python scripts/ci_gate.py`
