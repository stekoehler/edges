# Material layer

Studio chrome material contract: `{ chroma, material }` prefs → `buildTheme()` → class-keyed CSS vars + legacy `--glass-*` aliases.

## Types

- **`ChromaDerive`** — `iceDepth` only (rink surface depth)
- **`Material`** — pane glass opacities, blur, elevation, `radius.window`, grain, gradient, pointer, `enabledOn` classes

## Emission

`emitMaterialTokens()` in `app/src/lib/theme/emitMaterialTokens.ts` writes `--material-*` tokens and legacy aliases. Chrome blur absorbs the former TopBar ×0.64 hack; overlay blur uses ×0.67.

## Surface classes

See `app/src/lib/theme/surfaceClasses.ts`. Components use `data-surface="pane|chrome|overlay|…"`.

## Chroma / material independence (spike)

| Option | Behaviour |
|--------|-----------|
| A | Material presets reset glass only; chroma presets reset anchors only (current) |
| B | Cross-product chips (chroma × material) |
| C | Single “appearance” bundle merges both |

**Recommendation:** Option A for v1 — matches separate `presetId` / `materialId` on prefs.

## Runtime

`materialRuntime.ts` — pointer vars (`--material-sweep-angle`, etc.) and ambient phase; default off unless preset enables.
