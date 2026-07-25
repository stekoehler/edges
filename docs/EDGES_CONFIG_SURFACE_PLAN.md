# EDGES — Config Surface: Implementation Plan

*Drafted from the Composer config audit (2026-07-23). Updated with planning-session decisions
(2026-07-23) and stage status as work lands. Read **Decisions locked** first — several correct
earlier assumptions were revised by the audit.*

*Last updated: 2026-07-25 — WP-G marked done (partial: G4b + R2 pending).*

---

## Status at a glance

| WP | Name | Status | Next stage |
|----|------|--------|------------|
| **WP-A** | Design-input capture | **Done** (A3 manual acceptance optional) | — |
| **WP-B** | Preferences layer | **Done** (B1–B4) | — |
| **WP-C** | Settings shell | **Done** (C1–C5) | — |
| **WP-D** | Durations | **Done** (D1–D4 + per-element overrides, 2026-07-24) | — |
| **WP-E** | Glyphs | **Done** (E1–E3, 2026-07-24) | — |
| **WP-F** | Requirements schema | **Done** (F1–F5, 2026-07-24) | — |
| **WP-G** | Compliance product | **Done (partial)** | G4b gold fixtures + rule builder R2 |

**Config arrangement rules (canonical):** `docs/SETTINGS_SURFACE.md` — read before any new Settings tab or preference.

**Compliance product plan (canonical):** `docs/COMPLIANCE_PLAN.md` — profile sign-off + program overlays.

---

## What we're building

A dedicated **config/settings surface**: a near-full-screen overlay pane (padding on all sides), left
tab nav + grouped settings in a right detail area — macOS System Settings as the reference. It absorbs
the existing Context > Config tab and hosts several new customization features, and it is expected to
**accrete more tabs over time**, so extensibility of the shell matters as much as its first contents.

**Entry point (locked):** **⚙** (Unicode GEAR, U+2699) in the top bar → Settings overlay.
Context → Config tab is **removed**; consent moves to the Athlete tab.

---

## Decisions locked (do not relitigate)

### Core principles (from audit)

- **Design speed is document data, and it HOLDS.** *"A program is a snapshot in time of a
  skater-program combination."* Any skater-derived input is **captured into the program at design
  time**, not live-referenced. Changing a skater's preset does not re-time existing programs.
- **Element glyphs are display only.** Every coach sees their own glyphs; underlying data unchanged.
- **Sorting rule for every future setting:** display-level preferences stay with the coach; anything
  that changes the program's content or a verdict about it is document data and travels in `.edges`.
  *(Known exceptions by design: compliance profiles and design speed both travel.)*
- **Write the requirements schema properly.** It doesn't exist in-repo; the checker currently *is* the
  schema. This is a genuine build, not a formalization.
- **Duration editing ships with duration defaults.** There is currently no UI to edit an event's
  duration at all; defaults are moot without it.
- **Acceleration curve is filed as nice-to-have**, not in this plan's critical path.

### Planning session (2026-07-23)

| Topic | Decision |
|-------|----------|
| **Settings entry** | Gear icon in top bar → full-screen Settings overlay |
| **Context Config tab** | **Removed**; consent UI folds into **Athlete tab** |
| **Pane layout duplicate** | Top bar = quick Fixed/Floating toggle; Settings → Layout tab = full explanation + dock splits + layout reset |
| **Beat grid duplicate** | **Timeline header only**; remove beat-grid toggle from Music overlay (beat-map editing stays there) |
| **Timeline glyph parity (WP-E)** | **Rink only** for v1; timeline keeps text labels (jump codes, turn names) |
| **Design speed field shape (WP-A)** | `meta.designInputs` block — extensible home for captured skater inputs; v1 field: `speedMps` |
| **Speed vs athlete change** | **Explicit “Recapture from athlete”** — never auto-updates open program when profile changes |
| **Legacy programs (no `designInputs`)** | Absent = **5.5 m/s** fallback; **no silent rewrite on load** |
| **Duration defaults (WP-D)** | **Materialize on placement** — placed events always get explicit `durationSec`; coach defaults are local and do not affect recipient; originating coach's defaults do not travel |
| **Global reset (WP-B)** | **Per-section reset only** in v1 — no nuclear “reset everything” |
| **Profile status taxonomy (WP-F)** | `official` \| `community` \| `derived` \| `local` |
| **Compliance UI (WP-F)** | Schema + validation (Stage 1 done); **WP-G** product UI — see `docs/COMPLIANCE_PLAN.md` |
| **ThemeAppearanceDevPanel** | Settings → Appearance → Advanced (same as today, moved with Appearance) |

