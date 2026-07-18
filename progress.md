# EDGES — Project Status Tracker

*Last updated: 2026-07-17 — Day-one Studio session: roster, paths, polish.*

## Current Goal
**Highest-leverage Studio sequence (user-locked):**
1. **Finish Bézier primitive** — `pathCurve` authoring + snap (hardens the canvas; O2)
2. **Physics metadata → placement hints** — wire `metadata.physics.tier1.json` into real-time manual planning (cheapest “intelligent” UX; benefits non-LLM cases)
3. **Governance gate before any import** — consent-scope enforced in code (`GOVERNANCE.md`) before deu-s / scoresheet import
4. **Optimizer-in-UI**, then **Rinkside**

## North Star
- Declarative program document is the standard; coach-to-coach = `.edges` opened in EDGES. TypeScript runtime in browser; Python reference + CI parity only.

## Ideas / Backlog
- Docked pane defaults (incremental on floating panes — no grid rewrite)
- PWA service worker (offline rinkside)
- Real music in reference fixture
- Body-channel timeline lane
- Profile `extends` inheritance
- Hosting / Netlify (deferred)
- Program `meta.notes` field in Athlete or header UI
- Annotation authoring (roles + anchor + body + mediaRef)

### Design tab — steps builder (individual units)
- [x] **Step builder scaffold** — Seq (StSq/ChSq/Cho + level) and Turn (Br/Ro/Ch/…) inline in design bar
- [ ] **Choreo step tokens** — named expressive steps (`kind=choreo`)
- [ ] **Step sequence shell** — StSq / ChSq level + container code
- [ ] **Substep ordering** inside a sequence (ordered list → path extent on canvas)
- [ ] **Roster-aware gating** for steps (same grey-out rules as jumps)

### Design tab — builder refinements (from review)
- [x] Rotations as numeric field 0–4, placed before type
- [x] Jumps: info strip down to `+` only; remove GOE scale from Design tab
- [x] Spins: maximal grain (fly-in, change foot, position features, …)
- [x] Contextual intelligence: grey type/rotation when not in athlete roster
- [x] PCS tab: text fields only, no sliders
- [x] Theatrical tab inline (label · duration · clear · stage); design rows wrap when pane is narrow

---

## 2026-07-17 — Day-one Studio session wrap (roster + paths + polish)
- **Why:** Close a dense first Studio day with coach-usable repertoire editing, path authoring that survives element moves, and export/toolbar polish.
- **What shipped:**
  - **Athlete roster** — DEU-S accordion grids (jumps/spins/steps); `successRate` on singles; harder jump ⇒ easier implied; no combo storage; click = known/not known; right-click success-rate menu (app-root, not clipped)
  - **Palette** — forest `#01403A` + teal `#04BFAD` for known/repertoire greens
  - **Paths** — `resyncPathEndpointSnaps` on element drag; endpoint + handle editing in draw session; rink context menu finds path owner for Edit points
  - **Export toolbar** — Share `.edges` aligned with Versions / Open / Play / Draw path buttons
- **Guarantee / result:** `npm run check` + `ci_gate.py` pass (scratch export round-trip included).
- **Next (tomorrow):** Bézier primitive hardening; physics placement hints; spin/step roster inference; inline success-rate editor (replace prompt menu at scale).

## 2026-07-17 — Jump roster: land rates, inference, no combos
- **Why:** Land rates should live on singles only; harder jump implies easier same-type; combinations have too many variables to maintain per-athlete.
- **What shipped:**
  - **`landRate`** on `RosterEntry` in athlete profile JSON (`roster.jumps[]`) — persisted via `localStorage` + import/export
  - **Customize in UI:** click cell to add; double-click (no element selected) prompts %; dashed cells = implied not stored
  - **`jumpRoster.ts`** — `resolveJumpCell`, `expandedJumpKeys`; 3Lz ⇒ 1Lz/2Lz known for gating
  - **Normalize** strips combo codes from `roster.jumps` on import; demo fixture updated
- **Guarantee / result:** Design grey-out uses expanded keys; combos built in Design from known singles.
- **Next:** Spin level inference (higher level ⇒ lower)?

## 2026-07-17 — Athlete roster: DEU-S accordion grids
- **Why:** Flat chip list couldn't express full jump/spin/step repertoire; choreographers expect DEU-S-style matrix editing.
- **What shipped:**
  - **`RosterEditor`** — collapsible Jumps | Spins | Steps sections with active/total badges
  - **Jump grid** — rotations 1–4 × T/S/Lo/F/Lz/A; combinations shown as chips below matrix
  - **Spin grid** — type × level (0–4); F/C variants (e.g. FSSp4, CCoSp4) as chips under “Variants”
  - **Step grid** — StSq/ChSq/Cho × levels 1–4
  - **Store** — `cycleRosterEntry` (absent → active → disabled → absent), `setRosterLandRate`; double-click active jump prompts land rate
