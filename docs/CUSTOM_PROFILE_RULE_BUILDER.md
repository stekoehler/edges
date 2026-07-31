# Custom profile rule builder — architecture plan

*WP-G follow-on. Companion to `docs/COMPLIANCE_PLAN.md`.*

*Last updated: 2026-07-30 (R2b spin shortcuts shipped)*

---

## 0. Shipped status

| Phase | Status | Notes |
|-------|--------|-------|
| **R0** | **Shipped** | Schema v2, evaluator registry, v1 migration, TS + Python parity, CI tests |
| **R1** | **Shipped** | Jump mandatory + block shortcut grids |
| **R2a** | **Shipped** | `CustomProfileRuleRow`, `duration.total` + `graceSec`, Rules section |
| **R2b** | **Shipped** | Spin shortcuts (F/C pills, combo toggles, type×level block grid) |
| **R2c** | Next | Count rows (passes, spin count, StSq) |
| **R3–R5** | Planned | WHEN / exceptions, base diff |

**R1 jump UI (locked):**
- Two collapsible subsections under **Jumps**: **Mandatory** (per-cell + column toggle) and **Block**
  (per-cell + row tier + column toggle). Row-tier bulk toggle applies to **block only** — requiring an
  entire revolution tier is not a valid coach intent.
- All jumps **allowed by default**; blocklist only. No allowlist UI in v1 (engine still supports allow
  mode for fixtures / migration).
- Grid reuses athlete **Known elements** roster matrix (4×6, T/S/Lo/F/Lz/A × 1–4). **Euler excluded**
  (not a scored solo jump).
- Rules persist as at most two `jump.code` rows: `effect: require` (mandatory) and `effect: forbid` +
  `listMode: block`. Legacy `jump.axel` / `jump.rotation` profiles map onto grid state on read.

**Modularity split (locked 2026-07-25):**
- **Engine** — generic sentence: optional `when` + `effect` + `scope` + `target` + `value` / grace.
- **UI** — two tiers on the same `rules[]` array:
  1. **Shortcuts** — dimension pickers (jump grids, spin F/C pills) that compile to rule rows.
  2. **Rule rows** — genuine builder: `[Effect] | [Subject] | [Target] | [Value?]` per line.
- **Exceptions (R3)** — same sentence shape with a **WHEN** prefix (`if this, then that`).

Not one bespoke screen per coach sentence; not a visual programming language either.

---

## 1. Problem statement

The shipped G3 editor uses **fixed constraint kinds** (`spin.noFeatures`, `element.forbiddenTypes`,
`jump.maxRevolution`). Each new coach need required a new `kind`, schema change, and Python↔TS parity
work. That does not scale to the real coach mental model:

- “Must have one Axel”
- “No triples”
- “Program under 2:30”
- “No choreo sequence”
- “At least three spins, all different”

Those rules span the **same dimensions** the ISU base profile already expresses (duration, jumps, spins,
sequences, element counts) — plus **element-level** allow/block lists. Coaches need a **flexible rule
builder**, not a growing menu of bespoke chips.

The reference pattern (exceptions + constraint rows + priority) is useful as a **pattern**, not a product
to copy. EDGES rules are about **figure skating program structure**, not driver traits.

---

## 2. Design goals

| Goal | Implication |
|------|-------------|
| Coach can express marginal rules without engineering | Generic predicate model + dimension-aware UI |
| Rules stack on ISU base — never replace it | Custom profile = additive constraints only (v1) |
| Same checker for Protocol + Optimizer | One evaluation pipeline; findings tagged `overlay` |
| Rules are data (E2) | JSON schema; values in data, logic in engine |
| R7 forward compatibility | Add fields/kinds; never repurpose |
| CI parity | Every evaluator in TS + Python + gold fixture |

**Non-goals (v1 builder):** visual Blockly, free-text expressions, authoring full ISU profiles in the
builder, jurisdiction packs (`deu.*`).

---

## 3. Conceptual model

### 3.0 Sentence grammar (locked 2026-07-25)

Every enforceable statement is one **sentence**. Optional condition + action:

```text
[WHEN predicate?]  [EFFECT]  [SUBJECT / scope]  [TARGET]  [VALUE · GRACE?]
```

**Coach-facing patterns map to the same encoding:**

