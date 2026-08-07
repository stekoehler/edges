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

## Share links — declined for now, and what would reopen it (2026-08-06)

The obvious next step from a coach's point of view is a **share link**: send a URL, no attachment.
It was considered properly and not taken. Recording why, so it is not relitigated from scratch.

**A link that carries the program needs one of three transports.**

1. *Hosted blob.* Encrypt in the browser, upload the ciphertext, put the key in the URL fragment —
   fragments are never transmitted to a server, so we would hold bytes we genuinely cannot read.
   The strongest claim (*"the author cannot see program content by architecture, not policy"*)
   survives. **`"No backend holds your work"` does not.** It also means a first backend, a retention
   policy, abuse limits, a cost line, and processor status under GDPR — we serve Impressum and
   Datenschutz pages, so that is a real change of posture, not a checkbox.
2. *Program inside the URL fragment.* Architecturally clean — nothing is hosted and the privacy page
   stays literally true. Measured on real files: a reference-only program is **3.7–4.4 KB**, which is
   **5,300–10,700 characters** of base64. Unusable as something a coach pastes into WhatsApp, and
   flatly impossible once music is embedded (**4.7 MB**).
3. *The link as an entrypoint, the file still travelling by their own channel.* What shipped:
   `/open`. Costs the recipient one drag.

**The sharpest argument against hosting** is not the cryptography, which is fine — it is that
encryption protects the program from *us* and does nothing about a forwarded link. A URL pasted into
a coaches' group chat is in that group's hands. Hosting makes the leak scenario in `PRIVACY.md`
*worse* than an attachment, because it mints a durable URL that works for anyone who ever sees it.

**What would reopen it**, in order of how much it would move the decision:

- `.edges` attachments not arriving. It is an extension no mail scanner recognises, and it may be
  stripped or quarantined. **Unknown, and cheap to test** — send real programs to real coaches.
- iPad. Dragging from Mail into Safari is genuinely poor there, and that is the Rinkside audience.
- Propagation evidence: a link in a group of forty coaches is a different distribution object from
  an attachment.

If it is reopened, `/open` is the surface it lands on — a hosted link would fetch, decrypt, and hand
bytes to the flow that already exists. Constraints to lock **before** any of it is built:
reference-only and athlete-stripped packages only (never embedded music — copyright; never athlete
data — minors), hard expiry, and the privacy claim rewritten up front rather than retrofitted.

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

**Cloudflare has retired the Pages project-creation flow from the dashboard** — "Workers & Pages"
now offers only *Create application*, which is the Workers importer. Existing Pages projects still
run; new ones are Workers with static assets. That is why `app/wrangler.jsonc` exists: the settings
that used to be dashboard fields (output directory, 404 behaviour) now live in the repo.

This is not a downgrade. Cloudflare's wording is explicit — *"Requests to static assets are free and
unlimited"* — and `_headers` / `_redirects` use the same syntax and location as Pages. Verified
against a real build with `wrangler dev`.

1. Cloudflare dashboard → **Workers & Pages** → **Create application** → **Import a repository**.
2. Pick the `edges` repo. Production branch `main`.
3. Build settings:
   - Project / Worker name: **`edges`** (must match `name` in `app/wrangler.jsonc`)
   - **Root directory: `app`** — not optional. `package.json` and `wrangler.jsonc` are both there,
     and at the repo root `npm ci` finds nothing and the build dies immediately. Same job as
     `base = "app"` in `netlify.toml`.
   - Build command: **`npm ci && npm run build`**
   - Deploy command: **`npx wrangler@4.119.0 deploy`**
   - There is **no build-output-directory field** here. `assets.directory` in `wrangler.jsonc`
     replaces it, and is relative to that file — `./dist`, not `app/dist`.
4. Environment variables → add **`NODE_VERSION` = `22`** (matches `netlify.toml`; without it the
   build image default applies and may drift).
5. **Save and Deploy.** Note the `<name>.<subdomain>.workers.dev` URL.

The wrangler version is pinned in the deploy command rather than floating on `@latest`, so a
Cloudflare release cannot change the deploy step under us. Bump it deliberately.

### Verify on `workers.dev` BEFORE touching DNS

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

