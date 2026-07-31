# EDGES · Pre-Deploy Package

**Purpose:** everything that must be true before the first public push and the first real coach opens
Studio — plus an honest sort of what is a gate and what only feels like one.

**Status:** drafted 2026-07-27, to be executed on personal hardware once Stefan is home.

**Ownership is marked on every item.** `[S]` = Stefan only (decisions, accounts, domain knowledge).
`[C]` = delegable to Composer. `[S+C]` = Stefan decides, Composer executes.

---

## How to use this

Items in **§1 Hard Gates** are irreversible-if-missed. They gate the first *push*, not the first coach —
once the repo is public, some of them can no longer be fixed cleanly. Do them first, in order.

**§2 Deploy** is the mechanical work. **§3 First Impression** is what determines whether coach #1 comes
back. **§4** is the sort of Stefan's four added items into gates vs. post-deploy, with reasoning.
**§5** collects decisions only Stefan can make.

---

## §1 · HARD GATES — before the first push

### G1 · Git identity and history rewrite `[S+C]`

**Confirmed problem:** every commit currently carries a work alias as author. A public AGPL repository
whose entire history is authored by a corporate address is a standing argument against the 100%-copyright
claim that the dual-license model depends on. This is cheap now and unfixable-in-public later.

- Rewrite author **and committer** identity across all history (`git filter-repo` with an email callback
  or mailmap; `filter-branch` is deprecated, don't use it).
- Set repo-local `user.name` / `user.email` to the personal identity **before** any new commit, so it
  cannot recur. Do not rely on a global config that the next machine won't have.
- Grep **beyond git metadata** — the alias and any employer references may also sit in: `package.json`
  author/repository fields, LICENSE and copyright headers, README, the AGENTS docs, `.github` templates,
  `Co-authored-by:` trailers, and commit messages referencing internal tickets or systems.
- Confirm no corporate remote remains configured anywhere, submodules included.
- Verify with a fresh `git log --format='%an <%ae> | %cn <%ce>'` across the full history, not just recent
  commits.

**Gate:** zero corporate-identity occurrences anywhere in the repo or its history.

### G2 · Dependency license audit `[C]`

**Not previously on any list, and it is load-bearing.** The dual-license model requires that Stefan can
grant a commercial exemption over the whole work. A dependency whose license is incompatible with that —
GPL-only rather than LGPL, a non-commercial or source-available license, a copyleft obligation he isn't
satisfying, or an attribution requirement not being met — breaks the commercial-license path in exactly
the same way the corporate-copyright problem does, and is equally awkward to discover after publishing.

- Produce a full dependency license inventory, direct **and** transitive, for the production bundle.
- Flag anything that is: GPL/AGPL-incompatible for redistribution under a commercial exemption,
  source-available-but-not-open, non-commercial, unlicensed, or requiring attribution not currently given.
- Note the Python side too if `compliance.py` ships or is distributed.
- Produce a `THIRD_PARTY_NOTICES` file if any dependency requires attribution.

**Gate:** a written inventory with every flagged item either resolved or consciously accepted.
Report-don't-fix — swapping a dependency is Stefan's call.

### G3 · Privacy and network-egress sweep `[C]`

Studio's central claim is *"no accounts, no backend, the author cannot see your data — true by
architecture, not by policy."* That claim must survive inspection by a coach handling minors' training
data, and it must be true on the deployed build, not just the source.

- Enumerate **every** outbound network request the production build can make. There should be
  approximately none after the initial asset load.
- Confirm fonts are self-hosted with no CDN fallback path remaining (this was reported done — verify on
  the built artifact, not the source).
- Confirm no analytics, telemetry, error reporting, source-map upload, or third-party embeds.
- Check for any absolute URLs pointing at development or internal hosts.
- Verify the built bundle contains no secrets, internal paths, or developer machine paths (source maps
  are a common leak here — decide whether to ship them at all).

**Gate:** a one-paragraph statement of what leaves the browser, accurate enough to publish verbatim.

### G4 · Deployment surface review `[C]`

- Confirm the SPA fallback doesn't mask genuine 404s in a way that hides broken asset paths.
- Confirm security headers are configured in `netlify.toml` (CSP is worth it here precisely because the
  legitimate egress set is nearly empty — a strict policy is cheap and makes G3's claim enforceable).
- Confirm no directory listing, no exposed source, no `.env` or config artefacts in `dist`.

---

## §2 · DEPLOY

### D1 · Accounts and remote `[S]`
Personal GitHub account, personal email, personal Netlify account. No SSO, no work identity anywhere in
the chain. Create the repo **private first** — publish only after §1 is green.

### D2 · Home server `[S]`
Stefan's chosen ordering puts this before Netlify. Keep its scope contained: it is a **testing surface**,
not the production host. Two cautions worth holding:
- Don't invest in making it production-shaped (TLS automation, dynamic DNS, uptime work). Under the locked
  portability architecture its real future job is the SyncAdapter prototype, and that isn't needed yet.
- For phone testing specifically, `vite --host` over the LAN needs no server at all and works today.

### D3 · Netlify `[S+C]`
- `netlify.toml` is already structurally correct for a root-domain SPA deploy (base=app, publish=dist,
  SPA fallback). Root-domain means no Vite `base` change is required — confirm that assumption holds
  against the actual domain before building.
- Domain registration and DNS `[S]`.
- Enable branch/deploy previews — this is your staging environment, free, and better than a home server
  for the purpose.
- Confirm the demo/sample absolute `/demo/` paths resolve on the deployed origin.

### D4 · Smoke test `[S]` — on the real URL, not localhost

Run every item on a machine and browser profile that has **never** run EDGES:

1. Cold load. No console errors. Favicon present (was a 404 — verify fixed).
2. Fonts render correctly with the network throttled — confirms self-hosting, catches a CDN fallback.
3. Create a program from empty state. Save to a real file. Reload. Reopen it.
4. **The handoff, end to end:** export `.edges` on machine A, open it on machine B in a different
   browser, confirm every nuance survives. This is the product's whole thesis; test it explicitly.
5. Open a deliberately corrupted `.edges` — confirm clean rejection, not a wrong result and not a crash.
   (Runtime schema validation is reported done; this is the check that proves it.)
6. Force a render error — confirm the error boundary catches it and no white-screen occurs.
7. Safari and Firefox: confirm the honest not-saved-to-file states and the download fallback.
8. Load on a phone. Confirm the degraded-below-720px behaviour is honest rather than broken.

**Gate:** all eight pass on the deployed URL before any coach receives a link.

---

## §3 · FIRST IMPRESSION

You get one first impression per coach, and there are very few coaches.

### F1 · The real demo program `[S — cannot be delegated]`
The bundled fixture (`example.junior-ladies-sp`) is a **12-event / 160s** ISU-legal reference program
with annotations — not a timing stub, but not a fully choreographed marketing asset either (no path
curves, placeholder audio ref).

Build **one** complete program: fully choreographed, properly timed to music, notes written, compliance
passing, a real skater's real material. It is simultaneously the test fixture, the onboarding content,
the export-projection test case, and the entire marketing asset. Only a choreographer can make it.

### F2 · Empty state and first run `[S+C]`
The Library empty state is the true first-run surface. It needs exactly two paths, both obvious:
**create a first program**, or **open an `.edges` someone sent me**. The second path is how the origin
case actually arrives and is easy to under-serve.

Testable on non-coaches: if someone who doesn't skate can't say what the app is for within thirty
seconds of the empty state, a busy coach won't either.

### F3 · Minimum documentation `[S]`
Three short documents. Not a suite — see §4.
1. **What this is** — one page. The handoff problem, and what the tool does about it.
2. **Sending a program to another coach** — the origin-case walkthrough, with a screenshot. This is the
   only workflow that must be documented before launch, because it's the one that involves a second
   person who hasn't been onboarded.
3. **Privacy and licensing** — the "no accounts, nothing leaves your browser" statement (from G3, so it's
   accurate), plus the AGPL position. Needed anyway; also the thing a club or federation will ask for.

---

## §4 · Stefan's four items, sorted

### Coach onboarding / quick UI tour — **SPLIT: content now, tour later**
The content half (F1 demo program, F2 empty state) is a gate and should be built now. The **interactive
tour is not**, and building it pre-deploy is a mistake worth naming: a guided tour is expensive, routinely
skipped, and — the real problem — you cannot design a good one until you've watched a coach get confused
by something *specific*. Built now, it would encode your guesses about what's confusing. Built after one
coach session, it targets real friction. Defer it, and treat any place you feel a tour is *needed* as a
signal that the UI isn't self-evident there yet.

### Comprehensive user documentation suite — **DEFER, keep F3**
Comprehensive docs for a product with zero users answer questions nobody has asked. They are also a large
time sink at precisely the moment the constraint is getting in front of a coach. Ship F3's three
documents; let real questions write the rest. The suite becomes worth building once you have recurring
questions to organise it around — and by then it writes itself.

### Full, deep code audit — **RESHAPE into scoped audits**
"Full and deep" is unbounded and will return a two-hundred-finding report you can't act on, which is the
same as no report. The audits that actually matter before deploy are **G2 (dependency licensing)** and
**G3 (privacy/egress)** — both narrow, both high-stakes, both currently unchecked, neither of which a
general code-quality audit would prioritise.

After deploy, run scoped audits with a decision attached to each: the read-seam/boundary state (still
unresolved from the Rinkside work), the a11y stages that remain, dead code and the deprecated
WelcomeScreen copy catalog. One question per audit, one decision per finding.

### Document cleanup — **PROMOTE. This is correctness, not housekeeping.**
You work by handing documents to agents. Stale documents therefore cause *wrong work* — demonstrated this
session, when a handoff seed asserting "zero Rinkside UI exists" described a surface that was four stages
built. That's a live failure mode, not untidiness.

- Build a **document index** with an explicit status per file: `current` / `stale` / `superseded by X`.
  An agent reading the index should never open a stale doc by accident.
- **Archive or delete** rather than leave in place. A stale doc that merely lacks a "current" stamp will
  still get read.
- Known stale or suspect: the Rinkside handoff seed, `RINKSIDE_BUILD_PLAN.md`,
  `docs/STUDIO_SCHEMA_AUDIT.md`, `AGENT_HANDOFF.md`, `DESIGN_HANDOVER.md`, and the several `*_REPORT.md`
  files describing work now completed.
- **Collapse the `.md` + `.txt` duplication** to one canonical form. Two copies of every document doubles
  the staleness surface and guarantees they diverge.
- Decide what is public in the repo versus private working material. Handoff seeds, audit reports and
  planning docs mostly should not ship in a public AGPL repo — they're noise to a reader and a record of
  your internal reasoning.

---

## §5 · Decisions only Stefan can make

1. **Domain name.** Blocks D3.
2. **Public or private repo at first push.** Recommendation: private until §1 is green, then public.
3. **Language.** Is the UI English-only, and is that acceptable for the German origin-case coach? ISU
   terminology is English, which carries most of the domain vocabulary — but menus, errors, and the F3
   docs are a different question. Decide before the first German coach opens it, not after.
4. **Source maps** — ship or not (G3).
5. **Any dependency flagged in G2** — swap or accept.
6. **Which coach is first**, and whether that contact is the origin case. Frame the ask around the handoff
   problem rather than around the tool.

---

## Constraint reminder

Nothing in §1 or §2 executes until EDGES is on personal hardware with personal accounts. The git history
rewrite (G1) can be prepared as a script now but should be **run on the personal machine**, so the
rewritten history has never existed on corporate infrastructure.
