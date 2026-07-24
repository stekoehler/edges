# Studio UI — Infinite canvas, floating panes, multi-track timeline

*Direction locked 2026-07-17. Supersedes the fixed grid layout in `studio-mockup.html`.*

## Core metaphor

**An infinite planning canvas** with a **stylized rink sheet** fixed at the coordinate origin — not a panel in a grid. Everything else is a **floating pane** coaches can move and resize. The program's time dimension is a **multi-track timeline** (DAW / NLE lineage), synchronized with the canvas.

Hosting deferred; this is the desk **Studio** mode only (`DESIGN_IDENTITY.md` → Rinkside stays a separate projection later).

---

## 1. Infinite canvas + rink anchor

### Canvas
- Pan (drag background or space+drag) and zoom (scroll/pinch) without bound.
- World origin = **center of the rink sheet** (matches document schema: `rink.origin: center`, 60×30 m).
- Outside the sheet: cool neutral void (`--canvas-void`), not fake ice — only the sheet reads as ice.

### Rink sheet (simplified schematic)

**Not a hockey diagram.** The reference sketch you shared is useful for *schematic clarity* (zones, thin lines, labels) but EDGES documents are **ISU figure skating** sheets (60 m × 30 m). We adopt the *style*, not hockey geometry (no face-off circles, no NHL zones).

**On-sheet markings (minimal):**
| Mark | Meaning |
|------|---------|
| Rounded rectangle | Boards |
| Red line (short axis, center) | Center line — primary orientation anchor |
| Faint grey lines at ±10 m (long axis) | Optional third-lines (choreographic zones, unlabeled by default) |
| **"+" every 5 m** | Coordinate system hint (replaces full grid) — origin at center cross is slightly heavier |

**Off-sheet:** no grid. Coaches choreograph in meters via the `+` rhythm and status readout when precision matters.

### Program geometry on the sheet
- Blade tracings: thin `--blade` strokes (signature mark).
- Elements: typology markers at exit position (see §4).
- Annotations: small pins from `annotations[]`, filterable.

---

## 2. Floating panes

All tools except the canvas are **panes** — semi-transparent cards over the void.

| Property | Value |
|----------|--------|
| Background | Material tier `paneBody` — glass from `materialShell.css` + runtime prefs (not a fixed rgba) |
| Border | 1px frost border tokens |
| Shadow | Mode-aware elevation (`shadow` light / `glow` dark) |
| Chrome | drag handle (title bar), resize grip (bottom-right) |
| Corners | `--material-pane-radius` (default 20px, coach-tunable) |
| Persistence | Layout saved to `localStorage` (`edges.studio.panes.v5`) per device |

**Default panes (current):**

| Pane id | Contents | Default shape |
|---------|----------|---------------|
| `athlete` | **Athlete** tab (identity + collapsible Known elements) · **Program** · **Config** (consent, Appearance) | Vertical, left |
| `builder` | **Jumps \| Spins \| Steps \| PCS** — modular element construction + PCS baseline | Horizontal bar (~640px), above timeline |
| `timeline` | Multi-track timeline + **transport strip** (timecode, music, play/pause glyph, top-right above tracks) | Full width, bottom |
| `protocol` | TES table + compliance + selected-element detail | Vertical, right |
| `chrome` | **Program ▾** (New, Open, Share, Versions, Clear program), **Edit ▾** (Undo, Redo, Clear ice, Deselect), undo/redo glyphs | Fixed top bar — not a pane |

Coaches rearrange and resize; minimum sizes prevent unusable slivers.

### Top bar vs timeline transport

| Control | Home |
|---------|------|
| Undo / Redo | Top bar glyphs + Edit ▾ |
| New / Open / Share / Versions / Clear program | Program ▾ |
| Clear ice / Deselect | Edit ▾ |
| Play / Pause, timecode, track title, **Music ▾** (attach / remove / beats) | Timeline pane **header** (right side) |
| Draw path | Design pane toolbar (+ rink context menu) |

