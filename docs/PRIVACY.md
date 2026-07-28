# Privacy — what leaves your browser

*Coach-facing summary. Accurate for the static Netlify deploy as of 2026-07-27.
Verify on the deployed build after each release (G3 gate).*

## Publishable statement (verbatim-safe)

When you open EDGES in your browser, the hosting provider delivers the application files
(HTML, JavaScript, fonts, and bundled rules data) from the site you visited. After that
initial load, EDGES does **not** send your programs, skater notes, audio files, or coaching
data to EDGES or to any analytics, telemetry, or error-reporting service. There are no
accounts and no backend that stores your work.

The app may fetch **only same-origin demo fixtures** from the host (`/demo/*` JSON or
`.edges` sample files) when you explicitly open the sample program or demo athlete profile.
Your own programs live on your device: saved through your browser’s file APIs, IndexedDB, or
downloads you choose. Music you attach stays local unless you export it inside an `.edges`
package you send to someone else.

Beat detection and compliance scoring run **in your browser** using bundled JavaScript
(including Web Audio workers). No third-party CDNs, font services, or map tiles are loaded
at runtime. Production builds do **not** ship JavaScript source maps.

---

## Network egress inventory

| Request | When | Data sent |
|---------|------|-----------|
| Initial page load | First visit | Standard HTTP GET for app shell, JS bundles, CSS, fonts, favicon |
| `/demo/example.junior-ladies-sp.edges` or `.json` | "Open sample program" | None (read-only GET of public demo fixture) |
| `/demo/athlete.example.json` | Demo athlete load path | None (read-only GET of public demo fixture) |

**Not present:** analytics, telemetry, Sentry, Google Fonts CDN, external APIs, WebSockets,
`sendBeacon`, or cloud sync.

**Fonts:** self-hosted from `/fonts/*.woff2` ([fonts.css](app/src/lib/theme/fonts.css)).

**Persistence (local only):**

- `localStorage` — theme, layout prefs, library recents, coach appearance import cache
- IndexedDB — working copies, recovery cache, vault index metadata
- File System Access API / download — programs and `.edges` packages on disk you control

---

## Source maps

Vite production builds use the default (`sourcemap` not enabled in
[vite.config.ts](app/vite.config.ts)). **Decision for v1:** do not ship source maps to
production — reduces leak risk of internal paths and keeps egress at zero after load.

---

## Hosting provider

Netlify (or any static host) sees normal web-server logs (IP, user agent, requested URLs for
**app assets**). It does **not** receive program content unless you mistakenly upload programs
to the host (not supported in v1).

---

## Related

- [docs/coach/PRIVACY_AND_LICENSE.md](coach/PRIVACY_AND_LICENSE.md) — coach-facing licensing + privacy
- [HOSTING.md](HOSTING.md) — delivery model
- [GOVERNANCE.md](GOVERNANCE.md) — consent gate for personalization features
