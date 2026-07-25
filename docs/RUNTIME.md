# Runtime architecture — engines, data, compliance

*Structural constraints for all engine and hosting work.*

## Principle: rules are data, engines are dumb

| Layer | Role | Location |
|-------|------|----------|
| **Document** | Source of truth (program JSON) | `.edges` package / `program.json` |
| **Data** | Catalogues, profiles, manifest | `data/` |
| **Runtime engine** | Score, compliance, package I/O | `app/src/lib/` (TypeScript) |
| **Reference engine** | Spec + CI parity | `scripts/` (Python) |
| **CI gate** | Modularity + parity + smoke tests | `scripts/ci_gate.py` |

Engine code must **never** hardcode edition-specific filenames (`profile.junior-ladies-sp.json`, `catalogue.elements.2025-26.json`). Resolution goes through `data/manifest.json`.

## TypeScript = product runtime

The Svelte Studio imports the TS engine client-side. Python is **not** in the browser.

**TS layout (product runtime):**

| Area | Path |
|------|------|
| Core engine | `app/src/lib/engine/` — score, compliance, optimizer, custom-profile evaluators |
| Data resolution | `app/src/lib/data/registry.ts` — manifest → profiles, catalogues |
| Package I/O | `app/src/lib/package/` — `.edges` pack/unpack, format version, normalize |
| Studio parity | `app/src/lib/studio/` — ice coverage, placement physics, age groups |
| Music | `app/src/lib/music/` — beat map math |

- **Extend features in TS first** (scorer, checker, package).
- **Mirror in Python** (`scripts/`) for reference + parity tests until we drop Python engine checks.
- `uv run python scripts/ci_gate.py` runs **Python ↔ TypeScript parity** on the reference fixture (TES 30.80, compliance verdict).

## Compliance resolution

1. Program carries `ruleset.id` (e.g. `isu.singles.2025-26.junior.ladies.sp`).
2. `data/manifest.json` maps that id → `profiles/profile.*.json`.
3. Checker loads profile data; spin/jump rules come from profile fields (`match`, `count`, etc.).
4. No profile in manifest → explicit fail (not silent default).

### Adding a requirements profile

1. Author `data/profiles/profile.<slug>.json` with matching `profileId`.
2. Register in `data/manifest.json` → `profiles`.
3. Run `uv run python scripts/ci_gate.py` — orphan/unregistered files fail CI.
4. No engine code change.

## CI gate (`scripts/ci_gate.py`)

Authoritative inventory — do not duplicate here. As of 2026-07-25 the gate runs **~116 steps** (`run_cmd` invocations in `ci_gate.py`), including:

1. Manifest validation (entries exist, `profileId` matches keys, no orphan profile files).
2. Engine modularity scan (banned hardcoded paths in engine modules).
3. Script data-access scan (non-allowlisted scripts must use `data_loader.py`).
4. Python smoke tests (score, compliance reference + adversarial, package round-trip).
5. **TS ↔ Python parity** on reference Junior Ladies SP.
6. Theme pipeline (`theme:build`, derivation/parity/studio-theme tests, color-literals guard).
7. Domain tests (music, path, governance, builder, novice profiles, …).
8. App typecheck + production build.

GitHub Actions: `.github/workflows/ci.yml`.

## Governance (compliance beyond ISU rules)

`GOVERNANCE.md` — consent, minors, import gates. **v1 gate shipped 2026-07-18** — see `GOVERNANCE_GATE_SCOPE.md`.
Personalized features enforce `provenance.consent.status` in code. Static hosting does not remove this obligation for future import features.

## Related docs

- `HOSTING.md` — delivery ladder (local → static → PWA → native shell)
- `PACKAGE.md` — `.edges` interchange format
- `PLAYBACK.md` — transport, rink skater, map reveal during play
- `DARK_MODE_PLAN.md` — theme mode axis + dark derivation
- `COLOR_TOKENS.md` — anchor roles and lane map
- `ARCHITECTURE.md` — product surfaces and schema decisions
- `PLAN.md` — full handoff and backlog
