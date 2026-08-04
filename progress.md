# EDGES — Project Status Tracker

*Last updated: 2026-08-04 — fixed a real Rinkside menu bug (two compounding CSS root causes, one
of them pre-existing and not something today's work introduced), shipped discoverability
metadata (title/description/OG card/indexing, all per Stefan's decisions), and wrote a landing-
page handoff prompt for a future Opus session. See entries below.*

## 2026-08-04 — Rinkside menu fix, discoverability metadata shipped, landing-page handoff written

**Why** — Stefan reported the Rinkside "..."/"+" top-bar menus (and by extension the per-pane
"..." menu) "too small and look bad... should be aligned with conventional iOS menu scale/
layout." Separately, he closed out the discoverability outline from earlier today with concrete
decisions and added a new ask: a full landing page, to build later this week with Opus.

**Rinkside menu bug — two compounding root causes, verified live before committing either fix.**
1. `RinksideMenuPanel.svelte` portals its dropdown onto `<body>` (for stacking), outside
   `.rinkside-app`'s own DOM subtree. `--rinkside-row-min-height` was declared as a custom
   property scoped to `.rinkside-app`, so the portaled menu couldn't inherit it — computed value
   was an empty string, rows collapsed to `min-height: auto`. Moved the token declarations up to
   `html.rinkside-root`, the true common ancestor of both the app and anything portaled onto body.
2. The menu-item override rules used `:global(.rinkside-menu-panel--portaled .rinkside-btn)` —
   but `rinksideTouch.css` is a **plain CSS file** imported directly in `main.ts`, never processed
   by the Svelte compiler. `:global()` is Svelte-compiler-only syntax; in a plain stylesheet it's
   an unrecognized pseudo-class, which invalidates the whole selector and silently drops the rule.
   **This was already broken in the pre-existing code** — confirmed by checking git history before
   assuming I'd caused it — which is why the original author's own `text-align: left` /
   `font-size: var(--type-md)` intent never actually took effect either; the menu had always been
   rendering off nothing but the base `.rinkside-btn` chip-button styles plus browser defaults.
   Removed `:global()` from all four occurrences in the file — nothing in a directly-imported
   stylesheet needs it.

Restyled to match conventional iOS menu layout once the underlying bugs were fixed: one
continuous rounded card, flat full-bleed rows with hairline dividers (not individually
bordered/backgrounded pills stacked with gaps), 16px horizontal padding, ~44px touch-target row
height, `clamp(0.95rem, 4vw, 1.0625rem)` font instead of the previous 10px. Also bumped the
per-pane "Remove pane" item to match, since it shares the same portaled container and would
otherwise look inconsistent next to the newly-fixed top-bar menus. Verified all three menu
triggers live in the browser (top-bar `+`, top-bar `...`, per-pane `...`). Full `ci_gate` green.

**Discoverability metadata — shipped, per Stefan's decisions.** Domain confirmed
(`https://edges-studio.netlify.app`, live — sufficient for now, no custom domain needed yet).
Title dropped "coaches" and description got more energy per his feedback on the draft: title is
now *"EDGES — Choreography, Drawn on the Rink"*, description *"Draw your program on the rink,
time every beat to the music, and hand the whole thing to another coach — exactly as you built
it, in one file."* Full OpenGraph + Twitter card tags, canonical URL, `robots.txt` (allow-all) —
**indexing enabled now** per his explicit "yes, index now, SEO away." Built a real 1200×630 OG
social card (`app/public/og-image.png`) rather than reusing a generic placeholder: composed a
styled HTML page with the actual wordmark, brand ice-white/teal palette, and a blade-trace
decorative motif, rendered it through Chrome, and cropped precisely to the exact target
dimensions. Verified the production build includes the new assets correctly; full `ci_gate` green.

**Landing page — handoff written, not built.** Stefan wants a full landing page as a showcase,
fitting the app's visual language, but is low on session budget this week and wants to build it
with Opus. Wrote `docs/handoff/LANDING_PAGE_HANDOFF.md` (gitignored, local — matches the existing
`APP_ICON_RENDERER_HANDOFF.md` convention in the same directory) rather than building anything:
condensed design-language brief (real color tokens, corner-radius grammar, typography, brand
asset paths), the product pitch and feature pillars, the already-approved seed copy, and one
explicitly flagged open decision that shouldn't be assumed silently — the SPA catch-all currently
routes everything to Studio, so a landing page needs a routing decision (replace `/`? split some
other way?) that has real product consequences and is Stefan's call, not an implementation detail.

## 2026-08-04 — Pre-deploy checklist status check + wider product-gap pass

**Why** — Stefan asked for a critical, wider-aperture product assessment (website before Studio,
docs, onboarding, etc.). Before inventing a fresh list, checked whether this had already been
thought through — it had: `docs/EDGES_PREDEPLOY_PACKAGE.md` (2026-07-27) is a thorough pre-launch
checklist covering almost exactly this ground, with explicit reasoning for what to defer.

**Checked execution status of every gate against the actual repo/deploy, not assumed:**
- **G1** (personal git identity) — ✅ done, `git log` shows only the personal identity across all
  history, no corporate trace.
- **G2** (dependency license audit) — ✅ done, `DEPENDENCY_LICENSE_INVENTORY.md` +
  `THIRD_PARTY_NOTICES` + `LICENSE` all present.
- **G3** (privacy/egress sweep) — ✅ done, `docs/PRIVACY.md` shipped.
- **G4** (CSP/security headers) — ✅ done, in `netlify.toml`.
- **D1–D3** (personal accounts, Netlify deploy) — ✅ done, `gh repo view` confirms personal
  GitHub, remotes are personal GitHub + personal VPS only.
- **D4** (8-point smoke test) — ✅ done, all 8 confirmed per the 2026-08-01 entry below.
- **F1** (real, fully-choreographed demo program) — ✅ done as of 2026-08-03 (Junior Ladies FS
  fixture) — this had been flagged repeatedly as "the only real gate to coach #1."
- **F2** (empty-state first run) — ✅ done.
- **F3** (three minimum coach docs) — written (`docs/coach/`: `WHAT_IS_EDGES.md`,
  `SEND_A_PROGRAM.md`, `PRIVACY_AND_LICENSE.md`) but see new finding below.
- **Repo visibility** — still **private** (`gh repo view` → `PRIVATE`), matching §5's own
  recommendation to stay private until §1 is green. No coach has seen this yet.
- **Deliberately deferred, not forgotten** — interactive onboarding tour and a comprehensive doc
  suite were reasoned rejections in the original doc (can't design a good tour before watching a
  real coach get confused by something specific; comprehensive docs for zero users answer
  questions nobody's asked). Not re-litigated.

**New findings, not covered by the existing checklist:**
1. **The F3 coach docs are completely orphaned from the running app.** Checked directly — no
   menu item, footer, or link anywhere in the Studio chrome points to `docs/coach/`. The only way
   to reach them today is already browsing the (private) GitHub repo. Highest-value finding here:
   cheap to fix (one link), currently silent, and would matter immediately once a link goes to
   coach #1.
2. **Zero discoverability/link-preview metadata.** `index.html` has no meta description, no
   OpenGraph tags — bare `<title>EDGES Studio</title>`. Nothing for a search engine to index;
   a forwarded link (the actual origin use case — one coach sending EDGES to another) gets a
   blank/generic preview card instead of anything explaining what it is.
3. **No support/contact channel anywhere** — no mailto, no contact link, if coach #1 hits a bug
   there's no path back to Stefan.
4. **No liability/accuracy disclaimer on the compliance checker specifically.** `PRIVACY.md`
   covers privacy; nothing states the compliance pass/fail is a planning aid, not a guarantee of
   ISU legality. Real-consequence domain (a coach could lean on the green check for an actual
   competition submission).
5. **No stated browser-capability expectations** — vault/File-System-Access only works on
   Chromium; Safari/Firefox get a confirmed-working download-fallback path, but nothing tells a
   coach in advance which browser gets the full experience.

No code changed — this is an assessment pass. Findings 1–3 are small and independent of the
deferred-tour/docs-suite reasoning; worth a short bundled pass whenever Stefan wants it. 4–5 are
lower urgency, conscious yes/no rather than must-fix.

## 2026-08-04 — Reconciled docs/PLAN.md against actual shipped state; consolidated open items

**Why** — Stefan asked for a full open-work-items list (product decisions included), then asked
to reconcile `docs/PLAN.md` (dated 2026-07-25, drifted stale under fast-moving `progress.md`) and
make sure the list didn't just evaporate into chat history.

**PLAN.md reconciliation** — checked every §4 open item (O1–O20), the §5 module status table, and
the §9 Studio work-unit table directly against the codebase rather than trusting the doc's own
claims. Tagged each ✅ shipped / 🔶 partial / ⬜ still open. Findings, biggest first:
- **O10 (GOE/PCS) was flatly wrong** — the doc said "scorer does base value (TES) only." PCS is
  fully built and live: `studio/pcsDefaults.ts` + `engine/programScore.ts` compute
  `TSS = TES(BV+GOE) + PCS`, shown in the Score Forecast panel with full component breakdown.
  This was the single biggest stale claim in the document.
- **Rinkside was missing from the module table entirely** and listed "Not started" in the §9 work
  table. Actually RS-0 through RS-5 are shipped (21 files); RS-6 is the one real gap.
- **O5 (2026-27 catalogue), O7 (expressions catalogue)** — both shipped, confirmed via
  `data/catalogues/`.
- **O6 (profile inheritance), O8 (jump-box enforcement), O9 (spin level derivation), O17
  (deu-s.de import)** — all confirmed still genuinely open via direct codebase search (not just
  "doc didn't say," actually absent).
- **O14 (pairs profiles)** — 7 pairs requirements profiles now exist for 2026-27 (were 0), but
  the scoring engine and Studio UI still don't consume them — data shipped, feature didn't.
- **O15 (export projections), O16 (optimizer), O18 (trajectory), O20 (choreo metadata)** — all
  partially shipped; noted exactly which slice landed and which didn't rather than a blanket
  status.
Rewrote §6 (Recommended Sequence) to reflect the real current priority order (RS-6 first, not
"Rinkside scaffold" which is mostly done); kept the superseded 2026-07-25 sequence in a collapsed
`<details>` block for history rather than deleting it.

**Consolidated the open-items list** — added a new "Open work items — decisions & signoffs
needed" register directly under this file's header (numbered, cross-referencing rather than
duplicating the existing Ideas/Backlog section) so today's chat-only findings have a durable,
update-in-place home instead of evaporating once the conversation scrolls past.

No code changed. Local-only; nothing to test (`ci_gate` unaffected).

## 2026-08-04 — Acted on Stefan's product-gap responses: Help page, disclaimer, browser note, sticky-bar bug

**Why** — Stefan responded to the 5-item product-gap list with per-item direction (1: build a
real in-Studio page, not markdown; 2: outline what's needed, don't build; 3: waiting on an email
address; 4/5: "good catch, please add") plus a new bug report (sticky compliance-profile header
overlapping content on scroll), then stepped away with "go ahead with items you can do
autonomously."

**New bug found and fixed — sticky Protocol-pane header bled through scrolled content.**
`ProtocolPanel.svelte`'s sticky "Rules: <ruleset>" bar used `--material-pane-bg`. First attempt
switched to `--material-pane-header-bg` (a token that exists specifically for this purpose in
every theme preset checked) and shipped it — then verified live in the browser and found the bug
still reproduced. Investigated further: both tokens resolve to **alpha=0** in the default "Ice"
theme; the pane's real solidity comes from `backdrop-filter: blur()` on the outer pane wrapper,
not background alpha. Tried adding a matching `backdrop-filter` to the sticky bar itself — no
visible effect (a nested-backdrop-filter rendering quirk). Also found `--material-pane-header-
backdrop` is dead plumbing: declared in the token schema, hardcoded to `'none'` in every material
tier branch, never wired to a real blur anywhere. Landed on a solid, fully-opaque `--ice`
background instead — verified live that this fully eliminates the overlap, reads as visually
coherent (close to the pane's own tone, no jarring seam). Two commits (`757c387` then `246ae60`,
the second an honest correction of the first once real testing showed it wasn't enough).

**Item 4 — compliance-checker disclaimer.** Added to `ProtocolPanel.svelte`'s Compliance section:
"Planning aid from bundled rulesets — not a guarantee of ISU legality. Verify before competition
submission." Matches the established disclaimer pattern already used on `IceCoverageSection`
("not a judge PCS score").

**Item 5 — browser-capability messaging.** `LibraryScreen.svelte`'s empty-state vault hint only
ever appeared when File System Access was available (Chromium). Added the `{:else}` branch for
Safari/Firefox, framed as what's available now rather than what's missing.

**Item 1 — dedicated in-Studio Help page.** Built `HelpShell.svelte` (mirrors `SettingsShell.
svelte`'s modal chrome exactly — same tabbed nav, same glass treatment) with three panels
(`HelpWhatIsEdges`, `HelpSendProgram`, `HelpPrivacyLicensing`) migrating the three orphaned
`docs/coach/*.md` files into real Studio UI, cross-linked to each other. Entry point: a "?"
button next to Settings in both the Library and in-program top bars — reachable from the very
first screen a coach sees, not buried. Deliberately used a plain "?" text glyph rather than a
fabricated Material Symbols SVG path (the existing icon set is hand-copied real Google glyph
data; inventing a plausible-looking path for "help" risked shipping a wrong/garbled shape).
Commercial-licensing contact line reads "Contact information is being set up" rather than a fake
email, pending item 3. This is a first draft using the existing docs' content — copy is Stefan's
to review/edit, not final. Verified live: all three tabs render correctly, cross-links work,
modal matches Settings' visual language.

**Item 3 — support/contact channel — done.** Stefan set up `hello.edges.studio@gmail.com`. Wired
it in two places: the Help modal's nav column carries a persistent "Questions or found a bug?"
mailto footer visible on every tab (not just buried in one panel — the actual finding was "no
support channel anywhere"), and the Privacy & Licensing panel's commercial-licensing note now
links the same address instead of "contact information is being set up."

**Item 2 — discoverability/link-preview metadata: outline only, per Stefan's ask, not built.**
See the outline in the "Open work items" register above (updated in place) — domain name status,
title/description copy needing his sign-off, an OG image needing real design work (existing
wordmark assets could be a starting point but a composed 1200×630 social card is a design
decision), and one substantive open question: does he want this indexed by search engines now
(repo is still private, coach #1 not yet contacted) or should it work for forwarded links only
(`robots: noindex` until he's ready for cold discovery)?

**Verified**: `npm run check` clean throughout (0 errors, no new warnings from any new/changed
file). Full `ci_gate` run for the Help feature specifically. All local commits, nothing pushed.

## 2026-08-04 — Ice coverage: re-tuned the weightedFraction cap (was still stricter than warranted)

**Why** — After the ceiling fix below, Stefan said "please tune it" in response to my own flagged
observation: the ceiling rescale only moved the real fixture 47→54, smaller than expected, because
`WEIGHTED_COVERAGE_CAP_SEC` (0.5s, chosen earlier today) required more per-cell dwell for full
credit than a normal single glide-through actually produces.

**Measured, not guessed**: added a temporary debug hook, ran it against the real FS fixture's raw
per-cell dwell distribution before any fix. Median touched-cell dwell was **0.27s** — already well
under the 0.5s cap, meaning even a typical glide-covered cell was only earning partial credit.
p10=0.11s, p90=0.55s.

**Re-derived the cap from physics instead of picking another flat number**: a single straight-line
crossing of a 0.5m cell at design speed takes `cellSizeM / speedMps` (~0.09s at defaults). Curved
paths cross at an angle, and the sampling in `collectTrajectorySamples` naturally compounds dwell
in cells near a path's centerline from overlapping nearby samples, so 2x that ideal crossing is a
better real-world reference — landing at ~0.18s, which independently lands near the empirical
15th-20th percentile measured above. Two independent reasoning paths (physical crossing-time
model, empirical percentile inspection) converged close together — a better calibration signal
than either alone.

**Made the cap derived, not flat** (`weightedCoverageCapSec(cellSizeM, speedMps)`,
`WEIGHTED_COVERAGE_CROSSING_MULTIPLIER = 2`): a flat 0.5s cap would silently miscalibrate if a
coach changes their program's design speed (slower speed = more time to cross a cell = the same
physical crossing should need a larger cap, not a fixed one). Removed `WEIGHTED_COVERAGE_CAP_SEC`
entirely rather than keep it as a stale, unused export.

**Net effect on the real fixture, at its own actual design speed (5.0 m/s, not the 5.5 default)**:
stretch index **47 → 66** total across both of today's follow-ups (ceiling rescale + cap tuning).
Verified live in the Studio UI, not just the CLI tool — the CLI's hardcoded 5.5 m/s default gave
63, the live app's per-document design speed gave 66; confirmed this was an expected difference in
input, not a discrepancy in the engine, by recomputing at 5.0 m/s and getting an exact match.

**Verified**: extended `ice-coverage-test.ts` — cap scales exactly 2x when speed halves; a
dwell value strictly between the fast-speed and slow-speed cap is credited *more* at the faster
(smaller-cap) speed, not less (the correct, slightly counterintuitive direction — a faster design
speed sets an easier bar to fully clear). Proved via revert/restore (stashed just this change,
onto the already-committed ceiling fix — confirmed the new assertions fail/crash without it).
Ported identically to `scripts/ice_coverage.py`; Python↔TS parity green. Full `ci_gate` green
(173 TS tests, vitest, parity, typecheck, build). Local commit only, nothing pushed.

## 2026-08-04 — Ice coverage: realistic per-program ceiling (100% of the rink was never the target)

**Why** — After the three-bug fix above, Stefan pushed back: "wouldn't you agree that even 48 is
rather low for the sample prog? There is only so much ice that can be covered in a given
program." Right call — I'd fixed the math but not the calibration. Confirmed the physics: a
219s program at design speed with a 1.5m blade could in theory sweep ~100% of the rink in a
single non-overlapping pass, but real choreography never approaches that (spins hold ~8s
stationary, paths inevitably re-cross). Offered three framings (rescale against a realistic
ceiling / qualitative bands / leave it absolute); Stefan chose rescaling, specified the ceiling
should be a function of **program duration** and **compliance profile** (required spin load) and
asked for ideas on the unavoidable "real routing isn't a space-filling curve" efficiency loss —
specifically noting **start/end poses converge near center, and diagonal transitions cross
center too**.

**Model implemented** (`estimateCoverageCeilingFraction` in `iceCoverage.ts`):
1. **Stationary time deduction**: `requiredSpinCount × 8s` (the same spin-duration default used
   elsewhere in the app) subtracted from music duration. Uses the **bound profile's required
   minimum** spin count, not the coach's actual placed count — Stefan's call, so the ceiling is a
   stable reference that doesn't shift on every edit. Jumps aren't deducted (brief, and involve
   real travel a flat duration wouldn't model well); step/choreo sequences aren't deducted (they
   actively cover new ground, they're not a hold).
2. **Theoretical max swept area** = remaining glide time × design speed × blade width.
3. **`ROUTING_EFFICIENCY_ASSUMPTION = 0.6`** discounts that theoretical max. Documented as an
   assumption, not a derived constant — reasoned from Stefan's two structural cues (guaranteed
   center convergence at both ends of the program, plus a meaningful share of cross-rink
   transitions routing near center) to estimate roughly a third of path length is "central and
   partly redundant" rather than reaching new ice. Flagged in the code comment as something to
   recalibrate once there's real program data, not first-principles physics.
4. `stretchIndex` now rescales `weightedFraction` against this per-program ceiling instead of the
   flat rink area. `weightedFraction` itself is untouched (still the honest raw physical
   measure); the new `coverageCeilingFraction` field carries the ceiling separately so nothing
   already using `weightedFraction`'s meaning breaks.

**Net effect on the real fixture**: `stretchIndex` **47→54** (ceiling ≈54% of the rink for this
program's duration/profile). Real, but a smaller jump than the "100 is unreachable" framing might
suggest — worth being honest about why, rather than only reporting the number: the *raw*
`weightedFraction` (14%) is still well below even this smaller ceiling (54%), because
`WEIGHTED_COVERAGE_CAP_SEC` (0.5s, chosen in the earlier fix today) requires more dwell-per-cell
for full credit than a single glide-through at design speed actually produces (~0.09s to cross a
0.5m cell at 5.5 m/s) — so most glide-covered cells earn partial, not full, credit independent of
the ceiling question. That's a second, separate lever from today's ceiling work; flagged for
Stefan rather than changed again unprompted in the same session.

**Verified**: extended `ice-coverage-test.ts` — ceiling defaults to 1 (no rescale) with no
`musicDurationSec`; ceiling matches the hand-derived formula exactly; more required spins →
smaller ceiling → higher score for identical raw coverage (checked with a big-enough gap to
survive integer rounding, since the mild case didn't move the rounded score at all); ceiling
never exceeds 1. Proved via revert/restore (stashed just this addition — the three-bug fix
underneath stayed in place — confirmed the new assertions fail/crash without it). Ported the
identical model to `scripts/ice_coverage.py` (same constants, same formula) and updated both
parity scripts (`ice-coverage-parity.ts` / `ice_coverage_parity_test.py`) to resolve the bound
profile's spin count on each side independently — parity green including the new
`coverageCeilingFraction` field. Full `ci_gate` green (173 TS tests, vitest, parity, typecheck,
build). Local commit only, nothing pushed.

## 2026-08-04 — Ice coverage heatmap: three interacting bugs fixed (zone math, score, visual)

**Why** — Stefan: "can you take a look at the heatmap feature? I don't think it's well
implemented currently." Investigated with real data (the bundled Junior Ladies FS fixture, a
full program with 86% of gaps path-drawn) rather than reading the formulas in isolation, and
found three bugs that compound into "the feature doesn't look right":

1. **Zone-balance percentages didn't sum to 100%** — summed to **18%** on the real fixture.
   `zoneTime[z] = zoneDwell[z] / totalDwell` divided raw per-sample dwell seconds by a
   *grid-cell-stamped* total that's ~7x inflated (blade-width discs stamp each sample into ~7
   neighboring cells). This corrupted `balanceScore`'s entropy math and made the "Sparse zones"
   note fire on **7 of 8 zones** on a well-covered program — a warning that fires almost always
   isn't informative. Fixed by tracking raw dwell separately (`rawDwellTotal`) and dividing by
   that, not the grid sum. `totalDwellSec` (public field) now reports the real ~194s of dwell on
   a 219s program instead of a nonsensical 1068s.
2. **`weightedFraction` (55% of the headline `stretchIndex`) was numerically dead** — computed
   to **0.0099** on the same well-covered program, because its formula
   (`totalDwell / rinkArea / 60`) had a denominator ~100x too large for any realistic program.
   Half the score's weighting contributed nothing regardless of actual coverage. Replaced with a
   per-cell-capped time-weighted measure (`WEIGHTED_COVERAGE_CAP_SEC = 0.5s`): each cell's dwell
   contributes up to the cap, so one long spin-hold can't dominate the score the way one raw
   number could, while cells with real but modest dwell (typical glide-through coverage) now
   contribute meaningfully instead of rounding to ~0.
3. **The visual heatmap normalized every cell against the single hottest cell** (always a held
   spin/pose) — checked the real opacity distribution: **90% of touched cells rendered at ~9%
   opacity** (the floor is 8%), visually indistinguishable from empty ice. Stefan chose the
   percentile-clipped fix (of three options offered): normalize against the 90th-percentile
   touched-cell value instead of the max, so the top ~10% (real hotspots) clip to full brightness
   and the rest of the ice — actual glide-path coverage — becomes visible. Verified live in the
   browser on the same fixture: the heatmap now clearly traces the drawn paths across the rink
   instead of a couple of faint blobs.

**Net effect on the real fixture:** `stretchIndex` 14→47, `zoneTimeSum` 18%→100% (was the core
bug), "sparse zones" 7-of-8→2-of-8 zones flagged (now actually selective), median visible-cell
heatmap opacity 0.09→0.29.

**Python parity** — `scripts/ice_coverage.py` is a full reference mirror of the TS engine with
an active parity test (`ice_coverage_parity_test.py`, part of `ci_gate.py`). Had the exact same
bugs (it's a line-for-line port); ported the same fix (raw dwell tracking, capped weighted sum)
to keep parity green. The percentile-clip heatmap fix is TS/UI-only — no Python consumer reads
heatmap data, so nothing to port there.

**Verified**: new `app/scripts/ice-coverage-test.ts` — synthetic 4-zone case proves `zoneTime`
sums to exactly 1 and matches hand-computed values; a solo-hold cap test proves a 40x-over-cap
hold scores identically to an at-cap hold (proving the cap works) while stays bounded to [0,1]; a
graduated-distribution case proves the median heatmap cell is meaningfully visible next to an
outlier hold. Proved via revert/restore: reverting `iceCoverage.ts` fails 7 of 8 assertions
against the exact bugs found. Full `ci_gate` green (173 TS tests, vitest, Python↔TS parity incl.
the ice-coverage parity test, typecheck, build). Local commit only, nothing pushed.

## 2026-08-03 (overnight) — Coach handoff PDF: grayscale legibility concern confirmed real

**Why** — Ideas/Backlog had an unverified note: "current design leans on teal vs. red/blue for
differentiation; unverified whether it still reads on a black-and-white rink-side printer."
Verification only (no redesign) — measuring whether the concern is real is a technical check;
picking new colors is a design decision for Stefan.

**Found:** `coachHandoffSheet.ts` draws the coach's own path/element markers in teal
(`--accent-teal`, `#2a7a78`) against optional hockey-rink markings — `center`/`goal` lines in red
(`#c62828`) and `blueLine`/`faceoff` in blue (`#1e5bb8`), for coaches on shared hockey ice who
enable `showHockeyMarkers` (opt-in, default `false` — so this only bites when that toggle is on).
Computed grayscale luminance three ways (BT.601 print/video luma, simple RGB average, HSL
lightness — printer drivers vary in which they use):

| | BT.601 | avg | HSL L% |
|---|---|---|---|
| teal (path/markers) | 97.9 | 94.7 | 32.2% |
| red (center/goal) | 87.2 | 92.7 | 46.7% |
| blue (blue line/faceoff) | 83.4 | 101.7 | 42.0% |

All three land within roughly 5–15 points of each other on a 0–255 scale under every method —
never a confidently-separable gap, and print halftoning/dot-gain would compress it further. On
a true black-and-white rink-side printer, the coach's own path likely reads as nearly the same
gray as the rink's hockey lines it's supposed to stand out from.

**Not fixed — flagged for a design decision:** this is real but conditional (only the
`showHockeyMarkers` opt-in path). The standard fix for hue-only differentiation that fails in
grayscale is to also vary line *style* (dashed/dotted/solid) or stroke weight, not just color —
same principle as colorblind-accessible chart design. Didn't pick a fix unprompted; flagging for
Stefan's call on priority (this print path is opt-in and secondary to the primary rink-map export).

No code changed. Local-only, nothing to commit for a verification-only finding.

## 2026-08-03 (overnight) — Closed the sweep's last named gap: governance gate + catalogue loading

**Why** — Stefan asked what was left of the bug-audit sweep before signing off for the night. The
plan's own tier list had separated "consent semantics" (audited clean in round 1) from "the gate
*mechanism* itself" (never specifically checked), plus named `lib/data/registry.ts`/
`expressions.ts`/`theatricalIntents.ts` catalogue-loading as lower-priority and not yet covered
by any of the 8 tiers. Closed both before starting a fresh-angle pass.

**`lib/governance/featureGate.ts` + `consent.ts` — audited clean.** Traced every `FeatureId`
marked `'personalized'` to a real consumer: `ROSTER_REPERTOIRE`/`ROSTER_SUCCESS_RATES` gated on
both the write path (`athleteStore.ts` no-ops the mutation) and the display path (`RosterEditor.
svelte` forces `gridView` back to `'known'`, hiding rate numbers, not just locking edits) —
consistently enforced, not a decorative boolean. `OPTIMIZER` throws via `requirePersonalization`.
`STRETCH_FLOORS` gates 3 separate surfaces (ProtocolPanel, IceCoverageSection,
SettingsPersonalizationPanel), all consistent. `consent.ts`'s `hasPersonalizationConsent` defaults
safely to `'none'` on a null/undefined profile; `normalizeConsent` even hardens against a
`status:'granted'` with no attestation. One FeatureId, `TRAJECTORY`, has zero consumers anywhere
— confirmed not a leak (nothing reads it, so nothing bypasses it): it matches
`docs/GOVERNANCE.md`'s "projecting a named child's future (trajectory/optimizer output)" line as
a reserved slot for a projection feature that was never built, not a live gap. No bug.

**`lib/data/registry.ts`/`expressions.ts`/`theatricalIntents.ts` — audited clean.** These
resolvers return `null` (or fall back to a bundled `CORE` catalogue for expressions) on a missing
ruleset/catalogue id instead of throwing — this looks like a `data-quality.md` "fail loud"
violation at first glance, but it's actually E6's required behavior: a document can reference a
ruleset/catalogue id an older app build doesn't recognize yet, and every caller already
null-checks and degrades gracefully (e.g. `evModel.ts`'s `outcomeValues` falls back to a base-only
estimate). Fail-loud is the right call for internal data pipelines; graceful-degrade is the right
call for user-file-referenced ids. Checked one specific suspicion by hand rather than leaving it
vague: `moduleByRelativePath` merges profile/catalogue/turns/physics modules into one pool and
does substring-suffix matching, which could in theory cross-match two different file types if
their relative paths happened to collide — verified against the real 35-entry
`data/manifest.json` that no such collision exists today. `theatricalIntents.ts` is a 6-line
re-export shim, nothing to audit.

**`clampPlacementStart`'s narrow edge case (`placementTiming.ts`) — re-verified, still correctly
left alone.** Round 1 flagged but didn't fix: an element whose duration exceeds its target
chapter's own length collapses to the chapter start, which could overlap existing content.
Re-checked the claim that this isn't silent by actually tracing the call path this time (not just
re-reading the comment): `placeEventFromPayload` → `resolvePlacementStartSec` (which clamps) →
`reportTimelinePlacementFeedback` → `analyzeEventTimelinePlacement` runs on the *actual* final
placement every time and flashes a warning on overlap. Confirmed, not assumed. No change.

No code changed this entry — three real audit targets, three clean results, each verified by
tracing actual call paths rather than trusting the original assessment. `ci_gate` unaffected (no
diff to test). Local-only, nothing pushed.

## Systematic bug-audit — extended sweep, round 2 (started 2026-08-03)

Stefan, after the round-1 sweep below closed: "make sure this app is 100% bulletproof" before the
next Netlify push. A directory inventory of `app/src/lib`/`rinkside` turned up large subsystems
never named in round 1's audited-or-clean list — document core/domain stores, the scoring/
compliance math itself (round 1 audited ruleset *resolution*, not the arithmetic), packaging
beyond the version gate, most of Rinkside beyond the one write-back fix, the Studio interaction
layer, rink geometry, and theme/material. Scope: everything, including UI/theme (Stefan's call —
not just data-integrity paths). Priority-tiered A (highest blast radius) → H (cosmetic only), same
methodology as round 1: Explore-agent research → hand-verify → fix → regression test →
revert/restore proof → full `ci_gate` → commit. Running straight through, flagging product
decisions or three-strike failures as they come up rather than pausing per tier.

### Tier A — document core & domain stores (done)

Explore-agent audit of `lib/document/{core,mutations,lifecycle,read,subscribe,resetRegistry}.ts`
and the `domains/*.ts` stores not covered by round 1. **3 bugs found and fixed:**

1. **`cloneEventAt` stripped `stepSequenceRef` but not its sibling `choreoSequenceRef`.**
   Duplicating or pasting a choreo-move linked into a ChSq container carried the ref onto the
   clone; the next `applySequenceSync` pass silently absorbed the duplicate into the container's
   compiled span/base value — no confirm step, no clean undo. Every other mutation site
   (`deleteEvent`, `placementStore`) already treats the two refs symmetrically; this one was
   missed when `choreoSequenceRef` was added a few hours after the `stepSequenceRef` strip line,
   per git history. Fixed: strip both. `clone-event-sequence-ref-test.ts`.
2. **`pendingCategorySync` (athlete category/ruleset conflict confirm dialog) wasn't scoped to a
   `documentId`.** `ConfirmDialog`'s stage has `pointer-events:none` outside the dialog box, so
   background UI stays clickable while it's open — switch programs, then click through the now-
   stale dialog, and the sync computed for the first document applies to whichever program is
   open now. Same shape as the `discardProgramRecovery` bug from round 1. Fixed: pending state
   carries its source `documentId`; confirm bails if the open document doesn't match, and the
   state is cleared outright on every package load so a stale dialog can't linger across a swap.
   `pending-category-sync-scope-test.ts`.
3. **`clearProgram` wiped `annotations` but left `selectedAnnotationId`/`annotationMenu`
   dangling** — the same "clear the document, forget to clear a reference to it" shape as the
   already-fixed undo/redo and clearIce/clearProgram multi-select bugs (WP01 P1-2/P1-3). Both live
   consumers happen to null-guard today so nothing currently renders broken, but it's a real
   inconsistency and a trap for future code that caches "the open annotation" by id. Fixed: clear
   `selectedAnnotationId`, use the shared `closeContextMenus()` instead of hand-rolling two of the
   three menu stores. Extended `event-store-test.ts`.

All three verified via revert/restore (reverted each fix by hand, confirmed the new assertion
failed, restored, confirmed it passed). Full `ci_gate` green: 167 TS script tests, vitest, parity,
typecheck, production build. Local commits only, nothing pushed.

**Also checked and confirmed clean:** the store facade itself (`program.set`/`update` only ever
called from `core.ts` — no bypass anywhere in `app/src`), `sequenceCompileStore.ts` (every
mutation path funnels through the one `applySequenceSync` recompute, no stale-bypass found),
`chapterUiStore.ts` (`deleteChapter` correctly clears `activeChapterId`, its one consumer already
null-guards), `transportControl.ts`/`transportStore.ts` (DOM/gesture state correctly left
un-reset; time/playing correctly reset on package load), `read.ts` (pure projection helpers, no
I/O), and the athlete-identity subsystem generally (re-verified — no fourth leak instance beyond
round 1's three).

**Flagged, not fixed — a product-scope decision, not a bug fix:** `appendBoardsNote`
(`boardsNotesControl.ts`, Rinkside's "live notes at the boards" feature, docs/RINKSIDE_ACCESSIBILITY.md
RS-5, "first mutation") writes a real `Annotation` into the in-memory document via `updateProgram`.
But round 1's fix #7 today *intentionally* removed Rinkside's write-back entirely (a coach opening
Rinkside on a second device could otherwise overwrite Studio's newer save with a stale snapshot),
and RS-6 ("Handoff + offline" — the mechanism to actually get Rinkside's session data back to
Studio) is documented in that same file as not yet built (blank scorecard). Net effect: a boards
note typed into Rinkside today shows a success message ("Note added") and appears in the session
list, but lives only in that tab's memory — closing the tab or reloading silently loses it, with
no warning that it was never durable. This isn't a "fix the code" question (the removed write-back
was correct) — it's "what should RS-6 actually be" (session-local storage? sync back to Studio on
next open? explicit export?), which is Stefan's call. Left alone pending that decision.

### Tier B — scoring/compliance math (done)

Explore-agent audit of `lib/engine/*`, `lib/engine/compliance/*`, `lib/engine/customProfile/*` —
round 1 audited ruleset *resolution* (profile-id lookup, `extends` inheritance), never the
arithmetic/rule-evaluation itself. **5 bugs found and fixed, all live in currently-shipped
requirements profiles** — every one is a case where a fully legal program would silently fail
compliance, or (in one case) an illegal one would silently pass:

1. **Required-axel-by-exact-code check missed a combo-embedded axel** (`compliance.ts`). An
   earlier fix (`46f4feb`) taught the `requiredAxel.axelType` branch to check individual jump
   legs, not raw pass codes, because a combo like `"2A+2T"` doesn't itself end in "A" even
   though its first leg is one. The sibling `requiredAxel.code` branch right below it — used by
   **every live senior/junior SP profile** (exact `"2A"`/`"1A"` requirements) — never got the
   same fix. A skater legally combining their required double Axel with their jump combination
   got a false "Required 2A missing" FAIL. Fixed: mirror the `axelType` branch exactly.
2. **Jump-combo repeat check bailed on ALL repeat rules if ANY named slot was unresolved**
   (`jumpCombo.ts`). Resolving the "required axel solo" or "solo non-axel jump" slot fails when
   the axel is embedded in the combo itself (no separate solo pass) — correctly triggers a
   warning, but the code then skipped the repeat check for the OTHER slot too, even when it
   *did* resolve. A combo whose second leg duplicated a genuinely separate solo non-axel jump
   silently passed instead of failing. Fixed: an unresolved slot only suppresses its own check
   now, not the sibling's.
3. **`tripleRepeatInMulti` double-counted every repeated triple leg** (`jumpRepeatCaps.ts`). Two
   consecutive loops each summed the same set of repeated-triple keys; the second re-added the
   multi-count on top of the first's already-correct total. Both shipped Advanced Novice FS
   profiles cap this at 2 — a program with exactly 2 legal repeats (at the cap, should PASS)
   computed to 4 and was incorrectly FAILed. Fixed: deleted the redundant second loop.
4. **Custom-profile `jump.axel`/`jump.code` `require` rules missed combo-embedded jumps**
   (`customProfile/evaluators/jump.ts`). Same blind spot as #1, one layer up: both evaluators
   counted solo passes only, while the sibling `block`/`allow` modes in the same file already
   correctly inspect combo/sequence legs. A coach-authored "must include 2A" rule would
   false-FAIL a program where the jump was legally combined. Fixed: both now search all legs.

All fixed, regression-tested (new/extended test cases in `compliance-jump-combo-test.ts`,
`compliance-jump-repeat-caps-test.ts`, `custom-profile-rules-test.ts`, new
`compliance-required-axel-code-test.ts`), and verified via revert/restore. Full `ci_gate` green:
168 TS script tests, typecheck, production build. 4 commits (bugs #4's two sibling fixes shared
one commit — same file, same root cause, found in the same pass).

**Also checked and confirmed clean:** `programScore.ts`/`bvDisplay.ts`'s catalogue-first-then-
planned base-value priority (no other stale-plannedBaseValue read sites), `jumpAchievementBonus.ts`/
`jumpVarietyBonus.ts` (zero-jump/all-identical/dedup edge cases, always recomputed fresh — no
cacheable state to go stale), `stepSequence.ts`'s level thresholds (match the catalogue's own
documented simplification), `jumpRepeatCaps.ts`'s other caps (boundary operators all correct),
`migrateV1.ts` (exhaustive, fails loud on unknown kinds), `ageEligibility.ts`/
`stepSequenceRequirements.ts`/`jumpLayout.ts`/`jumpSequence.ts` (boundary conditions consistent;
the one gap — `coverage: 'acrossSequences'` — is explicitly commented as deferred and unused by
any shipped profile), and `score.ts`'s module-level SOV-table cache (immutable catalogues loaded
once at build time — can't actually serve stale data across documents).

**Flagged, not fixed — needs hand-verification against the ISU rule text, not a code question:**
`evModel.ts`'s `outcomeValues` marks *every* leg of a combo as under-rotated/downgraded/fallen
together when modeling an outcome distribution, rather than a single-leg failure — may understate
the optimizer's EV forecast for combo elements (read-only advisory number, not the protocol
TES/GOE math). No test file covers `evModel.ts` at all. Also noted: `jumpCombo.ts`'s `secondJump`
mismatch pushes a FAIL without an early `return`, so a confusing trailing "no repeat" OK message
can appear alongside a real FAIL — doesn't change compliance outcome, just messaging.

### Tier C — custom ruleset authoring (done)

Explore-agent audit of `lib/compliance/*` (the rule-builder UI's supporting code, distinct from
the evaluation engine Tier B already covered). **3 bugs found and fixed:**

1. **`isJumpRule` matched any `scope.startsWith('jump.')`, not just the `jump.code` scope the
   mandatory/block grids actually own.** Editing either grid rebuilds the rule list via
   `withJumpRuleCodes`, which strips every "jump rule" and only re-adds the two grid-owned
   `jump.code` rules — silently deleting any `jump.axel` or `jump.rotation` rule on the profile,
   persisted immediately with no warning. Fixed to match `scope === 'jump.code'` exactly,
   mirroring the already-correct `isSpinShortcutRule`.
2. **`evaluateJumpRotation`'s "max N rotations per leg" check filtered to solo `type:'jump'`
   elements before ever reaching the per-leg `code.split('+')` logic** — a quad embedded in a
   combo/sequence was never checked at all, while the same quad performed solo was correctly
   caught. Third instance of the exact "combo blind spot" shape found today (after two in Tier
   B), in sibling functions of the very same file. Fixed by removing the type filter.
3. **`element.type`'s rule-builder UI offers a "require" effect, but the evaluator never read
   `rule.effect`** — it always applied forbid semantics, and the rule-summary text always said
   "Ban types" regardless of what the coach picked. A coach configuring "require: step_sequence"
   got a rule that FAILED when present and PASSED when absent — inverted, with nothing in the UI
   contradicting it. Implemented real require semantics and fixed the summary text.

New `custom-profile-editor-jump-grid-test.ts`; each bug verified individually via revert/restore.
Full `ci_gate` green: 169 TS script tests, typecheck, production build. One commit (all three
found in the same pass, same file family, one shared regression test file).

**Also checked and confirmed clean:** `jumpRuleGrid.ts`/`spinRuleGrid.ts` (solo-only grids by
design; the evaluators they feed already resolve combo legs correctly), `withSpinFeatureRules`/
`isSpinShortcutRule` (exact id/scope match, no equivalent silent-deletion risk), `constraintKinds.ts`
defaults vs. `migrateV1.ts` (shapes match 1:1), `ruleRegistry.createRuleForScope` templates
(`duration.total`, `spin.features` match their evaluators exactly), rule-id generation
(`crypto.randomUUID()`, no collisions, no leaked module-level state across editing sessions).

**Noted, not a bug — flagging for awareness:** `profileFixtureRunner.ts`/`profileReview.ts` don't
implement a "preview the coach's draft custom overlay against fixtures" feature at all — they run
bundled built-in profiles against gold fixtures for the separate maintainer-only "Bundled profiles"
sign-off screen, unrelated to the custom-profile editor's draft overlays. If a coach-facing preview
of a draft custom profile was assumed to exist somewhere, it doesn't. Also: `jumpCodeCatalogue.ts`'s
`catalogueSoloJumpCodes()` and `scopes.ts`'s `CUSTOM_PROFILE_RULE_SCOPES` are both dead code/dead
registries, unreferenced anywhere — not a bug, just cleanup debt.

### Tier D — packaging/export pipeline (done)

Explore-agent audit of `lib/package/*` and `lib/export/*` beyond the chapter-dedup fix from round
1. **2 bugs found and fixed, both data-loss on an ordinary open→edit→autosave cycle:**

1. **Local autosave could silently delete a program's link to its own athlete.** `packProgram`
   inferred "deliberate athlete strip" from "no profile was passed" — but the ordinary local
   write-through path also passes no profile whenever this browser's local dictionary just
   doesn't have the linked athlete cached (opening a file from another coach/device, or a fresh
   browser before re-importing). Both cases were treated identically, so the very next autosave
   silently deleted `meta.athleteId` from the file on disk — the only remaining thread back to
   that athlete's data, since profiles aren't embedded by default. Fixed with an explicit
   `dropAthleteLink` intent flag, set only by the deliberate share-export "don't include athlete"
   choice; local autosave never sets it, so a cold local cache can no longer delete the link.
2. **Write-through never honored the file binding's `embedAthlete` policy**, unlike `embedAudio`
   (which correctly re-embeds on every write when the binding says so). A file that arrived with
   a bundled athlete profile silently downgraded to local-only on the very first autosave after
   opening. Fixed to read `policy.embedAthlete` symmetrically.

Both fixed, regression-tested (extended `pcs-athlete-strip-test.ts`, new
`storage-write-through-embed-policy-test.ts` — the latter builds a real file binding via the
in-memory FSAA test handle and inspects the actually-written bytes), verified via revert/restore.
**Also fixed in passing:** a pre-existing duplicate `ProgramExportOptions` interface — `edges.ts`
had its own local declaration distinct from `storage/types.ts`'s same-named one, which `npm run
check` caught when only one had the new field (plain `tsc` did not — a reminder that `npm run
check`, not bare `tsc`, is this project's real gate). Full `ci_gate` green.

**Also checked and confirmed clean:** `athletePack.ts` (embed-only logic correctly scoped, never
touches `meta.skater` on non-embedded saves), `buildManifest.ts` (rebuilt fresh on every pack —
can't go stale), `normalizeProgram.ts`/`programFactory.ts` (schema-complete, `documentId` always
filled), `validateProgram.ts` (genuinely warn-only, never coerces), `libraryStamp.ts`,
`localAuthor.ts` (correctly scoped, no cross-file identity leak), `packageNotice.ts`,
`handoffBrand.ts`/`handoffTheme.ts`/`pdfColor.ts`/`handoffGlyphSvg.ts` (no silent-blank-glyph
path), and `coachHandoffOverviewPdf.ts` specifically re-checked against the chapter-dedup bug
already fixed today — it shares the same `getChapterizedSequence()` call, so it inherits the fix
rather than needing its own.

**Noted, not a bug:** `buildManifest.ts`'s `inferRulesetMeta` hardcodes `2026-27` catalogue
filenames regardless of the program's actual season — but mirrors the Python reference
implementation exactly and the field is never read anywhere in-app. `pdfColor.ts`'s `hexRgb`
assumes 6-digit hex; every real color source is already 6-digit, so unreachable in practice.
Neither actioned.

### Tier E — Rinkside surface (done)

Explore-agent audit of `rinkside/projection.ts`, `rinkside/layout/*`, `rinkside/panes/*`,
`rinksideFilePick.ts`, `loadCoachAppearance.ts`, `loadDevProgram.ts`, and the shell/menu
components — beyond the write-back fix from round 1. **2 bugs found and fixed:**

1. **The "import display settings" banner was effectively un-dismissable during playback.**
   `projection` re-emits on every playhead tick (multiple times per second while playing), and
   the subscribe callback unconditionally re-derived `showAppearanceBanner = true` whenever a doc
   was loaded and appearance hadn't been imported. Dismissing only flips local state, so the very
   next tick flipped it straight back — a real, distracting glitch in front of a coach at the
   boards mid-lesson, 100% reproducible on any program without imported display settings. Fixed
   to only raise the banner on a genuine document transition (`documentId` change), not on every
   re-emit.
2. **Load-time warnings (schema/version drift, missing music) were silently dropped in
   Rinkside.** `packageNotice`/`musicNotice` are correctly computed by
   `registerPackageLoadEffect` on every `setPackage`, regardless of which surface loaded the
   file — Studio shows them near its toolbar, but nothing in Rinkside ever subscribed to either
   store. A coach opening a file at the boards saved with a newer app version (data silently
   missing) or whose audio couldn't resolve (silent WAV substitute, transport behaves normally
   with nothing actually playing) got no indication anything was off. Wired both into
   `RinksideApp`/`RinksideShell` as a new notice banner, reusing the existing banner pattern.

Both fixed, verified via revert/restore. New `RinksideApp.spec.ts` — the **first-ever Rinkside
component test** in this codebase, using the vitest + `@testing-library/svelte` layer (mounts the
real component, drives playback ticks and store updates) rather than the vite-node
`scripts/*-test.ts` pattern, since this needed real DOM mounting.

**Side effect worth noting:** adding that first component spec surfaced a genuine gap in the R4
boundary scanner (`scan_rinkside_imports.py`) — it scans every `.ts`/`.svelte` file under the
Rinkside directories indiscriminately, with no exemption for test harnesses, so the new spec's
legitimate `program.set`/`currentTime.set` calls (needed to seed the shared stores for the
component under test, exactly like the vite-node Rinkside tests already do from outside the
scanned directories) tripped 3 false-positive violations. Fixed the scanner to exclude
`*.spec.ts` — never-shipped test code, not a boundary the R4 rule is meant to police. Verified via
revert/restore against the real spec file.

Full `ci_gate` green throughout (the 4 `[ERROR]` lines in the raw log are expected fault-injection
output from an already-passing regression test proving an earlier fix, not real failures — worth
noting since the log looks alarming at a glance).

**Also checked and confirmed clean:** the R4 boundary itself (re-verified by hand — only
`transportControl.ts`/`transportStore.ts`, the already-known `boardsNotesControl.ts`, no hidden
mutation import anywhere else), `projection.ts` (genuinely read-only, genuinely reactive, no
caching to go stale), `rinksideFilePick.ts`/`loadDevProgram.ts` (route through the same
`setPackage`/normalize/validate path Studio uses), `paneSlotResize.ts`/`paneSlotLayout.ts`
(clamp math traced by hand, no NaN/divide-by-zero/freeze path), `rinksideLayoutPrefs.ts`
(intentionally global per-device, not per-document — correct, no cross-document leak risk),
`loadCoachAppearance.ts` (errors propagate visibly, no silent-failure path).

**Noted, not actioned:** the pane-drag splitter's touch target is 14px tall, below common ~44px
touch-target guidance — could be fiddly on a real phone but not confirmed broken; a design/UX
call, not a logic bug. Still open from Tier A: the Rinkside "add a note at the boards" feature
(RS-5) has no persistence path back to Studio (RS-6 not built) — flagged for Stefan's product
call, not actioned.

### Tier F — Studio interaction/layout layer (done)

Explore-agent audit of the remaining `lib/studio/*` files (placement/physics, eventEditor
remainder, chapters, GOE/BV display, roster/candidate files, layout/prefs, keyboard shortcuts).
**4 bugs found and fixed:**

1. **Ripple-edit hold key matched ANY auto-repeating key, not just the configured one
   (`keyboardShortcuts.ts`).** `matchesRippleHoldKey` checked `e.repeat` before ever comparing
   `e.code` — holding `,`/`.` (nudge playhead) or any other unmodified repeating key set
   `rippleTimelineHeld = true`. Worse, `onKeyUp` only clears it on the *actual* configured key's
   release, so releasing the unrelated held key never cleared it — ripple mode stayed silently
   on until the coach happened to tap the real hold key or the window lost focus. A coach
   scrubbing the playhead then dragging a clip would get an unintended ripple-shift of every
   later clip. Fixed: check the code first, only continue matching repeats of *that* key.
2. **Euler connector never actually updated the landing edge (`placementPhysics.ts`) — the same
   "combo blind spot" shape found 3 times already today, a 4th instance.** An Euler's whole
   purpose (per this project's own physics metadata) is moving the skater from the universal
   RBO landing to an LBI takeoff so a Salchow/Flip can follow — but the validator reassigned
   `landing` to the value it already held, a no-op. `3F+1Eu+3S` — the textbook connector usage,
   cited by this same module's own code comment as the canonical example — was flagged "needs a
   connector" by the function meant to validate that the connector works, and silently excluded
   equivalent candidates from optimizer proposals. Fixed: Euler now correctly transitions
   landing to LBI. (This also meant an existing test assertion was itself wrong per the same
   physics — corrected alongside the fix.)
3. **"Reset Studio section" watched 6 fields it couldn't reset.** Those fields (rink line
   preset, hockey markers, and four path-authoring toggles) are edited on the Personalization
   tab, not Studio's — changing any one lit up Studio's reset button with no way to actually
   clear it. Fixed: split into a new `personalizationSectionAtDefaults`/`'personalization'`
   section with its own working reset, wired into a new button on the Personalization panel.
4. **`impliedSpinCodes` didn't mirror `hasSpinCapability`'s "fewer required modifiers" rule.** A
   stored `FCCoSp4` correctly satisfies a capability check for plain `CoSp2`, but the sibling
   function building the actual known-code set only ever generated same-prefix codes — so the
   optimizer would never propose a simpler spin variant for an athlete whose roster only has the
   harder modified version. Fixed to generate codes across every subset of the stored modifiers.

All fixed, regression-tested, verified via revert/restore. Full `ci_gate` green throughout.

**Also checked and confirmed clean:** `placement.ts`, `eventEditor.ts` remainder, `chapters.ts`
(boundary/overlap logic traced through several edge cases), `goeEdit.ts`/`decimalStep.ts`/
`bvDisplay.ts` (always recompute from live code, no stale-value path), `ageGroupResolver.ts`/
`rulesetResolver.ts` (beyond the already-fixed `pendingCategorySync`), jump/step roster combo
handling, `dockLayout.ts`/`layout.ts`/`layoutReset.ts`/`uiScale*.ts`, `userThemes.ts` (no id
collisions, no dangling active-theme reference), `settingsShell.ts`/`athletePaneShell.ts`.

**Noted, not actioned:** `isTypingTarget` is independently re-implemented (missing the
`isContentEditable` check) in `App.svelte` and `InfiniteCanvas.svelte` — harmless today since no
contentEditable elements exist anywhere in the app, but worth consolidating before a rich-text
field is added. Also: `SettingsStudioPanel.svelte`'s description text ("Rink overlays, path
markers, and timeline overlap blocking live under Personalization") is itself slightly inaccurate
— path markers and overlap blocking are actually reset via Studio's own button, only rink
overlays are genuinely Personalization-only. Pre-existing copy confusion, not touched.

### Tier G — rink geometry (done)

Explore-agent audit of `lib/rink/coords.ts`, `rinkMarkings.ts`, `sheet-geometry.ts`,
`rinkSheetInViewBox.ts`. **1 bug found and fixed:**

1. **Vertical-line boundary clip was off by one at the exact endboard.**
   `verticalLineRinkExtents` clips a rink-line to the rounded-corner board boundary; its
   "past the rink edge" guard used `ax >= halfLength`, firing one step too early. At
   `ax === halfLength` exactly (the endboard itself, x=30 on the 60m sheet) the corner-arc
   formula is still valid and continuous there (yields the correct ±7m flush width), but the
   `>=` guard short-circuited to a degenerate `{0,0}` before the arc formula ever ran — a
   marking sampled exactly at the rink's long-axis extremity would render as an invisible
   zero-length line. **Not reachable via any shipped preset today** (max configured offset is
   26.7m, short of the 30m boundary) — a latent trap for any future preset/custom marking, not
   a live bug. Fixed: `>` instead of `>=`. Extended `rink-markings-test.ts` with the
   exact-boundary case; verified via revert/restore.

**Also checked and confirmed clean:** `coords.ts`'s `toSvg`/`fromSvg` round-trip (algebraically
verified exact, Y-flip applied symmetrically both directions), cross-consistency between
`coords.ts` and `sheet-geometry.ts` (same axis/scale convention, no swap), rink-line-preset
switching (`RinkStage.svelte` fully recomputes via `$derived`, no stale markings),
`hockeyMarkersAvailable()` gating (single source of truth, no divergent check elsewhere),
`rinkSheetInViewBox.ts` degenerate-container handling (no NaN/Infinity, clamps to minimums,
correct letterboxing for extreme aspect ratios).

**Noted, not actioned:** rink-size constants (`RINK_LENGTH_M`/`RINK_WIDTH_M` in
`sheet-geometry.ts` vs. `RINK_W`/`RINK_H` in `coords.ts`) are independently declared in two
files and happen to agree today — latent drift risk if either changes without the other, not a
bug.

### Tier H — theme/material pipeline (done — final tier of this sweep)

Explore-agent audit of `lib/theme/*` (OKLCH math, theme derivation, material tier/gradient
pipeline, palette proposals, persistence/preset matching, visual-effect strategies). **1 bug
found and fixed:**

1. **The tier/mode sheen-intensity matrix was entirely dead code.** `scaleSheen(stack, peak)`
   only had two real branches: return unchanged (`peak === 1`) or null out (`peak <= 0`). Every
   real value in `TIER_MODE_PROFILE`'s sheen matrix (0.55, 0.7, 0.75, 0.95, 1.15, 1.2, 1.25 —
   never exactly 0 or 1) silently fell through the "return unchanged" branch, so the entire
   panes-dimmer-than-chrome / dark-brighter-than-light / overlay-dimmer differentiation had zero
   effect on anything rendered — and the liquid-glass-specific paneHeader/chrome dampening
   computed right above the call site was thrown away too. The working sibling implementations
   (`deriveSpecular`/`deriveRim`) already showed the correct pattern: take a `peakScale` param
   and multiply it directly into the alpha math when generating gradient stops, since a composed
   multi-stop gradient string can't be rescaled after the fact. Fixed by threading `peakScale`
   through `GradientStrategy.deriveSheen`/`deriveAccentSheen` the same way, into all three
   strategies (including `liquidGlassStrategy`, which never had a peak parameter at all) and
   removing the dead `scaleSheen`. **Purely cosmetic** — sheen looked flatter/less differentiated
   across tiers and modes than designed; no data or scoring impact.

Fixed, regression-tested (new assertions in `material-layers-test.ts` verifying `peakScale`
linearly scales the composed alpha), verified via revert/restore. `liquid-glass-test.ts`'s
lock-hash constants recomputed — they pin the exact composed CSS bundle and legitimately changed
now that sheen scaling actually works. Full `ci_gate` green.

**Also checked and confirmed clean:** `oklch.ts` (round-trip verified algebraically consistent,
no NaN on out-of-gamut clamping), `deriveTheme.ts`/`buildTheme.ts` (every dependent token
recomputed fresh on every anchor/mode change, no stale memoization), `applyTheme.ts` (clears
runtime overrides before applying a new theme, no leaked custom properties), `materialTiers.ts`
(no off-by-one in tier gating), `scrim.ts`/`grain.ts` (no divide-by-zero), palette proposal
generation, theme/preset persistence and matching (correctly scoped by mode, no cross-theme
leakage).

**Noted, not actioned:** `materialSurfaces.ts`'s `protocol-panel` registry entry has a
tier/enabled-class mismatch, but the code path that would consume it
(`SURFACE_CLASS_BINDINGS`/`isMaterialEnabledOn`) is unreferenced dead code anywhere else —
inert, not reachable. Rink-size constants duplicated across `coords.ts`/`sheet-geometry.ts`
(Tier G note) — latent drift risk, not a bug.

---

## Extended sweep — closed 2026-08-03

All 8 tiers done. **21 real bugs found and fixed** on top of round 1's 9 — **30 total today**,
spanning document-core/domain-stores, scoring/compliance math (the highest-stakes tier — 5 bugs,
all live in shipped competition profiles), custom-rule authoring, packaging, the Rinkside surface,
the Studio interaction/layout layer, rink geometry, and theme/material. Every fix followed the
same discipline: Explore-agent research → hand-verify → fix → regression test → revert/restore
proof → full `ci_gate` → commit. All local commits, nothing pushed to `origin`/`hub`.

**Recurring pattern across tiers, worth remembering:** a jump embedded in a combo not recognized
the same way a solo jump is ("combo blind spot") surfaced independently **4 times** in 4 different
files (Tier B ×2, Tier C, Tier F) — the same root-cause shape, never copy-pasted, just the same
easy mistake made repeatedly wherever combo legs needed the same treatment as solo passes.

**Flagged for Stefan's decision, not fixed (product-scope, not a bug):**
- Rinkside's "add a note at the boards" (RS-5) has no persistence path back to Studio (RS-6 not
  built) — a coach sees a success message for a note that's lost on tab close/reload.
- `docs/COMPLIANCE_PLAN.md`'s documented "pending profile" trust-hint on the Program tab was
  never built (round 1 finding, still open).

**Not re-verified before the next Netlify push:** this sweep found and fixed real bugs but did
not re-run a full manual click-through of Studio — the definition-of-done bar for a UI change
(`master.md`) still applies before shipping. Recommend a final `ci_gate` run plus a spot-check
of the areas most bugs landed in (jump combos, athlete profile switching, custom compliance
rules) before pushing.

## Systematic bug-audit — subsystem sweep, round 1 (started 2026-08-03)

Stefan: "bugs turn up wherever you look, keep going systematically." Methodology per subsystem:
Explore-agent research → verify the finding by hand (don't trust the agent's claims uncross-checked)
→ fix → write a regression test → prove it via revert/restore (break the fix, confirm the test
fails, restore, confirm it passes) → full `ci_gate` → commit. Nothing pushed to `origin`/`hub`
without explicit go-ahead — everything here is local commits only.

**Audited and clean (no bug found):** consent/governance scoping, audio bindings (`musicStore.ts`),
`fileBindings`/vault IndexedDB scoping, schema-migration mechanics (sequential migration,
idempotency, newer-file degrade, load-path coverage — everything except the packageVersion gate
below), optimizer slot-targeting/stale-snapshot/cross-document-leak (everything except the apply
atomicity bug below), compliance/custom-ruleset resolution (ruleset-id lookup fails loud, `extends`
is audit-trail metadata only — no field merge to corrupt, no cross-document ruleset leak, age/
category has no auto date-cutoff logic to be buggy — see note below on one real *feature* gap
found, not a data bug), path/curve auto-refit & glide-speed logic (refit-all doesn't exist as an
operation — deliberately scoped to just the movement-lane tail event, with live-recomputed
overlap/tight-glide warnings instead of a cached state that could go stale; element-swap path
preservation is correct by construction since path timing is distance÷speed, not tied to the
owning element's duration/type; no atomicity or cross-document issues). One narrow, unconfirmed
numeric edge case noted below, not actioned.

**Bottom line: 9 real bugs found and fixed across 9 subsystems this session**, all proven via
revert-and-confirm-failure, all local commits, nothing pushed. Queue closed 2026-08-03.

**Audited and fixed:**
1. Athlete-identity/profile store — global slot leaking across programs (3 instances: the original
   incident, the library/PCS stamp, coach-settings import).
2. Save/autosave/version-checkpoint path — 2 silent-swallow bugs + a missing IndexedDB
   test-coverage layer (mirrors an earlier missing-localStorage-coverage fix).
3. Undo/redo history — `discardProgramRecovery` reset the wrong document's history.
4. Schema-version gate — `packageVersion` mismatch hard-refused instead of degrading (E6
   violation), unlike `programFormatVersion` which already did this right.
5. Optimizer apply-flow — accepting a suggestion was 3 separate `updateProgram` calls (3 undo
   entries), so one undo only partially reverted it, leaving code/label mismatched. Also: a swap to
   a code with no derivable base value left the *old* element's BV silently attached to the new
   code. Both fixed by one atomic `applyElementCodeSwap` (mirrors the existing `updateTurnCode`
   pattern that already did this right for turn/sequence swaps).
6. Coach handoff PDF export — an event straddling a chapter boundary satisfied both adjacent
   chapters' overlap test and got printed twice, under two different chapter headings, on two
   different rink-map pages. `getChapterizedSequence` now gives each event exactly one owning
   chapter (same primary-chapter rule `resolveEventChapterIndex` already used for the rink-marker
   ring — the export path just never got it).
7. Rinkside surface — `initRinksideSessionPersistence` wired the same orchestrated autosave Studio
   uses (write-through to both the recovery-cache workspace row and the bound file on disk), even
   though Rinkside is read-only (R4) and can never produce new content. Opening Rinkside in a
   second tab/device against a document actively being edited in Studio (same origin → same
   IndexedDB) could silently overwrite Studio's newer save — on disk, not just in the cache — with
   the stale snapshot Rinkside had just loaded. No conflict detection existed. Fixed by removing
   the write-back wiring entirely; Rinkside's own playhead-position tracking (session-local
   localStorage) is untouched.
8. Music/audio sync — swapping a program's audio file silently kept the OLD track's `beatMap`/
   `phrases` (snap-to-beat grid, phrase markers) attached to the new file, with zero indication
   anything had changed; existing chapters could also extend past a shorter replacement's actual
   length uncaught. Fixed: `beatMap`/`phrases` now clear on a genuine replacement (same-digest
   re-attach keeps them), chapters reclamp to the new duration.
9. Library — "remove from library" was a silent no-op for any vault-backed program: recents/
   recovery-cache/file-binding got cleared, but the `.edges` file was still in the bound vault
   folder, so the very next scan re-read it and the row reappeared. Fixed with a small
   excluded-documentId list (`libraryExclusions.ts`), cleared again if the coach deliberately
   reopens the program. Also fixed: `overlayRecoveryForecasts` refreshed a row's score/compliance
   forecast from the live workspace snapshot but never its title/skater/season, so an edited title
   could show correctly on the "Continue" card while the list row next to it stayed stale until
   reopened or re-scanned from a vault file.

**Found, not fixed — flagged as a product decision, not a bug fix:** `docs/COMPLIANCE_PLAN.md`
documents "coaches see trust hint on Program tab when base profile is pending" as intended
behavior, but the Program tab only warns on an *unregistered* ruleset id — it never surfaces
signed-off/pending status at all (that badge only exists in the maintainer-only Settings ▸
Compliance screen). Since gold fixtures only cover 2 of 24 bundled profiles, most profiles are
effectively "pending" with zero coach-facing visibility. This is a scoped UI feature to build, not
a data-corruption fix — didn't build it unprompted; flagging for a decision on priority.

**Library/vault — 2 findings deferred to backlog** (fixes #9 above closed the other two from this
audit):
1. **Departed vault files (renamed/moved/deleted) never get flagged stale.** Traced deeper than
   the original audit suggested: `source: 'vault'` is only ever set fresh from the current scan
   (`mergeLibraryEntries` never persists it), so the "trust a stale `source` label" theory doesn't
   hold up — a row's `source` and its presence in `vaultDocumentIds` are always in sync in
   practice, and a quick edit to `markStaleLibraryRows` to "fix" this had no provable, reachable
   behavior change (reverted rather than commit an unproven change). The **real** gap: a departed
   vault file with no separately-established File System Access binding has nothing to check
   against (`bindingFileMissing` returns false when there's no binding at all), so it can never be
   detected via the binding-liveness path. `listVaultDepartedPrograms()` exists and is built for
   exactly this (compare a *previous* scan's vault ids against the current one) but needs a new
   persisted "last known vault membership" store to call it correctly — nothing tracks that today.
   Real, scoped, but a genuinely separate piece of work, not a quick fix.
2. **Old-format vault files can show a permanently blank title/skater** — `readManifestFromPackage`
   computes `needsFullParse` for exactly this case but no caller ever falls back to a full parse.
   Fix requires unzipping and parsing `program.json` in the vault-scan loop when the lightweight
   manifest summary is missing fields — straightforward but real added code, deferred rather than
   rushed into this pass.

**Queue is empty** — every subsystem originally listed has been audited (fixed, found-clean, or
deferred with a documented reason). Not treating this as "the codebase is now bug-free" — treating
it as "this pass, on this list, is done." A fresh sweep on a different angle (e.g. a specific user-
reported symptom, or a newer feature area) would be the natural way to continue this practice.

**Minor, unconfirmed note (not a bug, not actioned):** `clampPlacementStart`
(`studio/placementTiming.ts:65-69`) sets `maxStart = max(minStart, chapter.endSec -
elementDurationSec)` — if an element's duration exceeds its target chapter's own length, this
collapses to `minStart`, potentially auto-placing the element right on top of whatever's already
at the chapter start. Narrow (needs an unusually short chapter + an oversized element) and not
silent even if it fires — the existing post-placement overlap warning (`placeElementAt` →
`analyzeEventTimelinePlacement`) would still catch and surface it, consistent with this
subsystem's established "warn, don't block" pattern. Not the same silent-corruption shape as the
rest of this sweep; left alone.

## Open work items — decisions & signoffs needed

*Consolidated 2026-08-04 from a "what's open" review — durable home for items that need Stefan's
call, not just chat history. Update in place as items close; don't let this silently go stale.*

1. **Rinkside note persistence (RS-6).** A coach can add a note "at the boards" in Rinkside and
   gets a success message, but it's never saved back to Studio — lost on tab close/reload. This
   is also the current top "Current Goal" item (#6) below, not just an audit finding.
2. **Compliance "pending profile" trust hint.** `docs/COMPLIANCE_PLAN.md` documents that coaches
   should see a trust hint on the Program tab when the base ruleset profile hasn't been
   gold-fixture signed off. Never built — the Program tab only warns on an *unregistered*
   ruleset id. Since only 2 of 24 bundled profiles have gold fixtures, most profiles are
   silently "pending" with zero coach-facing visibility today. Flagged in two separate audit
   rounds (2026-08-03 and 2026-08-04) without a priority decision.
3. **Coach handoff PDF grayscale legibility** — see Ideas/Backlog below; confirmed real
   (quantified), needs a design call (vary line style, not just color).
4. **`extends` profile inheritance** — the one genuinely open structural gap in the federation/
   custom-ruleset story (`docs/PLAN.md` §4 O6). 24 profiles now bundled but none inherit from
   another; a DEU profile overriding a few ISU fields still means hand-authoring the whole file.
5. **Pairs/ice-dance Studio enablement** — 7 pairs requirements profiles now exist for 2026-27
   (`docs/PLAN.md` §4 O14), but nothing in the scoring engine or Studio UI consumes them yet.
   Still "coming soon."
6. **Retire the duplicate Python scoring/compliance engine** — see Ideas/Backlog below; Stefan's
   call as of 2026-08-03 was "document as future workstream, keep for now." Revisit if the
   dual-maintenance tax gets painful again.
7. **Ice coverage `ROUTING_EFFICIENCY_ASSUMPTION` (0.6)** — the stretch-index ceiling model
   (2026-08-04) uses a documented *assumption*, not a derived constant, for how much real
   choreography under-covers vs. a theoretical space-filling path. Standing "revisit once there's
   real program data" item, not a closed decision.
8. **Desktop app distribution / monetization strategy** — private business-planning notes, kept
   out of this tracked file deliberately (see `docs/MONETIZATION.md`, gitignored). No action
   queued; mentioned here only so this register doesn't look incomplete.
9. ~~Link the F3 coach docs from the running app.~~ **Done 2026-08-04** — built as a real
   in-Studio Help overlay (`HelpShell.svelte` + 3 panels), not a link to markdown, per Stefan's
   direction. Reachable via a "?" button next to Settings from the Library screen onward. Copy is
   a first draft migrated from the original docs — his to review/edit, not final.
10. ~~Discoverability/link-preview metadata.~~ **Done 2026-08-04.** Domain confirmed
    (`https://edges-studio.netlify.app`, live). Title/description shipped (title dropped "coaches"
    and description given more energy per Stefan's feedback on the draft). Real OG social card
    built (`app/public/og-image.png`, 1200×630, actual wordmark + brand palette + blade-trace
    motif — rendered via a styled HTML page through Chrome, not a generic template).
    **Indexing enabled** — `robots.txt` allow-all + `<meta name="robots" content="index, follow">`
    per Stefan's explicit "yes, index now, SEO away."
    **Follow-on, not yet built**: Stefan wants a full landing page (separate from this metadata
    work) as a showcase, to build with Opus later this week. Prep-only handoff written to
    `docs/handoff/LANDING_PAGE_HANDOFF.md` (gitignored, local, matches the existing
    `APP_ICON_RENDERER_HANDOFF.md` convention) — design language, product pitch, brand assets, and
    one flagged open decision (does the landing page replace `/`, given the SPA catch-all
    currently sends everything to Studio) for that session to resolve with Stefan, not assume.
11. ~~Support/contact channel.~~ **Done 2026-08-04** — `hello.edges.studio@gmail.com`, wired as a
    persistent footer in the Help modal (all tabs) plus the Privacy & Licensing commercial note.
12. ~~Compliance-checker liability/accuracy disclaimer.~~ **Done 2026-08-04** — added to
    `ProtocolPanel.svelte`'s Compliance section.
13. ~~Browser-capability expectations not stated up front.~~ **Done 2026-08-04** — added the
    Safari/Firefox branch to the Library empty-state hint.

## Ideas / Backlog

- **Coach handoff PDF — metro-map / route-ribbon layout.** Instead of a literal scaled rink
  diagram, abstract the sequence into a stylized flowing ribbon (subway-map style) — deliberately
  distorts spatial position in favor of sequence/label legibility. A bigger swing than the
  landscape/full-map/appendix direction being tried first; revisit if that direction still feels
  short. (Raised 2026-08-02, reviewing the handoff sheet redesign.)
- **Coach handoff PDF — surface scoring/compliance state.** Sheet is purely descriptive today
  (sequence + position, no BV/TSS/open compliance issues). A compact status strip would let the
  sheet double as a "what's still unresolved" snapshot, not just a choreography record.
- **Coach handoff PDF — pull in coach notes/annotations.** `Annotation` already exists in the
  document model (id/role/anchor/body) and is entirely unused in the export.
- **Coach handoff PDF — grayscale legibility.** Current design leans on teal vs. red/blue for
  differentiation; unverified whether it still reads on a black-and-white rink-side printer.
- **Retire the duplicate Python scoring/compliance engine** (raised 2026-08-03, Stefan: "document
  as future workstream, keep for now"). `scoring.py`/`compliance.py`/`compliance_checker.py`/
  `data_loader.py` are a second, fully independent implementation of the same TES/compliance logic
  TS already has — nothing shipped ever runs them; their only consumer is `parity_check.py`
  cross-checking their answer against the TS runtime's. Real dual-maintenance tax: a scoring/
  compliance fix has to land in both codebases to keep parity green (e.g. 2026-08-02's
  `axel embedded in jump combo` and `stale plannedBaseValue` fixes both needed it). **Keep**:
  `build_catalogue.py`/`build_turns.py` — these generate the actual `data/catalogues/*.json` files
  the TS app loads directly at runtime (`registry.ts`'s `import.meta.glob`), so that half is real
  production content pipeline, not baggage. **Proposed replacement for parity's safety value**:
  hand-verify a handful of gold-fixture programs' expected TES/compliance against the ISU
  communication once, then check the TS engine against those fixtures directly — same regression
  protection, no second engine required to independently agree. **Scope if/when actioned**: delete
  `scoring.py`, `compliance.py`, `compliance_checker.py`, `data_loader.py`, `parity_check.py`, and
  their ~33 Python `*_test.py` counterparts; convert existing gold-fixture assertions to TS-only;
  remove the "python ↔ typescript parity" step from `scripts/ci_gate.py`.

## 2026-08-03 — Fixed: undo/redo history leak, and a packageVersion hard-refuse bug

**Why** — Stefan: "see, bugs turn up wherever you look. keep going systematically." Two more
targeted audits, same methodology as the rest of this session: research the subsystem, verify the
finding by hand, fix, write a regression test, prove it via revert/restore, full CI gate, commit.

**Undo/redo history (`programHistory.ts`)** — `discardProgramRecovery()` (used both for the
intentional "clear program, discard recovery" flow and for removing an unrelated row from the
library) called `resetProgramHistory()` unconditionally, ignoring its own `documentId` parameter.
Traced the actual call sites: removing a library row fires while the editor and library screen are
template-mutually-exclusive, so `program` is always null right now — not currently reachable. But
it directly contradicts the function's own "scoped per documentId" doc comment, and it's the exact
same leak shape already found three times in the athlete-identity subsystem. Fixed: only resets
when the document being discarded is the one actually open. Also reordered `setPackage()` to clear
history before the new document goes live in the store rather than after (defense-in-depth, no
live exploit found for this part). New `undo-history-scope-test.ts`, verified via revert/restore.

**packageVersion hard-refuse (`edges.ts`, `readManifest.ts`)** — audited the schema-migration path
against E6 ("newer app versions must always read older files... never refuses"). The
`programFormatVersion` migration itself is correct — genuinely sequential (0.2→0.3→0.4), additive
only, idempotent, and every document-load path runs it. But the *container-level* `packageVersion`
check (currently frozen at "1.0") had zero tolerance: any mismatch, older or newer, threw and
refused the whole file — in both the TS open path and the Python mirror. Dormant only because
`PACKAGE_VERSION` has never changed since the field was introduced; the moment it's bumped for an
additive manifest field, every previously-saved `.edges` file would become unopenable (or, for the
vault-listing preview path, would just silently vanish from the library with no explanation — that
caller treats it as "skip this row"). Fixed to match how `programFormatVersion` already handles the
newer-than-current case: older/equal opens silently, newer opens with a warning, never a throw.
Mirrored in the Python reference engine (`package_lib.py`, `format_version.py`) for parity. New
`package-version-gate-test.ts`, verified via revert/restore (reproduced the exact
"unsupported packageVersion: 0.1" crash a coach would have hit on an old file).

**Also audited and confirmed clean this round**: consent/governance, audio bindings,
`fileBindings`/vault scoping (no fourth athlete-identity-leak instance), and the rest of the schema
migration path (field removal/repurposing, newer-than-current degrade, migration idempotency, load
coverage) — all match the project's E6/E7 promises as written.

## 2026-08-03 — Fixed: version-checkpoint and workspace-sync failures were silently swallowed

**Why** — Stefan: "given we've found bugs wherever we looked, a thorough look elsewhere would
make sense." Two Explore-agent audits: one confirmed the athlete-identity subsystem is now clean
(consent, audio bindings, fileBindings/vault all correctly scoped — no fourth instance), the
second targeted the save/autosave/checkpoint/file-open path against E7's promise ("never write a
partial file, keep a last-known-good, corrupt-open is handled, never a crash").

**Root cause (two real bugs)** — `recoveryCache.ts`'s `checkpointVersion` (fired right before the
open document is replaced — open/sample/new/restore) and its debounced sibling `flushVersion` both
caught IndexedDB write failures with a bare `catch {}`: no log, no signal. `flushVersion`'s
re-queued retry was additionally dead code — it re-set `pendingVersion` but never restarted the
timer, so nothing actually retried unless the user happened to make another edit first.
Separately, `orchestratedAutosave.ts`'s `flushFileWrite` wrapped the file write and the follow-up
`markWorkspaceFileSynced` dirty-flag clear in one try/catch commented as covering only write
failures — if the write succeeded but that second IndexedDB write failed, the document could sit
flagged dirty indefinitely with nothing surfaced.

**Note on severity** — the live document itself was never at risk (the separate file
write-through + `lastKnownGood` snapshot path, audited and confirmed solid, protects that). This
was specifically about version-history entries and the dirty-flag going silently wrong.

**Bigger finding: `indexedDB` is undefined under both `vite-node` and `vitest`'s `happy-dom` env**
— confirmed directly. The entire recovery-cache layer (workspace snapshots, version history) had
zero real persistence coverage in CI; the two existing tests only checked function shapes and
debounce constants, never an actual read/write round-trip. Same blind spot as the `localStorage`
gap fixed earlier this session, one layer down. Added `fake-indexeddb` as a devDependency
(mirrors `happy-dom`'s role for the localStorage fix) and wired `idbPolyfill.mjs` into
`ci_gate.py`'s existing `NODE_OPTIONS` preload.

**Fixed** — both silent catches now log; `checkpointVersion` retries once (it's a one-shot
critical call with no later tick to retry on); `flushVersion`'s timer genuinely restarts on
failure; the file-write and workspace-sync failure domains in `flushFileWrite` are now separate
try/catches so a sync-only failure can't hide behind "the write must have failed."

**Verified** — new `recovery-cache-write-failure-test.ts` fault-injects each failure via new
test-only seams (`_setTestVersionWriteFailures`, `_setTestWorkspaceSyncFailures`) and proves it
catches all three bugs: reverted each fix by hand, confirmed the specific assertion failed,
restored, confirmed all pass. Full CI gate green (158 TS script tests, vitest, parity, typecheck,
build).

## 2026-08-03 — Fixed: coach-settings import could overwrite the open program's athlete

**Why** — Stefan: "hold off [deploying], there might be more we can do locally." Took that as
license to keep auditing the athlete-identity subsystem for the same leak class rather than stop
at the two instances already found — and found a third, live, user-facing one.

**Root cause** — `applyAthleteProfileSection()` in `coachLocalSections.ts` (backs the
`.edges-settings` export/import feature in Settings → Data, a real "move my Studio settings to
another machine" feature) called `athleteProfile.set(...)`/`importAthleteProfile(...)` directly —
forcibly overwriting the in-memory active profile, and in the granted-consent branch, explicitly
*linking* whatever program happened to be open to the imported athlete's id
(`linkCurrentProgramToAthlete`). A settings import has no idea which program is on screen or
whether it's even this athlete's — importing a `.edges-settings` bundle from a different
machine/session while any program was open would silently reattach that program to the wrong
athlete. Same failure mode as the original incident and the library-stamp bug, third occurrence.

**Fixed** — the athlete-profile section of a settings import now only ever persists into the
per-athlete-id dictionary (`saveAthleteProfileById`, preserving the existing consent-attestation
step) — it never touches `program.meta.athleteId` or the in-memory active profile. If a program
actually linked to that athleteId gets opened later, `athleteStore.ts`'s own resolution picks it
up normally, same as any other case.

**Verified** — New `coach-settings-athlete-scope-test.ts`: opens a program linked to athlete A,
imports a settings bundle carrying athlete B, asserts program A's link and the active profile are
both untouched and athlete B is available in the dictionary for later. Confirmed the test actually
catches the bug — reverted the fix, reran, got 4/4 failures; reapplied, 4/4 pass. Also strengthened
`coach-local-sections-test.ts` with a direct dictionary-persistence assertion (its existing
assertion couldn't previously distinguish "restore worked" from "nothing changed," since it never
opens a program). Verified live in Studio too: with Nora's real program open, importing a
fabricated "Intruder" athlete profile via `applyCoachLocalSnapshot` left her program's link and
active profile completely untouched. Full `ci_gate` green — 157 TS tests.

## 2026-08-03 — Fixed: ci_gate's TS script tests had no working localStorage

**Why** — Stefan: "let's fix this too" — closing the blind spot flagged in the fix below (every
localStorage-backed persistence assertion in the suite was likely only exercising in-memory
Svelte-store state, never a real round-trip).

**Root cause, confirmed by direct check** — under plain `npx vite-node`, `localStorage` is
undefined outright (not just missing methods); `athletePrefs.ts`'s `try/catch` around every
read/write silently swallows the resulting error, so `saveAthleteProfileById` + `loadAthleteProfileById`
round-tripped to `null` every time with zero visible failure. True under both the machine-default
Node (26.5) and the project-pinned Node 22 — this is a `vite-node` runtime gap, not a Node-version
issue like [[ci-gate-needs-node-22]] (a real, separate problem, already fixed).

**Fixed** — `app/scripts/testSupport/localStoragePolyfill.mjs`: reuses `happy-dom`'s real Storage
(already a devDependency for vitest, not hand-rolled) as `globalThis.localStorage` when the
built-in is missing. `ci_gate.py`'s `run_ts_script_tests()` now preloads it for every script via
`NODE_OPTIONS=--import=...` — no per-file edits needed across the 156 existing scripts, and any
future `-test.ts` gets a working `localStorage` for free. `athlete-profile-for-program-test.ts`
(the test that first surfaced this) now imports the same module directly so it stays
standalone-runnable too.

**Verified** — Reran the full `ci_gate` with real localStorage wired in: all 156 TS script tests
still pass — nothing was silently relying on the previous no-op behavior to stay green. `npm run
check` — 0 errors, same 39 baseline warnings.

## 2026-08-03 — Fixed: library/PCS stamp resolved athlete from the stale legacy key

**Why** — Stefan noticed the sample program's library card read TSS ~72-75 while opening it
showed 93.60, and correctly guessed it was the same athlete-identity bug class: "i suspect it's
related to current athlete pcs settings propagating to other programs of other athletes."

**Root cause** — `studio/athleteProfileForProgram.ts` (used by `libraryForecast.ts`'s live library
card stamp, `packAndWriteProgramToBoundFile`'s write-through-to-file save, and `packProgram`'s PCS
transport fallback) still read the *old* single-slot legacy `ATHLETE_PROFILE_STORAGE_KEY` directly
via `localStorage.getItem`, completely bypassing the new per-athlete-id dictionary shipped a few
hours earlier. Nothing writes to that legacy key anymore post-migration, so it's frozen at
whatever was cached before the fix — every library card's PCS/TSS stamp (and every write-through
save) was silently scoring against that one frozen snapshot instead of the program's own linked
athlete. I only updated the write path (`athleteStore.ts`) in the earlier fix and missed this
parallel read site — a real gap in that "fix," not a new bug.

**Fixed** — `resolveAthleteProfileForProgram` now calls `loadAthleteProfileById(program.meta.athleteId)`
from the same per-athlete-id dictionary `athleteStore.ts` uses, dropping the legacy read and its
buggy fallback (previously: a program with *no* linked athlete returned whatever was cached
globally — the exact leak Stefan named). Added `athlete-profile-for-program-test.ts` — seeds two
different athletes in the dictionary, asserts each program resolves *only* its own, and that an
unlinked or unknown athleteId resolves to none. Confirmed live: the sample's library card now
reads TSS 93.60, matching what it shows on open.

**Also confirmed while investigating** — the sample program's on-disk fixture *is* Stefan's actual
edited version (same elements, same curved paths); my earlier note above calling it a possibly-stale
draft was a misread on my part — the library card's stale badge was what made it look wrong.

**Note on test coverage** — this bug's own regression test needed a local in-memory `localStorage`
polyfill, because Node's built-in `localStorage` is unavailable under `vite-node` without
`--localstorage-file` (silently swallowed by `athletePrefs.ts`'s try/catch). That means every
existing localStorage-backed persistence assertion in the suite (`athlete-store-test.ts` and
siblings) has likely been passing against in-memory Svelte-store state only, never actually
round-tripping through real storage — worth a closer look if this class of bug recurs.

## 2026-08-03 — Fixed: per-athlete-id profile store (closes the incident below)

**Shipped** — Stefan's go-ahead: *"go ahead. this is a critical bug that must be fixed before
shipping."* Replaced the single global `athleteProfile` slot with a per-athleteId dictionary
(`athletePrefs.ts`, key `edges.studio.athletes.v1`). Each program links to its own entry via
`meta.athleteId`; `athleteStore.ts` now subscribes to `program` and swaps in that program's own
linked profile whenever the open document changes (guarded on `documentId` so it doesn't
re-fire on every in-place edit). The old single-slot key is migrated into the dictionary once
(keyed by its own athleteId), never overwriting an existing entry. "Load demo roster" now
assigns a fresh random athleteId instead of reusing the shipped template's literal id — that
literal-id reuse is what caused today's collision in the first place.

**Verified** — All 9 affected test scripts pass (`athlete-store-test`, `athlete-pack-test`,
`athlete-meta-sync-test`, `preferences-coach-prefs-test`, `coach-local-sections-test`,
`pcs-athlete-strip-test`, `coach-settings-parse-test`, `coach-settings-roundtrip-test`,
`format-roundtrip-test`). Full `ci_gate` green. `npm run check` — 0 errors, same 39 pre-existing
warnings as baseline. Live in Studio: reopening Nora's program loads her real profile
(`ref-junior-lady` → "Nora K."); opening the sample program loads its own distinct,
freshly-generated-UUID profile; switching between them no longer cross-contaminates.

**Left alone** — found this browser's local dev copy of the bundled sample (whatever `.edges`
file it's bound to on disk from earlier live-building) has drifted from the committed
`data/fixtures/example.junior-ladies-fs.*`/`app/public/demo/` pair — showing harder elements
(triple axel etc., TSS 93.6) and a linked "Reference Junior Lady" profile, versus the clean
30-event, no-athleteId version actually served from `/demo/`. Confirmed the real served file is
correct (fetched it directly: `rink.axes` set, no `meta.athleteId`, 30 events) — this is stale
local browser/file-binding state from testing, not a shipped defect. Not touched.

## 2026-08-03 — Data-safety incident: athlete profile is global, not per-program

**Why** — Stefan reopened the sample program and got 4 schema warnings, and separately noticed
his daughter's real program (Nora-Lover-Girl-2026) had picked up the fictional sample athlete
("Reference Junior Lady"/"Sample") and the wrong compliance category ("junior" instead of her
real "intermediate-novice"). His words: "athlete data+compliance should not be session specific
but tied to the program!!" — correct, and this is a real architectural gap, not a one-off glitch.

**Root cause** — `athleteProfile` (`athleteStore.ts`) is a *single* global store, persisted to
*one* localStorage key, shared across every open program. `program.meta.athleteId` exists as a
field and round-trips in `.edges`, but nothing actually uses it to load the right profile when
switching programs — whatever's globally cached just stays active. Worse:
`syncProgramCategoryFromAthlete()` fires on every athlete-profile change and re-derives the
*currently open* program's compliance category from it, with no check that the profile actually
belongs to that program. Building today's sample athlete under the id `ref-junior-lady` — the
same id `athlete.example.json`'s shipped template already uses, which is also, coincidentally,
the id Nora's real profile was originally bootstrapped from back on 2026-07-18 and kept — meant
her real profile data got silently overwritten in that one shared slot.

**Recovered** — Found an Aug 1 export (`~/Downloads/nora-lover-girl-2026.edges`, predates any of
today's work) with her real embedded athlete profile (age 8, club SCB, custom glide speed 4.3m/s,
full roster with real success rates, `isuCategory: intermediate-novice`) and confirmed her
program's `ruleset.id` had stayed correct throughout (only `competition.category` and the global
athlete slot drifted). Restored the real profile and fixed her program's category live in-session
— confirmed persisted to IndexedDB and her bound file. Event/path/chapter data was never touched,
only the athlete-linkage metadata.

**Also fixed while in here** — `createBlankProgram` was missing the schema-required `rink.axes`
field (every brand-new program failed validation on reopen) — factory + `ProgramDocument` type
fixed, regression assertion added. Sample program's 3 out-of-bounds bezier control points
(handles slightly outside the physical rink from manual curve edits) clamped back in range.
Both verified via the real `validateProgramDocument()` — 0 warnings.

**Not yet fixed — the actual architecture gap.** Proposed to Stefan: a real per-athlete-id profile
store (dictionary, not a single slot), with program-open switching in the profile matching
`meta.athleteId`. Cross-cutting (athleteStore.ts, document lifecycle/package-load, migration of
the existing single-slot data) — holding for his go-ahead on approach before building, given the
size. **Until this ships, switching athlete profiles while a different program is open remains
unsafe** — avoid it.

## 2026-08-03 — Bundled first-run sample replaced: SP → Junior Ladies FS

**Why** — Stefan manually fixed the straight/implausible paths in the FS sample built earlier
today (straightened curves, removed a future→past connection, added 4 chapters, renamed the
athlete to "Sample") and said it's good to go **replacing** the existing bundled sample — not just
sitting alongside it as an extra fixture.

**What shipped** — Traced the actual runtime demo path: `loadSampleProgramPackage()` in
`package/edges.ts` fetches a hardcoded `/demo/example.junior-ladies-sp.{edges,json}`, served from
`app/public/demo/`, injected as the first-run Library row by `libraryDemo.ts` (only shown when the
coach's library is empty). Replaced that pair with the FS sample, updated the hardcoded fetch path
and the demo row's display text (title/season/ruleset label: FS · 26-27, was SP · 25-26). Also
refreshed `data/fixtures/example.junior-ladies-fs.*` with this final, coach-edited export.

**Left alone, deliberately** — `data/fixtures/example.junior-ladies-sp.*` (a *different* pair,
same base name but the `data/fixtures/` copy, not `app/public/demo/`) stays exactly as-is: ~18
other test scripts (format/schema/parity/compliance/roundtrip) depend on it as structural test
data, entirely unrelated to whether it's a good choreography showcase. Only the user-facing
runtime sample changed.

**Guarantee** — Verified end-to-end: called `loadSampleProgramPackage()` live and confirmed it
fetches/unpacks the new FS package correctly with audio. Full `ci_gate` green, including the
production build (regenerates `dist/demo/` from these `public/demo/` files).

## 2026-08-03 — Added a realistic Junior Ladies FS sample program

**Why** — Stefan built out a full, real program this session to validate the compliance-profile
fix (his daughter's — real, so it can't be a bundled sample). He flagged that the *existing*
bundled example (`example.junior-ladies-sp`) is "terrible" — an early agent build with no paths
at all, elements floating disconnected. Asked for a genuinely realistic replacement, plus a
public-domain music track as a bonus.

**What shipped** — `data/fixtures/example.junior-ladies-fs.{json,edges}`: a complete, compliant
Junior Ladies Free Skate. 31 events, all 12 scored elements the 2026-27 profile requires (7 jump
passes, 3 distinct spins — flying + change-of-foot combo + solo — 1 step sequence, 1 choreo
sequence), real connected glide paths throughout, real music. Compliance: pass, 0 fail/warn.
TSS 93.6. Built by driving the Studio's own store/compile functions (not hand-authored JSON), so
every path and container element went through the app's real placement/validation logic — same
bar the SP fixture should eventually be brought up to (out of scope this pass; Stefan chose "FS
only, for now" when asked).

**Music** — Grieg, "Morning Mood" (*Peer Gynt* Suite No. 1), Musopen Symphony Orchestra —
genuinely public domain (not just royalty-free/attribution-required), hosted on
commons.wikimedia.org. Original 229.18s; sped up ~4.5% with `ffmpeg`'s pitch-preserving `atempo`
filter to 219.33s, landing inside the profile's 210±10s window (Stefan's call: "slightly
increasing speed... that's a 4% change").

**Three things learned about the app while building this, worth remembering:**
- `autoPathOnPlacement` (shipped default `true`) was `false` in this coach-local profile's
  persisted prefs — bare placement draws no connecting path unless that's on. Called
  `autoConnectPathLeg` directly instead of relying on it.
- Step/choreo sequence containers are *compiled* from real child turn/choreo events
  (`sequenceCompileStore.ts`) — a bare `"StSq3"`-coded placeholder event doesn't make a real
  level-3 sequence; level gets reassessed from actual children on every document update and
  reverts to base if there aren't any. Used the real `compileStepSequence`/
  `compileChoreoSequence` functions with placed child events, plus the coach-facing
  `levelOverride` field where the synthetic pass's turns still couldn't be credited full
  difficulty by the auto-assessor.
- An athlete profile's *empty* roster silently downgrades placed element codes to roster-safe
  defaults on that same reactive pass (`"StSq3"` → `"StSqB"`) — populated a real roster for the
  fixture rather than fighting it.

**Note for Stefan** — the `.edges` bundle is 4.66MB (real audio embedded), vs. ~90KB for the
existing SP fixture's placeholder tone. Committed as-is since nothing forbids it, but flagging
since it's a real jump in fixture size if that matters to you.

## 2026-08-03 — Fix: category change no longer resizes attached music

**Why** — Stefan reported that fixing a mis-recorded compliance profile (Basic Novice →
Intermediate Novice) on an already-built program changed all element durations, with glide
speed unaffected — a genuine mystery from the symptom alone.

**What broke** — Unrelated to glide speed. `applyProgramContextPatch` (`rulesetResolver.ts`) had
a `syncDuration` step that overwrote `music.durationSec` with the newly-resolved requirements
profile's target length on *every* competition-context change (category, discipline, gender,
manual profile pick) unless the caller explicitly opted out — only the season handler did.
`music.durationSec` drives the timeline's whole pixel/second mapping (`TrackTimeline.svelte`), so
silently changing it rescaled every placed element's rendered position/width, read as "all
durations changed" even though not one event's actual `time.durationSec` moved. Note: for
Stefan's exact profile pair (basic-novice ↔ intermediate-novice, ladies FS, 2026-27) the target
duration happens to be numerically identical (150±10s both) — confirmed by diffing the two
profile JSONs — so this specific bug may not be the *complete* explanation for what he saw with
that exact pair, though it's a real, confirmed defect regardless (other category pairs do have
different targets) and was worth fixing on its own merits.

**Fix** — Per Stefan's stated principle: once real audio is attached (`music.audioRef` set), its
decoded length (see `attachMusic.ts`) is ground truth and must never be touched by a context
change — not even behind a confirmation prompt. Before that point the auto-fit stays fair game
(nothing placed against real music yet). Gated `syncDuration` on `!doc.music.audioRef`. A
duration mismatch against the profile's target still surfaces via the existing compliance
finding in `engine/compliance.ts` — no new warning UI needed, that channel already existed.

**Guarantee** — New regression test in `ruleset-resolver-test.ts`, proved to have teeth (reverted
the gate, confirmed it fails, restored). Full `ci_gate` green. Verified against the actual
affected document pulled from live IndexedDB — its current `music.durationSec` (157.597s, a real
decoded-audio value, not a round rules target) looks intact, and a simulated category switch
against it now leaves duration untouched.

## 2026-08-03 — Handoff export: vector symbols, print outline/boost, forced light theme

**Why** — Stefan reviewed the fixed-up PDF and found three more things: the spin spiral (a
Unicode "cham spiral" char, the shipped default symbol for spin) renders broken in the export
though it's fine on the live rink; glyphs should get a thin outline plus 20-40% more size since
handoff paths print thicker than Studio's on-screen blade line; and the sheet should always print
in light mode to save ink, even with a dark Studio theme active.

**What shipped**
- **Vector symbols beyond the 5 canonical marks** — the symbol picker has ~15 more Unicode glyphs
  (stars, ice skate, cham spiral, bullseye, circle/square halves) with no jsPDF/Helvetica coverage
  either, same root cause as the canonical marks fixed earlier this session. Each already has a
  matching vector container SHAPE in `glyphShapeRender.ts` (same visual vocabulary, two ways to
  use it) — `symbolAsShapeSvg` in `handoffGlyphSvg.ts` reuses that geometry instead of falling
  through to `<text>`.
- **Print outline + size boost** — container shapes now always draw a thin ice-colored outline on
  handoff exports (forced on regardless of the coach's own Studio outline preference), and glyph
  sizing gets an extra 30% (`HANDOFF_GLYPH_PRINT_BOOST`) on top of the earlier Studio-parity
  correction, both because the handoff map's path stroke reads thicker on paper than on screen.
- **Forced light theme** — the printed sheet now always resolves colors in light mode, even with
  a dark Studio theme active. The UI call site re-derives the coach's own preset in light mode
  (`buildFromPrefs`, now exported from `studioTheme.ts`) and sets it via a new module-level
  override (`setHandoffThemeCssVars` in new `handoffTheme.ts`, checked first by
  `livePrintColor`/`handoffSwatchHex`) — mirrors `setRuntimeGlyphOverrides` in
  `glyphRegistry.ts`, the codebase's existing pattern for bridging a store into otherwise-pure
  export code without importing the store directly.

**Guarantee** — Two new regression checks (cham-spiral renders as vector not raw text; forced
theme override actually changes resolved color), both proved to have teeth by breaking the fix
and confirming the check fails, then restoring. Full `ci_gate` green. Verified visually via a
scaled SVG render of the live document: spiral renders clean, every glyph has a visible thin ice
ring, sizing reads more confidently against the path lines.

## 2026-08-03 — Handoff export: fixed glyph shapes ignoring coach customization

**Why** — Stefan looked at the actual PDF himself and pushed back on my read: all glyphs except
jump/spin had a "thick outline" and "black middle, teal outline" that doesn't match Studio.

**What broke — bigger than the earlier size fix.** `buildHandoffMapSvg` called
`resolveGlyphSpec(glyph, {})` — an empty override set, always falling back to the bare canonical
spec (plain filled circle/square + a separate dark inner symbol). But **no coach ever actually
sees that spec**: every profile ships with its own shape vocabulary from first run
(`SHIPPED_GLYPH_PREF_OVERRIDES` in `coachPrefs.ts` — triangle for jump, diamond for step, star-6
for expressive, pentagon for pose, hexagon for element, no separate inner symbol dot at all),
stored as a local browser preference and read live on the Studio canvas via the `glyphOverrides`
store. The export ignored that store entirely. This affects the **mature per-chapter PDF too**,
not just the Overview experiment — both share `buildHandoffMapSvg`. As a side effect it also
explains the *original* "jump looks small" complaint: the real shipped jump glyph is a
properly-sized triangle *container* (same size class as the others), not the tiny bare symbol
the canonical fallback draws.

Caught by direct inspection: pulled the live `glyphOverrides` store value from the browser and
confirmed it matched the shipped shape-first vocabulary, then confirmed the export's SVG output
was unaffected by it.

**Fix** — `CoachHandoffOptions` now takes `glyphOverrides`/`glyphScale`; the export module stays
pure (no store import, per its own header comment) and the UI call site (`ProgramMenu.svelte`)
reads the live store values and passes them through. Verified visually via a scaled SVG render:
step markers are now solid diamonds, expressive markers are stars, spin is a filled circle with a
white spiral, jump is a properly-sized triangle — no black centers anywhere, matching Studio.

**Guarantee** — Added a regression check to `coach-handoff-sheet-test.ts` proving the plumbing is
live (map SVG changes when overrides are passed) — proved it has teeth by reverting the fix and
confirming the check fails, then restoring. Full `ci_gate` green.

## 2026-08-03 — Handoff Overview: scaled glyphs to Studio parity

**Why** — Stefan corrected my read of the previous fix: the jump glyph looking small on the
Overview sheet isn't a bug — it matches how jump renders in Studio too (bare triangle, no
container, by design). The real problem is the *other* glyph types (spin/step/pose/expressive)
looking abnormally thick/oversized on the printed sheet compared to how they look in Studio.

**What broke** — Glyph radius/stroke/symbol-size constants (`glyphs.ts` `LAYOUT_BASE`) are fixed
absolute SVG units. Studio's rink canvas renders at ~14 units/meter by default; the handoff map
renders the same 60m rink at HANDOFF_MAP_SVG_WIDTH/RINK_W ≈ 9.33 units/meter — a smaller canvas —
so the same fixed-unit glyphs cover a visibly larger share of the rink on the handoff sheet than
in Studio (~1.5x oversized). A plain filled triangle (jump) just looks "a bit bigger"; a
stroke-based mark (spin's swept arc, pose's triangle outline) inflated the same way reads as
"thick."

**Fix** — Scale glyph rendering in `buildHandoffMapSvg` by the canvas ratio (`coachHandoffSheet.ts`
new `HANDOFF_GLYPH_PARITY_SCALE` ≈ 0.667) so glyphs hold the same proportion of the rink as
Studio's default view. Order badges are export-only (no Studio equivalent) so they keep their
own tuned size, not shrunk with the glyph art. Caught one implementation bug before shipping: the
correction has to go through the `uiScale` parameter, not `scale` — `glyphLayoutMetrics` clamps
`scale` to a 0.75 floor meant for Studio's interactive size slider, which silently capped the
first attempt short of the intended ratio. Verified by inspecting the raw SVG geometry
(polygon/circle coordinates) before and after, not just eyeballing renders.

**Guarantee** — `npm run check` clean, full `ci_gate` green, `coach-handoff-sheet-test.ts` passing.
Visually confirmed via a 300dpi render of the live document: spin/step markers visibly smaller
and cleaner, jump triangle unchanged in proportion to its badge, still legible.

## 2026-08-02 — Handoff Overview: fixed arrow/glyph collisions, built page 2 (appendix)

**Why** — Stefan flagged jump glyphs looking wrong on the Overview map (the new full-program,
one-map handoff layout, still gated off by default). Diagnosed before touching code: pulled the
live document's event positions from IndexedDB, then generated the real map SVG in-browser via
the app's own dynamic import (Vite serves `.ts` modules directly), and measured exact marker
coordinates rather than guessing from screenshots.

**What broke** — Not jump-specific, and not caused by the Overview layout's larger embed size (a
scale-mismatch hypothesis I formed and ruled out — SVG viewBox scaling is uniform, so relative
proportions hold at any embed size). The real bug: direction-arrow chevrons are placed every 3m
along each element's own path, with no exclusion near the path's endpoints — so a chevron can
land almost exactly on top of that element's own glyph when the path length happens to land a
marker there. On this document it hit two markers; the jump triangle is the one that read as
visibly broken (similar size/color to the chevron). This is a general bug in the shared marker
code (`pathDirectionMarkers.ts`), not a Overview-only artifact — it just surfaces more often on
a full-program map with far more paths overlaid at once.

**Fix** — Skip a direction marker within 1.2m of either endpoint of its own path
(`ENDPOINT_CLEARANCE_M` in `pathDirectionMarkers.ts`). Verified against the live document:
collisions went from 2 to 0, only ~10 of 83 markers removed (the ones right at path ends).
Confirmed visually via a zoomed render — marker "2Lo"'s triangle is now clean and isolated.

**Also shipped: Overview page 2 (technical appendix)** — flat sequence table (#, time, element),
no diagram, reflowing into 3 columns and wrapping to further landscape pages for long programs.
Lives entirely in `coachHandoffOverviewPdf.ts` (new `buildAppendixUnits`/`layoutAppendixPages`),
independent of the mature per-chapter pane layout in `coachHandoffPdf.ts` — same "configuration
choice, not a replacement" constraint as page 1. Regression-tested in
`coach-handoff-sheet-test.ts`: every event has exactly one row, chapter headers never strand
alone at the bottom of a column, all placements stay inside the page grid.

**Guarantee** — `npm run check` clean (0 errors). Full `ci_gate` green. Built the real 2-page PDF
against the live document in-browser (1.2MB, no exceptions).

## 2026-08-01 — Fix: infinite-recursion hang on element placement

**Why** — Stefan reported the app going fully unresponsive staging a level 2 sit spin at the
end of a program (large gap before it). Not gap- or spin-specific — investigated the placement,
duration, physics, and ice-coverage code for a gap-scaling loop first (all clean, bounded) before
finding the real cause: an unconditional infinite-recursion bug that would freeze on **any**
element placement.

**What broke** — `placementStore.ts`'s `refitTailAfterPlacement` dynamically imports
`pathSaveEffects.ts` and was supposed to call the imported `tryAutoRefitMovementTail` — instead
it called *itself*. Since the module is already loaded after the first `import()`, every
subsequent call resolves as an already-settled promise, so the `.then` callback re-invokes
itself as a microtask, forever. Microtasks fully drain before the browser yields to
rendering/input, so this is a genuine infinite loop with no error, no crash — just frozen.
Introduced 6 days ago (`264c658d`, 2026-07-25); this was the first placement through that path
since. Called from all three placement commit sites (`commitPlacementGhost`, both branches of
`placeElementAt`).

**Fix** — One line: call `tryAutoRefitMovementTail(eventId)` instead of recursing.

**Guarantee** — New `placement-refit-recursion-test.ts`: a static check (not a runtime call —
microtask-starvation hangs can't be bounded by a same-process timeout, so actually invoking the
buggy path in a test risks hanging CI rather than failing it cleanly). Proved it has teeth by
stashing the fix and confirming the test fails against the original bug, then restoring. Full
`ci_gate` green: 155/155 TS tests, vitest, parity, typecheck, build. Reproduced the exact
reported scenario live in the browser — level 2 sit spin, large gap, end of program, Fixed
layout — staged cleanly, forecast recalculated, zero console errors, fully responsive
afterward.

## 2026-08-01 — Two backlog items: height-literal CI guard, import-cycle break

**Why** — Low-risk, well-scoped technical debt from the backlog, done while Stefan stepped away.
Both bounded, mechanical, no product/design judgment involved.

**What shipped**
- **Control tokens Phase 4** (`docs/DESIGN_CONTROLS.md`) — `scripts/height-literals-guard.ts`,
  same pattern as `color-literals-guard.ts`/`font-size-literals-guard.ts`. Caps hardcoded
  `height`/`min-height`/`max-height` px literals at today's count (28 across 20 files) so new
  ones fail CI; existing usage grandfathered, no per-file allowlist needed. Wired into
  `ci_gate.py`
- **P2-1 import cycle** (`docs/WP01_KNOWN_ISSUES.md`) — `contextMenuStore` ↔ `clipboardStore` ↔
  `placementStore` broken by moving `pasteRinkAnchor` from `clipboardStore.ts` to
  `contextMenuStore.ts`. It's context-menu anchor state (set when a menu opens), not clipboard
  data — the move is a correctness fix to where the state actually belongs, not just a
  cycle-breaking trick. `contextMenuStore` now imports neither of the other two; both depend on
  it one-way only

**Guarantee** — Full `ci_gate` green: 154/154 TS tests, height-literals-guard, vitest, parity,
typecheck, build. The import-cycle fix broke `context-menu-store-test.ts`'s import path on
first pass — `npm run check` didn't catch it (scripts/ aren't in svelte-check's scanned set);
running the actual test scripts did. Fixed and reran the full gate clean. This is the reason
the gate — not just typecheck — is the real bar for "done" on a refactor.

**Next** — F1, the demo program — still the only real gate to coach #1.

## 2026-08-01 — D4 smoke test: IndexedDB connection hang fix + narrow-viewport notice

**Why** — Running D4 (the pre-launch smoke test) against the live URL on a genuinely cleared
profile found the Library screen stuck on "Loading programs…" forever. Separately, Stefan's own
phone testing confirmed Studio's pane layout stacks and isn't drag-usable below ~720px (expected —
Studio is a desk tool, Rinkside is the phone surface — docs/HOSTING.md already says so), but
nothing told a coach that was intentional rather than broken.

**What shipped**
- **IndexedDB connection hang, fixed at the root** — `recoveryCache.ts` and `lastKnownGood.ts`
  each independently opened their own uncoordinated connection to the same `edges-studio`
  database, with no `onversionchange` handling. Any dangling connection (a second tab, a stale
  reload) could wedge the whole per-database open queue with zero error and zero timeout —
  a real unbounded wait, not just a first-run edge case. Fixed: `lastKnownGood.ts` now delegates
  to `recoveryCache.ts`'s single connection instead of opening its own; added `onversionchange`
  so a stale connection closes itself instead of blocking newer ones; added an 8s timeout so an
  unforeseen wedge fails loud with a real error instead of hanging forever
- **`NarrowViewportNotice.svelte`** — dismissible corner notice below 719px (matches
  `LibraryScreen.svelte`'s own existing `@media (max-width: 720px)` breakpoint, not a new
  number), pointing to Rinkside as the phone-appropriate surface. Session-scoped dismiss
  (`sessionStorage`, mirrors the existing vault-prompt dismiss convention but not permanent —
  reappears next session, doesn't nag within one). Mounted at the `Root.svelte` level so it
  shows on Library and Studio both, before a coach ever hits the cramped pane layout; absent
  from Rinkside entirely, since warning coaches away from the phone surface on the phone surface
  would be backwards

**Guarantee** — Full `ci_gate` green twice (once per change): 154/154 TS tests, vitest, parity,
typecheck, build. IndexedDB fix verified by reproducing the actual wedge mechanism live (two
tabs, deleted the database out from under an open connection) — confirmed hung before the fix,
resolved in ~15ms after, with the correct first-run empty state showing. Viewport notice driven
live at a genuine 500px `window.innerWidth`: appears, dismisses, stays dismissed across a reload
in the same session, absent at normal width, absent on Rinkside.

**D4 status** — 1/2/3/4/5/6/7 covered between automated and Stefan's manual pass (Chrome→Safari
handoff confirmed, Safari confirmed, throttled fonts not worth chasing). 8 (phone) confirmed
degraded-but-now-honest with this notice; real drag-on-touch for stacked panes is out of scope —
Studio was never meant to be touch-first.

**Next** — F1, the demo program — the actual remaining gate before coach #1.

## 2026-08-01 — Athlete-strip handoff bug batch (PCS, compliance sync, consent, ghost id)

**Why** — Smoke-testing D4 found that stripping an athlete for coach-to-coach handoff silently
broke the program: PCS collapsed to an implausible near-zero number, and — separately —
reopening a program with the athlete genuinely *included* still showed the wrong name
("Reference Junior Lady", the bundled demo fixture) instead of the real one. Traced to five
connected defects in the same athlete-identity/consent subsystem, not one bug.

**What shipped**
- **Dead id-match fix** (`athleteProfileForProgram.ts`) — the cached-athlete-matches-this-program
  check had two identical branches; a mismatched cached athlete was always reused regardless
- **Ghost `meta.athleteId` cleared on strip** (`edges.ts`) — stripping the athlete no longer
  leaves a dangling id reference; local no-embed autosave (which still resolves a matching
  profile) is unaffected, so the normal "reopen and it's still linked" case keeps working
- **PCS transport + compliance-default fallback** (`ageGroupResolver.ts`, `edges.ts`,
  `programScore.ts`) — PCS is now snapshotted onto `meta.pcs` (additive schema field) from
  whichever athlete the coach was actually working with at export/save time, *even when
  identity itself isn't embedded* — so a stripped handoff still shows the number that was
  showing, not zero. Absent that too, falls back to a default derived from the program's own
  stored compliance category — never the athlete. Priority: live athlete → transported
  snapshot → compliance default → unset
- **Ask-first before overwriting compliance profile** (`athleteStore.ts`, `App.svelte`) — the
  athlete pane used to silently re-derive and overwrite an already-resolved category/ruleset
  whenever the active athlete profile changed. Now only fires silently on first-time
  assignment; an actual change to an existing profile prompts via `ConfirmDialog` first
- **Consent semantics fixed** — reopening a `.edges` file now trusts its embedded consent
  status as canonical (`athleteStore.ts` package-load path bypasses the external-import
  consent-strip, which still applies correctly to genuinely external imports). Separately,
  `ATHLETE_IDENTITY` moved from `personalized` to `construction` in the feature-gate map — a
  name was never personalization; consent now hard-gates only known-elements features
  (roster, land rates, optimizer), matching the governance doctrine's own "gates
  personalization, not construction" line. This is what fixes the wrong-name bug: the stale
  fallback that substituted a cached label when consent failed is now unreachable, and removed

**Guarantee** — Full `ci_gate` green: 154/154 TS script tests (new `pcs-athlete-strip-test.ts`
covers the fallback chain + packProgram round-trip), vitest, parity, typecheck, production
build. Updated two existing tests whose assertions encoded the old (now-wrong) behavior
(`governance-gate-test.ts`, `library-forecast-test.ts`) rather than reverting the fix. Verified
live end-to-end in Studio: exported with athlete included → `meta.pcs` and `meta.skater`
correct in the raw file; exported with athlete stripped → `athlete.json` absent, `meta.athleteId`
cleared, `meta.pcs` still present with the same values. One (transient, unrelated) CI flake
reproduced clean on a second full run with no dev server running concurrently.

**Next** — Demo program (checklist F1); D4 eight-point smoke test (the athlete-strip check that
found this is now green — resume from there).

## 2026-08-01 — Rinkside chapter rail (transport chapter navigation)

**Why** — Chapters already rendered as scrubber ticks and collapsible Sequence groups, but the
only way to jump to one was tapping near its 2px tick (imprecise, the same class of problem the
boards-UX scrubber pass already fixed once) or scrolling to its header. No dedicated jump control.

**What shipped**
- **`stepTransportToAdjacentChapterStart`** (`read.ts`) — chapter-level analog of the existing
  `stepTransportToAdjacentEventStart`, same anchor/clamp structure
- **Chapter rail in `RinksideTransportStub.svelte`** — `‹ Chapter name ›` inside the existing
  `.transport-meta` column, under the timecode. Spatially efficient by design: reuses the column
  Studio already had rather than adding a new row; only appears when the program has chapters
  (hidden entirely otherwise, matching the windowed-Sequence fallback's own condition). Compact
  cluster width (`fit-content`, not stretched full-row) so short chapter names don't leave a
  dead gap before the next button. Buttons sized to the codebase's existing subtle-icon-button
  floor (2rem, matching `.rinkside-btn--icon.rinkside-btn--subtle`) rather than inventing a
  smaller one — this app already paid down a touch-target lesson once
- **Fixed a live bug found while testing this**: `SequencePane.svelte`'s chapter-auto-expand
  `$effect` both read and wrote `expandedChapters` unconditionally every run — Svelte 5 crashes
  that pattern (`effect_update_depth_exceeded`) once the loop trips. It's pre-existing (dates to
  whenever multi-chapter Sequence auto-expand shipped) and was never caught because nothing had
  driven a real multi-chapter document through a live Sequence pane before — the projection-level
  test scripts check the data layer, not the Svelte render loop. Stepping to a new chapter is
  exactly what the rail does, so shipping the rail without this fix would have made every
  "next chapter" tap on a 2+ chapter program a live crash. Fix: guard the write so the effect
  only reassigns `expandedChapters` when the value would actually change

**Guarantee** — Full `ci_gate` green: 153/153 TS script tests, vitest, parity, typecheck (0
errors), production build, exit 0. Verified live: packed a real two-chapter `.edges` fixture,
loaded it into Rinkside, clicked next/prev repeatedly including clamping at both ends — correct
chapter jumps, Sequence pane follows (expands the new chapter, collapses the old), zero console
errors. Reproduced the crash against the pre-fix effect first, confirmed the fix eliminates it.

**Next** — Demo program (checklist F1); D4 eight-point smoke test.

## 2026-08-01 — Rinkside install icon (placeholder pass)

**Why** — No `manifest.json`, no `apple-touch-icon`; "Add to Home Screen" fell back to a
generic/screenshot icon. The glass/ice renderer pass (`docs/handoff/APP_ICON_RENDERER_HANDOFF.md`)
is still open, so this ships a placeholder from the same vector the favicon already uses, per
Stefan's call: favicon path on white, heavier stroke, good enough for now.

**What shipped**
- **`scripts/generate_app_icons.py`** — reuses `generate_favicon.py`'s path source; 512-canvas,
  26.4px stroke (started at 44px, reduced 40% after previewing rounded-corner mockups at real
  home-screen sizes — 180px/90px — against a dark backdrop), 14% edge margin so OS
  corner-rounding doesn't clip the glyph tips. Rasterizes via `rsvg-convert` →
  `app/public/icons/{icon-192,icon-512,apple-touch-icon}.png` + writes
  `app/public/manifest.rinkside.json`
- **`rinkside/index.html`** — `<link rel="manifest">`, `apple-touch-icon`, `apple-mobile-web-app-*`
  meta (Rinkside is the actual install target per `HOSTING.md` §3, not Studio)
- **`index.html`** (Studio) — `apple-touch-icon` only, so a bookmarked Studio tab also gets a
  real icon instead of a screenshot

**Guarantee** — `npm run check` clean (0 errors, same 39 pre-existing warnings). Manifest +
icons fetch 200 with no CSP violations (`img-src 'self' data:` already covers same-origin PNGs).
Verified live: sample program loaded in Rinkside, full page reload, program still there —
confirms the manifest addition didn't disturb the existing session-restore path.

**Next** — Swap the PNGs for the glass/ice renderer output when it lands; script stays, only the
source SVG/stroke params change.

## 2026-08-01 — Multi-point paths: one snap radius, coach-configurable

**Why** — Drawing a path between two elements silently lost segments whenever the arc passed
near an unrelated element. Root cause: one concept — "this point is on that element" — was
implemented with three different radii. Snapping while drawing used 1.4 m, save-time truncation
1.75 m, leg-target resolution 2.8 m. Between 1.4 and 2.8 m the canvas showed a free waypoint
(no snap, no highlight) and the save path then reinterpreted it as an element link, ending the
leg there and discarding everything after it.

**What shipped**
- **`pathSnapRadius.ts`** — single source for the authoring radius; clamp + quantize + format.
  Plain module, no store, so `pathDraw.ts` stays headless (doctrine R3)
- **`pathDraw.ts` / `skaterTrajectory.ts`** — all 10 hardcoded multipliers replaced by the one
  radius; `SNAP_THRESHOLD_M` kept as a deprecated alias for the shipped default
- **`PATH_REPAIR_TOLERANCE_M` (2.8 m, fixed)** — separate, deliberately generous tolerance for
  re-attaching *stored* geometry whose endpoint has drifted (`repairPathLegs`, playback leg
  extraction). Not configurable: a drifted endpoint is by definition off its anchor
- **Mid-path vs trailing** — leg *boundaries* use the coach's radius; only the final leg's target
  falls back to the repair tolerance. This is what keeps intricate multi-point curves as one leg
  while still recovering legacy drift
- **Config → Personalization → Path authoring** — "Element snap radius" `DecimalStepper`,
  0.4–3.0 m, step 0.1, default 1.4 m, with footnote
- **`path-snap-radius-test.ts`** — asserts snap, truncate, and link agree at every radius

**Guarantee** — `ci_gate` green under Node 22: **153 TS script tests discovered, 153 passed**,
vitest, parity, typecheck (0 errors), production build. The new test fails with 10 errors against
the pre-fix code and passes after. Stepper driven in the browser: 1.4 → 1.6 m, persisted across
reload, reset to 1.4; no console errors.

**Stored programs unchanged** — scanned all 30 local programs: 1 stored path, 0 points in the
1.4–2.8 m band. `repairPathLegs` keeps its old tolerance, so legacy drift still recovers — this
was caught by `path-legs-test` failing mid-change, not assumed.

**Next** — Demo program (checklist F1); D4 eight-point smoke test.

## 2026-08-01 — Agent project rules are local config, not project source

## 2026-08-01 — Agent project rules are local config, not project source

**Why** — `.claude/rules/project.md` (was `.cursor/rules/project.mdc`) is harness config and
carries working notes about the maintainer. It has no value to anyone reading the public repo,
matching the existing `docs/archive/internal/` precedent.

**What shipped**
- **`.gitignore`** — ignores `.claude/rules/project.md` and the `.cursor/rules/project.mdc` symlink
- **Untracked** — `git rm --cached`; file stays on disk and still loads
- **`.claude/rules/project.md.example`** — the tracked template, moved from `.cursor/rules/` so it
  sits where the real file must go, and renamed `.md` to encode the extension lesson
- **`CLAUDE.md`** — states the file is gitignored, how to recreate it from the example, and that
  Claude runs silently ruleless until you do

**Guarantee** — `git check-ignore` confirms both paths ignored; example still tracked; headless
probe for a rules-only phrase still returns `YES`.

**History stripped** — `git filter-repo --invert-paths --path .cursor/rules/project.mdc` removed
the file from all 7 commits that carried it; force-pushed to the private `origin`. Verified on a
**fresh clone of the remote**: 0 occurrences of the path, 0 blobs containing the maintainer
phrase, 183 commits preserved, `.md.example` template untouched. Mirror backup of pre-strip state
at `~/edges-backup-preRulesStrip.git`.

**Hazard (unchanged, now doubled)** — every SHA changed again. The second dev machine still holds
pre-rewrite history; any rsync from it silently restores both the G1-era and the rules-era
history. This machine is authoritative. `storage-keystone` was rewritten locally but is not on
the remote.

## 2026-07-31 — Component test layer + test auto-discovery + project-rules bridge

## 2026-07-31 — Component test layer + test auto-discovery + project-rules bridge

**Why** — Three gaps. (1) `CLAUDE.md` imported `.cursor/rules/project.mdc`, but Claude Code
silently ignores `.mdc` — the project rules had never loaded in any session. (2) TS tests were
hand-registered in `ci_gate.py` one block at a time; 7 had been missed and ran nowhere.
(3) No DOM/component layer, so UI fixes could only be verified by hand and never persisted as a
regression check.

**What shipped**
- **`.claude/rules/project.md`** — now the real rules file (`git mv` from `.cursor/rules/`);
  `.cursor/rules/project.mdc` is a symlink to it so Cursor still resolves its expected path.
  Extension matters: `.claude/rules/` discovery resolves symlinks and then filters on the
  *target's* extension, so a `.md`-named symlink pointing at `.mdc` also fails silently.
- **`ci_gate.py`** — 136 hand-registered `vite-node` blocks replaced by `run_ts_script_tests()`,
  which globs `app/scripts/*-test.ts` (959 → 314 lines). New tests are picked up with no edit;
  an empty glob is a hard failure. `theme:build` ordering and the 3 non-test guard scripts kept.
- **Vitest layer** — `vitest@3.2.6` + `happy-dom` + `@testing-library/svelte`; `vitest.config.ts`
  merges the app vite config (build config untouched) and forces `resolve.conditions: browser`.
  `vitest-setup.ts` unmounts between tests. Specs are `*.spec.ts` and deliberately do not match
  the legacy `*-test.ts` glob. `npm test` / `npm run test:watch` added.
- **`DecimalStepper.spec.ts`** — reference example: mounts a real Svelte 5 component, clicks
  steppers, asserts disabled-at-min and `readonly` do not fire `onChange`.

**Guarantee** — Full `ci_gate.py` green under Node 22.23.2: **152 TS script tests discovered,
152 passed**, vitest specs, Python↔TS parity, typecheck (0 errors), and production build all OK.
The 7 previously-orphaned tests pass. Rules load confirmed by probing a headless session for a
phrase unique to the rules file (`NO` before, `YES` after). `npm audit` clean.

**Known gap** — Whether Cursor follows the symlinked `.mdc` is unverified (can't test Cursor from
the CLI). Machine default Node is 26.5.0 and shadows `localStorage`; `app/.nvmrc` pins 22 but no
nvm/fnm is installed, so the gate still needs Node 22 put on PATH manually.

**Next** — Decide whether component specs are expected for every UI fix or only logic-bearing
components. Legacy `*-test.ts` scripts can migrate to vitest incrementally, or not at all.

## 2026-07-31 — Untrack commercial program music (pre-public)

**Why** — `537bf4a` accidentally committed `samples/Lover Girl (Nora's Version).mp3` (4.8 MB commercial recording, athlete-identifying filename). AGPL public repo cannot redistribute it; name in history is a privacy risk. Not referenced by build or CI.

**What shipped**
- **Removed from index** — `git rm --cached`; file may stay locally under `samples/` for manual smoke
- **`.gitignore`** — `samples/*.{mp3,m4a,aac,flac}` (coach music local-only)
- **`g1_rewrite_identity.sh`** — same `git filter-repo` pass now `--invert-paths` that blob + verifies absence; `G1_OLD_EMAIL` required (no corporate email baked into script); self-grep abort fixed
- **`MUSIC_PLAN.md`** — manual smoke points at generic local MP3, not named file

**Guarantee** — Current tree no longer tracks the file. **History still contains the blob until G1 runs on personal hardware** — do not push publicly before that pass.

**Next** — Personal Mac: G1 rewrite (email + MP3 strip) → private push.

## 2026-07-31 — CI gate green (placeholder audio + rink viewport test)

**Why** — `ci_gate` was red at HEAD: `packProgram()` defaulted to embedding audio without bytes; blank programs no longer got in-studio silent WAV for timeline transport; rink viewport test used pre–viewport-aware dock geometry.

**What shipped**
- **`silentWav.ts`** — in-memory silent WAV for studio only (mirrors Python `make_silent_wav`; never embedded in exports)
- **`workspaceLoadedPackage` / `resolveLoadedPackageAudio`** — blank programs and cache-miss restores get transport blob; missing bundled music still sets `musicMissing` + notice
- **`packProgram`** — `embedAudio` defaults to true only when `audioBytes` are present
- **`rink-viewport-test.ts`** — canvas size/pan derived from `resolveDockGrid` + `rinkCenterPanForCell`
- **`app/.nvmrc`** — Node 22 (matches Netlify / GitHub Actions)

**Guarantee** — `uv run python scripts/ci_gate.py` passes locally. Export invariant unchanged (`music-audio-resolve-test`: explicit embed without bytes still throws).

**Next** — Personal Mac: commit typecheck WIP (73 files) if not already; rsync; re-run `ci_gate` under Node 22; then G1 identity rewrite (patch script self-grep first).

## 2026-07-31 — Optimizer advisor chip text color

**Why** — Proposal chips in Protocol → Optimizer advisor showed near-black element codes on dark pane surfaces (e.g. `LSp2` unreadable in Prism/dark).

**What shipped**
- **Global button reset** — `app.css` sets `color: var(--text)` on `button` (inputs already used `--ink`/`--text`; buttons were still on UA `ButtonText`)
- **Optimizer advisor** — `.proposal` rows explicitly use `--text`; sort active + confidence label aligned to same token
- **Docs** — `DESIGN_CONTROLS.md` notes button text must not rely on UA defaults

**Guarantee** — Element codes and EV labels on optimizer proposal chips follow theme text on light and dark panes.

**Next** — None for this slice.

## 2026-07-31 — Comm 2770 jumps: Euler/sequence, repeat caps, achievement bonus

**Why** — Forward queue items 1–3 from Comm 2770 gap plan: FS combo/sequence layout + Euler limits, rotation/repeat caps across novice tiers, Advanced Novice achievement bonus in scorer/optimizer.

**What shipped**
- **Shared parsing** — `jumpLegs.ts` / `jump_legs.py`; `jumpCombo` evaluates combos only (not sequences)
- **Compliance** — `jumpLayout`, `jumpSequence`, `jumpRepeatCaps` (TS + Python); wired in `compliance.ts` / `compliance.py`
- **Profiles** — `build_novice_profiles_pack.py` + schema: `layout`, `sequence`, `comboLegs`, `euler`, `repeatCaps` on 6 FS profiles; `achievementBonus` + `euler` on 4 Advanced SP/FS profiles
- **Scoring** — `jumpAchievementBonus.ts`; `programScore` + `ScoreForecast` + optimizer `bonusDelta`
- **Tests** — layout, sequence, repeat caps, achievement bonus (TS + Python); registered in `ci_gate.py`

**Guarantee** — Checker-only for sequences (`+SEQ` / `jump_sequence`); achievement bonus assumes clean elements (like variety bonus). Euler foot-change → WARN only.

**Known gap** — Builder still emits `jump_combo` only; FS layout/sequence checks fire when codes/types are set manually or on import.

**Next** — Track F inspector/docs; spin presets; builder sequence UX when ready.

## 2026-07-30 — Favicon + app icon renderer handoff

**Why** — Stefan traced a dedicated square opening-**e**; flat favicon approved; glass/ice app icons need a separate renderer pass.

**What shipped**
- **Favicon** — `samples/favicon-e.svg` → `scripts/generate_favicon.py` → `app/public/favicon.svg` (black on white, width-fill, 2.15px stroke)
- **Handoff** — `docs/handoff/APP_ICON_RENDERER_HANDOFF.md` + `docs/handoff/app-icon/` (path, Prism iridescent + black backgrounds, theme JSON, renderer prompt)
- **Decoupled** — favicon generation removed from `import_handoff_paths.py` (handoff animation path unchanged)

**Guarantee** — `generate_favicon.py` runs clean; favicon is pure vector (no external image refs).

**Next** — Renderer agent delivers 1024px glass masters; wire `apple-touch-icon` when PNGs land.

## 2026-07-29 — Handoff polish + chrome wordmark sizing (shipped)

**Why** — Stefan's manual single-stroke trace was ready; chrome wordmark felt small in the top bar; handoff had an unwanted glow and did not animate when returning to Library.

**What shipped**
- **Handoff path** — `samples/paths.svg` (one continuous stroke) → `wordmarkHandoffPaths.ts` via `scripts/import_handoff_paths.py`; preview at `app/public/brand/wordmark-handoff-paths.svg`
- **Overlay** — clean ink stroke only (no echo path, no accent drop-shadow); same forward blade draw for Library→Studio and Studio→Library
- **Chrome wordmark** — `--topbar-brand-height` (40px scaled) in top bar; vertical padding 6px; logo fills bar without growing overall chrome height
- **CI** — `surface-handoff-test.ts` asserts single-branch path + viewBox

**Guarantee** — `surface-handoff-test` green; handoff visible both directions in manual check.

**Next** — Favicon from `samples/favicon-e.svg`; tweak `STROKE_PX` in `generate_favicon.py` if weight needs adjustment. True stroke taper needs filled outline path (future).

## 2026-07-28 — Brand wordmark + handoff trace (shipped, path interim)

**Why** — Replace sans **EDGES** chrome with Stefan's handwritten wordmark; Library↔Studio handoff should trace that mark like a blade path, not a placeholder curve.

**What shipped**
- **Chrome wordmarks** — tight-crop PNGs in `app/public/brand/` (1000×280); `EdgesWordmark.svelte` in Studio top bar, Rinkside header, Welcome screen; dark/light swap via `studioTheme.prefs.mode`
- **Handoff overlay** — `SurfaceHandoffOverlay.svelte` reveals manual branches from `samples/paths.svg` via `wordmarkHandoffPaths.ts` (21 strokes, parallel draw); timing `~0.92s`, `HANDOFF_MIN_MS` 960
- **Import script** — `scripts/import_handoff_paths.py` regenerates TS + public SVG after `paths.svg` edits
- **Auto trace (reference)** — `scripts/trace_wordmark_path.py` → `wordmarkTracePath.ts` kept but no longer drives overlay
- **CI** — `surface-handoff-test.ts`

**Guarantee** — `npm run check`, `surface-handoff-test` green.

**Next** — Refine branch order/continuity in `paths.svg`; re-import when ready. Favicon still placeholder.

## 2026-07-28 — Rink line presets + hockey markers (shipped)

**Why** — Coaches asked whether blue lines matched hockey geometry; needed optional hockey markings (goal lines, face-off circles) without changing the ISU figure-skating sheet model.

**What shipped**
- **Clarification** — shipped blue lines are ISU quarter lines at ±15 m, not hockey blue lines (IIHF ~±6 m on 60×30 m)
- **Blue line placement** — Config → Personalization → Rink settings preset: ISU quarter / IIHF / NHL scaled
- **Hockey markers toggle** — goal lines + center circle + four end-zone face-off circles (stroke + center dot); enabled only on IIHF/NHL presets; auto-clears when switching back to ISU
- **Line geometry** — `verticalLineRinkExtents` clips to rounded sheet boundary; `verticalLineMarkingExtents` ends lines flush with board inner edge (board stroke width only); hockey overlay clip-path matches
- **Parity** — Studio canvas, Rinkside map, and coach-handoff PDF follow coach-local `studioConfig` prefs
- **Theme** — `--rink-goal` and `--rink-faceoff` tokens for overlay colors
- **CI** — `rink-markings-test.ts`; handoff test covers hockey overlay SVG + clip

**Guarantee** — `rink-markings-test`, `coach-handoff-sheet-test`, `npm run check` green.

**Next** — None for this slice; optional later: `rink.standard` document field, goal creases, custom blue-line offset stepper.

## 2026-07-28 — Coach handoff PDF + library polish (shipped)

**Why** — Coaches need a glanceable PDF handoff; library needed clearer desk-profile vs file-skater separation, stale-row cleanup, and a proper demo entry point.

**What shipped**
- **Coach handoff PDF** — portrait per-chapter linked panes; short chapters pack on one page; Studio File → Download handoff sheet (`jspdf`, `svg2pdf.js`); CI `coach-handoff-sheet-test`
- **Library preview defaults** — moved from left rail to preview pane; **Programs by skater** filter only
- **Remove from library** — Program actions clears recents, recovery cache, and file binding (not the `.edges` file on disk)
- **Demo row** — **Sample — Junior Ladies SP (demo)** pinned on empty library or first visit; footer sample link removed
- **Docs** — `EXPORT_PROJECTIONS.md`, `SEND_A_PROGRAM.md`, `EDGES_LIBRARY.md`
- **`.gitignore`** — `archive/test_programs/` for local QA packs

**Guarantee** — `npm run check`, `library-demo-test`, `library-list-fixture-test`, `coach-handoff-sheet-test` green.

**Next** — Manual PDF spot-check on a multi-chapter program with paths.

## 2026-07-28 — Rinkside iOS phone hardening (LAN dev + PWA)

**Why** — Real phone testing over `http://192.168.x.x` exposed three blockers: `.edges` unpack crashed (`crypto.subtle` unavailable in insecure contexts), `⋯` menus clipped under panes, and loaded programs vanished on reload / tab kill after lock-unlock.

**What shipped**
- **`lib/crypto/sha256.ts`** — Web Crypto when available; pure-JS SHA-256 fallback for HTTP LAN dev; wired through `edges.ts` / `audioMeta.ts`
- **`rinksideFilePick.ts`** — MIME-only `accept` strings so iOS Safari does not grey out `.edges`; post-pick extension validation
- **`RinksideWelcome.svelte`** — empty-state welcome with Open / Try sample; header Open program; transport hidden until loaded
- **`RinksideMenuPanel.svelte`** — portaled `⋯` menus (`position: fixed`, z-index 5000) for shell + pane headers; slight touch-density tweak
- **`rinksideSession.ts`** — `initAutosave` + IndexedDB workspace flush on `pagehide` / `visibilitychange`; localStorage last-session prefs; **restore on boot** + playhead resume
- **CI** — `sha256-test.ts`, `rinkside-file-pick-test.ts`, `rinkside-session-test.ts`; `flushPendingWorkspaceAutosave()` exported from recovery cache

**Guarantee** — `npm run check`, sha256 / rinkside-file-pick / rinkside-session tests, `scan_rinkside_imports.py` green.

**Next** — Manual iPhone spot-check: open program → reload → lock/unlock; confirm `⋯` menus clear all panes. Production HTTPS uses native SubtleCrypto path.

## North Star

- Declarative program document is the standard; coach-to-coach = `.edges` opened in EDGES. TypeScript runtime in browser; Python reference + CI parity only.

## Current Goal

**Highest-leverage Studio sequence (user-locked):**

1. ~~**Finish Bézier primitive**~~ — shipped
2. ~~**Physics metadata → placement hints**~~ — shipped
3. ~~**Governance gate before any import**~~ — shipped (`provenance.consent`, v1 attestation gate)
4. ~~**Optimizer-in-UI**~~ — shipped
5. ~~**Music pipeline (desktop)**~~ — M1–M4 shipped; M5 swap deferred
6. **Rinkside** — Session Shape shipped (Stage A+B); RS-6 handoff next

## 2026-07-27 — Pre-deploy package prep (work machine)

**Why** — Execute [EDGES_PREDEPLOY_PACKAGE](docs/EDGES_PREDEPLOY_PACKAGE.md) gates that can run before personal-hardware G1 rewrite and Netlify deploy.

**What shipped**
- **G2** — `scripts/license_inventory.py`, `docs/DEPENDENCY_LICENSE_INVENTORY.md`, `THIRD_PARTY_NOTICES`, `LICENSE`
- **G3** — `docs/PRIVACY.md` publishable egress statement; source maps off documented
- **G4** — CSP + security headers in `netlify.toml`
- **§4** — `docs/INDEX.md`; stale handoff/plan/report docs → `docs/archive/internal/`; README cold-start fixed
- **F2** — Library empty-state primary CTAs (New program / Open .edges…)
- **F3** — `docs/coach/` three English coach docs
- **G1 prep** — `scripts/g1_rewrite_identity.sh` (do not run on work machine)
- **Home** — `docs/HOME_DEPLOY_CHECKLIST.md` (G1 + D4 + F1 + coach launch)
- **Leaks** — `config/local.env.example` removed; `.cursor/rules/project.mdc.example` generalized

**Guarantee** — `license_inventory`, `npm run check`, `npm run build` green. Full `ci_gate` has pre-existing test failures unrelated to this package.

**Next** — At home: run G1 script, private GitHub + Netlify, D4 smoke; Stefan: F1 complete demo program before coach #1. `config/local.env.example` removed from repo (no committed env template).

## 2026-07-27 — Rinkside Session Shape (Stage A + B)

**Why** — Panes were document-shaped (flat 26-row list, full-rink map, triple “now” state). Coaching is rep-shaped: work a passage, repeat, run through. This package makes pane *contents* session-shaped without touching the composable 1–3 pane layout.

### Prerequisite audit (Q1–Q7)

| Q | Finding |
|---|---------|
| **Q1** | **Chapters are first-class** on `ProgramDocument.chapters[]` and projected via `getChapterizedSequence` / `getProgramChapters` in `read.ts` — not a Studio-only view. |
| **Q2** | **Zero chapters is valid** — sample fixture has none; `getChapterizedSequence` returns all events in `unchaptered`. B3 windowed fallback implemented. |
| **Q3** | Element type available via `markerGlyphForEvent` / `sequenceRowTier` in read seam (re-exported). Sequence now uses same glyph vocabulary as Map. |
| **Q4** | Map **was** importing Studio `glyphPrefs`; now uses **fixed** `rinksideGlyphs.ts` (canonical specs, scale 1). Coach glyph prefs not inherited until export/import exists. |
| **Q5** | RS-5 writes via **`boardsNotesControl.ts`** → `updateProgram` (dedicated seam, not `mutations.ts` barrel). Rinkside reads `meta.notes` + `getAnnotationsForEvent` / `getInlineEventNotes` (studio vs session provenance). |
| **Q6** | **`scan_rinkside_imports.py`** landed with `--self-test` fail-closed probe; green on this build. Note composer does not import `mutations.ts`. |
| **Q7** | Bundled sample: **12 events / 160s**, no chapters, spread across timeline. A 2:37 program with clustered map is likely **incomplete choreography**, not a tuning target. Transport ticks = **element start times**; thicker ticks = **chapter starts** (after Stage B snap). |

**A5 header measurement:** pane header ≈ **60px** (`max(44px, 34px)` min-height + 16px padding) on a **844px** portrait viewport → **~7.1%** of viewport height. Under 10% threshold — **× moved to … menu; headers not thinned further.**

**What shipped — Stage A**
- **A1** — Sequence row glyphs + typographic tier (`scored` vs `connecting`) via `sequenceRowTier` + `SequenceRowGlyph`
- **A2** — Per-element duration column removed; start timestamp kept
- **A3** — `now:` removed from app header; Notes timed hint only in Timestamped mode (functional attach label)
- **A4** — Inline notes on Sequence rows with Program vs Session provenance tags; Notes pane stays session/general
- **A5** — Per-pane **Remove** in … menu; reorder arrows kept
- **A6** — Filename removed from transport; scrub hit area `--rinkside-scrub-hit-min` (48px+); snap via `snapTransportSecToBoundaries` (elements + chapters)

**What shipped — Stage B**
- **B1** — Sequence defaults to **chapter scope**: current chapter expanded, others collapsed (toggle)
- **B2** — Map **Passage / Full rink** zoom; ghost out-of-scope geometry; **numbered markers kept** (global index)
- **B3** — No chapters → **windowed sequence** (focus ±5) + matching map scope

**Guarantee** — `npm run check`, `rinkside-projection-test`, `rinkside-transport-snap-test`, `scan_rinkside_imports.py` green.

**Stage A made redundant by B** — Chapter collapse supersedes flat list scrolling for chaptered programs; window mode supersedes it when chapters absent. Header thinning skipped per measurement.

**Next** — RS-6 handoff; phone verification of map zoom on dense complete program.

## 2026-07-27 — Rinkside boards UX (map numbers, scrubber, scroll)

**Why** — External review: map labels collided into noise at arm's length; scrub was the thinnest target despite being the core interaction; nested pane scroll fought touch gestures.

**What shipped**
- **Map** — Numbered markers (1…N) keyed to `buildSequenceOrderIndex`; text element codes removed; active badge emphasized; Sequence pane shows matching index column
- **Scrubber** — Taller hit area (`--rinkside-scrub-hit-min`), always-visible thumb, event boundary ticks, release snap to element start (`snapTransportSecToEventStart`), coarse keyboard step (`stepTransportToAdjacentEventStart`)
- **Scroll** — Map pane `overflow: hidden`; Sequence/Notes use `overscroll-behavior: contain` + `touch-action: pan-y`; sequence follows active/glide row via `scrollIntoView`; default 2-pane weights bias sequence height

**Guarantee** — `npm run check`, `rinkside-projection-test`, `rinkside-transport-snap-test`, `scan_rinkside_imports.py` green.

**Next** — RS-6 handoff; RS-4 map reveal parity optional.

## 2026-07-27 — Rinkside RS-5 live-notes (General / Timestamped)

**Why** — Coaches at the boards need to capture quick session notes without Studio. This is the deliberate first mutation crossing the read-only boundary: append-only, coach chooses note type at save time.

**What shipped**
- **Mutation seam** — `boardsNotesControl.ts`: `appendBoardsNote({ kind, body, atSec?, eventId? })`; roles `boards_general` / `boards_timed` on `annotations[]`
- **Read helpers** — `getBoardsLiveNotes`, `isBoardsLiveNote`, `boardsNoteEventLabel` in `read.ts`; timestamped notes with `eventId` surface in sequence inline pills
- **Notes pane** — Program notes (`meta.notes`) read-only; session list; compose strip with General | Timestamped chips, labeled field, `aria-live` feedback
- **Projection** — `boardsLiveNotes` on `RinksideProjectionSnapshot`
- **CI** — `rinkside-boards-notes-test.ts`; `scan_rinkside_imports` forbids `addAnnotation` / `updateAnnotation` / `deleteAnnotation` in commercial shell

**Guarantee** — `npm run check`, `rinkside-boards-notes-test`, `rinkside-projection-test`, `scan_rinkside_imports.py` green.

**Next** — RS-6 handoff (phone export / QR); RS-4 map reveal parity optional; Studio UI for `boards_general` list.

## 2026-07-27 — Rinkside phone shell polish + RS-4 playback (partial)

**Why** — RS-2/3 panes needed a real phone frame (viewport lock, Studio pane chrome, transport pinned), boards-glance UX (branding, dense sequence rows, glide handoff between elements), and playback that coaches can scrub without Studio.

**What shipped**
- **Shell** — `RinksideShell.svelte`: EDGES · Rinkside header, one-line program subheader, `⋯` settings menu + compact **`+` pane menu** (replaces bottom add strip); `--canvas-void` behind full app; 1–3 flex slots with **drag splitters** + persisted weights (`rinksideLayoutPrefs.ts`, `paneSlotResize.ts`)
- **Panes** — `SequencePane` (horizontal row band: time · stripe · code · duration · notes pill; tap-to-seek), `MapPane` (shared `rinkSheetInViewBox` + glyph markers), `NotesPane`; per-pane ↑ ↓ × in `RinksidePaneFrame`
- **RS-4 (partial)** — AGPL `transportControl.ts` seam; `RinksideTransportStub`: play/pause, touch scrub bar (pointer + keyboard), `aria-live` seek announcements; audio sync via `musicStore.audioUrl`
- **Glide handoff** — `findGlideContextAtPlayhead` + `buildPlaybackNowLabel` in `read.ts`: header `now: A → B` / `now: → B`; sequence rows fade previous (40%) + preview next (25% → 40% past midpoint)
- **Coach appearance** — `importCoachSettingsForRinkside` / `importRinksideAppearanceFile`; `loadCoachAppearance.ts`; first-run import banner
- **CI** — `rinkside-layout-prefs-test.ts`; glide/playback tests in `rinkside-projection-test.ts`; `scan_rinkside_imports.py` boundary holds (no `currentTime.set` in commercial shell)

**Guarantee** — `npm run check`, `rinkside-projection-test`, `rinkside-layout-prefs-test`, `scan_rinkside_imports.py` green.

**Next** — RS-4 finish (map playback reveal parity with Studio if wanted); RS-5 live-notes; RS-6 handoff; manual theme-parity spot-check (Studio export → phone import).

## 2026-07-27 — Rinkside RS-2 + RS-3 (phone panes + layout)

**Why** — Coaches need a glanceable phone surface at the boards with the same Studio look (ice, material, preset) but touch-first layout: configurable pane slots + pinned transport stub.

**What shipped**
- **Theme boot** — `initStudioTheme()` + `initUiScaleFromPrefs()` in `rinkside/main.ts`; shared `app.css` + `rinksideTouch.css` layout tokens only
- **Coach settings import** — `importCoachSettingsForRinkside` / `importRinksideAppearanceFile` (AGPL); `loadCoachAppearance.ts` file picker; first-run banner when theme not imported
- **Shell** — `RinksideShell.svelte`: material chrome header, 1–3 vertical pane slots, pinned `RinksideTransportStub` (RS-4 behavior deferred)
- **RS-2 panes** — `SequencePane` (chapterized rows, active highlight, inline annotation expand), `MapPane` (read-only SVG via `getMapPaths` + `pathToSvgD`), `NotesPane`
- **RS-3 layout** — `rinksideLayoutPrefs.ts` + `RinksidePanePicker` (add/remove/reorder, default `[sequence]`)
- **Read helper** — `getAnnotationsForEvent()` in `read.ts`
- **Tests** — `rinkside-layout-prefs-test.ts` in CI; debug `<dl>` readout removed from `RinksideApp.svelte`
- **A11y** — `RINKSIDE_ACCESSIBILITY.md` RS-0–RS-3 retro sign-off ticked

**Guarantee** — `npm run check`, `npm run build`, `rinkside-projection-test`, `rinkside-layout-prefs-test`, `scan_rinkside_imports.py` green.

**Next** — RS-4 transport (play/scrub, row-tap seek via AGPL `transportControl` seam); manual theme-parity spot-check (Studio export → phone import).

## 2026-07-27 — A11y-A foundation (Studio)

**Why** — Studio accessibility audit identified foundation gaps (focus rings, landmarks, live status, motion) without changing mouse-first coach workflow.

**What shipped**
- **Focus tokens** — `--focus-ring-strong`, `--focus-ring-color` (keyboard only); `--focus-accent-ring` unchanged for mouse parity
- **Global `:focus-visible`** — `app.css` + skip link; `<main id="studio-main">` in `App.svelte`
- **Compound controls** — additive keyboard rings on DecimalStepper, TimelineZoomControls, ProgramNotesField, RosterMatrixCell
- **`aria-live`** — `statusAnnouncement.ts` + polite region; `status-announcement-test.ts` in CI
- **Reduced motion** — transport marquee, playhead tween, map reveal/pulses; shared `prefersReducedMotion()` helper
- **Docs** — `ACCESSIBILITY.md` focus tiers; `COLOR_TOKENS.md` lane contrast + UI scale notes; audit §10 checkboxes

**Guarantee** — `npm run check`, `status-announcement-test`, theme parity green; mouse path CSS untouched.

**Next** — A11y-C (Settings labels + overlay traps) or coach eyeball on keyboard Tab through top bar.

## 2026-07-27 — Rinkside accessibility sign-off register

**Why** — Studio has a point-in-time audit but no per-feature compliance record; Rinkside is greenfield and needs a bar + checklist before RS-2 pane work.

**What shipped**
- **`docs/RINKSIDE_ACCESSIBILITY.md`** — Rinkside bar (touch-first, glanceable), journey scorecard, RS-0–RS-6 checklists, `A11Y-R###` findings prefix, locked Map pane exception (A11Y-R01)
- **`docs/ACCESSIBILITY.md`** — Rinkside policy row, sign-off pointer, Map exception cross-link
- **`docs/RINKSIDE_BUILD_PLAN.md`** — each RS stage **A11y done when** tied to sign-off doc

**Guarantee** — RS stages cannot claim "done" without ticking the matching `RINKSIDE_ACCESSIBILITY.md` section (documented gate, not CI yet).

**Next** — RS-2 pane build; tick RS-0/RS-1 retro sign-off when reviewing current `RinksideApp.svelte`; Studio A11y-A implementation when approved.

## 2026-07-27 — Skater pin accent motion

**Why** — Live playback pin showed position but not element character; coaches need jumps/spins/steps to read at a glance on the rink map.

**What shipped**
- **Playback context** — `skaterPlaybackContextAtSec` + hold `eventId`; accents `hop` / `spin` / `pulse` / `glide` from `markerGlyphForEvent`
- **Motion** — `skaterMarkerMotion.ts`: compressed jump hop (~0.45s / 35% window), duration-scaled spin (initial rotates, pin upright), one inhale-exhale pulse per element hold, lighter glide pulse; phase-synced transforms (not CSS loops)
- **Marker** — `SkaterLiveMarker` (success pin + athlete initial); default size 40% above prior dot (`SKATER_PIN_DEFAULT_SIZE_PX`); `prefers-reduced-motion` → static pin
- **Visibility** — pin **always on during playback**; top-bar **Athlete Pin · Show | Hide** controls paused scrub only (`showSkaterLivePin`, default Show)
- **Tests** — `skater-marker-motion-test.ts`, `skater-marker-test.ts` + trajectory accent assertion + CI gate
- **Docs** — `docs/PLAYBACK.md` rink skater section updated

**Guarantee** — `skater-marker-motion-test`, `skater-trajectory-test`, `skater-marker-test` green.

**Next** — tune `HOP_PX` / pulse amplitudes after coach eyeball on a full program.

## 2026-07-27 — Floating pane shrink-to-rail motion

**Why** — Floating minimize was an instant DOM swap (pane unmount → rail icon); docked mode already had collapse easing. Far-edge panes (Timeline, Protocol) felt rushed when sharing the same duration as left-edge Context.

**What shipped**
- **Orchestration** — `floatPaneMotion.ts`: collapse/expand targets, distance-scaled timing (380–680ms by horizontal travel); `App.svelte` defers rail commit until animation completes
- **FloatingPane** — `floatAnim` prop: FLIP-style rAF tween on `left/top/width/height`; content fade; `prefers-reduced-motion` skips tween (instant commit)
- **Rail** — hide icon while that pane is expanding (`FloatingPaneRail.hiddenPaneId`)
- **Tokens** — `--float-pane-motion-duration` / `--float-pane-motion-fade` defaults in `app.css`; per-pane override via inline CSS vars from travel distance
- **Docs** — `STUDIO_CHROME.md` floating minimize paragraph
- **Tests** — `float-pane-motion-test.ts` + CI gate

**Guarantee** — `float-pane-motion-test`, `float-pane-rail-test`, `npm run check` green.

**Next** — none; tune `FLOAT_MOTION_MS_PER_PX` / cap if choreographers want slower far-edge travel.

## 2026-07-27 — Pane border strategy (solid | glass)

**Why** — Studio pane shells and library glass vocabulary were fighting: `FloatingPane` carried `glass-card` but scoped `.pane` CSS won. Pane frost should be a first-class material strategy (like gradient kind), togglable in dev before preset bundles adopt it.

**What shipped**
- **Schema** — `material.pane.kind`: `'solid' | 'glass'`; default `solid`; `materialEqual` + `normalizeMaterial` merge on load (`material.ts`, `studioTheme.ts`)
- **Pipeline** — `paneStrategies.ts` overrides pane bg/border/highlight tokens after liquidGlass block (`materialPipeline.ts`)
- **Shell** — `data-pane-strategy` on `.studio-root`; `[data-pane-strategy='glass']` pane rules in `materialShell.css` (frost fill, list border stroke, sheen pseudo-elements)
- **FloatingPane** — `class="pane"` only; strategy drives appearance via tokens + dataset
- **Dev UI** — Settings → Appearance → Advanced → **Pane border** Solid \| Glass (`ThemeAppearanceDevPanel.svelte`)
- **Preset defaults** — **Glass**, **Prism**, **Catppuccin** (Latte + Mocha) ship `pane: { kind: 'glass' }` (`showcasePresets.ts`, `themePresets.ts`)
- **Docs** — `MATERIAL_LAYER.md` pane border section; `APPEARANCE_PANEL.md` dev tier item

**Guarantee** — `studio-theme-test`, `showcase-presets-test`, `liquid-glass-test` (lock hash bump for Glass light); `showcasePresets` `bundle()` preserves `pane` on merge.

**Next** — Coach-tier pane border control when dev tier graduates.

## 2026-07-27 — Library chrome, surface handoff, audio resolve

**Why** — Follow-on polish after library-first boot: program row bounds invisible on Catppuccin/liquidGlass; fatal error modal off-brand; file-open consent nagging on every open; flat music waveform + silent playback after library/re-import (audio bytes missing, not renderer); library ↔ Studio felt like a hard cut.

**What shipped**
- **Glass list shells** — `.glass-card` stays soft frosted; new `.glass-bounded` modifier uses `--material-list-*` tokens (visible frost stroke + liquidGlass rim) on program rows, Continue, detail pane (`materialShell.css`, `buildTheme.ts`, `materialPipeline.ts`, `LibraryScreen.svelte`); documented in `docs/MATERIAL_LAYER.md`
- **Library field** — launch shell inherits `studio-field` void/grid; athlete rail + rows use glass vocabulary (`LibraryAthleteRail.svelte`, `FloatingPane.svelte`)
- **Surface handoff** — blade-trace overlay + eased library/studio surface transitions (`surfaceHandoff.ts`, `SurfaceHandoffOverlay.svelte`, `App.svelte`); Continue/open/library return wired through handoff
- **File-open consent** — skip when already bound + write granted; persist “Open without file saving” per `documentId` in localStorage (`fileAccessConsent.ts`, `lifecycle.ts`); direct import in `App.svelte` avoids HMR barrel failure
- **Error fallback** — `AppErrorFallback` uses ink title, accent Reload, ice void backdrop + `glass-card` (not red/green alert chrome)
- **Music audio resolve** — removed silent-WAV placeholder on load; `resolveLoadedPackageAudio` chains bundled → IndexedDB cache → recovery workspace snapshot; `packProgram` refuses `embedAudio` without bytes (prevents silent corruption on save); waveform draws full lane width + multi-channel peaks (`edges.ts`, `MusicWaveformLane.svelte`, `waveform.ts`, `browser.ts`, `orchestratedAutosave.ts`)
- **Docs** — `docs/EDGES_LIBRARY.md` handoff note; `docs/MATERIAL_LAYER.md` glass-bounded contract

**Guarantee** — `file-open-consent-test`, `surface-handoff-test`, `waveform-test`, `music-audio-resolve-test`, `music-pack-test`, `npm run check` green.

**Next** — Programs saved with silent embedded audio before this fix need one **re-attach music**; Share with **Include music** for portable `.edges`; optional handoff animation polish.

## 2026-07-27 — Vault scan permission boot loop fix

**Why** — After reload, library boot called `requestPermission` on the saved vault folder handle without a user click. Chromium throws *"User activation is required"* → fatal error modal → Reload / Return to library both re-ran boot → infinite loop.

**What shipped**
- **`vaultDirectoryReadAccess`** — query-only by default; `request` only when caller opts in (`vault.ts`)
- **Library boot** — `scanVaultDirectory` / `buildLibraryList` never request; empty vault scan when permission is `prompt` (recents still show)
- **Rescan** — passes `requestVaultPermission: true` from `LibraryScreen.rescanVault`
- **Open vault row** — `resolveVaultFileHandle(..., { requestPermission: true })` in click path (`lifecycle.ts`)
- **Test** — `vault-permission-test.ts` in CI

**Guarantee** — `vault-permission-test` green; library loads after reload without fatal modal when vault permission expired.

**Next** — Optional UI hint when vault is bound but scan skipped (permission pending).

## 2026-07-27 — Studio menu icons + glyph shape expansion

**Why** — Top-bar and timeline menus still used text triggers while the rest of chrome moved to Material Symbols; Music sat in a frosted pill that fought the transport row. Glyph picker needed more domain-relevant container shapes (arrows, spin, heart, cross).

**What shipped**
- **Icon-only menus** — File (`folder`), Edit (`edit_document`), Music (`audio_file`) render as Material glyphs only; label retained for `aria-label` / tooltip (`materialSymbols.ts`, `ProgramMenu.svelte`, `EditMenu.svelte`, `MusicManageMenu.svelte`)
- **MenuButton appearances** — `iconOnly` + `appearance`: `icon` (square top-bar control, matches undo/settings) vs `ghost` (borderless timeline transport, matches play/pause) (`MenuButton.svelte`)
- **Chrome cluster** — undo/redo + File + Edit grouped in `.chrome-cluster` frosted strip; Settings stays outside (`StudioTopBar.svelte`)
- **Undo/redo** — bespoke SVG arrows replaced with Material `undo` / `redo` at 16px (`UndoRedoButtons.svelte`)
- **Glyph shapes** — heart, cross, spin, four arrows added to catalog + Material path renderers; **star** uses filled Material silhouette (`glyphShapeCatalog.ts`, `glyphShapeRender.ts`); catalog **36** shapes
- **Docs** — `docs/STUDIO_CHROME.md` top-bar / transport icon vocabulary updated

**Guarantee** — `float-pane-rail-test`, `glyph-registry-test`, `npm run check` green.

**Next** — Optional library-mode File icon cluster; evaluate icon-only Music affordance without caret.

## 2026-07-27 — Path cleanup when deleting elements

**Why** — Deleting a middle element left the predecessor's path leg on the ice (orphan curve pointing at a removed anchor). Coaches saw a stray blade trace until placing a new element re-triggered path repair.

**What shipped**
- **`deleteEvent`** clears path-draw session when the victim is the draw target; runs **`clearPathsTouchingAnchor`** before removing the row; **`repairPathLegs`** with `harvestInferredLegs: false` so survivors are not auto-connected (`eventStore.ts`)
- **`clearPathsTouchingAnchor`** — strips every stored leg that starts at or snaps to the anchor (handles normalized per-owner storage and legacy multi-leg chains on one event) (`pathDraw.ts`)
- **Test** — `path-delete-cleanup-test.ts` in CI: normalized chain, incoming-only leg, legacy Tw→Ch→Mo on one owner

**Guarantee** — `path-delete-cleanup-test`, `path-legs-test`, `event-store-test`, `path-draw-store-test` green.

**Next** — None for this path; monitor for delete-via-protocol-sheet edge cases.

## 2026-07-27 — Library Continue + live forecast preview

**Why** — Boot-time recovery modal blocked the library-first flow; Continue must resume the **last worked-on** program (not “first dirty” row). Library TSS preview showed PCS 0 because file stamps omitted the local athlete profile and the list read stale manifest only. A storage↔athlete circular import caused a blank Studio boot.

**What shipped**
- **Continue card** on library master list — newest recovery session by `savedAt`; boot `RecoveryPrompt` removed (`libraryContinue.ts`, `App.svelte`, `lifecycle.ts`)
- **Unsaved changes** chip on program rows when recovery `dirty` — separate from Continue (`dirtyRecoveryIds` in `libraryList.ts`)
- **Live forecast overlay** — recovery cache + athlete profile recomputes `manifest.library` fields in the preview (`libraryForecast.ts`, `athleteProfileForProgram.ts`)
- **File write-through** — autosave pack passes athlete profile so PCS stamps correctly on `.edges` save (`browser.ts`)
- **Boot fix** — profile resolver moved out of `athleteStore` to break `browser → athleteStore → core → browser` cycle
- **Error polish** — benign `ResizeObserver` loop filtered in `appErrorState.ts`; fatal modal buttons match `ConfirmDialog` pattern
- **Docs** — `docs/EDGES_LIBRARY.md` Continue / unsaved / forecast notes; vault QA + stale rows sections

**Guarantee** — `library-continue-test`, `library-forecast-test`, `error-boundary-test`, `npm run check` green.

**Next** — Re-save older programs once if library PCS still shows 0 from legacy manifests; optional removal of unused `RecoveryPrompt.svelte`.

## 2026-07-27 — Shipped Rinkside RS-0 completion + RS-1 read plumbing

**Why** — Rinkside must be structurally read-only and commercially separated from Studio before any boards UI ships. RS-1 wires reactive projections so RS-2 panes have data to render.

**What shipped**
- **RS-0 completion:** granular CI boundary (`scan_rinkside_imports.py` — allow `subscribe`/`lifecycle`, forbid mutations/writes; AGPL→commercial reverse check; `--self-test` violation demo); `document/subscribe.ts` read seam; `tsconfig` rinkside include; Netlify `/rinkside/*` redirect; licensing table in `app/rinkside/README.md`
- **RS-1 projections (AGPL):** `getProgramNotes`, `getChapterizedSequence`, `findEventAtPlayhead`, `getMapPaths`, etc. in `read.ts`
- **RS-1 plumbing (commercial):** `app/src/rinkside/projection.ts` + `loadDevProgram.ts`; debug shell with sample + file load; `rinkside-projection-test.ts` in CI
- **Bundle boundary:** Rinkside entry JS ~4.8 KB (+ shared `storageBoot` ~416 KB for lifecycle/load); Studio main ~590 KB — no Studio editing surfaces in Rinkside graph

**Guarantee** — `npm run check`, `npm run build`, rinkside boundary self-test, rinkside projection test green. Full `ci_gate.py` has one pre-existing failure: `rink-viewport-test` (dock viewport center — unrelated dock-layout workstream).

**Next** — RS-2 read-only panes (Sequence, Map, Notes). RS-6 replaces dev file load. Map pane will need new phone renderer over `getMapPaths()`, not `ProgramMap.svelte`.

## 2026-07-27 — Shipped Studio defaults + viewport-aware dock splits

**Why** — Fresh installs should match the tuned localhost:5173 layout/glyph vocabulary, and Fixed (docked) geometry should fit the coach's screen on first open—not a single hard-coded laptop ratio.

**What shipped**
- **Layout defaults:** mode **Floating** (manual pin on); element numbering on; music lane minimized; shape-first glyph vocabulary in `SHIPPED_GLYPH_PREF_OVERRIDES` (reset restores shipped shapes, not empty canonical).
- **Glyphs:** scale **1.0×** (was 1.25×); glow **off**; in-shape symbol optical nudge (`RinkGlyphMarker` / `glyphs.ts`).
- **Dock first-open:** `dockTargetsForViewport` / `dockRatiosForViewport` scale reference pixel tracks (1200×800) to studio `w×h` when `dock.v1` is absent; reload on Floating→Fixed and layout geometry reset; `docs/STUDIO_CHROME.md` updated.
- **Excluded:** custom compliance overlay template from browser storage (coach-authored content, not a display default).

**Guarantee** — `preferences-coach-prefs-test`, `glyph-registry-test`, `dock-layout-test` green.

## 2026-07-27 — Shipped Studio defaults from maintainer localhost session (superseded)

*Superseded by entry above (viewport-aware dock added same session).*

| Music phase | Status |
|-------------|--------|
| M1 Import | Shipped |
| M2 Playback | Shipped |
| M3 Analysis | Shipped |
| M4 Timeline | Shipped |
| M5 Swap | Deferred |

**Active fork (not in numbered list):** custom compliance **R2a** (rule rows + duration) vs **Rinkside scaffold** — RS-0 entry scaffold shipped; RS-1+ not started. WP-G G1–G7 + rule builder R0+R1 shipped; **G4b** deferred.

## 2026-07-26 — Static deploy productization

**Why** — Close the remaining deploy-readiness gaps before Netlify smoke: fonts, error recovery, durability nudges, schema validation, Rinkside RS-0 boundary. Coach-settings export excluded (parallel workstream).

**What shipped**
- Self-hosted Nunito Sans (`app/public/fonts/`, `fonts.css`); Google Fonts CDN removed; `favicon.svg` placeholder (branding TBD)
- `AppErrorBoundary` (`svelte:boundary` + global `onerror`/`unhandledrejection`) via `Root.svelte`
- FSAA informational nudge (status bar, one-time dismiss); `navigator.storage.persist()` + low-quota warning on boot
- Runtime program validation (Ajv + `choreo.schema.json`, warn-and-open); `manifest.library` in `package.schema.json`
- Schema drift fix: `step_turn`, `step`, `jump_solo` added to `elementSpec.type` enum (movement-lane tokens were false-positive warnings)
- Rinkside RS-0: `app/rinkside/` entry + multi-page Vite build; `scan_rinkside_imports.py` in CI
- `docs/HOSTING.md` smoke checklist + viewport minimum note

**Guarantee** — `npm run check` + `npm run build` + `uv run python scripts/ci_gate.py` green (~121 steps).

**Next** — Netlify preview smoke (manual); Rinkside RS-1 read plumbing; real favicon when branding lands.

## Active workstreams

| Stream | Status | Notes |
|--------|--------|-------|
| **Studio (v1)** | Shipped | Floating/docked panes, path draw, music, theme, compliance, optimizer |
| **Config surface WP-A–F** | Done | Settings overlay, preferences seam, durations, glyphs, requirements schema |
| **WP-G compliance** | Partial | G1–G7 + R0+R1 shipped; G4b (22 gold fixtures, pending badge, filters) deferred |
| **Rule builder** | R2a shipped | Rule rows + duration; R2b spins next (`CUSTOM_PROFILE_RULE_BUILDER.md`) |
| **Store refactor WP-01** | Phase 3 shipped | `store.ts` ~184-line facade; 14 domain modules — P2 in `docs/WP01_KNOWN_ISSUES.md` |
| **Format foundation WP-02** | Shipped | See `docs/WP02_REPORT.md` |
| **Rinkside** | RS-0 shipped | Entry scaffold + CI import boundary; RS-1+ not started — `docs/RINKSIDE_BUILD_PLAN.md` |
| **Library UI** | Shipped | Launch screen + File → Library…; vault + recents; athlete rail + preview pane — `docs/EDGES_LIBRARY.md` |

## Verification

```bash
uv run python scripts/ci_gate.py   # merge gate (~116 steps: manifest, modularity, parity, theme, typecheck, build)
cd app && npm run check            # svelte-check + tsc
cd app && npm run build            # production bundle
```

No Vitest/Playwright — regression safety is scripted assertion tests in `app/scripts/*-test.ts` and `scripts/*_test.py`.

## Ideas / Backlog

- **Studio touch input (stretch)** — pointer events are mouse-first (drag, path-draw, context menu); needs an audit of which interactions have no touch equivalent before scoping.
- **Studio acceleration curves on path** — path model is currently geometric (Bézier position only); velocity/easing along a leg is a new concept, not a tweak — scope before starting.
- **Element duration audit** — spins likely under-timed, some expressions possibly over-timed vs an available reference dataset. `durationDefaults.ts` / `durationConstants.ts` / `SettingsElementDurationOverrides.svelte` already carry the override mechanism — this would be a data correction against existing infra, not new plumbing. Needs the reference dataset identified first.
- Hyperframes video pitch (external deliverable, not app work)
- Rinkside scaffold (Current Goal #6)
- WP-G — **G4b** (remaining gold fixtures, Program pending badge, category/gender filters)
- WP-G — **Rule builder R2a** — rule row UI + duration + grace; then R2b spins (`CUSTOM_PROFILE_RULE_BUILDER.md` §7)
- Appearance **advanced** tier: section tooltips or right-rail explainers (material/glass dev controls)
- **Beat detection Tier 2** — *deferred* — grid nudge UX, per-region re-suggest, gold-set eval (`MUSIC_PLAN.md`)
- **Store refactor WP-01** — Phase 3 + P1 fixes shipped. Open P2 in `docs/WP01_KNOWN_ISSUES.md`.
- **Per-preset glass overrides** — dark/light glass bundles beyond border lock
- **Responsive pane layout (stretch)** — intra-pane reflow via `@container` + optional wide layouts (`docs/STUDIO_CHROME.md` § Stretch goals)
- **Replace mode: rink highlight** — dashed/glow on target marker + timeline row while `builderReplaceTargetId` armed (deferred)
- **Control tokens Phase 4** — CI grep for new literal heights (`docs/DESIGN_CONTROLS.md` § Deferred)
- **ThemeAppearanceSection layout dedup** — settings vs pane duplicate rows
- **Coach export projection** — **high priority** — visual handoff artifact (rink + timeline + cues); `.edges` data exchange works
- **shadowStrength knob** — optional light-mode shadow intensity (deferred after bug scan)
- **Full accessibility pass** — audit complete [`ACCESSIBILITY_AUDIT.md`](docs/ACCESSIBILITY_AUDIT.md); remediation **deferred post–v1** (A11y-A–E)
- Docked pane defaults (incremental on floating panes — no grid rewrite)
- **Pane fit-to-content** — explicit Fit action; see `layout.ts` snap helpers as foundation
- PWA service worker (offline rinkside)
- Body-channel timeline lane
- Profile `extends` inheritance
- Hosting / Netlify — productization shipped; preview smoke remains manual (`docs/HOSTING.md`)
- Program `meta.notes` — Context → Program tab (whole-program handoff notes)
- Annotation authoring (roles + anchor + body + mediaRef)
- **Ice coverage / stretch** — v1 heatmap + v3a constraints shipped; v2 lasso + v3b optimizer placement filed
- **Age groups & PCS presets** — domestic ladders pass; see `docs/AGE_GROUPS_AND_PCS.md`
- **Edit path (PLAN §9)** — **shipped** via draw session; open gap: element drag during edit session (E2)
- **Music M5 (track swap)** — *deferred*
- **Pairs / ice dance Studio enablement** — *deferred* (profiles exist; UI "coming soon")
- **Bug sprint (open)** — custom profile library edits vs attached program; Share `includeAthlete` default; ghost `meta.athleteId`
- **`app/README.md` overhaul** — *deferred until Studio surface stabilises*
- **Floating rail icons → Material Symbols SVG** — **shipped** (`materialSymbols.ts`, `MaterialSymbol.svelte`); see `STUDIO_CHROME.md` § Floating rail icons.

*Journal entries before 2026-07-22: `docs/progress_archive/progress-pre-2026-07-22.md`*

## 2026-07-26 — Coach settings export slice 7 (Settings UI)

**Why** — Coaches need a single Data-tab surface to export/import portable settings backup files.

**What shipped**
- **`SettingsDataPanel`** — Export/Import `.edges-settings` with replace-all `ConfirmDialog`
- **`docs/SETTINGS_SURFACE.md`** — Data tab charter + manual Chromium checklist

**Guarantee** — Wrong file types show clear footnotes; programs unaffected.

**Next** — Manual Chromium checklist when convenient.

## 2026-07-26 — Coach settings export slice 6 (round-trip test)

**Why** — Disaster-recovery path must be proven: export survives explicit coach-local key wipe.

**What shipped**
- **`coach-settings-roundtrip-test.ts`** — full export → wipe → import; CI registered

**Guarantee** — Install/attestor identity keys unchanged after import.

## 2026-07-26 — Coach settings export slice 5 (bundle core)

**Why** — Wire format with file-type guards before UI.

**What shipped**
- **`coachSettings.ts`** — `exportCoachSettingsBundle`, `parseCoachSettingsBundle`, `importCoachSettingsBundle`
- **`coach-settings-parse-test.ts`** — rejects program/appearance JSON; CI registered

**Guarantee** — Allow-list payload only; pre-flight `JSON.stringify` on export.

## 2026-07-26 — Coach settings export slice 4 (registry drift guard)

**Why** — New coach-local prefs must not silently drop from export.

**What shipped**
- **`COACH_LOCAL_REGISTRY_SECTION`** + `assertCoachLocalRegistryCoverage()` in CI test

**Guarantee** — Every `scope: 'coach-local'` registry id maps to an export section.

## 2026-07-26 — Coach settings export slice 2 (section adapters)

**Why** — Settings export needs read/validate/apply adapters that hydrate live stores, not just localStorage writes.

**What shipped**
- **`coachLocalSections.ts`** — collect/apply for all six payload sections
- **`userThemes.ts`** — `replaceUserThemes()` bulk writer
- **`studioConfig.ts`** — deferred `studioConfig` hydration (breaks coachPrefs init cycle)
- **`coach-local-sections-test.ts`** — prefs + theme + userThemes round-trip; CI registered

**Guarantee** — CI green; overlay templates travel inside `coachPrefs` snapshot.

**Next** — Slice 3: layout + athlete tests; slice 4 drift guard.

## 2026-07-26 — Coach settings export slice 3 (layout + athlete)

**Why** — Full portable snapshot must include dock/pane geometry and athlete roster/consent, with identity keys left untouched.

**What shipped**
- **`coachLocalSections.ts`** — athlete apply preserves granted consent via `importAthleteProfile`
- **`coach-local-sections-test.ts`** — full six-section round-trip; install/attestor ids unchanged

**Guarantee** — Layout ratios, pane rects, and athlete consent survive collect → wipe → apply.

**Next** — Slice 4: registry ↔ adapter drift guard.

## 2026-07-26 — Coach settings export slice 1 (types + registry)

**Why** — Portable coach-settings backup needs a frozen bundle shape and a complete exportable-prefs catalog before serialization adapters land.

**What shipped**
- **`coachSettingsTypes.ts`** — `edges-coach-settings` format, schema v1, `CoachSettingsPayload` / `CoachSettingsBundle`
- **`registry.ts`** — `compliance.overlayTemplates`, `appearance.userThemes`, `athlete.profile` (coach-local)
- **`version.json`** — `coachSettingsSchemaVersion: 1`
- **`preferences-coach-prefs-test.ts`** — asserts new registry ids + unique ids

**Guarantee** — `uv run python scripts/ci_gate.py` passes; no runtime export behaviour yet.

**Next** — Slice 2: section adapters (coachPrefs, theme, userThemes).

## 2026-07-26 — Settings Data file import UI

**Why** — Settings → Data showed the browser’s native **Choose File** control beside **Import profile…** because `sr-only` was scoped to `AthletePane` only and did not hide the input in settings.

**What shipped**
- **`SettingsDataPanel`** — single `hidden` file input; **Import profile…** / **Load demo** remain the only visible actions (`settings-reset-btn` row)
- **`app.css`** — global `.sr-only` utility for screen-reader-only content app-wide
- **`AthletePane`** — dropped duplicate scoped `.sr-only` (uses global)
- **`aria-label="Data source"`** on Data tab select (A11Y-016)

**Guarantee** — `npm run check` passes; no native file button in Settings → Data.

**Next** — Rinkside RS-0 + RS-1.

## 2026-07-26 — Rink marker zoom coupling

**Why** — Rink zoom grows the sheet but glyphs/labels stayed fixed screen-pixel size, so markers looked smaller on the ice when zoomed in.

**What shipped**
- **`rinkMarkerZoomCoupling`** (0–1, 0.1 steps) replaces boolean toggle — multiplier `zoom^coupling` on glyph scale + label font-size in `ProgramMap`
- **Settings → Personalization → Rink settings** — `DecimalStepper` for marker zoom coupling
- **Default 0.3** — light coupling out of the box; 0 = fixed size; 1 = full rink-relative scaling
- Legacy `scaleMarkersWithRinkZoom: true` migrates to **0.5** on load
- Test: `app/scripts/rink-marker-zoom-test.ts` in `ci_gate.py`
- Docs: `docs/STUDIO_CHROME.md` § Rink markers

**Guarantee** — `npm run check` + rink-marker-zoom-test pass; coupling snaps to 0.1 grid.

**Next** — Rinkside RS-0 + RS-1.

## 2026-07-26 — Library UI redesign

**Why** — Library launch screen carried studio chrome (Edit, Undo) and duplicated vault controls; horizontal space was unused and the preview pane needed clearer hierarchy.

**What shipped**
- **Library-mode top bar** — `StudioTopBar` switches when no program is open: hides Edit + Undo/Redo; keeps **New program**, **Open .edges…**, File menu, Settings; vault **Choose folder** / **Rescan** in header
- **Header title** — `LIBRARY | {vault path}` on one row; **Library** uses pane-header typography (`--type-sm`, uppercase, `--edge`)
- **Athlete rail** (`LibraryAthleteRail.svelte`) — skater filter list (All + per-skater counts); session profile card with link to Settings → Data
- **Three-column layout** — athlete rail | program list (grouped by skater) | material preview pane with sticky **Open**
- **Responsive** — preview pane hides &lt;960px; athlete rail collapses &lt;720px
- **Open affordances** — double-click row, preview **Open**, or Program actions menu (no per-row Open button)
- Docs: [`docs/EDGES_LIBRARY.md`](docs/EDGES_LIBRARY.md) — layout + chrome sections

**Guarantee** — `npm run check` passes; library vault state bound between `LibraryScreen` and top bar.

**Next** — Rinkside RS-0 + RS-1 per build plan.

## 2026-07-26 — Glyph shape catalog expansion

**Why** — Coaches need more rink marker vocabulary beyond basic polygons; Cham spiral proved Material SVG paths work better than Unicode for complex shapes.

**What shipped**
- Four new SVG container shapes: **circle X**, **square frame**, **lightning**, **teardrop** (`glyphShapeCatalog.ts` — catalog now **29** shapes)
- **Teardrop** — correct label (was misnamed heart); **lightning** + **teardrop** use solid outer paths (inner Material subpaths removed so they fill, not ring)
- Docs: [`docs/STUDIO_CHROME.md`](docs/STUDIO_CHROME.md) — shape picker + catalog note

**Guarantee** — `glyph-registry-test.ts` passes (catalog size + unit paths).

**Next** — Coach feedback on shape labels; more Material paths on request.

## 2026-07-26 — Library IDB recents fix + athlete embed policy

**Why** — Opening programs from the library surfaced `Failed to execute 'put' on 'IDBObjectStore': #<Object> could not be cloned` in the top bar; coach confusion over `[skater]` placeholders vs Context → Athlete name.

**What shipped**
- **Recents index** — strip non-cloneable fields before IndexedDB `put`; fail-safe writes (never block open); sanitize on read
- **Removed `handle` from `RecentRecord`** — file associations stay in `fileBindings` only
- **Vault binding** — session fallback when directory handle cannot persist to IDB
- **Athlete embed gate** — autosave/write-through never passes `athleteProfile`; `meta.skater` / `athlete.json` only when **File → Share** has **Include athlete** on
- **`isPlaceholderSkater('[skater]')`** — fixture sentinel ignored when embedding athlete on share
- Top bar clears stale errors on successful open
- Docs: [`docs/EDGES_LIBRARY.md`](docs/EDGES_LIBRARY.md) — athlete metadata + recents sections
- Tests: `athlete-meta-sync-test.ts`, extended `library-recents-test.ts`

**Guarantee** — Both scripted tests pass; library open no longer surfaces IDB clone errors.

**Next** — Rinkside RS-0 + RS-1 per build plan.

## 2026-07-26 — Agent handoff brief + Rinkside build plan

**Why** — Rinkside planning with a fresh agent needs a single cold-start doc; rinkside plan had a space in the filename.

**What shipped**
- **`docs/AGENT_HANDOFF.md`** — project state, shipped features, architecture seams, Rinkside entry points
- **`docs/RINKSIDE_BUILD_PLAN.md`** — canonical path (renamed from `Edges rinkside build plan.md`)
- **`docs/EDGES_LIBRARY_UI_SEED.md`** — library planning seed (reference)

**Next** — RS-0 + RS-1 per Rinkside build plan; copy audit pass on `docs/copy/COPY_CATALOG.tsv`.

## 2026-07-26 — Library UI (launch screen)

**Why** — Coaches need a home for their programs before entering Studio: skater-grouped list, glanceable scores/compliance, vault folder on Chromium.

**What shipped**
- `LibraryScreen` replaces welcome screen; master–detail with friendly ruleset labels (`Junior · Women · Short Program · 26/27`)
- Vault binding + recents index (IDB v4); `manifest.library` stamp on save/pack
- File → **Library…** returns via checkpoint + `unloadPackage`
- Docs: [`docs/EDGES_LIBRARY.md`](docs/EDGES_LIBRARY.md)

**Guarantee** — CI: `manifest-read-test`, `library-manifest-stamp-test`, `library-recents-test` (+ Python parity). `npm run check` clean.

**Next** — Manual vault smoke on Chromium; logo/glass animation workstream when ready.

---

## 2026-07-26 — Accessibility audit (report only)

**Why** — UI scale shipped; need a WCAG 2.2 AA gap analysis before remediation spend.

**What shipped**
- [`docs/ACCESSIBILITY_AUDIT.md`](docs/ACCESSIBILITY_AUDIT.md) — 30 findings (3 Critical, 11 High), WCAG matrix, workflow scorecard, theme contrast appendix, phased backlog A–E
- Link from [`docs/ACCESSIBILITY.md`](docs/ACCESSIBILITY.md)

**Guarantee** — Read-only audit; **no code changes**. Theme contrast CI (`theme-derivation-test`) passes; keyboard-only coach workflow **not met** (rink + timeline blockers).

**Next** — Remediation **deferred post–Studio v1** (see audit §13). v1 ships with audit on record + UI scale preset; no WCAG AA claim.

---

## 2026-07-26 — UI scale presets (Default / Large)

**Why** — Studio typography was fixed at ~9–13px; coaches needed a readable density bump without a continuous zoom slider.

**What shipped**
- Global `--ui-scale` multiplier + `--type-*` token ladder (`uiScale.css`, `uiScale.ts`)
- Full density bundle: spacing, control heights, timeline lanes, material radii
- Settings → **Accessibility** tab — Default | Large segment; `UI_SCALE_LARGE = 1.35` (tunable)
- Rink glyph coupling: preset switch sets recommended `glyphScale` (default 1.25 ↔ large 1.0)
- Migrated all `font-size` px literals → tokens; CI `font-size-literals-guard.ts`
- Docs: `UI_SCALE.md`, `ACCESSIBILITY.md` (future a11y program), `DESIGN_CONTROLS.md` §7

**Guarantee** — Default preset matches pre-change layout at scale 1; `ci_gate.py` green.

**Next** — Visual QA on short viewports; lock `UI_SCALE_LARGE` after coach eyeball; A11y-A per `ACCESSIBILITY.md`.

---

## 2026-07-26 — Keystone verification package

**Why** — Storage keystone was complete but three data-safety cases (crash mid-write, file move, Safari fallback) were unverified; static deploy held until proven.

**What shipped**
- Test seam: mock in-memory FSAA handles + failure injection (`nativeFile.ts`)
- **LKG restore wired** — `restoreLastKnownGoodToFile` on write failure (`writeThrough.ts`)
- CI tests: `storage-write-crash-injection-test.ts`, `storage-file-relocate-test.ts`, `storage-fsaa-fallback-test.ts`
- Docs: `KEYSTONE_VERIFICATION_REPORT.md`, `KEYSTONE_VERIFICATION_MANUAL.md`; closure report table updated

**Guarantee** — `ci_gate.py` green. Crash injection proves commit-on-close ordering + LKG restore. Safari/Firefox need one manual pass per manual checklist.

**Next** — Run manual checklist on Safari + Firefox; then static deploy unblocked for durability.

---

## 2026-07-26 — Storage keystone closed

- **Why:** Definition of done items 4 (file moved/deleted recoverable) and 7 (written report) remained open.
- **What shipped:** `file_missing` durability state; relocate mode on `FileSaveConsentDialog` + `relocateBoundFile`; `syncDurabilityFromStorageError`; `storage-file-durability-test.ts`; **`docs/STORAGE_KEYSTONE_REPORT.md`**.
- **Guarantee:** `ci_gate.py` green. Chromium smoke passed (open → consent → save → edit).
- **Status:** Keystone **complete.** Next storage work = library/vault UI (separate package).

## 2026-07-26 — Storage keystone Stages 3–6: write-through, honest UI, lifecycle

- **Why:** Complete the file-primary invariant — autosave must write through to bound files on Chromium; UI must never call cache-only state "Saved"; boot must prompt before restoring IDB recovery.
- **What shipped:** `writeThrough.ts` (atomic bytes to handle + LKG), `orchestratedAutosave.ts` (recovery cache + 600ms file debounce), `durabilityCopy.ts`, `tabLock.ts` (BroadcastChannel), `RecoveryPrompt.svelte`; lifecycle FSAA open/new/bind flows; App save-state + boot recovery + multi-tab block + clear-program file save; VersionHistoryPanel durability copy; share/tab-lock CI tests; `ARCHITECTURE.md` persistence table updated.
- **Guarantee:** `uv run python scripts/ci_gate.py` green including TES parity; Share export still uses `prepareProgramExport` only (no write-through).
- **Saved now means:** `file_saved` on the bound `.edges` handle only. Cache states show "Recovery copy in browser only" / "Not saved to your file yet".
- **Next:** None — keystone closed. See `docs/STORAGE_KEYSTONE_REPORT.md`.

## 2026-07-26 — FSAA file save consent dialog (Chromium smoke passed)

- **Why:** Opening a `.edges` file triggered Chrome’s native permission sheet on first autosave — surprising, off-brand, and (when stacked under our modal) could leave the EDGES dialog stuck on “Authorizing…”.
- **What shipped:** `FileSaveConsentDialog.svelte` + `fileAccessConsent.ts`; FSAA open defers file binding until the coach chooses **Save to this file**; autosave uses `queryFilePermission` only (never `requestPermission` mid-edit); `file_permission_needed` durability state + status-bar re-auth; EDGES dialog dismisses before Chrome’s sheet appears; **Not now** always clickable.
- **Browser limit:** Chromium still shows its own permission prompt when the coach clicks **Save to this file** — required for disk write; EDGES owns the *when* and *why*.
- **Guarantee:** Maintainer Chromium smoke passed (open → consent → Allow → edit → saved to file). `npm run check` green.
- **Docs:** `docs/STORAGE KEYSTONE.md` § File save consent; `ARCHITECTURE.md` persistence table.

## 2026-07-26 — Storage keystone Stage 2: FSAA bindings + nativeFile

- **What shipped:** `nativeFile.ts` (feature-detect, pickers, atomic write helper, error taxonomy), `fileBindings.ts`, `lastKnownGood.ts`; FSAA types in `vite-env.d.ts`; seam methods on `documentStorage`.
- **Guarantee:** `storage-native-file-test.ts` + `ci_gate.py` green.
- **Next:** Stage 3 — wire write-through autosave + lastKnownGood on flush.

## 2026-07-26 — Storage keystone Stage 1: multi-program recovery cache

- **Why:** Single IDB workspace slot (`current`) silently overwrote programs on switch; version history was global.
- **What shipped:** `recoveryCache.ts` (IDB v3) — workspace keyed by `documentId`, versions scoped per program, `listRecoveryPrograms()` for future boot prompt; `durability.ts` / `packPolicy.ts` types; `documentAutosave.ts` → thin re-export; VersionHistoryPanel scopes to active program.
- **Guarantee:** `storage-recovery-cache-test.ts` + full `ci_gate.py` green (TES 30.80 parity unchanged).
- **Next:** Stage 2 — FSAA file bindings + write-through.

## 2026-07-26 — File menu: disable stale Download after export toggles change

- **Why:** Toggling Include music/athlete after Share left Download pointing at the old package.
- **What shipped:** `ProgramMenu.svelte` tracks export options; Download disables until **Share .edges** runs again with current toggles.
- **Docs:** `STUDIO_CHROME.md` File ▾ + known limits.

## 2026-07-26 — Material Symbols chrome icons (`--text`, light weight)

- **Why:** Unicode rail glyphs were font-dependent; chrome icons should track Appearance **Text** and stay light/airy.
- **What shipped:**
  - **`materialSymbols.ts`** + **`MaterialSymbol.svelte`** (Apache 2.0 inline SVG) — rail: `person` / `draw` / `timer` / `assignment_turned_in`; top bar `settings`; transport `play_circle` / `pause_circle`.
  - **`--text`** theme token (Appearance Text swatch); glyph Text swatch points at `--text`; icons use `currentColor` + **`--accent` on hover**.
  - Soft default weight (~74% opacity, compact sizes); full weight on button hover.
- **Docs:** `STUDIO_CHROME.md` § Floating rail icons, `COLOR_TOKENS.md`.
- **Guarantee:** `ci_gate.py` green.

## 2026-07-26 — Floating rail icons + vertical gutter rule

- **Why:** Letter chips were opaque; timeline lost full width when the rail gutter applied to every pane.
- **What shipped:** Rail glyphs ⛸ ✎ ⏲ ✦; gutter bump only when an expanded pane **vertically overlaps** the icon column (timeline / lower bands stay full width).
- **Guarantee:** `float-pane-rail-test.ts` green.

## 2026-07-26 — Floating pane icon rail + studio keyboard shortcuts

- **Why:** Floating minimize left wide header strips that overlapped other panes; coaches needed faster transport/path/layout controls without hunting the top bar.
- **What shipped:**
  - **Icon rail (floating only)** — minimize collapses a pane to a fixed left-edge icon (C/D/T/P); click restores previous rect (`floatRects` in `dock.v1`). Rail hidden when all panes expanded.
  - **Rail gutter** — when rail active, expanded panes and context menus bump right (~60px) so nothing sits under the icon column.
  - **Keyboard shortcuts** — ⌘⇧F Fixed/Floating; Space play/pause (yield to Space+drag pan); P path draw; , / . playhead ±1 beat; R hold ripple; catalog in Settings → Studio. `docs/STUDIO_SHORTCUTS.md` backlog for snap/grid/focus/⌘K.
- **Tests:** `float-pane-rail-test.ts`, `menu-position-test.ts`, `keyboard-shortcuts-test.ts`; `beat-map-tier1-test.ts` nudge helper.
- **Docs:** `STUDIO_CHROME.md`, `STUDIO_SHORTCUTS.md`, `SETTINGS_SURFACE.md`.
- **Guarantee:** `ci_gate.py` green.
- **Next:** Icon glyphs vs symbols; rail keyboard expand.

## 2026-07-25 — Glyph swatch wiring + turn detail tooltips

- **Why:** Settings → Glyphs color dropdowns showed black for Text, Neutral, and Blade; Design → Steps → Detail turn chips lacked the handbook tooltip text the Steps sub-tab already had.
- **What shipped:**
  - **Glyph swatches** — Neutral → `--accent-slate` (Appearance Neutral picker); Blade → `--path` (new theme alias for blade path anchor); `GlyphSwatchSelect` color chip on glyph color dropdowns via `glyphSwatchCssVar()`.
  - **Turn tooltips** — `detailOptionTooltip()` on Detail chips (`name — notes — counts toward StSq level` when applicable); `turn-display-test.ts` in CI.
- **Guarantee:** `ci_gate.py` green.
- **Note:** Text swatch is intentionally near-black — it tracks the ink anchor (`#1c1c1e`), same as Appearance → Text.

## 2026-07-25 — Timeline lane visibility + clip label density

- **Why:** More vertical space for authoring lanes; expression clips wasted horizontal space on short labels.
- **What shipped:**
  - Config → Timeline → **Timeline Lanes** — Show Chapters, Show Notes (default on), Minimize music lane.
  - Clip labels — left-aligned in draggable clips, tighter padding (`0 2px` / `6px` handle gutters), resize edges `6px`, fit threshold `6px`.
- **Docs:** `STUDIO_CHROME.md`, `progress.md`.
- **Guarantee:** `ci_gate.py` green.

## 2026-07-25 — Timeline ripple header, lane ids, clear-path gate

- **Why:** Ripple belonged in pane chrome (not the ruler row); timeline lane ids didn't match labels; expression clips landed on the wrong lane; clear path fights auto-connect.
- **What shipped:**
  - **Ripple** — `TimelineRippleToggle` in Timeline pane header (`headerStart` on `FloatingPane`); same pref as Personalization; ruler row zoom only.
  - **Lane ids** — `notes` = Notes (annotations), `expression` = Expression (choreo/pose/theatrical); theme + `TRACK_LANES` rebuilt (`--track-notes`, `--track-expression`).
  - **Clear path** — disabled in rink menu + Design **Delete path** when auto-connect is on; Personalization footnote explains (paragraph breaks).
  - **Prefs label** — **Ripple - Shift later elements when moving an earlier one**.
- **Docs:** `STUDIO_CHROME.md`, `COLOR_TOKENS.md`, `PATH_AUTHORING.md`, `theme-baseline.json`.
- **Guarantee:** `ci_gate.py` green.
- **Open:** manual clear path when auto-connect off still best-effort.

## 2026-07-25 — Path/timeline follow-up fixes

- **Why:** Daughter-session polish — clear-path behavior, ripple not firing, combo Euler false positive, expression lane placement.
- **What shipped:**
  - **Clear path** — respects `autoPathOnPlacement` (off = path stays cleared; on = neighbors re-connect like staging).
  - **Ripple timeline** — decoupled from `silent` moves; timeline drags ripple again; glide refit uses `suppressRipple`.
  - **Context menu** — **Edit path…** (was Edit points).
  - **Expression lane** — choreo/pose clips moved off Movement lane; draggable in Expression lane.
  - **Jump combos** — `1Eu` connector legs no longer trigger false “needs connector” block.
- **Guarantee:** `uv run python scripts/ci_gate.py` + `npm run check` passed.
- **Open:** Coach notes (annotations) do not ripple yet — only program events.

## 2026-07-25 — Design menu & path follow-ups

- **Why:** Polish from same daughter session — button colors, path semantics, jump defaults, refit timing, ripple edits, tab disarm.
- **What shipped:**
  - **Design button colors** — Stage/Delete use Studio UI success/error tokens via `.inline-btn.btn-affirm` / `.btn-error-outline` compounds.
  - **Jump builder** — default **1** rotation; stepper min 1 (no null/0 in UI).
  - **Target › Anchor fix** — `resolvePathDrawRoles`: target is always timeline-newest; `armedEventId` separate from path storage owner.
  - **Tail glide refit** — `tryAutoRefitMovementTail` after auto-path placement, ghost commit, path save, and tail rink drag (latest element only).
  - **Ripple timeline moves** — `rippleTimelineMoves` pref (default **on**); shifts later events when an earlier one moves.
  - **Path draw tab switch** — changing Design tab disarms path draw (auto-save when pref on); bar shows brief **Path autosaved**.
- **Guarantee:** `uv run python scripts/ci_gate.py` + `npm run check` passed (~121 steps).
- **Next:** Daughter rink pass on ripple + refit together.

## 2026-07-25 — Timeline & path UX (daughter session)

- **Why:** Real coaching session with daughter surfaced staging, pathing, and timeline-friction pain.
- **What shipped:**
  - **Pane-aware staging** — new elements land at unobscured rink center (`rinkViewport.ts`); docked canvas cell + floating pane occlusion; spiral to nearest free slot.
  - **Path draw labels** — HUD/rink use **Target › Anchor**; predecessor hint line when drawing fresh.
  - **Path authoring prefs** (Personalization → Path authoring; all default **on**): auto-connect on staging, auto-save on disarm, glide refit after path save.
  - Auto-refit moves **only the path target**; warns/blocks on overlap per existing `blockPathTimeOverlap`.
- **Guarantee:** `uv run python scripts/ci_gate.py` passed (~119 steps incl. rink-viewport, auto-path, path-glide-refit tests).
- **Next:** Live rink pass with daughter to confirm staging center feels right in both docked + floating layouts.

## 2026-07-25 — WP-G7 R2a rule rows + duration scope

**What shipped** — `ruleRegistry.ts`, `CustomProfileRuleRow.svelte`, `duration.total` evaluator (TS +
Python, `graceSec`), Settings **Rules** section (+ Duration / spin / element type rows). Jump grids
unchanged.

**Result** — custom profile tests pass.

**Next** — R2b spin shortcuts; R3 WHEN.

## 2026-07-25 — Custom profile sentence grammar locked (doc)

**What** — Locked builder model in `CUSTOM_PROFILE_RULE_BUILDER.md`: sentence grammar (`[WHEN?] [Effect] [Subject] [Target] [Value·grace]`), four registries, two-tier UI
(shortcuts + rule rows), WHEN as R3. `COMPLIANCE_PLAN.md` §3.2 updated — Profiles inspector vs Custom
builder share dimension axes.

**Next** — R2b spin shortcuts (doc §12).

## 2026-07-25 — Bug sprint: legacy migration season / ruleset drift

**Why** — Opening format `0.2` programs with a pinned `ruleset.id` (e.g. 2025-26) but no
`competition` block stamped the current default season (`2026-27`) and auto mode replaced the
pinned ISU profile on migrate.

**What shipped**
- **`legacyCompetitionDefaultsPatch()`** — infers season (and category/gender when missing) from
  pinned profile data or id/SOV ref; stamps **`ruleset.mode: manual`** for legacy pins so auto-sync
  cannot swap the profile id
- **`inferSeasonFromProfileRef()`** — shared `YYYY-YY` parse for profile and SOV ids
- **Tests** — `format-normalize-test` (junior ladies SP fixture); `ruleset-resolver-test` legacy path

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — Handoff gaps (Share `includeAthlete`, ghost `meta.athleteId`); custom profile library sync
(policy decision).

## 2026-07-25 — Bug sprint: version restore, beat map, undo placement, collapsibles

**Why** — Audit bug pass: version restore left audio out of sync with program; beat-map row delete
corrupted steppers; placement ghost survived undo; custom-profile collapsibles snapped shut when the
last rule was removed.

**What shipped**
- **`restoreProgramVersion`** — rebuilds `LoadedPackage`, re-resolves audio from cache, runs package
  load effects (same spine as `setPackage`); strips placeholder blob when restored version has no
  `audioRef`
- **`MusicBeatPanel`** — stable `_rowId` keys on beat-map draft rows (not array index)
- **`studioSession` undo/redo** — `clearPlacement()` so armed placement ghost does not survive history
- **`SettingsCollapsibleSection`** — re-sync `defaultExpanded` only when `resetKey` changes (profile
  switch), not when rule counts change
- **Tests** — `document-restore-version-test.ts`; `studio-session-test` placement-ghost case; CI gate

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — Custom profile library ↔ program sync; handoff gaps (`includeAthlete` default, ghost `meta.athleteId`).

## 2026-07-25 — Project state documentation pass + path draw / clear-program hardening

**Why** — `progress.md` had Current Goal buried at line 748 with duplicate backlog and ~1,560 lines of
archived journal inline; several plan docs still showed WP-G as planned and store refactor as Phase 1.
Uncommitted work (path draw edit guards, clear-program dialog) needed journal coverage.

**What shipped (docs)**
- **`progress.md`** — North Star + Current Goal + verification + active workstreams at top; merged
  backlog; pre-2026-07-22 entries → `docs/progress_archive/progress-pre-2026-07-22.md`
- **`docs/PLAN.md`**, **`docs/EDGES_CONFIG_SURFACE_PLAN.md`**, **`docs/STORE_REFACTOR.md`**,
  **`docs/ARCHITECTURE.md`**, **`docs/RUNTIME.md`**, **`docs/COMPLIANCE_PLAN.md`** — status refresh
- **`docs/STUDIO_CHROME.md`**, **`docs/DESIGN_CONTROLS.md`** — Config tab → Settings → Layout
- **`.cursor/rules/project.mdc`** — store facade shipped note

**What shipped (code, uncommitted at doc pass)**
- **Path draw** — auto edit mode when path exists; empty fresh-save no-op; HUD save gating; tests extended
- **Clear program** — `ConfirmDialog` + optional discard undo/versions (`discardProgramRecovery`)
- **`clearProgram()`** — also clears chapter filter; athlete pack profile wins over stale localStorage

**Result** — `uv run python scripts/ci_gate.py` passes; documentation reflects shipped WP-A–G + R0+R1; journal structure fixed for cold-start agents.

**Next** — Commit code fixes + run `ci_gate.py`; R2 spin builder or Rinkside per priority.

## 2026-07-25 — UI grammar pass 1, bug fixes, context form module

**Why** — Deep audit found fragmented form layouts, CI red on beat detection types, `clearProgram`
leaving annotations, and Music grid still on raw number inputs. Context form migration initially broke
`DecimalStepper` layout (descendant input rule).

**What shipped**
- **`contextForm.css`** — canonical Context pane layout tokens; migrated Athlete profile, level,
  path/roster, Program settings panels
- **`.inline-btn`** centralized in `app.css`; removed duplicate blocks from Design components
- **`SettingsCollapsibleSection`** — settings-tier collapsible; Compliance custom mode + duration overrides
- **`MusicBeatPanel`** — all numeric fields → `DecimalStepper`; save uses `snapDecimal`
- **Bugs** — `clearProgram()` clears `annotations`; `beatDetect.ts` typecheck fix; stepper CSS scoped to
  direct-child inputs only
- **Docs** — `DESIGN_CONTROLS.md` pane layout library + collapsible matrix (Roster accordion = sub-section
  canonical); dead `.settings-pair-grid` removed; `CUSTOM_PROFILE_RULE_BUILDER.md` R2 spin notes
- **CI** — `event-store-test` asserts annotations cleared; `ci_gate.py` green

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — Real bug pass (agents); `ThemeAppearanceSection` layout dedup; R2 or Rinkside per priority.

## 2026-07-24 — Protocol polish, consent UX, Glass defaults

**Why** — Protocol chrome read broken (table headers, ruleset strip tint); consent sat in a nested pane
with warn-colored revoke; Glass/Smoked Glass blur/fill defaults no longer matched signed-off look.

**What shipped**
- **Protocol** — table headers match Context form labels (9px sentence case, flat `--surface-pane-faint`);
  ruleset strip is meta footnote (`Rules` + profile id + `(auto)`), bar uses pane surface (no second glass
  layer)
- **Context → Athlete** — personalization consent in `CollapsibleSection` (no nested pane); **Revoke
  consent** uses `btn-error-outline` + vertical spacing; identity gate copy → “granted above”
- **Glass (light)** — blur **4px**, pane fill **0**, saturation **2** (max)
- **Smoked Glass (dark)** — blur **20px** (fill unchanged)
- **Docs / CI** — `GLASS_THEME.md` locked table; `liquid-glass-test` + `showcase-presets-test` lock hashes

**Result** — `liquid-glass-test`, `showcase-presets-test` pass.

**Next** — Visual sign-off on Glass/Smoked Glass at new defaults; manual MATERIAL_ACCEPTANCE if needed.

## 2026-07-24 — WP-G7 R0+R1 custom profile rule engine + jump builder

**Why** — Fixed chip kinds do not scale; coaches need dimension-scoped rules and a jump picker that
matches how they think (mandatory + block on the roster grid).

**R0 — engine**
- Schema v2 (`CustomProfileRule`, `oneOf` v1/v2), evaluator registry, v1 migration, TS + Python parity
- `customProfile/` evaluators; `complianceHelpers.ts`; CI tests + v2 gold fixtures

**R1 — jumps UI**
- **Mandatory** + **Block** grids (`JumpComplianceGrid.svelte`) — collapsible sections; row-tier bulk
  toggle on block only; Euler excluded
- `customProfileEditor.ts`, `jumpRuleGrid.ts`, `ruleTemplates.ts` (other rules only)
- Program axis confirm → `ConfirmDialog` (portal, no scrim); new profiles `schemaVersion: 2`

**Result** — `custom-profiles-test`, `custom-profile-rules-test`, `custom-profile-migrate-test`, Python
parity test pass.

**Next** — R2 (spin / StSq / duration builders); G4b when path resumes.

## 2026-07-24 — WP-G2–G6 coach custom profiles + delete confirm + rule builder plan

**Why** — After G4 profile review (first slice), coaches needed library CRUD, Program attachment, Protocol
grouping, and one more constraint kind — without waiting on G4b gold fixtures. Fixed chip kinds are a
bootstrap; flexible rule builder is the follow-on.

**G4b deferred** — remaining 22 gold fixtures; JL SP real sign-off; Program tab pending badge when base
profile unsigned; category/gender filters on profile list.

**What shipped**
- **G3 Settings → Compliance → Custom** — template library CRUD, chip constraint editor, apply to open program;
  `customProfiles.ts`, `constraintKinds.ts`, `ComplianceCustomMode.svelte`
- **G2 Program tab** — Custom profile row (`None` + library pick); confirm before axis change when attached;
  link to Settings Compliance
- **G5 Protocol** — ruleset strip (Base ISU + Custom label); findings grouped by `source`; footnotes to
  Program / Settings; optimizer notes prefixed for custom profile violations
- **G6** — `jump.maxRevolution` (TS + Python + schema + `overlay.max-triple.json` fixture)
- **ConfirmDialog** — in-app delete confirm for custom profiles (replaces `window.confirm`)
- **`docs/CUSTOM_PROFILE_RULE_BUILDER.md`** — formal plan for dimension-scoped rules (R0–R5); pointer in
  `COMPLIANCE_PLAN.md`
- **CI** — `custom-profiles-test.ts`; extended overlay tests

**Result** — `ci_gate.py` passes except pre-existing `beatDetect.ts` typecheck; production build OK.

**Next** — Rule builder **R0** (schema v2 + jump evaluators + v1 migration); Program axis confirm →
`ConfirmDialog`; G4b when maintainer path resumes.

## 2026-07-24 — Tier-1 beat detection (library + fallback)

**Why** — Suggest beats needed first-beat alignment and tempo changes; single global BPM was not enough
for snap/grid trust on real cuts.

**What shipped**
- **`beatOffsetSec`** — first `beatMap` row; schema + `beatMap.ts` / `music_beat_map.py` parity
- **`web-audio-beat-detector`** — `guess` (BPM + offset) + windowed `analyze` → `beatMapFit.ts` segments
- **Fallback** — legacy onset-median heuristic when the library is unavailable or throws
- **Music grid** — **Beat 0 (s)** on first row; waveform beat grid respects offset
- **Beats** timeline chip uses UI accent when active (not coral)
- **CI** — `beat-map-tier1-test.ts`; Tier 2/3 deferred in `MUSIC_PLAN.md`

**Result** — Suggest beats produces offset + multi-segment map on typical cuts; degrades to prior
single-BPM behavior without breaking.

**Next** — Manual smoke on local MP3; Tier 2 when grid UX needs it.

## 2026-07-24 — WP-G4 profile review inspector (first slice)

**Why** — Maintainer sign-off is the current priority over coach custom-profile UI.

**What shipped**
- **Settings → Compliance → Profiles** — master–detail browser for all 24 bundled profiles; filters; dimension tabs
- **Gold fixtures** — `checkCompliance` for JL SP 2025-26 / 2026-27 (legal + adversarial)
- **Sign-off** — localStorage + Export JSON for `data/profiles/` commit
- **`profile-review-test.ts`** in CI

**Next** — gold fixtures for more profiles; Program tab pending badge; G3/G2 deferred.

## 2026-07-24 — Compliance plan: custom profile terminology

**Why** — “Overlay” implied a separate surface; coach model is **custom compliance profile** (partial
rules) stacking on ISU base — same checker, not a second system.

**What changed (docs)**
- **`COMPLIANCE_PLAN.md`**, **`SETTINGS_SURFACE.md`**, plan — coach-facing “custom profile”; Program =
  third row in Requirements block (pick only); full editor in Settings → My custom profiles
- G1 code unchanged (`ruleset.overlay` retained for R7)

**Next** — G2 + G3 per revised plan.

## 2026-07-24 — WP-G1 custom profile checker (G1)

**Why** — Coach custom profiles need real data and engine support before any UI (Program pick, Settings
library, Protocol grouping).

**What shipped**
- **`data/schema/compliance-overlay.schema.json`** — `spin.noFeatures`, `element.forbiddenTypes`
- **Types** — `ComplianceOverlay`, `ComplianceConstraint`, `ruleset.overlay` on program; `Finding.source`
- **Checker** — overlay pass after base profile in `compliance.ts` / `compliance.py`; `spinCodeHasFeatures`
  (fly-in, change of foot, CoSp)
- **Coach prefs** — `overlayTemplates` bucket (empty default)
- **`syncDocumentRuleset`** — preserves `ruleset.overlay` on round-trip
- **CI** — overlay schema + checker tests (TS + Python); format round-trip includes overlay

**Result** — JL SP + no-spin-features overlay fails on FSSp4/CCoSp4; overlay-less programs unchanged;
`ci_gate.py` passes.

**Next** — G2 custom profile row on Program; G3 Settings library (parallel).

## 2026-07-24 — Settings surface rules + compliance plan (WP-G)

**Why** — Incremental config work (Appearance, Personalization, glyphs, …) needed a single placement
ruleset so future tabs land consistently; compliance north star (profile sign-off + coach marginal
rules on program) was only partially captured in WP-F schema work.

**What shipped**
- **`docs/SETTINGS_SURFACE.md`** — tab charter, placement decision tree, layout vocabulary, duplication policy, new-tab checklist
- **`docs/COMPLIANCE_PLAN.md`** — architecture (base profile + program overlay), constraint vocabulary phases, detailed UI layouts for Settings Compliance (Profiles \| My overlays), Program tab, Protocol
- **`docs/COMPLIANCE_ACCEPTANCE.md`** — per-profile sign-off checklist skeleton
- **`EDGES_CONFIG_SURFACE_PLAN.md`** — WP-G row; pointers to canonical docs; STUDIO_CHROME / DESIGN_CONTROLS drift fixes

**Result** — planning only; no runtime changes.

**Next** — WP-G1 (overlay schema + `spin.noFeatures`); commit pending Advanced chevron polish.

## 2026-07-24 — Appearance panel width + flex-wrap polish

**Why** — After widening the coach Appearance stack for theme chips, color swatches inherited a rigid 3×2
grid and stretched to `1fr` columns; developer gradient params lacked subsection headers and shared column
rails with other dev grids.

**What shipped**
- **Theme chips** — coach row uses full settings pane width and wraps naturally (no clip from `singleRow` +
  `overflow-x: hidden`); dev **Lab** + **Material** presets keep optional `singleRow` scroll strip
- **Color swatches** — flex-wrap flow (`swatch-flow`) with Program / Studio UI subgroup labels; fixed
  4.25rem cells; corners steppers stay `fit-content`
- **Developer gradient** — **Metal sweep** / **Iridescent** conditional subsection headers; shared 6.25rem
  label column across dev field grids
- **Docs** — `APPEARANCE_PANEL.md` coach + developer tier layout notes

**Result** — layout-only polish on top of `05f08a4`; `ci_gate.py` passes.

**Next** — Section explainers when advanced tier widens; more config menu polish.

## 2026-07-24 — Appearance panel (coach tier + developer layout)

**Why** — Settings Appearance needed a clearer coach flow (themes → colors → saved → corners) and the
advanced developer controls had confusing typography (segment toggles looked like oversized subheaders;
glass link switches stretched across the pane).

**What shipped**
- **Coach tier** — single-column stack: Themes (mode + chips) → Colors (Program + Studio UI 3×2) → Saved
  appearances → Corners; Studio UI adds Error + Links swatches (`ThemeSystemColors.error` / `.info`);
  “Good” → Success; resets moved to bottom of Advanced
- **Developer tier** — **Lab themes** (archived + WIP); glass link toggles on `SettingsFieldGrid`
  `perRow={1}` so labels align with steppers; elevation / gradient / rim / pointer axis as subsection
  headers with segment toggles below; chrome passes 3-column grid
- **`SettingsFieldGrid`** — `perRow={1}` for stacked single-pair rows
- **Docs** — `APPEARANCE_PANEL.md`; UX debt note on section explainers

**Result** — `npm run check` + `ci_gate.py` pass. Layout and swatch surface only; theme derivation unchanged.

**Next** — Section explainers when advanced tier widens; more config menu polish.

## 2026-07-24 — Chapter marker rings (structural rink coloring)

**Why** — The old temporal progress gradient on element fills was removed; coaches still need to read
program structure on the ice. Chapters are the coach-authored narrative unit and already drive timeline
focus — rings reuse the theme progress ladder without fighting playback reveal.

**What shipped**
- **`resolveEventChapterIndex()`** — overlap at element start → later chapter; gaps → nearest preceding;
  before first chapter → index 0; inactive when &lt; 2 chapters
- **Element marker rings** — outer stroke from `ringColorForProgress()` via `chapterMarkerRingMetrics()`
  (1.5× scale stroke, tight fit); element code label clears ring outer edge
- **Settings → Personalization → Chapter colors on markers** — `showChapterMarkerColors` (default on);
  order badges unchanged (`--ink` / `--ice`)
- **Tests** — `chapter-marker-colors-test.ts` in CI
- **Docs** — `CHAPTERS.md`, `COLOR_TOKENS.md`, `PLAYBACK.md`

**Result** — `uv run python scripts/ci_gate.py` passes. Playback dim/reveal layers on top unchanged.

**Next** — More config menu polish; then Rinkside scaffold (Current Goal #6).

## 2026-07-24 — Config surface reorg (personalization + athlete path/roster)

**Why** — Settings Personalization had mixed concerns (athlete planning defaults + studio rink toggles) and
Path & roster belonged on the Athlete pane where coaches set level and repertoire. Glide preset still
exposed legacy age-group tiers misaligned with the three-axis level model.

**What shipped**
- **Settings → Personalization** — timeline glide-overlap blocking; rink path markers + element numbering;
  coverage heatmap toggle + stretch floor steppers (`settings-control-grid` layout)
- **Settings → Studio** — slimmed to section reset + pointer to Personalization (studio prefs reset still
  clears all four rink/timeline toggles)
- **Athlete pane → Path & roster** — new `AthletePathRosterPanel.svelte`: glide preset (From athlete level /
  ISU-linked label / Custom), speed stepper, new element default success rate; flat grid matching profile
  fields (no nested card)
- **Glide preset alignment** — legacy age-group dropdown options removed; ISU category wins over stale named
  presets in `resolveGlideSpeedMps`; changing ISU category resets glide to auto unless Custom
- **Rink overlays** — `showPathDirectionMarkers` + `showElementNumbering` on `studioConfig`;
  `pathDirectionMarkers.ts` (chevrons every 3 m); numbered markers in `ProgramMap.svelte`
- **Tests** — `age-groups-resolver-test.ts` asserts ISU category beats legacy glide preset

**Result** — `npm run check` + `uv run python scripts/ci_gate.py` pass.

**Next** — More config menu polish; then Rinkside scaffold (Current Goal #6).

## 2026-07-24 — WP-F requirements schema (profile validation)

**Why** — Profiles declared a `$schema` URL but nothing in-repo enforced shape; adding federation profiles
without validation risks silent checker drift.

**What shipped**
- **`data/schema/requirements.schema.json`** — documents every dimension `compliance.ts` /
  `compliance.py` consume today; `requiredElements` / `wellBalanced` marked human-readable only
- **Profile metadata** — `version` (semver) + `status` (`official` \| `community` \| `derived` \| `local`)
  + `source` on all 24 bundled profiles; `RequirementsProfile` TS type aligned
- **CI validation** — `validate_requirements_profiles.py` (jsonschema) wired through `validate_manifest`;
  `requirements-profile-schema-test.ts` checks registry load + metadata
- **Build scripts** — `build_profiles_pack.py` / `build_novice_profiles_pack.py` emit version/status on regen
- **Settings → Compliance** — placeholder notes schema validation; Stage 2 editor still deferred

**Result** — `uv run python scripts/ci_gate.py` passes. New rule *dimensions* still need engine changes in
both Python and TypeScript (unchanged constraint).

**Next** — Rinkside scaffold (Current Goal #6).

## 2026-07-24 — WP-E glyphs (registry + prefs + Settings)

**Why** — Rink marker shapes/colors were hardcoded in `ProgramMap.svelte`; coaches need optional per-type
tweaks (and global display controls) without forking render code.

**What shipped**
- **`glyphRegistry.ts`** — canonical per-type specs (`shape` + optional unicode `symbol` + theme swatch
  colors); `resolveGlyphSpec()` merges sparse coach overrides; legacy `glyphChar`/`color` prefs migrate
  on load
- **`glyphShapeGeometry.ts`** + **`RinkGlyphMarker.svelte`** — single data-driven SVG renderer (circle,
  square, triangle, diamond, star, pentagon, hexagon; borderless filled shapes); `ProgramMap` hardcoded
  branches removed
- **`glyphPrefs.ts`** — coach-local prefs in `coachPrefs.v1`: per-type overrides, global **marker size**
  (0.75×–2.00×, 0.05 step, default 1.25×), **outline** (none or theme swatch), **glow** toggle; boot init
  in `main.ts`; section reset wired
- **Settings → Glyphs** — global bar (size stepper, outline dropdown, glow toggle) + per-type table
  (`Shape | Shape color || Symbol | Symbol color`) with ice-preview thumbnails; colors track Appearance
  swatches, not hardcoded semantic hues
- **Tests** — `glyph-registry-test.ts` in CI; prefs reset path extended in
  `preferences-coach-prefs-test.ts`
- **Docs** — `STUDIO_CHROME.md`, `DESIGN_STUDIO.md`, `EDGES_CONFIG_SURFACE_PLAN.md` updated for WP-E

**Result** — `uv run python scripts/ci_gate.py` passes. Rink-only for v1 (timeline labels unchanged).

**Next** — WP-F (compliance schema) or Rinkside scaffold (Current Goal #6).

## 2026-07-24 — WP-D complete (timeline resize + per-element defaults)

**Why** — Duration work needed three finishing pieces: trim/extend clips on the timeline, finer default
granularity than kind buckets, and a settings UI coaches can ignore until they need it.

**What shipped**
- **D4 — Timeline clip-edge resize** — `resizeEventTime()`; `.clip-edge` handles on draggable clips
  (elements, steps, theatrical); same placement validation + snap-to-beat as move
- **Per-element code defaults** — sparse `elementDurations` map in `coachPrefs.v1`; resolver checks code
  before kind fallback; placement passes `elementCode`
- **Settings → Timeline** — collapsed “Per-element overrides”: pick **Jumps / Spins / Sequences**, then
  code, then duration; edit/remove saved overrides; reset clears with Timeline section
- **Tests** — `event-store-test.ts` (resize), `duration-defaults-test.ts` (per-code), prefs reset path

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — WP-E (glyphs) or WP-F (compliance schema).

## 2026-07-24 — WP-D D1–D3 (duration resolver + coach defaults)

**Why** — Ten+ duplicate duration fallbacks (including timeline elements at 1.2s vs runtime 1.6s);
coaches need local defaults for new placements without rewriting existing clips.

**What shipped**
- **`durationDefaults.ts`** — `defaultDurationSec`, `eventDurationSec`, `defaultDurationForPlacement`,
  container/movement helpers; canonical table locked in plan
- **Coach prefs** — `durations` bucket in `coachPrefs.v1`; Settings → Timeline default steppers
- **D2** — Placement paths materialize explicit `durationSec` via resolver; timeline read path uses
  `eventDurationSec` (fixes element lane 1.2 bug)
- **Test** — `duration-defaults-test.ts` in CI gate

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — WP-D D4 (timeline clip-edge resize), or WP-F compliance schema.

## 2026-07-24 — WP-B B3–B4 (preferences seam complete)

**Why** — Settings section resets and storage keys were scattered; dock/pane geometry and athlete profile
needed the same seam as `studioConfig`.

**What shipped**
- **B3** — Per-section reset for Studio, Timeline, Layout, Appearance, and Personalization (athlete
  planning defaults); disabled reset buttons when already at defaults
- **B4** — `layoutPrefs.ts` (dock + floating pane keys), `athletePrefs.ts` (profile key); geometry reset
  routed through `resetLayoutGeometryPreferences()`
- **Registry** — dock layout, pane layout, theme, athlete planning entries
- **Test** — `preferences-coach-prefs-test.ts` covers studio/timeline/layout/athlete reset paths
- **Chrome** — top-bar Settings control uses Unicode **⚙** (U+2699), not an SVG icon

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — WP-D durations (coach defaults + materialize on placement), or WP-F compliance schema.

## 2026-07-24 — Settings overlay layout polish

**Why** — Dense settings rows were stretching across the pane (`1fr` canyon); dev appearance controls needed
aligned multi-column rails without one control per row.

**What shipped**
- **`SettingsFieldGrid` / `SettingsField` / `SettingsFieldRow`** — fit-content grid, 2–4 label+control pairs
  per row on shared column lines
- **Shell** — fixed `85vh` height, centered macOS-style chrome, Settings-only `12px` blur floor
- **Advanced appearance** — Glass 3-up, Chrome 4-up; segment rows full-width; removed `.settings-dense-grid`

**Result** — `npm run check` + `uv run python scripts/ci_gate.py` pass.

**Next** — WP-B B3–B4 (dock/layout/theme in preferences seam), or WP-D durations.

## 2026-07-24 — WP-C C3–C5 (Config → Settings migration complete)

**Why** — Config tab was overloaded; plan locked Settings as the home for coach prefs and consent on
Athlete tab.

**What shipped**
- **C3** — Eight Settings tabs wired (Personalization, Timeline, Studio, Layout, Appearance, Data,
  Compliance/Glyphs placeholders); all former Config controls ported
- **C4** — `AthleteConsentSection` on Athlete tab; Config tab removed from `AthletePane`
- **C5** — Beat grid / snap removed from Music overlay; Layout tab documents pane mode + reset buttons;
  `App.svelte` listens for layout geometry reset

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — WP-B B3–B4 (wrap dock/layout/theme in preferences seam), or WP-D durations, or WP-F compliance schema.

## 2026-07-24 — WP-C C2 + WP-B B1–B2 (settings primitives + preferences seam)

**Why** — Settings needs reusable row/section grammar before porting Config; coach prefs need a
versioned bucket and scope registry before durations/glyphs land.

**What shipped**
- **C2** — `SettingsSection`, `SettingsRow`, `SettingsToggleRow`, `settingsForm.css`; Studio tab
  with path-overlap, snap-to-beat, heatmap toggles + section reset
- **B1–B2** — `preferences/` module; `coachPrefs.v1` bucket; `studioConfig` migration from `prefs.v2`
- **Test** — `preferences-coach-prefs-test.ts` in CI gate

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — WP-C C3: port remaining Config controls; consent → Athlete tab; remove Config tab.

## 2026-07-24 — Glass / Smoked Glass locked

**Why** — Light Glass signed off; effects were invisible until shell dataset synced on mount; coach pair split from single preset.

**What shipped**
- **Split** — `glass` (light) + `smoked-glass` (dark); mode toggle pairs them
- **Light material** — prismatic edge, bevel shade, glow elevation (`glowStrength: 0`), vibrancy blur 40
- **Shell fix** — `syncStudioMaterialShell` + `studioMaterialShellMount` on `.studio-root` / `.studio`
- **Docs** — `docs/GLASS_THEME.md`; `MATERIAL_ACCEPTANCE` sign-off; CI lock hashes in `liquid-glass-test.ts`

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — Optional light iridescent pass (pointer sheen) if product wants more edge drama later.

## 2026-07-24 — Config surface WP-C stage C1 (settings shell stub)

**Why** — Settings overlay is the home for migrated Config controls; validate chrome (gear, focus trap,
z-index above dock) before moving any prefs.

**What shipped**
- **`settingsShell.ts`** — open/tab state + eight-tab registry (placeholders)
- **`SettingsShell.svelte`** — macOS-style left nav + detail pane; Escape / backdrop / Done to close
- **`focusTrapAction.ts`** — Tab containment
- **Top bar gear** + **⌘,** shortcut; panes stay mounted under overlay
- **Test** — `settings-shell-test.ts` in CI gate

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — WP-C C2 primitives, or WP-B preferences seam (sequential per plan).

## 2026-07-23 — Config surface WP-A stage 2 (recapture UX)

**Why** — Coaches can change athlete glide speed without knowing the open program still uses the old
captured value; explicit recapture was planned in A2.

**What shipped**
- **Athlete tab** — warning strip when profile speed ≠ program `meta.designInputs.speedMps`; button
  “Use athlete speed (X.X m/s)” recaptures + refreshes ice-coverage snapshot
- **Config tab** — glide-speed footnote when mismatched, points to Athlete recapture
- **Test** — recapture path added to `design-input-speed-test.ts`

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — WP-B preferences seam, WP-C settings shell stub, or WP-F schema skeleton (per plan).

## 2026-07-23 — Config surface WP-A stage 1 (design speed on document)

**Why** — Glide speed lived in the athlete profile (`localStorage`), so the same `.edges` file produced
different path times, placement warnings, and ice-coverage analytics on different machines — a faithful-
transmission bug independent of the Settings UI work.

**What shipped (WP-A stage A1)**
- **`meta.designInputs`** on `ProgramDocument` — extensible block; v1 captures `speedMps` (+ optional
  `capturedAtUtc`, `sourceAthleteId`)
- **`designInputs.ts`** — `resolveDocumentDesignSpeedMps`, `programDesignSpeedMps` store, capture on
  new program, `recaptureProgramDesignInputs()` (mutation only; UI pending)
- **Consumers** — path timing, placement, ice coverage, playback, timeline, rink components read
  document speed; athlete profile speed remains for profile editing only
- **Legacy programs** — absent `designInputs` → 5.5 m/s fallback; no silent rewrite on load
- **Test** — `design-input-speed-test.ts` in CI gate

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — WP-A stage A2: recapture banner on Athlete tab; then WP-F schema skeleton or WP-C shell stub
(per `docs/EDGES_CONFIG_SURFACE_PLAN.md`).

## 2026-07-23 — Config surface plan locked

**Why** — Composer config audit surfaced a faithful-transmission bug (glide speed coach-local) and a
large Settings/refactor scope; needed one plan file with decisions and per-stage tracking.

**What shipped**
- **`docs/EDGES_CONFIG_SURFACE_PLAN.md`** — work-packages WP-A–F, planning-session decisions (gear
  entry, glyph rink-only, duration materialize-on-placement, per-section reset, etc.), stage tables,
  harness notes for cold-start agents

**Next** — Execute WP-A (in progress); WP-B ∥ WP-C ∥ WP-F in parallel after A2.

## 2026-07-23 — Glass rename + light materiality

**Why** — Coach chip should read **Glass**; light mode looked like flat white panels (white lens wash invisible on void).

**What shipped**
- **Rename** — `smoked-glass` → `glass` (label **Glass**); legacy redirect + stored `presetId` migration
- **Light material** — translucent body (0.03), blur 36, saturation 1.52, stronger edge rim
- **Light lens** — cool-frost gradient wash + bottom shade; side falloff in blue-grey; full-opacity `normal` blend
- **Bevel** — `--material-pane-inset-highlight` wired on panes (top crown + bottom lip); stronger docked corner rim
- **Backdrop** — vibrancy via saturation/blur, not opaque fill

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — Visual sign-off on Glass light (docked); iterate from screenshot if needed.

## 2026-07-23 — Smoked Glass light liquid glass pass

**Why** — Dark Smoked Glass signed off; light mode read flat/washed (thin body, weak frost/lens vs void).

**What shipped**
- **Light material bundle** — pane body 0.042, blur 28, saturation 1.38, veil 0.09, edge rim 0.34
- **Pipeline (light)** — stronger pane lens wash/crown; lifted backdrop (`brightness(1.05) contrast(1.02)`); docked frost parity; exterior rim hairline bump
- **Tests** — `liquid-glass-test`, `showcase-presets-test` light assertions

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — Visual sign-off on light Smoked Glass (docked + floating); tune from screenshots if needed.

## 2026-07-23 — Smoked Glass shipping + liquid glass polish

**Why** — Visual sign-off on Smoked Glass; coach-facing theme promotion; timeline/rink tuning separate from pane glass.

**What shipped**
- **Smoked Glass → `tier: shipping`** — 8 light / 8 dark coach chips; WIP dev path removed
- **Liquid glass** — unified pane lens; `:global()` fix in `materialShell.css` (rules now apply in production CSS)
- **Timeline** — flat data plane under liquid glass (lens off, frost shell matches sibling panes)
- **Rink glow** — `rinkGlowStrength` on `chromaDerive`; Smoked Glass preset at 0
- **Docs/tests** — `APPEARANCE_PANEL`, `MATERIAL_ACCEPTANCE`, `theme-catalog-test`, `showcase-presets-test`

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — Glass light mode material pass.

## 2026-07-23 — Quicksilver shipping + Smoked Glass lens/bevel

**Why** — Quicksilver is a shipped dark-mode theme (not archived lab); Smoked Glass needs visible lens + docked exterior bevel.

**What shipped**
- **Quicksilver** — `tier: shipping`, `modes: ['dark']`; coach Themes chip when Dark active (7 dark chips)
- **Smoked Glass** — header/body opacity split (body ~0.14, header ~0.38 dark); docked exterior-corner inset bevel on `dock-corners-*` panes
- **Fixed dock** — Design pane no longer rounds interior Context joint

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — Smoked Glass visual sign-off for WIP → shipping promotion.

## 2026-07-23 — Theme catalog v1 + liquid glass foundation

**Why** — Codify shipping themes, simplify coach Appearance UI, and give Smoked Glass a real liquid-glass material path (not blur-on-grey).

**What shipped**
- **`themeCatalog.ts`** — `tier` + `modes` on presets; `coachThemePresets()` / `devWipPresets()`; ember → lavender legacy redirect
- **9 shipping themes** — 7 light chips / 7 dark chips (Quicksilver + Nocturne dark-only; Lavender + Lume Slate light-only)
- **Appearance UI** — single Themes row + collapsible **Advanced** (swatches, saved looks, corners, reset, theme developer)
- **WIP dev chips** — Aurora, Smoked Glass, Tangerine (`allowWip` apply path)
- **Phase 2 material** — `liquidGlass` gradient strategy; dual-edge rim/specular on pane body; `--material-pane-inset-highlight` bevel token; Smoked Glass bundles wired
- **Tests** — `theme-catalog-test.ts`, `liquid-glass-test.ts`; CI gate wired

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — Manual MATERIAL_ACCEPTANCE pass on Smoked Glass (docked + floating); Smoked Glass promotion gate.

## 2026-07-23 — Docked pane layout shipped (default studio shell)

**Why** — Choreographers need a flush video-editor grid by default, with quick collapse, persisted splits, and an obvious path back to floating panes.

**What shipped**
- **`dockLayout.ts`** — ratio splits, minimize map, `floatHeights`; `edges.studio.dock.v1`; `dock-layout-test.ts` + CI gate
- **`DockStudioShell` / `DockSplitter`** — CSS grid, rink in center cell, four overlay splitters
- **`FloatingPane`** — docked + floating minimize; directional chevrons; 34px vertical side strips (Context/Protocol)
- **`PaneLayoutSegmentControl`** — top bar **Fixed \| Floating** (paired with Short \| Free)
- **`setPaneLayoutMode()`** — shared by header + Config; `dockPanesManual` / `floatPanesManual` for auto-layout overrides
- **Polish** — Protocol splitter direction; expand double-toggle fix; side-strip rotation scoped to minimized only (Context title no longer upside-down on re-expand)

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — Manual acceptance per `STUDIO_CHROME.md` dock section; Phase A pane density `@container` recipes.

## 2026-07-23 — Overlay material parity + chrome token sweep

**Why** — Overlay menus used pane-body opacity (invisible on Ice), nested `backdrop-filter` killed blur on
dropdowns inside panes, Music ▾ clipped/scrub-stole clicks, and scattered hardcoded radii / legacy
`--glass-*` lingered on panes.

**What shipped**
- **`materialPipeline`** — `--material-overlay-bg` / `--material-overlay-bg-strong` derived from pane
  glass (multiplier + increment + readability floor); `--material-overlay-blur` = `max(4px, pane blur)` 1:1
- **`.overlay-shell`** — global shell; dropdown variant uses stronger fill token
- **`MenuButton`** — portaled to `document.body` (`portalAction.ts`), fixed position, pointer isolation;
  Program/Edit/Music triggers on `--control-radius`
- **`FloatingPane`** — `overflow: visible` on shell for header dropdowns; pane glass → `--material-pane-*`
- **Surfaces aligned** — `MusicBeatPanel`, `VersionHistoryPanel`, context menus, dialogs; chrome controls
  (undo/redo, transport, welcome CTAs); `BuilderPane` / `RosterSuccessRateMenu` / `ExpressionBuilder`
  semantic tokens; `PathDrawHud` anchor pills
- **Docs** — `DESIGN_CONTROLS.md` overlay blur + portal note

**Also in tree** — optimizer roster gating (`isKnownRosterCode`), advisor sort/confidence labels.

**Result** — `uv run python scripts/ci_gate.py` passes.

**Next** — **`FloatingPane` `dock="bottom"`** — CSS exists, no caller yet; wire timeline dock layout.

## 2026-07-22 — Logo effort parked

**Why** — Multiple agent passes on a single-stroke cubic-Bézier “Edges” wordmark did not reach
legibility at 48px (scribble / script-font failure mode). Stefan is pursuing a **separate
handwriting→font project** instead; EDGES does not need to solve lettering in-repo.

**What changed**
- **`brand/logo/`** and logo generator scripts under **`experiments/generate_*.py`** added to
  **`.gitignore`** — assets remain on disk locally but are not part of the repo going forward.
- Tracked logo files removed from git index (`git rm --cached`); commit when ready.

**Interim brand** — Rink capsule + sans **EDGES** lockup was the last usable placeholder before
this line stopped; nothing in-app depends on the blade-trace SVGs.

**Next** — When the font project produces a typeface, revisit wordmark tier (likely filled paths or
`<text>` with licensed font), not coordinate-tuned single paths in Python.

## 2026-07-22 — Design documentation refresh

**Why** — Material v2, dual corner radii, Smoked Glass, and Context Athlete UX shipped; repo docs still
described v1 glass, Skater tab, and v2 prefs.

**What shipped**
- **`docs/DESIGN_SYSTEM_ARCHITECTURE.md`** — portable pattern (content vs material, tier model, CI
  gates, adoption checklist) for other repos
- Updated **`DESIGN_IDENTITY.md`**, **`MATERIAL_LAYER.md`**, **`APPEARANCE_PANEL.md`**, **`DARK_MODE_PLAN.md`**,
  **`COLOR_TOKENS.md`**, **`MATERIAL_ACCEPTANCE.md`**, **`DESIGN_STUDIO.md`**, **`DESIGN_CONTROLS.md`**,
  **`.cursor/rules/project.mdc`**

**Next** — Manual Smoked Glass acceptance per `MATERIAL_ACCEPTANCE.md`.

## 2026-07-22 — Theme polish, control corners, Context Athlete pane

**Why** — Smoked Glass sign-off needed neutral light / liquid dark; control corner slider missed
inputs, chips, and segment buttons; destructive actions should read error-red; Context Athlete tab had
twin scrollbars and flat roster chrome.

**What shipped**
- **Smoked Glass** showcase preset: light = neutral grey frost; dark = higher blur/saturation liquid
  glass via `darkMaterialBundle` + `darkChromaDerive`
- **Pointer sheen:** static baked header sheen/specular suppressed when position pointer owns metal /
  iridescent lighting (`gradientStrategies.tracksPositionPointer`)
- **Control corners:** `--control-radius` + `--control-radius-inner`; Appearance stepper; global
  wiring for `.ui-select`, inputs, `.design-segment-btn`, dense builder chips; default **20px window /
  12px control** (`DEFAULT_MATERIAL_RADIUS`)
- **Destructive actions:** Clear / Delete / menu danger → `btn-error-outline` + `--border-error`
  tokens (fixed `#ff3b30`, not warn orange)
- **Context → Athlete:** tab renamed; identity + **Known elements** (`CollapsibleSection`, known/total
  badge) in one scroll; config fields (success rate, stretch floors) → `DecimalStepper`

**Guarantee** — `uv run python scripts/ci_gate.py` green.

**Next** — Manual Smoked Glass light/dark screenshot sign-off; optional Error swatch in Appearance dev.

## 2026-07-22 — Studio menu UX — follow-up polish

**Why** — Sign-off pass on the first UX ship: placement anchor should commit in one step, path draw
must live in the compressed Design pane, and control/color grammar must match Jump/Spin builder rows.

**What shipped**
- **Placement anchor:** Roster pick and builder **Stage** (all tabs) place immediately at pin — no ghost;
  pin consumed on place
- **Jumps:** **−** on incomplete combo tail to undo accidental **+**
- **Notes:** empty clips keep notes coral at lower opacity + dashed border (not path teal)
- **Path draw:** `PathDrawHud` embedded in `BuilderPane` (not timeline overlay); compact row
  (anchor chips + **Cancel · Save · Undo**); single footnote line (`guide | stats`); buttons match
  **Clear · Stage · Replace** classes (`docs/DESIGN_CONTROLS.md`)

**Guarantee** — `uv run python scripts/ci_gate.py` green.

**Next** — Manual rink/timeline smoke on real program; Rinkside scaffold (Current Goal #6).

## 2026-07-22 — Studio menu UX pass

**Why** — Coordinated Design/Edit/rink/timeline polish: faster jump building, safer note creation, clearer path draw, and blank-ice placement without hunting the Roster tab.

**What shipped**
- **Jumps:** type chips (no Euler on segment 0), segment clusters, combo physics footnote, auto-`1Eu` on `+` when connector required (`jump-combo-connector-test`)
- **Notes:** draft-first Add note dialog (Cancel | Add), +3s default span, rink-linked notes use full element duration, empty clips styled like paths, chapter-parity edit menu, scroll-into-view after Add (`note-create-test`)
- **Path draw:** contextual Draw/Edit/Cancel on Edit tab (bar button kept), HUD “Drawing” vs “Editing”, metrics footnote
- **Placement:** blank-ice **Place element…** → Roster tab + rink pin; Esc clears pin; anchor consumed on place; path draw clears anchor

**Guarantee** — `uv run python scripts/ci_gate.py` green (commits `2bafa49` … `233a54b`).

**Next** — Manual rink/timeline smoke on real program; Rinkside scaffold (Current Goal #6).

## 2026-07-22 — Quicksilver liquid metal pass

**Why** — Prism landed; Quicksilver still read flat/solid (frost + weak contrast).

**What shipped**
- Liquid metal sheen: hot pool + counter-reflection + cylindrical band (header/body)
- Metal pane-body specular + rim; `overlay` blend in dark; backdrop-filter off when `blur: 0`
- Quicksilver preset: opaque steel plate (pane 0.3/0.4), zero blur, stronger specular

**Guarantee** — `showcase-presets-test` + `ci_gate` green; Prism unchanged.

## 2026-07-22 — Static tier-anchored showcase sheen

**Why** — Pointer/ambient-driven gradients felt busy; Prism light invisible; Quicksilver panes still frosted.

**What shipped**
- Gradients anchored per tier (header top-right, body bottom-right, chrome left) — no `--material-pointer-*` in sheen
- Prism: pointer/ambient off; spectral sheen in **light** (chrome + pane body) and calmer static dark
- Quicksilver: blur 5, lower saturation, higher pane opacity, brushed steel pane-body layer

**Guarantee** — `showcase-presets-test` + `ci_gate` green.

## 2026-07-22 — Showcase gradient tuning (Prism + Quicksilver dark)

**Why** — Visual sign-off: Prism dark read as purple tint (not iridescent); Quicksilver metal was banded/jagged.

**What shipped**
- `gradientStrategies`: dark iridescent chrome uses spectral-first hsla stops + `screen` blend; metal uses pointer-tracked radial pool + smooth bell sweep (restored `darkBand`); wider liquid specular for metal
- `materialShell.css` + pipeline: per-tier `--material-*-sheen-blend` token
- Showcase preset rebalance: Prism ↑chromaPeak/ambient; Quicksilver ↓hardness/grain/stops

**Guarantee** — `showcase-presets-test` asserts prism dark spectral + quicksilver radial; `ci_gate` green; Ice default light unchanged (`gradient.kind: none`).

## 2026-07-22 — Material v2 shell lighting (schema v2 frozen)

**Why** — Third material pass: final architecture — tier model, compositor pipeline, shell CSS, extensible gradient strategies. Chroma owns program; material owns studio frame.

**What shipped**
- `materialTiers`, `materialTokenSchema` (v2), `materialSurfaces` registry, `gradientStrategies`, `materialPipeline` compositor
- Per-tier tokens: `--material-{tier}-{sheen|specular|rim}` + legacy v1 aliases
- `materialShell.css` — sole consumer of lighting tokens; components use shell classes only
- Wired: FloatingPane header/body, TopBar, design bar, context tabs, timeline gutter, overlays, accent chips
- Specular/rim/grain emitted from prefs; mode profiles (light refined / dark dramatic)
- Showcase presets rebalanced (calmer Prism chroma); CI: schema, layers, token-guard tests
- Docs: `MATERIAL_LAYER.md` v2 contract + freeze banner; `MATERIAL_ACCEPTANCE.md` updated

**Guarantee** — `uv run python scripts/ci_gate.py` passes; Default/Ice parity unchanged.

**Next** — Manual screenshot sign-off per `MATERIAL_ACCEPTANCE.md`; Rinkside scaffold.

## 2026-07-22 — Material layer (Steps 1–8)

**Why** — Split theme into `{ chroma, material }`, class-keyed tokens, tiered Appearance panel, user theme save/load, dev material presets.

**What shipped**
- `Material` + `ChromaDerive` types; v3 localStorage migration from v2
- `emitMaterialTokens()` + legacy `--glass-*` aliases; `--material-pane-radius`, track clip + progress-fill vars
- Coach Appearance: shorter panel (glass steppers behind “Theme developer”), Save appearance, My appearances, Window corners
- Dev: material presets (Default / Liquid metal / Iridescent), Export/Import JSON, material tuning
- `FloatingPane` resize grip: neutral color + radius tracks window corners
- `materialRuntime.ts` pointer/ambient loops (default off); grain utility (default off)
- Tests: `user-theme-test`, `surface-class-test`, `material-snapshot-test`; docs `APPEARANCE_PANEL.md`, `MATERIAL_LAYER.md`, `MATERIAL_ACCEPTANCE.md`

**Guarantee** — `uv run python scripts/ci_gate.py` passes; `theme-parity-test` unchanged for Default material.

**Next** — Manual screenshot sign-off per `MATERIAL_ACCEPTANCE.md`; Rinkside scaffold.