- **Guarantee / result:** `npm run check` + `ci_gate.py` pass; roster schema unchanged; Design tab grey-out still driven by enabled roster.
- **Next:** Combo authoring in matrix; F/C toggles on spin cells.

## 2026-07-17 — Share export UX (two-step) + design pane layout
- **Why:** Share `.edges` silently failed (browser blocks post-`await` downloads; save-dialog-before-pack wrote 0-byte files); theatrical tab layout didn't match other builder tabs.
- **What shipped:**
  - **`ExportControls.svelte`** — Share packs in memory, **Download** link saves file (browser-safe two-step)
  - **`prepareProgramExport`** — fast export with short silent audio placeholder; program timing unchanged
  - Status line feedback in top bar (preparing / ready / error)
  - **Theatrical** tab — single inline row: Label · Duration · Clear · Stage (wraps when narrow)
  - **Jumps / Spins / Steps** — `flex-wrap` instead of horizontal scroll when pane is compressed
- **Guarantee / result:** `npm run check` pass; manual Share → Download → Open verified.
- **Next:** Build-from-scratch end-to-end stress test.

## 2026-07-17 — Scratch export round-trip
- **Why:** Validate the coach build-from-scratch → Share `.edges` path before relying on it in the wild.
- **What shipped:**
  - **`scratch.coach-built.json`** fixture — jump + path curve + theatrical + chapter
  - **`scratch_export_test.py`** + **`app/scripts/scratch-export.ts`** — Python + TS pack/unpack; checks geometry, paths, chapters survive
  - Wired into **`ci_gate.py`**
  - **`app/public/demo/scratch.coach-built.edges`** — sample package for Open test
  - **Clear program** — resets title to “Untitled program” and wipes chapters
- **Guarantee / result:** `scratch_export_test.py` + full `ci_gate.py` pass.
- **Manual:** Studio at http://localhost:5173 → Clear program → Design bar → place → Share `.edges` → Open file to verify.

## 2026-07-17 — Studio bug pass (pre-commit)
- **Why:** Tonight's feature batch needed a hardening pass before shipping — autosave/versioning and path-draw edge cases.
- **What fixed:**
  - **Version prune** — was deleting newest snapshots; now drops oldest
  - **Version dedupe** — full-document hash so path/ice edits create restore points
  - **Autosave audio race** — generation token + await audio before workspace flush
  - **Version restore** — clears path-draw/placement UI; resets undo stack to one “before restore” step; awaits checkpoint
  - **Path draw owner switch** — cancel/save target `startEventId`; stale path cleared on save when ownership moves
  - **Placement after clear ice** — earliest unplaced row by timeline order; theatrical intent match
  - **Timeline clamp** — clips cannot extend past music end
  - **Snap preview** — path draw hover uses full program anchors (not chapter-filtered subset)
  - **Versions panel** — subscription cleanup, stale-fetch guard, error on failed restore, live refresh
  - **Startup** — no duplicate “Restored session” version on every refresh
- **Guarantee / result:** `npm run check` + `ci_gate.py` pass.

## 2026-07-17 — Live autosave + version history (Pages/Sheets model)
- **Why:** Choreographers shouldn't think about Save; every edit should persist locally and earlier states should be restorable without fixed savepoints.
- **What shipped:**
  - **IndexedDB autosave** (`documentAutosave.ts`) — working copy debounced ~400ms; version snapshots after ~2s idle (deduped); survives refresh/crash
  - **Startup restore** — last workspace loads before demo; silent audio regenerated if blob missing
  - **Versions panel** — top bar **Versions** lists timeline entries with **Restore**; checkpoints on open file / restore
  - **Status line** — title bar shows “Saved · N min ago” (no Save button)
  - **Share .edges** unchanged — explicit export when sending a copy
- **Guarantee / result:** `npm run check` + `ci_gate.py` pass; undo (⌘Z) still works for recent steps; version history keeps up to 80 snapshots on device.
- **Next:** Build-from-scratch export test; optional cloud sync later (out of scope for v1).

