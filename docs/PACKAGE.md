# EDGES Package Format (`.edges`)

Coach-to-coach interchange: a **zip bundle** opened by EDGES — not a lossy visual export.

## Contents

| File | Role |
|------|------|
| `manifest.json` | Package metadata, ruleset pins, asset hashes, program summary mirrors, identity fields (WP-02) |
| `program.json` | Full choreo document (all dimensions) — **authoritative** |
| `athlete.json` | Optional full athlete profile when **Include athlete** on Share (WP-02) |
| `assets/audio.{wav,mp3,m4a,…}` | Music file when embedded; `program.music.audioRef` = `sha256:<hex>` |

Schema: `data/schema/package.schema.json` · Version SOT: `data/format/version.json` · Report: `docs/WP02_REPORT.md`

## Hybrid audio (working vs share)

| Mode | Zip contents | Audio on open |
|------|----------------|---------------|
| **Reference** (default export) | `program.json` + `manifest.json` only | Resolve from local IndexedDB cache by `audioRef`, or show reunite banner |
| **Embedded** (“Include music” on share) | Above + `assets/audio.*` | From zip; hash verified against `audioRef` |

Timing invariant: `beatMap`, events, and scores are identical in both modes — audio packaging is transport only.

## CLI

```bash
uv run python scripts/pack_program.py data/fixtures/example.junior-ladies-sp.json -o out.edges
uv run python scripts/validate_package.py out.edges
uv run python scripts/unpack_program.py out.edges -o /tmp/unpacked
uv run python scripts/roundtrip_package.py
uv run python scripts/music_pack_test.py
```

## App

```bash
cd app && npm run dev
```

**Music** attaches from the timeline transport strip; **Share .edges** lives under **Program ▾** (reference export default). Toggle **Include music** / **Include athlete** before Share for a self-contained coach-to-coach file. **New program** is on the welcome screen and Program menu first item.
