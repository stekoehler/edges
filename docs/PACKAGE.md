# EDGES Package Format (`.edges`)

Coach-to-coach interchange: a **zip bundle** opened by EDGES — not a lossy visual export.

## Contents

| File | Role |
|------|------|
| `manifest.json` | Package metadata, ruleset pins, asset hashes |
| `program.json` | Full choreo document (all dimensions) |
| `assets/audio.wav` | Music file; `program.music.audioRef` = `sha256:<hex>` |

Schema: `data/schema/package.schema.json`

## CLI

```bash
uv run python scripts/pack_program.py data/fixtures/example.junior-ladies-sp.json -o out.edges
uv run python scripts/validate_package.py out.edges
uv run python scripts/unpack_program.py out.edges -o /tmp/unpacked
uv run python scripts/roundtrip_package.py
```

## App

```bash
cd app && npm run dev
```

Open `.edges` or use the bundled demo. **Share .edges** re-packs the current program + music for another coach's EDGES.