### Proposed Settings tab structure (v1)

| Tab | Contents |
|-----|----------|
| **Personalization** | Timeline glide-overlap block; rink path markers, element numbering, chapter marker rings; coverage heatmap + stretch floors |
| **Timeline & Music** | Duration defaults (WP-D), snap-to-beat; beat grid toggle stays on timeline header |
| **Studio** | Section reset for studio prefs (controls live under Personalization) |
| **Layout** | Pane mode prose, dock split reset, float layout reset |
| **Appearance** | Theme section + Advanced dev panel |
| **Glyphs** | WP-E rink glyph customization |
| **Data** | Data source, import profile, load demo |
| **Compliance** | Maintainer: profile catalogue + sign-off. Coach: overlay template library. Program attach on Context → Program. | `docs/COMPLIANCE_PLAN.md` |

---

## What the audit changed

Three findings that revise earlier assumptions — worth stating plainly because plans were built on the
old ones:

1. **The compliance editor cannot be schema-generated from what's in the repo.** Profiles declare a
   `$schema` URL pointing outside the repository; the practical contract is the TS `RequirementsProfile`
   type plus the checker's branching. Worse: the checker is **not a generic rule interpreter** — values
   within existing rule *types* are data-driven, but a new rule **dimension** requires engine changes in
   both `compliance.ts` **and** `compliance.py` (CI parity gate). **"Rules are data" holds for values,
   not for dimensions.** This is narrower than the locked principle reads and should be understood as
   such.

2. **Path times are never stored** — always derived from geometry + current speed. So changing the
   speed model does not rewrite saved programs. Good news, and it de-risks the acceleration work later.

3. **The real bug is the reverse of what was assumed.** Not "a local preference leaks into the
   document" but **document-relevant data is stored coach-locally**: glide speed lives in
   `localStorage`, so a recipient coach computes path times with *her* speed, not the one the program
   was designed against. Same program, different timing verdicts and ice-coverage analytics. **This is a
   faithful-transmission failure and it exists today**, independent of any new feature.

---

## Sequencing

```
WP-A  Design-input capture (speed → document)      ← fixes a live correctness bug
          │
WP-B  Preferences layer + defaults resolver        ← foundational; everything below needs it
          │
          ├── WP-D  Durations (resolver + defaults + per-event editing UI)
          └── WP-E  Glyphs (real mapping module)
          │
WP-C  Settings shell (overlay, nav, port config)   ← parallel to B; needed by D/E/F to have a home
          │
WP-F  Compliance: requirements schema              ← separate track, can run in parallel throughout
          │
      (later) Acceleration curve                   ← nice-to-have, needs WP-A + WP-B
```

**WP-A first** because it's the only item fixing a bug that is wrong *right now* for real coaches.
**WP-B and WP-C can run in parallel** — one is data, one is chrome. **WP-F is independent** of all UI
work and is the longest pole; starting it early is sensible.

---

## WP-A — Design-input capture (glide speed into the document)

**Status: done** — stages A1–A2 shipped; A3 manual acceptance optional.

**Fixes a live faithful-transmission bug.** Independent of the settings surface entirely.

### Stages

