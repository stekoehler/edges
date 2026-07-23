# Age groups & PCS defaults — design note

*Filed 2026-07-18. Not a hard blocker for scoring-engine v1; manual PCS override always works.*

## Problem

EDGES today exposes a single `ageGroup` picker (`juvenile` → `senior`) used for glide-speed presets and (planned) PCS baselines. That ladder is a **coarse US/Canada-style competitive shorthand**, not a complete model of how skaters are grouped in the real world.

Two gaps:

1. **ISU categories start late.** International competition uses Juvenile / Advanced Novice / Junior / Senior (and pairs/dance equivalents). Our list mixes domestic labels (`pre-novice`, `intermediate`) with ISU-ish names without mapping either cleanly.

2. **Domestic age groups are jurisdiction-specific.** Germany (DEU), USA, Canada, UK, etc. each define different names, age cutoffs, and test-track levels for skaters **before** they reach ISU-track junior. An 8-year-old in a local Grundstufe / Snowkids / Basic Skills program is not well served by `juvenile` (4.25 PCS components) — coach observation: **PCS components are often in the 2–3 range** at that stage.

## Current behaviour (v0)

| Surface | Source |
|---------|--------|
| Context pane `ageGroup` (Athlete tab) | `AGE_GROUP_OPTIONS` in `types-athlete.ts` |
| Glide speed auto | `GLIDE_SPEED_BY_AGE_GROUP` (`glideSpeed.ts`) |
| PCS baseline | Coach-entered in Design → PCS tab; zeros if unset (`normalizeAthleteProfile`) |
| Planned PCS-by-age | **Not shipped** — table discussed for scoring engine; see below |

Manual PCS fields always win. Scoring v1 can ship with coach-typed values (e.g. 2.5 / 2.25 / 2.5 for an 8-year-old) without waiting on presets.

## Target model (dedicated pass — not v1)

Separate **three axes** instead of one overloaded dropdown:

| Axis | What it varies | Example |
|------|----------------|---------|
| **Jurisdiction / ruleset family** | Which domestic ladder applies | `deu`, `usfs`, `skate-canada`, `isu` |
| **Domestic level** | Named step on that ladder | DEU Grundstufe, US Aspire, `pre-preliminary`, … |
| **ISU track** (optional) | Once on international path | Advanced Novice, Junior, Senior |

PCS (and glide-speed) presets resolve from **jurisdiction + level**, with ISU track as a fallback when domestic level is absent.

```text
athlete.jurisdiction?: 'deu' | 'usfs' | 'skate-canada' | 'isu' | ...
athlete.domesticLevel?: string   // catalogue id, not free text
athlete.ageGroup?: string        // legacy / display; deprecate when catalogues land
```

Preset catalogues live in **data** (`config/` or `data/catalogues/age-groups.*.json`), not hardcoded TS — same discipline as SOV tables.

## PCS default ladder (working assumptions until catalogues exist)

Illustrative only — **coach must override** for real programs. Lower rows reflect domestic pre-ISU reality; upper rows ISU-track planning.

| Stage (informal) | Typical age | Co / Pr / Sk (planning) | Notes |
|------------------|-------------|-------------------------|--------|
| **Grassroots / learn-to-skate** | ~6–9 | **2.50 / 2.25 / 2.50** | Shipped as `grassroots` in `AGE_GROUP_OPTIONS` |
| Pre-juvenile / early domestic | ~9–11 | 3.25 / 3.00 / 3.25 | |
| Juvenile (domestic) | ~11–13 | 4.25 / 4.00 / 4.25 | Current `juvenile` preset |
| Novice / pre-novice | | 5.00–5.50 | |
| Intermediate | | 5.75 / 5.50 / 5.75 | |
| Junior (ISU) | | 6.75 / 6.50 / 6.75 | Reference competitive junior |
| Senior (ISU) | | 7.50 / 7.25 / 7.50 | |

**Segment factor** stays tied to **program segment** (`short` → 1.0, `free` → 1.67), not age.

## Acceptance criteria (future pass)

- [ ] Jurisdiction picker + domestic level catalogue (at least **DEU + US** seed data)
- [ ] Grassroots / sub-juvenile PCS row (~2–3 components) distinct from `juvenile`
- [ ] `resolvePcsBaseline(profile, segment)` documents `source: age-preset | manual | mixed`
- [ ] Glide-speed presets keyed same way (or shared age-band id)
- [ ] Migration: existing profiles keep manual PCS; `ageGroup` maps to nearest band until coach re-saves
- [ ] No silent wrong PCS for minors — UI labels presets as **assumption**

## Not in scope for this pass

- Parsing federation membership or birthdate to auto-select level
- Competition import mapping domestic categories (see `DATA_IMPORT_AND_PCS.md`)
- Pairs / ice dance age ladders

## Related

- Scoring engine plan: TES + PCS = TSS in Protocol panel (`progress.md` 2026-07-18)
- PCS risk budget: `docs/DATA_IMPORT_AND_PCS.md`
- Glide speed by age: `app/src/lib/studio/glideSpeed.ts`
