# Color tokens — current inventory

*Authoritative CSS: `app/src/app.css`. Timeline/rink progress: `app/src/lib/studio/colors.ts`.*
*Last reviewed: 2026-07-18.*

Use this doc when tuning the light theme or scoping dark mode (`docs/DARK_MODE.md`). Hex values here reflect **what ships in code**, not the older first-pass values in `DESIGN_IDENTITY.md`.

---

## 1. Canonical CSS tokens (`app/src/app.css`)

### Core palette scale

| Token | Hex | Use |
|-------|-----|-----|
| `--palette-100` | `#f7fbfc` | Lightest cool white; select dropdown option backgrounds |
| `--palette-200` | `#d6e6f2` | Same as canvas void / ice-deep |
| `--palette-300` | `#b9d7ea` | Borders, dividers, rink boards |
| `--palette-400` | `#769fcd` | Mid blue; primary accent |

### Surfaces & canvas

| Token | Hex | Use |
|-------|-----|-----|
| `--canvas-void` | `#d6e6f2` | Infinite canvas background (`InfiniteCanvas`) |
| `--ice` | `#f7fbfc` | App `body` background, form fields |
| `--ice-surface` | `#eef6fc` | Rink sheet fill (`RinkSheet`) |
| `--ice-deep` | `#d6e6f2` | Selected table rows, inspector-style panels |
| `--ice-shadow` | `#b9d7ea` | Panel shadow tone (defined; lightly used) |
| `--frost` | `#b9d7ea` | Borders, section dividers (`Inspector`, tabs) |

### Typography & ink

| Token | Hex | Use |
|-------|-----|-----|
| `--ink` | `#2e4a63` | Primary text, headings, selected states, path strokes when selected |
| `--blade` | `#2e4a63` | Rink marker glyphs, path anchor text (same as ink) |
| `--edge` | `#6b8aab` | Muted labels, captions, pane headers, secondary UI text |

### Accents

| Token | Hex | Use |
|-------|-----|-----|
| `--accent` | `#769fcd` | Selection rings, links, active tabs, saved path curves, snap rings |
| `--accent-sage` | `#bfcc76` | Step/choreo rink strokes, movement lane semantic |
| `--accent-coral` | `#cc584a` | Warnings, notes lane, playhead, compile chips, annotation pins |
| `--accent-slate` | `#646d78` | Muted protocol text, spin semantic |
| `--accent-forest` | `#01403a` | Theatrical/expression lane, path anchor rings, governance UI |
| `--accent-teal` | `#04bfad` | Path draw anchors, skater dot, ice-coverage bars, roster “set” cells |
| `--forest-rgb` | `1, 64, 58` | Translucent forest fills: `rgba(var(--forest-rgb), …)` |
| `--teal-rgb` | `4, 191, 173` | Translucent teal fills for path endpoints, roster highlights |

### Element semantics (legacy aliases)

| Token | Hex | Use |
|-------|-----|-----|
| `--jump` | `#769fcd` | Jump element color (mirrors accent) |
| `--spin` | `#646d78` | Spin element color |
| `--step` | `#bfcc76` | Step element color |
| `--ember` | `#cc584a` | Warm accent (overlaps coral) |
| `--success` | `#769fcd` | Success state (blue, not green) |
| `--fail` | `#cc584a` | Error/fail state |

### Rink markings

| Token | Value | Use |
|-------|-------|-----|
| `--rink-boards` | `#b9d7ea` | Rink border/boards stroke |
| `--rink-center` | `rgba(204, 88, 74, 0.55)` | Center ice dot (~coral `#cc584a`) |
| `--rink-quarter` | `rgba(118, 159, 205, 0.5)` | Blue lines, quarter marks |

### Timeline lanes (CSS — mostly superseded by `colors.ts` in practice)

| Token | Hex | Lane |
|-------|-----|------|
| `--track-elements` | `#769fcd` | Elements |
| `--track-steps` | `#bfcc76` | Movement |
| `--track-music` | `#646d78` | Music |
| `--track-expression` | `#cc584a` | Notes |
| `--track-theatrical` | `#01403a` | Expression |
| `--track-ruler` | `#646d78` | Time ruler |

