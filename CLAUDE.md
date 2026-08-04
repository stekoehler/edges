# EDGES

Figure skating choreography suite. Svelte/TypeScript app (`app/`) over a declarative program
document, with a Python 3.12/uv reference engine.

## Project rules

`.claude/rules/project.md` is the **single source of truth** for this project's rules — shared by
Claude Code and Cursor. Edit it there; do not duplicate or fork its content into this file.
`.cursor/rules/project.mdc` is a symlink to it, so Cursor sees the same file at the path it
expects.

**It is gitignored — local harness config, not project source.** A fresh clone does not have it.
Create it from the tracked `.claude/rules/project.md.example`, then
`ln -s ../../.claude/rules/project.md .cursor/rules/project.mdc` if you use Cursor. Until you do,
Claude Code runs with no project rules and says nothing about it.

The real file must keep the `.md` extension: Claude Code silently ignores `.mdc` — both via
`@import` and via `.claude/rules/` discovery, which resolves symlinks and then filters on the
*target's* extension. That is why the old `@.cursor/rules/project.mdc` import loaded nothing.
Never turn the symlink back into a second copy, and never rename the real file to `.mdc` —
either way Claude silently runs with no project rules. Verify with `/context` → **Memory files**.

## Cold start

Read in this order before acting: `progress.md` → `docs/PLAN.md` → `docs/ARCHITECTURE.md`.
**`progress.md` and `docs/PLAN.md` are gitignored internal working docs** — present in the
maintainer's checkout, absent on a fresh clone. If missing, start from `docs/ARCHITECTURE.md` and
`docs/INDEX.md` instead.

## Gates

- `uv run python scripts/ci_gate.py` — modularity + Python↔TS parity. Run before merge.
- `cd app && npm run check` — svelte-check + `tsc`. A type error is a failing build.
