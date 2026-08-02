#!/usr/bin/env python3
"""Validate the expressions catalogue against data/schema/expressions.schema.json."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from jsonschema import validators

ROOT = Path(__file__).resolve().parent.parent
SCHEMA_PATH = ROOT / "data" / "schema" / "expressions.schema.json"
CATALOGUE_PATH = ROOT / "data" / "catalogues" / "catalogue.expressions.core.v1.json"


def main() -> int:
    if not SCHEMA_PATH.is_file():
        print(f"[FAIL]: missing schema {SCHEMA_PATH}")
        return 1
    if not CATALOGUE_PATH.is_file():
        print(f"[FAIL]: missing catalogue {CATALOGUE_PATH}")
        return 1

    schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
    catalogue = json.loads(CATALOGUE_PATH.read_text(encoding="utf-8"))

    validator_cls = validators.validator_for(schema)
    validator_cls.check_schema(schema)
    validator = validator_cls(schema)

    errors: list[str] = []
    for err in sorted(validator.iter_errors(catalogue), key=lambda e: list(e.path)):
        loc = ".".join(str(p) for p in err.path) or "(root)"
        errors.append(f"{loc}: {err.message}")

    # Duplicate id check — array-item uniqueness by key isn't expressible in this schema.
    ids = [t.get("id") for t in catalogue.get("tokens", [])]
    for dupe in sorted({i for i in ids if ids.count(i) > 1}):
        errors.append(f"duplicate token id: {dupe}")

    if errors:
        for line in errors:
            print(f"[FAIL]: {line}")
        return 1

    print(json.dumps({"ok": True, "tokens": len(ids), "schema": SCHEMA_PATH.name}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
