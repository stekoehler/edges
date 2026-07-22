#!/usr/bin/env python3
"""Athlete profile round-trip in .edges (WP-02 inc 5)."""

from __future__ import annotations

import json
import sys

from paths import FIXTURES
from package_lib import ATHLETE_FILENAME, pack_program, unpack_package


def main() -> int:
    program = json.loads((FIXTURES / "example.junior-ladies-sp.json").read_text(encoding="utf-8"))
    athlete = json.loads((FIXTURES / "athlete.example.json").read_text(encoding="utf-8"))
    errors: list[str] = []

    blob = pack_program(program, embed_audio=False, embed_athlete=True, athlete_profile=athlete)
    result = unpack_package(blob)
    if result.get("athleteProfile", {}).get("athleteId") != athlete["athleteId"]:
        errors.append("athleteProfile missing on unpack")
    if result["manifest"].get("athlete", {}).get("athleteId") != athlete["athleteId"]:
        errors.append("manifest.athlete missing")
    if result["program"].get("meta", {}).get("athleteId") != athlete["athleteId"]:
        errors.append("program.meta.athleteId not stamped")

    ref = pack_program(program, embed_audio=False, embed_athlete=False)
    ref_result = unpack_package(ref)
    if ref_result.get("athleteProfile") is not None:
        errors.append("reference pack should omit athlete")
    if ATHLETE_FILENAME in set(__import__("zipfile").ZipFile(__import__("io").BytesIO(ref)).namelist()):
        errors.append("reference zip should not contain athlete.json")

    if errors:
        for e in errors:
            print(f"[ERROR]: {e}")
        return 1
    print("[SUCCESS]: athlete_pack_test passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
