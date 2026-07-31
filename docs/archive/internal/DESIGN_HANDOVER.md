# Design Handover — Visual Identity & Rinkside Mode

**For:** a design-focused agent or human designer picking up visual identity.
**From:** the ChoreoCode design/engineering foundation (see PLAN.md, ARCHITECTURE.md, DESIGN_IDENTITY.md).
**Your job:** take the identity from "defensible first-pass tokens" to a distinctive, non-generic
visual system, and design the **Rinkside mode** properly (it does not yet exist as a real design).

---

## 1. What ChoreoCode is (so you design for the real thing)
A planning tool for figure skating choreography, built on a notation engine that treats a program as
a structured document. A coach/choreographer builds a program (elements, paths on the ice, timing to
music, coach notes), the tool scores it, checks it's competition-legal, and exports it so a second
coach elsewhere can read every nuance. Original driving use case: a skater whose program is set with a
US coach must be transmitted faithfully to her regular coach in Germany.

The product spans two contexts that need TWO surfaces (one document behind both):
- **Studio** (desk, primary, heavy work): rich multi-panel planning canvas.
- **Rinkside** (phone, at the boards, during sessions): glanceable reference. **This is under-designed —
  a core part of your brief.**

## 2. Decided — do not relitigate (constraints to design within)
- **Feel:** light, calm, spacious, expressive. Aligns with skating's artistic half; interface recedes,
  the program is the vivid thing.
- **Grounded in the sport's materials, not generic light UI:** cool blue-white ICE (not warm cream),
  the blade TRACING as the core mark, precision+expression duality.
- **Two modes from one document** (not one interface averaged across contexts).
- **One document, many linked views:** selecting/scrubbing propagates across rink, timeline, inspector.
- **Provenance/confidence always visible** (scores/estimates show how much to trust them; never false
  precision) — this is also a governance commitment, not just an aesthetic.
- Web app, SVG-based rink + tracings (rink geometry already IS the export geometry).

## 3. THE "NON-AI-LOOKING" MANDATE (explicit — this is a priority)
The client specifically wants a design that does NOT read as AI-generated. "Make it not look AI" is
itself a vague instruction that produces generic results, so here are the concrete tells to AVOID, and
the direction to pursue instead.

**Avoid these specific AI-design tells:**
- The cream (#F4F1EA) + high-contrast serif + terracotta/clay (#D97757) palette. (It's Anthropic's own
  accent territory and reads instantly as a tell.) We already moved to cool ice-white + cool ink —
  keep away from warm-cream drift.
- The self-drawing line animation as a hero gimmick. (Our tracing IS the brand, but don't lean on the
  "line draws itself on load" cliché as the whole idea — make the tracing earn its place structurally.)
- Everything uniformly rounded with the same border-radius; soft drop-shadows on every card.
- The three default AI layouts: (a) centered hero + big number + gradient accent; (b) near-black + one
  acid accent; (c) broadsheet hairline-rule columns.
- Generic geometric sans (Inter/Poppins everywhere) doing every job; evenly-weighted "safe" type.
- Purple-to-blue gradients, glassmorphism, emoji as iconography.

**Pursue instead (where distinctiveness should come from):**
- **The sport's real vernacular:** competition PROTOCOLS (the dense, specific scoring sheets coaches
  actually read), program MAPS (choreographers' hand-drawn rink diagrams — collect real ones as
  reference), the notation of edges/turns, the geometry of the rink. These are rich, specific, and
  nobody else's.
- **A type choice with a point of view** — a display face with real character used with restraint,
  paired with a genuinely legible body face, and a tabular-figures face for the data (scores, codes,
  times must align). The type should feel chosen, not defaulted.
- **Asymmetry and intentional structure** — the rink is an oval, not a grid; let the layout have a
  considered relationship to that geometry rather than default card-grid.
- **Restraint as the signature** — spend boldness in ONE place (the tracing / the ice field) and keep
  everything else quiet. Elegance here is precision in spacing and type, not decoration.
- Take ONE justified aesthetic risk. Name it.

## 4. Your primary deliverable: Rinkside mode (design from scratch)
This does not exist yet. It is NOT the Studio shrunk. Brief:
- **Context:** coach holding a phone at the boards, arm's length or on a ledge, cold hands, glancing
  between ice and screen, divided attention, possibly gloves, arena glare.
- **Requirements:** glanceable at distance; large touch targets; ONE thing at a time; minimal taps;
  high contrast that survives glare AND the light/calm identity; readable while not looking directly.
- **Content it must show during a session** (from the document): the program's element sequence with
  timing, the current/next element, the coach cue for each moment, compliance status at a glance,
  maybe a simplified rink path. It does NOT need editing power — it's reference during the session.
- **Interaction:** step through the program; jump to an element; see its cue. Big, forgiving controls.
- **Open question for you:** is Rinkside a portrait phone view of the timeline as a vertical
  step-list? A single-element focus card you swipe through? A minimal rink + "now playing" element?
  Explore and propose — this is the genuinely open design problem.

## 5. Secondary deliverables
- Refine the token system (color/type/space) in DESIGN_IDENTITY.md from "defensible first pass" to a
  real, tested system with rationale.
- A Studio view refinement (the current `studio-mockup.html` is a rough concept, not a finished design —
  improve it or redo it).
- An icon/mark approach for element families (jump/spin/step/choreo) that isn't just colored dots.
- Empty states, loading, error voice (see the writing guidance: errors direct, never apologize; empty
  screens invite action).

## 6. What exists to build against
- `DESIGN_IDENTITY.md` — current identity direction + first-pass tokens.
- `studio-mockup.html` — rough Studio concept (cool-ice palette, tracing, linked views, inspector).
- `EXPORT_PROJECTIONS.md` — the five projections a view can show (rink map / timeline / body lanes /
  annotation overlay / score sheet); Rinkside is a projection choice too.
- `example.junior-ladies-sp.json` — a real program document to design against (has elements, paths,
  timing, coach annotations). Use REAL content, never lorem ipsum.
- `PLAN.md` / `ARCHITECTURE.md` — full context; the engine (score/compliance/optimizer) is proven in
  Python, to be ported to TypeScript; your designs will front it.

## 7. Quality floor (non-negotiable)
Responsive to real phone sizes; visible keyboard focus; reduced-motion respected; contrast that works
in an arena. Design should look intentional and specific to skating — if a screen could belong to any
generic sports or SaaS app, it's wrong.

## 8. How to show work
Static mockups first (HTML/SVG or images) for reaction before any framework build. Real program
content throughout. Propose 2–3 distinct directions for Rinkside rather than one, so the client can
choose — they have taste to bring and want options, not a single answer.
