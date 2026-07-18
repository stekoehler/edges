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
- **Compliance flag:** if swapping in an option would break the profile (e.g. duplicate jump, illegal
  repeat), mark it — a higher-EV option that makes the program illegal is not actually better. Run the
  candidate through the existing compliance check; show legal/illegal per option.
- **Physics flag (bonus, data already exists):** if an alternative can't follow the prior element's exit
  (metadata.physics.tier1 — e.g. needs a connector), note it. A suggestion that's mechanically awkward
  is worth flagging even if scored higher.

Sort: by Δ descending by default; let the coach re-sort by absolute EV or confidence.

## Data flow
```
roster + PCS baseline + ruleset profile + current program
  → consent check (entry) — refuse if not granted
  → optimizer (read-only): for the target slot, enumerate roster-legal candidates
      → EV per candidate (degrade gracefully by data quality)
      → compliance check per candidate (reuse existing checker)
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
5. Per-option compliance + physics flags.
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
