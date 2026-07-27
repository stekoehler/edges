# EDGES — agent handoff brief

*Cold-start summary for agents joining mid-stream. Last updated: 2026-07-26.*

**Read first:** `progress.md` (Current Goal + journal) → this file → task-specific docs below.

---

## North star

Declarative **program document** (`.edges`) is the standard. Coach-to-coach exchange = send the file,
open in EDGES. TypeScript runtime in the browser; Python in `scripts/` is reference + CI parity only.
No backend in v1.

**v1 surface = Studio** (desk, dense planning canvas). **Rinkside** = second surface (phone, boards,
read-first) — **planned, zero UI shipped**.

---

## What ships today (Studio)

| Area | Status |
|------|--------|
| **Library** (launch screen) | Shipped — vault + recents, skater-grouped list, `manifest.library` stamp (`docs/EDGES_LIBRARY.md`) |
| Rink + Bézier path draw/edit | Shipped |
| Timeline (elements, movement, music, chapters, notes) | Shipped |
| Music M1–M4 | Shipped; M5 swap deferred |
| Theme / appearance (shipping themes, material layer) | Shipped |
| Scoring + compliance + custom profiles | Shipped (G4b gold fixtures deferred) |
| Rule builder | R0+R1 jumps + R2a duration rows; R2b spins next |
| Optimizer advisor (Protocol) | Shipped |
| Governance consent gate | Shipped |
| Settings overlay (WP-A–F) | Done |
| Storage keystone | Closed — file bindings, recovery, LKG (`docs/STORAGE_KEYSTONE_REPORT.md`) |
| UI scale presets (Default / Large) | Shipped (`docs/UI_SCALE.md`) |
| File menu | New / Open / Share / Versions / Clear / **Library…** |
| Context → Program | Competition context, ruleset, program notes (`meta.notes`) |

**Not built:** Rinkside UI, coach export *projection* (visual handoff), pairs/ice-dance Studio UI,
full annotation authoring, body-channel lane, PWA, runtime JSON Schema validation.

---

## Architecture (Rinkside-relevant)

- **Document spine:** `app/src/lib/document/` — 14 domain stores; `store.ts` is a thin facade (~184 lines).
- **Read/mutation seam (R4):** `document/read.ts` vs `mutations.ts`. Rinkside must import **read only**
  until a capability deliberately adds mutation (live-notes is the planned first exception).
- **Rules are data:** 24 profiles, 11 catalogues via `data/manifest.json`.
- **Format SOT:** program `0.4` at `data/format/version.json`; TS migrates on load.
- **Commercial seam:** Rinkside = paid surface; shared core = AGPL. Separate bundle/entry point
  (decided — see `docs/RINKSIDE_BUILD_PLAN.md`).

---

## Current goal & active fork

**Current Goal #6: Rinkside** — not started (next major surface).

**Parallel (lower priority):** compliance R2b (spin rule grids), G4b gold fixtures, coach export projection,
copy audit (`docs/copy/COPY_CATALOG.tsv`).

**Deferred:** pairs/ice-dance UI, music M5, beat detection Tier 2, accessibility remediation (audit on
record — `docs/ACCESSIBILITY_AUDIT.md`).

---

## Rinkside planning — start here

| Doc | Purpose |
|-----|---------|
| **`docs/RINKSIDE_BUILD_PLAN.md`** | Locked concept, RS-0…RS-6 staging, build decisions |
| **`docs/RINKSIDE_ACCESSIBILITY.md`** | Per-RS a11y checklists, journey scorecard, `A11Y-R###` findings |
| `docs/DESIGN_HANDOVER.md` | Visual identity + Rinkside design mandate |
| `docs/EXPORT_PROJECTIONS.md` | Projection model (handoff vs glance) |
| `app/src/lib/document/ARCHITECTURE.md` | Read/mutation seam contract |
| `docs/PLAYBACK.md` | Transport, skater, map reveal |

**Locked Rinkside concept (summary):** composable 1–3 panes (Sequence, Map, Notes), music transport
pinned bottom, scrub-to-navigate, read-first; separate entry point; `read.ts` only until live-notes.

**Suggested first package:** RS-0 + RS-1 — shared-core packaging, Rinkside entry scaffold, reactive read
plumbing (no panes yet).

---

## Verification

```bash
uv run python scripts/ci_gate.py
cd app && npm run dev
```

~116 CI steps; no browser E2E — scripted tests in `app/scripts/*-test.ts`.

---

## Known debt (don't fix opportunistically)

- `athleteId` / ghost `meta.athleteId` round-trip gaps
- Store WP-01 P2 hygiene (`docs/WP01_KNOWN_ISSUES.md`)
- Path draw: element drag blocked during edit session (PLAN E2)
- Schema validation at runtime — deferred

---

## Maintainer context

Stefan is domain expert (figure skating), not engineer. Report in plain language; flag product decisions
with options. `progress.md` is the running journal; don't relitigate deliberate design choices in
`.cursor/rules/project.mdc`.
