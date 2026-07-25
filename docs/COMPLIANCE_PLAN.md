# Compliance — product plan (WP-G)

*North star, architecture, and UI layout for requirements profile sign-off and **custom (modifier)
profiles**. Companion to `docs/CHECKER.md`, `docs/PROGRAM_CONTEXT.md`, `docs/SETTINGS_SURFACE.md`.*

*Last updated: 2026-07-25 (sentence grammar locked in rule builder doc).*

---

## 0. North star (locked)

Two audiences, two jobs:

| Audience | Job | Success looks like |
|----------|-----|-------------------|
| **Maintainer (you)** | Review and **sign off** bundled ISU profiles against handbook + catalogue | Every `official` profile has a recorded review, gold fixture run, and citation trail before coaches rely on it |
| **Coach** | Author **custom compliance profiles** (thin rule sets — e.g. *no spin features*) and **attach** one to a program | Modifier travels in `.edges`; checker surfaces violations in Protocol while building |

**Attachment:** custom profile attaches on **program** (`ProgramDocument.ruleset.overlay`), not athlete. It **stacks on** the resolved ISU base profile — it does not replace it.

### Terminology (coach-facing vs code)

| Coach-facing | Meaning | Code / storage (R7 — unchanged in G1) |
|--------------|---------|----------------------------------------|
| **ISU / base profile** | Full bundled requirements (`duration`, jumps, spins, …) | `doc.ruleset.id` + `data/profiles/` |
| **Custom profile** (modifier) | Partial rule set — constraints only, composed **on top of** base | `doc.ruleset.overlay` (`ComplianceOverlay`) |
| **Custom profile library** | Named templates in coach prefs; copy onto program when applied | `coachPrefs.overlayTemplates` |

A custom profile **is** a compliance profile — just a **delta**, not a duplicate of the ISU document. Auto mode can still resolve the ISU base; manual mode still picks the base from the profile dropdown; custom profile is an optional third control in the same **Requirements profile** block.

**Rules are data** for values within a dimension; **new constraint kinds** still need engine + schema work in Python and TypeScript (CI parity).

---

## 1. Architecture

### 1.1 Three layers at check time

```text
┌─────────────────────────────────────────────────────────────┐
│  Protocol / Optimizer — checkCompliance(doc)                │
└───────────────────────────────┬─────────────────────────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        ▼                       ▼                       ▼
 ┌──────────────┐    ┌──────────────────┐    ┌─────────────────┐
 │ Base profile │    │ Custom profile   │    │ Element         │
 │ (bundled ISU)│ +  │ (modifier on doc)│ +  │ catalogue       │
 │ official/…   │    │ partial rules    │    │ (SOV codes)     │
 └──────────────┘    └──────────────────┘    └─────────────────┘
```

1. **Base profile** — resolved from `doc.ruleset` + competition context (`rulesetResolver.ts`). Bundled JSON in `data/profiles/`. Coaches read; maintainer signs off.
2. **Custom profile (modifier)** — optional partial constraints on the document, applied after base profile checks. Same checker pipeline as a “profile,” but intentionally thin.
3. **Catalogue** — element codes, revolutions, Axel detection (existing).

### 1.2 Storage seams

| Artifact | Storage | Travels in `.edges`? |
|----------|---------|----------------------|
| Bundled ISU profile | `data/profiles/` + manifest | No (registry id only via `doc.ruleset.id`) |
| Profile sign-off metadata | Sidecar `data/profiles/_review.json` or profile field `review` | No |
| Custom profile on program | `doc.ruleset.overlay` *(field name legacy; coach UI: “Custom profile”)* | **Yes** |
| Custom profile **library** | `coachPrefs.v1.overlayTemplates` | No (copied onto program when applied) |

### 1.3 Additive document shape (proposed)

```typescript
// types.ts — additive only (R7)
ruleset?: {
  id?: string
  sovTableId?: string
  mode?: 'auto' | 'manual'
  overlay?: ComplianceOverlay   // inline on program — travels
}

interface ComplianceOverlay {
  id: string                    // uuid; matches template if copied from library
  label: string                 // coach-facing name
  constraints: ComplianceConstraint[]
  extendsProfileId?: string     // optional audit trail — which base profile this was written against
  createdUtc?: string
  updatedUtc?: string
}
```

