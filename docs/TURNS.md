# Turns & Steps Catalogue — Design Note

## Why this came before the compliance checker
A step sequence's level isn't a number someone types in — it's *determined by* which turns it
contains, their variety, and their directions. The checker needs that vocabulary as input.
Building turns first means the checker (next) judges real data instead of a faked level. Proven
here: the reference program's opaque `StSq3` was decomposed into 12 notated components, and the
engine derived **StSq4** from them (all 5 difficult turn types in both directions, 11 difficult
elements ≥ threshold), then pulled base value **3.90** from the element catalogue. Change a turn,
the level and score recompute.

## What's in it
Two families, from the ISU Technical Panel Handbook Single Skating 2025-26:
- **Turns** (one-foot/defining): three-turn, bracket, rocker, counter, loop, twizzle.
- **Steps** (connecting/two-foot): choctaw, mohawk, chasse, toe step, change of edge, cross roll.

## The one field that matters most: `difficult`
Not every turn counts toward level. The **difficult turns** are rocker, counter, bracket,
twizzle, loop; the **difficult step** is choctaw. Three-turns and mohawks are real and notatable
but *don't* drive complexity. The compliance checker reads this flag directly.

## Each entry carries the mechanics, not just a name
`changesFoot`, `changesDirection`, `changesEdge` per turn/step. This is what lets the notation
engine validate a turn against the skater's current `skaterState` (from the core model): a rocker
keeps the same edge character (O→O / I→I) across two lobes; a bracket flips it within one lobe;
a choctaw changes foot AND edge AND lobe. A turn whose entry edge doesn't match the skater's exit
edge is a continuity error — the same "does it compile?" check, now at turn granularity.

## Rules embedded as data
The StSq level-determining rules (min 11 difficult, distribution rule, clean-edge rule, both-
directions rule for L4) live in the catalogue's `stepSequenceRules` block — read by the checker,
not hardcoded. Consistent with "rules are data."

## Files
- `catalogue.turns-steps.2025-26.json` — the catalogue + embedded StSq rules.
- `build_turns.py` — reproducible builder.
- `level_stsq.py` — proof the catalogue drives level assignment from notated components.

## Now unlocked
The compliance checker can be built for real: validate a program against level rules
(SP element slots, jump-repeat rules, spin requirements, StSq level from actual turns) rather
than just summing values. That's the "design age-appropriate compliant programs" piece.
