# EDGES — Project Status Tracker

*Last updated: 2026-07-17 — Phases 1–3 shipped (package, app shell, planner MVP).*

## Current Goal
- Harden planner (Bézier drawing UX, body lanes, annotation editing) and grow catalogue profiles.

## North Star
- A declarative program document is the standard; coach-to-coach transfer = `.edges` package opened in another EDGES instance. Planner generates; projections render inside EDGES only.

## Ideas / Backlog
- Real music file in reference fixture (not 2s silent placeholder)
- Body-channel timeline lane (v0.2 layer)
- Optimizer panel in app

---

## 2026-07-17 — Data-driven compliance + CI modularity gate
- **Why:** Compliance checker hardcoded Junior Ladies profile; need code/data separation enforced.
- **What shipped:** `data/manifest.json` registry, `data_loader.py`, `compliance.py` + `scoring.py` (pure engine), profile resolved from `ruleset.id`, spin rules via profile `match` fields, `ci_gate.py` + GitHub Actions, TS `registry.ts`.
- **Guarantee / result:** `uv run python scripts/ci_gate.py` passes; adding a profile = manifest entry + JSON file, no engine edit.
- **Next / Open Q:** Profile `extends` inheritance; more profiles (Senior, Novice).

## 2026-07-17 — Phases 1–3: package + app + planner MVP
- **Why:** Coach-to-coach is EDGES→EDGES interchange, not flat SVG export.
- **What shipped:**
  - **Phase 1:** `package.schema.json`, `package_lib.py`, `pack_program.py` / `unpack_program.py` / `validate_package.py` / `roundtrip_package.py`; fixture `example.junior-ladies-sp.edges`
  - **Phase 2:** Svelte app (`app/`) — open `.edges`, synchronized rink + timeline, live TES + compliance, music playback
  - **Phase 3:** Path drawing (polyline), inspector edits, Share → `.edges`; schema `pathCurve` (Bézier v0.4 additive)
- **Guarantee / result:** `uv run python scripts/roundtrip_package.py` passes; `cd app && npm run build` succeeds; reference program scores 30.80 in app.
- **Next / Open Q:** Bézier authoring UX; annotation layer UI; more compliance profiles.

## 2026-07-17 — Repo layout + git init
- **Why:** Files lived flat in `config/` with scripts assuming that directory as CWD; no version control.
- **What shipped:** `data/` tree, `scripts/paths.py`, `pyproject.toml`, `progress.md`, `project.mdc`.
- **Guarantee / result:** Engine scripts run from repo root.

## Layout

```
data/schema/          choreo, athlete, package schemas
data/catalogues/      SOV, turns, pairs, physics
data/profiles/        compliance profiles
data/fixtures/        programs + .edges packages
scripts/              Python engine + package tools
app/                  EDGES Studio (Svelte + Vite)
docs/PACKAGE.md       interchange format
```

**Verify:**
```bash
uv run python scripts/ci_gate.py
uv run python scripts/score_engine.py
cd app && npm run dev
```