Templates in coach prefs mirror `ComplianceOverlay` without being authoritative until copied to a program.

### 1.4 Constraint vocabulary (phased)

Start small — each kind is schema + `compliance.ts` + `compliance.py` + gold tests.

| Phase | `kind` | Example | Checker behaviour |
|-------|--------|---------|-------------------|
| **G1** | `spin.noFeatures` | No features allowed on any spin | Fail if spin code implies feature positions (catalogue-assisted) |
| **G1** | `element.forbiddenTypes` | No `choreo_sequence` | Fail if any element of type present |
| **G2** | `jump.maxRevolution` | No quads | Fail on jump pass codes above cap |
| **G2** | `element.forbiddenCodes` | No `3Lz` | Explicit code denylist |
| **G3** | `spin.requiredPositions` | Only sit/camel | Positional subset rules |
| **G4** | `custom.note` | Human reminder only | WARN in Protocol, not FAIL (optional) |

Schema file: `data/schema/compliance-overlay.schema.json` (new), separate from requirements profile schema.

**Follow-on:** fixed chip kinds were a G1–G6 bootstrap. The flexible rule builder is specified in
`docs/CUSTOM_PROFILE_RULE_BUILDER.md` — **sentence grammar** (`effect` + `scope` + `target`, optional
`when` for exceptions), dimension shortcuts (jump grids, spin pills), and rule rows as the general
builder. Phased delivery R0–R5 (R0/R1 shipped). Do not add more bespoke `kind` values.

---

## 2. Surfaces — who sees what

```text
                    MAINTAINER                          COACH
                    ─────────                          ─────
Settings Compliance   ISU profile catalogue + sign-off   Custom profile library
                      Dimension inspector               (create / edit / duplicate)

Context Program       —                                 Requirements profile block:
                                                        Resolution + base profile
                                                        + optional custom profile pick
                                                        (edit custom profiles in Settings)

Protocol              —                                 Verdict list (base + custom)
                                                        Badge when failures
```

**Do not** put ISU sign-off in Protocol. **Do not** put custom profile **authoring** only on Program tab (library + editor belong in Settings Compliance).

---

## 3. Settings → Compliance tab (wide layout)

`contentWidth: 'wide'` (see `SETTINGS_SURFACE.md`). Two top-level **modes** via segment control — not separate tabs:

```text
┌──────────────────────────────────────────────────────────────────────────┐
│  COMPLIANCE                                                               │
├──────────────────────────────────────────────────────────────────────────┤
│  [ Profiles ]  [ My custom profiles ]   ← segment (default: custom profiles) │
├──────────────────────────────────────────────────────────────────────────┤
│  … mode body …                                                            │
└──────────────────────────────────────────────────────────────────────────┘
```

### 3.1 Mode A — Profiles (maintainer)

Purpose: browse bundled profiles, inspect **many dimensions** without raw JSON, run gold fixtures, sign off.

#### 3.1.1 Layout

```text
┌─ Filters ─────────────────────────────────────────────────────────────┐
│ Season [2026-27 ▾]  Discipline [Singles ▾]  Segment [All ▾]            │
│ Category [All ▾]    Gender [All ▾]   Status [All ▾]  Review [Pending ▾] │
└────────────────────────────────────────────────────────────────────────┘

┌─ Profile list (master) ──────────────┬─ Inspector (detail) ─────────────┐
│ ┌──────────────────────────────────┐ │  isu.singles.2026-27.junior…    │
│ │ ● JL SP 2026-27      pending     │ │  status: official · v1.0.0      │
│ │ ○ JL FS 2026-27      signed off  │ │  source: ISU TPH 2026-27 …      │
│ │ ○ JM SP 2026-27      signed off  │ ├─────────────────────────────────┤
│ │ …                                │ │  DIMENSION TABS (horizontal)    │
│ └──────────────────────────────────┘ │  [Overview][Duration][Jumps]    │
│  flex-wrap chip rows optional        │         [Spins][Seq][Elements]  │
│  for narrow widths → stack list      ├─────────────────────────────────┤
│                                      │  (active dimension panel)       │
│                                      │                                 │
│                                      ├─────────────────────────────────┤
│                                      │  Gold fixtures                  │
│                                      │  [ Run legal ] [ Run adversarial]│
│                                      │  last run: 12/12 pass             │
│                                      ├─────────────────────────────────┤
│                                      │  [ Sign off ]  [ Export JSON ]    │
│                                      │  notes: ___________________      │
└──────────────────────────────────────┴─────────────────────────────────┘
```

