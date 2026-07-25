#!/usr/bin/env python3
"""Validate compliance overlay fixture examples against data/schema/compliance-overlay.schema.json."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from jsonschema import Draft7Validator

ROOT = Path(__file__).resolve().parent.parent
SCHEMA_PATH = ROOT / "data" / "schema" / "compliance-overlay.schema.json"
FIXTURE_DIR = ROOT / "data" / "fixtures" / "compliance"

FIXTURES = (
    "overlay.no-spin-features.json",
    "overlay.forbidden-choreo.json",
    "overlay.max-triple.json",
    "overlay.v2.must-have-2a.json",
    "overlay.v2.block-3lz.json",
    "overlay.v2.allow-jumps.json",
)


def main() -> int:
    if not SCHEMA_PATH.is_file():
        print(f"[FAIL]: missing schema {SCHEMA_PATH}")
        return 1

    schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
    validator = Draft7Validator(schema)
    errors: list[str] = []

    for name in FIXTURES:
        path = FIXTURE_DIR / name
        if not path.is_file():
            errors.append(f"missing fixture: {name}")
            continue
        overlay = json.loads(path.read_text(encoding="utf-8"))
        for err in sorted(validator.iter_errors(overlay), key=lambda e: list(e.path)):
            loc = ".".join(str(p) for p in err.path) or "(root)"
            errors.append(f"{name}: {loc}: {err.message}")

    if errors:
        for line in errors:
            print(f"[FAIL]: {line}")
        return 1

    print(json.dumps({"ok": True, "count": len(FIXTURES), "schema": SCHEMA_PATH.name}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