Cold start without a workspace snapshot shows a **welcome screen** (New program · Open · optional sample) — no silent demo load.

---

## 3. Multi-track timeline

Time runs **left → right** (seconds primary; beat ticks secondary). One row per **track**; clips are events projected onto the rows they belong to.

| Track | Document source | Clip content |
|-------|-----------------|--------------|
| **Ruler** | `music.durationSec`, beat map | Tick marks, bar lines, playhead |
| **Elements** | `events` where `kind=element` | ISU code, semantic color |
| **Steps & transitions** | `kind` ∈ transition, step, choreo | Label / kind |
| **Music & phrases** | `music.phrases`, `beatMap` | Phrase regions; BPM change markers |
| **Expression** | `body` channels + `annotations` | Pose tokens; coach-cue markers |
| **Theatrical** | `kind=theatrical` | Intent token |

**Synchronization (non-negotiable):**
- Scrubbing playhead updates all tracks + highlights rink position.
- Selecting a clip selects the event everywhere (pane, canvas, inspector).
- Phrase bands in music track align with element clips that reference `phraseId`.

This is the interactive form of `EXPORT_PROJECTIONS.md` — not a separate export surface.

---

## 4. Visual typology (rink map)

### Anchor: existing notation (do not reinvent)

| Layer | Standard | Use in EDGES |
|-------|----------|--------------|
| Element codes | ISU SOV (`3Lz+3T`, `FSSp4`, `StSq3`) | Primary label on marker + element track |
| Error signs | `<`, `<<`, `q`, `e`, `!` | Suffix on code, amber tint |
| Turn/step abbrev | ISU Technical Panel (`Br`, `Ro`, `Co`, `Tw`, `ChO`, …) | Step decomposition / StSq tooling |
| Entry/exit | `skaterState` foot+edge (`LFO`, `RBO`, …) | Inspector + continuity warnings |

### EDGES map glyphs (data-driven — WP-E shipped)

Canonical defaults live in `app/src/lib/studio/glyphRegistry.ts` (migrated from
`data/render-themes/default.studio.json`). Coaches customize per-type shape/symbol/colors and global
size/outline/glow in **Settings → Glyphs** (`glyphPrefs.ts`, coach-local). Timeline labels stay
text-based for v1.

| Kind | Default glyph | Default container | On-ice behavior |
|------|---------------|-------------------|-----------------|
| Jump / combo | **▲** (triangle) | Symbol only | At landing; ISU code beside |
| Spin | **↻** in circle (U+21BB) | Circle on ice | At spin center |
| Step / StSq / turn | **●** filled circle | Circle (blade swatch) | Movement lane + uncompiled StSq shell |
| ChSq / choreo / Expression | **■** filled square | Square | `ChSq*`, `kind=choreo`, `kind=theatrical` |
| Pose | **▽** in circle (U+25BD) | Circle on ice | `kind=pose` |
| Transition | *(no marker)* | — | Path only |
| Coach annotation | **\*** in circle | Circle (notes swatch) | `annotations[]` |

Path drawing stays the **blade tracing** — the vivid layer. Markers are legible at zoom-out; paths hold the choreography.

### What we're not doing
- Reinventing ISU shorthand for elements (codes are the notation).
- Hockey-specific markings on the sheet.
- A full 1 m grid (only `+` at 5 m).

---

## 5. Implementation map

See also **`docs/STUDIO_CHROME.md`** — shipped chrome layout, transport strip, Program/Edit menus, boot policy, and rink glyph table.

| Piece | Location |
|-------|----------|
| Rink glyph registry + prefs | `glyphRegistry.ts`, `glyphPrefs.ts` |
| Render theme data (legacy reference) | `data/render-themes/default.studio.json` |
| Canvas + pan/zoom | `app/src/lib/components/studio/InfiniteCanvas.svelte` |
| Rink sheet SVG | `app/src/lib/components/studio/RinkSheet.svelte` |
| Program overlay | `app/src/lib/components/studio/ProgramMap.svelte` (evolves from `RinkView`) |
| Floating pane shell | `app/src/lib/components/studio/FloatingPane.svelte` |
| Multi-track timeline | `app/src/lib/components/studio/TrackTimeline.svelte` |
| Layout persistence | `app/src/lib/studio/layout.ts` |

