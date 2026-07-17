# EDGES — Project Status Tracker

*Last updated: 2026-07-17 — Roadmap locked: Bézier → physics hints → governance → optimizer/Rinkside.*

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

---

## 2026-07-17 — Roadmap locked (post–real-app)
- **Why:** With a working Studio shell, sequence matters more than feature sprawl.
- **Locked order:**
  1. **Bézier `pathCurve`** — authoring UI + element-anchor snap; render path exists (`coords.ts`), draw mode still polyline-only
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
