# ChoreoCode — Master Plan & Handoff

*Choreography as code: a declarative program document (like SVG) is the authoritative artifact;
every tool is a transform over it. Standard-setter ambition, built core-first.*

*Working name: **EDGES** (supersedes placeholder "ChoreoCode" in older sections).*

Last updated: 2026-07-25. Read `progress.md` first for current status; this file holds thesis + backlog encyclopedia.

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

### Structural / must-resolve-before-they-harden
- **O1 — RESOLVED.** Pairs stress-tested (`pairs_test.json`, `PAIRS_AND_RULESETS.md`). Singles-only
  leaked in 5 places, all one root cause (no skater identity). Fix is ONE optional additive
  `partnering` layer (v0.3): singles docs unchanged, singles scorer still 30.80. The "one document"
  bet holds. Remaining pairs work is content (pair element catalogue from Comm 2707) + a v0.3 schema
  bump, not structural. Ice dance now expected same-shape (downgraded from unknown risk to content).
- **O2 — Path representation. DECIDED: cubic Bézier segments** (schema v0.4, additive so placeholder
  polylines still read). Settled. Reasons: SVG-native (`C`/`S`) → free export; Béziers chain smoothly
  for edge→turn→lobe flows; every drawing library treats them as first-class; can approximate any arc
  to precision. Arcs model a single steady edge more "naturally" (constant curvature) but compose
  clumsily and are second-class in tooling — theoretical case weak, practical case decisive. Any
  self-intersection/overshoot is a validation concern (engine continuity check handles it), not a
  reason to change primitive. First thing to implement when the canvas is built.
- **O3 — Continuity strictness.** Is a broken entry/exit match a hard error or warning? Proposed:
  warning in planner (allow sketching), hard error on "export final."
- **O4 — Multi-skater / synchro** if ever in scope: same question as O1 at larger N.

### Content / treadmill (ongoing, ownable)
- **O5 — 2026-27 SOV rollover.** Comm 2786 (SOV) + 2788 (levels) take effect ~July 23 2026, raising
  spin/step/choreo values. Produce `catalogue.elements.2026-27.json` via `build_catalogue.py`. Old
  programs keep scoring under their pinned edition.
- **O6 — More requirements profiles + inheritance.** Only Junior Ladies SP exists. Need Senior/Junior
  Men, Novice, Juvenile/Intermediate, free-skate profiles. Add `extends` inheritance to the profile
  schema (a DEU profile inherits ISU and overrides a few fields; checker shallow-merges before
  validating) — see `PAIRS_AND_RULESETS.md`. This is the federation/custom-ruleset feature.
- **O13 — DONE (partial).** Pair element catalogue built (`catalogue.pairs.2025-26.json`) and schema
  bumped to **v0.3** with the optional partnering layer (`PAIRS_V03.md`). Singles docs validate
  unchanged; pair twist/lift score from the catalogue (5.4 / 5.1). **Caveat:** death-spiral and
  pair-spin values are representative pending re-verify (PDF truncated) — see O11.
- **O14 — Pairs requirements profile + pair StSq/spin level features.** Score works; no pairs
  compliance profile yet (SP/FS pair element slots, well-balanced rules). Also pair death-spiral and
  pair-spin level features not yet derived.
