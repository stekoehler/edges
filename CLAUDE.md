# EDGES

Figure skating choreography suite. Svelte/TypeScript app (`app/`) over a declarative program
document, with a Python 3.12/uv reference engine.

## Project rules

`.cursor/rules/project.mdc` is the **single source of truth** for this project's rules — shared
by Cursor and Claude Code. Edit it there; do not duplicate or fork its content into this file.

@.cursor/rules/project.mdc

## Cold start

Read in this order before acting: `progress.md` → `docs/PLAN.md` → `docs/ARCHITECTURE.md`.

## Gates

- `uv run python scripts/ci_gate.py` — modularity + Python↔TS parity. Run before merge.
- `cd app && npm run check` — svelte-check + `tsc`. A type error is a failing build.
