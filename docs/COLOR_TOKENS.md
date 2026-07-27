# Color tokens — anchor / role system

*Authoritative input: [`app/src/lib/theme/anchors.default.json`](../app/src/lib/theme/anchors.default.json)*  
*Generated output: [`app/src/generated/theme.css`](../app/src/generated/theme.css) + [`theme.ts`](../app/src/generated/theme.ts)*  
*Frozen parity reference: [`theme-baseline.json`](theme-baseline.json)*  
*Last updated: 2026-07-27*

Run `npm run theme:build` (from `app/`) after editing anchors. `ci_gate.py` runs build + parity test.

---

## Material geometry (runtime — not in anchors file)

Emitted by `materialPipeline.ts` from `StudioThemePrefs.material.radius`:

| Token | Default | Role |
|-------|---------|------|
| `--material-pane-radius` | 20px | Pane / HUD shell |
| `--material-control-radius` | 12px | Dense controls |
| `--control-radius` | alias | Component CSS |
| `--control-radius-inner` | control − 2px | Segment inset buttons |

Coach-editable in Settings → Appearance. See `DESIGN_CONTROLS.md` §6.

## Destructive / status chrome

| Token | Value | Role |
|-------|-------|------|
| `--status-error` | `#ff3b30` | Delete, clear, menu danger text |
| `--border-error` | derived | `btn-error-outline` border |
| `--border-error-subtle` | derived | Hover fills |

Destructive actions use **error**, not `--warn` (`#ff9500`).

## Decisions (locked 2026-07-20)

| ID | Decision |
|----|----------|
| D1 | Notes lane label `#e85d4a` = derived `laneNotes` (brighter than `warm` anchor `#cc584a`) |
| D2 | `--status-info` / `--accent` = Apple system blue `#007aff`; Good = `#34c759`; Warn = `#ff9500` |
| D3 | Theatrical **clip** uses path RGB; lane label derived from path family |
| D4 | `chapters` purple `#6b5b95` stays a named anchor |
| D5 | Elements lane `#3d7dd6` = derived `laneElements` off `accent` |
| D6 | `buildTheme.ts` is pure TS (build-time + future client-side) |
| D7 | Parity test: exact match vs `theme-baseline.json` (re-sync after anchor/derivation edits) |
| D9 | `slate` anchor (`#8e8e93`) = Apple systemGray; not derived from accent |
| D8 | Literal-color guard: **enforce** — fails CI above 50 component literals |
| D10 | **Locked:** `teal` → **`path`** (“Blade path” picker); `depth` derived from path |
| D11 | **Locked:** `movement` / steps lane derived from **path** (blade family) |
| D12 | **Locked:** `warm` → **`annotations`** picker; notes + chapters **lane labels** derived (not transport chrome) |
| D13 | **Locked:** timeline **playhead** + **scrub** chrome use **UI accent** (`--accent` / `--chrome` family), not annotations red |
| D14 | **Derivation rule:** family tokens use `gradateOklch` only (ΔL/ΔC, **no hue shift**). If a token needs a different hue, it needs its own anchor. |

---

## Anchors (inputs — coaches edit these in Phase 4)

*Locked model: [`ANCHOR_AUDIT.md`](ANCHOR_AUDIT.md) Option D — **6 pickers**.*

| Picker label | Anchor key | Hex (default) | Role |
|--------------|------------|---------------|------|
| Ice | `surface` | `#f2f2f7` | App body, ice field (Apple systemGray6) |
| Text | `ink` | `#1c1c1e` | Primary text, blade traces (label) |
| Neutral | `slate` | `#8e8e93` | Muted chrome, ruler/music (systemGray) |
| UI tint | `tint` | `#769fcd` | Frost field wash (EDGES ice blue, not systemTeal) |
| UI accent | `chrome` | `#007aff` | Tabs, hovers (systemBlue) |
| Elements | `elements` | `#32ade6` | Elements lane, jumps (systemCyan) |
| Blade path | `path` | `#00c7be` | Rink trace, skater (systemMint) |
| Annotations | `annotations` | `#ff3b30` | Notes, chapters root (systemRed) |