**Master–detail** above `min-width: 32rem`; below that, list → full-screen detail with back chevron.

#### 3.1.2 Dimension tabs (inspector)

Each tab renders structured fields from the profile — never a raw JSON tree as the primary view.

| Tab | Fields shown | Notes |
|-----|--------------|-------|
| **Overview** | Axes (discipline, segment, category, gender, season), `profileId`, `status`, `version`, `source`, `review` block | Human `requiredElements` / `wellBalanced` lists rendered as bullets (informational) |
| **Duration** | target ± tolerance, music linkage | Compare to doc `music.durationSec` in fixture run |
| **Jumps** | passes, boxes, required Axel, solo non-Axel, combination, boxBlockingRule note | |
| **Spins** | count, distinctAbbrev, requirements[] with match DSL explained | Show `match.op` in plain language |
| **Sequences** | stepSequence, choreoSequence counts | |
| **Elements** | pairs `typeMins`, passes | Pairs discipline |
| **Not permitted** | choreo in SP, etc. | |

**Match DSL helper** — inline legend:

```text
prefix "F"     → at least one spin code starts with F (flying)
contains "Co"  → at least one spin code contains Co (combo)
```

#### 3.1.3 Sign-off record

Additive on profile or sidecar manifest:

```json
"review": {
  "status": "signed_off",
  "signedOffAt": "2026-07-24T…",
  "signedOffBy": "local:maintainer",
  "fixtureIds": ["legal-jl-sp-2026-27", "adv-jl-sp-axel"],
  "notes": "Verified against TPH p.42–44"
}
```

Profiles without `review.status === signed_off` show **pending** badge in list. Coaches see trust hint on Program tab when base profile is pending (non-blocking in v1; blocking optional later).

#### 3.1.4 Acceptance (Mode A)

- [x] All 24 bundled profiles visible with filters
- [x] Every schema dimension has a home in dimension tabs
- [x] Gold fixture run invokes real `checkCompliance` and shows pass/fail per finding *(JL SP 2025-26 / 2026-27 shipped; G4b: 22 more profiles deferred)*
- [x] Sign-off persists and survives reload
- [x] Export JSON for diffing against handbook edits

---

### 3.2 Mode B — My custom profiles (coach library)

Purpose: create, name, and reuse **custom profile** templates. Applying a template copies rules onto the
**open program**. Full **sentence builder** lives here — not on Program tab.

**Builder model (locked 2026-07-25):** see `CUSTOM_PROFILE_RULE_BUILDER.md` §3.0–§6.3.

- **Shortcuts** — dimension pickers (jump mandatory/block grids; spin F/C + grid in R2b) compile to
  `rules[]`.
- **Rule rows** — `[Effect] | [Subject] | [Target] | [Value · grace]` per line (R2a+).
- **Exceptions** — optional `WHEN … THEN …` on the same sentence shape (R3).

The **Profiles** inspector (Mode A) and the Custom scope registry share the same dimension axis names
(Duration, Jumps, Spins, Sequences, Elements). Maintainer reads full ISU JSON; coach authors marginal
rules only.

#### 3.2.1 Layout (target — R2a+)