---

## 6. Open design questions

- **Pairs / dance:** second skater glyph offset (v0.3 partnering) — deferred; typology reserves paired marker variant.
- **Rinkside mode:** still a separate minimal projection; not floating panes.
- **Collect real coach PDFs** for program-map glyph refinement (`EXPORT_PROJECTIONS.md`).

### Canvas placement + path drawing (next UX pass)

**Element placement with modular building.** The Design tab constructs ISU codes from parts (SkateCalc lineage) — it does not yet place geometry on the rink. Proposed two-phase flow:

1. **Build** — coach assembles code + GOE in the Design tab (no canvas commitment).
2. **Place** — coach clicks the rink (or timeline) to drop a *pending* element; code from the builder fills the marker. Roster chips remain a fast path for known repertoire.

Steps and StSq add a third dimension (path extent, not just a point). Defer step *construction* UI; v1 places a step marker at sequence entry and draws the blade path separately.

**Edge / path drawing.** Bézier segments anchored to element exit positions (schema v0.4 `paths[]`). Proposed interaction:

- **Snap:** path endpoints magnet to element anchor points (exit edge / landing position) within a tolerance in rink meters.
- **Curve:** click-drag control handles between anchors; default tangent follows entry edge direction from `skaterState` when present.
- **Draw mode** toggles canvas to path-first; toggle lives in the **Design** pane toolbar (and rink context menu). Timeline transport stays playback-only.

Not implementing placement or draw UX this session — builder + athlete profile tabs ship first.

---

## 7. Design pane — tabs, builder rules, metadata

The **Design** floating pane has three tabs. Current scaffold in `app/` is a first pass; the rules below supersede the SkateCalc-heavy prototype where noted.

### 7.1 Tab map

| Tab | Scope | Schema home |
|-----|--------|-------------|
| **Athlete** | Identity, discipline, consent, profile load/import, known repertoire (roster chips) | `athlete.schema.v0.3.json` — `athleteId`, `label`, `discipline`, `roster`, `provenance` |
| **Design** | Modular construction of jumps, spins, **and steps** (not preset plop) | Built code → `event.element.code`; step detail → `kind=step` events + `entry`/`exit` `skaterState` |
| **PCS** | Segment PCS baseline for optimizer / risk budget | `athlete.pcsBaseline` — factor + three components as plain numbers |

### 7.2 Design tab — jumps (revised)

SkateCalc lineage, but **stripped to what coaches actually need when authoring**:

| Control | Rule |
|---------|------|
| **Rotations** | Single numeric field **before** type, range **0–4** (not a button row). |
| **Type** | Axel / Toe / Salchow / Loop / Flip / Lutz / Euler — segmented or compact picker. |
| **Info** | **Only `+` for combinations** in v1. Drop `<`, `<<`, `e`, `+REP`, `x`, `*` from the builder — those are **protocol outcomes**, edited on the selected element in Protocol (maps to `element.callSigns[]`), not choreographic intent. |
| **GOE** | **Not in the Design tab.** GOE is a scoring assumption (`athlete.roster[].expectedGOE` or protocol row); showing a −5…+5 scale here is SkateCalc chrome we don't need. |

**Combo flow:** toggle `+` → second rotations + type block appears (same rules).

### 7.3 Design tab — spins (revised)

Spins need **maximal grain** — coaches think in fly-in, position family, change of foot, level features, not a flat five-letter code.

| Dimension | Examples | Code effect |
|-----------|----------|-------------|
| Position family | USp, LSp, CSp, SSp, CoSp | Core type |
| Level | 0, B, 1–4 | Trailing digit / B |
| Fly-in | F | Prefix `F` (e.g. FSSp4) |
| Change of foot | C | Prefix `C` on combo spins (e.g. CCoSp4) |
| Reduced / invalid | V, `*` | Suffix (protocol; may stay Protocol-only like jump call signs) |

