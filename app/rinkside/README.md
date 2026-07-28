# Rinkside (commercial tier)

Rinkside is EDGES's paid boards surface — a separate bundle from Studio (AGPL).

## License boundaries

| Path | Tier |
|------|------|
| `app/rinkside/**` | Commercial |
| `app/src/rinkside/**` | Commercial |
| `app/src/lib/**` (except `rinkside/`) | AGPL |
| `app/src/App.svelte`, `app/src/main.ts` | AGPL (Studio) |

- **Commercial shell** imports AGPL `read.ts` + narrow mutation seams: `transportControl.ts` (playback), `boardsNotesControl.ts` (RS-5 live-notes append only).
- **Shared core** (`document/read.ts`, `document/subscribe.ts`, engine, types) is AGPL.
- CI enforces: no `document/mutations`, no direct `document/core`, no `$lib/store`, no `addAnnotation` / `updateProgram` in commercial modules.
- AGPL core must not import commercial Rinkside modules (one-way dependency).

New commercial modules use header: `/** @commercial Rinkside surface — see app/rinkside/README.md */`

See `docs/archive/internal/RINKSIDE_BUILD_PLAN.md` (archived) and `progress.md` for build status.