```text
┌─ Library (master) ─────────┬─ Editor (detail) ─────────────────────────┐
│  [ + New custom profile ]  │  Name [ Club meet rules              ]   │
│  … template list …         │  ▾ Jumps (shortcut grids)              │
│                            │  RULES — sentence rows [ + Add rule ]    │
│                            │  ▾ Exceptions (R3)                     │
│                            │  [ Apply to program ] [ Duplicate ] …  │
└────────────────────────────┴────────────────────────────────────────┘
```

*Current (R1):* library + detail with jump shortcut grids and “Other rules” chips; rule rows land in R2a.

#### 3.2.2 Acceptance (Mode B)

- [x] CRUD custom profile templates in coach prefs
- [x] Apply template → copies to `doc.ruleset.overlay`
- [x] Program tab pick does not mutate library
- [x] Empty library state with clear CTA

---

## 4. Context → Program tab (custom profile attach)

**Single Requirements profile block** — no separate “Marginal rules” section.

```text
┌─ Requirements profile ────────────────────────────────────────────────┐
│  Resolution [ Auto ▾ | Manual ]                                         │
│  Profile     [ derived id ]  OR  [ manual ISU profile ▾ ]               │
│  Custom profile [ None ▾ ]   ← library templates only; Clear implicit   │
│  footnote: Manage custom profiles in Settings → Compliance              │
└─────────────────────────────────────────────────────────────────────────┘
```

- **None** — clears `doc.ruleset.overlay`
- **Template pick** — copies snapshot from `coachPrefs.overlayTemplates` (no live link)
- **No inline constraint editor on Program tab** — edit in Settings
- Confirm before discipline/gender/season/segment change when a custom profile is attached

---

## 5. Protocol — compliance review

Elevate review without duplicating Settings.

### 5.1 Chrome

- When `!isCompliant`: badge on Protocol pane header or CollapsibleSection **Compliance** (already partially exists).
- **Sticky ruleset strip** above lower sections:

```text
┌────────────────────────────────────────────────────────────────────────┐
│ Rules: isu.singles.2026-27.junior.ladies.fs (auto)                     │
│ Custom: Club meet — no features                                        │
│ [ Open program context ]  [ Edit custom profile ]  → Settings Compliance │
└────────────────────────────────────────────────────────────────────────┘
```

### 5.2 Findings list

Group by source, not flat pass/fail:

```text
COMPLIANCE
├── Base profile (ISU)
│   ✓ Duration 165s within 160±10s
│   ✗ 2 jumping passes; profile requires 3
└── Custom profile
    ✗ No spin features — FSSp4 uses features
```

Optional later: click finding → select event on timeline.

### 5.3 Acceptance (Protocol)

- [x] Ruleset strip shows base + overlay labels
- [x] Findings tagged `base` vs `overlay`
- [x] Unresolved profile shows existing warn banner (promoted)

---

## 6. Work packages

### WP-G0 — Codify surfaces *(this session)*

- [x] `docs/SETTINGS_SURFACE.md`
- [x] `docs/COMPLIANCE_PLAN.md`
- [x] Update `EDGES_CONFIG_SURFACE_PLAN.md` status table
- [x] Fix `STUDIO_CHROME.md` / `DESIGN_CONTROLS.md` Config drift

### WP-G1 — Overlay schema + one constraint kind

| Unit | Acceptance |
|------|------------|
| G1a `compliance-overlay.schema.json` | Validates example overlays in CI |
| G1b `doc.ruleset.overlay` additive type | Older files load with `overlay: undefined` |
| G1c `spin.noFeatures` in TS + Python | Gold fixture: legal program pass, violating spin fail |
| G1d `checkCompliance` merges overlay | Findings include `source: 'base' \| 'overlay'` |
| G1e `coachPrefs.overlayTemplates` | Load/save/reset in preferences seam |

### WP-G2 — Program tab attachment UI

| Unit | Acceptance |
|------|------------|
| G2a Custom profile row in Requirements block | `None` + library template pick |
| G2b Clear on None | Removes `doc.ruleset.overlay` |
| G2c Confirm on axis change | When custom profile attached |
| G2d Round-trip `.edges` | Custom profile survives export/open |

### WP-G3 — Settings Compliance: My custom profiles

