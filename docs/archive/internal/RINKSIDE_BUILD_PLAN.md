# EDGES — Rinkside v0 Build Plan

*The phone surface. Drafted from the locked Rinkside concept, the 2026-07-25 handoff brief, and the
build decisions made this session. Rinkside is EDGES's first commercial-tier feature and its second
surface. Studio is mature; Rinkside has zero UI, so this is a clean start on strong foundations.*

---

## What Rinkside is (and isn't)

A **glanceable, phone-friendly, read-first** surface a coach uses **at the boards** during a session:
cold hands, eyes mostly on the ice, screen checked in 1–2 second glances, and used to run the session
(play music, scrub, follow the running order).

**It is NOT the Studio shrunk.** The discipline that keeps it from becoming that is the *reduced
palette* plus *coach-composed layout* — the coach sees only the one-to-three things they choose, never
Studio's five-surface density. "Composable" here means the coach composes a lean view, not that the
view is dense.

---

## Locked concept (do not relitigate)

- **Composable 1–3 pane layout.** Coach picks any of a small palette into 1–3 slots, any arrangement.
- **Pane palette = 3:** Sequence (chapterized if available, notes inline as expandable subsections),
  Map, General/Live Notes. The score side of Protocol is deliberately absent — not needed at the boards.
- **Music transport permanently pinned** at the bottom across every layout. Not a pane; it's furniture.
- **Scrub-to-navigate:** selecting a chapter/element moves playback there and vice versa. Music position
  and sequence position are one shared state.
- **Read-first, "playback-and-navigate, not edit":** the coach can play, scrub, select — but not mutate
  the program. The one exception is **text live-notes** (see below), the deliberate first mutation.
- **Big touch targets, cold-hands legible.** The one constraint that survives from the original glance
  brief regardless of everything else.

---

## Build decisions made this session

- **Separate entry point, shared AGPL core.** Rinkside is its own surface/bundle, importing the shared
  core through `document/read.ts` — NOT a route inside the Studio app. This keeps the commercial/free
  seam a clean bundle boundary (Rinkside is paid; Studio is free AGPL), keeps the phone bundle lean, and
  is cheap because the read-only seam already exists.
- **Consumes `document/read.ts` only.** No mutation imports until live-notes is deliberately added. This
  is structurally enforced by the R4 CI rule — a Rinkside importing only `read.ts` *cannot* mutate.
- **Reactivity via the known pattern:** subscribe to `program` from `core.ts` (read-only subscription,
  no mutation API), pass snapshots into `read.ts` helpers inside `$derived`/`.subscribe()`, subscribe to
  `currentTime` from the transport store. Optional thin `readSubscriptions.ts` wrapper later — still no
  mutation imports.

---

## Staging

```
RS-0  Shared-core packaging + Rinkside entry-point scaffold   ← enabling; nothing renders yet
          │
RS-1  Read-only projection plumbing (program → panes, reactive)
          │
RS-2  The three panes (Sequence, Map, Notes) — read-only
          │
RS-3  Pane composition system (1-3 slots, pinned transport)
          │
RS-4  Playback + scrub-to-navigate (shared position state)
          │
RS-5  Text live-notes (the first mutation) + round-trip to .edges
          │
RS-6  Handoff (get a program onto the phone) + offline
```

RS-0 through RS-4 are pure read surface — shippable as a genuine glance tool even if RS-5/6 slip.
RS-5 (live-notes) and RS-6 (handoff/offline) are where the harder format and transport questions live.

---

## RS-0 — Shared-core packaging + entry scaffold

- Establish the **shared core** as something two surfaces import cleanly: engine, `document/read.ts`,
  `document/core.ts` read-subscriptions, storage read path. This is the open-core packaging that was
  always coming; Rinkside is what makes it concrete.
- Stand up a **separate Rinkside entry point** (own bundle/build target) that imports the core. Empty
  shell for now — the point is the boundary exists and builds.
- **AGPL/commercial seam:** every module tagged which side it's on. Rinkside shell = commercial; the
  core it imports = AGPL. CI should be able to assert Rinkside imports nothing from the mutation side.
- **Done when:** two build targets exist, share one core, and CI enforces that Rinkside imports only the
  read seam.
- **A11y done when:** [`RINKSIDE_ACCESSIBILITY.md`](RINKSIDE_ACCESSIBILITY.md) RS-0 section ticked + scorecard recorded.

## RS-1 — Read-only projection plumbing

- Wire the reactive read pattern end to end: a loaded `program` → reactive snapshots → ready for panes.
- Confirm playback position (`currentTime`) is subscribable from the Rinkside side without pulling in
  transport *mutation*.
- **Done when:** Rinkside can hold a program and reactively read its sequence, map, notes, and current
  playback time — with zero mutation imports.
- **A11y done when:** [`RINKSIDE_ACCESSIBILITY.md`](RINKSIDE_ACCESSIBILITY.md) RS-1 section ticked + scorecard recorded.

## RS-2 — The three panes (read-only)

Build each pane as a standalone read-only component over the projection:

- **Sequence:** the running order, chapterized if chapters exist, big rows, current element highlighted
  as playback moves. Notes inline as expandable subsections per element.
