# EDGES — Project Status Tracker

*Last updated: 2026-07-25 — UI grammar unification, bug fixes, CI green.*

## Ideas / Backlog
- Rinkside scaffold (Current Goal #6)
- WP-G — **G4b** (remaining gold fixtures, Program pending badge, category/gender filters)
- WP-G — **Rule builder R2+** (`docs/CUSTOM_PROFILE_RULE_BUILDER.md`) — duration, spin, sequence builders
- Appearance **advanced** tier: section tooltips or right-rail explainers (material/glass dev controls)
- **Beat detection Tier 2** — grid nudge UX, per-region re-suggest, gold-set eval (`MUSIC_PLAN.md`)

## 2026-07-25 — UI grammar pass 1, bug fixes, context form module

**Why** — Deep audit found fragmented form layouts, CI red on beat detection types, `clearProgram`
leaving annotations, and Music grid still on raw number inputs. Context form migration initially broke
`DecimalStepper` layout (descendant input rule).

**What shipped**
- **`contextForm.css`** — canonical Context pane layout tokens; migrated Athlete profile, level,
  path/roster, Program settings panels
- **`.inline-btn`** centralized in `app.css`; removed duplicate blocks from Design components
- **`SettingsCollapsibleSection`** — settings-tier collapsible; Compliance custom mode + duration overrides
- **`MusicBeatPanel`** — all numeric fields → `DecimalStepper`; save uses `snapDecimal`
- **Bugs** — `clearProgram()` clears `annotations`; `beatDetect.ts` typecheck fix; stepper CSS scoped to
  direct-child inputs only
- **Docs** — `DESIGN_CONTROLS.md` pane layout library + collapsible matrix (Roster accordion = sub-section
  canonical); dead `.settings-pair-grid` removed; `CUSTOM_PROFILE_RULE_BUILDER.md` R2 spin notes
- **CI** — `event-store-test` asserts annotations cleared; `ci_gate.py` green

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — Real bug pass (agents); `ThemeAppearanceSection` layout dedup; R2 or Rinkside per priority.

## 2026-07-24 — Protocol polish, consent UX, Glass defaults

**Why** — Protocol chrome read broken (table headers, ruleset strip tint); consent sat in a nested pane
with warn-colored revoke; Glass/Smoked Glass blur/fill defaults no longer matched signed-off look.

**What shipped**
- **Protocol** — table headers match Context form labels (9px sentence case, flat `--surface-pane-faint`);
  ruleset strip is meta footnote (`Rules` + profile id + `(auto)`), bar uses pane surface (no second glass
  layer)
- **Context → Athlete** — personalization consent in `CollapsibleSection` (no nested pane); **Revoke
  consent** uses `btn-error-outline` + vertical spacing; identity gate copy → “granted above”
- **Glass (light)** — blur **4px**, pane fill **0**, saturation **2** (max)
- **Smoked Glass (dark)** — blur **20px** (fill unchanged)
- **Docs / CI** — `GLASS_THEME.md` locked table; `liquid-glass-test` + `showcase-presets-test` lock hashes

**Result** — `liquid-glass-test`, `showcase-presets-test` pass.

**Next** — Visual sign-off on Glass/Smoked Glass at new defaults; manual MATERIAL_ACCEPTANCE if needed.

## 2026-07-24 — WP-G7 R0+R1 custom profile rule engine + jump builder

**Why** — Fixed chip kinds do not scale; coaches need dimension-scoped rules and a jump picker that
matches how they think (mandatory + block on the roster grid).

**R0 — engine**
- Schema v2 (`CustomProfileRule`, `oneOf` v1/v2), evaluator registry, v1 migration, TS + Python parity
- `customProfile/` evaluators; `complianceHelpers.ts`; CI tests + v2 gold fixtures

**R1 — jumps UI**
- **Mandatory** + **Block** grids (`JumpComplianceGrid.svelte`) — collapsible sections; row-tier bulk
  toggle on block only; Euler excluded
- `customProfileEditor.ts`, `jumpRuleGrid.ts`, `ruleTemplates.ts` (other rules only)
- Program axis confirm → `ConfirmDialog` (portal, no scrim); new profiles `schemaVersion: 2`

**Result** — `custom-profiles-test`, `custom-profile-rules-test`, `custom-profile-migrate-test`, Python
parity test pass.

**Next** — R2 (spin / StSq / duration builders); G4b when path resumes.

## 2026-07-24 — WP-G2–G6 coach custom profiles + delete confirm + rule builder plan

**Why** — After G4 profile review (first slice), coaches needed library CRUD, Program attachment, Protocol
grouping, and one more constraint kind — without waiting on G4b gold fixtures. Fixed chip kinds are a
bootstrap; flexible rule builder is the follow-on.

**G4b deferred** — remaining 22 gold fixtures; JL SP real sign-off; Program tab pending badge when base
profile unsigned; category/gender filters on profile list.

**What shipped**
- **G3 Settings → Compliance → Custom** — template library CRUD, chip constraint editor, apply to open program;
  `customProfiles.ts`, `constraintKinds.ts`, `ComplianceCustomMode.svelte`
- **G2 Program tab** — Custom profile row (`None` + library pick); confirm before axis change when attached;
  link to Settings Compliance
- **G5 Protocol** — ruleset strip (Base ISU + Custom label); findings grouped by `source`; footnotes to
  Program / Settings; optimizer notes prefixed for custom profile violations
- **G6** — `jump.maxRevolution` (TS + Python + schema + `overlay.max-triple.json` fixture)
- **ConfirmDialog** — in-app delete confirm for custom profiles (replaces `window.confirm`)
- **`docs/CUSTOM_PROFILE_RULE_BUILDER.md`** — formal plan for dimension-scoped rules (R0–R5); pointer in
  `COMPLIANCE_PLAN.md`
- **CI** — `custom-profiles-test.ts`; extended overlay tests

**Result** — `ci_gate.py` passes except pre-existing `beatDetect.ts` typecheck; production build OK.

**Next** — Rule builder **R0** (schema v2 + jump evaluators + v1 migration); Program axis confirm →
`ConfirmDialog`; G4b when maintainer path resumes.

## 2026-07-24 — Tier-1 beat detection (library + fallback)

**Why** — Suggest beats needed first-beat alignment and tempo changes; single global BPM was not enough
for snap/grid trust on real cuts.

**What shipped**
- **`beatOffsetSec`** — first `beatMap` row; schema + `beatMap.ts` / `music_beat_map.py` parity
- **`web-audio-beat-detector`** — `guess` (BPM + offset) + windowed `analyze` → `beatMapFit.ts` segments
- **Fallback** — legacy onset-median heuristic when the library is unavailable or throws
- **Music grid** — **Beat 0 (s)** on first row; waveform beat grid respects offset
- **Beats** timeline chip uses UI accent when active (not coral)
- **CI** — `beat-map-tier1-test.ts`; Tier 2/3 deferred in `MUSIC_PLAN.md`

**Result** — Suggest beats produces offset + multi-segment map on typical cuts; degrades to prior
single-BPM behavior without breaking.

**Next** — Manual smoke on local MP3; Tier 2 when grid UX needs it.

## 2026-07-24 — WP-G4 profile review inspector (first slice)

**Why** — Maintainer sign-off is the current priority over coach custom-profile UI.

**What shipped**
- **Settings → Compliance → Profiles** — master–detail browser for all 24 bundled profiles; filters; dimension tabs
- **Gold fixtures** — `checkCompliance` for JL SP 2025-26 / 2026-27 (legal + adversarial)
- **Sign-off** — localStorage + Export JSON for `data/profiles/` commit
- **`profile-review-test.ts`** in CI

**Next** — gold fixtures for more profiles; Program tab pending badge; G3/G2 deferred.

## 2026-07-24 — Compliance plan: custom profile terminology

**Why** — “Overlay” implied a separate surface; coach model is **custom compliance profile** (partial
rules) stacking on ISU base — same checker, not a second system.

**What changed (docs)**
- **`COMPLIANCE_PLAN.md`**, **`SETTINGS_SURFACE.md`**, plan — coach-facing “custom profile”; Program =
  third row in Requirements block (pick only); full editor in Settings → My custom profiles
- G1 code unchanged (`ruleset.overlay` retained for R7)

**Next** — G2 + G3 per revised plan.

## 2026-07-24 — WP-G1 custom profile checker (G1)

**Why** — Coach custom profiles need real data and engine support before any UI (Program pick, Settings
library, Protocol grouping).

**What shipped**
- **`data/schema/compliance-overlay.schema.json`** — `spin.noFeatures`, `element.forbiddenTypes`
- **Types** — `ComplianceOverlay`, `ComplianceConstraint`, `ruleset.overlay` on program; `Finding.source`
- **Checker** — overlay pass after base profile in `compliance.ts` / `compliance.py`; `spinCodeHasFeatures`
  (fly-in, change of foot, CoSp)
- **Coach prefs** — `overlayTemplates` bucket (empty default)
- **`syncDocumentRuleset`** — preserves `ruleset.overlay` on round-trip
- **CI** — overlay schema + checker tests (TS + Python); format round-trip includes overlay

**Result** — JL SP + no-spin-features overlay fails on FSSp4/CCoSp4; overlay-less programs unchanged;
`ci_gate.py` passes.

**Next** — G2 custom profile row on Program; G3 Settings library (parallel).

## 2026-07-24 — Settings surface rules + compliance plan (WP-G)

**Why** — Incremental config work (Appearance, Personalization, glyphs, …) needed a single placement
ruleset so future tabs land consistently; compliance north star (profile sign-off + coach marginal
rules on program) was only partially captured in WP-F schema work.

**What shipped**
- **`docs/SETTINGS_SURFACE.md`** — tab charter, placement decision tree, layout vocabulary, duplication policy, new-tab checklist
- **`docs/COMPLIANCE_PLAN.md`** — architecture (base profile + program overlay), constraint vocabulary phases, detailed UI layouts for Settings Compliance (Profiles \| My overlays), Program tab, Protocol
- **`docs/COMPLIANCE_ACCEPTANCE.md`** — per-profile sign-off checklist skeleton
- **`EDGES_CONFIG_SURFACE_PLAN.md`** — WP-G row; pointers to canonical docs; STUDIO_CHROME / DESIGN_CONTROLS drift fixes

**Result** — planning only; no runtime changes.

**Next** — WP-G1 (overlay schema + `spin.noFeatures`); commit pending Advanced chevron polish.

## 2026-07-24 — Appearance panel width + flex-wrap polish

**Why** — After widening the coach Appearance stack for theme chips, color swatches inherited a rigid 3×2
grid and stretched to `1fr` columns; developer gradient params lacked subsection headers and shared column
rails with other dev grids.

**What shipped**
- **Theme chips** — coach row uses full settings pane width and wraps naturally (no clip from `singleRow` +
  `overflow-x: hidden`); dev **Lab** + **Material** presets keep optional `singleRow` scroll strip
- **Color swatches** — flex-wrap flow (`swatch-flow`) with Program / Studio UI subgroup labels; fixed
  4.25rem cells; corners steppers stay `fit-content`
- **Developer gradient** — **Metal sweep** / **Iridescent** conditional subsection headers; shared 6.25rem
  label column across dev field grids
- **Docs** — `APPEARANCE_PANEL.md` coach + developer tier layout notes

**Result** — layout-only polish on top of `05f08a4`; `ci_gate.py` passes.

**Next** — Section explainers when advanced tier widens; more config menu polish.

## 2026-07-24 — Appearance panel (coach tier + developer layout)

**Why** — Settings Appearance needed a clearer coach flow (themes → colors → saved → corners) and the
advanced developer controls had confusing typography (segment toggles looked like oversized subheaders;
glass link switches stretched across the pane).

**What shipped**
- **Coach tier** — single-column stack: Themes (mode + chips) → Colors (Program + Studio UI 3×2) → Saved
  appearances → Corners; Studio UI adds Error + Links swatches (`ThemeSystemColors.error` / `.info`);
  “Good” → Success; resets moved to bottom of Advanced
- **Developer tier** — **Lab themes** (archived + WIP); glass link toggles on `SettingsFieldGrid`
  `perRow={1}` so labels align with steppers; elevation / gradient / rim / pointer axis as subsection
  headers with segment toggles below; chrome passes 3-column grid
- **`SettingsFieldGrid`** — `perRow={1}` for stacked single-pair rows
- **Docs** — `APPEARANCE_PANEL.md`; UX debt note on section explainers

**Result** — `npm run check` + `ci_gate.py` pass. Layout and swatch surface only; theme derivation unchanged.

**Next** — Section explainers when advanced tier widens; more config menu polish.

## 2026-07-24 — Chapter marker rings (structural rink coloring)

**Why** — The old temporal progress gradient on element fills was removed; coaches still need to read
program structure on the ice. Chapters are the coach-authored narrative unit and already drive timeline
focus — rings reuse the theme progress ladder without fighting playback reveal.

**What shipped**
- **`resolveEventChapterIndex()`** — overlap at element start → later chapter; gaps → nearest preceding;
  before first chapter → index 0; inactive when &lt; 2 chapters
- **Element marker rings** — outer stroke from `ringColorForProgress()` via `chapterMarkerRingMetrics()`
  (1.5× scale stroke, tight fit); element code label clears ring outer edge
- **Settings → Personalization → Chapter colors on markers** — `showChapterMarkerColors` (default on);
  order badges unchanged (`--ink` / `--ice`)
- **Tests** — `chapter-marker-colors-test.ts` in CI
- **Docs** — `CHAPTERS.md`, `COLOR_TOKENS.md`, `PLAYBACK.md`

**Result** — `uv run python scripts/ci_gate.py` passes. Playback dim/reveal layers on top unchanged.

**Next** — More config menu polish; then Rinkside scaffold (Current Goal #6).

## 2026-07-24 — Config surface reorg (personalization + athlete path/roster)

**Why** — Settings Personalization had mixed concerns (athlete planning defaults + studio rink toggles) and
Path & roster belonged on the Athlete pane where coaches set level and repertoire. Glide preset still
exposed legacy age-group tiers misaligned with the three-axis level model.

**What shipped**
- **Settings → Personalization** — timeline glide-overlap blocking; rink path markers + element numbering;
  coverage heatmap toggle + stretch floor steppers (`settings-control-grid` layout)
- **Settings → Studio** — slimmed to section reset + pointer to Personalization (studio prefs reset still
  clears all four rink/timeline toggles)
- **Athlete pane → Path & roster** — new `AthletePathRosterPanel.svelte`: glide preset (From athlete level /
  ISU-linked label / Custom), speed stepper, new element default success rate; flat grid matching profile
  fields (no nested card)
- **Glide preset alignment** — legacy age-group dropdown options removed; ISU category wins over stale named
  presets in `resolveGlideSpeedMps`; changing ISU category resets glide to auto unless Custom
- **Rink overlays** — `showPathDirectionMarkers` + `showElementNumbering` on `studioConfig`;
  `pathDirectionMarkers.ts` (chevrons every 3 m); numbered markers in `ProgramMap.svelte`
- **Tests** — `age-groups-resolver-test.ts` asserts ISU category beats legacy glide preset

**Result** — `npm run check` + `uv run python scripts/ci_gate.py` pass.

**Next** — More config menu polish; then Rinkside scaffold (Current Goal #6).

## 2026-07-24 — WP-F requirements schema (profile validation)

**Why** — Profiles declared a `$schema` URL but nothing in-repo enforced shape; adding federation profiles
without validation risks silent checker drift.

**What shipped**
- **`data/schema/requirements.schema.json`** — documents every dimension `compliance.ts` /
  `compliance.py` consume today; `requiredElements` / `wellBalanced` marked human-readable only
- **Profile metadata** — `version` (semver) + `status` (`official` \| `community` \| `derived` \| `local`)
  + `source` on all 24 bundled profiles; `RequirementsProfile` TS type aligned
- **CI validation** — `validate_requirements_profiles.py` (jsonschema) wired through `validate_manifest`;
  `requirements-profile-schema-test.ts` checks registry load + metadata
- **Build scripts** — `build_profiles_pack.py` / `build_novice_profiles_pack.py` emit version/status on regen
- **Settings → Compliance** — placeholder notes schema validation; Stage 2 editor still deferred

**Result** — `uv run python scripts/ci_gate.py` passes. New rule *dimensions* still need engine changes in
both Python and TypeScript (unchanged constraint).

**Next** — Rinkside scaffold (Current Goal #6).

## 2026-07-24 — WP-E glyphs (registry + prefs + Settings)

**Why** — Rink marker shapes/colors were hardcoded in `ProgramMap.svelte`; coaches need optional per-type
tweaks (and global display controls) without forking render code.

**What shipped**
- **`glyphRegistry.ts`** — canonical per-type specs (`shape` + optional unicode `symbol` + theme swatch
  colors); `resolveGlyphSpec()` merges sparse coach overrides; legacy `glyphChar`/`color` prefs migrate
  on load
- **`glyphShapeGeometry.ts`** + **`RinkGlyphMarker.svelte`** — single data-driven SVG renderer (circle,
  square, triangle, diamond, star, pentagon, hexagon; borderless filled shapes); `ProgramMap` hardcoded
  branches removed
- **`glyphPrefs.ts`** — coach-local prefs in `coachPrefs.v1`: per-type overrides, global **marker size**
  (0.75×–2.00×, 0.05 step, default 1.25×), **outline** (none or theme swatch), **glow** toggle; boot init
  in `main.ts`; section reset wired
- **Settings → Glyphs** — global bar (size stepper, outline dropdown, glow toggle) + per-type table
  (`Shape | Shape color || Symbol | Symbol color`) with ice-preview thumbnails; colors track Appearance
  swatches, not hardcoded semantic hues
- **Tests** — `glyph-registry-test.ts` in CI; prefs reset path extended in
  `preferences-coach-prefs-test.ts`
- **Docs** — `STUDIO_CHROME.md`, `DESIGN_STUDIO.md`, `EDGES_CONFIG_SURFACE_PLAN.md` updated for WP-E

**Result** — `uv run python scripts/ci_gate.py` passes. Rink-only for v1 (timeline labels unchanged).

**Next** — WP-F (compliance schema) or Rinkside scaffold (Current Goal #6).

## 2026-07-24 — WP-D complete (timeline resize + per-element defaults)

**Why** — Duration work needed three finishing pieces: trim/extend clips on the timeline, finer default
granularity than kind buckets, and a settings UI coaches can ignore until they need it.

**What shipped**
- **D4 — Timeline clip-edge resize** — `resizeEventTime()`; `.clip-edge` handles on draggable clips
  (elements, steps, theatrical); same placement validation + snap-to-beat as move
- **Per-element code defaults** — sparse `elementDurations` map in `coachPrefs.v1`; resolver checks code
  before kind fallback; placement passes `elementCode`
- **Settings → Timeline** — collapsed “Per-element overrides”: pick **Jumps / Spins / Sequences**, then
  code, then duration; edit/remove saved overrides; reset clears with Timeline section
- **Tests** — `event-store-test.ts` (resize), `duration-defaults-test.ts` (per-code), prefs reset path

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — WP-E (glyphs) or WP-F (compliance schema).

## 2026-07-24 — WP-D D1–D3 (duration resolver + coach defaults)

**Why** — Ten+ duplicate duration fallbacks (including timeline elements at 1.2s vs runtime 1.6s);
coaches need local defaults for new placements without rewriting existing clips.

**What shipped**
- **`durationDefaults.ts`** — `defaultDurationSec`, `eventDurationSec`, `defaultDurationForPlacement`,
  container/movement helpers; canonical table locked in plan
- **Coach prefs** — `durations` bucket in `coachPrefs.v1`; Settings → Timeline default steppers
- **D2** — Placement paths materialize explicit `durationSec` via resolver; timeline read path uses
  `eventDurationSec` (fixes element lane 1.2 bug)
- **Test** — `duration-defaults-test.ts` in CI gate

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — WP-D D4 (timeline clip-edge resize), or WP-F compliance schema.

## 2026-07-24 — WP-B B3–B4 (preferences seam complete)

**Why** — Settings section resets and storage keys were scattered; dock/pane geometry and athlete profile
needed the same seam as `studioConfig`.

**What shipped**
- **B3** — Per-section reset for Studio, Timeline, Layout, Appearance, and Personalization (athlete
  planning defaults); disabled reset buttons when already at defaults
- **B4** — `layoutPrefs.ts` (dock + floating pane keys), `athletePrefs.ts` (profile key); geometry reset
  routed through `resetLayoutGeometryPreferences()`
- **Registry** — dock layout, pane layout, theme, athlete planning entries
- **Test** — `preferences-coach-prefs-test.ts` covers studio/timeline/layout/athlete reset paths
- **Chrome** — top-bar Settings control uses Unicode **⚙** (U+2699), not an SVG icon

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — WP-D durations (coach defaults + materialize on placement), or WP-F compliance schema.

## 2026-07-24 — Settings overlay layout polish

**Why** — Dense settings rows were stretching across the pane (`1fr` canyon); dev appearance controls needed
aligned multi-column rails without one control per row.

**What shipped**
- **`SettingsFieldGrid` / `SettingsField` / `SettingsFieldRow`** — fit-content grid, 2–4 label+control pairs
  per row on shared column lines
- **Shell** — fixed `85vh` height, centered macOS-style chrome, Settings-only `12px` blur floor
- **Advanced appearance** — Glass 3-up, Chrome 4-up; segment rows full-width; removed `.settings-dense-grid`

**Result** — `npm run check` + `uv run python scripts/ci_gate.py` pass.

**Next** — WP-B B3–B4 (dock/layout/theme in preferences seam), or WP-D durations.

## 2026-07-24 — WP-C C3–C5 (Config → Settings migration complete)

**Why** — Config tab was overloaded; plan locked Settings as the home for coach prefs and consent on
Athlete tab.

**What shipped**
- **C3** — Eight Settings tabs wired (Personalization, Timeline, Studio, Layout, Appearance, Data,
  Compliance/Glyphs placeholders); all former Config controls ported
- **C4** — `AthleteConsentSection` on Athlete tab; Config tab removed from `AthletePane`
- **C5** — Beat grid / snap removed from Music overlay; Layout tab documents pane mode + reset buttons;
  `App.svelte` listens for layout geometry reset

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — WP-B B3–B4 (wrap dock/layout/theme in preferences seam), or WP-D durations, or WP-F compliance schema.

## 2026-07-24 — WP-C C2 + WP-B B1–B2 (settings primitives + preferences seam)

**Why** — Settings needs reusable row/section grammar before porting Config; coach prefs need a
versioned bucket and scope registry before durations/glyphs land.

**What shipped**
- **C2** — `SettingsSection`, `SettingsRow`, `SettingsToggleRow`, `settingsForm.css`; Studio tab
  with path-overlap, snap-to-beat, heatmap toggles + section reset
- **B1–B2** — `preferences/` module; `coachPrefs.v1` bucket; `studioConfig` migration from `prefs.v2`
- **Test** — `preferences-coach-prefs-test.ts` in CI gate

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — WP-C C3: port remaining Config controls; consent → Athlete tab; remove Config tab.

## 2026-07-24 — Glass / Smoked Glass locked

**Why** — Light Glass signed off; effects were invisible until shell dataset synced on mount; coach pair split from single preset.

**What shipped**
- **Split** — `glass` (light) + `smoked-glass` (dark); mode toggle pairs them
- **Light material** — prismatic edge, bevel shade, glow elevation (`glowStrength: 0`), vibrancy blur 40
- **Shell fix** — `syncStudioMaterialShell` + `studioMaterialShellMount` on `.studio-root` / `.studio`
- **Docs** — `docs/GLASS_THEME.md`; `MATERIAL_ACCEPTANCE` sign-off; CI lock hashes in `liquid-glass-test.ts`

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — Optional light iridescent pass (pointer sheen) if product wants more edge drama later.

## 2026-07-24 — Config surface WP-C stage C1 (settings shell stub)

**Why** — Settings overlay is the home for migrated Config controls; validate chrome (gear, focus trap,
z-index above dock) before moving any prefs.

**What shipped**
- **`settingsShell.ts`** — open/tab state + eight-tab registry (placeholders)
- **`SettingsShell.svelte`** — macOS-style left nav + detail pane; Escape / backdrop / Done to close
- **`focusTrapAction.ts`** — Tab containment
- **Top bar gear** + **⌘,** shortcut; panes stay mounted under overlay
- **Test** — `settings-shell-test.ts` in CI gate

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — WP-C C2 primitives, or WP-B preferences seam (sequential per plan).

## 2026-07-23 — Config surface WP-A stage 2 (recapture UX)

**Why** — Coaches can change athlete glide speed without knowing the open program still uses the old
captured value; explicit recapture was planned in A2.

**What shipped**
- **Athlete tab** — warning strip when profile speed ≠ program `meta.designInputs.speedMps`; button
  “Use athlete speed (X.X m/s)” recaptures + refreshes ice-coverage snapshot
- **Config tab** — glide-speed footnote when mismatched, points to Athlete recapture
- **Test** — recapture path added to `design-input-speed-test.ts`

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — WP-B preferences seam, WP-C settings shell stub, or WP-F schema skeleton (per plan).

## 2026-07-23 — Config surface WP-A stage 1 (design speed on document)

**Why** — Glide speed lived in the athlete profile (`localStorage`), so the same `.edges` file produced
different path times, placement warnings, and ice-coverage analytics on different machines — a faithful-
transmission bug independent of the Settings UI work.

**What shipped (WP-A stage A1)**
- **`meta.designInputs`** on `ProgramDocument` — extensible block; v1 captures `speedMps` (+ optional
  `capturedAtUtc`, `sourceAthleteId`)
- **`designInputs.ts`** — `resolveDocumentDesignSpeedMps`, `programDesignSpeedMps` store, capture on
  new program, `recaptureProgramDesignInputs()` (mutation only; UI pending)
- **Consumers** — path timing, placement, ice coverage, playback, timeline, rink components read
  document speed; athlete profile speed remains for profile editing only
- **Legacy programs** — absent `designInputs` → 5.5 m/s fallback; no silent rewrite on load
- **Test** — `design-input-speed-test.ts` in CI gate

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — WP-A stage A2: recapture banner on Athlete tab; then WP-F schema skeleton or WP-C shell stub
(per `docs/EDGES_CONFIG_SURFACE_PLAN.md`).

## 2026-07-23 — Config surface plan locked

**Why** — Composer config audit surfaced a faithful-transmission bug (glide speed coach-local) and a
large Settings/refactor scope; needed one plan file with decisions and per-stage tracking.

**What shipped**
- **`docs/EDGES_CONFIG_SURFACE_PLAN.md`** — work-packages WP-A–F, planning-session decisions (gear
  entry, glyph rink-only, duration materialize-on-placement, per-section reset, etc.), stage tables,
  harness notes for cold-start agents

**Next** — Execute WP-A (in progress); WP-B ∥ WP-C ∥ WP-F in parallel after A2.

## 2026-07-23 — Glass rename + light materiality

**Why** — Coach chip should read **Glass**; light mode looked like flat white panels (white lens wash invisible on void).

**What shipped**
- **Rename** — `smoked-glass` → `glass` (label **Glass**); legacy redirect + stored `presetId` migration
- **Light material** — translucent body (0.03), blur 36, saturation 1.52, stronger edge rim
- **Light lens** — cool-frost gradient wash + bottom shade; side falloff in blue-grey; full-opacity `normal` blend
- **Bevel** — `--material-pane-inset-highlight` wired on panes (top crown + bottom lip); stronger docked corner rim
- **Backdrop** — vibrancy via saturation/blur, not opaque fill

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — Visual sign-off on Glass light (docked); iterate from screenshot if needed.

## 2026-07-23 — Smoked Glass light liquid glass pass

**Why** — Dark Smoked Glass signed off; light mode read flat/washed (thin body, weak frost/lens vs void).

**What shipped**
- **Light material bundle** — pane body 0.042, blur 28, saturation 1.38, veil 0.09, edge rim 0.34
- **Pipeline (light)** — stronger pane lens wash/crown; lifted backdrop (`brightness(1.05) contrast(1.02)`); docked frost parity; exterior rim hairline bump
- **Tests** — `liquid-glass-test`, `showcase-presets-test` light assertions

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — Visual sign-off on light Smoked Glass (docked + floating); tune from screenshots if needed.

## 2026-07-23 — Smoked Glass shipping + liquid glass polish

**Why** — Visual sign-off on Smoked Glass; coach-facing theme promotion; timeline/rink tuning separate from pane glass.

**What shipped**
- **Smoked Glass → `tier: shipping`** — 8 light / 8 dark coach chips; WIP dev path removed
- **Liquid glass** — unified pane lens; `:global()` fix in `materialShell.css` (rules now apply in production CSS)
- **Timeline** — flat data plane under liquid glass (lens off, frost shell matches sibling panes)
- **Rink glow** — `rinkGlowStrength` on `chromaDerive`; Smoked Glass preset at 0
- **Docs/tests** — `APPEARANCE_PANEL`, `MATERIAL_ACCEPTANCE`, `theme-catalog-test`, `showcase-presets-test`

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — Glass light mode material pass.

## 2026-07-23 — Quicksilver shipping + Smoked Glass lens/bevel

**Why** — Quicksilver is a shipped dark-mode theme (not archived lab); Smoked Glass needs visible lens + docked exterior bevel.

**What shipped**
- **Quicksilver** — `tier: shipping`, `modes: ['dark']`; coach Themes chip when Dark active (7 dark chips)
- **Smoked Glass** — header/body opacity split (body ~0.14, header ~0.38 dark); docked exterior-corner inset bevel on `dock-corners-*` panes
- **Fixed dock** — Design pane no longer rounds interior Context joint

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — Smoked Glass visual sign-off for WIP → shipping promotion.

## 2026-07-23 — Theme catalog v1 + liquid glass foundation

**Why** — Codify shipping themes, simplify coach Appearance UI, and give Smoked Glass a real liquid-glass material path (not blur-on-grey).

**What shipped**
- **`themeCatalog.ts`** — `tier` + `modes` on presets; `coachThemePresets()` / `devWipPresets()`; ember → lavender legacy redirect
- **9 shipping themes** — 7 light chips / 7 dark chips (Quicksilver + Nocturne dark-only; Lavender + Lume Slate light-only)
- **Appearance UI** — single Themes row + collapsible **Advanced** (swatches, saved looks, corners, reset, theme developer)
- **WIP dev chips** — Aurora, Smoked Glass, Tangerine (`allowWip` apply path)
- **Phase 2 material** — `liquidGlass` gradient strategy; dual-edge rim/specular on pane body; `--material-pane-inset-highlight` bevel token; Smoked Glass bundles wired
- **Tests** — `theme-catalog-test.ts`, `liquid-glass-test.ts`; CI gate wired

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — Manual MATERIAL_ACCEPTANCE pass on Smoked Glass (docked + floating); Smoked Glass promotion gate.

## 2026-07-23 — Docked pane layout shipped (default studio shell)

**Why** — Choreographers need a flush video-editor grid by default, with quick collapse, persisted splits, and an obvious path back to floating panes.

**What shipped**
- **`dockLayout.ts`** — ratio splits, minimize map, `floatHeights`; `edges.studio.dock.v1`; `dock-layout-test.ts` + CI gate
- **`DockStudioShell` / `DockSplitter`** — CSS grid, rink in center cell, four overlay splitters
- **`FloatingPane`** — docked + floating minimize; directional chevrons; 34px vertical side strips (Context/Protocol)
- **`PaneLayoutSegmentControl`** — top bar **Fixed \| Floating** (paired with Short \| Free)
- **`setPaneLayoutMode()`** — shared by header + Config; `dockPanesManual` / `floatPanesManual` for auto-layout overrides
- **Polish** — Protocol splitter direction; expand double-toggle fix; side-strip rotation scoped to minimized only (Context title no longer upside-down on re-expand)

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — Manual acceptance per `STUDIO_CHROME.md` dock section; Phase A pane density `@container` recipes.

## 2026-07-23 — Overlay material parity + chrome token sweep

**Why** — Overlay menus used pane-body opacity (invisible on Ice), nested `backdrop-filter` killed blur on
dropdowns inside panes, Music ▾ clipped/scrub-stole clicks, and scattered hardcoded radii / legacy
`--glass-*` lingered on panes.

**What shipped**
- **`materialPipeline`** — `--material-overlay-bg` / `--material-overlay-bg-strong` derived from pane
  glass (multiplier + increment + readability floor); `--material-overlay-blur` = `max(4px, pane blur)` 1:1
- **`.overlay-shell`** — global shell; dropdown variant uses stronger fill token
- **`MenuButton`** — portaled to `document.body` (`portalAction.ts`), fixed position, pointer isolation;
  Program/Edit/Music triggers on `--control-radius`
- **`FloatingPane`** — `overflow: visible` on shell for header dropdowns; pane glass → `--material-pane-*`
- **Surfaces aligned** — `MusicBeatPanel`, `VersionHistoryPanel`, context menus, dialogs; chrome controls
  (undo/redo, transport, welcome CTAs); `BuilderPane` / `RosterSuccessRateMenu` / `ExpressionBuilder`
  semantic tokens; `PathDrawHud` anchor pills
- **Docs** — `DESIGN_CONTROLS.md` overlay blur + portal note

**Also in tree** — optimizer roster gating (`isKnownRosterCode`), advisor sort/confidence labels.

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — **`FloatingPane` `dock="bottom"`** — CSS exists, no caller yet; wire timeline dock layout.

## 2026-07-22 — Logo effort parked

**Why** — Multiple agent passes on a single-stroke cubic-Bézier “Edges” wordmark did not reach
legibility at 48px (scribble / script-font failure mode). Stefan is pursuing a **separate
handwriting→font project** instead; EDGES does not need to solve lettering in-repo.

**What changed**
- **`brand/logo/`** and logo generator scripts under **`experiments/generate_*.py`** added to
  **`.gitignore`** — assets remain on disk locally but are not part of the repo going forward.
- Tracked logo files removed from git index (`git rm --cached`); commit when ready.

**Interim brand** — Rink capsule + sans **EDGES** lockup was the last usable placeholder before
this line stopped; nothing in-app depends on the blade-trace SVGs.

**Next** — When the font project produces a typeface, revisit wordmark tier (likely filled paths or
`<text>` with licensed font), not coordinate-tuned single paths in Python.

## 2026-07-22 — Design documentation refresh

**Why** — Material v2, dual corner radii, Smoked Glass, and Context Athlete UX shipped; repo docs still
described v1 glass, Skater tab, and v2 prefs.

**What shipped**
- **`docs/DESIGN_SYSTEM_ARCHITECTURE.md`** — portable pattern (content vs material, tier model, CI
  gates, adoption checklist) for other repos
- Updated **`DESIGN_IDENTITY.md`**, **`MATERIAL_LAYER.md`**, **`APPEARANCE_PANEL.md`**, **`DARK_MODE_PLAN.md`**,
  **`COLOR_TOKENS.md`**, **`MATERIAL_ACCEPTANCE.md`**, **`DESIGN_STUDIO.md`**, **`DESIGN_CONTROLS.md`**,
  **`.cursor/rules/project.mdc`**

**Next** — Manual Smoked Glass acceptance per `MATERIAL_ACCEPTANCE.md`.

## 2026-07-22 — Theme polish, control corners, Context Athlete pane

**Why** — Smoked Glass sign-off needed neutral light / liquid dark; control corner slider missed
inputs, chips, and segment buttons; destructive actions should read error-red; Context Athlete tab had
twin scrollbars and flat roster chrome.

**What shipped**
- **Smoked Glass** showcase preset: light = neutral grey frost; dark = higher blur/saturation liquid
  glass via `darkMaterialBundle` + `darkChromaDerive`
- **Pointer sheen:** static baked header sheen/specular suppressed when position pointer owns metal /
  iridescent lighting (`gradientStrategies.tracksPositionPointer`)
- **Control corners:** `--control-radius` + `--control-radius-inner`; Appearance stepper; global
  wiring for `.ui-select`, inputs, `.design-segment-btn`, dense builder chips; default **20px window /
  12px control** (`DEFAULT_MATERIAL_RADIUS`)
- **Destructive actions:** Clear / Delete / menu danger → `btn-error-outline` + `--border-error`
  tokens (fixed `#ff3b30`, not warn orange)
- **Context → Athlete:** tab renamed; identity + **Known elements** (`CollapsibleSection`, known/total
  badge) in one scroll; config fields (success rate, stretch floors) → `DecimalStepper`

**Guarantee** — `uv run python scripts/ci_gate.py` green.

**Next** — Manual Smoked Glass light/dark screenshot sign-off; optional Error swatch in Appearance dev.

## 2026-07-22 — Studio menu UX — follow-up polish

**Why** — Sign-off pass on the first UX ship: placement anchor should commit in one step, path draw
must live in the compressed Design pane, and control/color grammar must match Jump/Spin builder rows.

**What shipped**
- **Placement anchor:** Roster pick and builder **Stage** (all tabs) place immediately at pin — no ghost;
  pin consumed on place
- **Jumps:** **−** on incomplete combo tail to undo accidental **+**
- **Notes:** empty clips keep notes coral at lower opacity + dashed border (not path teal)
- **Path draw:** `PathDrawHud` embedded in `BuilderPane` (not timeline overlay); compact row
  (anchor chips + **Cancel · Save · Undo**); single footnote line (`guide | stats`); buttons match
  **Clear · Stage · Replace** classes (`docs/DESIGN_CONTROLS.md`)

**Guarantee** — `uv run python scripts/ci_gate.py` green.

**Next** — Manual rink/timeline smoke on real program; Rinkside scaffold (Current Goal #6).

## 2026-07-22 — Studio menu UX pass

**Why** — Coordinated Design/Edit/rink/timeline polish: faster jump building, safer note creation, clearer path draw, and blank-ice placement without hunting the Roster tab.

**What shipped**
- **Jumps:** type chips (no Euler on segment 0), segment clusters, combo physics footnote, auto-`1Eu` on `+` when connector required (`jump-combo-connector-test`)
- **Notes:** draft-first Add note dialog (Cancel | Add), +3s default span, rink-linked notes use full element duration, empty clips styled like paths, chapter-parity edit menu, scroll-into-view after Add (`note-create-test`)
- **Path draw:** contextual Draw/Edit/Cancel on Edit tab (bar button kept), HUD “Drawing” vs “Editing”, metrics footnote
- **Placement:** blank-ice **Place element…** → Roster tab + rink pin; Esc clears pin; anchor consumed on place; path draw clears anchor

**Guarantee** — `uv run python scripts/ci_gate.py` green (commits `2bafa49` … `233a54b`).

**Next** — Manual rink/timeline smoke on real program; Rinkside scaffold (Current Goal #6).

## 2026-07-22 — Quicksilver liquid metal pass

**Why** — Prism landed; Quicksilver still read flat/solid (frost + weak contrast).

**What shipped**
- Liquid metal sheen: hot pool + counter-reflection + cylindrical band (header/body)
- Metal pane-body specular + rim; `overlay` blend in dark; backdrop-filter off when `blur: 0`
- Quicksilver preset: opaque steel plate (pane 0.3/0.4), zero blur, stronger specular

**Guarantee** — `showcase-presets-test` + `ci_gate` green; Prism unchanged.

## 2026-07-22 — Static tier-anchored showcase sheen

**Why** — Pointer/ambient-driven gradients felt busy; Prism light invisible; Quicksilver panes still frosted.

**What shipped**
- Gradients anchored per tier (header top-right, body bottom-right, chrome left) — no `--material-pointer-*` in sheen
- Prism: pointer/ambient off; spectral sheen in **light** (chrome + pane body) and calmer static dark
- Quicksilver: blur 5, lower saturation, higher pane opacity, brushed steel pane-body layer

**Guarantee** — `showcase-presets-test` + `ci_gate` green.

## 2026-07-22 — Showcase gradient tuning (Prism + Quicksilver dark)

**Why** — Visual sign-off: Prism dark read as purple tint (not iridescent); Quicksilver metal was banded/jagged.

**What shipped**
- `gradientStrategies`: dark iridescent chrome uses spectral-first hsla stops + `screen` blend; metal uses pointer-tracked radial pool + smooth bell sweep (restored `darkBand`); wider liquid specular for metal
- `materialShell.css` + pipeline: per-tier `--material-*-sheen-blend` token
- Showcase preset rebalance: Prism ↑chromaPeak/ambient; Quicksilver ↓hardness/grain/stops

**Guarantee** — `showcase-presets-test` asserts prism dark spectral + quicksilver radial; `ci_gate` green; Ice default light unchanged (`gradient.kind: none`).

## 2026-07-22 — Material v2 shell lighting (schema v2 frozen)

**Why** — Third material pass: final architecture — tier model, compositor pipeline, shell CSS, extensible gradient strategies. Chroma owns program; material owns studio frame.

**What shipped**
- `materialTiers`, `materialTokenSchema` (v2), `materialSurfaces` registry, `gradientStrategies`, `materialPipeline` compositor
- Per-tier tokens: `--material-{tier}-{sheen|specular|rim}` + legacy v1 aliases
- `materialShell.css` — sole consumer of lighting tokens; components use shell classes only
- Wired: FloatingPane header/body, TopBar, design bar, context tabs, timeline gutter, overlays, accent chips
- Specular/rim/grain emitted from prefs; mode profiles (light refined / dark dramatic)
- Showcase presets rebalanced (calmer Prism chroma); CI: schema, layers, token-guard tests
- Docs: `MATERIAL_LAYER.md` v2 contract + freeze banner; `MATERIAL_ACCEPTANCE.md` updated

**Guarantee** — `uv run python scripts/ci_gate.py` passes; Default/Ice parity unchanged.

**Next** — Manual screenshot sign-off per `MATERIAL_ACCEPTANCE.md`; Rinkside scaffold.

## 2026-07-22 — Material layer (Steps 1–8)

**Why** — Split theme into `{ chroma, material }`, class-keyed tokens, tiered Appearance panel, user theme save/load, dev material presets.

**What shipped**
- `Material` + `ChromaDerive` types; v3 localStorage migration from v2
- `emitMaterialTokens()` + legacy `--glass-*` aliases; `--material-pane-radius`, track clip + progress-fill vars
- Coach Appearance: shorter panel (glass steppers behind “Theme developer”), Save appearance, My appearances, Window corners
- Dev: material presets (Default / Liquid metal / Iridescent), Export/Import JSON, material tuning
- `FloatingPane` resize grip: neutral color + radius tracks window corners
- `materialRuntime.ts` pointer/ambient loops (default off); grain utility (default off)
- Tests: `user-theme-test`, `surface-class-test`, `material-snapshot-test`; docs `APPEARANCE_PANEL.md`, `MATERIAL_LAYER.md`, `MATERIAL_ACCEPTANCE.md`

**Guarantee** — `uv run python scripts/ci_gate.py` passes; `theme-parity-test` unchanged for Default material.

**Next** — Manual screenshot sign-off per `MATERIAL_ACCEPTANCE.md`; Rinkside scaffold.

## North Star
- Declarative program document is the standard; coach-to-coach = `.edges` opened in EDGES. TypeScript runtime in browser; Python reference + CI parity only.

## Current Goal
**Highest-leverage Studio sequence (user-locked):**
1. ~~**Finish Bézier primitive**~~ — shipped
2. ~~**Physics metadata → placement hints**~~ — shipped
3. ~~**Governance gate before any import**~~ — shipped (`provenance.consent`, v1 attestation gate)
4. ~~**Optimizer-in-UI**~~ — shipped
5. ~~**Music pipeline (desktop)**~~ — M1–M4 shipped; M5 swap deferred
6. **Rinkside** — not started (next major surface)

| Music phase | Status |
|-------------|--------|
| M1 Import | Shipped |
| M2 Playback | Shipped |
| M3 Analysis | Shipped |
| M4 Timeline | Shipped |
| M5 Swap | Deferred |

## Ideas / Backlog

- **Store refactor WP-01** — Phase 3 + P1 fixes shipped. Open P2 in `docs/WP01_KNOWN_ISSUES.md`.
- **Format foundation WP-02** — **shipped** (see `docs/WP02_REPORT.md`).
- **Per-preset glass overrides** — dark/light glass bundles beyond border lock
- **Responsive pane layout (stretch)** — intra-pane reflow via `@container` + optional wide layouts. `docs/STUDIO_CHROME.md` § Stretch goals.
- **Replace mode: rink highlight** — dashed/glow on target marker + timeline row while `builderReplaceTargetId` armed (deferred).
- **Control tokens Phase 4** — CI grep for new literal heights. See `docs/DESIGN_CONTROLS.md` § Deferred.
- **Docs drift** — `COLOR_TOKENS.md` still references annotations for playhead/scrub in places; playhead + scrub chrome now follow UI accent.
- **shadowStrength knob** — optional light-mode shadow intensity (deferred after bug scan)
- **UI font scale** — global density control (timeline, protocol, design bar); today fixed ~9–13px
- Docked pane defaults (incremental on floating panes — no grid rewrite)
- **Pane fit-to-content** — explicit Fit action; see `layout.ts` snap helpers as foundation
- PWA service worker (offline rinkside)
- Body-channel timeline lane
- Profile `extends` inheritance
- Hosting / Netlify (deferred; `netlify.toml` present)
- Program `meta.notes` field in Athlete or header UI
- Annotation authoring (roles + anchor + body + mediaRef)
- **Ice coverage / stretch** — v1 heatmap + v3a constraints shipped; v2 lasso + v3b optimizer placement filed
- **Age groups & PCS presets** — domestic ladders pass; see `docs/AGE_GROUPS_AND_PCS.md`
- **Edit path mode (PLAN §9 E1–E6)** — partial via draw-session edit; full dedicated mode not built
- **Coach export projection** — visual handoff artifact (rink + timeline + cues); `.edges` data exchange works
- **Pairs / ice dance Studio enablement** — pairs profiles exist; UI still "coming soon"

## 2026-07-22 — WP-02 complete: format foundation (inc 6–7)

**Why** — Close WP-02 with degradation UX and end-to-end round-trip proof + written report.

**What shipped**
- `packageNotice` store + top-bar warning for newer-than-app `formatVersion`
- `format-roundtrip-test.ts` / `format_roundtrip_test.py` — full migration + 0.5 preserve matrix
- `meta.notes?` added to TS types (round-trip only; UI deferred)
- `docs/WP02_REPORT.md` — tradeoffs, UUID timing, migration table, athlete handoff, notes findings
- `docs/PACKAGE.md` updated for WP-02 zip layout

**Guarantee** — `uv run python scripts/ci_gate.py` passes.

**Next** — Rinkside scaffold; storage adapter package; WP-01 P2 debt as needed.

## 2026-07-22 — WP-02 inc 5: athlete.json coach handoff

**Why** — Athlete roster + consent must survive `.edges` export for faithful coach-to-coach transmission.

**What shipped**
- Optional `athlete.json` in zip + `manifest.athlete` summary
- `program.meta.athleteId` / `meta.skater` stamped on pack
- Open always replaces local profile when bundled; Share **Include athlete** pill (default off)
- Python parity; tests `athlete-pack-test` (TS + Python)

**Guarantee** — `uv run python scripts/ci_gate.py` passes.

**Next** — WP-02 inc 6: packageNotice banner for newer formatVersion.

## 2026-07-22 — WP-02 inc 3–4: manifest mirrors + identity fields

**Why** — Vault listing needs cheap manifest metadata; anonymous provenance for future accounts.

**What shipped**
- `buildManifest.ts` — `manifestProgramSummary`, `buildManifestFromProgram` (title, skater, season, documentId, athleteId mirrors)
- `localAuthor.ts` / `local_author.py` — `local:{installId}` for `createdBy` / `lastModifiedBy`
- Manifest `writerAppVersion` from version SOT; Share re-export preserves `createdBy`
- `package.schema.json` updated (additive under packageVersion 1.0)
- Tests: `manifest-mirror-test`, `manifest-identity-test` (TS + Python)

**Guarantee** — `uv run python scripts/ci_gate.py` passes.

**Next** — WP-02 inc 5: `athlete.json` embed + open import + Share pill.

## 2026-07-22 — WP-01 P1 fixes + bug inventory

**Why** — Post–Phase 3 scan found undo/clear/selection edge cases; Rinkside seam needed explicit documentation.

**What shipped**
- `docs/WP01_KNOWN_ISSUES.md` — P1/P2 inventory (P1 marked fixed)
- `document/ARCHITECTURE.md` — **Rinkside read seam** section; export inventory matches Phase 3
- **P1-1** `studioSession` undo/redo: `cancelPathDrawSession()` when draw active (not bare `clearPathDrawState`)
- **P1-2** undo/redo clear `selectedId`, `movementSelect`, `selectedAnnotationId`
- **P1-3** `clearIce` / `clearProgram` call `clearMovementSelection()`
- Tests: `studio-session-test.ts`; `event-store-test.ts` extended; wired in `ci_gate.py`

**Guarantee** — `uv run python scripts/ci_gate.py` passes.

**Next** — P2 items in `docs/WP01_KNOWN_ISSUES.md`; Rinkside scaffold (subscribe `program` + `read.ts` helpers).

## 2026-07-22 — WP-01 Phase 3: event store + read/mutations barrels

**Why** — Finish store refactor: event CRUD out of the barrel; give Rinkside a mutation-free read path.

**What shipped**
- `document/domains/eventStore.ts` — update/delete, timeline move, clear ice/program, protocol restore
- `document/studioSession.ts` — undo/redo UI clears, deselectAll, createNewProgram, canvas zoom on package load
- `document/mutations.ts` — mutation barrel for domain write APIs
- `document/read.ts` — pure `ProgramDocument` projections (R4-compliant, no store imports)
- `store.ts` **~479 → 155 lines** — re-exports only
- Tests: `event-store-test.ts`, `document-read-test.ts`

**Guarantee** — `uv run python scripts/ci_gate.py` passes; all component imports still `from '$lib/store'`.

**Next** — Optional: migrate internal domain imports to `document/mutations` / `document/read`; Rinkside surface.

## 2026-07-22 — WP-01 Phase 2 steps 8–9: path draw + sequence compile

**Why** — Finish Phase 2 domain extractions; shrink `store.ts` while keeping `$lib/store` imports unchanged.

**What shipped**
- `document/domains/pathDrawStore.ts` — draw session, cancel/save, placement-arm hook, `clearPathDrawState` for undo/load
- `document/domains/sequenceCompileStore.ts` — StSq/ChSq compile, add-to-container, refresh helpers
- R1 allowlist tightened to `core.ts` only (`pathDrawStore` uses `updateProgram` spine)
- Tests: `path-draw-store-test.ts`, `sequence-compile-store-test.ts`
- `store.ts` **824 → ~490 lines** (~58% down from pre-refactor ~1,965)

**Guarantee** — `uv run python scripts/ci_gate.py` passes; component imports still `from '$lib/store'`.

**Next** — Phase 3: `document/read.ts` + `document/mutations.ts`; event CRUD slice still in barrel.

## 2026-07-22 — WP-01 Phase 2 step 7: placement extraction

**Why:** Move placement ghost, builder preview/replace, footnote notices, and rink place/commit off `store.ts`.

**What shipped:**
- `document/domains/placementStore.ts` — full placement domain (merged `placementNoticeStore`)
- `registerPlacementArmHook` — store wires path-draw cancel on arm placement
- `store.ts` — re-exports; `moveEventStart` uses `flashTimelineNotice` from placement domain
- `placement-store-test.ts` wired into CI

**Guarantee:** CI passes; component imports unchanged.

**Next:** Phase 2 step 8 — path draw session.

## 2026-07-22 — WP-01 Phase 2 step 6: annotation extraction

**Why:** Move Notes-track CRUD off `store.ts`; keep selection/menu coupling in domain imports.

**What shipped:**
- `document/domains/annotationStore.ts` — `addAnnotation`, `updateAnnotation`, `deleteAnnotation`
- `store.ts` — re-exports only
- `annotation-store-test.ts` wired into CI

**Guarantee:** CI passes; component imports unchanged.

**Next:** Phase 2 step 7 — placement ghost + builder preview.

## 2026-07-22 — WP-01 Phase 2 step 5: music + transport extraction

**Why:** Isolate music attach/clear, playback URL, and transport playhead from `store.ts`; route package-load audio side effects through domain modules.

**What shipped:**
- `document/domains/musicStore.ts` — `audioUrl`, `musicNotice`, `attachMusic`, `clearMusic`, `getLoadedAudioBytes`, `getLoadedAudioMime`, package-load effect
- `document/domains/transportStore.ts` — `isPlaying` added; package-load resets playhead + playing
- `store.ts` — re-exports; package-load effect in store now only resets `canvasZoom`
- `shareExport.ts` — imports audio helpers from `musicStore`
- `music-transport-store-test.ts` wired into CI

**Guarantee:** CI passes; component imports unchanged.

**Next:** Phase 2 step 6 — annotations.

## 2026-07-22 — WP-01 Phase 2 step 4: clipboard extraction

**Why:** Move copy/paste/duplicate off `store.ts`; share ice-coverage sync and placement notice helpers across domains without importing the store barrel.

**What shipped:**
- `document/domains/clipboardStore.ts` — `eventClipboard`, `pasteRinkAnchor`, `copyEvent`, `pasteEvent`, `duplicateEvent`
- `document/domains/placementNoticeStore.ts` — `placementNotice`, `flashPlacementNotice` stub
- `studio/syncProgramIceCoverage.ts` — shared analytics refresh helper
- `store.ts` — re-exports; internal callers use shared helpers
- `clipboard-store-test.ts` wired into CI

**Guarantee:** CI passes; component imports unchanged.

**Next:** Phase 2 step 5 — music + transport (`audioUrl`, `isPlaying`, `attachMusic`, …).

## 2026-07-22 — WP-01 Phase 2 step 3: context menu extraction

**Why:** Isolate right-click menu state and open helpers; split selection + paste-anchor stubs so domain modules never import the store barrel.

**What shipped:**
- `document/domains/contextMenuStore.ts` — `rinkMenu`, `chapterMenu`, `annotationMenu`, `open*Menu`, `closeContextMenus`
- `document/domains/selectionStore.ts` — `selectedId`, `selectedMovementIds`, `selectedAnnotationId` + UI reset
- `document/domains/clipboardStore.ts` — `pasteRinkAnchor` stub (full clipboard in step 4)
- `store.ts` — re-exports; undo/redo/deselectAll call `closeContextMenus`
- `context-menu-store-test.ts` wired into CI

**Guarantee:** CI passes; component imports unchanged.

**Next:** Phase 2 step 4 — clipboard (`eventClipboard`, copy/paste/duplicate).

## 2026-07-22 — WP-01 Phase 2 step 2: chapter domain extraction

**Why:** Move chapter filter UI + chapter CRUD off `store.ts`; stub `currentTime` in `transportStore` so chapter code does not import the store barrel.

**What shipped:**
- `document/domains/chapterUiStore.ts` — `activeChapterId`, `activeChapter`, chapter CRUD, create dialog, UI reset on package load
- `document/domains/transportStore.ts` — `currentTime` writable (transport domain grows in step 5)
- `store.ts` — re-exports; `nextInsertSec` still composes `activeChapter` + `currentTime`
- `chapter-ui-store-test.ts` wired into CI

**Guarantee:** `uv run python scripts/ci_gate.py` passes; component imports unchanged.

**Next:** Phase 2 step 3 — context menus (`rinkMenu`, `chapterMenu`, `annotationMenu`).

## 2026-07-21 — WP-01 Phase 2 step 1: athlete domain extraction

**Why:** First low-risk domain move from `store.ts` — local athlete profile + roster, no document I/O.

**What shipped:**
- `document/domains/athleteStore.ts` — `athleteProfile`, `glideSpeedMps`, roster toggles, `ensureAthleteProfile`, `syncProgramCategoryFromAthlete`
- `store.ts` — re-exports only; internal use of `athleteProfile` / `glideSpeedMps` for ice coverage + placement
- `athlete-store-test.ts` wired into CI

**Guarantee:** `uv run python scripts/ci_gate.py` passes; component imports unchanged.

**Next:** Phase 2 step 2 — chapters (`activeChapterId`, chapter CRUD).

## 2026-07-21 — WP-01 Phase 1: document core spine + persistence routing

**Why:** Extract the mutation spine from `store.ts` without changing component import paths; centralize open/boot/checkpoint/version I/O behind `documentStorage`.

**What shipped:**
- `document/core.ts` — `program`/`loaded` writables, `updateProgram`, `setPackage`, `restoreProgramVersion`, undo/redo program slice, package-load effect registry
- `document/lifecycle.ts` — `bootFromWorkspace`, `openEdgesFile`, `openSampleProgram`, `checkpointCurrentProgram`
- `store.ts` — re-exports core; `registerUiReset` replaces inline `resetStudioUiState`; music/new-program paths use `documentStorage`
- `App.svelte` — boot/open/sample via lifecycle + `documentStorage.initAutosave`
- `VersionHistoryPanel.svelte` — version list/load via `documentStorage`
- `shareExport.ts` — export pack via `documentStorage`
- CI R1 rule — `program.set/update` allowlist: `core.ts` + temporary `store.ts` (path-draw)

**Guarantee:** `uv run python scripts/ci_gate.py` passes; component imports unchanged (`$lib/store` barrel).

**Next:** Phase 2 domain extraction per `docs/STORE_REFACTOR.md` steps 1–5 (athlete → chapters → menus → clipboard → music).

## 2026-07-21 — WP-01 Phase 0: document package prep

**Why:** Before extracting `store.ts`, need inventory, persistence map, reset-registry design, storage scaffold, prep tests, and CI boundary scan — behaviour unchanged.

**What shipped:**
- `app/src/lib/document/ARCHITECTURE.md` — discipline charter (R1–R7), full export inventory, persistence call-site map, reset registry mapping
- `document/resetRegistry.ts` — `registerUiReset` / `runUiResets` API (not wired to store yet)
- `document/storage/types.ts` + `browser.ts` — `DocumentStorage` interface + delegate to `documentAutosave` / `edges` (call sites still legacy)
- Prep tests: `document-spine-test`, `document-set-package-test`, `document-storage-delegate-test`, `reset-registry-test`
- `scripts/scan_document_modularity.py` wired into `ci_gate.py`
- Exported `WORKING_DEBOUNCE_MS` / `VERSION_DEBOUNCE_MS` from `documentAutosave.ts` for seam parity

**Guarantee:** `uv run python scripts/ci_gate.py` green; Studio behaviour unchanged (no production routing yet).

**Next:** Phase 1 commit 1 — extract `document/core.ts` spine; wire reset registry into `setPackage`.

## 2026-07-21 — Palette tuning round

**Why:** Curate existing palettes for light+dark separation; fix Tangerine contrast character; add Catppuccin.

**What shipped:**
- **Tangerine** — warm orange UI (`tint`/`chrome`/`warn`); cool teal `elements` + `path`; grey notes. Contrast palette.
- **Wine dark** — brighter plum `elements` `#dcb0d8` off wine surface; light unchanged.
- **Frost dark** — brighter `elements` `#58a8e0` for jump markers on calm ice.
- **Catppuccin** — Latte/Mocha published hexes; `darkSystem` for Mocha warn/success; Community group.
- Theme chips regrouped: Default / Shipped / Faithful / Adventurous / Community.
- `theme-derivation-test` — all presets both modes: ink/ice, anchor separation, dark jump/ice-surface.

**Guarantee:** `ci_gate.py` green.

## 2026-07-21 — Status sweep + doc reconciliation

**Why:** `progress.md` patchy; pillar docs (`PLAN`, `ARCHITECTURE`, `GOVERNANCE`) lagged shipped Studio work.

**What shipped (docs only):**
- Reconciled pillar docs to match code: governance v1 shipped, Studio sequence items 1–5 complete, Svelte + TS engine chosen, dark-mode foundation live
- `progress.md` hygiene: merged duplicate backlog, fixed orphaned anchors-v4 journal fragment, checked off steps roster gating

**Guarantee:** `uv run python scripts/ci_gate.py` green (verified 2026-07-21).

**Next:** Rinkside design brief; coach export projection; edit-path mode spec (E1–E6).

## 2026-07-20 — Tangerine shipped preset

**Why:** Requested warm light palette with pure red UI tint and elements.

**What shipped:** `tangerine` in `THEME_SHIPPED_PRESETS` — peach ice surface, `#ff0000` tint + elements, `#ff6a00` blade path, `#e60000` chrome; dark bundle for mode toggle.

**Guarantee:** `theme-derivation-test` contrast OK; studio-theme-test applies preset.

## 2026-07-20 — Theme bug fixes (parity, prefs, shipped dark)

**Why:** Bug scan surfaced static/runtime ice-depth drift, prefs reload gaps, mode-toggle data loss, and half-applied dark on Frost/Ember/Slate.

**What shipped:**
- `theme:build` + baseline use Ice `iceDepth: 0.8`; `parseStoredPrefs` preset-aware derive defaults
- `reconcilePresetId` on load + every prefs save; mode toggle preserves derive and only swaps anchors when bundle still matches
- `darkAnchors` for Frost, Ember, Slate; pane glow control hidden unless dark or elevation = Glow

**Guarantee:** `ci_gate.py` green; studio-theme-test covers derive preservation, stale presetId, frost dark toggle.

**Next:** `shadowStrength` if light shadows need tuning; per-preset glass overrides.

## 2026-07-20 — Unified preset + mode toggle (retire ·night chips)

**Why:** Visual review done; `*-night` chips duplicated palettes — one chip + Light/Dark is the target UX.

**What shipped:**
- `darkAnchors` on Ice + all 6 proposal presets; `setStudioThemeMode` swaps bundle + locked dark glass/derive
- Retired `dark-proof` and `*-night` chips; legacy ids redirect (`dark-proof` → Ice dark)
- Preset chip stays highlighted when toggling mode on the same palette

**Guarantee:** `ci_gate.py` green; studio-theme-test covers Nocturne toggle + legacy redirect.

**Next:** Production dark palettes for Frost/Ember/Slate; per-preset glass overrides when needed.

## 2026-07-20 — Dark-mode refinement (ice identity + night presets)

**Why:** First dark proof read "AI dashboard" — rink ice matched chrome teal; adventurous presets had no dark companions.

**What shipped:**
- **Mode-aware ice surfaces** — dark `deriveSurfaces` lifts ice L, reduces chroma vs chrome; darker `canvasVoid`; warmer frost ladder (`slateKiss` 0.22 in dark `derivePalette`)
- **Glow restraint** — pane glow alpha −20%, blur radii tightened (18px / 24px / 30px)
- **Refined `anchors.dark.json`** — slate-warm surface `#182230`, muted chrome `#2a9a92` vs path `#36ada3`
- **Night presets** — `glacier-night` … `nocturne-night` in `paletteProposalDark.ts`; appear in Faithful/Adventurous chip rows
- Tests: night preset WCAG + ice ≠ chrome; `nocturne-night` in studio-theme-test

**Guarantee:** `ci_gate.py` green; light Ice parity unchanged.

**Next:** Visual pass on Nocturne · night vs light Nocturne + dark toggle; tune `iceDepth` default if rink still too flat.

## 2026-07-20 — Dark-mode foundation (mode axis + scrim derivation)

**Why:** Derivation baked `rgba(255,255,255,…)` into glass/surfaces/shadows — blocking dark mode and washing warm palettes (Sencha/Ember veils).

**What shipped:**
- `docs/DARK_MODE_PLAN.md` (replaces stale `DARK_MODE.md`); `ThemeMode` + `ThemeDeriveConfig` threaded through `deriveThemeSpec` → `buildTheme` → `studioTheme` prefs v2
- Palette-derived scrim (`scrim.ts`): `deriveScrimBase`, `scrimRgba`; no white rgba in `deriveGlass` / `buildChromeTokens`
- `buildElevationTokens`: shadow (light) vs border/glow (dark); `elevationStyle: auto`
- Advanced Appearance controls (collapsed): mode, veil strength, ice depth, elevation
- `anchors.dark.json` + **Dark (proof)** preset; contrast-aware progress ring in `colors.ts`
- 4 CSS literals → tokens (`--surface-knob`, `--icon-chevron`, `--surface-input-strong`, `--surface-marker`)
- `color-literals-guard` extended to `app.css` + `lib/` (12/50 — theme derivation only)
- Re-synced `theme-baseline.json` (187 css vars)

**Dark proof contrast (derivation test):**

| Preset / check | ink/ice | edge/ice | notes |
|----------------|---------|----------|-------|
| Ice + 9 light presets | ≥4.5 | ≥3 | pass |
| 6 palette proposals | ≥4.5 | ≥3 | pass |
| dark-proof | ≥4.5 | ≥3 | pass; glow elevation; jump/ice-surface ≥3 |

**Guarantee:** `ci_gate.py` green; light Ice parity via `theme-parity-test`; `fail` ← warn picker preserved in dark mode.

**Next:** Full Studio visual pass on dark-proof; tune `iceDepth` / glow intensity; production dark palettes deferred.

## 2026-07-20 — Timeline lane order (music-first)

**Why:** Choreographers scan music → structure → notes → elements → movement → expression top-down.

**What shipped:** `TrackTimeline` stack reordered (below ruler): **Music → Chapters → Notes → Elements → Movement → Expression**.

**Guarantee:** display-only; lane ids and clip logic unchanged.

## 2026-07-20 — Chrome wiring + Studio bug sweep + pane tabs

**Why:** Theme audit surfaced unwired chrome, P0 logic regressions, and Context/Design tab controls stopped responding after pane focus/drag changes.

**What shipped:**

*Chrome / theme*
- Switches: off = neutral tokens, on = good derivative (`app.css`)
- `status-info` → chrome accent; program warnings → warn tokens; roster “known” → good tokens
- Playhead + scrub time pill → UI accent; scrub handle ticks → accent RGB
- Menus/popovers → `--glass-blur` / `--glass-saturation`; chapter Add + consent grant → affirm/secondary buttons
- `buildFromPrefs`: `error` stays fixed red (Delete); `fail` follows warn picker
- Theme save flush on `beforeunload`; waveform lane repaints on `studioTheme` change
- Static CSS literals → theme vars (design controls, snap guides, rink crosshairs)
- Re-baselined `theme-baseline.json`

*Logic fixes*
- Chapter edge drag at zoom: `laneViewportEl()` not `.lane-content`
- Path draw cancel restores all touched owners (`savedByEventId` on session)
- Cross-lane gap warnings: `sameLaneNeighbor()` only
- Enter on clip opens context menu at clip rect
- Movement multi-select highlight → `--track-steps`

*Pane tab regression*
- `FloatingPane`: removed `onmousedowncapture` on pane root; body-only bubble `mousedown` for focus
- Expanded drag-exclude selectors (tabs, bars, segment controls, filters)
- `.design-tab-main` → `flex: 1 1 0` + `overflow: auto` so tab bodies receive clicks and scroll
- Design tab bar: horizontal scroll; `bar-end` no longer squeezes tab buttons

*Tests / CI*
- `path-draw-cancel-test.ts`, cross-lane case in `path-time-conflict-test.ts`, `studio-theme-test.ts` (error ≠ warn)
- `timeline-zoom-test.ts` chapter-edge case

**Guarantee:** `ci_gate.py` green; `npm run check` 0 errors; Context + Design tabs clickable again.

**Next:** Manual smoke Blade path / Annotations lanes. *(Dark-mode foundation shipped same day — see entries below.)*

## 2026-07-20 — Anchors v4 (program + chrome split)

**Why:** `accent` tinted frost + UI + elements lane; `fail` duplicated annotations.

**What shipped:**
- Anchors v4: **program** (`surface`, `ink`, `slate`, `elements`, `path`, `annotations`) + **chrome** (`chrome`)
- Frost palette from ice+slate only; chrome drives tabs/hovers/`--accent` CSS
- Elements lane + jump semantics from `elements` picker; `--fail` fixed system red
- Appearance UI grouped: **Program** | **Studio chrome** (glass under chrome)
- localStorage migrates legacy `accent` → `chrome` + derived `elements`

**Guarantee:** `ci_gate.py` green.

## 2026-07-20 — Appearance UI polish (Config)

**Why:** Phase 4b panel was nested mid-config with non-standard controls.

**What shipped:**
- Appearance pinned to bottom of Config tab (full-width `CollapsibleSection`, like Protocol lower sections)
- Preset chips: Ice, Frost, Ember, Slate — shipped default labeled **Ice**
- Glass: blur + saturation steppers; opacity steppers two-per-row; link toggles for pane/chrome
- `--glass-blur` / `--glass-saturation` wired to `FloatingPane` + top bar
- Reset uses `btn-secondary` → "Reset to Ice"

**Guarantee:** `ci_gate.py` green.

## 2026-07-20 — Color Phase 4b: Appearance UI + runtime theme

**Why:** Coaches need to tweak the six program colors and glass without editing JSON.

**What shipped:**
- `studioTheme.ts` — localStorage prefs (`edges.studio.theme.v1`), debounced apply, reset
- `applyTheme.ts` — runtime CSS var injection on `:root`
- `ThemeAppearanceSection.svelte` — 6 color pickers + 5 glass sliders + reset
- Config tab → **Appearance** collapsible in `AthletePane` (custom badge when overridden)
- `TrackTimeline` subscribes to `studioTheme` for live lane/clip preview
- `studio-theme-test.ts` in `ci_gate.py`

**Guarantee:** `ci_gate.py` green; `npm run check` 0 errors.

**Next:** Manual smoke on Blade path / Annotations; Phase 5 dark mode.

## 2026-07-20 — Color Option D wired (anchors v3)

**Why:** Lock six-picker model — blade + annotation derivation families.

**What shipped:**
- `anchors.default.json` v3 — `surface`, `ink`, `accent`, `slate`, `path`, `annotations` only
- `deriveBladeFamily()` / `deriveAnnotationFamily()` in `deriveTheme.ts`
- `buildTheme.ts` reads derived families; CSS aliases unchanged (`--accent-teal`, etc.)
- Re-baselined `theme-baseline.json`; `sync-theme-baseline.ts` now syncs anchors

**Parity vs old nine-anchor shipped:** path exact; depth Δ1.4; steps lane Δ1.4; notes Δ9.5; chapters Δ4.2 RGB.

**Guarantee:** `ci_gate.py` green.

**Next:** Phase 4b — runtime theme + Appearance UI (6 pickers + glass).

## 2026-07-20 — Same-hue gradation rule

**Why:** Steps lane still looked lime-green while path was cyan — old derivations used ~60–90° hue jumps to preserve legacy hexes.

**What shipped:** `gradateOklch()` — family tokens change L/C only. Blade steps → `#00a590` (teal sibling of path). Chapters → `#8d3d33` (burgundy off annotations; purple dropped). CI asserts hue drift &lt; 4° within families.

**Next:** Phase 4b Appearance UI.

## 2026-07-20 — Color Phase 4a: anchor audit

**Why:** Nine anchors include `teal`/`depth` that act as a path-draw accent pair, not palette rungs — consolidate before Appearance pickers.

**What shipped:**
- [`docs/ANCHOR_AUDIT.md`](docs/ANCHOR_AUDIT.md) — usage matrix, token counts, naming debt
- `app/scripts/compare-anchor-options.ts` — measures consolidation options

**Result:** **Option D locked** — 6 coach pickers. Two derivation families: **blade** and **annotations**.

## 2026-07-20 — Color Phase 3: OKLCH derivation

**Why:** Palette ladder and lane colors were hand-maintained duplicates of anchors; user OK with refreshed hues from derivation.

**What shipped:**
- `oklch.ts` — hex ↔ OKLCH, mix, adjust, WCAG contrast
- `deriveTheme.ts` — palette ladder (surface→accent), surfaces, ink edge, lane colors, progress fills, rink boards
- `anchors.default.json` v2 — anchors + lane layout only (no explicit palette/surfaces)
- `theme-derivation-test.ts` — roundtrip, contrast (ink/ice ≥4.5), lane validity; in `ci_gate.py`
- Re-baselined `theme-baseline.json`; example lane shifts: elements `#4195c7`, notes `#e76252`

**Guarantee:** `ci_gate.py` green; tweak anchors → whole ladder moves.

**Next:** Phase 4 coach anchor pickers, or Phase 5 dark mode.

## 2026-07-20 — Color Phase 2d: builders + literal guard enforce

**Why:** Dense builder/protocol panels and scattered chrome still hardcoded frost/accent/coral literals; guard needed a fail threshold.

**What shipped:**
- Builder chrome tokens: input overlays, neutral rows, sage/coral/teal chips, popover shadows, waveform canvas reads `themeColor()`
- Migrated ElementBuilder, ExpressionBuilder, ProtocolPanel, OptimizerAdvisor, PathDrawHud, MusicBeatPanel, ProgramMap, MusicWaveformLane, +27 files via bulk pass
- `color-literals-guard.ts` now **fails CI above 50** literals; `sync-theme-baseline.ts` helper
- 179 CSS vars in generated theme

**Guarantee:** component color literals **580 → 0**; `ci_gate.py` green.

**Next:** Phase 3 — OKLCH derivation formulas + `theme-derivation-test.ts`.

## 2026-07-20 — Color Phase 2b–2c: status + semantic lane tokens

**Why:** Status ambers/reds and rink/path blues were still hardcoded outside the token pipeline.

**What shipped:**
- Status chrome: `--surface-warn`, `--border-warn`, `--status-error-hover`, `--surface-success`, …
- Semantic lane: `--surface-path-clip`, `--fill-accent-medium`, `--glow-teal`, `--surface-notes-lane`, …
- Wired App placement hints, OptimizerAdvisor, PathDrawHud, ProgramMap, TrackTimeline path/notes, grids, waveform
- BuilderPane tab chrome (start of 2d)

**Guarantee:** literals ~304 → ~240; `ci_gate.py` green.

**Next:** Phase 2d — ElementBuilder, ExpressionBuilder, ProtocolPanel.

## 2026-07-20 — Color Phase 2a: chrome tokens

**Why:** Frost/accent/shadow literals duplicated across menus, timeline, and global form controls.

**What shipped:**
- Chrome tokens in `buildTheme.ts` (`--border-frost`, `--hover-accent`, `--shadow-ink-*`, `--grid-*`, …)
- Migrated 8 chrome touchpoints + global `ui-select` / `.btn-secondary`
- Literal count ~580 → ~304 (report-only guard)

**Guarantee:** `ci_gate.py` green.

**Next:** Phase 2b — status colors in App, PathDrawHud, OptimizerAdvisor, etc.

## 2026-07-20 — Color token pipeline (Phase 0–1)

**Why:** Three parallel color sources (CSS, colors.ts, render-theme) drifted; anchor-based system needed for future coach theming.

**What shipped:**
- **`anchors.default.json`** + **`buildTheme.ts`** → `generated/theme.css` + `generated/theme.ts`
- **`theme-parity-test.ts`** vs `docs/theme-baseline.json`; **`color-literals-guard.ts`** (report-only)
- `app.css` imports generated theme; `colors.ts` re-exports; render-theme JSON regenerated
- **`COLOR_TOKENS.md`** rewritten as anchor/role spec; locked decisions D1–D8
- Status wiring: `--status-info`, `--status-success-text`, `--status-error` in menus/protocol

**Guarantee:** `npm run theme:build` + `theme-parity-test` + `ci_gate.py` green.

## 2026-07-20 — Timeline lane gridlines

**Why:** Coaches need subtle time alignment cues across lanes without cluttering the ruler.

**What shipped:**
- **`TimelineSecGrid.svelte`** — vertical lines mirroring `rulerTickPlan` tiers (10 s / 5 s / 1 s at full view; finer grain at high zoom)
- Wired into every lane except the ruler row; pointer-events off, tiered opacity

**Guarantee:** `npm run check` + `ci_gate.py` green.

## 2026-07-20 — Notes lane: clips, duration, menu fix

**Why:** Annotation menu froze after rink create; point-in-time tick markers were incongruent; notes had no span.

**What shipped:**
- **`anchor.durationSec`** — derive min 1s; default = linked element span; explicit override on End edit
- **Timeline** — notes render as coral `.clip` blocks (same label rules as other lanes)
- **`AnnotationContextMenu`** — chapter-style Start/End steppers; `recordHistory: false` on live edits; fail-safe close
- **Rink Add note…** — `stopPropagation` + close before opening note popover
- **Test** — `annotation-duration-test.ts` in `ci_gate.py`

**Guarantee:** `ci_gate.py` green.

## 2026-07-20 — Chapter create dialog

**Why:** Instant add gave no chance to set span; coaches need start at playhead with editable end before focusing a bracket.

**What shipped:**
- **`ChapterCreateDialog.svelte`** — modal: name (optional), start, end; `Enter`/`Escape`; start snapshotted at `+`
- **`openChapterCreateDialog` / `addChapter({ label?, startSec?, endSec? })`** — clamp on commit; auto-focus new chapter
- **Test** — `chapter-create-test.ts` + `resolveChapterLabel` in `chapters.ts`
- **Docs** — `CHAPTERS.md`, `STUDIO_CHROME.md`

**Guarantee:** `ci_gate.py` green.

## 2026-07-20 — Timeline zoom stepper + ruler tier remap

**Why:** Log slider felt orphaned in the ruler gutter; sub-second ticks too faint; zoom home should be `1×` full program.

**What shipped:**
- **`TimelineZoomControls`** — `−` / editable `×` readout / `+` stepper (multiplicative ±, manual entry any 0.25–32, double-click → `1×`); slider removed
- **`timelineView.ts`** — `formatZoomLevel`, `parseZoomLevel`, `stepTimelineZoomIn/Out`; `resetTimelineView()` → `1×`; contextual `rulerTickPlan` tier remap (10/5/1 s ↔ 1/0.5/0.1 s)
- **Ruler row** — dropped truncated “Time” label; stepper fills gutter
- **`docs/CHAPTERS.md`** — chapter create dialog spec (Start/End at `+`, post-create focus)
- **Tests/docs** — `timeline-zoom-test.ts`, `STUDIO_CHROME.md`, `PLAYBACK.md`

**Guarantee:** `npm run check` + `timeline-zoom-test` green.

## 2026-07-20 — Timeline clip labels + lane chrome (T2, T4)

**Why:** Zoomed-out movement clips showed ambiguous truncated numbers; colored lane left-edge ticks were noisy vs calm-ice identity.

**What shipped:**
- **`timelineClipLabels.ts`** — element/path/movement label rules; `visibleClipLabel()` = full label or empty (never a fragment)
- **Movement events** use `movementEventClipLabel()` (code / turn code / name); paths keep `{m} m · ~{s} s`
- **TrackTimeline** — width-gated labels; `title` retains full text on hover
- **T4** — removed `border-right: 2px solid var(--lane)` on row labels → neutral ice divider
- **Test** — `timeline-clip-labels-test.ts` in `ci_gate.py`; documented in `STUDIO_CHROME.md`

**Guarantee:** `npm run check` + clip-label test green.

## 2026-07-20 — Studio batch: replace handoff, control grammar, roster matrices

**Why:** Design pane replace flow, control-tier documentation, and Context roster grid regression from consistency sweep.

**What shipped:**
- **Replace handoff** — `builderReplaceTargetId`, Edit Replace → Builder tab, bar chip + Cancel, `builder-replace-handoff-test.ts`; bug-fix guards (sequence children, orphan target, roster clear)
- **`docs/DESIGN_CONTROLS.md`** — pane tiers, interaction grammar (stepper / footnote / inline satellites / action vocabulary), roster matrix rules, blast-radius policy
- **Control tokens Phases 2–3** — scoped glide/jump select heights; global `.switch` + switch tokens; literal `28px` → `var()` where safe
- **Context** — age `DecimalStepper`; custom glide speed inline stepper
- **Roster matrices** — `roster-matrix--narrow-label` / `--wide-label`; corner + row-head explicit widths (18px / 28px); fixed 3px gap (removed broken `width: 1%` + `cqi`)

**Guarantee:** `npm run check` + `ci_gate.py` green.

**Next:** timeline.

## 2026-07-20 — Roster matrix row-label gap fix

**Why:** JUMPS/SPINS known matrices showed row labels overlapping value cells, then over-wide gap after first fix.

**Root cause:** Consistency sweep replaced per-grid row-head widths with `width: 1%` on column 1; `table-layout: fixed` then gave empty `th.corner` an equal share of table width (≈33% on spin grids).

**What shipped:** Modifier classes on each grid; `th.corner` + `th.row-head` share `--roster-matrix-row-head-narrow` (18px) or `--wide` (28px); 3px `border-spacing`.

**Guarantee:** Visual accept at narrow Context pane width; `npm run check` green.

## 2026-07-20 — Control tokens Phase 3 (maintenance)

**Why:** Deduplicate switch CSS and literal `28px` before drift returns.

**What shipped:**
- **Switch tokens** in `app.css` (`--control-height-switch`, width/knob/inset/travel) + global `.switch` / `.switch-track` styles
- Removed duplicate switch blocks from `AthletePane.svelte` + `ProgramMenu.svelte`
- `UndoRedoButtons` + `ElementBuilder` `.plus-btn` → `var(--control-height-*)`
- `uiTokens.ts` exports `CONTROL_SWITCH`

**Note:** Program menu "Include music" checked state now matches Context switches (teal fill) — was slightly different forest/teal rgb.

**Guarantee:** `npm run check` green.

## 2026-07-20 — Control grammar + Tier A height fixes

**Why:** UI looks good but sizing is brittle; needed pane-tier documentation before broader token sweep.

**What shipped:**
- **`docs/DESIGN_CONTROLS.md`** — Phase 0 inventory (intentional / accidental / maintenance tags), pane tiers (Chrome / Design dense / Context form / Timeline), interaction grammar (stepper, footnote, inline satellites, action vocabulary), blast-radius policy
- **`STUDIO_CHROME.md` + `.cursor/rules/project.mdc`** — cross-refs to control grammar
- **Tier A fixes (scoped, no global select height):**
  - Context Config glide-speed row: `select` height matches adjacent `DecimalStepper`
  - Design Jumps builder: `.type-select` height matches stepper + plus button in same row

**Deferred:** global `.ui-select` height; top-bar segment unification; SWEEP Batch 2 one-height conformance.

**Guarantee:** `npm run check` green; visual check at 240 / 400 / 600px pane width recommended for glide + jumps rows.

## 2026-07-20 — Design pane bug fixes (replace guards, roster clear, ice coverage)

**Why:** Bug scan surfaced one high-severity data path and several low-lift hygiene issues.

**What shipped:**
- **H1 — sequence-child replace blocked** — `isSequenceLinkedChild` + `canArmBuilderReplace`; `applyBuilderToSelected` no-ops cross-type on linked children; strips sequence refs on legitimate cross-type replaces
- **M1 — roster apply clears replace** — `clearBuilderReplace()` after slot-legal apply in `RosterTab`
- **M4 — orphan replace target** — `program` subscription clears `builderReplaceTargetId` when target event absent
- **M7 — ice coverage narrow layout** — fixed `@container` selector (scoped `.zone-grid`, not `:global`)
- **M8 — duplicate coverage compute** — `ProtocolPanel` passes precomputed `coverage` into `IceCoverageSection`
- **L1** — status message "Replaced {code}" after successful replace
- **L3** — `designEditTitle` uses `expressionLabel()` for expressive events
- **L5** — `resetStudioUiState` explicitly calls `clearBuilderReplace()`
- **Tests** — child turn arm blocked; cross-type child no-op; orphan clear on program swap

**Deferred (higher blast radius):** M2 Clear vs cancel replace split; M3 Edit-tab silent cancel; M5 selection-change mid-replace; M6 Stage guard.

**Guarantee:** `builder-replace-handoff-test.ts` + `ci_gate.py` green.

## 2026-07-20 — Design pane bug scan (morning batch)

**Why:** Deep pass on today's Design pane work — Expression fix, ice-coverage move, Edit chrome, Replace handoff, replace bar chip/cancel — before moving on.

**Scope:** `BuilderPane`, `ElementEditor`, `ElementBuilder`, `ExpressionBuilder`, `PcsTab`, `RosterTab`, `ProtocolPanel`, `IceCoverageSection`, `store.ts` (`builderReplaceTargetId`, `applyBuilderToSelected`), `expressions.ts`, CI scripts.

**Guarantee:** Happy-path flows work; `npm run check` + `ci_gate.py` green. No critical crashes found in normal edit/build/replace. Existing tests: `expression-groups-test.ts`, `builder-replace-handoff-test.ts`.

### High — fix before relying on edge cases

| # | Issue | Where | Notes |
|---|--------|--------|--------|
| H1 | **Sequence-child cross-type replace corrupts linkage** | `store.ts` `applyBuilderToSelected` | Parent compiled StSq/ChSq is blocked, but **child turns** (`stepSequenceRef` / `choreoSequenceRef` set, `grammar.derived === false`) can still Replace. Spreads `...e` into new kind without clearing refs → orphan sequence membership. **Fix:** block replace when `stepSequenceRef` / `choreoSequenceRef` set, or strip refs + re-sync parent on cross-kind replace. |

### Medium — UX / state hygiene

| # | Issue | Where | Notes |
|---|--------|--------|--------|
| M1 | **Roster apply leaves replace armed** | `RosterTab.pickCode`, `BuilderPane.chooseTab` | Switching to Roster does not clear `builderReplaceTargetId`. Slot-legal chip apply calls `applyBuilderToSelected` but replace chip/footnote/armed Replace persist. **Fix:** `clearBuilderReplace()` on roster apply when armed, or clear on leaving builder tabs. |
| M2 | **Builder Clear disarms replace** | `ElementBuilder` / `ExpressionBuilder` `clearEntry` | Documented but heavy — Clear resets form **and** cancels handoff. Consider splitting "clear build" vs "cancel replace". |
| M3 | **Edit tab cancels replace silently** | `BuilderPane.chooseTab('edit')` | Intentional; easy to hit while checking metadata mid-flow. Cancel bar button is safer; Edit-tab cancel could require confirm or only clear when not armed from Edit. |
| M4 | **Orphan `builderReplaceTargetId`** | `BuilderPane` chip/footnote vs store | If target id missing from `doc.events` but store id remains, UI hides chip (needs `replaceTargetEvent`) but armed Replace may no-op. `deleteEvent` / `selectedId` subscription cover most paths; gap on exotic program mutations. **Fix:** derived store cleanup when target event absent. |
| M5 | **Selection change mid-replace loses builder input** | `BuilderPane` auto-edit `$effect`, `selectedId` subscription | Different selection clears replace and jumps to Edit — correct for selection model, punishing if accidental rink/timeline click. |
| M6 | **Stage during replace** | `ElementBuilder.stageElement` → `deselectAll()` | Stage deselects and clears replace with no guard. Low frequency if user is in replace flow. |
| M7 | **Ice coverage narrow layout** | `IceCoverageSection.svelte` `@container` | `:global(.zone-grid)` does not match Svelte-scoped class — 2-column fallback never applies in narrow Protocol pane. **Fix:** use unscoped `.zone-grid` inside `@container` block. |
| M8 | **Duplicate coverage compute** | `ProtocolPanel` + `IceCoverageSection` | `computeIceCoverage` runs twice for badge + body. Performance only. |

### Low — polish

| # | Issue | Where |
|---|--------|--------|
| L1 | Post-replace status says "Built {code}" not "Replaced" | `BuilderPane.onBuilt` |
| L2 | Replace chip truncates at 160px | `BuilderPane` `.replace-chip` |
| L3 | `designEditTitle` may show raw `expressionId` in chip/footnote | `designEdit.ts` — use `expressionLabel()` for expressive |
| L4 | Bar crowding on very narrow panes | `bar-controls` + tabs |
| L5 | `resetStudioUiState` relies on `selectedId` subscription to clear replace | `store.ts` — add explicit `clearBuilderReplace()` for clarity |

### Test gaps

- `selectedId` change clears replace; `deleteEvent` during replace; roster apply while armed; sequence-child replace corruption; orphan target id after program swap.
- No layout test for ice-coverage container query.

### What looks correct

- Expression optgroup duplicate-key crash fixed (`group.id` keys + `expressionTokenGroups` dedupe).
- Ice coverage correctly removed from PCS; Protocol collapsible + badge OK.
- Replace handoff: `armBuilderReplace` pins target, syncs selection, suggests tab; cross-type top-level replace preserves GOE/time/anchors (tested).
- Derived **parent** sequences blocked for replace (UI + `armBuilderReplace`).
- Clear paths: `deselectAll`, `deleteEvent`, `selectedId` change, bar Cancel, successful replace → Edit.
- Replace bar chip + Cancel aligned to `--control-height-chip`; footnote shows build vs ready (`from → to`).
- No `$effect` infinite loops observed in BuilderPane / ExpressionBuilder.
- Edit empty state compact; path actions use `.path-btn` separate from element Replace.

**Next:** H1 + M1 + M7 as a tight fix batch; rink highlight when ready.

## 2026-07-20 — Replace mode UI polish

**Why:** Replace handoff was easy to miss; cancel in footnote was useful but misplaced.

**What shipped:**
- **Bar chip** — `↻ Replacing {code}` persistent in design bar (`bar-controls` cluster)
- **Cancel** — chip-height button adjacent to chip (not footnote)
- **Smart footnote** — `Replacing … — pick type and build` vs `{from} → {to} — click Replace` when preview ready
- Chip + Cancel + Draw path share `--control-height-chip` alignment

**Guarantee:** `npm run check` green.

## 2026-07-20 — Edit pane Replace (builder handoff)

**Why:** Edit tab only changed metadata; swapping an element (including cross-type jump → spin) required manually switching builder tabs and discovering Replace there.

**What shipped:**
- **`armBuilderReplace` / `builderReplaceTargetId`** in store — pins replace target; clears on deselect, delete, selection change, Edit-tab cancel, or builder Clear
- **`ElementEditor`** — **Replace** action (first in action row); path buttons renamed `.path-btn`; disabled on derived compiled sequences
- **`BuilderPane`** — Replace arms suggested builder tab; footnote *"Replacing {code} — build on any tab, then Replace"*; returns to Edit after successful replace
- **`ElementBuilder` / `ExpressionBuilder`** — `replaceTargetId` prop; Replace visible when armed; `.armed` highlight on button
- **`builder-replace-handoff-test.ts`** — cross-type preserve GOE/time/anchors; arm tab mapping; derived StSq blocked

**Guarantee:** `npm run check` + `ci_gate.py` green.

**Next:** Stretch — responsive pane layout (see backlog).

## 2026-07-20 — Design polish (Expression, Protocol coverage, Edit chrome)

**Why:** Expression tab crashed on mount (duplicate optgroup keys); ice coverage was spatially wrong under PCS; Design bar still echoed staged preview; Edit empty state and footnotes wasted vertical space; builder actions/grammar drifted from Jumps tab.

**What shipped:**
- **Expression tab** — unique `id` per optgroup in `expressionTokenGroups()`; `(group.id)` key in template; `expression-groups-test.ts` + smoke script in CI gate
- **Ice coverage** — moved from PCS tab to Protocol collapsible section (between Optimizer advisor and Compliance); `IceCoverageSection.svelte`; stretch-index badge with warn tone on constraint fail
- **PCS tab** — component scores only (coverage block removed)
- **BuilderPane** — removed header preview/staging echo; always-on tab footnotes (`design-tab-foot` tokens); compact Edit empty hint (top-aligned, footer collapsed when idle); selected Edit footnote: "Changes apply to the selected event."
- **ElementEditor** — inline Edit/Delete actions left-aligned with fields; colors match Jumps tab (`replace` / `clear`)
- **ElementBuilder** — SEQ layout: tight step chips + `margin-left: auto` before Clear/Stage/Replace
- **RosterTab** — uses shared `design-filter-btn` / `design-segment-control` tokens

**Guarantee:** `npm run check` + `ci_gate.py` green.

**Next:** Stretch — responsive pane layout (see backlog).

## 2026-07-20 — Design pane polish (batch 5 completion)

**Why:** Protocol still mixed authoring with scoresheet read; Edit surface grew vertically; tab bar drifted when field labels appeared; roster picks belonged in Design not Protocol; PCS/jump numeric entry needed steppers plus exact overrides.

**What shipped:**
- **Protocol detail** — hero (code/name + description) only; redundant readonly field grid removed; optimizer/compliance unchanged
- **`RosterTab`** — dedicated Design tab: inline Jumps/Spins/Steps filter + wrapping chips; apply to selection or stage for placement; auto-filter from selection
- **Design bar anchoring** — fixed `--design-bar-height`, reserved preview slot, shared `--design-labeled-row` baseline across Edit/Roster/PCS/builders
- **`ElementEditor`** — flex row with catalogue BV + `DecimalStepper` for GOE/Start/Dur; code/BV plain read-only; scored types omit Label
- **`DecimalStepper`** — shared numeric control; `editable` mode for typed overrides (PCS) without display snap
- **Jumps builder** — rotation via stepper (0–4); **PCS** — component steppers ±0.05 with manual entry (e.g. 2.66); Factor stays type-in only; tight field widths
- **`designEditGrammar.ts`**, **`goeEdit.ts`**, **`bvDisplay.ts`**, grammar + GOE tests in CI gate
- **`RinkContextMenu`** — actions-only (field grid removed)

**Guarantee:** `npm run check` + `ci_gate.py` green.

**Next:** Stretch — responsive pane layout (see backlog).

## 2026-07-20 — Design Edit fixed grammar (P2)

**Why:** Ad-hoc Edit surface wrapped fields, showed Label on scored elements, and could scroll.

**What shipped:**
- **`designEditGrammar.ts`** — canonical field vocabulary + per-type membership table; `resolveEditGrammar()` drives layout
- **`ElementEditor`** — fixed 2-row ceiling (row 1 grid + optional Label row); scored 5-column positions with explicit `grid-column`; expressive picker row; no `overflow: auto`
- Label row **only** for choreo / pose / theatrical; scored types never show Label
- `design-edit-grammar-test.ts` in CI gate

**Guarantee:** `npm run check` + grammar test green.

## 2026-07-20 — Design Edit tab + Protocol space

**Why:** Batch 5 auto-replaced the builder body and only matched `kind === 'element'`, so step turns and other lane events never edited; Protocol table flex-grew with empty space.

**What shipped:**
- **Edit tab** in Design pane (first tab) — auto-activates on selection change; Jumps/Spins/Steps/Expression/PCS stay independent
- **`ElementEditor`** handles elements, step/transition turns (`updateTurnCode`), and expression lane events
- **`designEdit.ts`** — shared `isDesignEditable` guard
- **Protocol** — `protocol-upper` content-sized; table `max-height` + scroll only when many rows; advisor sections absorb remaining pane height

**Guarantee:** `npm run check` green.

## 2026-07-20 — Consistency sweep (batch 5)

**Why:** Element fields were editable in three places (Protocol detail, rink context menu, Design builder tabs), causing label/BV drift on code swap and cluttered rink menus.

**What shipped (initial):**
- **`ElementEditor.svelte`** — single edit surface for selected events
- **`BuilderPane`** — Edit tab; auto-switch on selection
- **`ProtocolPanel`** — detail slimmed toward read-only scoresheet
- **`RinkContextMenu`** — actions-only

**Follow-up:** See **Design pane polish (batch 5 completion)** entry above for roster tab, steppers, grammar, and Protocol hero.

**Guarantee:** `npm run check` + `ci_gate.py` green.

## 2026-07-20 — Consistency sweep (batches 1–4)

**Why:** Mechanical UI drift, locale decimal mismatch, roster density, and context-menu fragility under Svelte 5.

**What shipped:**
- **Prereq** — rink/annotation context menus dismiss on `mousedown` (not delegated `onclick`); Add note opens editor synchronously
- **Batch 1** — control/spacing/label tokens in `app.css`; `--track-*` aligned to `colors.ts` `TRACK_LANES`; `uiTokens.ts` reference
- **Batch 2** — spins builder clusters + tooltips; roster Known/Rates dual-view; label tier audit (`.label-section` / `.label-field`); builder row heights
- **Batch 3** — score inputs use `formatDecimal` / `parseDecimalInput` (US period, 2dp); Config data source labelled select; `format-number-test` cross-surface parity
- **Batch 4** — ruleset id truncation on segment boundary + `title`; compliance duration 1dp; `.btn-secondary` for Load demo / Import / Revoke consent; duplicate roster hint removed (Batch 2)

**Optimizer verify:** `OptimizerAdvisor` already applies `.conf-low` (dashed/muted) for assumption/single-sample confidence — no change needed.

**Guarantee:** `npm run check` + `ci_gate.py` green.

**Next:** Batch 5 shipped separately (see entry above).

## 2026-07-20 — Timeline pane focus / z-order

**Why:** Timeline did not come to front on click; hard to recover when other panes overlapped it. TrackTimeline (and transport header) called `stopPropagation` on `mousedown`, so `FloatingPane` never ran `onFocus` → `paneStack` unchanged.

**What shipped:**
- `FloatingPane`: `onmousedowncapture` for focus (runs before child `stopPropagation`)
- Header drag: skip interactive controls; removed `header-end` `stopPropagation` so narrow Timeline headers (title hidden, transport only) remain draggable from chrome gaps

**Guarantee:** click anywhere on Timeline body or transport brings pane to front; drag from header chrome still works when title is collapsed.

**Next:** Stretch — responsive pane layout (see `docs/STUDIO_CHROME.md` § Stretch goals).

## 2026-07-18 — Color token inventory

**Why:** Need a single reference for what ships in code before theme work (light tuning or dark mode).

**What shipped:**
- **`docs/COLOR_TOKENS.md`** — canonical `app.css` tokens, `colors.ts` timeline/progress palette, per-surface usage, hardcoded status colors, known gaps
- Cross-ref from `DESIGN_IDENTITY.md`

**Next:** Consolidate `--track-*` vs `TRACK_LANES` drift; define `--warn`; dark mode when prioritized.

## 2026-07-18 — Studio hardening + dead-code cleanup

**Why:** Project audit surfaced silent `.edges` open failures, music-missing only visible in transport bar, pairs/dance UI overselling engine capability, and six orphaned pre-Studio components.

**What shipped:**
- **Open/import hardening** — `validateLoadedPackage()` in `edges.ts` (parity with Python `validate_package`); clearer zip/JSON errors; `onOpen()` try/catch surfaces errors in top bar
- **Music missing in top bar** — `musicNotice` shown next to program title when reference-only pack has no cached audio
- **Pairs / ice dance greyed out** — disabled in Program settings with “coming soon”; warning if legacy doc already set
- **Dead code removed** — `ScorePanel`, `Timeline`, `RinkView`, `Inspector`, `ExportControls`, `TheatricalBuilder` (zero imports; superseded by current Studio panes)
- **CI** — `app/scripts/package-validate-test.ts`
- **`docs/STORE_REFACTOR.md`** — facade + strangler plan for future `store.ts` split; spine (`updateProgram` → sequence sync → path repair) documented as do-not-touch

**Guarantee:** `ci_gate.py` green; no component import changes; `store.ts` untouched.

**Next:** Rinkside (#6); store split only when maintenance pain warrants (steps 1–5 in `STORE_REFACTOR.md`).

## 2026-07-18 — Dark mode exploration (deferred)

**Why:** Light Studio chrome feels too bland; wife proposed a navy/teal palette for a possible dark theme.

**What shipped (docs only):**
- **`docs/DARK_MODE.md`** — anchor colors (`#121358` `#232F72` `#2F578A` `#36ADA3`), token mapping, feasibility, open questions, implementation sketch
- **`mockups/dark-mode-explore.html`** — static Studio-shaped preview (rink + timeline + protocol)
- Cross-ref in `DESIGN_IDENTITY.md`

**Feasibility:** High — app is token-driven via `app.css`; ~1–2 days when we prioritize it.

**Next:** Decide default (system vs opt-in), rink ice tint, and v1 scope; then `[data-theme="dark"]` + toggle.

## 2026-07-18 — Path legs: one pair per curve, intricate Bézier preserved

**Why:** Multi-hop paths (e.g. Tw→Ch→Mo on one `pathCurve`) broke timeline clips and merged unrelated legs; the first fix then blocked multi-click curves between two elements.

**What shipped:**
- **One leg per element pair** — `splitPathIntoLegs`, `normalizePathStorage`, `repairPathLegs` on load/save; stale geometry re-homed without delete/re-add
- **Intricate curves OK** — many Bézier clicks between two anchors; split only at **snapped** element endpoints (tight threshold), not movement-successor heuristic during draw
- `snappedLegTarget` vs `resolvePathLegTarget` (successor fallback for timeline/repair only)
- **Playback** — exclude compiled StSq/ChSq shells from trajectory; last-overlap wins; multi-hop glide geometry (`skaterTrajectory.ts`)
- **Timeline** — `pathTimeConflict` skips StSq shells; bidirectional step drag; zero-gap path clips still emit
- **PCS** — softer Skater tab inline copy (no tooltip)
- **CI** — `path-legs-test.ts`, `path-time-conflict-test.ts`; skater-trajectory cases expanded

**Guarantee:** Tw→[many clicks]→Ch stays one leg on Tw; Tw→Ch→Mo splits onto Tw and Ch; Ch→Mo timeline clip survives endpoint drift via repair.

**Next:** Edit-path mode (PLAN §9); optional per-leg stroke reveal on playback.

## 2026-07-18 — Comm 2770 novice profiles (replaces 2699 carry-forward)

**Why:** 2026/27 novice rules are in [Comm 2770](https://isu-d8g8b4b7ece7aphs.a03.azurefd.net/isudamcontainer/CMS/Corporate-Site/Governance/Transparency/ISU-Communications/2770-SP-Novice-Guidelines-2026-27--1773847099-7438.pdf), not 2699.

**Key deltas vs 2699:**
- Intermediate Novice FS duration **2:30** (was 3:00)
- Advanced Novice FS **max 5 jumps** (was 6); flying **camel** (was sit); same jump type max **2×** (was 3×)
- Advanced SP combo 2nd jump **Toe Loop** (was Loop); boys SP spin **sit w/ change of foot** (was camel)
- Euler/half-loop rules in all FS categories; **variety jump bonus +2.0** all novice FS

**What shipped:** regenerated 11 profiles via `build_novice_profiles_pack.py`; `age-groups.isu.json` source → 2770.

## 2026-07-18 — Comm 2699 novice compliance profiles

**Why:** Daughter's age groups (basic/intermediate/advanced novice) live in ISU Comm 2699 — no requirements profiles existed until now.

**What shipped:**
- **11 profiles** from `scripts/build_novice_profiles_pack.py` (8 singles + 3 pairs)
- Singles: basic + intermediate FS (2:30 / 3:00); advanced SP (2:20) + FS (3:00)
- Pairs: basic FS; advanced SP + FS
- `resolveComplianceCategory` now uses ISU sub-category ids (`basic-novice`, etc.) directly
- Compliance: `requiredAxel.axelType` for any-axel novice rules
- CI: `novice-profiles-pack-test.ts`

**Source:** [ISU Communication No. 2699](https://isu-d8g8b4b7ece7aphs.a03.azurefd.net/isudamcontainer/CMS/Corporate-Site/Governance/Transparency/ISU-Communications/2699-SP-Novice-Competitions-2025-2026-1744291808-1629.pdf) — carried forward for 2026-27 until superseded.

**Guarantee:** Set ISU category on Athlete tab → auto profile (e.g. `intermediate-novice` + ladies + FS → `isu.singles.2026-27.intermediate-novice.ladies.fs`).

**Next:** Gold fixtures per novice slice; pivot-figure element type for pairs basic; bonus-point rules.

## 2026-07-18 — Compliance category from skater level

**Why:** Domestic/ISU level on Athlete tab only drove PCS/glide; Program tab had a duplicate category dropdown that was not linked — confusing and wrong source of truth.

**What shipped:**
- `resolveComplianceCategory()` — same precedence as PCS (ISU → domestic + `isuEquivalent` → legacy `ageGroup`)
- `setAthleteProfile` / boot sync pushes category into program + re-derives ruleset (auto mode)
- Program tab: category dropdown removed; read-only "from skater" display
- Protocol warnings point to Athlete tab

**Guarantee:** DEU Juniorenklasse → `junior` profile; DEU Novice U10 → no profile (fail loud); USFS grassroots → `grassroots` when profiles exist.

**Next:** Comm 2699 novice requirement profiles for sub-junior ISU track.

## 2026-07-18 — Bug pass (three-axis + profiles tranche)

**Scanned:** full `ci_gate.py`; resolver/UI edge cases; DEU catalogue vs DKB EK.

**Fixed:**
- Domestic level dropdown no longer defaults to ISU catalogue when jurisdiction unset (`levelsForAthlete`)
- Federation change clears `domesticLevel` + resets `jurisdiction` when unmapped
- Schema/type comments: removed hallucinated `grundstufe` example

**Reviewed, no change:** legacy `ageGroup` still resolves PCS; invalid `isuCategory` → unset (fail loud in UI); pairs FS profiles duration-only by design.

## 2026-07-18 — DEU age catalogue fix + Skater level UI

**Why:** Draft DEU entries (Grundstufe, Eingangsgruppe) were not in DEU DKB EK; user flagged hallucination.

**What shipped:**
- `age-groups.deu.json` rewritten from [DKB EK 04.06.2024 Art. 1](https://eislauf-union.de/files/users/1003/DKB_EKStand04062024.pdf): Novice U8/U10, Pre-Advanced Novice, Advanced Novice, Jugend-/Junioren-/Meisterklasse, Young Adult
- `AthleteLevelPanel` on Skater tab — jurisdiction, domestic level, ISU category + PCS preview
- Federation → jurisdiction auto-map (DEU → deu); CI asserts no `grundstufe` id

**Next:** Klassenlauf (Klasse 8–1) track; Comm 2699 novice requirements profiles.

## 2026-07-18 — Three-axis age group engine

**Why:** Single `ageGroup` dropdown conflates jurisdiction, domestic ladder, and ISU track (`docs/AGE_GROUPS_THREE_AXIS_PLAN.md`).

**What shipped:**
- Athlete fields: `jurisdiction`, `domesticLevel`, `isuCategory` (+ legacy `ageGroup`)
- Catalogues: `age-groups.isu.json`, `age-groups.usfs.json`, `age-groups.deu.json`
- `ageGroupResolver.ts` — PCS + glide with precedence (manual → ISU → domestic → legacy)
- Python `scripts/age_groups.py`; `pcsSource`: `age-preset | manual | mixed | unset`
- CI resolver tests (TS + Python)

**Guarantee:** Legacy `ageGroup: junior` unchanged; ISU category wins when both axes set; no axes → PCS unset (zeros).

**Next:** Skater tab UI for three axes; Comm 2699 novice requirements profiles.

## 2026-07-18 — 2026-27 pairs profile pack

**Why:** Next coverage tranche after singles; pairs discipline already scores via v0.3 catalogue.

**What shipped:**
- **4 profiles** `isu.pairs.2026-27.{junior|senior}.pairs.{sp|fs}` (Rule 620/621 durations + SP element slots)
- SP compliance: `elements.passes` + `typeMins` for lift/twist/throw/solo/pair spin/death spiral/StSq
- `catalogue.pairs.2026-27.json` (carry-forward from 2707; manifest registered)
- Package export defaults → 2026-27 catalogues (`edges.ts`, `package_lib.py`)
- Singles element BV: verified **0 diffs** vs 2025-26 clone

**Guarantee:** Context → Program with discipline Pairs auto-resolves e.g. `isu.pairs.2026-27.junior.pairs.sp`. CI: 12 profiles in pack test.

**Next:** Ice dance profiles; pairs FS well-balanced max checks; Comm 2786 pair BV re-verify.

## 2026-07-18 — Protocol ruleset warning + 2026-27 singles profile pack

**Why:** Auto-resolve failures were silent in Protocol; competition season is **2026-27**.

**What shipped:**
- Protocol banner when auto mode has no match, missing id, or unregistered profile (`ProtocolPanel.svelte`)
- **8 profiles** `isu.singles.2026-27.*` (junior/senior × ladies/men × SP/FS) via `scripts/build_profiles_pack.py`
- `catalogue.elements.2026-27.json` + turns catalogue (Comm 2786 id; BV values cloned from 2025-26 pending full transcribe)
- Manifest defaults → `2026-27`; FS profiles require ChSq in compliance (TS + Python)
- `profiles-pack-test.ts` + updated `ruleset-resolver-test.ts` in CI

**Guarantee:** New programs default to season `2026-27` and resolve e.g. junior ladies SP/FS; legacy `2025-26` profile kept for fixtures. CI green.

**Next:** Ice dance profiles; pairs FS well-balanced max checks.

## 2026-07-18 — Studio session (context, expressions, ChSq, chrome)

**Why:** Ship program foundation UX, expressions catalogue, choreo sequence compile, and chrome polish from the week's Studio workstream.

**What shipped:**
- **Program context:** top bar Short|Free; Context pane (Skater|Program|Config); `rulesetResolver.ts` auto/manual profile match; `docs/PROGRAM_CONTEXT.md`
- **Expressions:** `catalogue.expressions.core.v1.json` (50 tokens), `ExpressionBuilder`, `expressionId` on events
- **ChSq:** `choreoSequence.ts` + store compile; Movement lane chip; `docs/CHOREO_SEQUENCE.md`
- **Chrome:** `StudioTopBar`, Program/Edit menus, timeline transport in pane header (title visible unless header &lt;340px), welcome/new program, glyph/zoom fixes
- **Polish:** US `formatNumber.ts`; min athlete age 5; bug fixes (share phase race, export blob leak, Cho→expressive glyph)

**Bug pass (pre-commit):** discipline change now resets gender; season edit no longer clobbers duration; stale Config copy fixed; CI green (`uv run python scripts/ci_gate.py`).

**Next:** Comm 2786 SOV transcribe on 2026-27 catalogue; pairs/dance profiles.

## 2026-07-18 — Program context & ruleset resolver (detail)

**Why:** SP/FS was buried in ruleset id on athlete profile; competition context is per-program, not per-skater.

**What shipped:**
- Top bar **Short | Free** (`ProgramSegmentControl`) — sets `doc.segment`, re-derives ruleset in auto mode
- Context pane **Program** tab (`ProgramSettingsPanel`) — discipline, category, gender, season, auto/manual profile resolution
- `rulesetResolver.ts` — match registered `data/profiles/*.json` by axes; `updateProgramContext` in store
- `program.competition` + `ruleset.mode` on `ProgramDocument`; blank programs seed from athlete `ageGroup`
- `docs/PROGRAM_CONTEXT.md`; `ruleset-resolver-test.ts` in CI

**Guarantee:** Auto mode picks `isu.singles.2026-27.junior.ladies.sp` for junior ladies short; FS profiles now resolve for all singles axes in the 2026-27 pack.

## 2026-07-18 — Expression tab polish + US numbers

**Why:** Expression picker used pill chips (off-brand vs Design pane) and stacked ~4 rows; PCS tab used European decimal commas.

**What shipped:**
- `ExpressionBuilder` horizontal mode → single inline row (section tabs + catalogue `<select>` + duration + Stage), matching Jumps/Steps height
- Squared controls (`border-radius: 3–4px`); section hints moved to `title` tooltips
- `formatNumber.ts` (`formatDecimal`, `formatInteger`, `parseDecimalInput`); wired through PCS, Protocol, ScoreForecast, ScorePanel, OptimizerAdvisor
- `format-number-test.ts` in CI

**Guarantee:** Design → Expression tab same vertical footprint as other builder tabs; scores display `1,234.50` not `1.234,50`.

## 2026-07-18 — ChSq compile (choreo sequence)

**Why:** Expressions catalogue gave named moves; coaches need ChSq as a derived container like StSq — but fixed `ChSq1` + distinct-movement rule, not turn-level math.

**What shipped:**
- `choreoSequence.ts` + `scripts/choreo_sequence.py` — assess distinct moves, `applyChoreoSequenceSync`, container patch
- `choreoSequenceRef` on `ProgramEvent`; `compileChoreoSequence` / `addChoreoMovesToSequence` in store
- Movement lane **ChSq (N)** compile chip; rink menu compile + add-to-sequence
- Protocol nested choreo moves under `choreo_sequence`; derived BV/span read-only
- `docs/CHOREO_SEQUENCE.md`; CI tests TS + Python

**Guarantee:** ≥2 `kind=choreo` moves → `ChSq1` on Elements lane with `type=choreo_sequence`; compliance checker recognizes FS ChSq; warn on duplicate movement keys.

**Next:** German expressions overlay; body-channel keyframe authoring from pose chips.

## 2026-07-18 — Expressions catalogue v1 (O7 seed)

**Why:** Expression tab was free-text only; coaches think in named moves (fan kick, lunge, hydroblade) not blank labels. ISU names exemplar ChSq movements but publishes no closed enum — catalogue #3 is curated data.

**What shipped:**
- `catalogue.expressions.core.v1.json` — 50 tokens: 32 skating choreo, 8 body poses, 10 theatrical beats (ISU ChSq exemplars + glossary + USFS Aspire dance bridge + fixture poses)
- `expressions.ts` resolver + `ExpressionBuilder.svelte` (Moves / Beats / Poses chip picker in Design → Expression)
- `expressionId` on `ProgramEvent`; placement modes `choreo` + `pose`
- CI — `expressions-catalogue-test.ts`

**Guarantee:** Fan kick, lunge, hydroblade stage as `kind=choreo` on Movement lane; beats as `theatrical`; poses as `kind=pose`.

**Next:** German label overlay pack; body-channel keyframe authoring from pose chips; coach PDF alias harvest (`_TO_REVIEW.csv`).

## 2026-07-18 — Studio chrome bug scan + polish

**Why:** After chrome rehome and glyph/zoom iterations, needed a pass for logic leaks, export lifecycle bugs, and regression checks before Rinkside.

**Bug scan (findings → fix):**
| Issue | Severity | Resolution |
|-------|----------|------------|
| `Cho` step sequences classified as circle (step) not square (expressive) | Medium | `isExpressiveMarker()` uses `seqPrefixFromCode` — Cho + ChSq → expressive |
| Program menu Share reset `phase` to idle immediately after setting preparing | High | `onShareClick` revokes blob without calling full `resetDownload()` mid-export |
| Export blob URL leak on New/Open/Clear or unmount | Medium | `$effect` on doc identity + `onDestroy` revoke |
| Spin glyph washed out at early program progress | Low | Ring stroke carries progress colour; glyph ink fixed (`ringColorForProgress`, `GLYPH_NUDGE`) |
| Undo/redo SVG paths visually swapped | Low | Path `d` swap in `UndoRedoButtons` |
| Timeline min zoom 1× too tight for long programs | Low | `TIMELINE_ZOOM_MIN = 0.25` |

**Reviewed — no change (intentional or v1 defer):** pan disabled at min zoom; Menu Escape stops propagation (second Esc may deselect); jump still ▲ not ◆; pose kind renders but no builder tab; pairs second-skater glyph deferred.

**Bugbot follow-ups (fixed):**
| Issue | Severity | Resolution |
|-------|----------|------------|
| Stale Share export after doc switch mid-flight | High | `exportGeneration` + doc-key check before applying result; revoke orphan blob |
| Boot autosave overwrites New program started before snapshot resolves | Medium | `bootUserAction` gate in `App.svelte` onMount |

**What shipped:** `docs/STUDIO_CHROME.md` (chrome + glyph reference); `placement-glyph-test.ts`, `timeline-zoom-test.ts` in CI gate.

**Guarantee:** `npm run check` + `uv run python scripts/ci_gate.py` pass; glyph table locked by test.

**Next:** Rinkside mode.

## 2026-07-18 — Studio chrome rehome

**Why:** The fixed top bar had 15+ controls (playback, music, export, draw, undo) in one undifferentiated strip — playback belongs with the timeline; authoring tools belong with Design; file I/O belongs under Program.

**What shipped:**
- `programFactory.ts` — `createBlankProgram()` + `createNewProgram()` in store; welcome screen (New / Open / sample); cold start without workspace shows welcome (no silent demo)
- Chrome components — `StudioTopBar`, `ProgramMenu`, `EditMenu`, `UndoRedoButtons`, `MenuButton`, `WelcomeScreen`
- Timeline — `TimelineTransportBar` + `TransportPlayButton`; compact `MusicControls` `variant="transport"`
- Design — Draw path toggle in `BuilderPane` header
- Export — `shareExport.ts` headless module; **Include music** toggle switch + Share in Program menu
- CI — `program-factory-test.ts`

**Guarantee:** Play/pause and music attach only on timeline transport; undo glyphs + Program/Edit menus on top bar; new blank program has empty events and 150s music placeholder.

**Next:** Rinkside mode.

## 2026-07-18 — Music pipeline M1–M4

**Why:** Choreography is time-and-music; Studio needed real audio, synced transport, and a beat grid coaches can trust (manual truth + optional suggest).

**What shipped:**
- `app/src/lib/music/` — types, `beatMap` math, `attachMusic`, `audioMeta`, assist `beatDetect`
- Hybrid `.edges` — `embedAudio` flag; multi-format `assets/audio.*`; reference export default; IDB audio cache keyed by `audioRef`
- UI — `MusicControls` (top bar), `ExportControls` include-music checkbox, `MusicBeatPanel` (manual grid + suggest)
- Playback — bidirectional seek, `<audio>` duration authority, transport timecode
- Timeline — bar/beat ruler from `beatMap`; `snapToBeat` in `studioConfig`
- CI — `music_pack_test.py`, `music-pack-test.ts`, `music-playback-test.ts`; fixture `data/samples/tiny-music.wav`

**Guarantee:** Reference and embedded exports produce identical timing fields; hash mismatch fails loud.

**Next:** Manual smoke with local MP3; M5 music swap when beat maps are stable in production use.

## 2026-07-18 — Playback-linked rink map

**Why:** Play should feel like watching the program unfold — skater on ice, map lighting up behind them.

**What shipped:**
- `skaterTrajectory.ts` — hold/glide position; `pathMapRevealProgress` with progressive `stroke-dashoffset`
- `smoothPlayhead.ts` — rAF extrapolation for fluid skater motion
- Rink — teal skater dot; dim unskated markers/paths/annotations; reveal synced to **full inter-element gap** (not Movement-lane physics clip length)
- Timeline — music waveform lane, beat grid toggle, GarageBand zoom/pan; no playback dim on clips
- Docs — `docs/PLAYBACK.md`

**Guarantee:** `skater-trajectory-test.ts` in CI (gap-clock reveal regression).

**Next:** Optional skater on scrub; stroke reveal per-leg on multi-hop paths.

## 2026-07-18 — Canvas grid LOD + pane snap (shipped)
- **Why:** Zooming in left + marks hundreds of px apart; floating panes hard to align; protocol element names generic.
- **Grid:** `crossIntervalM()` (~56px spacing, min **1.25 m**); viewport culling via `canvasView`; off-ice `CanvasCrossGrid` + on-ice `RinkIceGrid` (removed duplicate `RinkSheet` crosses); opacity ramps with zoom (instant LOD tier switch).
- **Panes:** Snap on release (edge-distance, viewport priority); resize snap + guides; active pane to front; studio size measured when `{#if doc}` mounts (was stuck at 1200×800).
- **Protocol:** `elementDisplayName()` from ISU catalogue; turn names via `turnDisplay.ts`.
- **Deferred:** Pane auto-fit (manual Fit only — backlog).
- **Guarantee:** `app/scripts/canvas-grid-test.ts`.

## 2026-07-18 — Scoring engine + Protocol forecast UI (shipped)
- **Why:** Coaches need planned TES + PCS → TSS on the protocol sheet, not BV-only totals buried in unused `ScorePanel`.
- **What shipped:** `programScore.ts` / `program_score.py` — per-element BV + GOE (50% jumps, 35% spin/seq), PCS from age-group presets (`pcsDefaults.ts`, incl. **grassroots** ~2–3 components), segment factor from `doc.segment`. Protocol panel: **Score forecast** (expanded, prominent TSS), **Optimizer** + **Compliance** collapsible (compliance badge when collapsed).
- **Guarantee:** `program_score_test.py` parity — example junior SP TSS **50.80** (TES 30.80 + PCS 20.00).
- **Next:** Deductions; per-element TES lines in score section; jurisdiction catalogues (`AGE_GROUPS_AND_PCS.md`).

## 2026-07-18 — Age groups & PCS presets (filed)
- **Why:** Scoring engine v1 needs PCS defaults by age; current `AGE_GROUP_OPTIONS` start too high and mix ISU/domestic labels.
- **Captured:** ISU categories begin at junior; domestic age groups vary by jurisdiction. Coach case: 8-year-old program → PCS components typically **2–3**, not `juvenile` (~4+). Dedicated pass for regional catalogues (DEU, US, …) before ISU track — see `docs/AGE_GROUPS_AND_PCS.md`.
- **Not a blocker:** Manual PCS in Design tab + scoring v1 can ship; presets are convenience layer.

## 2026-07-18 — Turn-aware optimizer (step sequences v1 + v2)
- **Why:** Compiled StSq level is derived from turns — opaque `StSq3→StSq4` swaps were misleading.
- **What shipped:** v1 suppresses opaque swaps on compiled containers; advisor works on nested turn rows. v2 proposes catalogue turn substitutions, re-derives level/BV/compliance, applies via `turnSwap` → `updateTurnCode`. Deliberate shells (no linked turns) still use roster StSq codes.
- **Documented:** v3 multi-turn/cluster proposals filed in `docs/OPTIMIZER_UI_PLAN.md`.
- **Dropped:** Annotation schema migration — no legacy files.

## 2026-07-18 — Deep bug scan (step sequences + Studio)
- **Why:** Session shipped compile, staging, timeline, and annotations — needed regression pass before commit.
- **Fixes:** Stage button no longer leaves a staged chip that double-places (`ElementBuilder`, `TheatricalBuilder`). Re-compile infers shared `stepSequenceRef` and merges existing children instead of orphaning. `selectedMovementIds` cleared on package load. Legacy flat `atSec`/`text` annotations read at display time.
- **Documented:** `docs/STEP_SEQUENCE.md` — model, compile/add, auto-sync, rink hide rule, known limits (timeline drag, optimizer, annotation migration).
- **Open:** StSq timeline drag vs auto-sync policy; optimizer turn-aware proposals; optional annotation normalize-on-load.

## 2026-07-18 — Step sequence auto-derive
- **Why:** Coaches edit individual turns; StSq level/BV/span should track without manual re-compile.
- **What shipped:** `applyStepSequenceSync` runs on every `updateProgram`, undo/redo, and package load. Empty containers fall back to `StSqB`; orphan `stepSequenceRef` cleaned. Derived code/BV/start read-only in Protocol + rink menu when turns are linked.
- **Bug fixes:** ChSq prefix preserved on re-compile; movement clip labels show turn codes; entry/exit resync on rink drag.
- **Open:** Optimizer still treats step_sequence as opaque code (not turn-derived).

## 2026-07-18 — Step sequence compile (container B + selection C)
- **Why:** Coaches place individual turns; protocol/compliance need a derived StSq level from components, not an asserted shell.
- **What shipped:** `stepSequenceRef` links movement-lane turns to a `step_sequence` container. **Shift+click** multi-select on Movement lane → **StSq (N)** compile button or context menu. Level/BV derived via `assessStSqLevel` (Python↔TS parity). Protocol shows turns **nested** under StSq; re-derive level when turns change.
- **Next:** ChSq rules; roster gating for steps; optional auto-derive on turn edit.

## 2026-07-18 — Optimizer compliance deferral + delta checks
- **Why:** Incomplete programs showed jump-pass failures on spin alternatives — misleading UX.
- **What shipped:** Compliance **deferred** until every element is on ice (`programElementsPlacementComplete`). Once complete, only **swap-introduced** failures flag illegal (delta vs baseline). Advisor banner when deferred. Python↔TS parity + deferral test.
- **Next:** Optional contextual candidate filtering (slot-aware rules) as v2.

## 2026-07-18 — Equal timeline rows + Notes markers v1
- **Why:** Uneven proportional track heights; Notes had no add/move and overlapped as blocks.
- **What shipped:** Equal-height content rows (fixed slim ruler). Notes as **markers** (`+` at playhead, double-click lane, drag to retime, stack when clustered). **Add coach note…** on element right-click menu (anchors to event + rink pos). Role picker in note editor.
- **Next:** Rink long-press annotate (C); Protocol notes list (optional v2).

## 2026-07-18 — Movement lane merge + Notes track fix
- **Why:** Paths + steps are one coach mental model; Notes track was broken (wrong schema field for time) and had no context menu.
- **What shipped:** Single **Movement** lane (dashed path glides under solid step/transition clips). **Notes** = `annotations[]` coach cues (intent, carriage, warnings, etc.) with resolved anchor time + right-click editor menu.
- **Next:** Music pipeline M1.

## 2026-07-18 — Expression label + timeline track scaling
- **Why:** User-facing “Theatrical” reads wrong for coaches; timeline felt cramped when pane was tall.
- **What shipped:** Timeline lane + Design tab tab renamed **Expression** (`TRACK_LANES`, `BuilderPane`); internal `kind: 'theatrical'` unchanged. `TrackTimeline` uses `ResizeObserver` to grow track heights proportionally when the pane is taller than base (~188px); default timeline pane height 200→232px.
- **Backlog filed:** global UI font scale (deferred).
- **Next:** Music pipeline M1.

## 2026-07-18 — Optimizer-in-UI v1 + Studio hardening
- **Why:** Roadmap #4 — per-slot EV advisor; follow-up fixes after crash on load and empty advisor panel.
- **What shipped:**
  - **Optimizer** — `propose_slot_alternatives` / `proposeSlotAlternatives`; combo candidates from roster singles; `OptimizerAdvisor` in Protocol panel; Python↔TS parity CI
  - **Governance** — consent at optimizer entry; `setRosterSuccessRate` gated; import identity redacted without consent
  - **Studio UX** — click-to-edit program title in top bar; demo JSON fallback; workspace restore no longer falls through to demo on failure
  - **Bug fixes** — Svelte `$derived` side-effect crash; protocol selection + always-visible advisor section
- **Bug scan (pre-commit):** 4 findings — 4 fixed (workspace/demo overwrite, import identity leak, Esc during title edit, non-element selection detail). `ci_gate.py` pass.
- **Guarantee / result:** `ci_gate.py` pass.
- **Next:** Music pipeline M1.

## 2026-07-18 — Governance gate v1 (D14)
- **Why:** Roadmap #3 — personalization must be structurally refused without logged per-athlete consent; prerequisite to import/optimizer.
- **What shipped:**
  - **Schema** — `provenance.consent` (`status` + append-only `attestation`) on athlete profile; `consentScope` deprecated
  - **Governance modules** — `app/src/lib/governance/{consent,featureGate}.ts` + `scripts/governance.py`; construction vs personalized tags
  - **Gates** — roster grey-out, success rates, PCS baseline, stretch floors; `optimizer.py` hard-refuses without consent
  - **UI** — Config tab attestation checkbox + timestamped log; import strips consent (opt-in attest in same flow)
  - **CI** — `governance_gate_test.py` + `governance-gate-test.ts`
- **Guarantee / result:** `ci_gate.py` pass. Program construction/scoring/compliance unblocked; personalized drawer locked until attest.
- **Next:** Optimizer-in-UI (inherits gate); deu-s/scoresheet import when ready.

## 2026-07-18 — Overnight safe tasks (tests, roster inference, edit-path spec)
- **What shipped:**
  - **Golden tests expanded** — path preserve (owner move + resync), placement physics (more combos), ice coverage parity on scratch + JL SP fixtures
  - **Spin/step roster inference** — `spinRoster.ts` + `stepRoster.ts`; Design bar grey-out uses harder→easier levels (mirrors jump `expandedJumpKeys`)
  - **Edit path mode spec** — `docs/PLAN.md` §9 acceptance E1–E6 (no code)
  - **CI** — `roster_inference_test.py`
- **Bugbot review** — pending synthesis from background pass on `5dad307`
- **Guarantee / result:** `ci_gate.py` pass.

## 2026-07-18 — Bézier anchor regression fix
- **Why:** Saved-path handle editing (2026-07-17) re-derived tangents on drag → curves straightened and detached from element anchors.
- **What shipped:**
  - **Removed** always-on saved-path handle UI (element drag restored)
  - **Owner p0 self-link** in `collectPathEndpointLinks` — path start follows owning element exit
  - **`resyncPathEndpointPositions`** — draw session re-seats snaps only; bend handles preserved
  - **`shiftBezierEndpoint`** for p0/p3 handle edits (translate, never re-derive tangents)
  - **CI** — `path_preserve_test.py`
- **Guarantee / result:** `ci_gate.py` pass.

## 2026-07-17 — Bézier primitive + physics placement hints
- **Why:** Roadmap #1–2 — harden path authoring and give coaches real-time foot/edge guidance without LLM.
- **What shipped:**
  - **Path preserve on rink drag** — `moveEventOnRinkPreservingPaths` + endpoint link topology
  - **Draw-mode handles** — p1/p2 bend grips during path draw session
  - **Physics hints** — `placementPhysics.ts` loads `metadata.physics.tier1.json`; combo leg checks (3Lz+3S blocked); prior-exit vs takeoff warnings in Design bar + placement header
  - **Registry** — `chorecode.physics.tier1` in `data/manifest.json`; `priorEventForInsert()` for hints at playhead insert position
  - **CI** — `placement_physics_test.py` golden cases
- **Bug pass (fixed):** physics hint used program tail instead of element before insert time when playhead overridden
- **Guarantee / result:** `ci_gate.py` pass including placement physics + production build.
- **Next:** Governance gate (#3).

## 2026-07-17 — Priority queue: music pipeline
- **Why:** Choreography is musical; Studio still runs on silent placeholder audio and an empty `beatMap` in most sessions.
- **What changed:** Music filed as **#5** in the user-locked sequence (after optimizer, before Rinkside). Phased M1–M5 in Current Goal.
- **Current baseline:** `audioRef` + hash in `.edges` pack; `prepareProgramExport` → short silent WAV; playhead scrub with placeholder-duration guard in `App.svelte`.
- **Next:** M1 import when canvas/optimizer priorities allow.

## 2026-07-17 — Config UI polish + studio bug pass
- **Why:** Config toggles read wrong (labels under checkboxes); stretch inputs wasted vertical space; snapshot/export could drift from live rink state.
- **What shipped:**
  - **Config layout** — pill switches (native checkbox underneath) with inline labels; min stretch + min zone % on one row
  - **Placement hint** — “after {element}” only when smart-append used, not playhead override (`placementAfterEventHint`)
  - **Path-time toggle scope** — `blockPathTimeOverlap` gates path cuts only; element overlap always rejects (`category` on timeline issues)
  - **Ice snapshot sync** — `syncProgramIceCoverage()` on timeline move, rink drag end, delete/duplicate/paste; clears when empty
- **Bug pass (reviewed, no code change needed):**
  - Heatmap + PCS tab recompute live from events (OK); export snapshot was the gap (fixed above)
  - Zone constraint skips unvisited zones by design (`meetsStretchConstraints`)
  - Rink drag uses `beginSpatialEdit` + `recordHistory: false` during gesture (OK)
- **Guarantee / result:** `npm run check` + `ci_gate.py` pass.
- **Next:** Bézier primitive; physics placement hints.

## 2026-07-17 — Ice coverage v1 + v3a constraints
- **Why:** Make stretch tangible on the rink and enforceable as a planning floor before v3b optimizer placement.
- **What shipped:**
  - **v1 heatmap** — Config toggle; teal dwell overlay + 8-zone grid on rink (`IceCoverageHeatmap.svelte`)
  - **Steps 1–5 complete** — heatmap grid export, long-axis warning, `meta.analytics.iceCoverage` snapshot on place/path save
  - **v3a constraints** — `minStretchIndex` + `minZoneFraction` on athlete profile; PCS tab flags failures
  - **Python** — `ice_coverage.py` + CI parity test on scratch fixture
- **Filed:** v2 lasso intent polygon; v3b spatial optimizer objective; v4 video compare
- **Guarantee / result:** `ci_gate.py` pass including ice coverage parity.

## 2026-07-17 — Ice coverage / stretch (v0 + design)
- **Why:** Composition PCS rewards rink use; coaches need a planning signal from the document, not a fake judge score.
- **What shipped:**
  - **`docs/ICE_COVERAGE.md`** — corridor “lasso” model (1.5 m blade width), 8-zone time balance, stretch index, UI roadmap, schema hook
  - **`iceCoverage.ts`** — raster dwell from paths + element footprints; entropy balance across TL…BR zones
  - **PCS tab** — read-only Stretch index + zone bars when program has placements (updates live with paths)
- **Not shipped:** rink heatmap overlay, freehand lasso, optimizer constraints, Python parity.
- **Next:** tune coefficients with coach review; heatmap toggle in Config.

## 2026-07-17 — Path draw anchors + timeline conflict guard
- **Why:** Path draw anchor was unclear; elements could slide into glide-path time unnoticed.
- **What shipped:**
  - **Draw path** — forest/teal anchor rings on rink (Start / Anchored), leader line to draft tip, HUD chain `Start · 3Lz → Anchored · 2A`
  - **Timeline warnings** — overlap, path-time cut, tight glide gap → amber header hint (on place + after clip drag)
  - **Config toggle** — Athlete → Config → “Block moves into path glide time” (local pref, rejects timeline drags when on)
- **Guarantee / result:** `ci_gate.py` pass.
- **Next:** Bézier primitive; physics placement hints.

## 2026-07-17 — Smart placement + path preserve on drag
- **Why:** New elements stacked at 0s broke path drawing; moving one element re-straightened every path leg.
- **What shipped:**
  - **Smart placement (C)** — append after program tail (+0.3s gap) unless playhead is scrubbed past tail; chapter clamp; playhead seeks to new clip start
  - **UX** — teal next-insert tick on timeline ruler; header hint `Placed at 12.3s (after 3Lz) · …`
  - **Path drag** — rink move updates only snapped endpoints; bend handles translate with their anchor, no global `tangentHandles` rebuild
- **Guarantee / result:** `npm run check` + `ci_gate.py` pass.
- **Next:** Bézier primitive; physics placement hints; spin/step roster inference.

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