**Derived (not pickers):** `depth` ← path; `movement`/steps lane ← path; theatrical ← path; notes/chapters **lane** colors ← annotations.

**Transport (not lane pickers):** playhead stroke `--accent`; scrub handle/label `--surface-scrub-handle` / `--surface-scrub-label` (accent RGB in `buildTheme.ts`). Music waveform scrub uses the same handle token.

### Glass config (`glass` in anchors file)

Opacity knobs (0–1); white fill + frost-tinted edge computed at build time.

| Key | Default | Maps to |
|-----|---------|---------|
| `paneBg` | `0.12` | `--glass-bg` |
| `paneHeader` | `0.20` | `--glass-bg-header` |
| `border` | `0.42` | `--glass-border` |
| `edge` | `0.28` | `--glass-edge` (frost RGB) |
| `highlight` | `0.55` | `--glass-highlight` |
| `veil` | `paneBg + 0.02` | `--surface-glass-veil` |
| `faint` | `paneBg × 0.67` | `--surface-glass-faint` |
| `insetHighlight` | `0.85` | `--inset-glass-highlight` |

---

## Derived roles (generated — do not hand-edit)

| Family | CSS tokens | Source |
|--------|------------|--------|
| Palette | `--palette-100`…`400` | OKLCH: `surface` → `slate` frost → light `accent` kiss at 300 |
| Surfaces | `--ice`, `--ice-surface`, `--canvas-void`, `--frost`, … | Derived from palette (`deriveSurfaces`) |
| Ink | `--text`, `--ink`, `--blade`, `--edge` | ink.* (`--text` = Appearance Text swatch; `--ink` legacy alias) |
| RGB companions | `--frost-rgb`, `--accent-rgb`, `--ink-rgb`, `--slate-rgb` | Derived from palette/ink |
| Chrome borders | `--border-frost`, `--border-frost-subtle`, `--border-accent`, … | frost/accent RGB + opacity |
| Chrome surfaces | `--surface-input`, `--surface-popover`, `--surface-frost`, … | white/frost alpha stacks |
| Chrome interaction | `--hover-accent`, `--active-accent-border`, `--focus-accent-ring`, `--focus-ring-strong`, `--focus-ring-color` | accent RGB |
| Chrome shadow | `--shadow-ink`, `--shadow-ink-pane`, `--shadow-ink-clip` | ink RGB |
| Grid lines | `--grid-major` … `--grid-fine` | slate RGB |
| Accents | `--accent-sage`, `--accent-coral`, `--accent-teal`, … | anchor mapping |
| Lanes | `--track-*` | `TRACK_LANES.*.color` |
| Glass | `--glass-*`, `--surface-glass-*` | `glass` opacity config in anchors file → `deriveGlass()` |
| Rink | `--rink-*` | rink.* |
| Status | `--warn`, `--status-error`, `--status-success-text`, … | status.* (fixed hues) |

Legacy alias: `--success` → `--status-info` (blue).

---

## Timeline lanes (`TRACK_LANES`)

| Lane | Label color | Clip fill |
|------|-------------|-----------|
| ruler | `#4a6278` | `rgba(74,98,120,0.3)` |
| music | `#5c6b7a` | `rgba(92,107,122,0.58)` |
| chapters | `#8d3d33` | `rgba(141,61,51,0.58)` — burgundy gradation of annotations |
| notes | `#e76252` | `rgba(231,98,82,0.75)` |
| elements | `#3d7dd6` | `rgba(61,125,214,0.78)` |
| steps (Movement) | `#00a590` | `rgba(0,165,144,0.82)` |
| expression | `#00ac9b` | `rgba(4,191,173,0.68)` — clip uses path |

Clips computed by `clipRgba(clipColor ?? color, clipAlpha)` in `buildTheme.ts`.