- **Map:** the path/pattern on the ice, phone-legible. Reuse Studio's trajectory rendering where the
  read seam allows; do not import its editing.
- **Notes:** whole-program / general notes.

Cold-hands legibility and big touch targets are acceptance criteria here, not polish.

- **A11y done when:** [`RINKSIDE_ACCESSIBILITY.md`](RINKSIDE_ACCESSIBILITY.md) RS-2 section ticked (all three panes) + journey scorecard rows for sequence/map/notes.

## RS-3 — Pane composition system

- 1–3 slots, coach places any palette pane in any slot, with the **music transport pinned** across all.
- **Pane mechanics on a narrow screen** (the open question from the concept doc): vertical stack vs.
  resizable splits. Portrait-first (a phone at the boards is held portrait); confirm landscape doesn't
  break. **Propose the mechanic, don't assume it** — this is the main UX unknown.
- Layout is a **coach-local preference** (per the sorting rule — it's display, not document), so it
  persists via the preferences layer, not the `.edges` file.
- **A11y done when:** [`RINKSIDE_ACCESSIBILITY.md`](RINKSIDE_ACCESSIBILITY.md) RS-3 section ticked + layout mechanic keyboard policy documented (pass or deferred finding).

## RS-4 — Playback + scrub-to-navigate

- Pinned transport plays the program's music.
- Scrubbing moves sequence position; selecting a sequence element moves playback. One shared position.
- This is where Rinkside becomes a *session console* rather than a static viewer.
- **A11y done when:** [`RINKSIDE_ACCESSIBILITY.md`](RINKSIDE_ACCESSIBILITY.md) RS-4 section ticked + transport journey scorecard row recorded.

## RS-5 — Text live-notes (the first mutation)

- Append-only text notes captured at the boards. This is the **deliberate first crossing** of the
  read-only line — and the moment Rinkside adds a mutation import, on purpose, for this one capability.
- **Format work (coordinate with the manifest/schema thread):** where phone-authored notes live in the
  `.edges` zip and how they merge back on desktop. Append-only fits the additive-only schema rule.
- **Round-trip, not live sync:** notes travel back via the same file/QR handoff, not a server.
- Keep this genuinely minimal — it's the smallest safe mutation, chosen precisely so the editing-later
  foundation gets exercised without opening the whole sync problem.
- **A11y done when:** [`RINKSIDE_ACCESSIBILITY.md`](RINKSIDE_ACCESSIBILITY.md) RS-5 section ticked — label association + live region **required** (first mutation sets the pattern).

## RS-6 — Handoff + offline

- **Getting a program onto the phone:** the file/QR handoff. QR realistically carries a pointer to a
  local-network fetch, not the whole zip — design this deliberately (arena wifi, guest-network device
  isolation are real failure modes). This is the "desktop → phone" plumbing.
- **Offline:** decide if Rinkside v0 needs to work with no network at the boards (likely yes — arena
  wifi is unreliable). If yes, this is where the PWA/offline layer for the Rinkside surface lands.
- **Report the transport reliability tradeoffs** before building — this is the riskiest infra in Rinkside.
- **A11y done when:** [`RINKSIDE_ACCESSIBILITY.md`](RINKSIDE_ACCESSIBILITY.md) RS-6 section ticked + handoff/offline status announcements verified.

---

## Open questions to settle during the build

1. **Pane mechanics (RS-3):** stack, splits, or swipeable — on a real phone, portrait. The main UX unknown.
2. **Map reuse (RS-2):** how much of Studio's trajectory rendering can be consumed through the read seam
   vs. needs a phone-specific lightweight renderer?
3. **Live-notes format home (RS-5):** exact place in the `.edges` zip; coordinate with the still-open
   manifest/schema-version thread so it's one format pass, not two.
4. **Handoff mechanism (RS-6):** QR-to-LAN-fetch vs. direct file transfer; offline in v0 or deferred.
5. **Relationship to the coach export projection** (handoff brief flags this as separately high-priority):
   is Rinkside's read renderer the same one that produces the visual coach-handoff artifact, or just a
   sibling over the same read seam? Worth deciding before RS-2 so the map/sequence renderers are shared
   if they should be.

---

## Cross-cutting

- Rinkside shell is **commercial-tier**; the core it consumes is **AGPL**. Seam is a bundle boundary,
  CI-asserted.
- Read-only until RS-5, enforced by importing only `document/read.ts`.
- Small green commits, CI green including TES parity, report-don't-fix out of scope, stop-and-report
  over silent workarounds.
- `docs/DESIGN_HANDOVER.md`, `docs/EXPORT_PROJECTIONS.md`, `docs/AGENT_HANDOFF.md`, and
  `document/ARCHITECTURE.md` are the reference docs.
- **Accessibility:** per-stage sign-off in [`docs/RINKSIDE_ACCESSIBILITY.md`](RINKSIDE_ACCESSIBILITY.md); policy in [`docs/ACCESSIBILITY.md`](ACCESSIBILITY.md).

---

## Suggested first work-package

**RS-0 + RS-1 together** as the first Composer package: stand up the shared-core packaging, the separate
Rinkside entry point, and the read-only projection plumbing — the enabling work that proves the seam and
the bundle boundary before any pane is designed. Same pattern that worked for the store refactor: build
the foundation the visible work sits on, first.