### Glass / frosted panes

| Token | Value | Use |
|-------|-------|-----|
| `--glass-bg` | `rgba(255,255,255,0.12)` | `FloatingPane` body |
| `--glass-bg-header` | `rgba(255,255,255,0.2)` | Pane headers |
| `--glass-border` | `rgba(255,255,255,0.42)` | Pane border |
| `--glass-edge` | `rgba(185,215,234,0.28)` | Subtle edge (defined) |
| `--glass-highlight` | `rgba(255,255,255,0.55)` | Top highlight on panes |

### Global form controls

| Value | Use |
|-------|-----|
| `rgba(185,215,234,0.55)` | `.ui-select` border |
| `rgba(255,255,255,0.35)` | `.ui-select` background |
| `#6b8aab` (SVG chevron) | Dropdown arrow (`--edge`) |

---

## 2. TypeScript palette (`app/src/lib/studio/colors.ts`)

Used by `TrackTimeline.svelte` (lane labels + clip fills) and `ProgramMap.svelte` (element-order badge fills).

### `PALETTE` — mirrors CSS palette

`#f7fbfc`, `#d6e6f2`, `#b9d7ea`, `#769fcd`

### `ACCENTS`

| Key | Hex | Use |
|-----|-----|-----|
| sage | `#bfcc76` | Movement lane accent |
| coral | `#cc584a` | Notes/errors |
| slate | `#646d78` | Badge ring on pale progress fills |
| forest | `#01403a` | Expression/theatrical |
| teal | `#04bfad` | Path/skater accent |

### `TRACK_LANES` (actual timeline clip colors — brighter than CSS `--track-*`)

| Lane | Label color | Clip fill |
|------|-------------|-----------|
| ruler | `#4a6278` | `rgba(74,98,120,0.3)` |
| elements | `#3d7dd6` | `rgba(61,125,214,0.78)` |
| steps (Movement) | `#7fa318` | `rgba(127,163,24,0.82)` |
| music | `#5c6b7a` | `rgba(92,107,122,0.58)` |
| expression (Notes) | `#e85d4a` | `rgba(232,93,74,0.75)` |
| theatrical (Expression) | `#028a7d` | `rgba(4,191,173,0.68)` |
| chapters | `#6b5b95` | `rgba(107,91,149,0.58)` |

### `PROGRESS_FILLS` (rink element badges: early → late in program)

`#eef6fc` → `#d6e6f2` → `#b9d7ea` → `#9bb8d4` → `#769fcd` → `#646d78` → `#4a6278` → `#2e4a63`

`ringColorForProgress()` uses `ACCENTS.slate` for the three palest fills so rings stay visible on white ice.

---

## 3. Major surfaces by area

### Infinite canvas (`InfiniteCanvas.svelte`)

- Background: `--canvas-void`
- Radial highlight: `rgba(247,251,252,0.9)` (ice white glow)
- Dot grid: `rgba(118,159,205,0.12)` (palette-400)

### Rink sheet (`RinkSheet.svelte`)

- Ice fill: `--ice-surface`
- Markings: `--rink-boards`, `--rink-quarter`, `--rink-center`

### Rink overlays (`ProgramMap.svelte`, grids)

- **Saved paths:** `--accent` stroke; selected → `--ink`
- **Draft paths:** dashed `--accent`
- **Cross grids:** `rgba(118,159,205, opacity)`; origin `rgba(46,120,180, opacity)`
- **Path draw handles:** white fill, `--accent` stroke; endpoints `--accent-teal` / `--accent-forest`
- **Skater playback:** halo `rgba(4,191,173,0.2)`; core `--accent-teal`, white stroke
- **Element badges:** `PROGRESS_FILLS` by program order
- **Annotations:** `--accent-coral` glyph

### Ice coverage heatmap (`IceCoverageHeatmap.svelte`)

- Cells: `--accent-teal` at 8–50% opacity
- Zone grid: `rgba(4,191,173,0.22)`

### Timeline (`TrackTimeline.svelte`)

