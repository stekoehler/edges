# ChoreoCode — Master Plan & Handoff

*Choreography as code: a declarative program document (like SVG) is the authoritative artifact;
every tool is a transform over it. Standard-setter ambition, built core-first.*

*Working name: **EDGES** (supersedes placeholder "ChoreoCode" in older sections).*

Last updated: 2026-08-04 (reconciled against actual shipped state — see note below). Read
`progress.md` first for current status; this file holds thesis + backlog encyclopedia.

**2026-08-04 reconciliation note:** this file had drifted ~10 days stale (last touched
2026-07-25) while `progress.md` moved fast underneath it. Every item in §4/§5/§9 below was
re-checked against the actual codebase and `progress.md`'s shipped history, not assumed. Biggest
correction: **O10 was wrong** — PCS is fully built and live (`pcsDefaults.ts`,
`programScore.ts`), not "TES only." Rinkside was also stale ("Not started" → RS-0 through RS-5
shipped, RS-6 is the one gap). See status tags (✅ shipped / 🔶 partial / ⬜ open) inline below.

---

## 1. The thesis (don't relitigate without cause)

A figure skating program is a **declarative document with a schema**, not a script. The file is
the standard; planner, exporter, scorer, checker, optimizer are interchangeable transforms over it.
Get the document right → every module is downstream. This is the load-bearing bet and it has held
through every hard case so far.

Corollary principles, all validated in build:
- **Rules are data, not code.** SOV tables, level rules, compliance profiles, vocabularies are all
  loaded content, versioned by edition. This is the only way to survive the ISU yearly treadmill
  and the only way a federation could adopt it as a standard.
- **One atomic unit: the timed spatial event.** Elements, transitions, steps, choreo, theatrical
  beats are the same shape; they differ in which fields are rich and which rules fire.
- **Body is a parallel layer, not event fields.** Independent keyframed channels on the shared timeline.
- **Nuance is first-class anchored data**, not a notes field — the coach-to-coach gap, addressed structurally.

---

## 2. What is BUILT and PROVEN (this session)

All files in `/mnt/user-data/outputs`. Every claim below was validated by running code, not asserted.

### Core notation model  (`choreo.schema.json` v0.2, `DESIGN.md`)
- JSON Schema. Rink frame: 60×30m, origin center, right-handed, meters. Time: dual-layer
  (seconds + beats) with a swappable beat-map. Events carry entry/exit `skaterState` for
  continuity ("does it compile?").
- **Body layer**: head/torso/arms/free-leg channels of coarse keyframed poses. Proven on the hard
  case — one quiet held edge carrying 7 independent body keyframes across 4 zones, head and arms
  on different timelines. A single-position model could not express this; this does.
- **Theatrical events**: first-class beats with intent, no edge, no score. Proven with an opening
  suspension carrying no skating element.
- Backward compatible: every v0.1 doc valid in v0.2; scoring unchanged (30.80).

### Reference program  (`example.junior-ladies-sp.json`)
- A full hand-authored Junior Ladies SP in the format, including the body layer, a theatrical beat,
  and 7 anchored coach annotations (one pinned to the arms channel, one with a video ref + rink
  coordinate + musical moment). This is the fixture every module is tested against.

### Element catalogue (scored vocabulary)  (`catalogue.elements.2025-26.json`, `CATALOGUE.md`)
- Built from **ISU Communication 2707** (2025-26 SOV), fetched & verified: 30 jumps, 20 spin types
  ×5 levels, step + choreo sequences, exact base values.
- **Finite catalogue, derived variants**: error signs (`<`≈80%, `<<`, `q`, `e`, `!`) and combos are
  computed by the engine from rules, not stored. Proven: engine recomputed the program to 30.80
  exactly and derives `3Lz<`=4.72 matching the ISU table.
- Versioned by SOV edition (filename + `source.sovEdition`).

### Turns & steps catalogue  (`catalogue.turns-steps.2025-26.json`, `TURNS.md`)
- From ISU Technical Panel Handbook 2025-26. Turns (three-turn, bracket, rocker, counter, loop,
  twizzle) and steps (choctaw, mohawk, chasse, toe step, change of edge, cross roll), each with
  `difficult` flag + mechanics (changesFoot/Direction/Edge).