| Coach UI row | Encoding |
|--------------|----------|
| **Force** \| Jump \| 2A | `require` · `jump.code` · `{ codes: ['2A'] }` |
| **Block** \| Spin \| Fly-in (F) | `forbid` · `spin.features` · `{ features: ['flyIn'] }` |
| **Block** \| Element type \| Choreo | `forbid` · `element.type` · `{ types: ['choreo_sequence'] }` |
| **Set** \| Duration \| 2:30 ± 5s | `max` · `duration.total` · `value: 150` · `graceSec: 5` |

**“If this, then that”** is not a third rule type — it is the same sentence with `when` populated
(phase **R3**). Default rules always apply; exception rules override when the predicate matches.

```text
WHEN [any triple in program]
THEN Block · Jumps · row 4 (all quads)
```

### 3.1 Three-level hierarchy (exception-hierarchy pattern, domain-shaped)

```text
Custom profile
├── Rules[]           ← default policy (what coach wants)
└── Exceptions[]      ← override rules when a condition matches (later phase)
```

**Rule** — one enforceable statement:

```text
[EFFECT] [SCOPE] [TARGET] [VALUE?]
  must     jump      axel      exactly 1
  mustNot  jump      rotation  ≥ 3
  must     duration  total     ≤ 150 sec
  mustNot  element   code      3Lz
```

**Effect** (coach language → internal):

| Coach says | `effect` | Checker |
|------------|----------|---------|
| Must have / require | `require` | FAIL if condition not met |
| Must not / forbid | `forbid` | FAIL if condition met |
| At least / minimum | `min` | FAIL if count &lt; value |
| At most / maximum | `max` | FAIL if count &gt; value |
| Exactly | `exact` | FAIL if count ≠ value |

**Scope** — which dimension of the program is evaluated (mirrors base profile inspector tabs):

| Scope id | Examples | Evaluator reuses |
|----------|----------|------------------|
| `duration.total` | 2:30 ± 5s | `compliance.ts` duration check |
| `jump.passes` | exactly 3 jumping passes | jump pass counter |
| `jump.axel` | must include 2A | axel detection |
| `jump.soloNonAxel` | at least one solo non-axel | existing jump rules |
| `jump.combination` | one combination | combo counter |
| `jump.rotation` | no triples (max 2 rev per leg) | `parseSingleJump` |
| `jump.code` | allow/block specific codes | catalogue codes |
| `spin.count` | min 3 spins | spin counter |
| `spin.distinct` | all different abbreviations | distinct spin types |
| `spin.match` | flying spin required | spin match DSL |
| `spin.features` | no fly-in / change foot | `spinCodeHasFeatures` |
| `sequence.step` | step sequence count | sequence counter |
| `sequence.choreo` | choreo forbidden in SP | type presence |
| `element.type` | forbid `choreo_sequence` | element type scan |
| `element.code` | forbid `3Lz` | code denylist |
| `element.scoredCount` | N scored elements | element pass count |

**Target** — optional refinement within scope (code, type, spin match op, axel variant).

**Exception** (phase R3) — same shape as Rule, plus:

```typescript
when?: RulePredicate   // bounded vocabulary — see §3.4
priority?: number      // higher wins when rules conflict within custom profile
```

Exceptions are for *within-profile* overrides (“normally no triples, except when…”) — not for
overriding ISU base requirements in v1.

### 3.4 WHEN predicate vocabulary (R3 — start small)

Coaches rarely need arbitrary logic. Initial predicates:

| Coach says… | Predicate id | Notes |
|-------------|--------------|-------|
| In short program | `segment.short` | From `doc.competition.segment` |
| If jump code present | `element.code.present` | e.g. when 3Lz in program |
| If any triple exists | `jump.rotation.any` | max rev ≥ 3 on any solo leg |
| If quad exists | `jump.rotation.any` | threshold 4 *(later)* |

**Rule:** if a WHEN cannot be expressed with this list, add a predicate id + evaluator — not free text.

### 3.5 Four registries (how we cover all bases)

New coach needs = new **scope** (or predicate), not a new UI paradigm.

