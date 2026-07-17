# Studio schema audit — coach-facing fields vs UI surface

*2026-07-17. Source of truth: `data/schema/choreo.schema.json` (v0.3 body + v0.4 pathCurve note). TS mirror: `app/src/lib/types.ts`.*

Purpose: before annotation / body / theatrical authoring UI, map every schema field a coach might touch to **Studio surface**, **read-only display**, **gap**, or **defer**. Flag **over-restriction risk** where a narrow UI would block valid documents.

---

## Executive summary

| Area | Studio today | Risk if we ship naïvely |
|------|--------------|-------------------------|
| Document header | Title read-only; athlete pane partial | `meta.notes`, `authoredBy`, `segment`, `vocabularies` dropped on round-trip |
| Rules / scoring | Protocol reads ruleset; athlete Config has ruleset picker (not wired to doc) | `sovTableId`, package manifest ruleset drift |
| Events spine | Builder + placement for elements; timeline read-mostly | `transition`, `choreo`, `pose`, `theatrical` kinds not creatable; entry/exit state thin |
| Element spec | Code + inferred type + planned BV | `callSigns`, `pairElement`, pairs types missing; GOE only in Protocol read |
| Paths | Polyline draw mode; render pathCurve | Bézier authoring + snap not built; polyline-only write path |
| Annotations | Pins rendered if `pos` flat on TS type | Schema `anchor` + `body` + `mediaRef` — TS mismatch loses data |
| Body layer | Not surfaced | Entire parallel channel model absent |
| Partnering / roster | Not surfaced (singles-first OK) | Pairs/dance docs would open but not edit safely |

**Recommendation:** align `types.ts` Annotation + ProgramDocument with schema **before** annotation UI; treat body/partnering as Phase 2 tracks with explicit “read-only import” until designed.

---

## 1. Document root

| Schema field | Required | Studio surface | Status | Notes / restriction risk |
|--------------|----------|----------------|--------|--------------------------|
| `formatVersion` | yes | implicit on export | read | Pack/unpack preserves; UI must not hardcode only one version |
| `meta.title` | no | top bar | read | Editable export title not yet in UI |
| `meta.skater` | no | Athlete pane name | partial | Athlete profile is **local** (`edges.studio.athlete.v1`), not synced to `meta.skater` on export |
| `meta.choreographer` | no | — | gap | Low priority; don’t block export |
| `meta.authoredBy` | no | — | gap | Provenance; set on export only |
| `meta.createdUtc` | no | — | gap | Set on export |
| `meta.notes` | no | — | **gap** | Freeform program notes — easy to lose; add textarea in Athlete Config or Protocol |
| `discipline` | yes | — | read | Demo docs `singles`; don’t enum-gate UI to singles only in code |
| `segment` | no | Athlete ruleset context | gap | `short` / `free` / `show` affects compliance; wire from athlete or doc picker |
| `ruleset.id` | no | Protocol + Athlete Config | partial | Athlete `rulesetId` not written to `program.ruleset` yet |
| `ruleset.sovTableId` | no | — | read | Engine resolves via catalogue; don’t require coach to edit |
| `vocabularies.*` | no | — | gap | Pose/beat packs — defer until body/theatrical UI |
| `rink.*` | yes | Rink sheet fixed ISO | read | `axes` in schema; TS omits — harmless if always ISO |
| `music.durationSec` | yes | timeline ruler | read | |
| `music.audioRef` | no | package audio | read | |
| `music.beatMap` | no | — | gap | Timeline secondary ticks not authored |
| `music.phrases` | no | — | gap | Phrase regions on timeline — high value, not built |
| `events[]` | yes | map + timeline + builder | partial | See §2 |
| `body.channels[]` | no | — | **gap** | Full layer missing |
| `annotations[]` | no | map pins (partial) | **gap / mismatch** | See §5 |
| `roster.skaters[]` | no | — | defer | Pairs/dance |

---

## 2. Event (`$defs/event`)

| Schema field | Studio surface | Status | Restriction risk |
|--------------|----------------|--------|------------------|
| `id` | internal | ok | `nextEventId` pattern `eN` — fine |
| `kind` | inferred on place | partial | Only `element` + `step` from builder; no UI for `transition`, `choreo`, `pose`, `theatrical` |
| `label` | set from code | write | Custom labels for non-element events not editable |
| `time.startSec` | playhead on place | write | Drag on timeline not implemented |
| `time.durationSec` | default 1.6 / 2 | write | Coach can’t adjust duration in UI |
| `time.beat` | — | gap | |
| `time.phraseId` | — | gap | Needs phrase authoring |
| `entry` / `exit` | `pos` on place | partial | `foot`, `edge`, `facing` not editable — **risk** for step continuity tools later |
| `path` | Draw path mode | write | Polyline only |
| `pathCurve` | render | read | v0.4 Bézier — next build target |
| `element` | builder + protocol | partial | See §3 |
| `beat` (theatrical) | — | gap | |
| `partnering` | — | defer | |