### Timeline transport (playhead / scrub)

| Element | Token | Source |
|---------|-------|--------|
| Playhead line | `--accent` | UI accent (`chrome` anchor family) — `TrackTimeline.svelte` |
| Playhead scrub pulse | `--ring-accent-pulse` | accent family |
| Scrub handle (waveform) | `--surface-scrub-handle` | `buildTheme.ts` ← accent RGB |
| Scrub time label | `--surface-scrub-label` | `buildTheme.ts` ← accent RGB |

Do **not** use `--track-notes` / annotations red for playhead or scrub — that family is for the Notes **lane** only.

### Lane label contrast on `--ice` (A11Y-008)

Spot-check on default Ice preset (2026-07-27, `contrastRatio()` label hex vs `--ice` `#f2f2f7`). Lane stripes are decorative; labels appear in timeline chrome. **Not in theme CI** — documented for a11y audit traceability.

| Lane | Token | vs `--ice` | ≥ 3:1 (non-text) | ≥ 4.5:1 (text) |
|------|-------|------------|------------------|----------------|
| ruler | `--track-ruler` | 6.76:1 | Pass | Pass |
| music | `--track-music` | 8.97:1 | Pass | Pass |
| chapters | `--track-chapters` | 5.58:1 | Pass | Pass |
| notes | `--track-notes` | 3.07:1 | Pass | Fail |
| elements | `--track-elements` | 2.28:1 | Fail | Fail |
| steps | `--track-steps` | 2.53:1 | Fail | Fail |
| expression | `--track-expression` | 2.32:1 | Fail | Fail |

Bright lane hues on ice are identity markers; clip fills use separate alpha stacks. Future: lane label contrast in theme CI or lane-specific label derivation if procurement requires.

### UI scale and contrast (A11Y-007)

Color **contrast ratios are scale-independent** — `--ui-scale` scales physical px (focus ring offset, control height, lane row height) but not OKLCH anchor hex values. Theme CI (`theme-derivation-test.ts`) runs at Default scale (`--ui-scale: 1`).

| Preset | `--ui-scale` | `--control-height-button` (approx.) | Notes |
|--------|--------------|-------------------------------------|-------|
| Default | `1` | 28px | Baseline theme CI |
| Large | `1.35` | ~38px | Touch-target bump; same token ratios — see [`UI_SCALE.md`](UI_SCALE.md) |

Keyboard focus ring offset: `--focus-ring-offset: calc(2px * var(--ui-scale))` in `app.css`.

---

## Progress fills (rink element badges)

`#eef6fc` → `#2e4a63` (8 steps). `ringColorForProgress()` uses `ACCENTS.slate` on the three palest fills.

**Chapter marker rings (2026-07-24):** when a program has **2+ chapters** and Settings → Personalization
**Chapter colors on markers** is on, element markers get an outer ring stroke from this ladder
(`resolveEventChapterIndex` + `ringColorForProgress`). Order badges stay `--ink` / `--ice`. Paths are
unchanged. Fewer than two chapters or toggle off → neutral markers (today's rink).

---

## Literal migration status

Phase **2** complete — `color-literals-guard.ts` enforces cap (0 literals).  
Phase **3** — palette/surfaces/lanes derived in `deriveTheme.ts` + `oklch.ts`; contrast in `theme-derivation-test.ts`.

---

## Related

- [`DESIGN_IDENTITY.md`](DESIGN_IDENTITY.md) — principles (defers here for hex)
- [`MATERIAL_LAYER.md`](MATERIAL_LAYER.md) — frame lighting tokens
- [`DESIGN_SYSTEM_ARCHITECTURE.md`](DESIGN_SYSTEM_ARCHITECTURE.md) — portable layer model
- [`DARK_MODE.md`](DARK_MODE.md) — Phase 5 dark anchors
- [`data/render-themes/default.studio.json`](../data/render-themes/default.studio.json) — regenerated on theme build
