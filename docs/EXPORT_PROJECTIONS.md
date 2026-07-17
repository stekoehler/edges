# Export as Projection — n-Dimensional Visualization (FILED, not yet built)

## Correction to earlier shorthand
"Export to SVG" was wrong shorthand. A program document is **≥5-dimensional**:
1. space-x, 2. space-y (the tracing on the ice)
3. time (the spine)
4. element/step semantics (what's happening + its value/level)
5. music metadata (beats, phrases)
(plus, in v0.2+/v0.3: body-pose channels, theatrical beats, and skater identity for pairs — more dimensions still.)

SVG is 2D-static: it flattens four of these into one frozen frame. So **SVG is at most ONE view**
(the god's-eye rink map), not "the export."

## The honest premise
**No single visual holds five dimensions.** Every field that faces this solves it the same way:
**multiple synchronized projections of one underlying model**, each dropping the dimensions it can't
show and encoding one or two extra through visual channels (color, thickness, marker shape, glyphs,
annotation).
- Musical score: time→horizontal, pitch→vertical, dynamics/articulation→glyphs.
- Laban/dance notation: body+time, spatial direction encoded symbolically.
- Film/animation timelines: time→horizontal, tracks→rows, space shown in a separate viewport.
- A skating **program map** is the informal skating version of exactly this — and is the design clue.

## The reframe: export is a PROJECTION SYSTEM, not a format
The document is the n-D truth. Each export is a **lossy-but-honest projection** that states
explicitly which dimensions it preserves, which it encodes via visual channel, and which it drops.

Candidate core projections (a coach needs at least the first two, linked side by side):

| Projection | Keeps | Encodes | Drops |
|---|---|---|---|
| **Rink map** (god's-eye) | space x/y, semantics | time→sequence numbers/arrows along path; element type→marker/color; level→label | music (except phrase-color hints) |
| **Timeline strip** | time, music, semantics | element→blocks on rows; phrase→bands; score→height/label | space |
| **Body-channel lane** (v0.2+) | time, body zones | pose→glyph/token per zone lane | space, exact geometry |
| **Coach-annotation overlay** | anchored nuance | role→color; anchor→pin on rink AND/OR time | — (rides on top of the others) |
| **Score/compliance sheet** | semantics | TES table, level derivation, compliance verdict | space, time, music |

The projections are **synchronized**: scrubbing time highlights the corresponding point on the rink
path; selecting an element lights it up in every view. This linkage is the actual product
experience — not any single picture.

## Why the portable document must be primary
Because no projection is complete, the **full n-D document is the real deliverable**; visual
projections are generated FROM it, never the reverse. This is the same "file is the standard"
principle: a coach receives the document (all dimensions intact) and their tool renders whatever
projections they need. An exported PNG/SVG alone would be a dead, lossy snapshot.

## Concrete leads to use when we build this
- **Collect real program-map templates** (choreographers'/coaches' hand-drawn and software maps) as
  reference — they already encode the rink-map projection informally; reverse-engineer their
  conventions (how they mark jumps vs spins, entry direction, sequence).
- Musical-score conventions for the timeline projection (phrase bands, beat gridlines).
- Decide the **visual channel vocabulary** (which color/shape/thickness means what) as a small
  spec — it should itself be data (a "render theme"), so federations/coaches can localize it.

## Status / where this sits
- **FILED as a first-class design problem for the EXPORT/RENDERER surface** (roadmap surface #2).
- **NOT on the critical path now.** It can be fully designed on paper against program-map templates
  without foreclosing engine or schema decisions.
- **The biggest blocker remains the path primitive** (cubic Bézier, schema v0.4) — it hardens
  permanently the moment the planner canvas draws an edge, so it comes first. The projection system
  is designed later, when we build export, and benefits from being deferred (more real templates,
  clearer rendering needs).
