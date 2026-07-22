#!/usr/bin/env python3
"""Manifest identity fields — Python pack stamps author + app version."""

from __future__ import annotations

import json
import os
import sys

from paths import FIXTURES
from format_version import APP_VERSION
from local_author import local_author_marker
from package_lib import pack_program, unpack_package


def main() -> int:
    os.environ["EDGES_INSTALL_ID"] = "py-test-install-id"
    program = json.loads((FIXTURES / "example.junior-ladies-sp.json").read_text(encoding="utf-8"))
    marker = local_author_marker()
    errors: list[str] = []

    blob = pack_program(program, embed_audio=False)
    manifest = unpack_package(blob)["manifest"]
    if manifest.get("createdBy") != marker:
        errors.append("createdBy mismatch")
    if manifest.get("lastModifiedBy") != marker:
        errors.append("lastModifiedBy mismatch")
    if manifest.get("writerAppVersion") != APP_VERSION:
        errors.append("writerAppVersion mismatch")

    blob2 = pack_program(
        unpack_package(blob)["program"],
        embed_audio=False,
        created_by=manifest.get("createdBy"),
    )
    manifest2 = unpack_package(blob2)["manifest"]
    if manifest2.get("createdBy") != manifest.get("createdBy"):
        errors.append("re-export createdBy changed")

    if errors:
        for e in errors:
            print(f"[ERROR]: {e}")
        return 1
    print("[SUCCESS]: manifest_identity_test passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
