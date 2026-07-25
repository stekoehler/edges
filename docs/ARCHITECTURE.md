# ChoreoCode / EDGES — Product Architecture

*Engine/runtime constraints: `RUNTIME.md`. Hosting/delivery: `HOSTING.md`. Engine handoff: `PLAN.md`.*

## The decision that shapes everything: v1 is the planner

**v1 surface = the choreographer's planning canvas, with export as a first-class output.**

Rationale (user's call, and it's right): the coach-to-coach exchange is not a surface, it's an
*export format* — a button, not an app. The planner is the only surface that GENERATES documents;
the exchange and the viewer only consume them. Build the generator and the others fall out for free.
A good planner *produces* exactly the artifact coach #1 sends to coach #2.

Consequence: we're committing to the hardest surface (desktop-class canvas app, closer to Figma
than to a form). That's deliberate and correct — it's the load-bearing one.

## Stack

- **Web app, TypeScript.** A skating program is a 2D vector drawing + a timeline; SVG and canvas are
  native to the browser; one build reaches every platform. Wrap later with Tauri/Capacitor for an
  installable offline iPad/desktop app if rink-side use demands it. Do NOT start native — it forces
  a platform choice early and can't run the engine everywhere.
- **Rink + tracings = SVG.** Rink is a static backdrop; each event's `path` is an SVG path element.
  Export is nearly free because the document's geometry already *is* SVG geometry.
- **Timeline = synchronized second view** under the rink, reading the same events by `time`
  (seconds + beat). Scrub links the two.
- **Engine = standalone TypeScript library** the UI imports. Python in `scripts/` mirrors scoring, compliance, optimizer, ice coverage, music, age groups, governance, and custom profiles for CI parity — TS is the product runtime.
- **UI framework:** **Svelte 5** (shipped in `app/`).

## Backend: NONE in v1 (deliberate, not a shortcut)

Author locally, score/check locally, export a file. The document IS the shareable artifact — the
coach-to-coach transfer achieved as file export, no server. This is the cleanest expression of
"the file is the source of truth." See `HOSTING.md` for how the **app** is delivered (static web
host) vs how **programs** move (`.edges` files on coaches' devices).

A backend earns its place only later, for: accounts, cross-device sync, serving ruleset editions,
collaboration. Defer until one of those is actually needed.

## FIRST technical decision: path primitive (was open item O2)

Promoted from "eventually" to "before any canvas code." The moment the canvas lets someone draw an
edge, the curve primitive it emits becomes permanent in real documents. A planner cannot ship on
straight polylines (the examples' polylines were always placeholder).

**Recommendation: each stroke = a sequence of cubic Bézier segments.**
- What SVG paths use natively → export is a direct pass-through, no translation.
- Expresses skating edges and lobes faithfully.
- Every drawing/geometry library speaks them.

This is the first thing to build. It's a schema change to `event.path` (from point[] to a
bezier-segment representation) — additive/opt-in so existing polyline docs still read.

## Rules update model: auto-DETECT, notify, human-PUBLISHES, never auto-APPLY

The intuitive "autofetch latest ISU rules" is wrong and dangerous: silently swapping the rules that
scoring/compliance depend on would re-value scored programs overnight or fail yesterday-legal
programs, with no announcement — in a domain where an edition is tied to a season AND an authority.

Correct model (like a package manager):
1. A small **watcher** monitors the ISU communications page and flags when something new is posted.
   Honest scope: it detects "new PDF posted" and pings a human. It does NOT reliably parse ISU PDFs
   (posted irregularly, inconsistent format).
2. A human (you, or a federation maintainer) turns the PDF into a **ruleset package** — same process
   as this session's 2025-26 catalogue build — and **publishes** it as an available edition.
3. Users see "2026-27 available," choose when to adopt. Existing programs stay **pinned** to their
   authored edition (via `ruleset.id` / `sovTableId`) until deliberately migrated. Nothing silently
   re-values or breaks.

This is a **package-maintainer role**, not a magic pipeline. Naming it honestly avoids building
something that silently corrupts users' work. It's the concrete form of the "content pipeline"
open item, and it's where custom federation rulesets (DEU, per PAIRS_AND_RULESETS.md) also live —
the maintainer publishes ISU editions AND federation variants (which use profile `extends`).

## Surfaces roadmap (all over the one engine/document)

1. **Planner / Studio (v1)** — rink canvas + timeline + element/body/beat placement + live score/compliance
   + export. **Shipped** in `app/` (floating panes, path authoring, music, theme system). Rinkside pending.
2. **Export** — a feature of the planner: the document is n-dimensional (space×2, time, semantics,
   music, +body/pairs), so export is a **projection system**, not a single file — multiple
   synchronized views (rink map, timeline, body lanes, annotation overlay, score sheet), each an
   honest lossy projection. Full n-D **document** is the real deliverable; visuals render from it.
   See `EXPORT_PROJECTIONS.md`. This IS surface "coach-to-coach."
3. **Viewer** (skater/parent) — read-only render + tracker. Trivial once the renderer exists.
4. **Optimizer** — known-elements × scoring; can run in-browser over the engine.
5. **Backend** (if/when needed) — accounts, sync, ruleset distribution service.

## Immediate build order when we resume on the app

*Updated 2026-07-25. User-locked sequence — see `progress.md` Current Goal.*

1. ~~**Finish the Bézier primitive (O2 / schema v0.4).**~~ — **shipped**
2. ~~**Wire physics metadata into placement hints (O20 Tier 1).**~~ — **shipped** (`placementPhysics.ts`)
3. ~~**Governance gate before any import.**~~ — **shipped** (`docs/GOVERNANCE_GATE_SCOPE.md`)
4. ~~**Optimizer-in-UI**~~ — **shipped** (Protocol advisor panel)
5. ~~**Music pipeline M1–M4**~~ — **shipped** (`docs/MUSIC_PLAN.md`; M5 swap deferred)
6. **Rinkside** — glanceable phone projection (`DESIGN_HANDOVER.md`); next major surface

**Also shipped (2026-07-23–25):** Config surface WP-A–F (Settings overlay, preferences, durations, glyphs, requirements schema); WP-G compliance G1–G7 + custom profile rule builder R0+R1. See `docs/EDGES_CONFIG_SURFACE_PLAN.md`, `docs/COMPLIANCE_PLAN.md`.

**Still filed but not blocking Rinkside:** edit path dedicated mode (draw-session edit shipped); coach export projection; pairs/ice-dance Studio enablement; annotation authoring UI; body-channel lane; G4b gold fixtures.

## Module map (living detail)

Product code lives under `app/src/lib/`. The authoritative module inventory for the document spine is **`app/src/lib/document/ARCHITECTURE.md`** (14 domain stores, read/mutation seam for future Rinkside). Broader layout:

| Area | Path | Role |
|------|------|------|
| Document + stores | `document/` | Program spine, domain stores, read/mutation barrels |
| Engine | `engine/` | Score, compliance, optimizer, custom-profile evaluators |
| Compliance UI | `compliance/` | Custom profile editor, rule templates |
| Package | `package/` | `.edges` I/O, format version, normalize |
| Data | `data/registry.ts` | Manifest resolution |
| Governance | `governance/` | Consent gate |
| Preferences | `preferences/` | Coach-local prefs seam |
| Theme | `theme/` + `studio/studioTheme.ts` | Chroma + material pipeline |
| Music | `music/` | Beat detection, beat map |
| Studio | `studio/` | Autosave, path draw, ice coverage, placement physics |
| Components | `components/` | Studio + Settings Svelte surfaces |
| Facade | `store.ts` (~184 lines) | Re-export barrel — components import here |