**Open:** enumerate ISU spin feature tokens coaches want at authoring time (sit-forward, difficult variation, etc.) — likely a second row of toggles that compile into code + optional `event.label` for nuance the code doesn't carry.

### 7.4 Design tab — steps (**not yet built**)

Individual steps and step sequences are a **separate builder mode** (third segment beside Jumps / Spins). Progress tracker lists these as discrete units:

| Unit | Builder need | Schema |
|------|--------------|--------|
| Single turn / step | Turn family (Br, Ro, Ch, Tw, …), edge, rotation sense | `kind=step` or transition with `entry`/`exit` |
| Choreo step | Named choreo token | `kind=choreo` |
| Step sequence shell | StSq / ChSq level + container | `element.code` + path extent on canvas |
| Step inside sequence | Ordered substeps, level features | Decomposition TBD; ISU panel abbreviations as data |

Steps are **harder than jumps** for canvas placement (extent, not a point) — builder can ship before place-on-rink UX.

### 7.5 Contextual intelligence (roster-aware UI)

The Athlete tab roster is not decoration — it **gates** the Design tab:

- Parse enabled roster codes → known `(rotations, type)` pairs for jumps and spin families/levels.
- **Grey out** type and rotation choices the athlete has **not** landed yet (disabled or absent from roster).
- Unknown combo parts: grey second jump in a `+` combo if that tail isn't in roster.
- Coach can still force an entry (grey = "not in repertoire", not forbidden) — developing skaters add elements mid-season.

Implementation reads `athleteProfile.roster` + `enabled` flags; no separate "known elements" list.

### 7.6 PCS tab (revised)

**Plain numeric fields only** — factor, composition, presentation, skating skills. **No sliders** (SkateCalc mimicry, wastes pane height). Sliders implied precision we don't have at `assumption` confidence tier.

Optional: show segment factor as read-only from ruleset when wired; coach overrides only the three components.

### 7.7 Notes and metadata — where rich data lives

We already have structured homes; avoid a generic "notes blob" when a typed field exists.

| What coaches capture | Schema field | Studio surface (current / planned) |
|---------------------|--------------|-----------------------------------|
| Program-level context | `meta.notes`, `meta.title`, `meta.skater`, `meta.choreographer` | Athlete tab or compact program header ( **`meta.notes` not wired yet** ) |
| Per-event coach label | `event.label` | Protocol → selected element detail (wired) |
| Scoring call signs | `element.callSigns[]` (`<`, `<<`, `q`, `e`, …) | Protocol inspector — **not** Design builder |
| Planned GOE / BV | `element.plannedGOE`, `element.plannedBaseValue` | Protocol table + detail |
| Blade continuity | `event.entry`, `event.exit` (`skaterState`) | Inspector / future step builder |
| Choreography path | `event.pathCurve` | Canvas draw mode |
| **Coach-to-coach nuance** | `annotations[]` — `role`, `anchor` (event / time / pos / phrase), `body`, `mediaRef` | Expression timeline track + rink pins (read); **authoring UI open** |
| Body / carriage | `body.channels[]` keyframes | Expression track (read); authoring open |
| Athlete capability | `athlete.roster[]` + `outcomeDistribution` / `expectedGOE` | Athlete tab |
| Consent / import source | `athlete.provenance` | Athlete tab (wired) |

**Principle:** Design tab builds **what** (ISU code + structure). Protocol tab holds **scoring plan**. Annotations hold **why / how it should feel** — the coach-to-coach layer (`DESIGN.md`). A single free-text area is insufficient for nuance; use `annotations[]` with roles.

**Gap to close:** program `meta.notes` + annotation authoring pane (or Protocol sub-panel) so coaches aren't forced into unstructured fields.

---

## Status

- **Direction: LOCKED.**
- **Scaffold: in progress** in `app/` (this session).
