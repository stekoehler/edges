#!/usr/bin/env python3
"""Format version SOT — Python reads data/format/version.json."""

from __future__ import annotations

import json
import sys

from paths import ROOT
from format_version import APP_VERSION, EXPORTED_BY_PACK, PACKAGE_VERSION, PROGRAM_FORMAT_VERSION


def main() -> int:
    data = json.loads((ROOT / "data" / "format" / "version.json").read_text(encoding="utf-8"))
    errors: list[str] = []
    if PACKAGE_VERSION != data["packageVersion"]:
        errors.append("PACKAGE_VERSION mismatch")
    if PROGRAM_FORMAT_VERSION != data["programFormatVersion"]:
        errors.append("PROGRAM_FORMAT_VERSION mismatch")
    if APP_VERSION != data["appVersion"]:
        errors.append("APP_VERSION mismatch")
    if EXPORTED_BY_PACK != f"edges-pack/{APP_VERSION}":
        errors.append("EXPORTED_BY_PACK mismatch")
    if errors:
        for e in errors:
            print(f"[ERROR]: {e}")
        return 1
    print("[SUCCESS]: format_version_test passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