| Stage | Scope | Status |
|-------|--------|--------|
| **A1 — Schema + resolver + read path** | `meta.designInputs`, `designInputs.ts`, switch all program-scoped consumers to document speed, stamp on new program, CI test | **Done** (2026-07-23) |
| **A2 — Recapture UX** | Banner on Athlete tab when athlete speed ≠ document speed; “Use athlete speed (X.X m/s)” → `recaptureProgramDesignInputs()` + ice-coverage sync; Config glide note when mismatched | **Done** (2026-07-23) |
| **A3 — Acceptance** | Manual smoke: same `.edges` on two profiles → identical path times / placement / ice coverage | **Optional** |

### A1 shipped (2026-07-23)

- **Type:** `ProgramDesignInputs` + `meta.designInputs` on `ProgramDocument` (`types.ts`)
- **Schema:** additive `meta.designInputs` in `data/schema/choreo.schema.json`
- **Module:** `app/src/lib/studio/designInputs.ts`
  - `resolveDocumentDesignSpeedMps(doc)` — absent → `5.5 m/s` (`DEFAULT_GLIDE_SPEED_MPS`)
  - `programDesignSpeedMps` store (document-scoped)
  - `withCapturedDesignInputs()` — stamp on new program
  - `recaptureProgramDesignInputs()` — explicit mutation (no UI yet)
  - `designSpeedDiffersFromAthlete()` — mismatch detector for A2
- **New programs:** `studioSession.createNewProgram()` stamps from athlete profile
- **Consumers switched** from `glideSpeedMps` (athlete) to document resolver: path timing, placement
  warnings, ice coverage, playback, timeline clips, rink components
- **Athlete profile glide speed** remains on `athleteStore` for profile editing only
- **Test:** `app/scripts/design-input-speed-test.ts` in CI gate
- **CI:** `uv run python scripts/ci_gate.py` passes

### A2 shipped (2026-07-23)

- **Athlete tab:** mismatch notice + “Use athlete speed (X.X m/s)” when profile ≠ document
- **Config tab:** glide-speed footnote points to Athlete recapture when mismatched
- **Recapture:** calls `recaptureProgramDesignInputs()` then `syncProgramIceCoverage()`

### Remaining work (A3 — optional)

- Manual cross-machine acceptance pass

### Skater-derived inputs audit (report only — no changes in WP-A)

| Input | Storage today | Cross-coach verdict impact | Capture in WP-A? |
|-------|---------------|---------------------------|------------------|
| Glide speed | Athlete `localStorage` | **Yes** — path times, placement, ice coverage | **Yes** |
| Stretch floors | Athlete `localStorage` | UI warn only | No — coach-local |
| Land-rates | Athlete `localStorage` | Optimizer ranking only | No — coach-local + consent |
| PCS baseline | Athlete `localStorage` | Score forecast only | No — coach-local |
| Athlete level → ruleset | Can mutate doc | **Yes** — compliance | Separate issue (already on doc) |

**Done when:** the same `.edges` file opened on two machines with different athlete presets produces
identical path times, timeline clips, placement warnings, and ice-coverage analytics.

---

## WP-B — Preferences layer + defaults resolver

**Status: done** — B1–B4 shipped (2026-07-24).

**Foundational.** Six-plus `localStorage` keys, a document store, and session-only stores, with no
coherent layer. Reset-to-defaults exists only for theme; `studioConfig` orphans old keys silently.

### Stages (planned)

| Stage | Scope | Status |
|-------|--------|--------|
| **B1 — Registry + types** | `PreferenceScope`, declarative catalog, policy metadata per setting | **Done** (2026-07-24) |
| **B2 — Unified bucket** | `edges.studio.coachPrefs.v1`; import from legacy keys on first load | **Done** (2026-07-24) |
| **B3 — Per-section reset** | Appearance, Studio, Timeline, Layout, Athlete sections (no global nuclear reset) | **Done** (2026-07-24) |
| **B4 — Wrap existing stores** | `studioConfig`, dock layout, pane layout behind seam; theme reset via preferences; theme bucket separate | **Done** (2026-07-24) |

