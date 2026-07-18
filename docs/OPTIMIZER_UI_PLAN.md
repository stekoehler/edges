# Optimizer-in-UI — Implementation Plan (for composer agent)

*Roadmap #4. Lands AFTER the governance gate (which it inherits). Turns the proven Python/TS EV
optimizer into a Studio advisor. Coach stays author; optimizer advises.*

## Scope (user-locked)
- **Element suggestions only.** For a given element slot, propose ranked alternatives from the athlete's
  roster. NOT whole-program generation.
- **Whole-program generation is BLOCKED** — deliberately, until there's genuine understanding of the
  program's artistic dimension (music, vibe, composition). That needs LLM functionality wired (O19);
  proposing a "complete program" while blind to artistry yields technically-optimal, artistically-dead
  output. Honest boundary, not a technical limit. Do not build a whole-program path now.
- **Propose only** — see the hard guarantee below.
- **Consent-gated** — it's a personalized feature (uses land rates / outcome distributions / PCS).

## Four hard requirements (each is a trap if left implicit)

### 1. Per-slot advisor, not program generator
Input: a selected element (or empty slot) in the current program. Output: ranked alternative elements
that could fill THAT slot, each with its value to THIS athlete. The coach picks; nothing auto-fills.

### 2. "Propose only" = NO write path, not a mode flag
The optimizer must be physically incapable of mutating the document. It READS (roster, PCS, profile,
current program) and RETURNS ranked proposals as data. The ONLY thing that applies a proposal is the
coach triggering the EXISTING element-edit action (which already has undo / autosave / versioning).
- Do NOT give the optimizer a write path guarded by a flag — someone will later wire "apply all" that
  bypasses the coach. Keep proposal-generation and application in separate modules.
- Applying a suggestion = the same code path as manually editing that element. No special "optimizer
  apply." This means undo/version/parity all work for free.

### 3. Consent gates the RUN, not the render
The optimizer is personalized (land rates, PCS baseline = real athlete data). Per GOVERNANCE_GATE_SCOPE:
- Check `provenance.consent.status === "granted"` at the ENTRY of the optimizer call.
- Not granted → refuse to compute; render "Consent required for [athlete]" in the panel; do NOT run
  and hide. CI: optimizer + non-consented athlete → asserts refusal, not a warning.

### 4. Graceful degradation on data quality + honest confidence
The EV model wants the full outcome distribution (clean/q/under/downgrade/fall — misses degrade softly,
not to zero). Most athletes won't have it yet.
- Full outcome distribution present → full EV.
- Only land rate present → simpler land-rate EV.
- Neither → cannot personalize; show the generic base value only, labelled as not athlete-specific.
- ALWAYS surface the `confidence` field from the estimate wrapper (assumption / single-sample /
  multi-sample / multi-sample-stale). Never present a rough estimate as precise.

## Ranking & display (user: both absolute + delta, color-coded)
Per proposed alternative, show:
- **Δ vs. current** (primary, the actionable number): expected-value gain/loss vs. the element currently
  in the slot. This is what color-codes: green = gain, red = loss, neutral = ~even.
- **Absolute EV** (secondary): the option's own expected value, for context.
- **Confidence treatment (REQUIRED, not optional):** color encodes GAIN, but confidence rides alongside
  visually — low-confidence estimates render muted/hollow/hatched, not solid. A big +Δ from one
  competition's data must NOT look identical to a big +Δ from a solid multi-sample estimate. Without
  this, color confidently points a coach at a swap built on thin data. Same false-precision discipline
  held throughout.