## 2026-07-17 — Glide speed presets + theatrical builder
- **Why:** Path glide-time used a fixed senior speed; coaches need age-appropriate estimates and a way to plan non-scored expressive beats.
- **What shipped:**
  - **`planning.glideSpeedPreset`** on athlete profile — Auto (from age group), per-tier presets (juvenile 3.5 → senior 5.5 m/s), or custom m/s; **Athlete → Config**
  - Path metrics (draw HUD, element menu) read resolved speed from profile
  - **Theatrical** builder tab — label, intent, focus, duration; Stage → place on rink (ring marker)
  - Timeline **Theatrical** lane — draggable clips above Expression; annotations stay on Expression lane
- **Guarantee / result:** `npm run check` + `ci_gate.py` pass.
- **Next:** Build-from-scratch export test; physics placement hints.

## 2026-07-17 — Timeline chapters (segment filter)
- **Why:** Coaches work in sections (opening, jump pass, step sequence) and need the rink/timeline narrowed to that slice.
- **What shipped:**
  - **`chapters[]` on program doc** — `{ id, label, startSec, endSec }`; persisted in `.edges`
  - **Chapters lane** on timeline — `+` adds at playhead (~40s span); click to focus; **All** clears filter; drag edges to resize
  - **Chapter context menu** — name + start/end (seconds), playhead shortcuts, focus, delete
  - **Filtered views:** rink, timeline, protocol — in-chapter events only; compliance still whole-program
  - **Clear ice** — renamed from “Clear canvas”; tooltip states protocol/timeline elements are unchanged
- **Guarantee / result:** `npm run check` + `ci_gate.py` pass.
- **Next:** Physics placement hints.

## 2026-07-17 — Crisp vector zoom + path distance / glide time
- **Why:** CSS `scale()` upscaled the rink bitmap-style at high zoom; coaches need fine placement and path length awareness.
- **What shipped:**
  - **Intrinsic zoom:** `canvasView.ts` — zoom multiplies SVG px/m (`canvasRinkScale`); pan-only CSS transform; max zoom **8×** (was ~4× via CSS scale)
  - **`RinkStage.svelte`** — rink sheet/grid/map resize with zoom; `shape-rendering: geometricPrecision`
  - **Path metrics:** `pathMetrics.ts` — cubic Bézier arc length + glide estimate at 5.5 m/s; shown in **PathDrawHud** (draft) and **element menu** (saved path)
- **Guarantee / result:** `npm run check` + `ci_gate.py` pass.
- **Next:** Physics placement hints.

## 2026-07-17 — Protocol data honesty + Bézier draw primitive
- **Why:** Compliance UI must not lie (row numbers, GOE precision, age 0); roadmap item #1 is Bézier authoring.
- **What shipped:**
  - **Protocol table:** `#` = element order only; new **Pass** column (`P1`/`P2`/`P3`); jump rows labeled `Jump · pass N`; GOE shows `—` when unset (not `+0.00`)
  - **Athlete:** age `0` normalized away; empty input shows blank/`—`
  - **Bézier:** `pathDraw.ts` — cubic segments + 1.4m anchor snap; draw mode writes `pathCurve` (clears legacy polyline); `pathToSvgD` renders curves
- **Guarantee / result:** `npm run check` + `ci_gate.py` pass; demo JL SP = 7 elements / 3 jump passes (compliance unchanged).
- **Next:** Handle editing / snap feedback on rink; physics placement hints.

## 2026-07-17 — Path draw session + succession warnings
- **Why:** Draw mode committed every click with no abort; coaches could snap paths to non-adjacent elements (e.g. 3Lo → CCoSp4 skipping StSq).
- **What shipped:**
  - **Draft session:** points accumulate until Save; Cancel restores prior path; Undo removes last point; Esc aborts
  - **PathDrawHud** floating panel (Save / Undo / Cancel) + top-bar hint
  - **Succession check:** snap to anchor warns if target is not the next event in program order
  - **Snap preview:** ring on hover when magnet active; draft path dashed until saved
- **Guarantee / result:** `npm run check` passes.

## 2026-07-17 — Bézier tangents + draggable handles
- **Why:** Click-only chord handles produced straight polylines; spec calls for edge-aware curves + handle editing.
- **What shipped:**
  - **Exit/entry tangents** from `skaterState.facing` (0° = +x long axis); segment continuity from previous outbound tangent
  - **Draggable p1/p2 handles** on draft path (square grips + tangent arms) while draw session open
- **Guarantee / result:** `npm run check` passes.
- **Next:** Physics placement hints.