### B1–B2 shipped (2026-07-24)

- **`app/src/lib/preferences/`** — `types.ts`, `registry.ts`, `coachPrefs.ts`, `reset.ts`, `index.ts`
- **`studioConfig.ts`** — persists via `coachPrefs.v1`; legacy `prefs.v2` migrated on first load
- **Test:** `preferences-coach-prefs-test.ts` in CI gate

### Target catalog (initial)

| Setting | Current home | Scope | Reset section |
|---------|-------------|-------|---------------|
| Studio toggles | `studioConfig` | coach-local | Studio |
| Dock / float layout | `dockLayout`, `layout.ts` | coach-local | Layout |
| Theme | `studioTheme` | coach-local | Appearance |
| Glyph prefs (WP-E) | new | coach-local | Appearance |
| Duration defaults (WP-D) | new | coach-local | Timeline — kind defaults + collapsed per-element overrides |
| Athlete profile | `athleteStore` | coach-local | Athlete |
| Install ID, consent log | identity keys | **identity** — never reset | — |

- Establish **one preferences module** as the seam for coach-local settings. Existing stores become
  implementations behind it — this is a consolidation, not a rewrite of every store.
- **Per-setting policy metadata:** each preference declares whether it's coach-local or document data,
  making the sorting rule *mechanical* rather than remembered. New settings must declare it.
- **Defaults + reset:** per-section reset (locked); not global nuclear reset in v1.
- **Versioning/migration** on the preferences bucket, following the theme module's existing pattern.
- **Do not** move document data into preferences or vice versa beyond WP-A's speed fix — report anything
  else miscategorized rather than fixing it here.

**Done when:** there is one place to add a preference, it declares its own local-vs-document policy, and
per-section defaults/reset/migration work uniformly.

---

## WP-C — Settings shell + port existing config

**Status: done** — C1–C5 shipped (2026-07-24).

### Stages (planned)

| Stage | Scope | Status |
|-------|--------|--------|
| **C1 — Shell stub** | Gear icon, overlay above docked grid (panes stay mounted), focus trap, Escape / ⌘, close, tab registry | **Done** (2026-07-24) |
| **C2 — Primitives** | `SettingsSection`, `SettingsRow`, `SettingsToggleRow`, `settingsForm.css`; Studio tab first consumer | **Done** (2026-07-24) |
| **C3 — Port controls** | Move Config-tab controls to Settings tabs per structure above | **Done** (2026-07-24) |
| **C4 — Athlete tab** | Add consent block; remove Config tab | **Done** (2026-07-24) |
| **C5 — Duplicate cleanup** | Beat grid off Music overlay; pane layout prose in Layout tab | **Done** (2026-07-24) |

### C3–C5 shipped (2026-07-24)

- **Settings panels** — Personalization, Timeline, Studio, Layout, Appearance, Data, Glyphs, Compliance placeholder
- **`AthleteConsentSection`** — consent UI on Athlete tab (Config tab removed)
- **`AthletePane`** — Athlete + Program tabs only; design-speed mismatch banner retained
- **`MusicBeatPanel`** — beat grid / snap controls removed (timeline header + Settings Timeline)
- **`layoutReset.ts`** — geometry reset event; `App.svelte` reloads dock + pane layout on reset

### C2 shipped (2026-07-24)

- **`components/settings/`** — `SettingsSection`, `SettingsRow`, `SettingsToggleRow`, `settingsForm.css`
- **`SettingsStudioPanel.svelte`** — studio prefs section reset (controls under Personalization)
- **`SettingsPersonalizationPanel.svelte`** — rink/timeline toggles, heatmap + stretch floors
- **`AthletePathRosterPanel.svelte`** — glide preset, speed, default success rate (Athlete tab)
- **`SettingsShell.svelte`** — routes `studio` tab to live panel; other tabs show placeholder

### C1 shipped (2026-07-24)

