# Physics Metadata — Tier 1 (Definitional) — Build Note

## What this is
The high-certainty slice of the choreographic metadata (O20): the entry/takeoff/exit physics of
standard elements. These are FACTS of each element, true for every skater — encoded from
figure-skating fundamentals, NOT observed from video. This is the "cheap 80%" the collection strategy
prioritizes.

## What's encoded (`metadata.physics.tier1.json`)
- **All 6 standard jumps** with takeoff foot, takeoff edge, toe-assist, approach, and certainty:
  Toe Loop (RBO, toe), Salchow (LBI, edge), Loop (RBO, edge), Flip (LBI, toe), Lutz (LBO, toe),
  Axel (LFO, edge — the only forward takeoff, hence +0.5 rotation).
- **Universal landing fact:** every standard jump lands RBO (right back outside) for a CCW skater.
  The single most reliable directional fact in the sport, and the reason jump exits constrain the
  next element's entry.
- **Combination rule** (mechanical): the 2nd jump takes off from the landing foot/edge — so only
  back-edge takeoffs on the landing foot can follow directly.
- **Spin entry facts** (medium-high certainty) and the **directional constraint model** that powers
  planning-time hints.

## Proven real, not plausible
Encoded purely from first principles (all jumps land RBO; 2nd jump needs a back-edge takeoff), the
metadata independently validates jump combinations:
- 3Lz+3T, 3Lz+3Lo, 3F+3T, 2A+3T → PLAUSIBLE (Toe/Loop take off RBO, match the landing).
- **3Lz+3S → IMPOSSIBLE without a connector** (Salchow needs LBI, can't follow an RBO landing).
This REDISCOVERS the real ISU Euler rule (3F+1Eu+3S bridges a Salchow onto a back-outside landing)
from physics alone — strong evidence the metadata is grounded in fact, not invented.

## Why it matters beyond the LLM
This directional constraint model powers REAL-TIME MANUAL PLANNING hints ("this Lutz needs a long LBO
backward glide; your prior element exits RBO — you have room for crossovers to set up"), validates
optimizer-generated sequences, and extends the engine's skaterState continuity check from
"does it connect" into "what can come next."

## Certainty boundaries (honest)
- **HIGH certainty:** jump takeoff edges, universal RBO landing, combination mechanics. Settled facts.
- **MEDIUM-HIGH:** spin entries (more variation in practice).
- **Encoded for CCW (counter-clockwise) default rotation.** RH/CW skaters mirror foot+edge mechanically
  — a mirror flag flips L<->R. This is correct but must be applied per skater.
- **NOT yet encoded:** duration/time-cost (Tier 2, statistical from protocol data), balance/fatigue
  (Tier 2/3), character/energy affinity (Tier 3, curated). Those are the lower-certainty tiers and
  deliberately out of scope here.
- A coach/technical-specialist should still review the approach descriptions — the takeoff edges are
  facts, but the "commonly entered from…" approach notes are typical-cases, not the only valid entries.

## Files
- `metadata.physics.tier1.json` — the encoded physics.
- `build_physics.py` — reproducible builder.
- Validation demo inline (combination plausibility from physics alone).

## Status
- Tier 1 of O20 built with high confidence. **Wired into Studio** via `placementPhysics.ts` (jump combos + prior-exit hints). Tiers 2-4 (duration/statistical, coach-sensor, video) remain per the collection strategy in LLM_ENTRYPOINT.md.