12. Worker → **Settings** → **Domains & Routes** → **Add** → **Custom domain** → `edges-studio.com`. Cloudflare writes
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
- Cloudflare's equivalent duplicate URL (`<name>.<subdomain>.workers.dev`) is handled by the
  `rel="canonical"` tags in each entry HTML, not a redirect. Do not add a Worker script to force it:
  a request that invokes Worker code stops being a free static request and counts against the free
  quota of 100,000/day — trading away the reason for moving.
- **Workers can switch that duplicate off entirely, which Pages could not.** Once the custom domain
  serves, disable the `workers.dev` route (Settings → Domains & Routes) and the duplicate URL stops
  existing. Do it *after* cutover, not before — it is the URL the pre-DNS verification runs against.

## Desktop delivery — deliberately not a download (yet)

The macOS app is **published to GitHub Releases and not linked from the landing page.** Anyone who
wants it can find it; nobody is offered it. Three reasons, worst first:

1. **No auto-update.** Every copy downloaded is frozen at the version it was built from. On the web
   a fix is live on the next deploy; a download you cannot update is the opposite property.
2. **Not notarized, so it looks broken.** Ad-hoc signing lets the app *run* (macOS refuses to
   execute a wholly unsigned binary on Apple Silicon), but without notarization Gatekeeper tells the
   user it cannot be verified. Some will read that as malware. On a landing page that trades a
   working web app for a scary dialog.
3. **It splits a funnel that works.** "Open Studio" is one click to the real thing. A download is
   choose, download, drag, right-click-open, dismiss a warning.

**Gate for putting a download on the landing page, in order:** notarization (Apple Developer,
$99/yr — deliberately deferred while monetization is unproven) → auto-update channel → then
advertise. Until all three, desktop is something you hand to a coach, not something you publish.

Distributing the binary through GitHub Releases is also clean on licensing: the desktop build is
Studio-only (see `app/vite.config.ts`), which is entirely the AGPL layer, so the binary and its
source sit together. See `LICENSING.md`.

### Two config settings that are load-bearing and easy to lose

`tauri.conf.json` is strict JSON and cannot carry comments, so the reasoning lives here.

- **`app.windows[0].dragDropEnabled: false`.** Tauri v2 defaults this to `true`, which makes the
  *native* layer swallow OS file drops — the webview never receives an HTML5 `drop` event, so
  dropping a `.edges` on the window silently does nothing while working perfectly on the web. False
  hands drops to the webview, where `programDrop.ts` handles them the same way on both platforms.
- **`build.beforeDevCommand` must set `EDGES_TARGET=desktop`.** Without it, `tauri dev` serves the
  *web* flavour into WKWebView, which has no File System Access API at all — so
  `fsaaAvailable()` is false and **every file operation is dead in dev** while the built app is
  fine. That combination reads as "the desktop file code is broken" when nothing is wrong but the
  dev command. Only `beforeBuildCommand` had it.

### Known desktop costs (measured, deliberately not fixed)

Both come from the same place: bytes crossing the JS↔Rust bridge are serialised as a JSON array of
numbers by default. Neither is a correctness bug and neither is on the receive path; they are the
first things to look at if the desktop library ever drags with real programs in it.

- **The vault scan reads every file whole to extract a small manifest.** A music-embedded program
  is ~4.5 MB on disk and ~16 MB as JSON on the wire, to pull out roughly 1 KB. Measured at ~400 ms
  per such file on a fast machine. The scan is O(all files in the folder) on every library refresh,
  so a folder of embedded-audio programs is the bad case. Since the 2026-08-07 threading fix this
  no longer freezes the window — it shows the scanning state — and the per-file 3 s timeout now
  actually works, but a timed-out program is one missing from the library. The clean fix is a Rust
  command that reads only the zip's manifest entry; the reason not to is that it would put `.edges`
  format knowledge into a third language alongside Python and TypeScript, against the parity
  discipline (E2, `scripts/ci_gate.py` parity check). Do it only if the scan actually annoys.
