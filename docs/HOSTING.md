# Hosting & delivery

*How EDGES reaches coaches. The program (`.edges`) is never hosted by us in v1 — only the app.*

## Mental model

| Thing | Where it lives |
|-------|----------------|
| **App** (Studio UI + TS engine) | Static files served into the browser |
| **Program** (`.edges` package) | Coach's device; shared via AirDrop, email, Drive, etc. |
| **Rules** (catalogues, profiles) | Bundled in the app build (via `data/manifest.json`) |

Coach-to-coach transfer does **not** require a server. A server only answers: *"where do I open EDGES?"*

## Delivery ladder (in order)

### 1. Local development (now)
```bash
cd app && npm run dev
```
`http://localhost:5173` — single machine, for building and testing.

### 2. Static web host (first ship)
```bash
cd app && npm run build   # → app/dist/
```
Upload `app/dist/` to a **static host** (no database, no server code):

- [Netlify](https://www.netlify.com) — `netlify.toml` in repo root
- Alternatives: Vercel, Cloudflare Pages, GitHub Pages

Coaches visit a URL → app loads in browser → Open / Share `.edges` locally. Programs stay on their machines.

**Privacy:** we host the tool, not skater programs. Aligns with `GOVERNANCE.md`.

### 3. PWA (installable web — rinkside, no App Store)
Same static host + service worker:

- "Add to Home Screen" on iPad
- Offline use at the rink after first load
- Still no backend; still local `.edges` files

### 4. Native shell (optional, later)
Wrap the **same** web app:

- **Tauri** — desktop / macOS installable
- **Capacitor** — iOS App Store path

Not a rewrite — a native window around the existing Studio.

### 5. Backend (defer)
Only if we need accounts, cross-device sync, or a shared program library. Explicitly out of v1 (`ARCHITECTURE.md`). Raises governance scope (consent, retention, minors).

## What we are not doing

- Hosting program data in the cloud (v1)
- SVG/PDF "export" as the coach-to-coach artifact — `.edges` is the faithful artifact; a PDF
  handoff sheet exists as a lossy fallback for coaches without the app
- Starting native Swift/UIKit before the web app is proven

## Deploy (Netlify)

Repo includes `netlify.toml`. Connect the Git repo in Netlify:

- Build command: `cd app && npm ci && npm run build`
- Publish directory: `app/dist`

Preview deploys on PR; production on `main`.

`netlify.toml` sets `base = "app"` (monorepo build directory) and `publish = "dist"` → output is `app/dist/`.

**SPA 404 tradeoff:** the catch-all redirect returns `index.html` with 200 for unknown paths — standard SPA pattern. Hashed asset URLs that do not exist may still get HTML; verify critical `/assets/*` paths after deploy.

**Security headers:** CSP and related headers in `netlify.toml` enforce near-zero egress after load (see `docs/PRIVACY.md`).

**Home deploy:** G1 identity rewrite + D4 smoke on the live URL — see the internal pre-deploy checklist.

### Smoke checklist (root-domain deploy)

1. `cd app && npm ci && npm run build`
2. Upload `app/dist/` (or connect Netlify to the repo — config matches above)
3. Open the site URL at the **domain root** (not a subpath — v1 assumes root hosting)
4. Library screen loads; fonts render without `fonts.googleapis.com` requests
5. Open sample program → Studio loads

### Viewport

Studio is designed for **~960px+ width** (docked layout). **720–960px** auto-switches to floating panes (usable, cramped). Below ~720px the library collapses further; Studio is not a phone layout — Rinkside is the boards surface.
