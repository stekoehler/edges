# EDGES

Integrated suite for figure skating choreography planning: a declarative program document (`.edges`), live scoring and compliance, path authoring on the rink, and a video-editor-style Studio canvas.

**North star:** the program file is the standard. Coach-to-coach exchange is opening `.edges` in EDGES — not a separate app.

## For coaches

Open EDGES Studio and click **?** in the top bar for in-app Help — what EDGES is, how to send a
program to another coach, and privacy/licensing.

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
| `docs/` | Architecture, hosting, runtime — see [docs/INDEX.md](docs/INDEX.md) |

## Documentation

- [`docs/INDEX.md`](docs/INDEX.md) — document registry
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — product surfaces and module map
- [`docs/RUNTIME.md`](docs/RUNTIME.md) — TS vs Python engine split, CI gate
- [`docs/HOSTING.md`](docs/HOSTING.md) — delivery ladder (local → static → PWA → native shell)

## What ships today

- **Studio** — rink canvas, timeline, Bézier path draw/edit, music M1–M4, theme/appearance, compliance (custom profiles + ISU sign-off), optimizer advisor, governance consent gate, program library
- **Rinkside** — phone boards surface (session-shaped panes, transport, live notes); AGPL/commercial bundle boundary
- **Desktop (macOS)** — Tauri shell around Studio: runs fully offline, native file save with no permission prompts, `.edges` opens by double-click. Built from `desktop/`; see `docs/HOSTING.md`
- **Programs** — local `.edges` files; no backend in v1

## Verify before merge

```bash
uv run python scripts/ci_gate.py
```

The gate runs manifest validation, modularity scans, ~116 Python/TS test steps, theme build, Python↔TypeScript parity, license inventory, and `npm run check` + `build`.

## Licensing

EDGES is **open-core**. Studio, the document model, the engine, and the storage interface are
licensed **AGPL-3.0-or-later** (`LICENSE` holds the full text). **Rinkside**, the phone boards
surface under `app/rinkside/**` and `app/src/rinkside/**`, is a separate commercial tier — its
source is published here for transparency, not under the AGPL grant.

**`LICENSING.md` is authoritative on which files are which.** Read it before relying on the AGPL
grant for any file. Commercial terms: <hello.edges.studio@gmail.com>.