- **Saving a music-embedded program builds a multi-million-element JS array** (`Array.from` over
  the bytes in `filePickerBackend.desktop.ts`) before handing it to `write_file_atomic`. That runs
  in the web content process, so it cannot freeze the window, but it can make the page unresponsive
  briefly on save. The fix is Tauri v2's raw binary IPC (`tauri::ipc::Response` / a raw request
  body) instead of JSON on both directions, which would also fix the scan cost above.

### Building a release

```bash
cd desktop && npm run build -- --target universal-apple-darwin
```

Universal (x86_64 + arm64) because the maintainer's Mac is Intel and most coaches' are not. Output
is `desktop/src-tauri/target/universal-apple-darwin/release/bundle/` — `.app` and `.dmg`.

Requires the Rust toolchain (`rustup`). The CI gate builds the desktop frontend flavour and runs the
Rust tests when cargo is present, and **skips them when it is not**, so a fresh clone or a web-only
contributor is not blocked on installing Rust.

## Email on the domain (not set up — decided 2026-08-06)

Owning `edges-studio.com` gives **addressing, not mailboxes**. As of writing the domain has no MX,
SPF or DMARC records — nothing accepts mail for it. A contact address at the domain needs a mail
provider; the registrar does not supply one.

### Recommended shape

**Receiving: Cloudflare Email Routing.** Free, unlimited aliases, five minutes, and the domain is
already in that account. `hello@edges-studio.com` forwards to an existing inbox. Reversible.

**Sending is the harder half** and forwarding does not cover it. Either accept replying from the
existing address, or add a real mailbox — Zoho Mail has a free tier with a custom domain, Fastmail
and Google Workspace are ~$5–7/month.

### Do not self-host this address

A homelab on a residential connection cannot deliver mail reliably, for reasons that are structural
rather than skill-related: outbound port 25 is blocked by essentially every consumer ISP;
residential ranges are pre-listed on Spamhaus PBL *by design* and cannot be delisted; PTR/rDNS is
not settable; and the IP is usually dynamic. Receiving is more forgiving than sending, but sending
is where it fails.

A VPS is a different question — a datacenter IP means settable rDNS and port 25 usually available
on request, so a real mail server is viable. It is still an ongoing commitment (TLS, spam filtering,
patching, and a misconfigured relay gets the domain blacklisted).

**Regardless: this particular address should not be self-hosted**, because it is the **Impressum
contact and the commercial-licensing contact**. German law requires it to work, and the failure mode
is silent — mail does not bounce back to you, it simply never arrives. Boring reliability is the
entire requirement. Self-host something with no consequences instead.

### Order of operations when this is done

1. Set up forwarding, send a test, **confirm it arrives**.
2. Only then swap the address. It is committed in seven files, two of which are legally required to
   be accurate:
   - `app/public/impressum/index.html` — § 5 DDG contact
   - `app/public/datenschutz/index.html` — controller contact
   - `LICENSING.md` — commercial licensing contact
   - `README.md`, `app/index.html`, `app/src/lib/components/studio/HelpShell.svelte`,
     `app/src/lib/components/help/HelpPrivacyLicensing.svelte`
3. Never swap first. A legally-required contact address that bounces is worse than a Gmail one.

### Anti-spoofing while no mail is sent

With no SPF or DMARC published, anyone can forge mail *from* this domain — and the domain now
carries a real legal identity. Two records shut that down:

```
edges-studio.com.        TXT   "v=spf1 -all"
_dmarc.edges-studio.com. TXT   "v=DMARC1; p=reject; rua=mailto:<your inbox>"
```

`-all` says "this domain sends no mail, reject anything claiming to be from it". Compatible with
Cloudflare Email Routing, which only *receives*. **It must be relaxed before sending from the domain
through any provider**, or your own mail will be rejected.

### Smoke checklist (root-domain deploy)

1. `cd app && npm ci && npm run build`
2. Upload `app/dist/` (or connect Netlify to the repo — config matches above)
3. Open the site URL at the **domain root** (not a subpath — v1 assumes root hosting)
4. Library screen loads; fonts render without `fonts.googleapis.com` requests
5. Open sample program → Studio loads

### Viewport

Studio is designed for **~960px+ width** (docked layout). **720–960px** auto-switches to floating panes (usable, cramped). Below ~720px the library collapses further; Studio is not a phone layout — Rinkside is the boards surface.