| Registry | Contents | Grows? |
|----------|----------|--------|
| **Effects** | `require` · `forbid` · `min` · `max` · `exact` | Fixed (5) |
| **Scopes** | `duration.total`, `jump.code`, `spin.features`, … | Slowly — mirrors ISU dimensions |
| **Target pickers** | scope → UI widget (grid, pills, stepper, checkboxes) | One per scope family |
| **WHEN predicates** | segment, code present, rotation threshold, … | R3+; bounded list |

Scope registry entry shape (implementation target):

```typescript
interface RuleScopeDefinition {
  id: RuleScopeId
  label: string           // coach: "Jumps", "Duration", …
  dimension: 'program' | 'jumps' | 'spins' | 'sequences' | 'elements'
  allowedEffects: RuleEffect[]
  targetPicker: 'jumpGrid' | 'spinFeatures' | 'spinGrid' | 'duration' | 'typeChecklist' | 'count' | …
  description: string
}
```

**Coverage ceiling:** everything the ISU base profile already expresses, plus element-level
force/block. If it does not map to a scope in the table below, that is a scope-add signal — not a
new chip `kind`.

### 3.2 Allow / block lists (your framing)

Element-level lists are a **special case** of scope + effect, not a separate system:

| Coach intent | Rule encoding |
|--------------|---------------|
| Block list of codes | `forbid` + `jump.code` / `element.code` + targets[] |
| Allow list only these codes | `require` all program elements ∈ allowlist OR `forbid` any ∉ allowlist |
| Must have one Axel | `require` + `jump.axel` + `exact: 1` |
| Must not have triples | `forbid` + `jump.rotation` + `min: 3` |

**Counts** attach to scopes that are naturally numeric (`spin.count`, `jump.passes`, `sequence.step`).

---

## 4. Proposed data shape (additive)

Keep `ComplianceOverlay` container; replace `constraints: ComplianceConstraint[]` union growth with
**rules** array. Legacy kinds remain valid (migration maps old kinds → rules on read).

```typescript
interface ComplianceOverlay {
  id: string
  label: string
  schemaVersion?: 2                    // absent = v1 chip kinds
  rules: CustomProfileRule[]
  exceptions?: CustomProfileException[] // phase R3
  extendsProfileId?: string
  createdUtc?: string
  updatedUtc?: string
}

interface CustomProfileRule {
  id: string                          // uuid per rule row
  effect: 'require' | 'forbid' | 'min' | 'max' | 'exact'
  scope: RuleScopeId
  target?: RuleTarget
  value?: number | string | string[]
  message?: string                    // coach override for Protocol finding
}

interface RuleTarget {
  codes?: string[]
  types?: ElementType[]
  spinMatch?: { op: 'prefix' | 'contains' | 'abbrev_not_prefix'; value: string }
  axelCode?: string                   // default 2A
}

interface CustomProfileException extends CustomProfileRule {
  when: RuleWhen
  priority: number
}
```

Schema: `data/schema/compliance-overlay.schema.json` — versioned `oneOf` for v1 constraints vs v2 rules.

---

## 5. Evaluation pipeline

```text
checkCompliance(doc)
  → base profile findings (source: base)
  → evaluateCustomProfile(doc.ruleset.overlay)
       for each rule in order:
         finding = evaluators[rule.scope](doc, rule)
       for each exception (R2):
         if when.matches(doc): apply exception instead
  → overlay findings (source: overlay)
```

**Evaluator registry** — one module per scope family; each registered in TS + Python:

```text
app/src/lib/engine/customProfile/
  evaluators/
    duration.ts
    jump.ts
    spin.ts
    sequence.ts
    element.ts
  evaluate.ts          ← dispatch by scope
  migrateV1.ts         ← spin.noFeatures → rule row
```

Reuse existing `compliance.ts` helpers where possible — custom profile should **call into** shared
counting/matching functions, not duplicate logic.

---

## 6. UI plan

### 6.1 Two tiers, one `rules[]` array

