# Documentation index

Most of what used to live under `docs/` is now a maintainer-local working doc — see "Internal
working docs" below. This index tracks what's actually public in the repo.

---

## Public docs

| Doc | Notes |
|-----|-------|
| [../README.md](../README.md) | Repo overview, quick start |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Surfaces, module map |
| [RUNTIME.md](RUNTIME.md) | TS vs Python engine split, CI gate |
| [HOSTING.md](HOSTING.md) | Static deploy ladder |
| [PACKAGE.md](PACKAGE.md) | `.edges` interchange format |
| [PRIVACY.md](PRIVACY.md) | Egress / data-handling statement |
| [GOVERNANCE.md](GOVERNANCE.md) | Consent gate |
| [DEPENDENCY_LICENSE_INVENTORY.md](DEPENDENCY_LICENSE_INVENTORY.md) | Third-party license audit |
| [../THIRD_PARTY_NOTICES](../THIRD_PARTY_NOTICES) | Attribution |
| [../LICENSE](../LICENSE) | AGPL-3.0 + commercial note |
| [../app/rinkside/README.md](../app/rinkside/README.md) | Rinkside bundle boundary, licensing |

For coach-facing "what is this / how do I send a program / privacy" content: open EDGES Studio →
**?** in the top bar. That content lives in the app now, not as static docs.

---

## Internal working docs — local only, not published

Design-in-progress reasoning, plans, audits, acceptance checklists, and the project journal
(`progress.md`, `docs/PLAN.md`, `docs/DESIGN_IDENTITY.md`, `docs/COMPLIANCE_PLAN.md`, and most of
the rest of `docs/`) are gitignored as of 2026-08-04 — real value to the maintainer and to agents
picking up cold-start context locally, no value to a repo visitor, and several read as personal
design decisions or agent-interaction summaries that don't belong on a public AGPL project's front
page.

History is preserved (`git rm --cached`, not deleted) — every one of these files still exists on
disk and in git history, just not in the tracked tree going forward. See `.gitignore` for the
exact pattern; new docs dropped into `docs/` default to internal unless explicitly excepted there.

---

## Archive — local only, not published

Superseded handoff notes, agent seeds and closure reports live in `docs/archive/internal/` on the
maintainer's machine — a separate, older category from the "internal working docs" above: these
are not just unpublished, they're actively stale ("do not use for cold-start"; several state
things that are now simply wrong, e.g. Rinkside "not started", the Library "not shipped").

Nothing in the working tree should link to them. If you are looking for historical context,
`progress.md` and `docs/progress_archive/` are the record (maintainer-local).
