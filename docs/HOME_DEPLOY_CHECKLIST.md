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
- [ ] Confirm `/demo/example.junior-ladies-sp.edges` resolves on deployed origin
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
Replace or supplement:

- `app/public/demo/example.junior-ladies-sp.json`
- `app/public/demo/example.junior-ladies-sp.edges`
- `data/fixtures/example.junior-ladies-sp.json` (mirror)

Current bundled fixture: 12 events / 160s reference — not coach #1's marketing asset.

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
