# Optimizer — Design Note (Python draft)

## Job
Given a skater's roster of landable elements, produce the **highest-scoring LEGAL program.**
Both words carry the weight:
- **Legal** → must pass the compliance checker. So this is *constrained* search, and we already
  have the constraint oracle (the checker) and the value oracle (the scorer). The optimizer just
  composes them.
- **Highest-scoring** → the dangerous word. Naive base-value maximization produces programs no human
  should skate.

## The one idea that makes it a coaching tool, not a spreadsheet: EXPECTED value — with a REALISTIC miss model

An element's worth is its **expected** value across possible outcomes, not base × a single land rate.
The first draft used `EV = base × landRate` with an implicit `× 0` for the miss — **that was wrong.**
A missed jump rarely scores zero:
- underrotated (`<`) ≈ 80% base; downgraded (`<<`) = one-fewer-rotation value; quarter (`q`) = full
  base (GOE hit only); a fall keeps the degraded base minus a fixed deduction (~1.0 in SP).

Correct shape:
```
EV = P(clean)·V(clean) + P(q)·V(q) + P(under)·V(under) + P(downgrade)·V(downgrade)
     + P(fall)·(V(degraded) − fallDeduction)
```
The catalogue ALREADY holds every degraded value (`3Lz<`=4.72, `3Lz<<`=2.10). What the athlete
profile needs is the **outcome distribution** (probabilities of clean/q/under/downgrade/fall), not a
single landRate.

### Why this matters: the miss-model flips the advice (verified)
Same skater, same two combos:
- **Naive (miss=0):** 3Lz+3T EV 4.54 vs 3T+3T EV 5.88 → **safe wins by 1.33** (counsels caution).
- **Realistic (soft downside):** 3Lz+3T EV 7.37 vs 3T+3T EV 7.30 → **bold wins by 0.08** (counsels daring).

Opposite coaching advice from the same roster — the entire difference is how a miss is valued. This
confirms the sport's known lean toward boldness: a downgraded 3Lz+3T still scores 2.10, an
underrotated one 4.72, competitive with a clean 3T+3T's 4.20. The harder element's soft floor is what
rewards ambition, and it only appears once misses are modeled honestly. **"Miss = 0" was the flaw;
the fix is the outcome distribution.**

## Proven end-to-end
- Athlete roster (`athlete.example.json`) carries per-element `landRate` (observed clean-execution
  probability).
- Optimizer fills the profile-required SP slots (2A / solo non-axel / combination / 3 distinct spins
  incl. flying + change-foot combo / step seq), choosing max-EV element per slot from the roster.
- Output run through the REAL compliance checker → **LEGAL.** The constraint held.

## What it reuses (nothing new invented)
- `score_engine.element_value` — the proven scorer (catalogue + rules).
- `compliance_checker.check` — the proven constraint oracle.
- `profile.junior-ladies-sp.json` — the slot structure to fill.
- `catalogue.elements.2025-26.json` — what elements are.

## Honest limitations of this draft (deliberately simple first pass)
- **Per-slot greedy, not global search.** Picks best-EV element for each slot independently. Real
  optimization has cross-slot constraints (jump-repeat rules: can't repeat a triple except in the
  one allowed combination; the "different triple" bonus rules). A full version needs constrained
  combinatorial search, not greedy — but greedy proves the value model works.
- **landRate replaced by an OUTCOME DISTRIBUTION.** Not one number but P(clean/q/under/downgrade/fall)
  per element — because misses degrade softly, not to zero (verified to flip bold-vs-safe advice).
  The athlete profile schema needs this richer shape. Still to fold in: expected **GOE** (clean bold
  jump earns +GOE, marginal one loses it), FATIGUE (later elements degrade), and COMBINATION coupling
  (2nd-jump outcome depends on 1st). Illustrative probabilities used so far are guesses; real ones
  come from observing the skater.
- **No layout/position.** Chooses WHAT, not WHERE/WHEN on the ice or in the music. That's the
  planner's job; the optimizer feeds it a legal high-EV element set.
- **Singles SP only.** Free skate (7 jump elements, well-balanced rules) and pairs need their profiles.

## Why the limitations are OK for now
The draft's purpose was to validate the *approach*: constrained search + expected-value scoring +
compliance oracle, composed from existing modules. That is proven. The refinements (global search,
fatigue, GOE-aware EV, combo coupling) are additive improvements to the value/search functions, not
architecture changes.

## Files
- `athlete.example.json` — athlete roster w/ landing rates (new artifact type).
- `optimizer.py` — the EV-optimizer + naive contrast.
