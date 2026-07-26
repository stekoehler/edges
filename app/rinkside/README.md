# Rinkside (commercial tier)

Rinkside is EDGES's paid boards surface — a separate bundle from Studio (AGPL).

- **This folder** (`app/rinkside/`) is the commercial shell entry point.
- **Shared core** (`app/src/lib/document/read.ts`, engine, types) is AGPL — imported read-only until live-notes (RS-5).
- CI enforces that Rinkside code must not import `document/mutations`, `document/core` writables, or the Studio mutation barrel.

See `docs/RINKSIDE_BUILD_PLAN.md` for the full build plan.
