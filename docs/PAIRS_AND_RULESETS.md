# Custom Rulesets + Pairs Stress Test — Findings

## Part 1: Custom rulesets (e.g. German federation / DEU)

**Already possible — it's what "rules are data" was for.** No new engineering; a federation
ruleset is just more data files.

Three cases, all handled:
1. **DEU deviates slightly from ISU** → copy the ISU profile, change the differing fields, save as
   `profile.deu.2025-26.junior.ladies.sp.json`. The checker reads it unchanged (it bakes in no rules).
2. **DEU is on an older policy** → point the program at the older edition:
   `catalogue.elements.2024-25.json` + the older profile. The **edition versioning** already built
   makes this clean — a program records which authority + edition it was authored against via
   `ruleset.id` and `sovTableId`. Same skater can have an ISU-2025-26 document and a DEU-2024-25
   document with no conflict.
3. **Multiple authorities coexist** → each program document names its own authority. Nothing global
   to switch.

### Refinement to add (O6-adjacent): profile inheritance
"Slightly deviates" is the common case, and full copies drift out of sync when ISU updates. So the
requirements-profile schema should gain an optional `extends` field:

```
{ "profileId": "deu.2025-26.junior.ladies.sp",
  "extends": "isu.singles.2025-26.junior.ladies.sp",
  "overrides": { "spins": { "count": 2 } } }   // inherits everything else from ISU
```

The checker does a shallow merge (override wins) before validating. Benefit: when ISU changes a
field DEU didn't override, DEU inherits the change automatically instead of silently keeping stale
values. Small addition (an `extends` field + a merge step); fold in when building more profiles.

**This makes the federation/customisation layer a first-class feature — part of the original
"full portability and customizability" goal, not a workaround.**

---

## Part 2: Pairs stress test — does singles-only (D10) hide a real limitation?

**Yes it did — but the fix is additive, and the core bet survives.**

### The honest finding
Trying to author a pairs moment on the singles shape leaked in **5 places**, all tracing to ONE
root cause: the model assumed a single skater, so nothing carried a skater identity.
- `event.entry/exit` is a single skaterState (a pair element has two skaters at once)
- `event.path` is one tracing (side-by-side needs two, and unison is scored)
- no representation of the RELATIONSHIP (lift hold, death-spiral pivot geometry)
- `body.channels` had no skater identity ("arms" ambiguous with two people)
- `annotation.anchor` had no skater dimension

### The fix: one optional `partnering` layer (not a rewrite)
Two options were tested:
- **Option A (rejected):** make every event hold arrays of skaterStates. Breaks every singles
  document and every module that reads `event.entry`. Violates the "v0.1 stays valid" rule.
- **Option B (chosen):** add an OPTIONAL `partnering` block to an event, keyed by skater role.
  - Singles: no `partnering` ⇒ byte-for-byte identical to today. Zero breakage.
  - Pairs: `partnering.skaters` holds per-role sub-states (base/flyer, pivot/partner); the
    *relationship* (twist launch, lift hold, death-spiral pivot + radius) lives in the
    `partnering` object rather than being smeared across two independent points.

### Proven end-to-end (`pairs_test.json`)
Authored all five hard cases in one document — side-by-side unison 3T, triple twist, Group-3 lift,
back death spiral — **plus a plain singles spin event with no partnering block**, and they coexist.
Critically, the original singles scorer still returns **30.80** unchanged. The 5 leaks collapsed to
1 additive change.

### Consequence for the plan
- **D10 updated:** singles-first was correct as a wedge, but pairs requires the additive
  `partnering` layer (a v0.3 schema bump — additive, backward-compatible).
- **O1 resolved:** the shape does NOT need a destructive change. The core "one document" bet holds.
- Pair **element catalogue** (lifts, twists, throws, death spirals, pair spins) can be built from
  the same ISU Comm 2707 PDF already fetched — the SOV rows are in it.
- Ice dance is likely the same `partnering` layer plus pattern-dance constraints; still untested but
  no longer expected to be structural (downgraded from "unknown risk" to "content work").

## Files
- `pairs_test.json` — the five-case pairs fragment + coexisting singles event (the proof fixture).
