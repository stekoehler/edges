# Home deploy checklist

*Execute on personal hardware after Phase 1 prep is merged. Stefan-led items marked `[S]`.*

## G1 · Git identity `[S]`

1. Set `G1_NAME` and `G1_EMAIL` (personal).
2. Run `chmod +x scripts/g1_rewrite_identity.sh && ./scripts/g1_rewrite_identity.sh`
3. Verify: `git log --format='%an <%ae>' | sort -u` — zero corporate emails.
4. Verify: `git grep -i uber` — clean (or only archive/meta references you accept).
5. Confirm `config/local.env.example` is absent — no committed env template ships in the public repo.

## D1 · Accounts `[S]`

- Personal GitHub, personal email, personal Netlify
- Create repo **private first**
- Push rewritten history
- No corporate SSO in the chain

## D3 · Netlify `[S+C]`

- [ ] Connect repo; confirm `netlify.toml` (`base=app`, `publish=dist`)
- [ ] Register domain + DNS
- [ ] Enable deploy previews on PRs
- [ ] Confirm `/demo/example.junior-ladies-fs.edges` resolves on deployed origin
- [ ] Confirm `/rinkside/` loads
- [ ] Favicon present (`/favicon.svg`)

## D4 · Smoke test on live URL `[S]`

Run on a machine/browser profile that has **never** run EDGES:

| # | Check | Pass |
|---|-------|------|
| 1 | Cold load — no console errors; favicon | ☐ |
| 2 | Fonts with network throttled — no CDN fallback | ☐ |
| 3 | Create program → save to real file → reload → reopen | ☐ |
| 4 | Handoff: export `.edges` machine A → open machine B, different browser | ☐ |
| 5 | Corrupt `.edges` — clean rejection, no crash | ☐ |
| 6 | Force render error — error boundary, no white screen | ☐ |
| 7 | Safari + Firefox — honest not-saved states, download fallback | ☐ |
| 8 | Phone — below 720px degraded but honest | ☐ |

**Gate:** all eight before any coach receives a link.

## F1 · Complete demo program `[S]`

Build one fully choreographed program with real music timing, notes, compliance passing.

**Done, 2026-08-03** — replaced the bundled demo with a 30-event Junior Ladies Free Skate, real
public-domain music (Grieg's "Morning Mood," Musopen recording, tempo-nudged to fit), passing
compliance, schema-valid:

- `app/public/demo/example.junior-ladies-fs.json` / `.edges`
- `data/fixtures/example.junior-ladies-fs.json` (mirror)

`app/public/demo/example.junior-ladies-sp.*` was removed (the FS program replaced it as the
bundled first-run demo). `data/fixtures/example.junior-ladies-sp.json` stays, deliberately
untouched — a separate structural test fixture (~18 scripts depend on it), with known
unrealistic paths, never coach-facing.

## Coach launch `[S]`

After D4 green + F1 ready:

1. Flip repo public (if desired)
2. Add screenshot to `docs/coach/SEND_A_PROGRAM.md`
3. Send link to first coach — frame around **handoff problem**
4. Log session friction for deferred tour/docs

## Phone testing without home server

```bash
cd app && npm run dev -- --host
```

Open LAN URL on phone — sufficient for Rinkside checks. No TLS/DNS home server required.
