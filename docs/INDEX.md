# Documentation index

*Status per file: **current** · **stale**. Superseded internal notes are archived
locally and excluded from this repo — see "Archive" at the end.*

Agents and maintainers: read **`progress.md`** first, then this index.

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
| [EDGES_PREDEPLOY_PACKAGE.md](EDGES_PREDEPLOY_PACKAGE.md) | current | Gates before first public push |
| [DEPENDENCY_LICENSE_INVENTORY.md](DEPENDENCY_LICENSE_INVENTORY.md) | current | G2 audit |
| [PRIVACY.md](PRIVACY.md) | current | G3 egress statement |
| [HOME_DEPLOY_CHECKLIST.md](HOME_DEPLOY_CHECKLIST.md) | current | G1 + D4 at home |
| [../THIRD_PARTY_NOTICES](../THIRD_PARTY_NOTICES) | current | Attribution |

**Pre-push hygiene:** `config/local.env.example` removed (no committed env template); `config/local.env` and `config/hub.env` stay gitignored for local overrides only. `docs/TWO_MACHINE_WORKFLOW.md` and `config/hub.env.example` are gitignored too (personal homelab setup details) — see `.gitignore` for the reasoning.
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

Rinkside implementation status: see `progress.md` (RS stages shipped). The original build
plan is archived locally and not published — its opening premise is stale.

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

## Archive — local only, not published

Superseded handoff notes, agent seeds and closure reports live in
`docs/archive/internal/` on the maintainer's machine. They are gitignored and
deliberately absent from this repo: every one is marked "do not use for
cold-start", and several state things that are now simply wrong (Rinkside
"not started", the Library "not shipped").

Nothing in the working tree should link to them. If you are looking for
historical context, `progress.md` and `docs/progress_archive/` are the record.

---

## Other docs (engineering reference)

Long-tail plans, audits, and domain specs in `docs/` not listed above are generally **current** unless
they reference archived paths. Prefer `progress.md` when unsure.