- Lane clips: `TRACK_LANES.*.clip`
- Path glide clips: `rgba(61,125,214,0.18)` + dashed `rgba(61,125,214,0.75)` (elements blue, not teal)
- Playhead: `--accent-coral`
- Note markers: `--accent-coral` tick; white/coral tag
- Movement selection: `--accent-coral` inset ring
- Compile chip: coral; choreo chip: `--accent-forest`
- Insert tick: `--accent-teal`

### Music waveform (`MusicWaveformLane.svelte`)

- Beat grid: `rgba(74,98,120,0.18)`
- Waveform bars: `rgba(100,109,120,0.35–0.45)`
- Played region: `rgba(61,125,214,0.55)`
- Lane gradient: white → `#d6e6f2`

### Floating chrome (`FloatingPane`, menus, buttons)

- Glass tokens + shadows `rgba(46,74,99,0.12–0.26)`
- Interactive borders: `rgba(185,215,234,…)` and `rgba(118,159,205,…)`
- Hover/active: `rgba(118,159,205,0.14–0.28)`

---

## 4. Semantic / status colors (hardcoded, not in `:root`)

Referenced in components; some use fallbacks like `var(--warn, #c45a00)` where `--warn` is **never defined** in `app.css`.

| Hex | Typical use |
|-----|-------------|
| `#9a4500` | Warning text — physics hints, path-draw warnings, roster hints, PCS stretch warnings |
| `#9a2000` | Hard block — physics “can’t place” |
| `#9a6b00` | Optimizer caution |
| `#c45a00` / `#b45309` | Save/music warn fallbacks |
| `#b42318` | Destructive context-menu actions (delete) |
| `#b33` | Fail text fallback (`OptimizerAdvisor`, `CollapsibleSection`) |
| `#2d7a4f` | Success text fallback (green — inconsistent with `--success` being blue) |
| `#2a7a6e` | Teal fallback in `ScoreForecast` |
| `#fff` | White text on timeline clips, badge strokes, skater core outline |

Warning **backgrounds** often use `rgba(230,83,0,0.06–0.1)` (Uber orange `#e65300` family).

---

## 5. Recurring RGBA families (derived, not named tokens)

| RGB base | ~Hex | Where |
|----------|------|--------|
| `185, 215, 234` | `#b9d7ea` | Borders everywhere (frost) |
| `118, 159, 205` | `#769fcd` | Hovers, snaps, pane snap guides, ghost rings |
| `255, 255, 255` | white | Glass surfaces, inputs, badge fills |
| `46, 74, 99` | `#2e4a63` | Drop shadows, note selection |
| `204, 88, 74` | `#cc584a` | Coral notes lane tint, playhead glow |
| `61, 125, 214` | `#3d7dd6` | Path timeline clips, waveform |
| `4, 191, 173` | `#04bfad` | Teal path-draw / skater / roster |
| `1, 64, 58` | `#01403a` | Forest theatrical / start anchor |
| `191, 204, 118` | `#bfcc76` | Sage selected chips in builders |
| `46, 120, 180` | — | Grid origin cross (slightly brighter than ink) |

---

## 6. Gaps & inconsistencies

1. **Two parallel systems** — CSS `--track-*` tokens vs `colors.ts` `TRACK_LANES` (timeline uses TS with **different, brighter** hex values).
2. **`--success` is blue** (`#769fcd`) but component fallbacks use **green** (`#2d7a4f`).
3. **`--warn` is referenced** but never defined in `app.css`.
4. **~120 hardcoded hex/rgba** across ~45 Svelte files — mostly borders and glass, not routed through tokens.
5. **Coral exists as** `#cc584a` (token) and `#e85d4a` (timeline notes lane).
6. **`DESIGN_IDENTITY.md`** lists older hex values (`#F2F6F9`, `#3B6FE0`, `#E8654F`) that do not match live `app.css`.

Dark-mode work should consolidate these before adding a second theme block.

---

## 7. Scale

**~35 distinct hex values** in active use, plus **~15 rgba patterns** built from those bases.

---

## Related docs

- `docs/DESIGN_IDENTITY.md` — design principles and first-pass token intent
- `docs/DARK_MODE.md` — deferred dark theme exploration
- `mockups/dark-mode-explore.html` — static dark palette mockup