```text
┌─ Custom profile: Club meet rules ─────────────────────────────────────┐
│  Name [ … ]                                                          │
├──────────────────────────────────────────────────────────────────────┤
│  ▾ JUMPS  (shortcuts — compile to rules[])                           │
│      Mandatory grid · Block grid                                       │
├──────────────────────────────────────────────────────────────────────┤
│  RULES (always apply)                                                │
│  ┌ Row 1 ───────────────────────────────────────────────────────────┐  │
│  │ [Block ▾] [Jumps ▾] [Jump codes ▾]  [grid / picker…]   [Remove]│  │
│  └────────────────────────────────────────────────────────────────┘  │
│  ┌ Row 2 ───────────────────────────────────────────────────────────┐  │
│  │ [Set ▾]   [Duration ▾]  [2:30]  [± 5s grace]            [Remove]│  │
│  └────────────────────────────────────────────────────────────────┘  │
│  [ + Add rule ]                                                      │
├──────────────────────────────────────────────────────────────────────┤
│  ▾ EXCEPTIONS (if … then …)                          [R3 — collapsed]│
│  ┌ Row A ───────────────────────────────────────────────────────────┐  │
│  │ WHEN [Any triple ▾]  THEN [Block ▾] [Jumps ▾] [Quads row]      │  │
│  └────────────────────────────────────────────────────────────────┘  │
├──────────────────────────────────────────────────────────────────────┤
│  [ Apply to open program ]  [ Duplicate ]  [ Delete ]                │
└──────────────────────────────────────────────────────────────────────┘
```

- **Shortcuts** (R1 jumps, R2 spins) read/write the same `rules[]` as rule rows — no duplicate truth.
- **Rule rows** are the general builder; shortcuts are optional speed paths for high-frequency edits.
- **Add rule** flow: pick effect → pick subject (scope) → registry renders target picker → optional value/grace.

### 6.2 Rule row field grammar (locked)

| Coach column | Internal | Picker |
|--------------|----------|--------|
| Force / Block / At least / At most / Exactly | `effect` | Segment or dropdown |
| Element type / subject | `scope` | Grouped dropdown (Duration, Jumps, Spins, …) |
| Specific element or feature | `target` | Scope-specific (grid, F/C pills, types, codes) |
| Count / duration / grace | `value`, `graceSec` | Stepper, M:SS, ±seconds |

| Scope family | Fields shown |
|--------------|--------------|
| Duration | effect (max/min/exact) + seconds + `graceSec` optional |
| Jump codes | require/forbid + jump roster grid |
| Jump rotation / passes / combo | effect + count or rev cap |
| Spin features | require/forbid + F/C pills (Design spin builder grammar) |
| Spin code | require/forbid + spin type×level grid |
| Element type | forbid/require + type checkboxes |
| Sequence | count or forbid choreo |

Use **catalogue-assisted pickers** (existing SOV data) — never raw code typing as primary.

### 6.3 Fit with Settings → Compliance (see `COMPLIANCE_PLAN.md` §3)

| Mode | Who | Builder role |
|------|-----|----------------|
| **Profiles** | Maintainer | Read-only **dimension inspector** on full ISU JSON — same axis names as scope registry |
| **Custom** | Coach | **Sentence builder** + shortcuts on partial `ComplianceOverlay.rules[]` |

The Profiles inspector tabs (Duration, Jumps, Spins, …) and the Custom scope registry are
**the same mental model**: maintainer reads the full ISU document per dimension; coach authors marginal
rules per dimension. Custom never authors a full ISU profile.

### 6.4 Confirm dialogs

All destructive actions use `ConfirmDialog` (in-app overlay) — no `window.confirm`. Same component for
delete profile, axis change with custom profile attached, discard unsaved rules.

---

## 7. Phased delivery

| Phase | Scope | Acceptance |
|-------|-------|------------|
| **R0** | Schema v2 + evaluator registry + migrate v1 kinds | ✅ Shipped |
| **R1** | Jump shortcuts (mandatory + block grids) | ✅ Shipped |
| **R2a** | Rule row UI + `duration.total` + grace | ✅ Shipped |
| **R2b** | Spin shortcuts (F/C + spin grid) + spin scopes | Feature forbid common case (§12) |
| **R2c** | Count rows (passes, spin count, StSq) | Numeric requirements without new chip kinds |
| **R3** | `when` predicates + exception list | True if/then chaining |
| **R4** | “Start from base diff” | Import marginal rules from resolved ISU profile as editable rows |
| **R5** | Exception UI polish | Only if R3 proves insufficient |

**Do not** expand the v1 chip `kind` list further — freeze at three kinds; new coach needs go through
the builder phases above.

---

## 8. Testing strategy

