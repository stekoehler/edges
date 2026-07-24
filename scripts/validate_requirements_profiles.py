#!/usr/bin/env python3
"""Validate bundled requirements profiles against data/schema/requirements.schema.json."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from jsonschema import Draft7Validator

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
SCHEMA_PATH = DATA / "schema" / "requirements.schema.json"


def load_schema() -> dict:
    return json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))


def validate_requirements_profiles() -> list[str]:
    if not SCHEMA_PATH.is_file():
        return [f"missing schema file: {SCHEMA_PATH.relative_to(ROOT)}"]

    manifest = json.loads((DATA / "manifest.json").read_text(encoding="utf-8"))
    schema = load_schema()
    validator = Draft7Validator(schema)
    errors: list[str] = []

    for profile_id, rel in sorted(manifest.get("profiles", {}).items()):
        path = DATA / rel
        if not path.is_file():
            errors.append(f"missing profile file: {rel}")
            continue
        try:
            profile = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            errors.append(f"{rel}: invalid JSON ({exc})")
            continue

        if profile.get("profileId") != profile_id:
            errors.append(
                f"{rel}: profileId {profile.get('profileId')!r} != manifest key {profile_id!r}"
            )

        for err in sorted(validator.iter_errors(profile), key=lambda e: list(e.path)):
            loc = ".".join(str(p) for p in err.path) or "(root)"
            errors.append(f"{rel}: {loc}: {err.message}")

    registered = set(manifest.get("profiles", {}).values())
    for path in sorted((DATA / "profiles").glob("profile.*.json")):
        rel = f"profiles/{path.name}"
        if rel not in registered:
            errors.append(f"orphan profile file not in manifest: {rel}")

    return errors


def main() -> int:
    errors = validate_requirements_profiles()
    if errors:
        for err in errors:
            print(f"[ERROR]: {err}")
        return 1
    count = len(json.loads((DATA / "manifest.json").read_text())["profiles"])
    print(f"[SUCCESS]: requirements profile schema validation passed ({count} profiles)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