## 2026-07-17 — Rink spatial editing (drag markers)
- **Why:** Timeline edits time; coaches also need to reposition elements on the ice.
- **What shipped:** drag any event marker on the rink; `translateEventGeometry` moves entry, exit, and path/pathCurve together (preserves entry↔exit offset).
- **Guarantee / result:** `npm run check` passes.

## 2026-07-17 — Element editor (rink context menu)
- **Why:** Coaches need edit/delete/copy on the canvas, not only timeline + protocol inspector.
- **What shipped:** right-click element → compact editor (code, label, start); draw/clear path; move to playhead; copy/paste/duplicate/delete; keyboard ⌘C/⌘V/⌘D/Delete.
- **Guarantee / result:** `npm run check` passes.

## 2026-07-17 — Undo/redo, clear canvas, timeline element menu
- **Why:** Coaches need reversible edits, canvas reset, and element editor from timeline not only rink right-click.
- **What shipped:**
  - **Undo / Redo** top-bar buttons + ⌘Z / ⌘⇧Z (50-step program history); drag gestures snapshot once
  - **Clear canvas** — strips entry/exit/paths; elements + timeline times remain (undoable)
  - **Deselect** button + Esc
  - **Timeline:** left-click clip opens same element editor menu; drag still moves in time (5px threshold)
- **Guarantee / result:** `npm run check` passes.

## 2026-07-17 — Roadmap locked (post–real-app)
- **Why:** With a working Studio shell, sequence matters more than feature sprawl.
- **Locked order:**
  1. **Bézier `pathCurve`** — draw mode writes cubic segments + anchor snap (`pathDraw.ts`); handle editing + visual snap feedback still open
  2. **Physics → placement hints** — `data/catalogues/metadata.physics.tier1.json` + directional constraint model → hint panel / ghost placement (“prior exit RBO → Lutz needs LBO setup room”); see `PHYSICS_METADATA.md`, `LLM_ENTRYPOINT.md` Tier 1
  3. **Governance gate** — `provenance.consentScope` required + module checks **before** any athlete import (`GOVERNANCE.md`, `OPTIMIZER_INPUTS.md`)
  4. **Optimizer-in-UI** — roster + EV panel over existing TS engine
  5. **Rinkside** — glanceable phone projection (`DESIGN_HANDOVER.md`)
- **Explicitly deferred:** LLM entrypoint (O19), grid dock layout, annotation UI until types aligned (`STUDIO_SCHEMA_AUDIT.md`)
- **Next:** Bézier primitive (schema v0.4 authoring path)

## 2026-07-17 — Placement UX, timeline drag, builder fixes (grid dock reverted)
- **Why:** Coaches need space/time authoring on rink + timeline; jump types must stay selectable; layout experiments must not break the shell.
- **What shipped:**
  - **Rink placement:** `placement.ts`, drag ghost on rink (Place on ice → drag → release), bar drag-drop, right-click menu (`RinkContextMenu.svelte`)
  - **Timeline:** clip drag on Elements + Steps tracks; compact labels (72px); duplicate header removed
  - **Builder:** Clear / Place on ice inline with controls; roster grey-out only (no `disabled` on jump types)
  - **Canvas:** zoom anchors to cursor (`InfiniteCanvas`)
  - **Layout:** v5 floating panes restored; negative width/height anchor fix in `layout.ts`; CSS grid dock **reverted**
  - **Docs:** `docs/STUDIO_SCHEMA_AUDIT.md` — coach-facing field map before annotation UI
- **Guarantee / result:** `npm run check` passes.
- **Next:** Incremental docked defaults on floating panes (no grid rewrite); Bézier `pathCurve` + snap; `types.ts` Annotation alignment.

## 2026-07-17 — Element placement + schema audit (superseded detail)
- Initial placement arm-and-click flow; superseded by drag-ghost UX above.

## 2026-07-17 — Steps tab + athlete fields + builder width
- **Why:** Design bar needed Steps + visible PCS; athlete identity fields belong on profile; builder shouldn't span full window.
- **What shipped:** Builder tabs Jumps|Spins|Steps|PCS; steps seq/turn inline; layout v5 (640px builder); Athlete pane tabs Athlete|Config with age/group/club/federation/ruleset.
- **Guarantee / result:** `npm run build` passes.

## 2026-07-17 — Pane split + horizontal builder + glass tune
- **Why:** Athlete profile is vertical context; element construction is a horizontal toolbar; panes should read whiter/more airy.
- **What shipped:** `AthletePane` + `BuilderPane` (layout v4); inline jump chain `[rot][type▼][+]…`; PCS 4-column grid; glass `rgba(255,255,255,0.12)`; `ui-select` Nunito styling.
- **Guarantee / result:** `npm run build` passes; default builder bar sits above timeline full-width.

