#!/usr/bin/env python3
"""Seed a realistic library vault folder from catalog fixtures.

Run:
  uv run python scripts/seed_library_vault.py
  uv run python scripts/seed_library_vault.py --clean --only alex-r-sp-2627

Output: data/outputs/library-vault/*.edges (gitignored)
"""

from __future__ import annotations

import argparse
import json
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

from library_vault_lib import (
    CATALOG_PATH,
    OUTPUT_DIR,
    build_program,
    git_sha,
    load_catalog,
    pack_entry,
    stamp_preview,
)


def main() -> int:
    parser = argparse.ArgumentParser(description="Pack library vault QA fixtures to .edges files")
    parser.add_argument("--clean", action="store_true", help="Remove output directory before packing")
    parser.add_argument("--only", help="Pack a single catalog entry id")
    parser.add_argument(
        "--materialize-fixtures",
        action="store_true",
        help="Write merged program JSON next to catalog (for inspection)",
    )
    args = parser.parse_args()

    catalog = load_catalog()
    entries = catalog["entries"]
    if args.only:
        entries = [e for e in entries if e["id"] == args.only]
        if not entries:
            print(f"[ERROR]: unknown catalog id {args.only!r}")
            return 1

    if args.clean and OUTPUT_DIR.exists():
        shutil.rmtree(OUTPUT_DIR)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    packed: list[dict[str, object]] = []
    skipped: list[str] = []

    print(f"[START]: Loading catalog from {CATALOG_PATH}...")
    for entry in entries:
        entry_id = entry["id"]
        if not entry.get("pack", True):
            skipped.append(entry_id)
            print(f"[PROGRESS]: Skipped {entry_id} (manual / IDB-only)")
            continue

        filename = entry.get("filename")
        if not filename:
            print(f"[ERROR]: entry {entry_id} missing filename")
            return 1

        if args.materialize_fixtures:
            program = build_program(entry, catalog)
            materialized = OUTPUT_DIR / f"{entry_id}.program.json"
            materialized.write_text(json.dumps(program, indent=2), encoding="utf-8")

        blob = pack_entry(entry, catalog, embed_audio=False)
        out_path = OUTPUT_DIR / filename
        out_path.write_bytes(blob)
        stamp = stamp_preview(entry, catalog)
        packed.append(
            {
                "id": entry_id,
                "filename": filename,
                "documentId": build_program(entry, catalog).get("documentId"),
                "bytes": len(blob),
                "complianceStatus": stamp.get("complianceStatus"),
            }
        )
        print(f"[PROGRESS]: Packed {filename} ({len(blob)} bytes)")

    metadata = {
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "gitSha": git_sha(),
        "catalog": str(CATALOG_PATH.relative_to(OUTPUT_DIR.parent.parent)),
        "packed": packed,
        "skippedManual": skipped,
    }
    metadata_path = OUTPUT_DIR / "metadata.json"
    metadata_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")

    print(f"[SUCCESS]: Process finished. Output saved to {OUTPUT_DIR}.")
    print(f"  Packed {len(packed)} program(s); skipped {len(skipped)} manual entry(ies).")
    print(f"  Bind this folder in Chromium: {OUTPUT_DIR.resolve()}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
