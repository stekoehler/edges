# LLM Entrypoint — Natural-Language Program Drafting (FILED, stretch goal)

## The idea
A conversational entrypoint where a coach/choreographer describes, in their own words: the skater's
background and level, program scope, desired vibe/character, the music, and competitive goals — and
gets back an AI-generated FIRST STRUCTURE that is compliant and competitive, which they then edit in
the Studio.

## Why it matters
Everything else in the system assumes fluency in element codes. This is the feature that makes
ChoreoCode approachable rather than expert-only — intent in plain language → a working scaffold. Real
unlock for adoption.

## THE core architectural principle: the LLM proposes, the engine disposes
Counterintuitive but non-negotiable: **the LLM must NOT be trusted with correctness.** Prompting an
LLM to "generate a compliant, well-scored program" yields something fluent and SUBTLY WRONG — a
hallucinated base value, a program one spin short, an illegal jump repeat. A coaching tool that
confidently emits an illegal program is worse than none.

Correct architecture inverts the usual assumption:
- **LLM's job:** interpret vague human intent → propose element choices, placement, character, musical
  mapping. Fluent first-draft from fuzzy input. This is what LLMs are genuinely good at.
- **Deterministic engine's job (already built):** validate and CORRECT. The catalogue supplies real
  values; the compliance checker enforces legality; the scorer/optimizer assess. The LLM never asserts
  a base value or declares something legal — it drafts, the engine adjudicates.
- **This is why the engine was built FIRST.** The LLM feature is safe *because* a deterministic layer
  exists to catch it. Build order was correct.

## THE real blocker (user identified it): the choreographic-metadata gap
The scoring catalogue has value/level metadata but almost NONE of the metadata needed to sequence a
program that is spaced, directional, and physically plausible — only a legal SET of elements. Before
the LLM entrypoint can produce something a coach wouldn't laugh at, the catalogue needs enrichment:

1. **Duration / time cost** — a step sequence eats ~25-30s; a jump pass is ~2s; spins ~6-8s. Without
   this the LLM can't fit elements into 2:40 with musical phrasing.
2. **Directional / entry implications** — an element needs a setup: a preceding edge, entry direction,
   approach. Elements CONSTRAIN their neighbors (this jump's entry must follow from the prior exit).
   This is the continuity model (skaterState) extended into planning-time guidance.
3. **Balance / flow factors** — load distribution: can't stack jumps with no breathing room; program
   must spread effort across the ice AND across stamina (fatigue late-program). Ice-coverage and
   pacing rules.
4. **Character/energy affinity** — which elements suit a lyrical vs. percussive moment (soft metadata,
   partly subjective; curated, low-confidence).

This is genuine CONTENT work and it is the PREREQUISITE. A strong prompt over a thin catalogue =
confident nonsense. A decent prompt over a RICH catalogue + deterministic validation = useful. **Order:
metadata first, then the LLM layer.**

## Built-in safety architecture (a strength, not an afterthought)
- Output is a FIRST STRUCTURE the coach edits — human always in the loop.
- Engine validates every step; the LLM cannot ship an illegal/false-scored program.
- Framing is honest: "draft a starting point," NOT "design the program." Sidesteps whether an AI
  *should* author competitive choreography — it doesn't; it hands a coach a scaffold to react to.
  A tool for the craft, not a replacement for it.
- Ties to governance (GOVERNANCE.md): if the entrypoint uses a skater's real profile/history, the
  consent-scope gate applies.

## Shape of the build (when reached)
1. **Enrich catalogue with choreographic metadata** (duration, directionality, balance, affinity) —
   the prerequisite content work; a v0.5 schema extension to the element catalogue.
2. **Prompt/interaction design** — structured intake (level, scope, vibe, music, goals) → constrained
   generation. Prompt is important but secondary to the metadata.
3. **Generate → validate → correct loop:** LLM drafts a structure; engine checks compliance + scores;
   violations fed back for repair (or auto-corrected); result handed to Studio as an editable document.
4. **Present as draft, not answer:** clearly provisional, every element traceable to why it was chosen,
   coach edits freely.

## Status
- **FILED as a stretch goal.** Depends on: choreographic-metadata enrichment (prerequisite, real
  content work), the engine (built), the Studio surface (for editing the result).
- Correctly identified by the user as tricky — and the trickiness is mostly the METADATA, not the prompt.

---

## Metadata collection strategy (how we actually GET the choreographic metadata)

The metadata is now understood as FOUNDATIONAL, not LLM-only — it gives manual planning real-time
constraint hints, the optimizer spacing/fatigue awareness, and export richer context. So "how to
collect it" is a real architectural question. Key reframe: **most of it does NOT need to be observed
from video** — it's known, derivable, or curated. Sequencing is roughly the inverse of the
"watch-all-the-videos" instinct.

**Tier 1 — Definitional / rule-based physics (cheap, high-value, DO FIRST).**
Directional/entry implications are FACTS of each element (a Lutz takes off back-outside; every Lutz,
every skater). You ENCODE this once from figure-skating fundamentals — much is already implied by the
turns/edges catalogue. Needs domain encoding, not compute. This is the biggest chunk.

**Tier 2 — Statistical / derivable from protocol data (cheap, pipeline already planned).**
Duration/time-cost and fatigue effects are statistical, derivable in bulk from timestamped protocol
data (the deu-s.de-class source already in scope). Average element durations are stable; late-program
degradation is measurable. No vision needed.

**Tier 3 — Coaches as the sensor (compounding, near-free, best for the subjective layer).**
As coaches use the tool and correct its suggestions, they GENERATE verified metadata as a byproduct —
"this entry felt wrong" is a labeled datapoint from a domain expert, in context. This is how the
character/energy-affinity (subjective) layer realistically gets built. Sidesteps compute + consent.

**Tier 4 — Video/vision model (distant, optional, refinement ONLY).**
The user's instinct (a model watches performances) is right about the destination, wrong as a starting
point. Reality: skating pose estimation is very hard (fast rotation, occlusion, motion blur, atypical
positions), labeled training data mostly doesn't exist, AND its output would need human verification
anyway (an 85%-right metadata layer is worse than useless for a compliance-adjacent tool) — so the
expensive dream doesn't remove manual work, it relocates it. Treat video as a distant refinement for
the residual, not the foundation. It can wait until there's a product worth refining.

**Honest uncertainty:** the physics/duration/statistical layers are confidently cheap (definitional +
derivable). How much of the choreographic-QUALITY metadata ultimately needs observation vs. expert
curation shades into real sports-science territory — a coach/biomechanist would know better. Treat
"video is a distant refinement" as a strong argument, not settled fact.

**Bottom line:** the 80% that makes manual planning + the optimizer meaningfully smarter is
definitional and statistical — buildable now, cheaply, without vision. Video is a moonshot for a thin
residual slice.
