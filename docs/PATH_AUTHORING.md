# Path authoring — current state & UX assessment

*Handoff doc for agents. As of 2026-07-25.*

## What it is

Paths are the **blade tracing** on the rink — cubic Bézier curves stored as `pathCurve` on program events. They connect movement anchors (element entry/exit, transitions, steps, etc.) and drive timeline glide clips, playback skater motion, map reveal, and ice-coverage sampling.

**North-star fit:** signature visual layer of the product; export-friendly because curves are native SVG geometry.

---

## Data model (brief)

| Concept | Detail |
|---------|--------|
| **Primary field** | `ProgramEvent.pathCurve: { kind: 'bezier', segments: CubicSegment[] }` |
| **Legacy** | `path: Point[]` polyline — still renders as fallback; cleared when Bézier is saved |
| **Segment** | `p0`–`p3` control points in rink meters |
| **Leg storage** | **One leg per anchor pair**, stored on the *from* event (earlier in time). Multi-hop chains split into multiple owners via `splitPathIntoLegs` / `repairPathLegs` on load/save |
| **Snap** | `SNAP_THRESHOLD_M = 1.4` to any event `entry`/`exit` anchor |
| **Glide speed** | Athlete profile → `glideSpeedMps` (default 5.5 m/s) → path length → estimated duration |

Key files: `app/src/lib/studio/pathDraw.ts`, `pathTimeline.ts`, `pathMetrics.ts`, `skaterTrajectory.ts`, `store.ts`.

---

## User flows

### Draw (new path)

1. **Arm:** Design bar **Draw path** (requires selected event), or rink context menu **Draw path…**
2. **Session:** `drawMode` + `pathDrawSession` — top bar shows *"Drawing path for {label} · Esc to cancel"*
3. **On rink:** click ice to append Bézier segments; snap ring on hover; drag square handles (p1/p2) or endpoint circles (p0/p3)
4. **Multi-leg:** clicking a new snapped anchor commits the completed leg and continues from that anchor (e.g. Tw→Ch→Mo)
5. **HUD** (`PathDrawHud.svelte`, Design tab while drawing): **Target › Anchor** pills (target = timeline-newest element), point count, `m · ~s` metrics, warnings, **Save / Undo / Cancel**
6. **Commit:** Save → `repairPathLegs`, ice coverage sync, optional glide refit. Cancel → restores snapshots. Esc → cancel. **Design tab switch** → `disarmPathDrawSession` (auto-save when pref on; bar shows "Path autosaved")

### Edit (existing path)

1. **Arm:** ElementEditor **Edit path**, or rink menu **Edit path…**, or timeline path-clip right-click → rink menu
2. **Mechanism:** `beginPathDrawSession(id, { edit: true })` — loads leg segments, same HUD and handle UI as draw
3. **Not available from Design bar** — toolbar only starts *new* draw on selected event

### Delete / clear

- ElementEditor **Delete path** or rink menu **Clear path** → `clearEventPath` + leg repair (**disabled while auto-connect is on** — paths are managed by placement)
- **Delete element** (⌫ / context menu / ElementEditor) → `deleteEvent` runs `clearPathsTouchingAnchor` before removing the row: every stored leg that starts at or snaps to the deleted anchor is stripped (normalized per-owner storage and legacy multi-leg chains on one event). `repairPathLegs` runs with `harvestInferredLegs: false` so timeline neighbours are **not** auto-connected across the gap.

### Element drag (outside path session)

- Dragging event markers moves linked path endpoints only (`moveEventOnRinkPreservingPaths`) — bend handles translate with anchor, tangents are **not** re-derived

### Playback

- Skater dot glides along `pathCurve` across full inter-element gap
- Path stroke reveals progressively (`stroke-dashoffset`); unskated map content dimmed
- See `docs/PLAYBACK.md`

### Timeline integration

- Movement lane shows dashed path clips: `{m} m · ~{s} s` per leg
- `pathTimeConflict.ts` warns/blocks when glide windows overlap event windows (optional `blockPathTimeOverlap` pref, default off)

---

## UI entry points

| Surface | Actions |
|---------|---------|
| Design bar (`BuilderPane`) | Draw path / Cancel draw |
| ElementEditor (Edit tab) | Edit path, Delete path |
| Rink context menu | Draw path…, Edit path…, Clear path, metrics line |
| Rink map (`ProgramMap`) | Click/drag in session; right-click menu **blocked** during session |
| Timeline Movement lane | Path clips; right-click opens rink menu with leg label |
| Top bar | Session hint + Esc |
| Config (Personalization) | Path authoring: auto-connect, auto-save, glide refit, ripple timeline moves; block path-time overlap |
| Timeline pane header | **Ripple** chip (same pref as Personalization) |

---

## UX strengths

1. **Visually on-brand** — teal blade trace, dashed draft, handle vocabulary (squares = bend, circles = endpoints) reads as intentional drawing tool
2. **Live feedback** — snap preview ring, anchor chain pills in HUD, real-time length/duration from glide speed
3. **Forgiving cancel** — multi-owner snapshot restore on cancel (tested in CI)
4. **Multiple discovery paths** — design bar, rink menu, inspector, timeline clips all reach path actions
5. **Playback payoff** — drawn paths immediately animate skater + map reveal; strong "this is the program" moment
6. **Timeline coupling** — path clips sit on Movement lane with physics duration; conflicts surfaced in placement analysis
7. **Anchor-preserving drag** — moving elements outside edit session keeps curve shape (no tangent re-derive surprise)
8. **Non-blocking time warnings** — snapping to non-adjacent elements warns but allows save (coach override)