- **`settingsShell.ts`** — `settingsOpen`, `settingsTab`, `SETTINGS_TABS` registry, `openSettings` / `closeSettings` / `toggleSettings`
- **`SettingsShell.svelte`** — near-full-screen padded overlay (z-index 1300+), left nav + detail placeholders
- **`focusTrapAction.ts`** — Tab focus containment
- **Top bar** — **⚙** (U+2699) in the right chrome cluster; **⌘,** toggles settings; global Escape closes when open
- **Test:** `settings-shell-test.ts` in CI gate
- Panes remain mounted under overlay (rendered as sibling in `App.svelte`, not replacing grid)

- **Overlay shell:** near-full-screen with padding, left tab nav + right detail. Must **portal above the
  docked grid without unmounting panes**. Focus trap, escape-to-close, and route-like state so a tab
  can be linked to.
- **Reusable settings primitives** — `SettingsRow`/section pattern (Context form tier per
  `DESIGN_CONTROLS.md`).
- **Port existing config**: consent (→ Athlete tab), glide speed (profile editor stays on Athlete;
  document speed recapture on Athlete), success rate, stretch floors, data source, profile import,
  studio toggles, Appearance (+ dev panel in Advanced).
- **Duplicate controls — resolved:**
  - Pane layout: top bar quick toggle + Settings Layout tab (locked).
  - Beat grid: timeline header only (locked).
- **ThemeAppearanceDevPanel:** Settings → Appearance → Advanced (locked).

**Done when:** ⚙ opens Settings; Config tab gone; all ported controls work; duplicates resolved.

---

## WP-D — Durations: resolver, defaults, and editing

**Status: done** — D1–D4 + per-element code overrides shipped (2026-07-24).

### Stages (planned)

| Stage | Scope | Status |
|-------|--------|--------|
| **D1 — Resolver** | Single `defaultDurationSec()` / `eventDurationSec()`; fix timeline 1.2 vs runtime 1.6 mismatch | **Done** (2026-07-24) |
| **D2 — Materialize on placement** | All placement paths write explicit `durationSec` | **Done** (2026-07-24) |
| **D3 — Settings defaults** | Coach-local per-type defaults in preferences seam | **Done** (2026-07-24) |
| **D3b — Per-element code overrides** | Sparse `elementDurations` map; type-first picker (Jumps / Spins / Sequences) in Settings → Timeline | **Done** (2026-07-24) |
| **D4 — Editing UI** | Timeline clip-edge resize; inspector already partial | **Done** (2026-07-24) |

### Duration policy (locked, extends plan)

- **Placed events always carry explicit `durationSec`** — export integrity does not depend on author prefs.
- **Coach defaults are local** — recipient's defaults do not affect imported programs.
- **Changing a default** applies to **future placements only**, not retroactive to events already in the program.
- **Per-element code overrides** are optional and sparse — only customized codes stored in `coachPrefs.v1`;
  resolver order: explicit payload → per-code override → expression `durationHintSec` → kind default.
- **Legacy events without `durationSec`:** resolver fallback on read (no silent file mutation).

### Canonical defaults to reconcile (proposed — sign off at D1)

| Context | Values in codebase today | Proposed canonical |
|---------|-------------------------|-------------------|
| Scored element | 1.6 | **1.6** |
| Step / movement | 2 | **2** |
| Container (compiled seq) | 1.2 | **1.2** |
| Theatrical | 3 | **3** |
| Choreo / pose | 2.5 | **2.5** |
| Timeline elements lane | 1.2 | **→ 1.6** (bug fix) |

- **Single duration resolver first** — consolidate 10+ duplicate sites before UI.
- **Per-event duration editing UI** — timeline resize ships with this package.
- **Configurable defaults** in Settings, resolved through preferences seam.

**Done when:** one resolver; placement materializes duration; timeline resize works; Settings defaults
apply to new placements only.

---

## WP-E — Glyphs: real mapping module

