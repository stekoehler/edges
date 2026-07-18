# Visual Identity & UX Architecture

*The other half of the five-dimensional problem. UX here isn't paint on the engine — making space,
time, element, music, and nuance readable at once IS a core design problem, equal to the data model.*

## Direction (user's calls)
- **Feel: expressive creative canvas — light, calm, spacious.** Aligns with skating's artistic half;
  the interface recedes so the choreography is the vivid thing; ages well; unintimidating to
  non-technical coaches.
- **Context: both desk and rink matter, neither abandoned** — resolved via TWO MODES, not one
  averaged interface (see below).

## The trap avoided: "both equally" ≠ one compromised interface
Optimizing two contexts equally in ONE view yields something mediocre at both — too dense for
cold-hands rinkside, too compromised for precise desk work. Resolution uses the architecture we
already have: the **projection system**. Two purpose-built surfaces rendered from ONE document:
- **Studio (desk):** full multi-panel planning canvas — infinite rink sheet + floating panes +
  multi-track timeline + inspector + score/compliance. See **`docs/DESIGN_STUDIO.md`** for the
  locked shell (pan/zoom canvas, `+` coordinate markers, DAW-style tracks, map typology).
- **Rinkside (glance):** a deliberately minimal projection — large type, high contrast, one thing at a
  time, big touch targets. NOT the studio shrunk; a different view of the same truth.
"Both" without the mush: don't stretch one interface across two jobs, render two views from one document.

## Grounding the aesthetic in skating (not the AI-default light look)
Caution: "light + calm" can lazily default to the AI-design tell (warm cream #F4F1EA + serif +
terracotta). This design earns its lightness from the sport's own materials instead:
- **The ice** — not warm cream but a COOL, faintly blue-shadowed white, like real ice under arena
  light. This single choice separates it from the cream-serif default.
- **The tracing** — the blade's line on white is the most characteristic mark in the sport: thin,
  confident, curving. This is the signature element (see below).
- **Precision + expression duality** — the sport is both athletic and artistic; the type system carries
  both.

## Token system (first pass — to be refined against real screens)
**Color** (the ice, and the marks on it):
- `--ice`        #F2F6F9  (cool blue-white — the field; NOT warm cream)
- `--ice-shadow` #DDE6EC  (faint edge/lobe shadow, panel dividers)
- `--blade`      #1A2A33  (near-black cool ink — the tracing line, primary text)
- `--accent`     #3B6FE0  (a decisive cool blue — selection, active edge; "cold" not corporate)
- `--warm`       #E8654F  (single warm counter-accent, used RARELY — jumps/highlights, the one heat
                            in a cool world, echoing effort against ice)
- Element semantics get their own restrained hues (jumps/spins/steps/choreo) — but muted, so the
  PROGRAM's own annotations can be the vivid layer, not the chrome.

**Type** (precision + expression):
- Display: a characterful face used with restraint for program titles / big rinkside numerals.
- Body/UI: a clean humanist sans — calm, legible cold-hands, not a geometric default.
- Data/caption: a tabular-figures face for scores, times, element codes (numbers must align).

**Layout:** video-editor lineage, not a form. Main spatial view (rink), synchronized timeline beneath,
inspector to the side, all linked so selecting an element lights it in every view. This makes "all
views of one document" FEEL true — the central UX job.

**Signature:** the **blade tracing**. A live, animatable thin line drawn across the cool-white ice —
on load, on hover, as the through-line of the brand. Not a logo stuck on top; the product's core mark
IS the product's core object. Spend the boldness here; keep everything else quiet and disciplined.

## UX principles specific to this product
1. **One document, many linked views.** Selection and scrub propagate everywhere. Non-negotiable —
   it's the five-dimensional legibility problem made interactive.
2. **The program is vivid; the tool is quiet.** Chrome is muted cool neutrals; the skater's paths,
   elements, and annotations carry the color. The interface should look almost empty until a program
   fills it.
3. **Confidence and provenance are visible** (ties to the estimate wrapper + governance): a score, a
   land-rate, a compliance verdict shows how much to trust it — never false precision.
4. **Rinkside is glanceable, not shrunk.** Mode-switch to a view designed for distance and cold hands.
5. **Nuance has a visual home** (the annotation layer): coach cues appear anchored on the ice AND the
   timeline, filterable by role — the coach-to-coach gap made visible.

## Honest limits
- This is the design LANGUAGE and UX ARCHITECTURE — principles, structure, tokens, interaction model.
  Polished pixels and final taste are partly the user's to bring; a real designer/coach eye should
  review. Hex values and type roles here are a defensible first pass, not gospel.
- `studio-mockup.html` is desk/Studio mode only. **Rinkside mode is NOT yet designed** — it's a
  separate brief (phone at the boards, glanceable, cold hands), handed off in `DESIGN_HANDOVER.md`.
- Next visual step when building: propose 2–3 distinct Rinkside directions, and refine tokens from
  first-pass to tested. See `DESIGN_HANDOVER.md` for the full design brief incl. the non-AI-look mandate.
- **Dark mode (deferred):** optional Studio theme explored 2026-07-18 — anchor palette, token mapping,
  feasibility, and static mockup in `docs/DARK_MODE.md` + `mockups/dark-mode-explore.html`. Light remains default.
- **Color inventory:** live token map in `docs/COLOR_TOKENS.md` (canonical `app.css` + `colors.ts` + hardcoded gaps).

## Status
- **FILED as the design foundation.** Anchors the frontend when the app is built (ARCHITECTURE.md).
- The projection system (EXPORT_PROJECTIONS.md) and this identity are the same problem from two sides:
  projections = which dimensions a view shows; identity = how it shows them legibly and beautifully.
