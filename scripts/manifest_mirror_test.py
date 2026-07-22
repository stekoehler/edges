#!/usr/bin/env python3
"""Manifest mirrors — Python pack matches WP-02 program summary fields."""

from __future__ import annotations

import json
import sys

from paths import FIXTURES
from package_lib import manifest_program_summary, pack_program, unpack_package


def main() -> int:
    program = json.loads((FIXTURES / "example.junior-ladies-sp.json").read_text(encoding="utf-8"))
    program["documentId"] = "11111111-1111-4111-8111-111111111111"
    program.setdefault("meta", {})["athleteId"] = "ref-junior-lady"
    program.setdefault("competition", {})["season"] = "2026-27"

    summary = manifest_program_summary(program)
    errors: list[str] = []
    if summary.get("documentId") != program["documentId"]:
        errors.append("documentId mirror mismatch")
    if summary.get("skater") != program["meta"].get("skater"):
        errors.append("skater mirror mismatch")
    if summary.get("season") != "2026-27":
        errors.append("season mirror mismatch")
    if summary.get("athleteId") != "ref-junior-lady":
        errors.append("athleteId mirror mismatch")

    blob = pack_program(program, embed_audio=False)
    manifest = unpack_package(blob)["manifest"]
    packed = manifest.get("program") or {}
    if packed.get("documentId") != program["documentId"]:
        errors.append("packed documentId mismatch")
    if packed.get("skater") != program["meta"].get("skater"):
        errors.append("packed skater mismatch")

    if errors:
        for e in errors:
            print(f"[ERROR]: {e}")
        return 1
    print("[SUCCESS]: manifest_mirror_test passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