**Status: done** — E1–E3 shipped (2026-07-24).

### Stages (planned)

| Stage | Scope | Status |
|-------|--------|--------|
| **E1 — Mapping module** | Data-driven type → shape/mark; replace `ProgramMap.svelte` hardcoded branches | **Done** (2026-07-24) |
| **E2 — Prefs** | Coach-local glyph prefs in `coachPrefs.v1` | **Done** (2026-07-24) |
| **E3 — Settings UI** | Glyphs tab — global size/outline/glow + per-type shape/symbol/swatch table | **Done** (2026-07-24) |

- **`default.studio.json` glyphs:** **supersede** — do not wire dead config; migrate useful defaults
  into glyph registry defaults.
- **Per-type customization in scope** (jump/spin/step/pose/expressive). **Per-code** (3Lz vs 2A) **out
  of scope for v1**.
- **Timeline parity:** **rink only for v1** (locked). Design module so timeline can plug in later.
- Coach-local; follow theme system pattern (presets, per-section reset, user-saved bundles).

**Done when:** rink glyphs read from prefs module; hardcoded branches removed; Settings tab works.

---

## WP-F — Compliance: the requirements schema

**Status: done** — F1–F5 shipped (2026-07-24).

### Stages (planned)

| Stage | Scope | Status |
|-------|--------|--------|
| **F1 — Schema file** | `data/schema/requirements.schema.json` covering all checker dimensions | **Done** (2026-07-24) |
| **F2 — Profile fields** | Add `version` + `status` (`official` \| `community` \| `derived` \| `local`); `source` on TS type | **Done** (2026-07-24) |
| **F3 — Validation** | Profile object validation in CI (Python + TS dev) | **Done** (2026-07-24) |
| **F4 — Metadata classification** | `requiredElements`, `wellBalanced` = human-readable only; documented in schema | **Done** (2026-07-24) |
| **F5 — Settings placeholder** | Compliance tab slot reserved for Stage 2 profile editor | **Done** (2026-07-24) |

This is Stage 1 of the compliance plan and it's a genuine build. Two things must be true when it's done:

1. **An explicit, in-repo, machine-readable requirements schema** covering every dimension the checker
   consumes today: music duration + tolerance, jump passes/required axel/solo non-axel/combination
   count, spin count/distinct abbreviations/pattern requirements (including the `prefix` / `contains` /
   `abbrev_not_prefix` matcher DSL), step and choreo sequence counts, `notPermitted`, element passes,
   and per-type minimums.
2. **Profile identity and provenance:** `version` for update path; `status` for trust model.

Also in scope: **profile-level validation** (validating a profile as an object, not just a program
against one). Today `validate_manifest()` checks paths and id-matching only, with no shape validation.

**Explicitly note in the report:** the TS↔Python parity gate means every new rule *dimension* is two
code changes plus data. If the schema work suggests a path toward a more generic rule interpreter, say
so — but **do not build one in this package.**

**Done when:** all bundled profiles validate against schema; CI enforces shape; placeholder tab exists.

---

## WP-G — Compliance product (profiles + overlays)

**Status: done (partial)** — G1–G7 + rule builder R0+R1 shipped (2026-07-24/25). **G4b** (remaining gold fixtures, Program pending badge, profile filters) and **R2** (spin/StSq/duration builders) deferred. See **`docs/COMPLIANCE_PLAN.md`**.

North star:

1. **Maintainer** — review and sign off bundled ISU profiles against handbook + catalogue
2. **Coach** — add marginal rules (e.g. no spin features), save templates, **attach overlay on program**

Stage 1 (WP-F) delivered schema validation only. WP-G delivers surfaces:

| Stage | Scope |
|-------|--------|
| **G1** | Overlay schema + `doc.ruleset.overlay` + first constraint kind (`spin.noFeatures`) + checker merge |
| **G2** | Context → Program tab overlay attach/edit |
| **G3** | Settings → Compliance **My overlays** (template library) |
| **G4** | Settings → Compliance **Profiles** (dimension inspector + sign-off) |
| **G5** | Protocol grouped findings + ruleset strip |

