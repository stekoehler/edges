#!/usr/bin/env python3
"""Round-trip test: JSON → .edges → unpack → validate."""

import json
import sys
import tempfile
from pathlib import Path

from paths import FIXTURES
from package_lib import pack_program, unpack_package, validate_package


def main() -> int:
    src = FIXTURES / "example.junior-ladies-sp.json"
    program = json.loads(src.read_text())
    blob = pack_program(program)

    errors = validate_package(blob)
    if errors:
        for e in errors:
            print(f"[ERROR]: {e}")
        return 1

    result = unpack_package(blob)
    out_program = result["program"]
    if out_program["music"]["audioRef"].startswith("sha256:"):
        print("[OK]: audioRef set to content hash")
    else:
        print("[ERROR]: audioRef not updated")
        return 1

    if len(out_program["events"]) != len(program["events"]):
        print("[ERROR]: event count changed")
        return 1

    with tempfile.TemporaryDirectory() as td:
        pkg_path = Path(td) / "test.edges"
        pkg_path.write_bytes(blob)
        again = unpack_package(pkg_path.read_bytes())
        if again["program"]["meta"]["title"] != program["meta"]["title"]:
            print("[ERROR]: title mismatch after round-trip")
            return 1

    print("[SUCCESS]: Round-trip pack/unpack/validate OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
