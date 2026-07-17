# Pair Catalogue + Schema v0.3 — Build Note

## What got built
1. **`catalogue.pairs.2025-26.json`** — pair-specific scored elements from ISU Comm 2707:
   9 lifts (groups 1-4 + 5S/5T/5B/5A/5R), 4 twist lifts (single-quad), 23 throw jumps,
   4 death spirals, 2 pair spin types. Solo pair jumps/spins/steps reuse the singles catalogue.
2. **`choreo.schema.json` bumped to v0.3** — the partnering layer, proven earlier as a fragment,
   is now first-class in the schema.

## What v0.3 adds (all optional, all additive)
- `discipline` widened to singles / pairs / ice_dance.
- Optional top-level `roster` naming the skaters (ids `A`, `B`, …).
- Optional `partnering` block on an event: per-skater sub-states keyed by role, PLUS the
  relationship (relation type, lift group, pair travelling path, death-spiral geometry, link text).
- `elementSpec.type` widened with pair_lift / pair_twist / throw_jump / death_spiral / pair_spin,
  plus an optional `pairElement` flag.
- Optional `skaterId` on body keyframes and annotation anchors (resolves the "whose arms?" leaks).

## Proven, not asserted
- **Backward compatibility:** the singles reference doc still has all required keys, uses no
  partnering/roster, and validates unchanged. Absence of partnering == singles == identical v0.2
  behavior.
- **Pairs conforms + scores:** every event in `pairs_test.json` uses valid v0.3 element types and a
  well-formed partnering shape; the triple twist scores **5.4** and the Group-3 lift **5.1** from
  the new catalogue.

## HONEST VERIFICATION CAVEAT (must re-verify)
- Lift, twist, and throw base values come directly from the Comm 2707 PDF fetched this session — solid.
- **Death-spiral and pair-spin values are REPRESENTATIVE, not confirmed** — the PDF fetch truncated
  before those rows. They are flagged in the catalogue `note` fields. Re-verify against the full
  Comm 2707 (or 2786 for 2026-27) before any real use. Do not trust these two categories yet.

## Files
- `catalogue.pairs.2025-26.json`, `build_pairs.py`
- `choreo.schema.json` (now v0.3), `choreo.schema.v0.2.bak` (previous)
- validated against `example.junior-ladies-sp.json` (singles) and `pairs_test.json` (pairs)
