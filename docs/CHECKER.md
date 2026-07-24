# Compliance Checker — Design Note

## What it does
Takes a program document and a **requirements profile**, and returns a verdict: does this program
satisfy every structural rule for its category/segment/season? This is the first module that
judges rather than measures — the "design age-appropriate compliant programs" piece of the vision.

## Rules are data — applied to the hardest case
Compliance rules are the most volatile, most level-specific content in the project: Senior, Junior,
Novice, Juvenile each differ, and they change yearly. So the checker has **zero rules baked in.**
It reads `profile.junior-ladies-sp.json` — a data file listing the required jumps, spins, sequences,
duration, and forbidden elements — and validates against it. A different level or season is a
different profile, not a code change. Swapping in `profile.senior-ladies-sp.json` later needs no
new checker code.

## Verified profile
`profile.junior-ladies-sp.json` is built from the ISU Technical Panel Handbook Single Skating
2025-26 and Comm 2701. Key encoded rules for Junior Ladies SP: 3 jumping passes (one **2A** exactly
— single Axel = no value; one solo non-Axel; one combination, with two-doubles permitted for Junior
Women); 3 distinct spins including a flying spin and a change-of-foot combination spin; one step
sequence; and **no** choreographic sequence (that's a free-skate element).

## It catches faults, not just passes clean ones
A checker that only ever says "yes" is worthless. Proven against three adversarial programs:
- **Single Axel** instead of 2A → flagged: "Axel present (['1A']) but profile requires exactly 2A."
- **Illegal choreo sequence + missing spin** → both flagged: free-skate element in an SP, and 2 spins where 3 are required.
- **Duplicate spin + overlong** → both flagged: spins not all distinct, and duration 205s outside 150±10s.

In every case the clean requirements still reported PASS alongside the violations — the output is
precise (points to the exact rule), not just a binary alarm.

## How it uses the rest of the system
- Reads element `type` and `code` from the program document (core model).
- Resolves revolutions and Axel-type via the **element catalogue**.
- Strips technical signs (`<`, `<<`, `e`, `!`, `q`) to judge the intended element.
- The step-sequence *level* it would validate against comes from the **turns catalogue** logic
  (built previously) — the reason turns were built first.

## The jump-box mechanic (encoded, next to implement fully)
The profile carries `boxBlockingRule`: a jump that fails requirements has no value but still blocks
an empty jumping box. This is the subtle rule that makes real invalidations cascade; the profile
records it so the scorer and checker can enforce it together.

## Files
- `data/schema/requirements.schema.json` — machine-readable profile shape (WP-F); validated in CI for all
  bundled profiles
- `data/profiles/profile.*.json` — requirements profiles (data pack; add more per level/season)
- `compliance_checker.py` — the validator + the three adversarial tests

## Now available
Three modules now compose: catalogue (what elements are), scorer (what they're worth), checker
(whether the program is legal). A planner or optimizer can lean on all three: build a program,
price it, and confirm it's competition-legal before a coach ever sees it.

### Per-slot advisor (optimizer-in-UI)

The full checker still runs on the **whole program**, but the Studio advisor uses **defer + delta**
semantics so incomplete sheets do not produce false illegal flags on unrelated slots. See
`docs/OPTIMIZER_UI_PLAN.md` → *Per-slot compliance semantics*.