**Placement (new):** exit/entry `pos` set together at click/drop; time = playhead. Does not set path or skater state — correct for MVP.

---

## 3. Element spec (`$defs/elementSpec`)

| Schema field | Studio | Status | Risk |
|--------------|--------|--------|------|
| `code` | builder | write | Combo/seq string — good |
| `type` | inferred | write | Enum wider than builder (e.g. `jump_sequence`, `choreo_sequence`, pair types) — **must not strip unknown types on round-trip** |
| `callSigns` | Protocol detail? | read/gap | `<`, `q`, `!`, etc. — belongs Protocol not builder (locked) |
| `plannedBaseValue` | auto on place | write | |
| `plannedGOE` | — | gap | Protocol display only — OK |
| `pairElement` | — | defer | |

Builder inference (`placement.ts`) maps spin/jump/step seq — does not emit `jump_sequence` or `choreo_sequence`; documents using those types must remain valid when opened.

---

## 4. Skater state (`$defs/skaterState`)

| Field | Studio | Risk |
|-------|--------|------|
| `pos` | place + draw | ok |
| `foot` | — | Future path compiler / entry continuity |
| `edge` | — | Same |
| `facing` | — | Same |

**Do not** require foot/edge in UI for element placement — schema keeps them optional.

---

## 5. Annotations (`$defs/annotation`) — **TS mismatch**

| Schema | `app/src/lib/types.ts` | Action |
|--------|------------------------|--------|
| `body` (string) | `text` | Rename TS → `body` or dual-read on import |
| `anchor` object | flat `atSec`, `eventId`, `pos` | Expand TS `anchor: { eventId?, atSec?, pos?, phraseId?, channelZone?, skaterId? }` |
| `role` enum | `role: string` | Use schema enum in UI select |
| `mediaRef` | missing | Add optional field; UI defer |
| required `anchor` | optional fields | UI must allow event-only, time-only, or pos-only anchors |

Rendering today uses `ann.pos` — imports with only `anchor.pos` may not show until unpack normalizes.

---

## 6. Body layer (`body.channels`, `$defs/bodyChannel`, `bodyKeyframe`)

Entire subsystem **not in Studio**. Schema design is intentionally parallel to events (zones: head, torso, arms, free_leg; keyframes at `atSec` with `pose`, `quality`, optional `eventId` / `skaterId`).

**Risk:** any export path that omits `body` when unchanged is OK; export that **drops** `body` from loaded docs is a regression — verify pack/unpack preserves unknown subtrees.

---

## 7. Theatrical (`$defs/theatricalSpec`)

| Field | Studio |
|-------|--------|
| `intent` | not authored |
| `focus` | not authored |
| `propRef` | not authored |

Timeline track reserved in DESIGN_STUDIO.md — creation UI deferred.

---

## 8. Partnering (`$defs/partnering`) + roster

Deferred for singles MVP. **Risk:** opening a pairs demo must not corrupt `partnering` blocks — store updates should be event-scoped merges, never replace whole events from partial forms.

---

## 9. Package manifest (`.edges` zip)

Separate from choreo doc but affects Studio:

| Field | Studio |
|-------|--------|
| `ruleset.catalogues` | engine data |
| `assets[]` | audio round-trip |
| `program.formatVersion` | must match doc |

---

## 10. Prioritized UI backlog (schema-driven)

1. **Types alignment** — Annotation anchor/body; preserve unknown JSON on import (strip only at export if needed).
2. **meta.notes** + wire **athlete ruleset → program.ruleset** on export.
3. **Annotation authoring** — role + body + anchor modes (event / time / ice click).
4. **pathCurve** authoring + snap to element anchors (§DESIGN_STUDIO §6).
5. **Timeline drag** for `time.startSec` / duration.
6. **Phrases + beatMap** on music track.
7. **Body channels** — expression track.
8. **Theatrical beats** — intent picker from vocabulary pack.
9. **Pairs** — roster + partnering inspector.

---

## 11. Over-restriction checklist (use before each new form)

- [ ] Can the UI represent every enum value in schema, or does it preserve unknown values on read?
- [ ] Does saving an event wipe optional subtrees (`partnering`, `pathCurve`, `callSigns`)?
- [ ] Are anchors optional combinations supported (time-only cues)?
- [ ] Is athlete local state clearly separated from document `meta` / `ruleset`?
- [ ] Does placement refuse valid codes outside roster (grey-out is advisory only)?

---

*Next: implement types alignment + annotation UI spec as a short addendum to DESIGN_STUDIO §7 after placement + Bézier land.*