| Layer | Approach |
|-------|----------|
| Per scope evaluator | Legal + violating mini-fixture in `data/fixtures/compliance/rules/` |
| Migration | v1 overlay JSON → v2 rules round-trip |
| UI | Scripted test: create profile with two rules, apply, `checkCompliance` findings |
| Parity | `ci_gate.py` python ↔ TS on each evaluator |

Grow `_TO_REVIEW.csv` for coach-authored profiles that need handbook verification.

---

## 9. Open questions (need product call)

1. **Allow lists vs block lists** — when coach says “only these jumps allowed,” is that a hard allowlist
   (everything else forbidden) or guidance (warn only)? Recommendation: **FAIL** for allowlist violation
   in v1 — same as ISU checker strictness.

2. **Weakening base profile** — can a custom rule contradict ISU (e.g. “only 2 jumping passes” when
   base requires 3)? Recommendation: **allow** but surface both failures — coach owns marginal rules;
   base failures still show under “Base profile (ISU)”.

3. **Exception priority** — defer until a real coach brief needs it (R3).

4. **Program tab** — stays pick-only; builder remains Settings-only (locked decision).

---

## 10. Related files

| Path | Role |
|------|------|
| `docs/COMPLIANCE_PLAN.md` | North star, surfaces, terminology |
| `data/schema/compliance-overlay.schema.json` | Overlay / rules schema |
| `app/src/lib/engine/compliance.ts` | Base profile checker (reuse helpers) |
| `app/src/lib/engine/complianceOverlay.ts` | Current v1 overlay (to migrate) |
| `app/src/lib/components/settings/ComplianceCustomMode.svelte` | Builder UI (replace incrementally) |
| `app/src/lib/components/studio/ConfirmDialog.svelte` | In-app confirms |

---

## 11. Immediate next step

**R2a** — `CustomProfileRuleRow` component + scope/effect registry shell; first row type: **Set ·
Duration · grace**. Jump grids remain shortcuts that sync to `rules[]`.

---

## 12. R2 design notes — spins (maintainer input, 2026-07-24)

**Reference UI:** Design → Element builder → **Spins** tab (`ElementBuilder.svelte` spin mode) — the
pill row for **F** (fly-in), **C** (change of foot), spin type (USp / LSp / CSp / SSp / CoSp), and
level (0 / B / 1–4).

**Intent for custom profile spins:** mirror the jump mandatory/block framing, but spins are often
constrained at **feature** level rather than whole spin codes:

| Coach says | Likely rule | UI |
|------------|-------------|-----|
| No fly-in spins | `forbid` + `spin.features` (fly-in) | Toggle **F** off / blocked |
| No change of foot | `forbid` + `spin.features` (change foot) | Toggle **C** off / blocked |
| Must include a flying spin | `require` + `spin.match` or feature require | Toggle **F** mandatory |
| This spin type/level not allowed | `forbid` + spin code or type×level grid | Block cell on spin roster grid |

**Product call (locked for R2 planning):** feature forbids (**F**, **C**) are the common case — not
every marginal spin rule is “block USp3”. Reuse the Design spin builder control grammar in Settings
(mandatory vs block sections, same collapsible pattern as jumps). Engine already has `spin.features`
evaluator; extend targets if we need per-feature forbid rather than all-features-off.

**Not in scope for first R2 slice:** combo-spin construction rules, full spin-match DSL in the builder.

**R2b addition (2026-07-30) — conditional F/C:** ISU novice profiles often require fly-in on one spin but forbid it on
change-of-foot combos (and vice versa). Custom profiles encode this with `target.when`:

| Coach UI toggle | Rule encoding |
|-----------------|---------------|
| No fly-in on change-of-foot spins | `forbid` · `spin.features` · `{ features: ['flyIn'], when: { changeFoot: true } }` |
| No change of foot on fly-in spins | `forbid` · `spin.features` · `{ features: ['changeFoot'], when: { flyIn: true } }` |

**Base profile gap (known):** bundled ISU profiles still use string `match` (`prefix "F"`, `contains "Co"`) and do not
verify that a flying spin lacks change of foot — e.g. `FCCoSp4` can satisfy “flying camel required.” Structured
`spinBuild` matchers on requirements profiles are a follow-on (not R2b).

---
