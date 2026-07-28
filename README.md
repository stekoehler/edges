# EDGES

Integrated suite for figure skating choreography planning: a declarative program document (`.edges`), live scoring and compliance, path authoring on the rink, and a video-editor-style Studio canvas.

**North star:** the program file is the standard. Coach-to-coach exchange is opening `.edges` in EDGES — not a separate app.

## For coaches

- [What is EDGES?](docs/coach/WHAT_IS_EDGES.md)
- [Send a program to another coach](docs/coach/SEND_A_PROGRAM.md)
- [Privacy and licensing](docs/coach/PRIVACY_AND_LICENSE.md)

## Quick start

**Prerequisites:** [uv](https://docs.astral.sh/uv/) (Python 3.12), Node.js (for `app/`).

```bash
# Clone, then from repo root:
uv sync                          # Python deps (reference engine + CI)
uv run python scripts/ci_gate.py # Full merge gate — run before merging

cd app && npm install && npm run dev   # Studio at http://localhost:5173
```

**Typecheck / build (app only):**

```bash
cd app && npm run check    # svelte-check + tsc
cd app && npm run build    # production bundle → app/dist/
```

## Repository layout

| Path | Role |
|------|------|
| `app/` | **EDGES Studio** + **Rinkside** — Svelte 5 + Vite; TypeScript runtime engine |
| `data/` | Catalogues, compliance profiles, schemas, fixtures (`data/manifest.json` registry) |
| `scripts/` | Python reference engine + `ci_gate.py` |
| `docs/` | Architecture, design system, plans — see [docs/INDEX.md](docs/INDEX.md) |
| `progress.md` | **Start here** for current status, goal, and journal |

## Cold-start reading order

1. [`progress.md`](progress.md) — Current Goal, active workstreams, recent journal
2. [`docs/INDEX.md`](docs/INDEX.md) — document registry (current vs archive)
3. [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — product surfaces and module map
4. [`docs/RUNTIME.md`](docs/RUNTIME.md) — TS vs Python engine split, CI gate

Domain-specific: [`docs/DESIGN_IDENTITY.md`](docs/DESIGN_IDENTITY.md), [`docs/COMPLIANCE_PLAN.md`](docs/COMPLIANCE_PLAN.md), [`docs/EDGES_LIBRARY.md`](docs/EDGES_LIBRARY.md), [`docs/PATH_AUTHORING.md`](docs/PATH_AUTHORING.md).

## What ships today

- **Studio** — rink canvas, timeline, Bézier path draw/edit, music M1–M4, theme/appearance, compliance (custom profiles + ISU sign-off), optimizer advisor, governance consent gate, program library
- **Rinkside** — phone boards surface (session-shaped panes, transport, live notes); AGPL/commercial bundle boundary
- **Programs** — local `.edges` files; no backend in v1

## Verify before merge

```bash
uv run python scripts/ci_gate.py
```

The gate runs manifest validation, modularity scans, ~116 Python/TS test steps, theme build, Python↔TypeScript parity, license inventory, and `npm run check` + `build`.