---

## UX shortcomings & risks

### Mode model (highest friction)

| Issue | Detail |
|-------|--------|
| **Draw = Edit session** | Edit reuses draw session machinery (`editing: true`); HUD title says **Editing path** vs **Drawing path** |
| **Element drag blocked** | While session active, cannot drag element markers on rink — **only remaining PLAN §9 E2 gap** |
| **Toolbar asymmetry** | Design bar starts draw only; edit requires inspector or context menu — easy to miss |
| **Context menu blocked** | Right-click on rink disabled during session — can't pivot to another element without cancel |

### Discoverability & mental model

| Issue | Detail |
|-------|--------|
| **Leg ownership invisible** | Storage on *from* event is correct internally but coaches think "path belongs to this element" — Edit path on incoming leg works via `findPathOwnerEventId` but is not explained in UI |
| **Multi-leg chaining** | Tw→Ch→Mo behavior is powerful but implicit; no explicit "leg complete" affordance beyond anchor pills |
| **Handle semantics** | Hint says "drag square handles to bend" — p0/p3 endpoint drag behavior less obvious |
| **No path without selection** | Draw path requires a selected event first (design bar path) |

### Undo / workflow interruptions

| Issue | Detail |
|-------|--------|
| **Global undo clears session** | Program undo/redo drops active path session |
| **Placement mutual exclusion** | Starting placement ghost cancels path session |
| **Undo granularity** | HUD Undo = one point; no single-gesture undo for whole edit session (PLAN E5 partial) |

### Validation & physics

| Issue | Detail |
|-------|--------|
| **Warnings don't block** | Non-adjacent anchor snap warns but saves — can create timeline/logic oddities |
| **Overlap blocking off by default** | `blockPathTimeOverlap` pref defaults off; glide cutting into event windows is hint-only unless enabled |
| **Jump physics hints ≠ path** | `placementPhysics.ts` guides jump *placement*, not curve shape or entry speed into a leg |

### Path authoring prefs (Personalization → Path authoring)

| Pref | Default | Behavior |
|------|---------|----------|
| `autoPathOnPlacement` | on | Straight leg pred→new on rink staging; **Clear path** disabled while on |
| `autoSavePaths` | on | Disarm (tab switch, bar Cancel draw) commits; Esc still cancels |
| `autoRefitPathGlide` | on | Pushes **movement-lane tail** later when glide exceeds gap — after placement, path save, tail rink drag |
| `rippleTimelineMoves` | on | Shifts all events at/after moved start by same delta (DAW ripple) |

**Target vs Anchor:** coaches draw from the **newest** element (Target) toward the previous (Anchor). Labels use `resolvePathDrawRoles` — not path storage owner id.

### Polish gaps (filed / partial)

- Per-leg stroke reveal on multi-hop playback (backlog)
- Replace-mode rink highlight while armed (unrelated but adjacent authoring flow)
- Legacy polyline still in schema/render path
- No visual distinction between draw vs edit session states

---

## Filed spec not yet built

**`docs/PLAN.md` §9 — Edit path mode (E1–E6)**

Dedicated mode: arm from top bar or context menu; element markers remain draggable; path handles on separate hit layer; Save/Cancel with full-session undo; draw mode unchanged.

**Current status:** partial — edit via draw session + endpoint-preserving drag outside session. E2 and E5 are the main gaps.

---

## CI / regression coverage

| Test | What it guards |
|------|----------------|
| `path-legs-test.ts` | Leg split, normalize, repair, multi-click curves |
| `path-draw-cancel-test.ts` | Multi-owner cancel restore |
| `path-draw-roles-test.ts` | Target = newest; anchor = predecessor |
| `path-glide-refit-test.ts` | Glide gap refit plan |
| `timeline-ripple-test.ts` | Ripple shift on timeline move |
| `path-preserve-test.ts` | Endpoint preservation on element drag |
| `path-time-conflict-test.ts` | Timeline placement vs glide windows |
| `skater-trajectory-test.ts` | Playback position + reveal |

Run: `uv run python scripts/ci_gate.py`

---

## Suggested UX directions (for next agent)

1. **Split draw vs edit chrome** — edit mode label, dimmed non-participating elements, element drag enabled
2. **Unify entry** — Design bar contextual: "Draw path" vs "Edit path" based on selection + leg resolution
3. **Leg affordances** — timeline clip ↔ rink leg highlight; show storage owner in HUD ("Leg: Spin → Step")
4. **Session-safe undo** — don't drop path session on program undo; or explicit "Revert edits" in HUD
5. **Stronger validation opt-in** — surface `blockPathTimeOverlap` when warnings fire; consider blocking non-adjacent snap by default with override

---

## Key file index

```
app/src/lib/studio/pathDraw.ts          — Bézier math, snap, legs, session helpers
app/src/lib/store.ts                    — begin/save/cancel path session
app/src/lib/components/studio/ProgramMap.svelte
app/src/lib/components/studio/PathDrawHud.svelte
app/src/lib/components/studio/RinkContextMenu.svelte
app/src/lib/components/design/ElementEditor.svelte
app/src/lib/components/BuilderPane.svelte
app/src/lib/studio/pathTimeline.ts
app/src/lib/studio/skaterTrajectory.ts
docs/PLAN.md §9
docs/PLAYBACK.md
docs/STUDIO_CHROME.md (path clip chrome)
```
