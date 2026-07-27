# Rinkside (commercial tier)

Rinkside is EDGES's paid boards surface — a separate bundle from Studio (AGPL).

## License boundaries

| Path | Tier |
|------|------|
| `app/rinkside/**` | Commercial |
| `app/src/rinkside/**` | Commercial |
| `app/src/lib/**` (except `rinkside/`) | AGPL |
| `app/src/App.svelte`, `app/src/main.ts` | AGPL (Studio) |

- **Commercial shell** imports AGPL core read-only until live-notes (RS-5).
- **Shared core** (`document/read.ts`, `document/subscribe.ts`, engine, types) is AGPL.
- CI enforces: no `document/mutations`, no direct `document/core`, no `$lib/store`, no store writes from Rinkside modules.
- AGPL core must not import commercial Rinkside modules (one-way dependency).

New commercial modules use header: `/** @commercial Rinkside surface — see app/rinkside/README.md */`

See `docs/RINKSIDE_BUILD_PLAN.md` for the full build plan.
