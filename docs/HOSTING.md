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

**No catch-all (deliberate):** there is no `/* -> /index.html 200` rule. It used to be there, and it
returned the landing page *as a success* for every mistyped URL — which reads to a crawler as
unlimited duplicate pages ("soft 404s") and suppresses indexing. Unmatched paths now fall through to
the branded `app/public/404.html`. Do not re-add it.

**Security headers:** CSP and related headers in `netlify.toml` enforce near-zero egress after load (see `docs/PRIVACY.md`).

**Home deploy:** G1 identity rewrite + D4 smoke on the live URL — see the internal pre-deploy checklist.

## Deploy (Cloudflare Pages) — the migration

**Why we moved.** Netlify's free plan is credit-metered: **15 credits per production deploy** out of
300/month, and the same pool pays for bandwidth (20/GB) and requests. Two consequences. Twenty
deploys a month is not enough while iterating daily. And when the pool empties, *Netlify pauses the
site* — visitors get `Site not available`. A host that can switch EDGES off because a link got
shared is the wrong host for a product whose rule is that a white screen at the boards is a dead
product. Cloudflare Pages: 500 deploys/month, unlimited static bandwidth and requests.

`app/public/_headers` and `app/public/_redirects` are copied to the publish root by Vite. Both hosts
read them, so this repo builds correctly on either — see those files for the per-host reasoning.

### Setup steps

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Pick the `edges` repo. Production branch `main`.
3. Build settings — these differ from Netlify's, because Pages' *root directory* replaces `base`:
   - Framework preset: **None**
   - Build command: **`npm ci && npm run build`**
   - Build output directory: **`dist`**
   - Root directory: **`app`**
4. Environment variables → add **`NODE_VERSION` = `22`** (matches `netlify.toml`; without it the
   build image default applies and may drift).
5. **Save and Deploy.** Note the `<project>.pages.dev` URL.

### Verify on `pages.dev` BEFORE touching DNS

Nothing is live yet at this point — the domain still serves Netlify, so this is a zero-downtime
rehearsal. Do all of it:

6. Landing page loads and the scroll reel animates.
7. `/studio/` loads; open the sample program.
8. `/rinkside/` loads.
9. `/impressum/` and `/datenschutz/` load.
10. **DevTools console shows zero CSP violations.** This is the one that matters — a bad CSP
    white-screens the app in production and no local build reproduces it.
11. A mistyped URL (`/nope`) returns the branded 404, not the landing page.

### Cut over

12. Pages project → **Custom domains** → **Set up a domain** → `edges-studio.com`. Cloudflare writes
    the DNS record itself (same account), replacing the record pointing at Netlify.
13. Wait for the certificate — usually minutes.
14. Confirm the live domain is served by Cloudflare: `curl -sI https://edges-studio.com | grep -i cf-ray`
    returns a header. Then repeat steps 6–11 against the real domain.

### After

- **Do not delete the Netlify site** for at least a week. It is the rollback: repointing DNS back is
  the entire recovery. It also still serves the `edges-studio.netlify.app` → `edges-studio.com` 301,
  which is the only place that redirect can live (`_redirects` matches on path, not hostname).
- **Do not enable Cloudflare Web Analytics.** It is a one-click offer during setup, and
  `app/public/datenschutz/index.html` and Studio's help panel both state that no analytics or
  tracking service is used. Enabling it makes those statements false.
- Cloudflare's equivalent duplicate URL (`<project>.pages.dev`) is handled by the `rel="canonical"`
  tags in each entry HTML, not a redirect. Do not add a `functions/_middleware.js` to force it: a
  request that invokes a Function stops being a free static request and counts against the Workers
  free quota of 100,000/day — trading away the reason for moving.

### Smoke checklist (root-domain deploy)

1. `cd app && npm ci && npm run build`
2. Upload `app/dist/` (or connect Netlify to the repo — config matches above)
3. Open the site URL at the **domain root** (not a subpath — v1 assumes root hosting)
4. Library screen loads; fonts render without `fonts.googleapis.com` requests
5. Open sample program → Studio loads

### Viewport

Studio is designed for **~960px+ width** (docked layout). **720–960px** auto-switches to floating panes (usable, cramped). Below ~720px the library collapses further; Studio is not a phone layout — Rinkside is the boards surface.
