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

Build status (RS stages shipped) is tracked in the maintainer's internal project journal, not in
this public repo.

## Phone / PWA session

- **Open** — file picker or bundled sample via `loadDevProgram.ts` → AGPL `lifecycle.openEdgesFile`.
- **Persist** — `rinksideSession.ts` wires Studio recovery autosave (IndexedDB workspace) + `edges.rinkside.session.v1` in localStorage (document id + playhead). Restores automatically on boot; flushes on tab hide / phone lock.
- **iOS file picker** — `rinksideFilePick.ts` uses MIME-only `accept` (`application/zip,application/octet-stream`); validates `.edges` after pick.
- **LAN dev (HTTP)** — `lib/crypto/sha256.ts` falls back to pure JS when `crypto.subtle` is unavailable (insecure context). Production HTTPS uses Web Crypto.
- **Menus** — `RinksideMenuPanel.svelte` portals `⋯` dropdowns to `document.body` so they are not clipped by pane `overflow: hidden`.
