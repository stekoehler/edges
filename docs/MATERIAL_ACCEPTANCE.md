# Material acceptance checklist

Manual sign-off for dev-tier material presets.

## Liquid metal

- [ ] Pane edge specular / gradient visible on floating panes
- [ ] No banding on large blurred surfaces (grain on)
- [ ] Rink sheet, timeline clips, waveform unchanged vs Default material

## Iridescent

- [ ] Hue shift visible on accent chips / active segment buttons
- [ ] Panes, rink, timeline clips unchanged
- [ ] Ambient drift subtle at default speeds

## Automated gates

- `material-snapshot-test.ts` — liquidMetal cssVar hash + grain opacity
- `theme-parity-test.ts` — Default material unchanged vs baseline
