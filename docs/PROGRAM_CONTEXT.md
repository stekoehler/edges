# Program context & ruleset profiles

*2026-07-18. How EDGES separates **program foundation** (segment, competition) from **requirements profiles** (compliance).*

## Problem

Coaches think in layers:

1. **What am I building?** Short program or free skate — foundational, changes element rules and PCS factor.
2. **For whom / which event?** Discipline, category, gender, season.
3. **Which rulebook?** Derived compliance profile + SOV table — usually automatic.

Previously SP/FS was implicit in a ruleset id string on the athlete profile. That conflated skater defaults with per-program competition context.

## Model (three layers)

| Layer | Fields | Lives on | UI |
|-------|--------|----------|-----|
| **Program foundation** | `segment` (`short` \| `free` \| `show`) | `ProgramDocument` | Top bar **Short \| Free** + Program tab |
| **Competition context** | `discipline`, `competition.category`, `competition.gender`, `competition.season` | `ProgramDocument` | Context pane → **Program** tab |
| **Requirements profile** | `ruleset.id`, `ruleset.sovTableId`, `ruleset.mode` | `ProgramDocument` | Auto-derived or manual override |

**Athlete profile** (`age`, `ageGroup`, `federation`, roster) feeds **suggestions** when creating a new program (category from `ageGroup`, gender from discipline). It does **not** own rulesets.

Age (years) does not map to compliance. `ageGroup` maps to PCS/glide presets only (`docs/AGE_GROUPS_AND_PCS.md`).

## Auto derivation (`rulesetResolver.ts`)

Registered profiles in `data/manifest.json` → `data/profiles/*.json`.

Each profile declares match axes:

```json
{
  "profileId": "isu.singles.2025-26.junior.ladies.sp",
  "discipline": "singles",
  "segment": "short",
  "category": "junior",
  "gender": "ladies",
  "season": "2025-26",
  "sovTableId": "isu.comm2701.sov.2025-26",
  "durationSec": { "target": 150, "toleranceSec": 10 },
  "jumps": { ... }
}
```

`deriveRulesetProfile(axes)` filters profiles where every **set** axis equals the program context, ranks by specificity, returns best match.

- **`ruleset.mode: auto`** (default) — re-resolve on context change; clear `ruleset.id` if no match (compliance fails loud).
- **`ruleset.mode: manual`** — coach picks a profile id (preview / advanced / missing axis data).

## Adding profiles (scalable manual definition)

1. Author `data/profiles/profile.<slug>.json` with `profileId` + axes + requirements blocks.
2. Register in `data/manifest.json` under `profiles`:
   ```json
   "isu.singles.2025-26.junior.ladies.fs": "profiles/profile.junior-ladies-fs.json"
   ```
3. CI loads via `import.meta.glob`; resolver picks it up without code changes.

**Derive comprehensively:** add profiles for each `(discipline × segment × category × gender × season)` slice you support. Optional `season` on profile = wildcard for any season.

**Define manually:** Program tab → Resolution → Manual → pick profile id.

Future: jurisdiction catalogues (`deu`, `usfs`) as extra axis — see `docs/AGE_GROUPS_AND_PCS.md`.

## Sourcing requirements profiles (where the data comes from)

**Do not scrape the ISU website as the primary pipeline.** Rules are published as PDFs (Technical Panel Handbook, Communications), they change every season, and casual crawling is brittle plus legally/operationally messy. Same discipline as the element catalogue (`docs/CATALOGUE.md`): **authoritative source → human-verified JSON pack**.

### Authority stack (in order)

| Tier | Source | What it defines | How we ingest |
|------|--------|-----------------|---------------|
| **1 — ISU handbook** | *ISU Technical Panel Handbook* (Singles / Pairs / Ice Dance, per season) | Element **requirements** per segment + category: jump boxes, required axel, spin types, step/ChSq rules, duration | Hand-transcribe into `data/profiles/profile.*.json`; cite `source` field (see `profile.junior-ladies-sp.json`) |
| **2 — ISU Communications** | Comm 2701 / 2707 / … (SOV tables) | Base values, element codes — **not** slot requirements | Already `catalogue.elements.*.json` via `build_catalogue.py`; profiles only **reference** `sovTableId` |
| **3 — Federation rulebooks** | USFS, DEU, Skate Canada, … | Domestic categories, age cutoffs, sometimes different SP/FS shapes | Future `jurisdiction` axis + separate profile namespace (`usfs.*`, `deu.*`) — not ISU-scraped |
| **4 — Coach / meet sheets** | Competition protocols, IJS PDFs | Ground truth for a specific event | Import assist → `_TO_REVIEW.csv` / draft profile — never auto-ship |

### Recommended build loop (scalable, not scrape-everything)

1. **Download PDF** for the season + discipline (store path in profile `source`, not in git if redistribution is unclear — cite title + season only in repo).
2. **Draft profile** — one JSON per `(discipline × segment × category × gender × season)` slice; start from copy of nearest neighbour (e.g. junior ladies FS from SP template).
3. **Human sign-off** — compliance tests against a known-legal reference program (`data/fixtures/`) + adversarial broken fixtures.
4. **Register** in `manifest.json`; CI manifest gate catches orphans.
5. **Optional assist** — LLM or scripted PDF extract in `/experiments` produces a *draft*; a human diff lands the JSON in `data/profiles/`. Same HITL pattern as expressions `_TO_REVIEW.csv`.

### What not to do

- **No silent web scrape** of isu.org as SOT — breaks yearly, no provenance.
- **No inferring requirements from SOV alone** — catalogue knows *values*; profiles know *slots and legality*.
- **No age → ruleset auto-lock** — age bands are jurisdiction-specific; athlete `ageGroup` only *suggests* category at new-program time.

### Coverage order (suggested)

1. ISU singles: junior/senior × ladies/men × SP/FS (8 profiles) for **2026-27** season — **shipped** (`scripts/build_profiles_pack.py`).
2. ISU pairs: junior/senior × SP/FS (4 profiles) for **2026-27** — **shipped**; SP checks 7 element types via `elements.typeMins`.
3. Ice dance handbooks (separate profile shapes).
3. Domestic overlays when `jurisdiction` axis ships (`docs/AGE_GROUPS_AND_PCS.md`).

A future `scripts/build_profiles.py` (parallel to `build_catalogue.py`) could emit draft JSON from a structured intermediate — but **shipped profiles stay hand-verified** until we trust the extractor on a gold set.

## Code map

| Module | Role |
|--------|------|
| `app/src/lib/studio/rulesetResolver.ts` | Read context, derive id, apply patches |
| `app/src/lib/data/registry.ts` | Load profiles + catalogues from manifest |
| `app/src/lib/package/programFactory.ts` | Blank program defaults + athlete seeding |
| `app/src/lib/store.ts` | `updateProgramContext`, `setProgramSegment` |
| `app/src/lib/engine/compliance.ts` | Consumes resolved profile via `resolveProfile(doc)` |

## Tests

- `app/scripts/ruleset-resolver-test.ts` — auto match SP, manual mode, unresolved FS
- `app/scripts/program-factory-test.ts` — blank program shape

## Open follow-ups

- [ ] Seed `profile.junior-ladies-fs.json` when FS requirements are authored
- [ ] New-program wizard surfacing suggested category from athlete `ageGroup`
- [ ] Warn in Protocol when `ruleset.id` missing under auto mode
- [ ] Jurisdiction axis + domestic level catalogues
