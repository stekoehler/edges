# Element Catalogue — Design Note

## What this is
The first of three catalogues that make up the "super comprehensive library":

1. **Skating elements (this one)** — jumps, spins, sequences. Authority: ISU SOV tables. The scored vocabulary.
2. Turns & steps — the ISU glossary building blocks (three-turns, brackets, rockers, counters, twizzles, mohawks…). Mostly unscored individually; the components of a step sequence. *Not yet built.*
3. **Expressions — body poses per zone, qualities, theatrical intents.** Curated data pack; no external closed authority. **v1 seed shipped** (`catalogue.expressions.core.v1.json`, 50 tokens). German overlay deferred.

## The key realisation
The library is not reference material beside the model — it is the **controlled vocabulary the model validates against.** An element `code` in a program document is valid because it's in the catalogue; its base value, revolutions, and error-eligibility come from the catalogue; its legality-by-level comes from the ruleset. So the catalogue is simply the biggest **data pack** the "rules are data, not code" engine loads.

## Verified, not remembered
`catalogue.elements.2025-26.json` is built from **ISU Communication No. 2707** (Scale of Values valid 1 July 2025), fetched and transcribed directly — 30 jumps, 20 spin types × 5 levels, step + choreo sequences. Base values are the clean (no-error-sign) values.

## Finite catalogue, derived variants
The catalogue does **not** enumerate every scored variant — that would be thousands of rows and a transcription minefield. It stores the clean base values and lets the **scoring engine derive** the rest from ISU rules:
- Error signs (`<` underrotated ≈ 80%, `<<` downgraded to the one-lower-rotation value, `q` keeps full value, `e`/`!` wrong-edge) are computed, not stored.
- Combinations and sequences (`3Lz+3T`) are the sum of their parts.

Proof it's structured correctly: the engine independently recomputed the reference short program's total to **30.80**, matching the hand-authored values exactly, and derives `3Lz<` = 4.72 (matching the ISU table) from rules alone.

## Versioned by SOV edition — the treadmill, handled
Discovered while building: **two SOV regimes are live.** Comm 2707 (2025-26, current) and Comm 2786 (2026-27, effective by ~23 July 2026), the latter raising base values for spins, step sequences, and the choreo sequence. This is exactly the yearly-rules churn the architecture anticipated. The catalogue filename and its `source.sovEdition` field pin the edition, so:
- A program document references which SOV edition it was authored against (via `ruleset.sovTableId`).
- Rolling to 2026-27 is dropping in `catalogue.elements.2026-27.json` — a content change, not a code release.
- Old programs keep scoring under their original edition; nothing silently re-values.

## Files
- `catalogue.elements.2025-26.json` — the verified catalogue (content pack).
- `catalogue.expressions.core.v1.json` — expressions seed (moves, poses, beats).
- `build_catalogue.py` — reproducible builder (re-run against a new SOV to produce the next edition).
- `score_engine.py` — reference scorer proving catalogue + rules derive every value.

## Next
Build catalogue #2 (turns & steps) so step sequences decompose into real notated components,
or wire this catalogue into a compliance checker that validates a program against level rules
(SP must have exactly these element slots, jump-repeat rules, spin requirements) rather than
just summing values.