| Unit | Acceptance |
|------|------------|
| G3a Segment Profiles \| My custom profiles | Default: custom profiles |
| G3b Template cards + full editor | CRUD in Settings only |
| G3c Apply to open program | From Settings when doc loaded |

### WP-G4 — Settings Compliance Mode A (profile sign-off)

| Unit | Acceptance |
|------|------------|
| G4a Master–detail profile list + filters | All bundled profiles |
| G4b Dimension tab inspector | No raw JSON primary |
| G4c Fixture runner | Legal + adversarial per profile |
| G4d Sign-off persistence | `review` block + pending badge |
| G4e `docs/COMPLIANCE_ACCEPTANCE.md` | Per-profile checklist template |

### WP-G5 — Protocol review polish

| Unit | Acceptance |
|------|------------|
| G5a Ruleset strip | Base ISU + custom profile label |
| G5b Grouped findings | base / custom (`source: overlay` in code) |
| G5c Links to Program / Settings | Footnotes |

### WP-G6 — Constraint vocabulary expansion

| Unit | Acceptance |
|------|------------|
| G6+ | Additional kinds per §1.4 with schema + parity tests each |

**Sequencing:** G0 → G1 → G2 ∥ G3 → G4 → G5. G6 ongoing.

---

## 7. Testing & gold sets

| Layer | Test |
|-------|------|
| Profile schema | Existing `requirements-profile-schema-test.ts` |
| Overlay schema | New `compliance-overlay-schema-test.ts` |
| Constraint kinds | One legal + one violating fixture per kind in `data/fixtures/compliance/` |
| Profile sign-off | Fixture ids referenced in `review.fixtureIds` |
| Round-trip | `format-roundtrip-test` includes `ruleset.overlay` |
| Parity | `ci_gate.py` python ↔ TS on overlay merge |

Maintain `_TO_REVIEW.csv` for profiles pending handbook verification (profile id, season, manual_tag).

---

## 8. Non-goals (v1)

- Generic visual rule builder / Blockly
- Coach authoring **full** ISU profiles in UI (bundled data only; export JSON for maintainers)
- Ice dance profiles until discipline axis ships
- Jurisdiction overlays (`deu.*`, `usfs.*`) until axis exists
- Click-to-select element from compliance finding (defer to G5 optional)
- Blocking program export on unsigned base profile

---

## 9. Resolved decisions (2026-07-24)

| Topic | Decision |
|-------|----------|
| Unsigned bundled profile | **Warn only** — compliance still runs; badge “profile not verified” |
| Overlay on shared `.edges` | **Editable** — travels on program; recipient may change marginal rules |
| Optimizer + custom profile | **Illegal badge** on swap proposals that violate modifier (v1) |
| Maintainer profile tools | **Structured dimension editors** — no raw JSON primary; export for diff |
| Settings Compliance default | **My custom profiles** on open; Profiles secondary |
| Profiles layout | **Master–detail** (list left, dimension tabs right) |
| Program custom profile UI | **Third row** in Requirements profile block (`None` + library pick); **no editor** on Program tab |
| Ruleset axis change | **Confirm** before discipline/gender/season/segment change when custom profile attached |
| Constraint kind picker | **Chips** when ≤8 kinds; dropdown when more |
| Protocol ruleset strip | **Always show**; Compliance section **collapsed** by default |
| Profile sign-off access | **Anyone local** — no auth gate in v1 |

---

## 10. Related files

| Path | Role |
|------|------|
| `data/schema/requirements.schema.json` | Bundled profile shape |
| `data/profiles/*.json` | ISU profiles |
| `app/src/lib/engine/compliance.ts` | Checker (merge point) |
| `app/src/lib/studio/rulesetResolver.ts` | Base profile resolution |
| `app/src/lib/components/athlete/ProgramSettingsPanel.svelte` | Program context UI |
| `app/src/lib/components/settings/SettingsCompliancePanel.svelte` | Settings tab (stub) |
| `app/src/lib/components/ProtocolPanel.svelte` | Runtime review |