- **O7 — Expressions catalogue (catalogue #3).** Not built. Pose vocab per zone, qualities,
  theatrical-intent vocab. No external authority — curated. Needs a translation layer (e.g. German
  pose labels) for the coach-to-coach use case.
- **O15 — Export as projection system** (`EXPORT_PROJECTIONS.md`). The document is n-dimensional;
  no single visual holds it. Export = multiple synchronized projections (rink map / timeline / body
  lanes / annotation overlay / score sheet), each stating what it keeps/encodes/drops. Render theme
  (color/shape vocabulary) should itself be data. FILED for the export surface; NOT critical path.
  Lead: collect real program-map templates as reference. Full n-D document stays the primary deliverable.
- **O16 — Optimizer refinements + TIERED INPUTS** (`OPTIMIZER_INPUTS.md`). Draft was per-slot greedy;
  value model corrected (misses degrade softly, not zero — verified to flip bold-vs-safe advice).
  **Input tiering scoped + schema built** (`athlete.schema.v0.3.json`): every estimate is a
  `{value, source, confidence}` wrapper so manual (now) / single-scoresheet (v1.5) / auto-import (later)
  produce ONE shape the optimizer reads identically — proven across all three tiers. `manualOverride`
  preserves coach judgment across re-imports. Still to add: expected-GOE into EV, fatigue, combination
  coupling, global constrained search. All additive.
- **O18 — Development trajectory factor** (`OPTIMIZER_INPUTS.md`). Corrects a flaw: the tiered model
  assumes past predicts future — false for rapidly developing young athletes who can ~double scores in
  a season. For them **recency dominates volume**, and a high-n stale estimate is the trap (looks
  trustworthy, is misleading). Three mechanisms: recency-weighted aggregation (steeper curve for
  younger), cautious trend extrapolation (show trajectory/range, never false-precision point),
  age/maturation input (mechanism buildable, curve shapes need coach calibration). Confidence semantics
  CHANGE: n alone must not drive trust — schema gained `multi-sample-stale`, `recencyWeighted`,
  `trajectory` fields. Consent SHARPER: this projects a named child's future, not just records past — gating.
- **O19 — LLM natural-language entrypoint** (`LLM_ENTRYPOINT.md`, stretch goal). Plain-language intake
  (skater background, scope, vibe, music, goals) → AI-drafted FIRST STRUCTURE, compliant + competitive,
  edited in Studio. Core principle: **LLM proposes, deterministic engine disposes** — the LLM never
  asserts values/legality; the catalogue + checker + scorer validate and correct. Safe *because* the
  engine was built first. **Depends on O20.**
- **O20 — Choreographic metadata (FOUNDATIONAL — prerequisite for O19, but broader).** Not just an LLM
  prerequisite: gives MANUAL planning real-time constraint hints, the optimizer spacing/fatigue
  awareness, export richer context. The scoring catalogue lacks element **duration/time-cost**,
  **directional/entry implications** (elements constrain neighbors — extends skaterState continuity into
  planning), **balance/flow/fatigue**, **character/energy affinity**. v0.5 catalogue extension.
  **Collection strategy** (`LLM_ENTRYPOINT.md`): mostly NOT from video. Tier 1 definitional/rule-based
  physics (encode once from fundamentals — biggest chunk, cheap); Tier 2 statistical from protocol data
  (durations, fatigue — cheap, pipeline already planned); Tier 3 coaches-as-sensor (corrections generate
  verified metadata as byproduct — best for subjective affinity layer); Tier 4 video/vision (distant
  refinement ONLY — hard pose estimation, no training data, needs human verification anyway; relocates
  manual work rather than removing it). The cheap definitional+statistical 80% is buildable now without
  vision. **Tier 1 (definitional physics) BUILT** (`PHYSICS_METADATA.md`, `metadata.physics.tier1.json`):
  all 6 jumps' takeoff edges + universal RBO landing + combination mechanics + constraint model. Proven
  real — derives the ISU Euler requirement (3Lz+3S impossible without a connector) from physics alone.
  HIGH certainty for jumps; Tiers 2-4 remain.
- **O8 — Jump-box mechanic full implementation.** Rule is encoded in the profile
  (`boxBlockingRule`) but scorer+checker don't yet jointly enforce box-blocking on invalid jumps.
- **O9 — Spin level-feature derivation.** Turns catalogue derives StSq level; spins don't yet
  derive level from features (positions, changes, difficult variations). Larger content job.
- **O10 — GOE and PCS.** Scorer does base value (TES) only. GOE guidelines in Comm 2701/2788 add as
  data. **PCS now understood as the missing half of scoring headroom** (`DATA_IMPORT_AND_PCS.md`): 3
  components (Skating Skills/Composition/Presentation), each 0.25–10, near-fixed per skater, sets the
  optimizer's RISK BUDGET (high PCS → afford safe jumps; low PCS → must take risk). Add PCS model to
  scorer first — small, high-value, needed regardless. **Age-group PCS presets:** dedicated pass for
  domestic/regional ladders before ISU junior (`docs/AGE_GROUPS_AND_PCS.md`); v1 can use manual PCS.
- **O17 — Competition-data import → athlete-specific optimizer** (`DATA_IMPORT_AND_PCS.md`).
  **Primary source `deu-s.de`** — third-party site that ALREADY structured 15+ seasons of German
  comps with athlete search/comparison, Bundeskader, and per-**element**/database stats pages. Softens
  the earlier "brittle PDF parsing" caveat: aggregations the optimizer needs may already be computed.
  Fallback: official protocols at `deu-event.de/results/`. **NEXT STEP is inspection, not build:** check
  the data shape on `/statistiken/elemente` + `/statistiken/datenbank`, whether an export/API exists,
  and deu-s.de's terms. **Consent is GATING** — named minors + national squad on a third-party site;
  safe default is a coach using their own skater's data only. Then: PCS-in-scorer → map fields to
  athlete profile → wire to optimizer. Synergizes with DEU rulesets → German vertical (loops back to the
  original coach-in-Germany use case). **PREREQUISITE: the `GOVERNANCE.md` consent-scope gate must be
  implemented BEFORE any import feature — enforced in code, not documented.**

### Verification hygiene
- **O11 — Values verified against 2025-26 only.** All numbers/rules pinned to that season. Re-verify
  on rollover. Turns catalogue built from handbook text (solid). **Pair death-spiral + pair-spin base
  values are REPRESENTATIVE, not confirmed** (Comm 2707 PDF truncated before those rows) — flagged in
  `catalogue.pairs.2025-26.json`; re-verify before real use.
- **O12 — Jump `<<` downgrade approximation.** Engine uses "one fewer rotation" rule; spot-matches
  table. Confirm every edge case against the full SOV variant rows.

---

## 5. MODULES — status (2026-07-25)

Each is a transform over the document. **Shipped in Studio** unless marked deferred.

| Module | Status | Notes |
|--------|--------|-------|
| **Planner / Studio UI** | **Shipped** | Rink canvas, timeline, path draw, music, theme, compliance, optimizer (`app/`) |
| **Athlete profile** | **Shipped** | `athleteStore`, Settings, Context; `athleteId` round-trip gap remains |
| **Music sync** | **Shipped** | M1–M4; M5 swap deferred (`docs/MUSIC_PLAN.md`) |
| **Optimizer** | **Shipped** | Protocol advisor panel + `engine/optimizerPropose.ts` |
| **Compliance / custom profiles** | **Shipped (partial)** | WP-G G1–G7 + R0+R1; G4b gold fixtures deferred |
| **Coach export projection** | **Deferred** | Visual handoff artifact; `.edges` data exchange works |
| **Renderer/animation** | **Not built** | Interpolate entry→exit along path; play body channels |
| **Ruleset content pipeline** | **Partial** | 24 bundled profiles; maintainer sign-off UI shipped; `extends` inheritance not built |

---

## 6. RECOMMENDED SEQUENCE (next sessions)

*Supersedes 2026-07-21 sequence — Studio core is shipped.*

1. **Rinkside scaffold** — glanceable phone projection (`progress.md` Current Goal #6)
2. **Custom profile R2** — spin / StSq / duration rule builders (`docs/CUSTOM_PROFILE_RULE_BUILDER.md`) — or parallel if Rinkside is priority
3. **G4b** — remaining compliance gold fixtures + Program pending badge
4. **Coach export projection** — visual handoff for coach-to-coach (`.edges` already works)
5. **Pairs / ice dance Studio enablement** — profiles exist; UI "coming soon"
6. **Renderer/animation**, body-channel lane, PWA — filed; not blocking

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

*Last updated: 2026-07-25. Live queue: `progress.md` Current Goal. Edit path: **shipped** via draw session (`editing: true`); remaining gap = element drag during session (PLAN E2).*

The Python reference suite and the TypeScript Studio app now coexist. The engine port and basic
canvas/timeline/placement are in place (`app/`). **Do not relitigate the document model** — focus
on the next surface (Rinkside) and export projections.

| # | Work unit | Status | Acceptance |
|---|-----------|--------|------------|
| 1 | **Bézier authoring** | **Shipped** | Coach draws `pathCurve` segments; snap to element anchors; round-trip in `.edges` |
| 2 | **Physics placement hints** | **Shipped** | Entry/exit constraint hints from Tier 1 physics; combo impossibilities flagged |
| 3 | **Governance gate** | **Shipped** | Personalized features refuse without `provenance.consent.status: "granted"` — see `GOVERNANCE_GATE_SCOPE.md` |
| 4 | **Optimizer-in-UI** | **Shipped** | Roster-driven EV panel in Protocol; checker validates proposed set |
| 5 | **Rinkside** | **Not started** | Glanceable phone projection of selected element + cue + scrubber |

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