- StSq level rules embedded as data. Proven: decomposed the opaque `StSq3` into 12 notated turns,
  engine **derived StSq4** (5 difficult types both directions, ≥11 difficult), pulled base value 3.90.

### Compliance checker  (`profile.junior-ladies-sp.json`, `compliance_checker.py`, `CHECKER.md`)
- Reads a **requirements profile** (data) and judges a program. Zero rules baked in.
- Junior Ladies SP profile verified from 2025-26 handbook (3 passes / exactly 2A / solo non-axel /
  1 combo / 3 distinct spins inc. flying + change-foot combo / 1 step seq / no choreo seq).
- **Catches faults, precisely.** Proven against 3 adversarial programs: single-axel, illegal choreo
  seq + missing spin, duplicate spin + overlong — each pinpointed, clean requirements still passing.

**System spine now composes:** catalogue (what elements are) → scorer (what they're worth) →
checker (whether it's legal). All over the one document.

---

## 3. DECISIONS LOCKED (change only with a reason)

| # | Decision | Rationale |
|---|----------|-----------|
| D1 | Declarative document is authoritative; tools are transforms | The whole standard-setter bet |
| D2 | Rink: 60×30m, center origin, right-handed, meters | Frame fixed once; data portability |
| D3 | Time: seconds + beats, swappable beat-map | Re-cut music without re-choreographing |
| D4 | Atomic unit = timed spatial event | One engine serves all modules |
| D5 | Body = parallel coarse keyframed channels | Expandable coarse→structured→mocap w/o reshape |
| D6 | Theatrical beats first-class | Non-skated moments have a real home |
| D7 | Rules/SOV/profiles/vocab = versioned data | Survive yearly treadmill; enable adoption |
| D8 | Finite catalogue + derived variants | Correctness, no transcription minefield |
| D9 | Reuse ISU notation (codes, signs, turn names) | Standards extend standards |
| D10 | Singles-first wedge; pairs via additive `partnering` layer (v0.3) | Wedge was right; pairs tested — needs ONE optional layer, not a rewrite. Singles docs unchanged. |
| D13 | Custom rulesets via data + profile `extends` inheritance | Federation (DEU) deviations/older-policy = data files; part of portability goal |
| D14 | Governance ENFORCED by data model, not documented | Minor-athlete data throughout; required consent scope, code-default own-athlete, projection gated (`GOVERNANCE.md`) |
| D11 | Body detail = coarse named tokens (your call) | Intent travels; execution-specifics don't |
| D12 | Theatrical priority = non-skated beats over props (your call) | Beat is load-bearing; prop is an attachment |

---

## 4. OPEN ITEMS

*Status tags added 2026-08-04: ✅ shipped since this list was written · 🔶 partially shipped ·
⬜ still open, unchanged.*

### Structural / must-resolve-before-they-harden
- **O1 — RESOLVED.** Pairs stress-tested (`pairs_test.json`, `PAIRS_AND_RULESETS.md`). Singles-only
  leaked in 5 places, all one root cause (no skater identity). Fix is ONE optional additive
  `partnering` layer (v0.3): singles docs unchanged, singles scorer still 30.80. The "one document"
  bet holds. Remaining pairs work is content (pair element catalogue from Comm 2707) + a v0.3 schema
  bump, not structural. Ice dance now expected same-shape (downgraded from unknown risk to content).
- **O2 — Path representation. DECIDED: cubic Bézier segments** (schema v0.4, additive so placeholder
  polylines still read). Settled and unchanged — `pathCurve` cubic segments are the model everywhere
  in Studio today (path draw, edit sessions, export). No open question left here.
- ⬜ **O3 — Continuity strictness.** Is a broken entry/exit match a hard error or warning? The
  proposed resolution (warning in planner, hard error on "export final") is written down in
  `DESIGN.md` but a checked codebase search found no export-time hard-error gate enforcing it —
  still a documented intent, not a built one. Low priority unless a broken-continuity file has
  actually caused a real problem.
- **O4 — Multi-skater / synchro** if ever in scope: same question as O1 at larger N. Unchanged,
  not on any near-term roadmap.

### Content / treadmill (ongoing, ownable)
- ✅ **O5 — 2026-27 SOV rollover — SHIPPED.** `catalogue.elements.2026-27.json`,
  `catalogue.turns-steps.2026-27.json`, and `catalogue.pairs.2026-27.json` all exist and are
  registered in `data/manifest.json`. Old programs keep scoring under their pinned edition.
- 🔶 **O6 — More requirements profiles + inheritance — profiles done, inheritance still not
  built.** 24 bundled profiles now exist (up from just Junior Ladies SP) across singles, pairs,
  and multiple levels/seasons. But `extends` inheritance — a federation (DEU) profile inheriting
  ISU and overriding a few fields — was checked directly in `registry.ts` and `data_loader.py`:
  **not implemented anywhere.** This is the one real structural gap left in the federation/
  custom-ruleset story; the separate "custom compliance profile" rule-builder feature (WP-G,
  shipped) is a different, coach-authored path to a similar end, not this.
- **O13 — DONE (partial).** Unchanged — pair element catalogue + v0.3 partnering layer shipped;
  death-spiral/pair-spin values still representative pending re-verify (see O11).
- 🔶 **O14 — Pairs requirements profile — profiles now exist, engine/UI still don't consume
  them.** 7 pairs requirements profiles now exist for 2026-27 (SP/FS across novice/junior/senior
  tiers) — this specific gap ("no pairs compliance profile yet") is closed as data. But a
  codebase search for pair-spin/death-spiral feature handling in the scoring engine came back
  empty, and Pairs/ice-dance Studio enablement is still UI "coming soon" per `progress.md`. The
  profiles were generated by the content pipeline; nothing in Studio reads them yet.
- ✅ **O7 — Expressions catalogue (catalogue #3) — SHIPPED.** `catalogue.expressions.core.v1.json`
  built and wired end-to-end (`data/expressions.ts`, the Expression builder throughout Studio).
  No German translation layer yet, but the catalogue itself and its consumption are real and live.
- 🔶 **O15 — Export as projection system — the practical slice shipped, the full vision didn't.**
  The coach handoff PDF (`app/src/lib/export/`: `coachHandoffOverviewPdf.ts`, `coachHandoffPrint.ts`,
  `coachHandoffSheet.ts`, `handoffBrand.ts`, `handoffGlyphSvg.ts`, `handoffTheme.ts`, `pdfColor.ts`
  — 8 files) now ships a real rink-map + sequence-table + score-forecast handoff artifact,
  themed and print-tuned across several sessions. That's Recommended Sequence item #4, done. The
  bigger "n-dimensional, multiple synchronized projections" vision (body lanes, route-ribbon
  layout) from `EXPORT_PROJECTIONS.md` is still just filed — see the route-ribbon and
  scoring-status-strip backlog items in `progress.md`.
- 🔶 **O16 — Optimizer refinements + TIERED INPUTS — shipped, still has open extensions.**
  Per-slot value model, tiered `{value, source, confidence}` estimates, and `manualOverride` are
  all live and shipped (`engine/optimizerPropose.ts`, `evModel.ts`). One correctness fix landed
  2026-08-04 (combo EV modeled per-element, not whole-combo). Still open, unchanged: expected-GOE
  into EV, fatigue, combination coupling, global constrained search.
- 🔶 **O18 — Development trajectory factor — schema groundwork only.** `types-athlete.ts` does
  carry the `multi-sample-stale` confidence tier the plan called for, but a search found no
  `recencyWeighted` or `trajectory` fields, and no recency-weighted aggregation algorithm or
  trend-extrapolation UI. The confidence-tier semantics shift happened; the actual trajectory
  mechanism didn't. Consent gating for this (projecting a named child's future) is unaffected —
  still correctly gated by the governance layer, whenever this is built.
- ⬜ **O19 — LLM natural-language entrypoint** (stretch goal). Unchanged — no LLM integration
  code anywhere in the app. Still depends on O20.
- 🔶 **O20 — Choreographic metadata — Tier 1 built, Tiers 2-4 still not.** Unchanged from the
  original note: Tier 1 (definitional physics) is built and proven (`PHYSICS_METADATA.md`,
  `metadata.physics.tier1.json`). `PHYSICS_METADATA.md`'s own text still lists Tiers 2-4
  (statistical, coaches-as-sensor, video) as not yet encoded — confirmed still accurate.
- ⬜ **O8 — Jump-box mechanic full implementation.** Confirmed still open — `boxBlockingRule`
  exists only as a schema field on `RequirementsProfile` (`registry.ts`); no scorer/checker code
  anywhere actually enforces it.
- ⬜ **O9 — Spin level-feature derivation.** Confirmed still open — `spinFeatures.ts` exists but
  only detects binary feature presence (flying/change-foot/combo type) for a different compliance
  constraint (`spin.noFeatures`); it does not derive a level number from features. Spin level is
  still just parsed from the coach-entered code suffix (e.g. the "4" in `LSp4`), not computed.
- ✅ **O10 — GOE and PCS — SHIPPED, this item was stale and wrong.** This was the single biggest
  correction in this reconciliation pass. PCS is fully built and live: `studio/pcsDefaults.ts`
  resolves a per-category baseline, `engine/programScore.ts` computes
  `TSS = TES(BV+GOE) + PCS`, and the Score Forecast panel in Studio shows all of it (TES, PCS
  components — Skating Skills / Composition / Presentation — and TSS) in real time. Age-group PCS
  presets (`docs/AGE_GROUPS_AND_PCS.md`) also shipped per `progress.md`. GOE itself is applied at
  the element level (`plannedGOE` on events, feeding BV). Nothing further needed here structurally
  — future GOE-guideline refinement is a content/data-tuning task, not an open architecture item.
- ⬜ **O17 — Competition-data import (deu-s.de) → athlete-specific optimizer.** Confirmed still
  open — the only trace in the codebase is a decorative dropdown option
  (`{ id: 'deu-s.de', label: 'DEU-S registry' }` in `athleteProfileOptions.ts`), not an actual
  import/scraping feature. The plan's own "next step is inspection, not build" still holds. The
  prerequisite it named (governance consent-scope gate) is shipped, so this is genuinely
  unblocked whenever it's prioritized — just not started.

### Verification hygiene
- **O11 — Values verified against 2025-26 only.** Not independently re-checked this pass for the
  2026-27 rollover — worth a dedicated verification session before trusting 2026-27 pair
  death-spiral/pair-spin values in real use, same caveat as before, now on the newer catalogue too.
- **O12 — Jump `<<` downgrade approximation.** Unchanged — not independently re-verified this
  pass. Still an open confirm-every-edge-case item, not urgent (no bug reports against it).

---

## 5. MODULES — status (reconciled 2026-08-04)

Each is a transform over the document. **Shipped in Studio** unless marked deferred.

| Module | Status | Notes |
|--------|--------|-------|
| **Planner / Studio UI** | **Shipped** | Rink canvas, timeline, path draw, music, theme, compliance, optimizer (`app/`) |
| **Athlete profile** | **Shipped** | `athleteStore`, Settings, Context; per-`documentId` `athleteId` round-trip fixed 2026-08-03 (was a real data-safety bug — global profile slot leaking across programs) |
| **Music sync** | **Shipped** | M1–M4; M5 swap deferred (`docs/MUSIC_PLAN.md`) |
| **Optimizer** | **Shipped** | Protocol advisor panel + `engine/optimizerPropose.ts`; combo EV modeled per-element (fixed 2026-08-04) |
| **Compliance / custom profiles** | **Shipped (partial)** | WP-G G1–G7 + R0+R1; G4b gold fixtures + Program-tab pending-profile trust hint both still deferred (see §4 O6, and the product-decisions list in `progress.md`) |
| **PCS / scoring** | **Shipped** | Was miscategorized as absent in the 2026-07-25 version of this doc — `pcsDefaults.ts` + `programScore.ts` compute full TSS = TES + PCS live in the Score Forecast panel |
| **Coach export projection** | **Shipped (partial)** | Was "Deferred" — now a real visual handoff PDF (rink map + sequence + score forecast, 8 files under `export/`); the fuller multi-projection vision (body lanes, route-ribbon) still filed |
| **Rinkside** | **Shipped (partial)** | Was missing from this table entirely — RS-0 through RS-5 shipped (21 files under `rinkside/`); RS-6 (Studio write-back for boards notes) is the one open gap, and the current "Current Goal" item in `progress.md` |
| **Renderer/animation** | **Not built** | Unchanged — interpolate entry→exit along path; play body channels |
| **Ruleset content pipeline** | **Partial** | 24 bundled profiles (up from 1); maintainer sign-off UI shipped; `extends` inheritance confirmed still not built (see §4 O6) |

---

## 6. RECOMMENDED SEQUENCE (next sessions)

*Reconciled 2026-08-04 — supersedes the 2026-07-25 version below, which listed "Rinkside
scaffold" and "Coach export projection" as not-yet-started; both are now substantially shipped
(see §5). Full open-items list, including product decisions needing Stefan's sign-off, lives in
`progress.md`'s "Open work items" register — this is just the sequencing.*

1. **RS-6** — Rinkside boards-note write-back to Studio (the one Rinkside gap; also a product
   decision — see `progress.md`)
2. **Compliance Program-tab pending-profile trust hint** — flagged twice now (two audit rounds)
   without a priority decision; small, scoped UI feature once decided
3. **G4b** — remaining compliance gold fixtures + Program pending badge
4. **Custom profile R2a/R2b** — spin / StSq / duration rule builders
   (`docs/CUSTOM_PROFILE_RULE_BUILDER.md`)
5. **`extends` profile inheritance** (§4 O6) — the one real remaining structural gap in the
   federation/custom-ruleset story
6. **Pairs / ice dance Studio enablement** — profiles now exist for 2026-27 (§4 O14); engine
   feature derivation (pair-spin/death-spiral levels) + UI still needed
7. **Renderer/animation**, body-channel lane, PWA, annotation authoring UI — filed; not blocking

<details>
<summary>Superseded 2026-07-25 sequence (kept for history)</summary>

1. ~~Rinkside scaffold~~ — RS-0 through RS-5 shipped since
2. Custom profile R2 — still open, see above
3. G4b — still open, see above
4. ~~Coach export projection~~ — shipped (partial) since
5. Pairs / ice dance Studio enablement — still open, see above
6. Renderer/animation, body-channel lane, PWA — still open, see above

</details>

---

## 7. HOW TO RESUME COLD

- Read this file, then `DESIGN.md`, then skim the four catalogue/module `.md` notes.
- The reference fixture is `data/fixtures/example.junior-ladies-sp.json` — every module runs against it.
- Re-run to confirm nothing rotted (from repo root): `uv run python scripts/score_engine.py`, `compliance_checker.py`, `level_stsq.py`.
- Builders (`scripts/build_catalogue.py`, `build_turns.py`) write to `data/catalogues/` — the path for a new season.
- Before trusting any value in a new season: re-verify against the current ISU Communication; do not
  fill from memory.

## 8. NAMING — working candidate: EDGES

**EDGES** is the frontrunner working name (supersedes placeholder "ChoreoCode" in these docs if adopted).

Why it's strong — three stacked meanings in one short word:
1. **The literal edge** — the fundamental unit of skating; every element enters/exits on an edge; the
   whole notation model IS a system of edges and transitions. Names the actual atomic thing.
2. **The competitive edge** — what the optimizer + compliance tooling give a coach.
3. **Giving the USER an edge** — the benefit/emotional promise. Names what it DOES for you, not just
   what it is (better axis than the descriptive "ChoreoCode").
Bonus: matches the visual identity exactly — the blade tracing on ice IS an edge being drawn. Name and
signature element are the same object.

Caveats to check BEFORE committing (a name is expensive to change later):
- **Domain/trademark:** "edges" is a common English word — edges.com long gone; will fight for
  edges.app / tryedges / useedges etc. Verify availability + trademark in relevant classes.
- **Genericness:** great word-of-mouth but ambiguous in search/SEO vs. a coined term.
- **Register:** "edge" is blade/insider vocabulary — a feature for coaches (instant recognition), but
  an insider term, not broad.

**Fallback if blocked: EDGEWORK** — a real skating term (the craft of edges), more ownable, keeps the
meaning. Look at this first if "Edges" is taken in a blocking way.

Status: working name, not committed. Do the domain/trademark checks; otherwise Edges leads.

---

## 9. Studio app — next sequence (2026-07-17, app shipped)

*Reconciled 2026-08-04 (was last touched 2026-07-25). Live queue: `progress.md` Current Goal.
Edit path: **shipped** via draw session (`editing: true`); E2 (element drag during session) status
below not independently re-verified this pass — flagging rather than guessing.*

The Python reference suite and the TypeScript Studio app now coexist. The engine port and basic
canvas/timeline/placement are in place (`app/`). **Do not relitigate the document model** — focus
on the next surface (Rinkside handoff) and export projections.

| # | Work unit | Status | Acceptance |
|---|-----------|--------|------------|
| 1 | **Bézier authoring** | **Shipped** | Coach draws `pathCurve` segments; snap to element anchors; round-trip in `.edges` |
| 2 | **Physics placement hints** | **Shipped** | Entry/exit constraint hints from Tier 1 physics; combo impossibilities flagged |
| 3 | **Governance gate** | **Shipped** | Personalized features refuse without `provenance.consent.status: "granted"` — see `GOVERNANCE_GATE_SCOPE.md` |
| 4 | **Optimizer-in-UI** | **Shipped** | Roster-driven EV panel in Protocol; checker validates proposed set |
| 5 | **Rinkside** | **Shipped (partial)** | Was "Not started" — RS-0 through RS-5 shipped (21 files); RS-6 (Studio write-back for boards notes) is the one open gap and the current top "Current Goal" item |

### Edit path mode — shipped (draw session); one gap remains

**Shipped (2026-07-21+, hardened 2026-07-25):** `beginPathDrawSession(id, { edit: true })` loads committed `pathCurve`, same HUD/handles as draw. Entry: ElementEditor **Edit path**, rink menu **Edit points…**, timeline path clip → menu. Save/Cancel/Esc; `shiftBezierEndpoint` only (no tangent re-derive). See `docs/PATH_AUTHORING.md`.

**Original problem (solved for normal select):** Saved-path handle editing on select re-derived tangents and fought element drag. Bend editing is now explicit via edit session, not on every selection.

**Acceptance status:**

| # | Criterion | Status |
|---|-----------|--------|
| E1 | **Edit path** arms session; Esc exits without saving | **Shipped** (inspector + rink menu; top bar hint shows Editing vs Drawing) |
| E2 | Bend handles + **element markers remain draggable** during edit | **Open** — session blocks element drag on rink |
| E3 | Endpoint drag uses `shiftBezierEndpoint` only | **Shipped** |
| E4 | p0/p3 snap to anchors within 1.4 m | **Shipped** |
| E5 | Save commits; Cancel restores snapshot | **Shipped** (HUD Undo = per-point, not whole session) |
| E6 | Draw mode unchanged for new paths | **Shipped** |

**Out of scope:** multi-owner path split, polyline legacy migration.

**Insight to preserve:** Tier 1 physics metadata is the cheapest way to make manual authoring feel
smart — data already exists, no LLM, validates the O20 investment before Tier 2+.

**Explicitly after #3:** any deu-s.de / scoresheet import (`OPTIMIZER_INPUTS.md`, O17).

**Deferred:** LLM entrypoint (O19), CSS grid dock (reverted), full annotation authoring until
`types.ts` aligned with schema (`STUDIO_SCHEMA_AUDIT.md`).
