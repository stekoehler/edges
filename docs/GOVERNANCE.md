# Governance & Compliance — By Design (PILLAR)

## Why this is a pillar, not a caveat
Across the session, every data/ethics concern was filed as a per-feature note: minor-athlete consent,
third-party source terms, the profiling-vs-recording line, projecting a named child's future. That's
the wrong shape. Bolt-on caveats get skipped by a well-meaning future developer under deadline. These
must roll up into ONE governance layer the architecture **enforces**, so the harmful version is
structurally hard to build, not merely discouraged.

The whole German vertical runs on minor-athlete data. Governance is therefore foundational, not a
side concern — it belongs beside the engine and the document as a core pillar.

## Principle: enforced, not documented
The difference we're committing to:
- ❌ "We wrote down that minors need care."
- ✅ "The system won't let you profile a child you don't coach."

## Concrete mechanisms
1. **Consent scope is a required field that GATES module behavior.** `provenance.consentScope`
   (`own-athlete` / `athlete-consented` / `public-analysis-only`) already exists on the athlete
   profile. Make it REQUIRED, and have every module that reads athlete data check it. No scope → no
   processing.
2. **Safe default enforced in code.** `own-athlete` (a coach working with their own skater) is the
   default and the only scope available without an explicit, logged consent step. Broader scopes are
   structurally walled off, not policy-gated.
3. **Profiling vs recording line drawn in the data model.** Recording what a skater did (their own
   protocol) is distinct from projecting their future (trajectory/optimizer output). Projection
   features refuse to run outside `own-athlete` / `athlete-consented`.
4. **Minor-aware by default.** Most competitive skaters are minors; treat athlete data as
   minor-data unless known otherwise. No feature that ranks/scouts other people's developing children.
5. **Third-party source terms respected structurally.** deu-s.de (and any source) has its own terms +
   privacy. Import modules carry source attribution and honor per-source usage limits; not a free
   scrape.
6. **Auditability.** Consent grants, source of each estimate, and scope of each analysis are logged,
   so "who could see what" is answerable — consistent with the estimate wrapper's existing
   source/confidence tracking.

## Ties to existing design
- The estimate wrapper (`{value, source, confidence}`) already tracks provenance — governance extends
  the same discipline to CONSENT and SCOPE.
- "Rules are data" applies here too: consent/usage policy should be data the system enforces, not
  scattered conditionals.
- Child-safety care already runs through the project; this makes it structural rather than incidental.

## Status
- **FILED as a design pillar.** Not built. When the data-import / optimizer surfaces are built, the
  consent-scope gate is a PREREQUISITE, not a follow-up — implement the gate before the feature it guards.
- Marginal-but-noted wrinkle (see OPTIMIZER_INPUTS.md): off-season staleness — end-of-last-season data
  (~March) is stale at new-season start (~October); confidence drops across the off-season boundary.

## One-line summary for the plan
Governance is enforced by the data model (required consent scope, code-default to own-athlete,
projection features gated), not written down as guidance — because the German vertical runs on
minor-athlete data.
