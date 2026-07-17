# ChoreoCode — Foundation Spec (v0.1)

**Thesis:** A choreography is a declarative document, like SVG or a musical score — not a
script that runs. The *file* is the standard; the planner, exporter, scorer, and renderer are
interchangeable tools that transform it. Get the document right and every module is downstream.

This foundation targets **singles**, and the v1 job it must prove is **coach-to-coach export**.

---

## The three artifacts in this folder

- `choreo.schema.json` — the notation model, as a real JSON Schema. This *is* the product.
- `example.junior-ladies-sp.json` — a full short program hand-authored in the format, with a
  coach's nuance layer. Proof the format can express a real program a coach could read.
- `DESIGN.md` — this file: the decisions that are cheap now and catastrophic later.

Validation run: the example parses, carries all required keys, and three independent transforms
(scoring, export, continuity-check) each read it cleanly. Planned SP base TES computes to 30.80
straight from the document; the nuance layer carries five anchored annotations.

---

## The one idea the whole engine rests on: the timed spatial event

The atomic unit is **not** "an element." It's a *timed spatial event*: an entry state, an exit
state, a duration, a musical anchor, a path (the vector tracing), and a type.

Elements, transitions, steps, and choreographic gestures are **all the same shape**. They differ
only in which fields are rich and which ruleset hooks fire. A jump has a scored `element` block;
a crossover transition just has entry/exit/path. That uniformity is the reason *one* engine can
feed a choreographer's planner, a scoring optimizer, and a coach's exporter without any of them
knowing about the others.

Entry and exit states are what let a program **"compile"**: one event's exit must match the next
event's entry (same foot, edge, position). That continuity check is exactly what catches an
impossible or sloppy transition — the skating equivalent of a type error.

## Two coordinate systems, fixed once

**Space.** Meters on a standard 60×30 sheet, origin at rink center, right-handed. Metric and
frame-relative, so a program is portable across rinks — it is not tied to pixels or a camera
angle. This never changes once data exists in the wild, which is why it's pinned in the schema,
not chosen in a UI.

**Time.** Two layers with an explicit map between them:
- **Seconds** — audio truth, always present.
- **Beats/phrases** — interpretive truth, how choreographers actually think ("the big hit").

The `beatMap` is a separate object. Swap it and the same choreography retimes to a different
music cut without touching a single event's musical intent. That separation is what makes music
sync tractable instead of magical.

## Rules are data, not code

A `ruleset` is referenced by id (`isu.singles.2025-26.junior.ladies.sp`) and loaded as content.
"2026-27 Junior Ladies SP" is a document the engine fetches, not a code release. This is the only
way to survive the ISU's yearly rules treadmill *and* the only way a federation could ever adopt
the format as a standard. Element `code`s and `callSigns` reuse existing ISU/technical-panel
notation (`3Lz+3T`, `<`, `q`, `e`, `V`) — a standard extends existing standards, it does not
reinvent them.

## Nuance is first-class, not a text field

The coach-to-coach gap is the whole reason this project exists, and plain notation systems miss
it because they capture *pattern and elements* but not *feel*. Here, `annotations` are structured
data anchored in space and/or time and/or to an event, and typed by `role` (intent, carriage,
timing, quality, warning, coach_cue, correction). An `atSec` + `pos` + `mediaRef` annotation is
how the US coach **shows** the German coach "hit this on the downbeat, checking toward the corner"
— pinned to an exact rink coordinate and musical moment, and travelling with the document.
Downstream views filter by role: the receiving-coach export surfaces intent and cues; a scoring
view surfaces warnings.

---

## What this buys each future module (all just transforms)

- **Planner (choreographer):** reads/writes events, draws paths on the rink canvas, anchors to phrases.
- **Exporter (coach-to-coach):** renders events → diagram + timeline, surfaces the annotation layer,
  flattens `path` arrays straight to SVG. This is v1.
- **Scoring / compliance optimizer:** reads `element` blocks against the `ruleset`, checks legality
  by level *and position/time*, runs known-elements × SOV optimization.
- **Renderer / animation:** interpolates between entry/exit states along `path`.

None of them are in this foundation on purpose. The point of the foundation is that they *don't
need to exist yet* for the format to be provably sufficient.

---

## v0.2: the expandability layer (body + theatrical)

The v0.1 model carried a hidden assumption — that a program is one blade tracing one path, a
skater as a point moving across ice. That's fine for jumps and steps and breaks the moment you
care about head/torso/arms (the body isn't *at* the position, the blade is) or theatrical content
(the meaningful moment may have no edge at all). v0.2 fixes this with a layering principle, proven
against the two cases that would have broken v0.1:

**Body is a parallel layer, not event sub-fields.** Head, torso, arms, free-leg are independent
`channels` of keyframed coarse poses, anchored to the same timeline as blade events but owned by
none of them. The test that proves it: in the example, one quiet back-outside edge (`e_held`)
carries 7 independent body keyframes across 4 zones, with head and arms moving on *different*
timelines. A model that bolted arms onto the event as sub-fields could not express "the blade does
almost nothing, the body does everything." This one does it trivially.

**Coarse now, deepenable forever.** Each keyframe holds a coarse named pose token today
(`reach_high`, `cambre_deep`). The *same field* later holds a structured position or a joint-level
mocap set — that's enrichment of a value, not a change of shape. Going coarse → structured →
mocap never moves the model. That is the expandability guarantee, made literal.

**Theatrical beats are first-class.** A `theatrical` event kind carries time and intent but no
required edge and no score — a dramatic pause, a character beat, an acknowledgement. It is not
forced to masquerade as a skating element. Props/staging are deferred *as content* (a `propRef`
hung on a beat), not as structure — the beat is the load-bearing thing, the prop is an attachment.

**Vocabularies are data.** Pose tokens and beat-intent tokens live in referenced-by-id vocab packs,
so they're extensible and translatable (a German pose-label pack) exactly like rulesets. Annotations
can now anchor to a body *zone*, so "protect the epaulement here" pins to the arms channel.

Backward compatibility is exact: every v0.1 document is a valid v0.2 document, and the scoring
transform returns the identical base TES (30.80) it did before the body/theatrical layers existed.

---

## Open decisions to lock before building the planner

1. **Path representation.** Polyline now; upgrade to parametric curves (arcs/béziers) so edges
   render as true skating curves, not straight segments. Decide the curve primitive before the
   editor emits geometry no one can re-interpret.
2. **Continuity strictness.** Is a broken entry/exit match a hard error or a warning? (Proposal:
   warning in the planner, so choreographers can sketch; hard error only when "exporting final".)
3. **Media boundary.** The document references media by opaque id and never embeds it. Confirm the
   companion media/asset store lives entirely outside the format. (Keeps the standard clean and
   portable.)
4. **Ruleset content pipeline.** Who authors and versions the ruleset documents, and in what
   format? This is the treadmill; it needs an owner from day one.

## Deliberately deferred

Pairs/dance disciplines, GOE modeling, PCS, real audio analysis, collaboration/sync, and any UI.
The bet is that none of these change the document *shape* — they add fields and rulesets. If any
of them force a shape change, better to discover it now, against this example, than after there's
data in the wild.
