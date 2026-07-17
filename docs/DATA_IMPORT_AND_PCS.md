# Competition-Data Import + PCS Model → Athlete-Specific Optimizer (FILED)

## The idea
Import real competition protocols (starting with DEU / German athletes) to replace the optimizer's
GUESSED numbers with OBSERVED reality — turning the generic optimizer into an athlete-specific one.

## Source is real and reachable (verified) — and BETTER than raw PDFs

**Primary source: `deu-s.de`** — a third-party statistics site (by Florian Knorn) that has ALREADY
ingested and structured German competitions from 2010/11 to present: national championships down to
regional cups. This does the hard parsing work for us. Key exposed sections:
- **AthletInnen**: athlete list, **search**, **comparison**, **Bundeskader** (national squad) view.
- **Statistiken**: Bestleistungen (best performances), Highscores, **Elemente** (`/statistiken/elemente`
  — per-element stats), and a raw **Datenbank** page (`/statistiken/datenbank`).
- **Wettbewerbe**: full competition list + matrix, 15+ seasons.

**Why this matters:** the earlier "no API, brittle PDF parsing" caveat is substantially SOFTENED.
The per-element statistics + athlete-comparison features suggest the exact aggregations the optimizer
needs (outcome distributions, GOE tendencies per skater) may already exist in computed form. The
missing piece shrinks from "parse + aggregate 15 seasons" to "access an already-structured dataset
and map its fields to the athlete-profile schema."

**Official fallback source:** DEU protocols at `deu-event.de/results/<event>/` (standard ISU protocol
format: per-element base, 9 judges' GOE, trimmed mean, PCS, deductions) — for events deu-s.de hasn't
covered, or to verify.

### NOT YET INSPECTED (do before planning build)
- Actual data shape on `/statistiken/elemente` and `/statistiken/datenbank`.
- Whether a documented **export/API** exists vs HTML needing scraping (a "Datenbank" page hints an
  export path may exist — do not assume).
- deu-s.de **terms of use** — it's a labor-of-love THIRD-PARTY project (not official DEU), carries its
  own Datenschutz page and an "ohne Gewähr" disclaimer. Building on it means respecting ITS terms plus
  the underlying athletes' privacy.

## What import gives the optimizer (the three things it currently guesses)
1. **Per-element outcome distribution** — from how THIS skater's elements were actually called
   (clean / `<` / `<<` / `e` / fall) across recent competitions. Replaces invented probabilities.
2. **Expected GOE per element** — from their real judge marks. This is the GOE dimension flagged last
   turn: a clean bold jump earns +GOE, a marginal one bleeds it. Now sourced, not assumed.
3. **PCS baseline** — see below. The headroom floor.

## PCS: the missing half of scoring headroom (finally addressed)
- Total Segment Score = TES (what we've optimized) + **PCS**. We'd been optimizing one half.
- Current structure (since 2022-23): **3 components — Skating Skills, Composition, Presentation** —
  each 0.25–10 in 0.25 steps, trimmed mean of 9 judges, then multiplied by a segment factor.
- **Why it's decisive for optimization:** PCS is ~proportional to who the skater already IS. It moves
  slowly and reflects established quality; a jump-layout change won't lift a 6.5 SkatingSkills to 8.0.
  So a skater's **PCS baseline is a near-fixed floor**, and the real question isn't "max TES in a
  vacuum" but: *given this PCS reality, where is the TES headroom that moves the total, and what's the
  risk budget to reach it?*
  - High PCS → can afford conservative jumps and still win.
  - Modest PCS → MUST take technical risk to compete.
  This is exactly the boldness calculus from the outcome-distribution work — **PCS sets the risk
  budget.** The optimizer should read PCS baseline as an input and tune aggressiveness to it.

## Architecture: a data-import layer feeding athlete profiles
```
DEU protocol (PDF/web) --> [protocol parser] --> per-competition element+GOE+PCS rows
                                              --> aggregate across recent comps
                                              --> athlete profile: outcome distributions,
                                                  expected GOE per element, PCS baseline (+uncertainty)
                                              --> athlete-specific dynamic optimizer
```
The athlete profile (introduced this session as `athlete.example.json`) gains: outcome distributions
(not flat landRate), per-element expected GOE, and a PCS baseline block. All additive.

## Honest engineering caveats (import hides real work)
- **No API — protocols are PDF/web per competition.** "Import" = a parser extracting standardized
  element rows. Doable (format is consistent across ISU events) but real scraping/parsing work and
  brittle like all document scraping.
- **Small-sample reality.** A junior may have ~6 competed programs/season. Outcome distributions are
  small-sample estimates; the optimizer must carry and show UNCERTAINTY, not present a 3-competition
  average as a true probability.
- **PCS is noisy + politically influenced.** Reputation and skate order affect PCS; a baseline from
  few competitions is a rough floor, not a precise number.
- **Provenance / consent — HEIGHTENED given deu-s.de.** The primary source aggregates NAMED German
  skaters, most MINORS, including a national-squad (Bundeskader) roster, on a THIRD-PARTY site with its
  own terms + "ohne Gewähr" disclaimer. Two consent layers now: (1) deu-s.de's terms of use for building
  on their aggregation, (2) the athletes' own privacy. Public visibility ≠ license to profile. Safe
  default: a coach using their OWN skater's data. Anything broader (profiling other athletes, squad-wide
  analysis) needs explicit thought and likely permission. Especially minors. This is a gating concern,
  not a footnote.

## Status
- **FILED.** Not built. Depends on: protocol parser (new component), PCS model added to scorer,
  athlete-profile schema extended (distributions + GOE + PCS baseline + uncertainty).
- Natural sequencing: PCS model into the scorer first (small, high-value, needed regardless), THEN
  the parser (bigger, brittle), THEN wire into the optimizer.
- Custom-ruleset synergy: DEU import + DEU rulesets (profile `extends`) make the German-federation
  path the natural first vertical — coherent with the original coach-to-coach-in-Germany use case.
```
```
