# Dependency license inventory

*G2 gate artifact. Generated from `scripts/license_inventory.py` against `app/package-lock.json`.*

**Last audited:** 2026-07-27

## Scope

| Bundle | Shipped in Netlify deploy? | Source |
|--------|---------------------------|--------|
| Production npm tree | Yes (bundled into `app/dist/`) | `app/package-lock.json` |
| Self-hosted fonts / icons | Yes (static assets) | `app/public/fonts/`, `materialSymbols.ts` |
| Python (`jsonschema`) | No (CI/reference only) | `pyproject.toml` / `uv.lock` |

**Verdict:** No GPL/AGPL-incompatible production npm dependencies. No flagged items requiring dependency swap. Attribution gaps closed via `THIRD_PARTY_NOTICES` at repo root.

---

## Production npm (direct + transitive)

17 packages in the runtime tree (4 direct deps). **Coach handoff PDF** (`jspdf`, `svg2pdf.js`) loads via dynamic import on export — MIT, not on initial page load path.

| Package | Version | License | Notes |
|---------|---------|---------|-------|
| ajv | 8.20.0 | MIT | Direct — JSON schema validation |
| ajv-formats | 3.0.1 | MIT | Direct |
| fflate | 0.8.3 | MIT | Direct — `.edges` zip |
| web-audio-beat-detector | 8.2.37 | MIT | Direct — beat detection |
| @babel/runtime | 7.29.7 | MIT | Transitive |
| automation-events | 7.1.19 | MIT | Transitive |
| broker-factory | 3.1.15 | MIT | Transitive |
| fast-deep-equal | 3.1.3 | MIT | Transitive |
| fast-unique-numbers | 9.0.27 | MIT | Transitive |
| fast-uri | 3.1.4 | BSD-3-Clause | Transitive |
| json-schema-traverse | 1.0.0 | MIT | Transitive |
| require-from-string | 2.0.2 | MIT | Transitive |
| standardized-audio-context | 25.3.77 | MIT | Transitive |
| tslib | 2.8.1 | 0BSD | Transitive |
| web-audio-beat-detector-broker | 5.0.15 | MIT | Transitive |
| web-audio-beat-detector-worker | 6.0.14 | MIT | Transitive |
| worker-factory | 7.0.50 | MIT | Transitive |

**Export-only (dynamic import on PDF handoff):** `jspdf`, `svg2pdf.js`, and transitive MIT deps (`pako`, `svgpath`, `iobuffer`, etc.).

**Flagged:** none.

**Stefan decisions:** none required (accept all).

---

## Self-hosted static assets

| Asset | Path | License | Attribution |
|-------|------|---------|-------------|
| Nunito Sans | `app/public/fonts/*.woff2` | SIL Open Font License 1.1 | Required — see `THIRD_PARTY_NOTICES` |
| Material Symbols paths | `app/src/lib/studio/materialSymbols.ts` | Apache 2.0 | Not required (Google); noted in notices |

---

## Python CI (not shipped)

| Package | License | Notes |
|---------|---------|-------|
| jsonschema | MIT | `scripts/compliance.py`, `ci_gate.py` — not in static deploy |

Transitive Python deps (attrs, referencing, rpds-py, jsonschema-specifications) are MIT or similar permissive licenses.

---

## Source maps

Vite default: **no source maps** in production build (`vite.config.ts` has no `build.sourcemap`). Decision: keep off for v1 — documented in `docs/PRIVACY.md`.

---

## Regeneration

```bash
uv run python scripts/license_inventory.py
uv run python scripts/license_inventory.py --json
```
