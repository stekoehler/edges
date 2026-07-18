# Age groups & categories — three-axis model (plan)

Filed 2026-07-18. Design plan, not v1 blocker. Manual PCS override always wins; scoring-engine v1 can ship on coach-typed values regardless of anything below.

## Problem recap

The single `ageGroup` dropdown (juvenile → senior) overloads three independent things into one coarse ladder:

- **ISU categories start late.** International competition only shares a vocabulary from Advanced Novice / Junior / Senior upward. Everything below that is domestic.
- **Below ISU track, grouping is jurisdiction-specific.** Germany, USA, Canada, UK, etc. each define their own names, age cutoffs, and test-track levels. An 8-year-old in a Grundstufe / Basic Skills / learn-to-skate program is mis-served by the juvenile preset (4.25 components); real PCS at that stage is often 2–3.

## Core idea

Don't model "age." Model *where a skater sits in a ladder*. That decomposes into three loosely-coupled axes:

1. **Jurisdiction / ruleset family** — which rulebook governs this skater.
2. **Domestic level** — the named step on that rulebook's ladder (below ISU track).
3. **ISU category** — the shared international category, once they join that track.

These are loosely coupled, not a strict hierarchy. A skater always has (1); usually has (2) below junior; only has (3) once ISU categories apply. Junior/Senior are the **convergence point** where the regional ladders merge into shared ISU vocabulary.

## Schema

```
athlete.jurisdiction: 'deu' | 'usfs' | 'skate-canada' | 'isu' | ...
athlete.domesticLevel?: string    // catalogue id within that jurisdiction (not free text)
athlete.isuCategory?:  'advanced-novice' | 'junior' | 'senior' | ...
athlete.ageGroup?:     string     // legacy / display only; deprecate once catalogues land
```

**`domesticLevel` and `isuCategory` are NOT mutually exclusive.** Both may be set simultaneously — e.g. a German Junior skater is on the ISU track *and* holds a domestic registration. Rule: when both are present, ISU category wins for PCS/glide resolution.

## Catalogues

Presets live in data, not hardcoded TS — same discipline as SOV tables. One catalogue per jurisdiction, plus a shared ISU catalogue:

```
data/catalogues/age-groups.deu.json   — DEU Leistungsklassen (verified DKB EK 04.06.2024 Art. 1)
data/catalogues/age-groups.usfs.json
data/catalogues/age-groups.isu.json
```

**DEU note:** Domestic ladder uses official *Leistungsklassen* names (Novice U8/U10, Pre-Advanced Novice, Advanced Novice, Jugend-, Junioren-, Meisterklasse, Young Adult). Earlier draft entries (Grundstufe, Eingangsgruppe) were **not** in DKB EK and were removed. Klassenlauf (Klasse 8–1) is a separate passport track — not yet in catalogue.

Each domestic level entry optionally declares its ISU-track equivalent via `isuEquivalent`. This is the mechanism that expresses "regional amalgamation below, shared ISU above" without special-casing:

- Below junior: `isuEquivalent` is `null`; PCS/glide resolve from the domestic entry.
- At junior and above: the domestic entry points at (or the resolver falls through to) the shared ISU catalogue keyed by ISU category. Above the junction, every national ladder yields one consistent baseline.

Entry fields (working shape): `id`, `label`, `typicalAge`, `pcs.components`, `isuEquivalent`, and — see scope addition below — `discipline`.

## Resolution precedence

`resolvePcsBaseline(profile, segment)` resolves in this order and records a `source`:

1. **Manual override present** → use it. `source: 'manual'`. (Always wins; unblocks scoring v1.)
2. **Domestic level has its own PCS** → use it. `source: 'age-preset'`.
3. **No domestic PCS but ISU category known** → fall through to ISU catalogue. `source: 'age-preset'`.
4. **Nothing resolvable** → zeros + UI flag. Never silent. `source: 'unset'`.

`source: 'mixed'` covers the realistic case where a coach overrides some components but not others.

Glide-speed presets key off the same jurisdiction + level (or a shared age-band id).

## Why this closes both gaps

- **"ISU categories start late"** — solved by making ISU category *optional and orthogonal*, not the top of one shared ladder. Pre-novice and Senior no longer pretend to live on the same list.
- **"Domestic groups are jurisdiction-specific"** — solved in data, not code. Adding UK / Japan / etc. later is a new JSON file, not a schema change. Grundstufe, US Aspire/Basic Skills, Canada STAR all become entries in their own catalogues, each carrying their own cutoffs and PCS assumptions.

## PCS default ladder (working assumptions until catalogues exist)

Illustrative only — coach must override for real programs. Lower rows = domestic pre-ISU reality; upper rows = ISU-track planning.

| Stage (informal)            | Typical age | Co / Pr / Sk       | Notes                          |
|-----------------------------|-------------|--------------------|--------------------------------|
| Grassroots / learn-to-skate | ~6–9        | 2.50 / 2.25 / 2.50 | Anchor: 8yo, PCS often 2–3     |
| Pre-juvenile / early domestic | ~9–11     | 3.25 / 3.00 / 3.25 |                                |
| Juvenile (domestic)         | ~11–13      | 4.25 / 4.00 / 4.25 | Current juvenile preset        |
| Novice / pre-novice         |             | 5.00–5.50          |                                |
| Intermediate                |             | 5.75 / 5.50 / 5.75 |                                |
| Junior (ISU)                |             | 6.75 / 6.50 / 6.75 | Reference competitive junior   |
| Senior (ISU)                |             | 7.50 / 7.25 / 7.50 |                                |

Segment factor stays tied to program segment (short → 1.0, free → 1.67), not age.

## Scope addition: `disciplineTrack`

Add a `discipline` marker to catalogue entries now, even though pairs / ice-dance *ladders* stay out of this pass. If entries can later declare `"discipline": "singles" | "pairs" | "dance"`, we avoid a second schema migration when those ladders arrive. Cheap to leave the hole open now.

## Legacy `ageGroup` migration

**No migration key needed.** There is no real data yet — only exploratory/test profiles. Skip the enum-to-`(jurisdiction, level)` lookup. Keep `ageGroup` readable as a deprecated display field; drop it when catalogues land. If any stray test profile matters, just re-save it by hand.

## Acceptance criteria (future pass)

- Jurisdiction picker + domestic level catalogue (at least DEU + US seed data).
- Grassroots / sub-juvenile PCS row (~2–3 components) distinct from juvenile. *(Highest-value single fix: the "no silent wrong PCS for minors" case. An 8-year-old at 4.25 baseline is materially wrong, and the coach observation flags it directly.)*
- `resolvePcsBaseline(profile, segment)` documents `source: age-preset | manual | mixed | unset`.
- Glide-speed presets keyed the same way (or share an age-band id).
- `domesticLevel` and `isuCategory` may coexist; ISU wins for PCS when both set.
- Catalogue entries carry a `discipline` field (singles seed; pairs/dance reserved).
- No silent wrong PCS for minors — UI labels presets as assumptions.

## Not in scope for this pass

- Parsing federation membership or birthdate to auto-select level.
- Competition import mapping domestic categories (see DATA_IMPORT_AND_PCS.md).
- Pairs / ice-dance age *ladders* (but reserve the `discipline` field now).
- Legacy `ageGroup` migration key (no real data to migrate).

## Related

- Scoring engine plan: TES + PCS = TSS in Protocol panel (progress.md 2026-07-18).
- PCS risk budget: docs/DATA_IMPORT_AND_PCS.md.
- Glide speed by age: app/src/lib/studio/glideSpeed.ts.
