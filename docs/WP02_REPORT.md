# WP-02 Report — `.edges` manifest & format foundation

*Completed 2026-07-22. Commits: `b282aa5` (inc 1–2), `428f230` (inc 3–4 + WP-01 P1), `13ba6cb` (inc 5); inc 6–7 in working tree.*

## Executive summary

WP-02 establishes the `.edges` format foundations for vault listing, stable program identity, anonymous provenance, coach-to-coach athlete handoff, and schema-version discipline — all **additive under `packageVersion` 1.0**. Older files open and migrate forward; newer-than-app files open with a warning and save without stripping unknown fields.

---

## 1. Manifest mirror vs move

**Decision: mirror — `program.json` is authoritative.**

| Field | Canonical source | Manifest mirror |
|-------|------------------|-----------------|
| Title | `program.meta.title` | `manifest.program.title` |
| Skater | `program.meta.skater` | `manifest.program.skater` |
| Season | `program.competition.season` | `manifest.program.season` |
| Document UUID | `program.documentId` | `manifest.program.documentId` |
| Athlete link | `program.meta.athleteId` | `manifest.program.athleteId` |

**Why not move:** IndexedDB autosave stores `ProgramDocument` only (no manifest). Moving fields would split truth across files and break workspace persistence.

**Stale prevention:**
- **Pack/export:** `buildManifestFromProgram()` derives mirrors from the program snapshot (TS + Python).
- **In-app edits:** update `program` fields; manifest refreshes at pack time only.
- **On conflict:** `program.json` wins; manifest is a denormalized export snapshot.

**Tradeoff accepted:** vault listing from `.edges` reads `manifest.json` without parsing `program.json`; workspace listing reads program fields directly from IndexedDB.

---

## 2. Stable document identity (UUID)

- Field: `program.documentId` (UUID v4), mirrored to `manifest.program.documentId`.
- **Assignment:** `normalizeLoadedProgram()` on every load path (`unpackPackage`, `workspaceLoadedPackage`, `setPackage`). If missing → generate immediately in memory.
- **User sees:** nothing (no modal).
- **Persistence:** IndexedDB on next autosave; `.edges` on next export.
- **Never regenerated** on rename, move, or re-export.
- **No consumer yet** — ID is established only; library index / dedup / sync are out of scope.

---

## 3. Identity-shaped metadata (anonymous)

| Field | Value today |
|-------|-------------|
| `manifest.createdBy` | `local:{installId}` — stable UUID in `localStorage` (`edges.install.id`) or `~/.edges/install.id` (Python CLI) |
| `manifest.lastModifiedBy` | same marker, updated each pack |
| `manifest.writerAppVersion` | from `data/format/version.json` (`0.1.0`) |
| `manifest.exportedBy` | tool string (`edges-app/0.1.0`, `edges-pack/0.1.0`) — unchanged |

**Re-export:** Share passes `createdBy` from loaded manifest; `lastModifiedBy` updates to current install.

**Future accounts:** replace `local:{id}` with account ids without a format change.

---

## 4. Athlete profile round-trip

**Decision:** full `AthleteProfile` as optional `athlete.json` in the zip (existing `athlete.schema.v0.3.json`).

| Aspect | Behaviour |
|--------|-----------|
| Pack | `embedAthlete: true` + profile → writes `athlete.json`, stamps `meta.athleteId` / `meta.skater` |
| Share default | `embedAthlete: false` — **Include athlete** pill (privacy-first, mirrors Include music) |
| Open | `athlete.json` present → **always replaces** local `localStorage` profile via `importAthleteProfile()` |
| Open (no athlete.json) | local athlete unchanged |
| Consent | embedded `provenance.consent` travels; no re-attestation prompt |
| Manifest | `manifest.athlete`: `{ filename, athleteId, label }` for listing without parsing full athlete file |

**Limitation:** IndexedDB workspace autosave still stores program only — athlete remains `localStorage` between sessions until `.edges` round-trip. Storage adapter package is separate.

---

## 5. Schema version — single source of truth

**Canonical:** [`data/format/version.json`](../data/format/version.json)

```json
{
  "packageVersion": "1.0",
  "programFormatVersion": "0.4",
  "appVersion": "0.1.0"
}
```

- TS: `app/src/lib/package/formatVersion.ts`
- Python: `scripts/format_version.py`
- `choreo.schema.json` `formatVersion` enum: `["0.2", "0.3", "0.4"]`
- **No `packageVersion` bump** — all changes additive under `1.0`

### Migration on load (`normalizeLoadedProgram`)

| From | Action |
|------|--------|
| missing / `0.2` | Default `competition` context; bump → `0.3` → `0.4` |
| `0.3` | No structural change; bump → `0.4` |
| `0.4` | `documentId` stamp only if missing |
| `> 0.4` (e.g. `0.5`) | **Warn only** — do not upgrade; preserve unknown fields on save |

**Fixtures on disk stay at `0.2`/`0.3`** — tests assert migration in memory, not rewritten fixtures.

### Coach-visible degradation

When `formatVersion` > app max: warning in top bar via `packageNotice` — *"This file was saved with a newer EDGES version (format X). Some details may not appear."* Non-blocking; save allowed; unknown fields preserved via `structuredClone`.

---

## 6. `meta.notes` investigation

| Finding | Detail |
|---------|--------|
| Schema | Optional string in `choreo.schema.json` |
| Fixtures | Populated in `example.junior-ladies-sp.json`, `pairs_test.json` |
| App UI | **Zero** reads/writes — no Studio surface |
| TypeScript | Added `meta.notes?` in WP-02 inc 7 for round-trip typing |
| Round-trip | **Preserved** — `format-roundtrip-test` asserts notes survive pack/unpack |
| Risk | Coaches cannot author via UI; external tools could write notes invisible in Studio |

**Proposed fix (deferred):** notes UI in a future package; never strip on save.

---

## 7. Zip layout (after WP-02)

```
manifest.json       # metadata + mirrors + identity + optional athlete summary
program.json        # authoritative document
athlete.json        # optional full AthleteProfile
assets/audio.*      # optional embedded music
```

---

## 8. Test coverage

| Test | Covers |
|------|--------|
| `format-version-test` | SOT wiring TS |
| `format-normalize-test` | migration, 0.5 warn, documentId |
| `format-roundtrip-test` | end-to-end matrix (inc 7) |
| `manifest-mirror-test` | manifest mirrors |
| `manifest-identity-test` | createdBy / writerAppVersion |
| `athlete-pack-test` | athlete.json embed/omit |
| `package-notice-test` | degradation UI store |
| Python twins | `format_version_test`, `manifest_*`, `athlete_pack_test`, `format_roundtrip_test` |
| `roundtrip_package.py` | legacy CI path still green |

---

## 9. Out of scope (honoured)

- Document ID consumers (library index, dedup, recents)
- Storage adapter interface
- Rinkside / accounts / auth
- `meta.notes` UI
- IndexedDB athlete persistence

---

## 10. Open items (P2 from WP-01, unchanged)

See [`WP01_KNOWN_ISSUES.md`](WP01_KNOWN_ISSUES.md) for store-refactor debt unrelated to WP-02.