**Settings tab width:** `wide` when G4 ships (master–detail catalogue). **Arrangement rules:** `docs/SETTINGS_SURFACE.md`.

**Done when:** maintainer can sign off a profile with fixture run; coach can attach overlay on program and see base + overlay failures in Protocol.

---

## Cross-cutting constraints

- Everything here sits on the **AGPL core** side of the open-core seam — config, preferences, and
  compliance are all free-tier. Nothing in this plan is commercial-tier.
- **Additive-only** format changes (WP-A, WP-F): never repurpose or remove a field; absent fields must
  have defined fallback behaviour; old files keep working.
- `docs/STUDIO_SCHEMA_AUDIT.md` (2026-07-17) is **stale** — do not rely on it without re-verification.
- Per-package: small green commits, CI green throughout including TES 30.80 parity, report-don't-fix for
  anything out of scope, and stop-and-report rather than silently working around a constraint.
- **Update this file** after each stage ships: status table, stage checkbox, and a `progress.md` entry.

---

## Open questions (remaining)

1. **Gear placement** — top bar right chrome cluster, after Edit menu (C1 shipped).
2. **Keyboard shortcut** — **⌘,** toggles settings (C1 shipped).
3. **Recapture UX placement** — Athlete tab banner + Config glide footnote when mismatched (A2 shipped).
4. **`meta.analytics.iceCoverage` snapshot** — keep writing on mutation, or stop persisting and always compute live?
5. ~~**Expression catalogue `durationHintSec`** — override coach defaults or suggestions only? (WP-D)~~
   **Resolved:** suggestions only — applies after per-code coach override, before kind default.
6. **Other skater-derived inputs** — land-rates, stretch floors, PCS baseline: stay coach-local unless a future WP says otherwise (audit complete; no capture planned).
7. **Acceleration curve** — nice-to-have; revisit once WP-A + WP-B land.

### Resolved (was open)

| Question | Resolution |
|----------|------------|
| Timeline glyph parity | Rink only v1 |
| Duplicate pane layout | Top bar quick + Settings Layout full |
| Duplicate beat grid | Timeline header only |
| Settings entry | Gear icon; Config tab removed |
| Design speed field shape | `meta.designInputs` block |
| Speed vs athlete change | Explicit recapture only |
| Duration defaults scope | Materialize on placement; coach-local defaults; optional per-code overrides |
| Global reset | Per-section only v1 |
| Profile status enum | official \| community \| derived \| local |
| Compliance UI in this workstream | Schema now; editor later; tab slot reserved |
| Dev theme panel home | Settings → Appearance → Advanced |

---

## Architectural principles (from this workstream)

1. **Mechanical sorting rule** — every setting declares `coach-local` \| `document` \| `identity` in a registry.
2. **Snapshot principle** — skater inputs that affect timing/verdicts live on the document (`meta.designInputs.*`).
3. **Materialize on placement** — implicit defaults are authoring convenience; export integrity needs explicit values.
4. **E2 refined** — rules are data for *values*, not *dimensions* (TS + Python per dimension).
5. **Faithful transmission acceptance test** — same artifact, two environments, identical outputs.
6. **Settings shell as plugin host** — tab registry; new customization = tab + registry entries.
7. **Overlay without unmount** — settings portals above docked grid; panes stay mounted.
8. **Identity keys are not preferences** — install ID, consent log excluded from reset.

---

## Harness notes (for agents)

- Cold start: this file + `progress.md` (search “config surface” / “WP-A”).
- Each WP stage = small green commit + CI + update **Status at a glance** and stage table here + `progress.md` entry.
- WP-A test: `npx vite-node scripts/design-input-speed-test.ts`
- Do not rely on `STUDIO_SCHEMA_AUDIT.md` without re-verification.
