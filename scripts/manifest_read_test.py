#!/usr/bin/env python3
"""Manifest-only read — Python parity for vault listing."""

from __future__ import annotations

import json
import sys

from paths import FIXTURES
from package_lib import pack_program, read_manifest_from_package


def main() -> int:
    program = json.loads((FIXTURES / "example.junior-ladies-sp.json").read_text(encoding="utf-8"))
    program["documentId"] = "11111111-1111-4111-8111-111111111111"

    blob = pack_program(program, embed_audio=False)
    result = read_manifest_from_package(blob)
    manifest = result["manifest"]
    errors: list[str] = []

    if manifest.get("program", {}).get("documentId") != program["documentId"]:
        errors.append("documentId mismatch")
    if result.get("needsFullParse"):
        errors.append("expected needsFullParse false")
    if not (manifest.get("library") or {}).get("stampedAt"):
        errors.append("library stamp missing")

    if errors:
        for e in errors:
            print(f"[ERROR]: {e}")
        return 1
    print("[SUCCESS]: manifest_read_test passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