## 2026-07-17 — Builder UI refinements shipped
- **Why:** Strip SkateCalc chrome; roster-aware authoring per `DESIGN_STUDIO.md` §7.
- **What shipped:** `ElementBuilder` — rot field before type, `+` only, no GOE; spin fly-in/change-foot/position/level; `rosterIntel.ts` grey-out; `PcsTab` fields-only.
- **Guarantee / result:** `npm run build` passes; demo roster greys e.g. 3F when not in repertoire.
- **Next:** Steps builder mode; `meta.notes` + annotation authoring.

## 2026-07-17 — Design pane spec documented (builder rules + metadata map)
- **Why:** First scaffold borrowed too much SkateCalc chrome; need written rules before next UI pass and steps workstream.
- **What shipped:** `DESIGN_STUDIO.md` §7 — revised jump/spin/PCS rules, roster-aware gating, steps backlog units, schema→UI map for notes/metadata (`meta.notes`, `annotations[]`, `event.label`, `callSigns` vs builder).
- **Guarantee / result:** Open questions captured with schema pointers; steps listed as individual progress units.
- **Next:** Implement builder refinements + start step-turn picker; wire `meta.notes`; annotation authoring surface.

## 2026-07-17 — Design pane: Athlete + modular builder + PCS
- **Why:** Coaches need profile/roster capture separate from element construction; SkateCalc-style modular codes fit the ISU model better than plopping preset chips.
- **What shipped:** `DesignPane` (tabs: Athlete, Design, PCS), `ElementBuilder` (jump/spin segments + GOE), `PcsTab`, `elementCode.ts`, profile import + consent scope; pane renamed from Athlete → Design; mockup updated.
- **Guarantee / result:** Build `3Lz+3T` from parts; apply to selected protocol row; PCS sliders persist on athlete profile; `npm run build` passes.
- **Next / Open Q:** Two-phase place-on-canvas flow; Bézier snap to element anchors (see `DESIGN_STUDIO.md` §6).

## 2026-07-17 — Studio shell wired (infinite canvas + panes + tracks)
- **Why:** Lock desk UX direction before planner features (#4): rink as world anchor, tools as floating panes, DAW-style timeline.
- **What shipped:** `InfiniteCanvas`, `RinkSheet` (`+` grid), `ProgramMap` (ISU glyphs), `TrackTimeline` (6 tracks), `FloatingPane` + `layout.ts` persistence; `App.svelte` refactored; `docs/DESIGN_STUDIO.md`, `data/render-themes/default.studio.json`.
- **Guarantee / result:** `npm run dev` loads demo `.edges` on infinite canvas; panes drag/resize; CI gate passes.
- **Next / Open Q:** Bézier path drawing UX; beat map lane; load render theme from JSON.

## 2026-07-17 — Runtime docs + TS parity + deploy config
- **Why:** Clarify hosting for non-engineers; lock TS as product runtime with enforced Python parity.
- **What shipped:** `docs/HOSTING.md`, `docs/RUNTIME.md`, `scripts/parity_check.py`, orphan-profile manifest check, `netlify.toml`, CI production build step.
- **Guarantee / result:** `uv run python scripts/ci_gate.py` includes Python↔TS parity (TES 30.80, compliance) and `npm run build`.
- **Next / Open Q:** Connect Netlify to repo; PWA.

## 2026-07-17 — Data-driven compliance + CI modularity gate
- **Why:** Compliance checker hardcoded Junior Ladies profile; need code/data separation enforced.
- **What shipped:** `data/manifest.json`, `data_loader.py`, `compliance.py` + `scoring.py`, `ci_gate.py` + GitHub Actions.
- **Guarantee / result:** Adding a profile = manifest entry + JSON file, no engine edit.

## Layout

```
data/manifest.json    ruleset.id → profile/catalogue files (registry)
data/                 catalogues, profiles, fixtures, schemas
app/                  EDGES Studio (Svelte + TS runtime engine)
scripts/              Python reference engine + CI
docs/HOSTING.md       delivery ladder (local → static → PWA → native shell)
docs/RUNTIME.md       engine split, compliance resolution, CI gate
```

**Verify:**
```bash
uv run python scripts/ci_gate.py
cd app && npm run dev
```

**Deploy:** connect repo to Netlify (`netlify.toml`); publish `app/dist`. Programs stay on coaches' devices (`.edges`).
