# Optimizer Input Scope — Manual Now, Auto-Import Later (SCOPED)

## The principle
Ship a useful optimizer TODAY with manual inputs; structure the data so a single parsed scoresheet
(v1.5) and full auto-import from deu-s.de (later) slot in WITHOUT reworking the optimizer. Achieved by
making all three input tiers write the SAME athlete-profile shape.

## Three input tiers, one shape
| Tier | When | Source | Confidence | What the coach does |
|---|---|---|---|---|
| **1 — Manual** | v1, now | coach types values | `assumption` | Enters GOE + outcome-probability assumptions per element |
| **2 — Single scoresheet** | v1.5, prep now | one parsed protocol | `single-sample` (n=1) | Reviews seeded numbers from one real competition, adjusts |
| **3 — Auto-import** | later | deu-s.de aggregation | `multi-sample` (n=k) | Reviews auto-filled profile across many competitions |

## The mechanism that makes it work: every estimate is a wrapper
Each numeric input is `{ value, source, confidence, n?, asOf? }` — NOT a bare number. The optimizer
reads `.value` and surfaces `.confidence`; it does not care about origin. Proven: manual (60% clean,
GOE 0.50, `assumption`), one-scoresheet (100%/1-sample, GOE 0.83, `single-sample`), and auto-import
(58%/n=12, GOE 0.71, `multi-sample`) all read through the SAME optimizer code. **Tier 3 replaces Tier
1 with zero optimizer changes.**

## What v1 (manual) covers now
- Per-element **outcome distribution** (clean / quarter / under / downgrade / fall) — misses degrade
  softly, valued via the catalogue's derived variants (not zero). Coach sets these.
- Per-element **expected GOE** — coach's assumption.
- **PCS baseline** (SkatingSkills / Composition / Presentation) — coach's assumption; sets the risk budget.
All immediately usable; no data dependency. The optimizer already runs on these fields.

## What "prep for auto-import" means concretely (do now, cheaply)
- **Schema is ready:** `athlete.schema.v0.3.json` defines the tiered shape with source/confidence.
- **Single-scoresheet parser is the bridge, not the pipeline:** target ONE protocol (PDF/web row
  extraction), map its element calls + GOE + PCS into the profile as `single-sample` estimates. This
  is far smaller than the full deu-s.de aggregation and de-risks the field mapping early.
- **manualOverride precedence:** a coach-set value is flagged and PRESERVED across re-imports; auto-
  import fills only fields the coach hasn't overridden. Coaches never lose their judgment to a data refresh.
- **Confidence is shown, not hidden:** the UI must display whether a number is a guess, one sample, or
  aggregated — especially given small-sample reality (a junior may have ~6 comps/season).

## Deferred to auto-import (later, gated)
- Multi-competition aggregation from deu-s.de → `multi-sample` estimates with n and recency weighting.
- Consent gating (see DATA_IMPORT_AND_PCS.md): named minors + national squad on a third-party site;
  safe default is a coach's OWN athlete only.

### Development trajectory factor (young/rapidly-developing athletes)
**Why this is a correction, not a feature.** The tiered model implicitly assumes past performance
predicts future performance. For a senior that's ~fine; for a rapidly developing ~12-year-old it's
actively WRONG — and the failure mode is nasty: a `multi-sample, n=12` estimate looks MOST trustworthy
while being MOST stale. A junior at 40% clean on a 3Lz last autumn may be at 75% by spring; the season
average both understates them and hides its own staleness behind a high sample count. **High n
masquerading as high accuracy is the trap.**

**Core inversion:** for a developing skater, **recency dominates volume** — 3 competitions this month
beat 12 across 18 months, because the athlete who skated the early ones no longer exists in the same
form. This inverts the usual "more data = better" that the estimate wrapper currently encodes.

**Three mechanisms (build later, calibrate with coaches):**
1. **Recency-weighted aggregation**, not flat averaging — recent comps weighted far more; weighting
   curve STEEPER for younger/faster-developing athletes (a 25yo averages flat; a 12yo decays fast).
   **Off-season boundary = discontinuity, not smooth decay.** A ~7-month gap (last comp ~March →
   new season ~October) lands in the off-season, when developing skaters change MOST (growth, summer
   drilling, new choreo). So last season's final result can be the MOST stale exactly when a coach
   reaches for it to plan the new season. Rule: an estimate crossing an off-season boundary drops a
   confidence notch regardless of n, and is flagged "pre-season data — verify against summer training."
2. **Cautious trend extrapolation** — if land rate climbs 40→55→70, the honest next-comp estimate is
   likely ABOVE 70, not the 55 average. But show a TRAJECTORY, not a false-precision point: a growth
   spurt or injury can reverse it overnight. Never present extrapolated improvement as certainty.
3. **Age/maturation input** — a developmental-stage marker sets how aggressively (1) and (2) apply.
   The MECHANISM is buildable; the CURVE SHAPES need real coach domain expertise to calibrate.

**Confidence semantics change for young athletes:** `n` alone must NOT drive confidence — it must be
combined with recency and developmental stage. A stale high-n estimate for a developing skater should
read as LOW confidence, not high. This is a change to how confidence is computed, not just displayed.

**Consent gets SHARPER, not softer:** this MODELS the developmental trajectory of a named child —
projecting future performance, not just recording past. A coach tracking their OWN skater's progress
is healthy; anything resembling ranking/scouting other people's developing children is not. GATING.

## Files
- `athlete.schema.v0.3.json` — tiered athlete-profile schema (estimate wrappers, PCS baseline, provenance).
- Supersedes the flat `athlete.example.json` (which used a single landRate — kept as a legacy example).

## Sequencing
1. Manual optimizer on the new schema (now). 2. PCS model into the scorer (needed for headroom).
3. Single-scoresheet parser (bridge). 4. deu-s.de auto-import (later, after inspection + consent).
