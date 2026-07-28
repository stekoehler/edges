# Documentation index

*Status per file: **current** · **stale** · **archive** (moved to `archive/internal/`).*

Agents and maintainers: read **`progress.md`** first, then this index. Do not open **archive** docs for forward work.

---

## Start here

| Doc | Status | Notes |
|-----|--------|-------|
| [../progress.md](../progress.md) | current | Journal + Current Goal |
| [../README.md](../README.md) | current | Repo overview |
| [ARCHITECTURE.md](ARCHITECTURE.md) | current | Surfaces, module map |
| [RUNTIME.md](RUNTIME.md) | current | TS vs Python, CI gate |
| [PLAN.md](PLAN.md) | current | Forward task queue (partial) |

---

## Pre-deploy (2026-07-27)

| Doc | Status | Notes |
|-----|--------|-------|
| [EDGES_PREDEPLOY_PACKAGE (1).md](EDGES_PREDEPLOY_PACKAGE%20(1).md) | current | Gates before first public push |
| [DEPENDENCY_LICENSE_INVENTORY.md](DEPENDENCY_LICENSE_INVENTORY.md) | current | G2 audit |
| [PRIVACY.md](PRIVACY.md) | current | G3 egress statement |
| [HOME_DEPLOY_CHECKLIST.md](HOME_DEPLOY_CHECKLIST.md) | current | G1 + D4 at home |
| [../THIRD_PARTY_NOTICES](../THIRD_PARTY_NOTICES) | current | Attribution |

**Pre-push hygiene:** `config/local.env.example` removed (no committed env template); `config/local.env` stays gitignored for local overrides only.
| [../LICENSE](../LICENSE) | current | AGPL-3.0 + commercial note |

---

## For coaches (launch)

| Doc | Status | Notes |
|-----|--------|-------|
| [coach/WHAT_IS_EDGES.md](coach/WHAT_IS_EDGES.md) | current | F3 — what this is |
| [coach/SEND_A_PROGRAM.md](coach/SEND_A_PROGRAM.md) | current | F3 — handoff walkthrough |
| [coach/PRIVACY_AND_LICENSE.md](coach/PRIVACY_AND_LICENSE.md) | current | F3 — privacy + AGPL |

---

## Studio

| Doc | Status | Notes |
|-----|--------|-------|
| [DESIGN_IDENTITY.md](DESIGN_IDENTITY.md) | current | Visual language (Rinkside section partially stale) |
| [DESIGN_CONTROLS.md](DESIGN_CONTROLS.md) | current | Control grammar |
| [STUDIO_CHROME.md](STUDIO_CHROME.md) | current | Pane shell |
| [EDGES_LIBRARY.md](EDGES_LIBRARY.md) | current | Program library |
| [PATH_AUTHORING.md](PATH_AUTHORING.md) | current | Bézier paths |
| [COMPLIANCE_PLAN.md](COMPLIANCE_PLAN.md) | current | Compliance pillar |
| [HOSTING.md](HOSTING.md) | current | Static deploy ladder |
| [PACKAGE.md](PACKAGE.md) | current | `.edges` format |
| [GOVERNANCE.md](GOVERNANCE.md) | current | Consent gate |

---

## Rinkside

| Doc | Status | Notes |
|-----|--------|-------|
| [RINKSIDE_ACCESSIBILITY.md](RINKSIDE_ACCESSIBILITY.md) | current | RS a11y sign-off |
| [../app/rinkside/README.md](../app/rinkside/README.md) | current | Bundle boundary, licensing |

Rinkside implementation status: see `progress.md` (RS stages shipped). Archived build plan:
[archive/internal/RINKSIDE_BUILD_PLAN.md](archive/internal/RINKSIDE_BUILD_PLAN.md).

---

## Design system / theme

| Doc | Status |
|-----|--------|
| [COLOR_TOKENS.md](COLOR_TOKENS.md) | current |
| [MATERIAL_LAYER.md](MATERIAL_LAYER.md) | current |
| [APPEARANCE_PANEL.md](APPEARANCE_PANEL.md) | current |
| [DARK_MODE_PLAN.md](DARK_MODE_PLAN.md) | current |
| [DESIGN_SYSTEM_ARCHITECTURE.md](DESIGN_SYSTEM_ARCHITECTURE.md) | current |

---

## Archive — internal only (`archive/internal/`)

Do **not** use for cold-start. Historical closure reports and agent seeds.

| Doc | Why archived |
|-----|--------------|
| [AGENT_HANDOFF.md](archive/internal/AGENT_HANDOFF.md) | Rinkside "not started" — wrong |
| [RINKSIDE_BUILD_PLAN.md](archive/internal/RINKSIDE_BUILD_PLAN.md) | Opening premise stale |
| [DESIGN_HANDOVER.md](archive/internal/DESIGN_HANDOVER.md) | Rinkside "not designed" — wrong |
| [EDGES_LIBRARY_UI_SEED.md](archive/internal/EDGES_LIBRARY_UI_SEED.md) | Library shipped |
| [STUDIO_SCHEMA_AUDIT.md](archive/internal/STUDIO_SCHEMA_AUDIT.md) | 2026-07-17 audit |
| [EDGES_COACH_SETTINGS_EXPORT_SEED.md](archive/internal/EDGES_COACH_SETTINGS_EXPORT_SEED.md) | Handoff seed |
| [STORAGE_KEYSTONE_REPORT.md](archive/internal/STORAGE_KEYSTONE_REPORT.md) | Closure report |
| [KEYSTONE_VERIFICATION_REPORT.md](archive/internal/KEYSTONE_VERIFICATION_REPORT.md) | Closure report |
| [KEYSTONE VERIFICATION.md](archive/internal/KEYSTONE%20VERIFICATION.md) | Work-package prompt |
| [STORAGE KEYSTONE.md](archive/internal/STORAGE%20KEYSTONE.md) | Work-package prompt |
| [KEYSTONE_VERIFICATION_MANUAL.md](archive/internal/KEYSTONE_VERIFICATION_MANUAL.md) | Manual checklist |
| [WP02_REPORT.md](archive/internal/WP02_REPORT.md) | Closure report |

---

## Other docs (engineering reference)

Long-tail plans, audits, and domain specs in `docs/` not listed above are generally **current** unless
they reference archived paths. Prefer `progress.md` when unsure.
