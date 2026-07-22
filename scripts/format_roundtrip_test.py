#!/usr/bin/env python3
"""WP-02 format round-trip — pack/unpack with manifest + migration checks."""

from __future__ import annotations

import json
import sys

from format_version import APP_VERSION, PROGRAM_FORMAT_VERSION
from local_author import local_author_marker
from paths import FIXTURES
from package_lib import pack_program, unpack_package, validate_package


def main() -> int:
    errors: list[str] = []

    program = json.loads((FIXTURES / "example.junior-ladies-sp.json").read_text(encoding="utf-8"))
    check_notes = program.get("meta", {}).get("notes")

    blob = pack_program(program, embed_audio=False)
    if validate_package(blob):
        errors.append("validate_package failed for 0.2 fixture")

    result = unpack_package(blob)
    manifest = result["manifest"]
    out = result["program"]

    if manifest.get("program", {}).get("skater") != program.get("meta", {}).get("skater"):
        errors.append("manifest skater mirror missing")
    if manifest.get("writerAppVersion") != APP_VERSION:
        errors.append("writerAppVersion missing")
    if not manifest.get("createdBy", "").startswith("local:"):
        errors.append("createdBy missing")
    if out.get("meta", {}).get("notes") != check_notes:
        errors.append("meta.notes not preserved")

    pairs = json.loads((FIXTURES / "pairs_test.json").read_text(encoding="utf-8"))
    pairs_blob = pack_program(pairs, embed_audio=False)
    pairs_out = unpack_package(pairs_blob)["program"]
    if pairs_out.get("discipline") != "pairs":
        errors.append("pairs discipline lost")

    athlete = json.loads((FIXTURES / "athlete.example.json").read_text(encoding="utf-8"))
    athlete_blob = pack_program(
        program, embed_audio=False, embed_athlete=True, athlete_profile=athlete
    )
    athlete_result = unpack_package(athlete_blob)
    if athlete_result.get("athleteProfile", {}).get("athleteId") != athlete["athleteId"]:
        errors.append("athlete round-trip failed")
    if athlete_result["program"].get("meta", {}).get("athleteId") != athlete["athleteId"]:
        errors.append("program.meta.athleteId not stamped")

    # newer format preserved (no upgrade in pack path)
    future = json.loads(json.dumps(program))
    future["formatVersion"] = "0.5"
    future["futureFeature"] = {"experimental": True}
    future_blob = pack_program(future, embed_audio=False)
    future_out = unpack_package(future_blob)["program"]
    if future_out.get("formatVersion") != "0.5":
        errors.append("0.5 formatVersion not preserved on pack")
    if future_out.get("futureFeature", {}).get("experimental") is not True:
        errors.append("unknown field stripped on 0.5 round-trip")

    if errors:
        for e in errors:
            print(f"[ERROR]: {e}")
        return 1
    print("[SUCCESS]: format_roundtrip_test passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