- **Compliance flag:** see [Per-slot compliance semantics](#per-slot-compliance-semantics) below — only
  flags swap-introduced violations; deferred while elements are still off-ice.
- **Physics flag (bonus, data already exists):** if an alternative can't follow the prior element's exit
  (metadata.physics.tier1 — e.g. needs a connector), note it. A suggestion that's mechanically awkward
  is worth flagging even if scored higher. **Impossible combo legs** (e.g. `2F+2F`, `2F+2Lz` without
  `1Eu`) are **excluded** from the advisor — not shown with a physics warning.

Sort: by Δ descending by default; let the coach re-sort by absolute EV or confidence.

## Per-slot compliance semantics

*Shipped 2026-07-18. Documents why the advisor does not flag whole-program gaps (e.g. missing jump
passes) on unrelated slots (e.g. spins) while the canvas is still being built.*

### Problem (UX)

The compliance checker is **program-level**: it evaluates the whole sheet (jump pass count, spin
distinctness, duration, etc.). The per-slot advisor runs that checker on a **hypothetical swap** —
clone the document, change one element code, re-check.

Early builds flagged every candidate **ILLEGAL** whenever the *current* program was incomplete or
already failing — e.g. only two jump passes placed → spin alternatives showed `"2 jumping passes;
profile requires 3."` That is technically true of the program, but **misleading for the coach**: the
swap did not cause the failure, and jump-pass rules are irrelevant to a spin slot.

### Decision: two tiers

| Tier | When | Behaviour |
|------|------|-----------|
| **Deferred** | Not all scored elements are on ice | Skip compliance for ranking. No `illegal` badges. Show advisor banner. |
| **Delta** | Every element has a rink anchor | Run checker before and after swap; flag only **new** FAIL messages introduced by the swap. |

**Not chosen (v2 backlog):** contextual candidate filtering — grey out roster options that are
impossible given what is already on canvas (e.g. jump-pass slot budgeting). Deferred + delta solves
the false-positive case without hiding valid EV comparisons.

### Placement complete

`programElementsPlacementComplete(doc)` — true when every `kind === 'element'` row has an `entry` or
`exit` position on the rink (same rule as Protocol `placed` / `eventIsPlaced`).

Until then, compliance is **deferred**, not “passed.”

### Delta check (when placement complete)

```
baselineFails = FAIL messages from check(doc)
swapFails     = FAIL messages from check(doc with slot code replaced)
newFails      = swapFails − baselineFails
```

- `newFails` empty → candidate **compliant** (even if the program still has pre-existing violations).
- `newFails` non-empty → **illegal**; surface first new message (e.g. swap would duplicate a spin
  abbreviation, break combo structure, etc.).

Rationale: the advisor answers *“does this swap make things worse?”* not *“is the whole program legal
right now?”* Whole-program legality belongs in Protocol / a future summary strip, not per spin
alternative.

### Proposal fields (API)

| Field | Meaning |
|-------|---------|
| `compliant` | `true` if deferred OR no new failures after swap |
| `complianceDeferred` | `true` when placement incomplete — compliance not evaluated |
| `complianceNote` | First **new** failure message when `compliant === false` |

Python (`check_swap_compliance`) and TypeScript (`checkSwapCompliance`) return the same semantics;
`scripts/optimizer_parity_test.py` includes a deferral case (partial program, spin slot).

### Studio UI

- Banner when deferred: *“Place all elements on ice before compliance checks run.”*
- `illegal` styling only when `compliant === false` and not deferred.
- Apply path unchanged — coach still uses existing element edit; no auto-block on illegal (coach may
  accept a trade-off).

### Code map

| Piece | Location |
|-------|----------|
| Placement gate | `app/src/lib/studio/placement.ts` → `programElementsPlacementComplete` |
| Delta compliance | `app/src/lib/engine/optimizerPropose.ts` → `checkSwapCompliance` |
| Proposals | `proposeSlotAlternatives` sets `complianceDeferred` per row |
| Python parity | `scripts/optimizer.py` → `check_swap_compliance` |
| Advisor UI | `app/src/lib/components/studio/OptimizerAdvisor.svelte` |
| CI | `scripts/optimizer_parity_test.py` — parity + partial-program deferral |

### Future: contextual filtering (not built)

Slot-aware rules could hide candidates that can never fit the remaining sheet (jump-pass budget,
required spin types still unassigned, etc.). Separate from defer/delta; would live in
`candidatesForSlot` or a dedicated filter before EV ranking. File when coaches ask for “don’t even
show me illegal-by-construction options.”

### Turn-aware step sequences (shipped v1 + v2)

Compiled `step_sequence` containers are **derived** from linked movement turns — swapping opaque
`StSq3`→`StSq4` on the container is misleading (auto-sync overwrites it; turns are choreography truth).

| Tier | Behaviour | Status |
|------|-----------|--------|
| **v1** | Suppress opaque swaps on compiled containers; advisor on nested turn rows | Shipped |
| **v2** | Propose catalogue turn substitutions; re-derive level/BV; apply via `turnSwap` | Shipped |
| **v3** | Multi-turn / cluster proposals (e.g. twizzle block variants) | Backlog |

**v1:** Selecting a compiled StSq shows turn-swap proposals only (or “select a linked turn”). Roster
chips for opaque StSq codes hidden when derived.

**v2:** Each proposal row = one turn substitution (`turn 2: Ro→Br`) with derived container code and
ΔEV. Apply path: `updateTurnCode` → `applyStepSequenceSync` (same as manual turn edit).

**v3 (not built):** Combinatorial search across multiple simultaneous turn changes, or named
“clusters” from a pattern library. Expensive (O(candidates^turns)); needs pruning/heuristics and
coach-facing labels beyond pairwise swaps. Consider only after v2 proves useful in practice.

Code: `optimizerPropose.ts` (`proposeTurnAlternatives`, `proposeCompiledStepSequenceAlternatives`),
`scripts/optimizer.py` parity, `scripts/optimizer_turn_aware_test.py`.

## Data flow
```
roster + PCS baseline + ruleset profile + current program
  → consent check (entry) — refuse if not granted
  → optimizer (read-only): for the target slot, enumerate roster-legal candidates
      → EV per candidate (degrade gracefully by data quality)
      → compliance check per candidate (defer if off-ice; else delta vs baseline)
      → physics check per candidate (reuse tier1)
  → ranked proposals (data) → Studio panel (Δ + absolute + confidence + flags)
  → coach selects → EXISTING element-edit action applies it (undo/version/parity for free)
```

## Reuse (do not reinvent)
- `optimizer.py` + its TS parity path — run in propose/read-only mode (returns proposals, never writes).
- Existing compliance checker + `metadata.physics.tier1` + estimate-wrapper confidence.
- Existing element-edit action for application.
- CI parity: optimizer proposals must match Python↔TS (extend `ci_gate.py`).

## Build order
1. Optimizer read-only proposal API (TS), parity-checked vs Python. No write path.
2. Consent gate at entry (inherits governance). CI refusal test.
3. EV graceful degradation + confidence surfacing.
4. Studio panel: ranked list, Δ + absolute, color = gain, confidence = muted/solid treatment.
5. Per-option compliance + physics flags. *(Compliance: defer + delta semantics — see
   [Per-slot compliance semantics](#per-slot-compliance-semantics).)*
6. Wire "apply" to the EXISTING edit action (not a new path).

## Explicitly NOT in this feature
- Whole-program generation (blocked until artistic/LLM understanding — O19).
- Auto-apply / "optimize my whole program" button.
- Fatigue modeling, combination coupling, global multi-slot search (O16 refinements — later; this is
  per-slot advisory).
- Any optimizer-owned mutation of the document.

## Ties
OPTIMIZER.md (EV model, misses degrade softly), OPTIMIZER_INPUTS.md (tiered inputs + confidence),
GOVERNANCE_GATE_SCOPE.md (personalized = consent-gated), PHYSICS_METADATA.md (per-option physics flag),
CHECKER (per-option compliance). Parity via ci_gate.py.
