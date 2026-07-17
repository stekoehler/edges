# Visual Spec — Reconciled (Ice-Anchored Drafting Canvas)

*Merges the addendum's drafting discipline with the decided ice identity and the expressive canvas
the brief asked for. Supersedes the addendum's palette; keeps its structural rigor.*

## The reconciliation in one line
**Discipline in the chrome, expression in the ice.** The interface furniture (panels, tables,
controls) stays rigorous and quiet — no shadows, no pills, hairline rules, registration ticks, mono
data. The rink and the blade tracing carry all the warmth, space, and life. Precision frame,
expressive content. This is "quiet tool, vivid program" with a spine.

## KEPT from the addendum (it got these right)
- No drop shadows, no rounded pills, no card gimmicks. Intersecting technical boundaries: fine lines,
  registration ticks (┼ └ ┘), dot-grid alignment.
- **Mono for all data** (scores, times, codes, base values) with tabular figures — non-negotiable,
  split-second row parsing.
- Rinkside hierarchy: giant element code + one performance cue + macro scrubber.
- **Bi-directional music sync** (timeline auto-advances as the skater practices to music) — genuinely
  good, retained.

## OVERRIDDEN from the addendum (it deleted the brief's core)
- ❌ Warm greige "Matte Album Board" (#F7F6F3) + charcoal. That's a warm stationery/notebook palette —
  it deleted the ICE, and "greige + charcoal + mono" is itself a fashionable AI/design-Twitter default.
  The **notebook/ledger/"tech pencil" metaphor is banished** as a cliché in its own right.
- ❌ "All instrument, no canvas." The brief is expressive creative canvas, not cockpit. Expression is
  restored — via space and the tracing, not decoration.

## Color — cool ice, and the marks on it
Anchored in real ice under arena light: a cool, luminous blue-white — NOT warm cream, NOT greige.
- `--ice`         #EEF4F8   Cool ice-white — the global canvas, the rink field. Luminous, faintly blue.
- `--ice-deep`    #E1EAF1   Inset panels, active rows, control tracks (the shadowed lobe of the ice).
- `--frost`       #C4D2DD   0.5px rules, dot grids, registration ticks, alignment crosses.
- `--edge`        #5A6B77   Secondary copy, muted tracks, inactive playheads (cool grey, not warm).
- `--ink`         #14222B   Carbon-cool near-black — primary text, active tracing, final marks.
- `--accent`      #2E6BE6   Decisive cool blue — selection, active edge, live state.
- `--ember`       #E8654F   THE single warm accent, used RARELY — coach cues, the "now", human moments.
                            One point of heat in a cold world; emotionally true to skating (effort on ice).
Element-family hues stay muted (jump/spin/step/choreo) so the PROGRAM's paths and annotations are the
vivid layer, not the chrome.

Why cool, explicitly: the ice-white is the ONE thing grounding this in skating rather than in generic
premium-tool aesthetics. Warm neutrals could belong to any note-taking or watch brand. Cold cannot be
compromised — it's the identity's anchor.

## Typography (keep the addendum's rigor, re-role slightly)
- **Element codes / big rinkside numerals:** a condensed technical face (Avenir Next Condensed /
  Univers Compressed class) — high-priority tech marks. Kept from addendum.
- **UI labels, cues, editorial:** a clean humanist grotesque (Franklin Gothic class) — recedes,
  legible cold-hands. Kept.
- **All data:** mono, tabular figures (JetBrains Mono / SF Mono class). Kept, non-negotiable.
- Expression note: the condensed display face used with restraint on the ice (program title, big
  numerals) is where type gets to have character; everything else stays neutral.

## Where "expressive" actually lives (so it isn't decoration)
1. **Space.** The ice field is generous; the tracing has room to breathe. Calm comes from air around a
   disciplined structure, not from softness. An almost-empty ice until a program fills it.
2. **The tracing.** The blade line is the one fluid, weighted, alive element — characterful against the
   cold white. It is the signature. Everything else is quiet so the line sings.
3. **The single ember accent — as a SPATIAL ANCHOR, not a callout bar.** (Revised.) The generic
   docs-style "colored left-border callout" is banished. Instead the coach cue is visibly ANCHORED to
   its point on the ice: a small ember mark sits on the edge where the note applies, with connective
   tissue linking it to the cue text. This is structural, not decorative — it shows what the data model
   already says (annotations carry a rink coordinate + moment), and teaches the coach WHERE the cue
   applies. The cue text is distinguished by TYPOGRAPHY (humanist face, larger, more line-height)
   against the mono/condensed technical data, not by a stripe. Warmth marks the place, not the panel.
Expression = space + line + one warm anchored point. NOT added warmth, roundness, or ornament.

## Contrast/legibility correction (addendum UX risk)
The addendum's "flat ink on flat board, no separating borders, native contrast matrix" is a real risk
under stadium glare with wet/gloved hands. Contrast alone ≠ legibility — GROUPING and SPACING carry it.
Rinkside must use generous spacing and clear zones (registration rules are fine) to separate code / cue
/ metrics, not rely on raw contrast alone. Verify against actual arena glare, not a calibrated monitor.

## Data-accuracy safeguards (fix before any coach sees it)
The addendum contained fabricated/wrong specifics — a compliance tool cannot ship these:
- `3Lz+3T` base value is **10.10** (5.90 + 4.20), NOT 10.12. All values come from the catalogue, never typed.
- Do NOT cite rule numbers (e.g. "ISU Rule 611") unless verified against the current ISU document.
- Remove "geometry deviation / pre-rotation flag" claims: a planning tool CANNOT detect under-rotation
  from a path — that's a technical-panel video call. Don't imply capabilities the engine lacks.

## Status
- Supersedes addendum palette + expression stance; keeps its structure + Rinkside + music sync.
- Updates DESIGN_IDENTITY.md tokens. Mockup rebuilt (`studio-mockup.html`) to show ICE, not greige.
- Still to do (design handover): 2–3 Rinkside directions, real type licensing, coach review.
